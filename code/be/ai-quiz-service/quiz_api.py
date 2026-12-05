"""REST nội bộ QLTN; Core kiểm quyền, dịch vụ này sở hữu dữ liệu bài thi."""

import hmac
import json
import os
from datetime import datetime, timedelta, timezone
from pathlib import Path
from uuid import UUID, uuid4

from ai_core.queue import publish
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import ValidationError

from quiz_contracts import CreateSet, Question, PublishExam, canonical_labels, grade_answers


MESSAGES = json.loads(Path(__file__).with_name("quiz_errors.json").read_text())


def abort(status, code):
    raise HTTPException(
        status,
        detail={
            "code": code,
            "message": MESSAGES.get(code, "Yêu cầu không hợp lệ hoặc không được phép."),
        },
    )


async def internal(request: Request):
    token = os.getenv("INTERNAL_SERVICE_TOKEN", "")
    if not token or not hmac.compare_digest(request.headers.get("x-internal-token", ""), token):
        abort(403, "E-SYS-403")


router = APIRouter(prefix="/quiz", dependencies=[Depends(internal)])


def camel(row):
    """Đổi tên cột SQL sang hợp đồng JSON dùng chung với Core."""
    def key(k):
        parts = k.split("_")
        return parts[0] + "".join(p.title() for p in parts[1:])

    return {key(k): v for k, v in dict(row).items()}


async def required(conn, table, id, lock=False):
    # table is always a literal from this module, never request input.
    query = f"SELECT * FROM {table} WHERE id=$1"
    if lock:
        query += " FOR UPDATE"
    row = await conn.fetchrow(query, id)
    if row is None:
        abort(404, "E-SYS-404")
    return row


async def editable(conn, id):
    row = await required(conn, "question_sets", id, True)
    if row["status"] not in ("pending_review", "approved"):
        abort(409, "E-SYS-409")
    return row


async def questions(conn, id, exam=False, reveal=True):
    if exam:
        table, parent, opt, fk = (
            "exam_questions", "exam_id", "exam_options", "exam_question_id",
        )
    else:
        table, parent, opt, fk = (
            "draft_questions", "question_set_id", "draft_options", "draft_question_id",
        )
    query = f"SELECT * FROM {table} WHERE {parent}=$1"
    if not exam:
        query += " AND status='active'"
    rows = await conn.fetch(query + " ORDER BY order_no,id", id)
    result = []
    for row in rows:
        item = camel(row)
        option_rows = await conn.fetch(
            f"SELECT * FROM {opt} WHERE {fk}=$1 ORDER BY label", row["id"],
        )
        item["options"] = [camel(option) for option in option_rows]
        if not reveal:
            # Đáp án và lời giải không được lọt vào màn đang làm bài.
            item.pop("explanation", None)
            for option in item["options"]:
                option.pop("isCorrect", None)
        if not exam:
            item.update(duplicateQuestionId=None, similarityScore=None)
        result.append(item)
    return result


@router.post("/sets")
async def create_set(body: CreateSet, request: Request):
    """Khóa theo tài liệu để hai request đồng thời không vượt hạn mức 20 lần."""
    id = uuid4()
    async with request.app.state.db.acquire() as conn:
        async with conn.transaction():
            await conn.execute(
                "SELECT pg_advisory_xact_lock(hashtextextended($1,0))",
                str(body.materialId),
            )
            count = await conn.fetchval(
                "SELECT count(*) FROM question_sets WHERE material_id=$1", body.materialId,
            )
            if count >= 20:
                abort(409, "E-QG-10")
            await conn.execute("""INSERT INTO question_sets
                (id,material_id,created_by,page_from,page_to,requested_count,ratio_recognize,ratio_understand,ratio_apply,language,ai_focus_note,status)
                VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'queued')""",
                id, body.materialId, body.createdBy, body.pageFrom, body.pageTo, body.requestedCount,
                body.ratioRecognize, body.ratioUnderstand, body.ratioApply, body.language, body.aiFocusNote)
            for quota in body.outcomeQuotas:
                await conn.execute("INSERT INTO set_outcome_quotas(id,question_set_id,outcome_id,requested_count) VALUES($1,$2,$3,$4)",
                                   uuid4(), id, quota.outcomeId, quota.requestedCount)
    try:
        await publish(
            request.app.state.queue_connection,
            "qltn.generate",
            {"questionSetId": str(id), "storageKey": body.storageKey,
             "courseId": str(body.courseId), "materialTopicCode": body.materialTopicCode},
        )
    except Exception:
        async with request.app.state.db.acquire() as conn:
            await conn.execute("UPDATE question_sets SET status='failed',failure_reason='Queue publish failed' WHERE id=$1 AND status='queued'", id)
        abort(503, "E-QG-11")
    return {"questionSetId": id, "status": "queued"}


