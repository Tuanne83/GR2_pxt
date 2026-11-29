"""FC.QLTN.TBG/TTD: sinh câu hỏi có căn cứ từ các trang được chọn."""

from __future__ import annotations

import asyncio
import json
import unicodedata
from dataclasses import dataclass
from typing import Any

from ai_core import LlmUnavailable, generate_structured, get_object, read_pdf


@dataclass(frozen=True)
class GeneratedQuestion:
    stem: str
    bloom_level: str
    explanation: str
    source_page: int
    source_section: str | None
    options: tuple[tuple[str, bool], ...]


def nfc(value: str) -> str:
    if not isinstance(value, str):
        raise TypeError("Cần chuỗi văn bản")
    return unicodedata.normalize("NFC", value.strip())


def bloom_counts(total: int, recognize: int, understand: int, apply: int) -> dict[str, int]:
    if not 1 <= total <= 50 or min(recognize, understand, apply) < 0:
        raise ValueError("Số câu hoặc tỷ lệ Bloom không hợp lệ")
    if recognize + understand + apply != 100:
        raise ValueError("E-QG-04")
    first = total * recognize // 100
    last = total * apply // 100
    return {"recognize": first, "understand": total - first - last, "apply": last}


def validate_questions(raw: Any, *, pages: set[int], limits: dict[str, int]) -> list[GeneratedQuestion]:
    if not isinstance(raw, dict) or not isinstance(raw.get("questions"), list):
        raise ValueError("Mô hình không trả danh sách câu hỏi")
    result: list[GeneratedQuestion] = []
    counts = {key: 0 for key in limits}
    for item in raw["questions"]:
        if not isinstance(item, dict):
            continue
        try:
            stem = nfc(item["stem"])
            explanation = nfc(item["explanation"])
            level = item["bloomLevel"]
            page = item["sourcePage"]
            options = item["options"]
            if (len(stem) < 10 or not explanation or level not in counts or
                    not isinstance(page, int) or page not in pages or
                    not isinstance(options, list) or not 4 <= len(options) <= 6 or
                    counts[level] >= limits[level]):
                continue
            parsed = tuple((nfc(option["content"]), option["isCorrect"])
                           for option in options)
            if any(not content or not isinstance(correct, bool) for content, correct in parsed):
                continue
            if not any(correct for _, correct in parsed):
                continue
            section = item.get("sourceSection")
            if section is not None and (not isinstance(section, str) or len(section) > 200):
                continue
        except (KeyError, TypeError, AttributeError):
            continue
        counts[level] += 1
        result.append(GeneratedQuestion(stem, level, explanation, page,
                                        nfc(section) if section else None, parsed))
    return result


async def generate(payload: dict[str, Any], config: dict[str, Any]) -> list[GeneratedQuestion]:
    """Core cung cấp khóa tệp; worker chỉ đọc kho đối tượng, không đọc CSDL Core."""
    data = await get_object(payload["storageKey"])
    document = read_pdf(data)
    if not document.has_text_layer:
        raise ValueError("E-QG-02")
    start, end = config["page_from"], config["page_to"]
    if start < 1 or end < start or end > document.page_count or end - start > 100:
        raise ValueError("E-QG-03")
    counts = bloom_counts(config["requested_count"], config["ratio_recognize"],
                          config["ratio_understand"], config["ratio_apply"])
    pages = document.pages[start - 1:end]
    context = "\n".join(f"[Trang {page.number}] {page.text}" for page in pages)
    instruction = (
        "Bạn là giảng viên tạo trắc nghiệm CHỈ từ nội dung tài liệu được cung cấp. "
        "Trả về duy nhất JSON object có key questions (array). Mỗi phần tử có stem, "
        "bloomLevel (recognize/understand/apply), explanation, sourcePage (số trang thật), "
        "sourceSection (có thể null), options (array 4-6 phần tử, mỗi phần tử có "
        "content và isCorrect boolean). Không bịa câu khi thiếu căn cứ; được trả ít hơn "
        "số lượng yêu cầu. CHỈ trả về JSON hợp lệ, không kèm giải thích, không bọc dấu ```."
    )
    collected: list[GeneratedQuestion] = []
    seen: set[str] = set()
    # Một phản hồi 50 câu thường vượt 8192 output tokens. Chia yêu cầu thành
    # các đợt tối đa 8 câu, giữ nguyên tỉ lệ đã tính và không lặp ý câu cũ.
    for level, target in counts.items():
        remaining = target
        while remaining:
            batch_size = min(remaining, 8)
            request = {"counts": {level: batch_size}, "language": config["language"],
                       "focus": nfc(config["ai_focus_note"] or ""), "pages": context,
                       "previousStems": [item.stem for item in collected]}
            batch = await _request_batch(instruction, request,
                                         pages={page.number for page in pages},
                                         limits={level: batch_size})
            fresh = [item for item in batch if item.stem.casefold() not in seen]
            if not fresh:
                break  # BR-07: ít ngữ cảnh thì báo đúng số câu có căn cứ.
            for item in fresh:
                seen.add(item.stem.casefold())
                collected.append(item)
            remaining -= len(fresh)
            if len(fresh) < batch_size:
                break
    if not collected:
        raise ValueError("Mô hình không sinh được câu hỏi hợp lệ")
    return collected


async def _request_batch(instruction: str, request: dict[str, Any], *,
                         pages: set[int], limits: dict[str, int]) -> list[GeneratedQuestion]:
    for attempt in range(3):
        try:
            response = await generate_structured(
                system_instruction=instruction,
                user_content=json.dumps(request, ensure_ascii=False),
                max_output_tokens=4096,
                timeout=60,
                max_retries=0,  # Ba lượt thử do worker quản lý ở vòng ngoài.
            )
            return validate_questions(response, pages=pages, limits=limits)
        except (LlmUnavailable, ValueError):
            if attempt == 2:
                raise
            await asyncio.sleep(2 ** attempt)
    raise RuntimeError("Không thể sinh đề")
