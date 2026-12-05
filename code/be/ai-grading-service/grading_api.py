"""REST nội bộ CBTL; Core chịu trách nhiệm xác thực người dùng và quyền lớp."""

import asyncio
import hmac
import json
import logging
import os
from datetime import datetime, timezone
from decimal import Decimal
from uuid import UUID, uuid4
from pathlib import Path

from ai_core import publish
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import JSONResponse
import httpx

from grading_contracts import score, total_score, validate_rubric
from grading import suggest_rubric
from store import SQL

MESSAGES = json.loads(Path(__file__).with_name("grading_errors.json").read_text())
logger = logging.getLogger(__name__)


def abort(status: int, code: str):
    raise HTTPException(status, detail={"code": code, "message": MESSAGES.get(code, "Yêu cầu không hợp lệ.")})


async def internal(request: Request):
    expected = os.getenv("INTERNAL_SERVICE_TOKEN", "")
    if not expected or not hmac.compare_digest(request.headers.get("x-internal-token", ""), expected):
        abort(403, "E-SYS-403")


router = APIRouter(prefix="/grading", dependencies=[Depends(internal)])


def camel(row):
    return {key.split("_")[0] + "".join(part.title() for part in key.split("_")[1:]):
            str(value) if isinstance(value, (Decimal, UUID)) else value
            for key, value in dict(row).items()}


def assignment_view(row):
    item = camel(row)
    key = item.pop("promptAttachmentKey", None)
    name = item.pop("promptAttachmentName", None)
    size = item.pop("promptAttachmentSizeBytes", None)
    item["promptAttachment"] = ({"storageKey": key, "fileName": name, "sizeBytes": size}
                                if key is not None else None)
    return item


def without_attachment_key(assignment: dict):
    attachment = assignment.get("promptAttachment")
    if not attachment:
        return assignment
    return {**assignment, "promptAttachment": {
        key: value for key, value in attachment.items() if key != "storageKey"}}


def ensure_class(actual: UUID | None, requested: UUID | str | None):
    if requested is not None and actual is not None and actual != UUID(str(requested)):
        abort(403, "E-SYS-403")


async def check_assignment_class(conn, assignment_id: UUID, requested: UUID | str | None):
    if requested is not None:
        actual = await conn.fetchval(SQL['class_scope.assignment'], assignment_id)
        ensure_class(actual, requested)


def now_utc():
    return datetime.now(timezone.utc).replace(tzinfo=None)


def parse_time(value: str):
    parsed = datetime.fromisoformat(value)
    if parsed.tzinfo is None:
        abort(400, "E-EG-01")
    return parsed.astimezone(timezone.utc).replace(tzinfo=None)


@router.post("/assignments")
async def create_assignment(request: Request, body: dict):
    if (len(body.get("title", "").strip()) < 5 or not body.get("prompt", "").strip()
            or not 1 <= body.get("regradeWindowDays", 7) <= 30):
        abort(400, "E-EG-01")
    assignment_id = uuid4()
    async with request.app.state.db.acquire() as conn:
        await conn.execute(
            SQL['create_assignment.01'],
            assignment_id, UUID(body["classId"]), UUID(body["createdBy"]),
            body["title"], body["prompt"], body.get("modelAnswer"),
            parse_time(body["dueAt"]), parse_time(body["closeAt"]), body.get("regradeWindowDays", 7))
    return without_attachment_key(await get_assignment(assignment_id, request))


@router.get("/assignments")
async def list_assignments(request: Request, classId: UUID):
    async with request.app.state.db.acquire() as conn:
        rows = await conn.fetch(SQL['list_assignments.01'], classId)
    return {"assignments": [without_attachment_key(assignment_view(row)) for row in rows]}


@router.get("/assignments/{id}")
async def get_assignment(id: UUID, request: Request):
    async with request.app.state.db.acquire() as conn:
        row = await conn.fetchrow(SQL['get_assignment.01'], id)
        if not row:
            abort(404, "E-SYS-404")
        criteria = await conn.fetch(SQL['get_assignment.02'], id)
    return {**assignment_view(row), "criteria": [camel(item) for item in criteria]}