@router.get("/sets")
async def list_sets(request: Request, materialId: UUID | None = None, createdBy: UUID | None = None):
    if materialId is None and createdBy is None:
        abort(400, "E-SYS-400")
    async with request.app.state.db.acquire() as conn:
        rows = await conn.fetch("SELECT * FROM question_sets WHERE ($1::uuid IS NULL OR material_id=$1) AND ($2::uuid IS NULL OR created_by=$2) ORDER BY created_at DESC", materialId, createdBy)
        return {"sets": [camel(r) for r in rows]}


@router.get("/sets/{id}")
async def get_set(id: UUID, request: Request):
    async with request.app.state.db.acquire() as conn:
        result = camel(await required(conn, "question_sets", id))
        result["questions"] = await questions(conn, id)
        return result


async def write_options(conn, id, options):
    await conn.execute("DELETE FROM draft_options WHERE draft_question_id=$1", id)
    for i, option in enumerate(options):
        await conn.execute(
            "INSERT INTO draft_options(id,draft_question_id,label,content,is_correct) "
            "VALUES($1,$2,$3,$4,$5)",
            uuid4(), id, chr(65 + i), option.content, option.isCorrect,
        )


@router.post("/sets/{id}/questions")
async def add_question(id: UUID, body: Question, request: Request):
    async with request.app.state.db.acquire() as conn:
        async with conn.transaction():
            await editable(conn, id)
            qid = uuid4()
            order = await conn.fetchval(
                "SELECT coalesce(max(order_no),0)+1 FROM draft_questions "
                "WHERE question_set_id=$1", id,
            )
            await conn.execute(
                """INSERT INTO draft_questions
                (id,question_set_id,order_no,stem,bloom_level,explanation,
                 outcome_id,outcome_source,is_manual,is_multi_answer)
                VALUES($1,$2,$3,$4,$5,$6,$7,'manual',true,$8)""",
                qid, id, order, body.stem, body.bloomLevel, body.explanation,
                body.outcomeId, sum(option.isCorrect for option in body.options) > 1,
            )
            await write_options(conn, qid, body.options)
    return {"id": qid}


@router.patch("/sets/{id}/questions/{qid}")
async def update_question(id: UUID, qid: UUID, body: dict, request: Request):
    allowed = {"stem", "explanation", "bloomLevel", "outcomeId", "options", "orderNo"}
    if not body or set(body) - allowed:
        abort(400, "E-SYS-400")
    async with request.app.state.db.acquire() as conn:
        async with conn.transaction():
            await editable(conn, id)
            row = await required(conn, "draft_questions", qid)
            if row["question_set_id"] != id or row["status"] != "active":
                abort(404, "E-SYS-404")
            old = {
                "stem": row["stem"], "explanation": row["explanation"],
                "bloomLevel": row["bloom_level"], "outcomeId": row["outcome_id"],
            }
            old_options = await conn.fetch(
                "SELECT * FROM draft_options WHERE draft_question_id=$1 ORDER BY label", qid,
            )
            old["options"] = [
                {"content": option["content"], "isCorrect": option["is_correct"]}
                for option in old_options
            ]
            data = Question(**{
                **old, **{key: value for key, value in body.items() if key != "orderNo"},
            })
            order = body.get("orderNo", row["order_no"])
            if type(order) is not int or order < 1:
                abort(400, "E-SYS-400")
            await conn.execute(
                """UPDATE draft_questions SET stem=$2,explanation=$3,bloom_level=$4,
                outcome_id=$5,is_multi_answer=$6,order_no=$7,
                outcome_source=CASE WHEN $8 THEN 'manual'::qg_outcome_source
                                    ELSE outcome_source END WHERE id=$1""",
                qid, data.stem, data.explanation, data.bloomLevel, data.outcomeId,
                sum(option.isCorrect for option in data.options) > 1,
                order, "outcomeId" in body,
            )
            if "options" in body:
                await write_options(conn, qid, data.options)
    return {"ok": True}


