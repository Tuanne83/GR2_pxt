"""Các tuyến nội bộ của lộ trình; Core xác thực người dùng và thành viên lớp."""

import hmac
import json
import os
from pathlib import Path
from decimal import Decimal
from uuid import UUID, uuid4

import asyncpg
from ai_core import publish
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import JSONResponse, Response

from path_contracts import validate_goal
from store import camel, path_view

MESSAGES = json.loads(Path(__file__).with_name("path_errors.json").read_text())


def abort(status, code, **extra):
    raise HTTPException(status, {"code": code, "message": MESSAGES.get(code, code), **extra})


async def internal(request: Request):
    token = os.getenv("INTERNAL_SERVICE_TOKEN", "")
    if not token or not hmac.compare_digest(request.headers.get("x-internal-token", ""), token):
        abort(403, "E-SYS-403")


router = APIRouter(prefix="/paths", dependencies=[Depends(internal)])


async def current_path(conn, enrollment_id: UUID, class_id: UUID | None = None):
    row = await conn.fetchrow("""SELECT * FROM learning_paths WHERE enrollment_id=$1
        AND ($2::uuid IS NULL OR class_id=$2) AND status IN ('active','completed')
        ORDER BY version_no DESC LIMIT 1""", enrollment_id, class_id)
    if not row:
        return None
    used = await conn.fetchval("SELECT count(*) FROM learning_paths WHERE enrollment_id=$1", enrollment_id)
    return await path_view(conn, row, used_quota=used)


@router.post("", status_code=201)
async def create_path(request: Request, body: dict):
    try:
        target, weeks, hours = validate_goal(body)
        enrollment, student, class_id, semester = (UUID(body[key]) for key in
            ("enrollmentId", "studentId", "classId", "semesterId"))
        key = str(UUID(body["idempotencyKey"]))
    except (ValueError, KeyError, TypeError):
        abort(409, "E-LP-02")
    if not isinstance(body.get("topics"), list) or not body["topics"] or not isinstance(body.get("materials"), list):
        abort(409, "E-LP-02")
    pool = request.app.state.db
    try:
        async with pool.acquire() as conn:
            async with conn.transaction():
                old = await conn.fetchrow("SELECT id,status,enrollment_id FROM path_jobs WHERE idempotency_key=$1", key)
                if old:
                    if old["enrollment_id"] != enrollment:
                        abort(403, "E-SYS-403")
                    return JSONResponse(status_code=200, content={"jobId": str(old["id"]), "status": old["status"]})
                running = await conn.fetchrow("""SELECT id FROM path_jobs WHERE enrollment_id=$1
                    AND status IN ('queued','processing')""", enrollment)
                if running:
                    abort(409, "LP_JOB_RUNNING", jobId=str(running["id"]))
                used = await conn.fetchval("SELECT count(*) FROM learning_paths WHERE enrollment_id=$1", enrollment)
                if used >= 3:
                    abort(409, "E-LP-03")
                if used:
                    abort(409, "LP_PATH_EXISTS")
                job_id = uuid4()
                await conn.execute("""INSERT INTO path_jobs
                    (id,enrollment_id,student_id,class_id,job_type,idempotency_key,
                     target_score,duration_weeks,hours_per_week)
                    VALUES($1,$2,$3,$4,'create',$5,$6,$7,$8)""",
                    job_id, enrollment, student, class_id, key, target, weeks, hours)
    except asyncpg.UniqueViolationError:
        async with pool.acquire() as conn:
            old = await conn.fetchrow("SELECT id,status,enrollment_id FROM path_jobs WHERE idempotency_key=$1", key)
            if old:
                if old["enrollment_id"] != enrollment:
                    abort(403, "E-SYS-403")
                return JSONResponse(status_code=200, content={"jobId": str(old["id"]), "status": old["status"]})
            running = await conn.fetchrow("""SELECT id FROM path_jobs WHERE enrollment_id=$1
                AND status IN ('queued','processing')""", enrollment)
        abort(409, "LP_JOB_RUNNING", jobId=str(running["id"]) if running else None)
    try:
        await publish(request.app.state.queue_connection, "ltht.plan", {**body,
                      "jobId": str(job_id), "semesterId": str(semester)})
    except Exception:
        async with pool.acquire() as conn:
            await conn.execute("""UPDATE path_jobs SET status='failed',error_code='E-LP-04',
                finished_at=now() WHERE id=$1 AND status='queued'""", job_id)
        raise
    return {"jobId": str(job_id), "status": "queued"}