@router.get("/assignments/{id}/full")
async def full_assignment(id: UUID, request: Request):
    data = await get_assignment(id, request)
    data.pop("criteria")
    outcomes = await fetch_class_outcomes(data["classId"])
    rubric = await rubric_view(id, request, outcomes)
    return {"assignment": data,
            "rubric": rubric}


@router.put("/assignments/{id}/prompt-attachment")
async def put_prompt_attachment(id: UUID, request: Request, body: dict):
    if (not isinstance(body.get("storageKey"), str) or not body["storageKey"]
            or not isinstance(body.get("fileName"), str) or not body["fileName"]
            or not body["fileName"].lower().endswith(".pdf")
            or type(body.get("sizeBytes")) is not int
            or not 0 < body["sizeBytes"] <= 20 * 1024 * 1024):
        abort(400, "E-EG-04")
    async with request.app.state.db.acquire() as conn:
        async with conn.transaction():
            assignment = await conn.fetchrow(SQL['update_assignment.01'], id)
            if not assignment:
                abort(404, "E-SYS-404")
            if assignment["status"] == "closed" or await conn.fetchval(SQL['update_assignment.02'], id):
                abort(409, "E-EG-02")
            row = await conn.fetchrow(SQL['prompt_attachment.update'], id, body["storageKey"],
                                      body["fileName"], body["sizeBytes"])
    return without_attachment_key(assignment_view(row))


@router.delete("/assignments/{id}/prompt-attachment")
async def delete_prompt_attachment(id: UUID, request: Request):
    async with request.app.state.db.acquire() as conn:
        async with conn.transaction():
            assignment = await conn.fetchrow(SQL['update_assignment.01'], id)
            if not assignment:
                abort(404, "E-SYS-404")
            if assignment["status"] == "closed" or await conn.fetchval(SQL['update_assignment.02'], id):
                abort(409, "E-EG-02")
            row = await conn.fetchrow(SQL['prompt_attachment.clear'], id)
    return without_attachment_key(assignment_view(row))


async def fetch_class_outcomes(class_id: str) -> list[dict]:
    """Đọc chuẩn đang hiệu lực từ Core; giữ GET dùng được trước khi Core mở tuyến mới."""
    base = os.getenv("CORE_URL", "http://core-service:3000").rstrip("/")
    try:
        async with httpx.AsyncClient(timeout=5) as client:
            response = await client.get(
                f"{base}/api/internal/classes/{class_id}/outcomes",
                headers={"x-internal-token": os.getenv("INTERNAL_SERVICE_TOKEN", "")})
        if response.status_code == 404:
            logger.warning("Core chưa có tuyến chuẩn đầu ra theo lớp; độ phủ tạm để rỗng")
            return []
        response.raise_for_status()
        return response.json()["outcomes"]
    except httpx.RequestError:
        logger.warning("Không đọc được chuẩn đầu ra của lớp %s từ Core", class_id)
        return []


@router.patch("/assignments/{id}")
async def update_assignment(id: UUID, request: Request, body: dict):
    async with request.app.state.db.acquire() as conn:
        async with conn.transaction():
            assignment = await conn.fetchrow(SQL['update_assignment.01'], id)
            if not assignment:
                abort(404, "E-SYS-404")
            existing = await conn.fetchval(SQL['update_assignment.02'], id)
            if assignment["status"] == "closed":
                abort(409, "E-EG-03")
            if existing and any(key in body for key in ("title", "prompt", "modelAnswer")):
                abort(409, "E-EG-02")
            due = parse_time(body["dueAt"]) if "dueAt" in body else assignment["due_at"]
            close = parse_time(body["closeAt"]) if "closeAt" in body else assignment["close_at"]
            if ((assignment["status"] == "published" and
                 (close < due or (not existing and due <= now_utc())))
                    or (existing and (due < assignment["due_at"] or close < assignment["close_at"]))
                    or not 1 <= body.get("regradeWindowDays", assignment["regrade_window_days"]) <= 30):
                abort(400, "E-EG-01")
            await conn.execute(SQL['update_assignment.03'],
                               id, body.get("title", assignment["title"]),
                               body.get("prompt", assignment["prompt"]),
                               body.get("modelAnswer", assignment["model_answer"]),
                               due, close)
            if "regradeWindowDays" in body:
                await conn.execute(SQL['update_assignment.04'], id, body["regradeWindowDays"])
    return without_attachment_key(await get_assignment(id, request))