@router.delete("/sets/{id}/questions/{qid}")
async def delete_question(id: UUID, qid: UUID, request: Request):
    async with request.app.state.db.acquire() as conn:
        async with conn.transaction():
            await editable(conn, id)
            row = await required(conn, "draft_questions", qid)
            if row["question_set_id"] != id:
                abort(404, "E-SYS-404")
            await conn.execute("UPDATE draft_questions SET status='deleted' WHERE id=$1", qid)
    return {"ok": True}


@router.post("/sets/{id}/publish")
async def publish_exam(id: UUID, request: Request, body: dict):
    """Đóng băng câu nháp; không tạo dữ liệu ngân hàng trong phạm vi S5."""
    outcomes = body.pop("outcomes", [])  # Trusted metadata supplied by Core, never the browser.
    created_by = UUID(body.pop("createdBy"))
    data = PublishExam(**body)
    close = data.closeAt.astimezone(timezone.utc).replace(tzinfo=None)
    due = data.dueAt.astimezone(timezone.utc).replace(tzinfo=None) if data.dueAt else None
    if close <= datetime.now(timezone.utc).replace(tzinfo=None):
        abort(400,"E-SYS-400")
    async with request.app.state.db.acquire() as conn:
        async with conn.transaction():
            await editable(conn, id)
            qs = await questions(conn, id)
            if not qs:
                abort(400, "E-QG-09")
            codes = {outcome["id"]: outcome["code"] for outcome in outcomes}
            for q in qs:
                if not any(o["isCorrect"] for o in q["options"]):
                    abort(400, "E-QG-07")
                if outcomes and q["outcomeId"] is None:
                    abort(400, "E-QG-08")
                if q["outcomeId"] and str(q["outcomeId"]) not in codes:
                    abort(400, "E-QG-08")
            missing = [
                outcome["code"] for outcome in outcomes
                if not any(str(q["outcomeId"]) == outcome["id"] for q in qs)
            ]
            if missing and not data.confirmMissingOutcomes:
                return {"requiresConfirmation": True, "missingOutcomeCodes": missing}
            exam_id = uuid4()
            await conn.execute(
                """INSERT INTO quiz_exams
                (id,class_id,created_by,title,purpose,duration_minutes,due_at,
                 close_at,status,published_at)
                VALUES($1,$2,$3,$4,$5,$6,$7,$8,'published',now())""",
                exam_id, data.classId, created_by, data.title, data.purpose,
                data.durationMinutes, due, close,
            )
            for order, q in enumerate(qs, 1):
                eqid = uuid4()
                await conn.execute(
                    """INSERT INTO exam_questions
                    (id,exam_id,order_no,stem,bloom_level,outcome_id,outcome_code,
                     is_multi_answer,explanation)
                    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)""",
                    eqid, exam_id, order, q["stem"], q["bloomLevel"],
                    q["outcomeId"], codes.get(str(q["outcomeId"])),
                    q["isMultiAnswer"], q["explanation"],
                )
                for o in q["options"]:
                    await conn.execute(
                        "INSERT INTO exam_options(id,exam_question_id,label,content,is_correct) "
                        "VALUES($1,$2,$3,$4,$5)",
                        uuid4(), eqid, o["label"], o["content"], o["isCorrect"],
                    )
    return {"examId": exam_id, "status": "published", "missingOutcomeCodes": missing}


