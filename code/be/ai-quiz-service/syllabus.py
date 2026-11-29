"""FC.LMSC.CDR.CB.05: bóc tách đề cương và gửi đề xuất về Core."""

from __future__ import annotations

import asyncio
import json
import logging
import os
import unicodedata
from typing import Any
from uuid import UUID

import httpx
from ai_core import LlmUnavailable, generate_structured, get_object, read_pdf

logger = logging.getLogger(__name__)
ASSESSMENT_FORMS = {"quiz", "essay", "group_assignment", "participation", "other"}


class NotProcessingError(RuntimeError):
    """Core từ chối một job đến sai trạng thái; không được đổi trạng thái hộ Core."""


def _text(value: Any, *, limit: int) -> str:
    if not isinstance(value, str):
        raise ValueError("Trường văn bản của đề cương không hợp lệ")
    result = unicodedata.normalize("NFC", value.strip())
    if not result or len(result) > limit:
        raise ValueError("Trường văn bản của đề cương vượt ràng buộc")
    return result


def validate_extraction(raw: Any) -> dict[str, list[dict[str, Any]]]:
    """Giữ đúng shape DTO Core; chưa duyệt nghiệp vụ thay giảng viên."""
    if not isinstance(raw, dict):
        raise ValueError("Mô hình không trả JSON object")
    for key in ("outcomes", "topicMappings", "assessmentComponents"):
        if not isinstance(raw.get(key), list):
            raise ValueError(f"Thiếu mảng {key}")
    if "outcomeAssessments" in raw and not isinstance(raw["outcomeAssessments"], list):
        raise ValueError("Ma trận đánh giá không phải danh sách")
    if len(raw["outcomes"]) > 20:
        raise ValueError("Danh sách chuẩn đầu ra vượt 20 dòng")

    outcomes: list[dict[str, Any]] = []
    codes: set[str] = set()
    for item in raw["outcomes"]:
        if not isinstance(item, dict):
            raise ValueError("Dòng chuẩn đầu ra không hợp lệ")
        code = _text(item.get("code"), limit=10).upper()
        if code in codes or item.get("contributionLevel") not in ("I", "R", "M"):
            raise ValueError("Mã chuẩn trùng hoặc mức đóng góp sai")
        codes.add(code)
        row: dict[str, Any] = {
            "code": code,
            "statementVi": _text(item.get("statementVi"), limit=500),
            "contributionLevel": item["contributionLevel"],
        }
        for source, limit in (("statementEn", 500), ("linkedPlo", 100)):
            if item.get(source):
                row[source] = _text(item[source], limit=limit)
        bloom = item.get("bloomLevelSuggested")
        if bloom is not None:
            if bloom not in ("recognize", "understand", "apply"):
                raise ValueError("Mức Bloom suy luận không hợp lệ")
            row["bloomLevelSuggested"] = bloom
        outcomes.append(row)

    mappings: list[dict[str, str]] = []
    seen_mappings: set[tuple[str, str]] = set()
    for item in raw["topicMappings"]:
        if not isinstance(item, dict):
            raise ValueError("Dòng ánh xạ chương không hợp lệ")
        code = _text(item.get("outcomeCode"), limit=10).upper()
        topic = _text(item.get("topicCodeRaw"), limit=100)
        if code not in codes:
            raise ValueError("Ánh xạ trỏ tới chuẩn không có trong đề cương")
        key = (code, topic.casefold())
        if key not in seen_mappings:
            mappings.append({"outcomeCode": code, "topicCodeRaw": topic})
            seen_mappings.add(key)

    components: list[dict[str, Any]] = []
    component_names: set[str] = set()
    for item in raw["assessmentComponents"]:
        if not isinstance(item, dict):
            raise ValueError("Dòng thành phần đánh giá không hợp lệ")
        weight = item.get("weightPercent")
        if isinstance(weight, bool) or not isinstance(weight, (int, float)) or not 0 <= weight <= 100:
            raise ValueError("Tỉ trọng thành phần đánh giá không hợp lệ")
        row = {"name": _text(item.get("name"), limit=150), "weightPercent": weight}
        if row["name"] in component_names:
            raise ValueError("Tên thành phần đánh giá bị trùng")
        component_names.add(row["name"])
        if item.get("timing"):
            row["timing"] = _text(item["timing"], limit=200)
        components.append(row)
    assessments: list[dict[str, str]] = []
    seen_assessments: set[tuple[str, str, str]] = set()
    for item in raw.get("outcomeAssessments", []):
        if not isinstance(item, dict):
            raise ValueError("Dòng ma trận đánh giá không hợp lệ")
        code = _text(item.get("outcomeCode"), limit=10).upper()
        component = _text(item.get("componentName"), limit=150)
        form = item.get("form")
        if not isinstance(form, str) or form not in ASSESSMENT_FORMS:
            raise ValueError("Hình thức đánh giá không hợp lệ")
        # Core cũng bỏ qua tham chiếu không khớp, nhưng lọc tại nguồn để payload rõ ràng.
        key = (code, component, form)
        if code in codes and component in component_names and key not in seen_assessments:
            assessments.append({"outcomeCode": code, "componentName": component, "form": form})
            seen_assessments.add(key)
    return {"outcomes": outcomes, "topicMappings": mappings,
            "assessmentComponents": components, "outcomeAssessments": assessments}