@router.put("/assignments/{id}/rubric")
async def update_rubric(id: UUID, request: Request, body: dict):
    criteria = body.get("criteria", [])
    validate_rubric(criteria, publish=False)
    async with request.app.state.db.acquire() as conn:
        async with conn.transaction():
            assignment = await conn.fetchrow(SQL['update_rubric.01'], id)
            if not assignment:
                abort(404, "E-SYS-404")
            existing = await conn.fetchval(SQL['update_rubric.02'], id)
            if existing:
                abort(409, "E-EG-02")
            await conn.execute(SQL['update_rubric.03'], id)
            outcome_map = {item["id"]: item for item in body.get("outcomes", [])}
            for order, item in enumerate(criteria, 1):
                outcome = outcome_map.get(item.get("outcomeId"))
                await conn.execute(SQL['update_rubric.04'], uuid4(), id,
                                   item["code"], item["description"], score(item["maxScore"]), order,
                                   UUID(item["outcomeId"]) if item.get("outcomeId") else None,
                                   bool(outcome and "essay" not in outcome.get("assessmentForms", [])))
    return await rubric_view(id, request, body.get("outcomes", []))


async def rubric_view(id: UUID, request: Request, outcomes: list[dict]):
    async with request.app.state.db.acquire() as conn:
        rows = await conn.fetch(SQL['rubric_view.01'], id)
    items = [camel(row) for row in rows]
    coverage = []
    for outcome in outcomes:
        matching = [row for row in rows if str(row["outcome_id"]) == outcome["id"]]
        coverage.append({"outcomeId": outcome["id"], "outcomeCode": outcome["code"],
                         "points": f"{sum((row['max_score'] for row in matching), Decimal('0')):.2f}",
                         "criterionCount": len(matching)})
        for item in items:
            if item["outcomeId"] == outcome["id"]:
                item["outcomeCode"] = outcome["code"]
                item["warnFormMismatch"] = "essay" not in outcome.get("assessmentForms", [])
    return {"criteria": items, "coverage": coverage,
            "totalScore": f"{sum((row['max_score'] for row in rows), Decimal('0')):.2f}",
            "unmappedCriterionCount": sum(row["outcome_id"] is None for row in rows)}


@router.post("/assignments/{id}/rubric/suggest")
async def suggest_assignment_rubric(id: UUID, request: Request, body: dict):
    async with request.app.state.db.acquire() as conn:
        assignment = await conn.fetchrow(SQL['suggest_assignment_rubric.01'], id)
    if not assignment:
        abort(404, "E-SYS-404")
    return {"criteria": await suggest_rubric(assignment["prompt"], assignment["model_answer"],
                                               body.get("outcomes", []))}


@router.post("/assignments/{id}/publish")
async def publish_assignment(id: UUID, request: Request):
    async with request.app.state.db.acquire() as conn:
        async with conn.transaction():
            assignment = await conn.fetchrow(SQL['publish_assignment.01'], id)
            if not assignment:
                abort(404, "E-SYS-404")
            rows = await conn.fetch(SQL['publish_assignment.02'], id)
            validate_rubric([{"code": row["code"], "description": row["description"],
                              "maxScore": row["max_score"]} for row in rows], publish=True)
            if assignment["due_at"] <= now_utc() or assignment["close_at"] < assignment["due_at"]:
                abort(400, "E-EG-01")
            await conn.execute(SQL['publish_assignment.03'], id)
    return without_attachment_key(await get_assignment(id, request))


@router.get("/assignments/{id}/submissions")
async def list_submissions(id: UUID, request: Request):
    async with request.app.state.db.acquire() as conn:
        rows = await conn.fetch(SQL['list_submissions.01'], id)
    return {"submissions": [{**camel(row), "submissionId": row["id"]} for row in rows]}