@router.get("/exams")
async def list_published_exams(request: Request, classId: UUID, studentId: UUID | None = None):
    """Chỉ trả metadata đề đã phát và trạng thái bài của đúng sinh viên."""
    if studentId is None:
        async with request.app.state.db.acquire() as conn:
            rows = await conn.fetch(
                """SELECT e.id,e.title,e.purpose,e.duration_minutes,e.due_at,
                          e.close_at,e.published_at,e.closed_early_at,
                          (SELECT count(*) FROM exam_questions q WHERE q.exam_id=e.id) AS question_count,
                          (SELECT count(DISTINCT a.student_id) FROM quiz_attempts a
                           WHERE a.exam_id=e.id AND a.status IN ('submitted','graded')) AS completed_count
                   FROM quiz_exams e
                   WHERE e.class_id=$1 AND e.status='published' AND e.published_at IS NOT NULL
                   ORDER BY e.published_at DESC,e.id DESC""", classId)
        return {"exams": [dict(camel(row), availability=exam_availability(row)) for row in rows]}
    async with request.app.state.db.acquire() as conn:
        rows = await conn.fetch(
            """SELECT e.id,e.title,e.purpose,e.duration_minutes,e.due_at,
                      e.close_at,e.published_at,e.closed_early_at,
                      a.id AS attempt_id,a.status AS attempt_status,
                      (SELECT count(*) FROM exam_questions q WHERE q.exam_id=e.id) AS question_count
               FROM quiz_exams e
               LEFT JOIN quiz_attempts a ON a.exam_id=e.id AND a.student_id=$2
               WHERE e.class_id=$1 AND e.status='published' AND e.published_at IS NOT NULL
               ORDER BY e.published_at DESC,e.id DESC""",
            classId, studentId,
        )
    exams = []
    for row in rows:
        item = camel(row)
        if row["attempt_status"] == "in_progress":
            async with request.app.state.db.acquire() as conn:
                async with conn.transaction():
                    attempt, exam = await own_attempt(conn, row["attempt_id"], studentId)
                    attempt = await finalize_if_expired(conn, attempt, exam)
                    item["attemptStatus"] = attempt["status"]
        item["availability"] = exam_availability(row)
        item["resultAvailable"] = (
            item["attemptStatus"] == "graded"
            and (row["purpose"] == "formative_weekly" or item["availability"] == "closed")
        )
        exams.append(item)
    return {"exams": exams}


def exam_availability(exam):
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    if now < exam["published_at"]:
        return "upcoming"
    if exam["closed_early_at"] or now >= exam["close_at"]:
        return "closed"
    return "open"


@router.get("/exams/{id}")
async def get_exam(id: UUID, request: Request):
    async with request.app.state.db.acquire() as conn:
        return camel(await required(conn,"quiz_exams",id))


def ensure_open(exam):
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    if (
        exam["status"] != "published"
        or exam["closed_early_at"]
        or not exam["published_at"]
        or now < exam["published_at"]
        or now >= exam["close_at"]
    ):
        abort(409, "E-SYS-409")


def deadline_at(attempt, exam):
    return min(attempt["started_at"] + timedelta(minutes=exam["duration_minutes"]), exam["close_at"])


def timeout_mode(attempt, exam):
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    if exam["closed_early_at"] and exam["closed_early_at"] < deadline_at(attempt, exam):
        return "closed_by_lecturer"
    if now >= deadline_at(attempt, exam):
        return "auto_timeout"
    return None


async def finalize_if_expired(conn, attempt, exam):
    mode = timeout_mode(attempt, exam)
    if attempt["status"] == "in_progress" and mode:
        await grade(conn, attempt, submit_mode=mode)
        return await required(conn, "quiz_attempts", attempt["id"])
    return attempt


@router.post("/exams/{id}/close-early")
async def close_exam(id: UUID, request: Request):
    async with request.app.state.db.acquire() as conn:
        async with conn.transaction():
            await required(conn,"quiz_exams",id,True)
            await conn.execute("UPDATE quiz_exams SET closed_early_at=coalesce(closed_early_at,now()) WHERE id=$1",id)
            exam = await required(conn, "quiz_exams", id)
            attempts = await conn.fetch("SELECT * FROM quiz_attempts WHERE exam_id=$1 AND status='in_progress' ORDER BY id FOR UPDATE", id)
            for attempt in attempts:
                await finalize_if_expired(conn, attempt, exam)
    return {"ok":True}


@router.post("/exams/{id}/attempts")
async def start_attempt(id: UUID, request: Request, body: dict):
    student = UUID(body["studentId"])
    async with request.app.state.db.acquire() as conn:
        async with conn.transaction():
            exam = await required(conn,"quiz_exams",id,True)
            row = await conn.fetchrow("SELECT * FROM quiz_attempts WHERE exam_id=$1 AND student_id=$2 FOR UPDATE", id, student)
            if row:
                row = await finalize_if_expired(conn, row, exam)
            else:
                ensure_open(exam)
                await conn.execute("INSERT INTO quiz_attempts(id,exam_id,student_id) VALUES($1,$2,$3) ON CONFLICT(exam_id,student_id) DO NOTHING",uuid4(),id,student)
                row = await conn.fetchrow("SELECT * FROM quiz_attempts WHERE exam_id=$1 AND student_id=$2 FOR UPDATE",id,student)
            if row["status"] != "in_progress":
                return {"attemptId":row["id"],"submitted":True}
            return {"attemptId":row["id"],"deadlineAt":deadline_at(row,exam),"questions":await questions(conn,id,True,False),"answers":[camel(a) for a in await conn.fetch("SELECT exam_question_id,selected_labels FROM attempt_answers WHERE attempt_id=$1",row["id"])]}