@router.get("/state")
async def state(request: Request, enrollmentId: UUID, classId: UUID):
    async with request.app.state.db.acquire() as conn:
        used = await conn.fetchval("""SELECT count(*) FROM learning_paths
            WHERE enrollment_id=$1 AND class_id=$2""", enrollmentId, classId)
        path = await conn.fetchval("""SELECT 1 FROM learning_paths WHERE enrollment_id=$1
            AND class_id=$2 AND status='active'""", enrollmentId, classId)
        running = await conn.fetchval("""SELECT id FROM path_jobs WHERE enrollment_id=$1
            AND class_id=$2 AND status IN ('queued','processing') ORDER BY created_at DESC LIMIT 1""",
            enrollmentId, classId)
    return {"hasActivePath": bool(path), "runningJobId": str(running) if running else None,
            "usedQuota": used}


@router.get("/jobs/{job_id}")
async def job_status(job_id: UUID, request: Request, enrollmentId: UUID | None = None):
    async with request.app.state.db.acquire() as conn:
        row = await conn.fetchrow("SELECT * FROM path_jobs WHERE id=$1", job_id)
    if not row:
        abort(404, "E-SYS-404")
    if enrollmentId is not None and row["enrollment_id"] != enrollmentId:
        abort(403, "E-SYS-403")
    return {"jobId": str(row["id"]), "status": row["status"], "errorCode": row["error_code"],
            "pathId": str(row["path_id"]) if row["path_id"] else None,
            "retryCount": row["retry_count"]}


@router.get("/current")
async def current(request: Request, enrollmentId: UUID, classId: UUID):
    async with request.app.state.db.acquire() as conn:
        return {"path": await current_path(conn, enrollmentId, classId)}


async def topic_scope(conn, topic_id: UUID, body: dict):
    row = await conn.fetchrow("""SELECT t.*,p.enrollment_id,p.student_id,p.class_id,p.status AS path_status
        FROM path_topics t JOIN learning_paths p ON p.id=t.path_id WHERE t.id=$1
        FOR UPDATE OF t,p""", topic_id)
    if not row:
        abort(404, "E-SYS-404")
    if ((body.get("enrollmentId") and row["enrollment_id"] != UUID(body["enrollmentId"]))
            or (body.get("studentId") and row["student_id"] != UUID(body["studentId"]))
            or (body.get("classId") and row["class_id"] != UUID(body["classId"]))
            or not any(body.get(key) for key in ("enrollmentId", "studentId", "classId"))):
        abort(403, "E-SYS-403")
    return row


@router.post("/topics/{topic_id}/complete")
async def complete_topic(topic_id: UUID, request: Request, body: dict):
    async with request.app.state.db.acquire() as conn:
        async with conn.transaction():
            topic = await topic_scope(conn, topic_id, body)
            if topic["status"] == "locked":
                abort(409, "LP_TOPIC_LOCKED")
            if topic["status"] != "completed":
                if topic["path_status"] != "active" or topic["status"] != "learning":
                    abort(409, "LP_TOPIC_LOCKED")
                await conn.execute("""UPDATE path_topics SET status='completed',
                    completion_mode='self_confirmed',completed_at=now() WHERE id=$1""", topic_id)
                await conn.execute("""UPDATE path_topics SET status='learning' WHERE id=(
                    SELECT id FROM path_topics WHERE path_id=$1 AND order_no>$2 AND status='locked'
                    ORDER BY order_no LIMIT 1)""", topic["path_id"], topic["order_no"])
                counts = await conn.fetchrow("""SELECT count(*) AS total,
                    count(*) FILTER(WHERE status='completed') AS done FROM path_topics WHERE path_id=$1""",
                    topic["path_id"])
                progress = (Decimal(counts["done"]) * 100 / Decimal(counts["total"])).quantize(Decimal("0.01"))
                await conn.execute("""UPDATE learning_paths SET progress_percent=$2,
                    status=CASE WHEN $3 THEN 'completed'::lp_path_status ELSE status END,
                    completed_at=CASE WHEN $3 THEN now() ELSE completed_at END WHERE id=$1""",
                    topic["path_id"], progress, counts["done"] == counts["total"])
            path = await conn.fetchrow("SELECT * FROM learning_paths WHERE id=$1", topic["path_id"])
            used = await conn.fetchval("SELECT count(*) FROM learning_paths WHERE enrollment_id=$1", topic["enrollment_id"])
            return {"path": await path_view(conn, path, used_quota=used)}


@router.post("/topics/{topic_id}/reading-viewed", status_code=204)
async def reading_viewed(topic_id: UUID, request: Request, body: dict):
    async with request.app.state.db.acquire() as conn:
        async with conn.transaction():
            topic = await topic_scope(conn, topic_id, body)
            if topic["status"] == "locked":
                abort(409, "LP_TOPIC_LOCKED")
            await conn.execute("UPDATE path_topics SET reading_viewed=true WHERE id=$1", topic_id)
    return Response(status_code=204)


def install(app):
    app.include_router(router)

    @app.exception_handler(HTTPException)
    async def http_error(_request, exc):
        return JSONResponse(status_code=exc.status_code, content=exc.detail)