@router.get("/assignments/{id}/submissions/{studentId}")
async def own_submission(id: UUID, studentId: UUID, request: Request):
    async with request.app.state.db.acquire() as conn:
        row = await conn.fetchrow(SQL['own_submission.01'], id, studentId)
    item = camel(row) if row else None
    if item and item["status"] not in ("published", "republished"):
        for hidden in ("aiTotalScore", "finalTotalScore", "gradingError", "approvedBy", "approvedAt"):
            item.pop(hidden, None)
    full = await full_assignment(id, request)
    assignment = full["assignment"]
    assignment.pop("modelAnswer", None)
    assignment = without_attachment_key(assignment)
    result = {"assignment": assignment, "rubric": full["rubric"], "submission": item}
    if item and item["status"] in ("published", "republished"):
        async with request.app.state.db.acquire() as conn:
            scores = await conn.fetch(SQL['own_submission.02'], row["id"])
        result["criterionScores"] = [camel(score_row) for score_row in scores]
    return result


@router.put("/assignments/{id}/draft")
async def save_draft(id: UUID, request: Request, body: dict):
    studentId = UUID(body["studentId"])
    draft = body.get("draftText", "")
    if not isinstance(draft, str) or len(draft) > 50000:
        abort(400, "E-EG-04")
    async with request.app.state.db.acquire() as conn:
        async with conn.transaction():
            assignment = await conn.fetchrow(SQL['save_draft.01'], id)
            if not assignment or assignment["status"] != "published" or now_utc() >= assignment["close_at"]:
                abort(409, "E-EG-03")
            row = await conn.fetchrow(SQL['save_draft.02'], id, studentId)
            if row and row["status"] not in ("not_submitted", "submitted"):
                abort(409, "E-EG-02")
            row = await conn.fetchrow(SQL['save_draft.03'], uuid4(), id, studentId, draft)
    return {"draftSavedAt": row["draft_saved_at"]}


@router.post("/assignments/{id}/submissions")
async def save_submission(id: UUID, request: Request, body: dict):
    studentId = UUID(body["studentId"])
    async with request.app.state.db.acquire() as conn:
        async with conn.transaction():
            assignment = await conn.fetchrow(SQL['save_submission.01'], id)
            if not assignment or assignment["status"] != "published" or now_utc() >= assignment["close_at"]:
                abort(409, "E-EG-03")
            existing = await conn.fetchrow(SQL['save_submission.02'], id, studentId)
            if existing and existing["status"] not in ("not_submitted", "submitted"):
                abort(409, "E-EG-02")
            content = body.get("contentText")
            if not isinstance(content, str) or not content.strip() or len(content) > 50000:
                abort(400, "E-EG-04")
            row = await conn.fetchrow(SQL['save_submission.03'],
                               uuid4(), id, studentId, content, now_utc() > assignment["due_at"])
    return {"submissionId": row["id"], "isLate": row["is_late"], "version": row["version"]}


@router.post("/assignments/{id}/submissions/file")
async def save_file_submission(id: UUID, request: Request, body: dict):
    if (body.get("fileType") != "pdf" or not isinstance(body.get("sizeBytes"), int)
            or not 0 < body["sizeBytes"] <= 20 * 1024 * 1024
            or not body.get("fileName", "").lower().endswith(".pdf")
            or not body.get("storageKey")):
        abort(400, "E-EG-04")
    student = UUID(body["studentId"])
    async with request.app.state.db.acquire() as conn:
        async with conn.transaction():
            assignment = await conn.fetchrow(SQL['save_file_submission.01'], id)
            if not assignment or assignment["status"] != "published" or now_utc() >= assignment["close_at"]:
                abort(409, "E-EG-03")
            existing = await conn.fetchrow(SQL['save_file_submission.02'], id, student)
            if existing and existing["status"] not in ("not_submitted", "submitted"):
                abort(409, "E-EG-02")
            row = await conn.fetchrow(SQL['save_file_submission.03'],
                uuid4(), id, student, body["fileName"], body["storageKey"],
                now_utc() > assignment["due_at"])
    return {"submissionId": row["id"], "isLate": row["is_late"],
            "version": row["version"], "fileName": body["fileName"]}