@router.get("/attempts/{id}")
async def attempt_metadata(id: UUID, request: Request):
    async with request.app.state.db.acquire() as conn:
        row = await required(conn,"quiz_attempts",id)
        return {"id":row["id"],"examId":row["exam_id"],"studentId":row["student_id"]}


async def own_attempt(conn,id,student):
    """Khóa exam trước attempt ở mọi nhánh để submit và chấm lại không đua nhau."""
    meta = await required(conn, "quiz_attempts", id)
    if meta["student_id"] != student:
        abort(403, "E-SYS-403")
    exam = await required(conn, "quiz_exams", meta["exam_id"], True)
    return await required(conn, "quiz_attempts", id, True), exam


@router.put("/attempts/{id}/answers/{qid}")
async def save_answer(id: UUID, qid: UUID, request: Request, body: dict):
    rejected = False
    async with request.app.state.db.acquire() as conn:
        async with conn.transaction():
            attempt, exam = await own_attempt(conn, id, UUID(body["studentId"]))
            attempt = await finalize_if_expired(conn, attempt, exam)
            if attempt["status"] == "in_progress":
                ensure_open(exam)
                q = await required(conn, "exam_questions", qid)
                if q["exam_id"] != exam["id"]:
                    abort(404, "E-SYS-404")
                option_rows = await conn.fetch(
                    "SELECT label FROM exam_options WHERE exam_question_id=$1", qid,
                )
                labels = {option["label"] for option in option_rows}
                selected = canonical_labels(body["selectedLabels"], labels)
                await conn.execute(
                    """INSERT INTO attempt_answers
                    (id,attempt_id,exam_question_id,selected_labels,saved_at)
                    VALUES($1,$2,$3,$4,now())
                    ON CONFLICT(attempt_id,exam_question_id)
                    DO UPDATE SET selected_labels=excluded.selected_labels,saved_at=now()""",
                    uuid4(), id, qid, selected,
                )
            else:
                rejected = True
    if rejected:
        abort(409, "E-SYS-409")
    return {"ok": True}


async def grade(conn,attempt,regrade=False,submit_mode="manual"):
    """Chấm lại snapshot; attempt đang làm không bị biến thành bài đã nộp."""
    qs = await questions(conn, attempt["exam_id"], True)
    expected = {
        str(question["id"]): "".join(
            option["label"] for option in question["options"] if option["isCorrect"]
        )
        for question in qs
    }
    rows = await conn.fetch(
        "SELECT * FROM attempt_answers WHERE attempt_id=$1", attempt["id"],
    )
    saved = {
        str(answer["exam_question_id"]): answer["selected_labels"] or ""
        for answer in rows
    }
    result = grade_answers(saved, expected)
    for question_id, correct in result["answers"].items():
        await conn.execute(
            """INSERT INTO attempt_answers(id,attempt_id,exam_question_id,is_correct)
            VALUES($1,$2,$3,$4)
            ON CONFLICT(attempt_id,exam_question_id)
            DO UPDATE SET is_correct=excluded.is_correct""",
            uuid4(), attempt["id"], UUID(question_id), correct,
        )
    if attempt["status"] != "in_progress" or not regrade:
        # Lần chấm đầu cập nhật bài nộp; chấm lại chỉ cập nhật bài đã nộp.
        await conn.execute(
            """UPDATE quiz_attempts
            SET previous_score=CASE WHEN $4 THEN score ELSE previous_score END,
                score=$2,correct_count=$3,status='graded',
                submitted_at=coalesce(submitted_at,now()),
                submit_mode=coalesce(submit_mode,$5::qg_submit_mode),
                regraded_at=CASE WHEN $4 THEN now() ELSE regraded_at END
            WHERE id=$1""",
            attempt["id"], result["score"], result["correctCount"], regrade, submit_mode,
        )