async def _post_result(client: httpx.AsyncClient, url: str, result: dict[str, Any], token: str) -> dict[str, Any]:
    for attempt in range(3):
        try:
            response = await client.post(url, json=result, headers={"x-internal-token": token})
        except httpx.RequestError:
            if attempt == 2:
                raise
        else:
            if response.status_code == 409:
                body = response.json()
                if body.get("code") == "ALREADY_PROCESSED":
                    return {"syllabusId": body.get("syllabusId"), "alreadyProcessed": True}
                if body.get("code") == "NOT_PROCESSING":
                    raise NotProcessingError(f"Core không ở trạng thái processing: {body.get('currentStatus')}")
            if response.status_code < 500:
                response.raise_for_status()
                return response.json()
            if attempt == 2:
                response.raise_for_status()
        await asyncio.sleep(2 ** attempt)
    raise RuntimeError("Không thể gửi kết quả đề cương")


async def _report_failure(client: httpx.AsyncClient, base: str, syllabus_id: str,
                          token: str, error: Exception) -> None:
    reason = str(error)[:300] if isinstance(error, ValueError) else type(error).__name__
    url = f"{base}/api/internal/syllabi/{syllabus_id}/extraction-failed"
    response = await client.post(url, json={"failureReason": reason},
                                 headers={"x-internal-token": token})
    response.raise_for_status()


async def extract_syllabus(payload: dict[str, Any]) -> dict[str, Any]:
    """Job nhận syllabusId/storageKey; Core giữ quyền lưu và duyệt bản đề xuất."""
    syllabus_id = str(UUID(payload["syllabusId"]))
    token = os.getenv("INTERNAL_SERVICE_TOKEN", "")
    if not token:
        raise RuntimeError("Thiếu INTERNAL_SERVICE_TOKEN")
    base = os.getenv("CORE_URL", "http://core-service:3000").rstrip("/")
    try:
        return await _extract_and_submit(payload, syllabus_id, token, base)
    except NotProcessingError:
        raise
    except Exception as error:
        try:
            async with httpx.AsyncClient(timeout=30) as client:
                await _report_failure(client, base, syllabus_id, token, error)
        except Exception:
            logger.exception("Không báo được lỗi bóc tách đề cương %s về Core", syllabus_id)
        raise


async def _extract_and_submit(payload: dict[str, Any], syllabus_id: str,
                              token: str, base: str) -> dict[str, Any]:
    document = read_pdf(await get_object(payload["storageKey"]))
    if not document.has_text_layer:
        raise ValueError("Đề cương PDF không có lớp văn bản đọc được")

    instruction = (
        "Trích bốn bảng từ đề cương đại học: chuẩn đầu ra, ánh xạ mã chương-"
        "chuẩn, thành phần đánh giá, ma trận chuẩn đầu ra × hình thức đánh giá. "
        "CHỈ trả JSON object có bốn array outcomes, topicMappings, "
        "assessmentComponents, outcomeAssessments. outcomes gồm code, statementVi, "
        "statementEn (nếu có), linkedPlo (nếu có), contributionLevel (I/R/M), "
        "bloomLevelSuggested (recognize/understand/apply, suy từ động từ phát biểu). "
        "topicMappings gồm outcomeCode, topicCodeRaw. assessmentComponents gồm "
        "name, weightPercent dạng số, timing nếu có. outcomeAssessments gồm "
        "outcomeCode, componentName (khớp nguyên văn với name), form "
        "(quiz/essay/group_assignment/participation/other). Chỉ tạo dòng "
        "ma trận khi đề cương ghi rõ CLO gắn với thành phần và hình thức đó. "
        "Không tạo dữ liệu khi không thấy "
        "trong đề cương; riêng Bloom là suy luận có nhãn Suggested. Nếu không thấy "
        "mục chuẩn đầu ra thì outcomes là []. CHỈ JSON hợp lệ, không giải thích, "
        "không bọc dấu ```."
    )
    pages = "\n".join(f"[Trang {page.number}] {page.text}" for page in document.pages)
    for attempt in range(3):
        try:
            raw = await generate_structured(
                system_instruction=instruction,
                user_content=json.dumps({"pages": pages}, ensure_ascii=False),
                max_output_tokens=8192, timeout=60, max_retries=0,
            )
            result = validate_extraction(raw)
            break
        except (LlmUnavailable, ValueError):
            if attempt == 2:
                raise
            await asyncio.sleep(2 ** attempt)

    url = f"{base}/api/internal/syllabi/{syllabus_id}/extraction-result"
    async with httpx.AsyncClient(timeout=30) as client:
        receipt = await _post_result(client, url, result, token)
    logger.info("Đã gửi kết quả đề cương %s về Core: %s", syllabus_id, receipt)
    return receipt