@router.post("/submissions/{id}/confirm")
async def confirm_submission(id: UUID, request: Request, body: dict):
    async with request.app.state.db.acquire() as conn:
        async with conn.transaction():
            row = await conn.fetchrow(SQL['confirm_submission.01'], id)
            if row:
                await conn.execute(SQL['confirm_submission.02'], id)
    if not row:
        abort(409, "E-EG-02")
    key = str(uuid4())
    try:
        await publish(request.app.state.queue_connection, "cbtl.grade",
                      {"submissionId": str(id), "idempotencyKey": key})
    except Exception:
        async with request.app.state.db.acquire() as conn:
            await conn.execute(SQL['confirm_submission.03'], id)
        raise
    return {"status": "grading", "lockedAt": now_utc()}


@router.get("/submissions/{id}")
async def get_submission(id: UUID, request: Request):
    async with request.app.state.db.acquire() as conn:
        row = await conn.fetchrow(SQL['get_submission.01'], id)
        if not row:
            abort(404, "E-SYS-404")
    return camel(row)


@router.get("/submissions/{id}/detail")
async def submission_detail(id: UUID, request: Request, classId: UUID | None = None):
    async with request.app.state.db.acquire() as conn:
        row = await conn.fetchrow(SQL['submission_detail.01'], id)
        if not row:
            abort(404, "E-SYS-404")
        await check_assignment_class(conn, row["assignment_id"], classId)
        criteria = await conn.fetch(SQL['submission_detail.02'], row["assignment_id"])
        scores = await conn.fetch(SQL['submission_detail.03'], id, row["assignment_id"])
        changes = await conn.fetch(SQL['submission_detail.04'], id)
    return {"submission": camel(row), "rubric": {"criteria": [camel(item) for item in criteria]},
            "scores": [camel(item) for item in scores], "aiTotalScore": str(row["ai_total_score"]) if row["ai_total_score"] is not None else None,
            "scoreChangeLog": [camel(item) for item in changes], "gradingError": row["grading_error"]}


@router.post("/submissions/{id}/approve")
async def approve_submission(id: UUID, request: Request, body: dict):
    async with request.app.state.db.acquire() as conn:
        async with conn.transaction():
            row = await conn.fetchrow(SQL['approve_submission.01'], id)
            if not row:
                abort(409, "E-EG-02")
            await check_assignment_class(conn, row["assignment_id"], body.get("classId"))
            if row["status"] not in ("pending_review", "grading_error"):
                abort(409, "E-EG-02")
            values = await conn.fetch(SQL['approve_submission.02'], id, row["assignment_id"])
            if not values or any(value["final_score"] is None or value["final_score"] < 0
                                 or value["final_score"] > value["max_score"] for value in values):
                abort(400, "E-EG-01")
            total = total_score([value["final_score"] for value in values])
            await conn.execute(SQL['approve_submission.03'],
                               id, total, UUID(body["approvedBy"]))
    return {"status": "approved", "finalTotalScore": total}


@router.put("/submissions/{id}/scores")
async def save_scores(id: UUID, request: Request, body: dict):
    async with request.app.state.db.acquire() as conn:
        async with conn.transaction():
            submission = await conn.fetchrow(SQL['save_scores.01'], id)
            if not submission:
                abort(409, "E-EG-02")
            await check_assignment_class(conn, submission["assignment_id"], body.get("classId"))
            if submission["status"] not in ("pending_review", "grading_error", "approved", "published", "republished"):
                abort(409, "E-EG-02")
            published = submission["status"] in ("published", "republished")
            criteria = await conn.fetch(SQL['save_scores.02'], submission["assignment_id"])
            allowed = {str(row["id"]): row["max_score"] for row in criteria}
            entries = body.get("scores", [])
            if {item.get("criterionId") for item in entries} != set(allowed) or len(entries) != len(allowed):
                abort(400, "E-EG-01")
            reason = body.get("reason", "")
            if published and len(reason.strip()) < 10:
                abort(400, "E-EG-01")
            values = []
            changed = False
            for item in entries:
                criterion_id = item["criterionId"]
                value = score(item["finalScore"])
                if value < 0 or value > allowed[criterion_id]:
                    abort(400, "E-EG-01")
                values.append(value)
                previous = await conn.fetchval(SQL['save_scores.03'], id, UUID(criterion_id))
                if published and previous is not None and previous != value:
                    changed = True
                    await conn.execute(SQL['save_scores.04'],
                                       uuid4(), id, UUID(criterion_id), previous, value, reason, UUID(body["changedBy"]))
                await conn.execute(SQL['save_scores.05'], uuid4(), id, UUID(criterion_id),
                                   value, item.get("lecturerFeedback"), submission["status"] == "grading_error")
            await conn.execute(SQL['save_scores.06'], id, total_score(values), changed)
    return {"finalTotalScore": total_score(values),
            "changedAfterPublish": submission["changed_after_publish"] or changed}