async def result_response(conn,attempt,exam):
    if attempt["status"] != "graded":
        abort(409, "E-SYS-409")
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    if (
        exam["purpose"] == "official_exam"
        and not exam["closed_early_at"]
        and now < exam["close_at"]
    ):
        return {"submitted": True, "locked": True, "score": None}
    qs = await questions(conn, exam["id"], True)
    rows = await conn.fetch(
        "SELECT * FROM attempt_answers WHERE attempt_id=$1", attempt["id"],
    )
    answers = [camel(answer) for answer in rows]
    correct = {answer["examQuestionId"]: answer["isCorrect"] for answer in answers}
    bloom = {
        level: {
            "correct": sum(
                bool(correct.get(question["id"]))
                for question in qs if question["bloomLevel"] == level
            ),
            "total": sum(question["bloomLevel"] == level for question in qs),
        }
        for level in ("recognize", "understand", "apply")
    }
    return {
        **camel(attempt), "questions": qs, "answers": answers,
        "bloomBreakdown": bloom, "totalCount": len(qs),
    }


@router.post("/attempts/{id}/submit")
async def submit(id: UUID, request: Request, body: dict):
    async with request.app.state.db.acquire() as conn:
        async with conn.transaction():
            attempt, exam = await own_attempt(conn, id, UUID(body["studentId"]))
            attempt = await finalize_if_expired(conn, attempt, exam)
            if attempt["status"] == "in_progress":
                await grade(conn, attempt)
            current = await required(conn, "quiz_attempts", id)
            return await result_response(conn, current, exam)


@router.get("/attempts/{id}/result")
async def result(id: UUID, request: Request, studentId: UUID):
    async with request.app.state.db.acquire() as conn:
        async with conn.transaction():
            attempt, exam = await own_attempt(conn, id, studentId)
            attempt = await finalize_if_expired(conn, attempt, exam)
            return await result_response(conn, attempt, exam)


@router.post("/exams/{id}/questions/{qid}/regrade")
async def regrade(id: UUID, qid: UUID, request: Request, body: dict):
    """Sửa đáp án trên snapshot và chấm lại mọi bài đã nộp trong một giao dịch."""
    async with request.app.state.db.acquire() as conn:
        async with conn.transaction():
            await required(conn, "quiz_exams", id, True)
            q = await required(conn, "exam_questions", qid)
            if q["exam_id"] != id:
                abort(404, "E-SYS-404")
            option_rows = await conn.fetch(
                "SELECT label FROM exam_options WHERE exam_question_id=$1", qid,
            )
            labels = {option["label"] for option in option_rows}
            selected = canonical_labels(body["correctLabels"], labels, allow_empty=False)
            await conn.execute(
                "UPDATE exam_options SET is_correct=(position(label in $2)>0) "
                "WHERE exam_question_id=$1", qid, selected,
            )
            await conn.execute(
                "UPDATE exam_questions SET is_multi_answer=$2 WHERE id=$1",
                qid, len(selected) > 1,
            )
            attempts = await conn.fetch(
                "SELECT * FROM quiz_attempts WHERE exam_id=$1 ORDER BY id FOR UPDATE", id,
            )
            for attempt in attempts:
                await grade(conn, attempt, True)
    return {"ok": True, "affectedAttempts": len(attempts)}


def install(app):
    """Lắp router và giữ mã lỗi đặc tả khi trả về Core."""
    app.include_router(router)

    @app.exception_handler(HTTPException)
    async def http_error(request,exc):
        detail = exc.detail if isinstance(exc.detail, dict) else {"code": "E-SYS-400"}
        return JSONResponse(status_code=exc.status_code, content=detail)

    def validation_body(exc):
        code = next((item for item in MESSAGES if item in str(exc)), "E-SYS-400")
        return {
            "code": code,
            "message": MESSAGES.get(code, "Dữ liệu yêu cầu không hợp lệ."),
        }

    @app.exception_handler(RequestValidationError)
    @app.exception_handler(ValidationError)
    async def validation_error(request,exc):
        return JSONResponse(status_code=400, content=validation_body(exc))

    @app.exception_handler(ValueError)
    async def value_error(request,exc):
        return JSONResponse(status_code=400, content=validation_body(exc))

