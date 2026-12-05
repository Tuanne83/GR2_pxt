"""Giao dịch trên gr2_ltht; không gọi mô hình hay dịch vụ khác."""

import json
from datetime import datetime, time, timedelta, timezone
from decimal import Decimal
from uuid import UUID, uuid4
from zoneinfo import ZoneInfo


async def begin(pool, job_id: str, claim: str):
    async with pool.acquire() as conn:
        async with conn.transaction():
            row = await conn.fetchrow("""UPDATE path_jobs SET status='processing',started_at=now(),
                heartbeat_at=now(),correlation_id=$2
                WHERE id=$1 AND status IN ('queued','processing') AND retry_count<3 RETURNING *""",
                UUID(job_id), claim)
            if not row:
                await conn.execute("""UPDATE path_jobs SET status='failed',error_code='E-LP-04',
                    finished_at=now() WHERE id=$1 AND status='processing' AND retry_count>=3""",
                    UUID(job_id))
            return row


async def retry(pool, job_id: str, claim: str) -> int | None:
    async with pool.acquire() as conn:
        return await conn.fetchval("""UPDATE path_jobs SET retry_count=retry_count+1,heartbeat_at=now()
            WHERE id=$1 AND status='processing' AND correlation_id=$2
            RETURNING retry_count""", UUID(job_id), claim)


async def fail(pool, job_id: str, claim: str):
    async with pool.acquire() as conn:
        await conn.execute("""UPDATE path_jobs SET status='failed',error_code='E-LP-04',finished_at=now()
            WHERE id=$1 AND status='processing' AND correlation_id=$2""", UUID(job_id), claim)


def due_at(created: datetime, week_no: int) -> datetime:
    local = created.replace(tzinfo=timezone.utc).astimezone(ZoneInfo("Asia/Ho_Chi_Minh"))
    end = datetime.combine(local.date() + timedelta(days=week_no * 7), time(23, 59),
                           ZoneInfo("Asia/Ho_Chi_Minh"))
    return end.astimezone(timezone.utc).replace(tzinfo=None)


async def finish(pool, job_id: str, claim: str, plan: list[dict], semester_id: str):
    async with pool.acquire() as conn:
        async with conn.transaction():
            job = await conn.fetchrow("SELECT * FROM path_jobs WHERE id=$1 FOR UPDATE", UUID(job_id))
            if not job or job["status"] != "processing" or job["correlation_id"] != claim:
                return None
            if await conn.fetchval("""SELECT 1 FROM learning_paths
                WHERE enrollment_id=$1 AND status='active'""", job["enrollment_id"]):
                raise ValueError("Lộ trình đang hoạt động")
            version = await conn.fetchval("""SELECT count(*)+1 FROM learning_paths
                WHERE enrollment_id=$1""", job["enrollment_id"])
            path_id = uuid4()
            created = datetime.now(timezone.utc).replace(tzinfo=None)
            await conn.execute("""INSERT INTO learning_paths
                (id,enrollment_id,student_id,class_id,semester_id,version_no,target_score,
                 duration_weeks,hours_per_week,created_at)
                VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)""",
                path_id, job["enrollment_id"], job["student_id"], job["class_id"],
                UUID(semester_id), version,
                job["target_score"], job["duration_weeks"], job["hours_per_week"], created)
            for order, week in enumerate(plan, 1):
                await conn.execute("""INSERT INTO path_topics
                    (id,path_id,topic_id,week_no,order_no,due_at,material_id,page_from,page_to,
                     suggested_questions,status)
                    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)""",
                    uuid4(), path_id, UUID(week["topicId"]), week["weekNo"], order,
                    due_at(created, week["weekNo"]),
                    UUID(week["materialId"]) if week["materialId"] else None,
                    week["pageFrom"], week["pageTo"], json.dumps(week["suggestedQuestions"], ensure_ascii=False),
                    "learning" if order == 1 else "locked")
            await conn.execute("""UPDATE path_jobs SET status='succeeded',path_id=$2,
                finished_at=now(),heartbeat_at=now() WHERE id=$1""", UUID(job_id), path_id)
            return path_id


async def path_view(conn, path, *, used_quota: int):
    rows = await conn.fetch("SELECT * FROM path_topics WHERE path_id=$1 ORDER BY order_no", path["id"])
    def item(row):
        data = dict(row)
        data["suggested_questions"] = json.loads(data["suggested_questions"]) if isinstance(data["suggested_questions"], str) else data["suggested_questions"]
        return camel(data)
    result = camel(path)
    result.update({"usedQuota": used_quota, "quotaLimit": 3,
                   "topics": [item(row) for row in rows]})
    result["weeks"] = result["topics"]
    return result


def camel(row):
    return {key.split("_")[0] + "".join(part.title() for part in key.split("_")[1:]):
            str(value) if isinstance(value, UUID) else float(value) if isinstance(value, Decimal) else value
            for key, value in dict(row).items()}