@router.post("/submissions/{id}/regrade-ai")
async def regrade_ai(id: UUID, request: Request, body: dict | None = None):
    key = str(uuid4())
    async with request.app.state.db.acquire() as conn:
        async with conn.transaction():
            if body and body.get("classId") is not None:
                actual = await conn.fetchval(SQL['class_scope.submission'], id)
                ensure_class(actual, body["classId"])
            row = await conn.fetchrow(SQL['regrade_ai.01'], id)
    if not row:
        abort(409, "E-EG-02")
    try:
        await publish(request.app.state.queue_connection, "cbtl.grade",
                      {"submissionId": str(id), "idempotencyKey": key})
    except Exception:
        async with request.app.state.db.acquire() as conn:
            await conn.execute(SQL['regrade_ai.02'], id)
        raise
    return {"ok": True, "status": "grading"}


@router.post("/assignments/{id}/publish-scores")
async def publish_scores(id: UUID, request: Request, body: dict):
    async with request.app.state.db.acquire() as conn:
        async with conn.transaction():
            assignment = await conn.fetchrow(SQL['publish_scores.01'], id)
            if not assignment:
                abort(409, "E-EG-02")
            ensure_class(assignment["class_id"], body.get("classId"))
            if assignment["status"] not in ("published", "closed"):
                abort(409, "E-EG-02")
            rows = await conn.fetch(SQL['publish_scores.02'], id)
            held = await conn.fetch(SQL['publish_scores.03'], id)
            publish_ids = [row["id"] for row in rows]
            await conn.execute(SQL['publish_scores.04'], publish_ids)
            await conn.execute(SQL['publish_scores.05'], publish_ids, UUID(body["publishedBy"]))
            await conn.execute(SQL['publish_scores.06'], id)
    return {"publishedCount": len(rows), "heldBackCount": len(held),
            "heldBack": [{"submissionId": item["id"]} for item in held]}


async def close_due_assignments(app):
    """Khóa bài đúng hạn; cập nhật trạng thái trước khi phát việc để không chấm trùng."""
    async with app.state.db.acquire() as conn:
        async with conn.transaction():
            await conn.execute(SQL['close_due_assignments.01'])
            assignments = await conn.fetch(SQL['close_due_assignments.02'])
            ids = [item["id"] for item in assignments]
            await conn.execute(SQL['close_due_assignments.03'], ids)
            rows = await conn.fetch(SQL['close_due_assignments.04'], ids)
            recovering = await conn.fetch(SQL['close_due_assignments.05'])
            stalled = await conn.fetch(SQL['close_due_assignments.06'])
            rows = list(rows) + list(recovering) + [row for row in stalled if row["status"] == "grading"]
    for row in rows:
        await publish(app.state.queue_connection, "cbtl.grade",
                      {"submissionId": str(row["id"]), "idempotencyKey": str(uuid4())})


async def maintenance(app):
    while True:
        try:
            await close_due_assignments(app)
        except asyncio.CancelledError:
            raise
        except Exception:
            import logging
            logging.getLogger(__name__).exception("Không khóa được bài đến hạn")
        await asyncio.sleep(15)


def install(app):
    app.include_router(router)

    @app.exception_handler(HTTPException)
    async def http_error(_request, exc):
        return JSONResponse(status_code=exc.status_code, content=exc.detail)

    @app.exception_handler(ValueError)
    async def validation_error(_request, _exc):
        return JSONResponse(status_code=400, content={"code": "E-EG-01"})