@router.post('/sets/{id}/cancel')
async def cancel_set(id: UUID, request: Request):
    async with request.app.state.db.acquire() as conn:
        async with conn.transaction():
            row = await required(conn,'question_sets',id,True)
            if row['status'] not in ('queued','processing','failed'):
                abort(409,'E-SYS-409')
            await conn.execute("UPDATE question_sets SET status='cancelled',completed_at=now() WHERE id=$1",id)
    return {'ok':True}


@router.post('/sets/{id}/retry')
async def retry_set(id: UUID, request: Request, body: dict):
    storage_key = body.get('storageKey')
    try:
        course_id = str(UUID(body['courseId']))
    except (KeyError, TypeError, ValueError):
        abort(400,'E-SYS-400')
    topic_code = body.get('materialTopicCode')
    if (not isinstance(storage_key,str) or not storage_key
            or (topic_code is not None and not isinstance(topic_code,str))):
        abort(400,'E-SYS-400')
    async with request.app.state.db.acquire() as conn:
        async with conn.transaction():
            row = await required(conn,'question_sets',id,True)
            if row['status'] != 'failed':
                abort(409,'E-SYS-409')
            await conn.execute("UPDATE question_sets SET status='queued',failure_reason=NULL,completed_at=NULL WHERE id=$1",id)
    try:
        await publish(request.app.state.queue_connection,'qltn.generate',
                      {'questionSetId':str(id),'storageKey':storage_key,
                       'courseId':course_id,'materialTopicCode':topic_code})
    except Exception:
        async with request.app.state.db.acquire() as conn:
            await conn.execute("UPDATE question_sets SET status='failed',failure_reason='Queue publish failed' WHERE id=$1 AND status='queued'",id)
        abort(503,'E-QG-11')
    return {'questionSetId':id,'status':'queued'}


@router.get('/diagnostics')
async def diagnostics(request: Request, classId: UUID, studentId: UUID):
    """Chẩn đoán từ bài đã chấm của đúng sinh viên/lớp cho LTHT; không lộ đáp án."""
    async with request.app.state.db.acquire() as conn:
        summary = await conn.fetchrow("""SELECT count(*) AS attempt_count,
            coalesce(round(avg(a.score)::numeric,1),0) AS average_score
            FROM quiz_attempts a JOIN quiz_exams e ON e.id=a.exam_id
            WHERE e.class_id=$1 AND a.student_id=$2 AND a.status='graded'
              AND a.submitted_at IS NOT NULL""", classId, studentId)
        wrong = await conn.fetch("""SELECT q.topic_id,
            count(*) FILTER(WHERE aa.is_correct=false) AS wrong_count,
            count(*) AS total_count
            FROM quiz_attempts a JOIN quiz_exams e ON e.id=a.exam_id
            JOIN attempt_answers aa ON aa.attempt_id=a.id
            JOIN exam_questions eq ON eq.id=aa.exam_question_id
            LEFT JOIN question_versions qv ON qv.id=eq.question_version_id
            LEFT JOIN questions q ON q.id=qv.question_id
            WHERE e.class_id=$1 AND a.student_id=$2 AND a.status='graded'
              AND a.submitted_at IS NOT NULL
            GROUP BY q.topic_id ORDER BY q.topic_id NULLS LAST""", classId, studentId)
        process = await conn.fetch("""SELECT DISTINCT q.topic_id FROM questions q
            WHERE q.purpose='formative_weekly' AND q.status='active'
              AND q.topic_id IS NOT NULL AND q.course_id IN (
                SELECT DISTINCT q2.course_id FROM quiz_exams e
                JOIN exam_questions eq ON eq.exam_id=e.id
                JOIN question_versions qv ON qv.id=eq.question_version_id
                JOIN questions q2 ON q2.id=qv.question_id
                WHERE e.class_id=$1)
            ORDER BY q.topic_id""", classId)
    return {"attemptCount": summary["attempt_count"],
            "averageScore": float(summary["average_score"]),
            "wrongByTopic": [{"topicId": str(row["topic_id"]) if row["topic_id"] else None,
                              "wrongCount": row["wrong_count"], "totalCount": row["total_count"]}
                             for row in wrong],
            "topicsWithProcessQuestions": [str(row["topic_id"]) for row in process]}
