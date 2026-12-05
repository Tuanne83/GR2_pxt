"""Kiểm thử LTHT qua REST và worker trên Postgres dev, không gọi AI thật."""

import asyncio
import os
import unittest
from datetime import datetime, timedelta, timezone
from uuid import UUID, uuid4
from unittest.mock import AsyncMock, patch

import asyncpg
import httpx
from fastapi import FastAPI

from path_api import install
from path_contracts import validate_plan


@unittest.skipUnless(os.getenv("PATH_TEST_DATABASE_URL"), "cần Postgres LTHT dev")
class PathIntegration(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.pool = await asyncpg.create_pool(os.environ["PATH_TEST_DATABASE_URL"])
        self.app = FastAPI()
        install(self.app)
        self.app.state.db = self.pool
        self.app.state.queue_connection = object()
        self.token = patch.dict(os.environ, {"INTERNAL_SERVICE_TOKEN": "test-path-token"})
        self.token.start()
        self.client = httpx.AsyncClient(transport=httpx.ASGITransport(app=self.app),
                                        base_url="http://test",
                                        headers={"x-internal-token": "test-path-token"})
        self.enrollment = uuid4()
        self.student, self.class_id, self.semester = uuid4(), uuid4(), uuid4()
        self.topics = [uuid4(), uuid4()]
        self.material = uuid4()

    async def asyncTearDown(self):
        async with self.pool.acquire() as conn:
            await conn.execute("""DELETE FROM path_topics WHERE path_id IN
                (SELECT id FROM learning_paths WHERE enrollment_id=$1)""", self.enrollment)
            await conn.execute("DELETE FROM path_jobs WHERE enrollment_id=$1", self.enrollment)
            await conn.execute("DELETE FROM learning_paths WHERE enrollment_id=$1", self.enrollment)
        await self.client.aclose()
        self.token.stop()
        await self.pool.close()

    def payload(self, *, weeks=2, key=None):
        return {"enrollmentId": str(self.enrollment), "studentId": str(self.student),
                "classId": str(self.class_id), "semesterId": str(self.semester),
                "targetScore": 8.5, "durationWeeks": weeks, "hoursPerWeek": 6,
                "acknowledgedInfeasible": False, "idempotencyKey": key or str(uuid4()),
                "topics": [{"topicId": str(topic), "name": f"Chương {i}"}
                           for i, topic in enumerate(self.topics)],
                "materials": [{"materialId": str(self.material), "fileName": "Slide.pdf",
                               "pageCount": 48, "topicId": str(self.topics[0])}],
                "diagnostics": {"attemptCount": 1, "averageScore": 6.4,
                                "wrongByTopic": [{"topicId": str(self.topics[0]),
                                                  "wrongCount": 7, "totalCount": 10}]}}

    def plan(self, *, weeks=2):
        return [{"weekNo": week, "topicId": str(self.topics[(week - 1) % 2]),
                 "materialId": str(self.material), "pageFrom": 1, "pageTo": 10,
                 "suggestedQuestions": ["Vì sao cấu trúc này hữu ích?"]}
                for week in range(1, weeks + 1)]

    async def test_create_worker_complete_and_scope(self):
        from main import sinh_lo_trinh
        payload = self.payload()
        unseen = await self.client.get(f"/paths/current?enrollmentId={self.enrollment}&classId={self.class_id}")
        self.assertEqual(unseen.json(), {"path": None})
        empty_state = await self.client.get(f"/paths/state?enrollmentId={self.enrollment}&classId={self.class_id}")
        self.assertEqual(empty_state.json(), {"hasActivePath": False, "runningJobId": None, "usedQuota": 0})
        with patch("path_api.publish", new_callable=AsyncMock) as queued:
            created = await self.client.post("/paths", json=payload)
        self.assertEqual(created.status_code, 201, created.text)
        running_state = await self.client.get(f"/paths/state?enrollmentId={self.enrollment}&classId={self.class_id}")
        self.assertEqual(running_state.json()["runningJobId"], created.json()["jobId"])
        job_payload = queued.await_args.args[2]
        with patch("main.generate_path", new_callable=AsyncMock, return_value=self.plan()):
            await sinh_lo_trinh(job_payload, self.pool)
        job = await self.client.get(f"/paths/jobs/{created.json()['jobId']}?enrollmentId={self.enrollment}")
        self.assertEqual(job.json()["status"], "succeeded")
        active_state = await self.client.get(f"/paths/state?enrollmentId={self.enrollment}&classId={self.class_id}")
        self.assertEqual(active_state.json(), {"hasActivePath": True, "runningJobId": None, "usedQuota": 1})
        foreign_job = await self.client.get(f"/paths/jobs/{created.json()['jobId']}?enrollmentId={uuid4()}")
        self.assertEqual((foreign_job.status_code, foreign_job.json()["code"]), (403, "E-SYS-403"))
        current = await self.client.get(f"/paths/current?enrollmentId={self.enrollment}&classId={self.class_id}")
        path = current.json()["path"]
        self.assertEqual((path["versionNo"], path["status"], path["progressPercent"]), (1, "active", 0.0))
        self.assertEqual([item["status"] for item in path["weeks"]], ["learning", "locked"])
        first, second = [item["id"] for item in path["weeks"]]
        locked = await self.client.post(f"/paths/topics/{second}/complete", json={
            "studentId": str(self.student), "classId": str(self.class_id)})
        self.assertEqual(locked.status_code, 409)
        forbidden = await self.client.post(f"/paths/topics/{first}/complete", json={
            "studentId": str(self.student), "classId": str(uuid4())})
        self.assertEqual(forbidden.status_code, 403)
        done = await self.client.post(f"/paths/topics/{first}/complete", json={
            "studentId": str(self.student), "classId": str(self.class_id)})
        self.assertEqual(done.status_code, 200, done.text)
        self.assertEqual(done.json()["path"]["progressPercent"], 50.0)
        self.assertEqual(done.json()["path"]["weeks"][1]["status"], "learning")
        again = await self.client.post(f"/paths/topics/{first}/complete", json={"enrollmentId": str(self.enrollment)})
        self.assertEqual(again.status_code, 200)
        viewed = await self.client.post(f"/paths/topics/{second}/reading-viewed", json={"enrollmentId": str(self.enrollment)})
        self.assertEqual(viewed.status_code, 204)
        final = await self.client.post(f"/paths/topics/{second}/complete", json={"enrollmentId": str(self.enrollment)})
        self.assertEqual(final.json()["path"]["status"], "completed")
        self.assertEqual(final.json()["path"]["progressPercent"], 100.0)

    async def test_concurrent_request_and_idempotency(self):
        payload = self.payload(key=str(uuid4()))
        other = {**payload, "idempotencyKey": str(uuid4())}
        with patch("path_api.publish", new_callable=AsyncMock):
            first, second = await asyncio.gather(self.client.post("/paths", json=payload),
                                                 self.client.post("/paths", json=other))
            again = await self.client.post("/paths", json=payload if first.status_code == 201 else other)
        self.assertEqual(sorted([first.status_code, second.status_code]), [201, 409])
        self.assertEqual(again.status_code, 200)
        self.assertEqual(again.json()["jobId"], (first if first.status_code == 201 else second).json()["jobId"])
        foreign_key = await self.client.post("/paths", json={
            **payload, "enrollmentId": str(uuid4()),
            "idempotencyKey": payload["idempotencyKey"] if first.status_code == 201
            else other["idempotencyKey"]})
        self.assertEqual((foreign_key.status_code, foreign_key.json()["code"]), (403, "E-SYS-403"))
        async with self.pool.acquire() as conn:
            count = await conn.fetchval("SELECT count(*) FROM path_jobs WHERE enrollment_id=$1", self.enrollment)
        self.assertEqual(count, 1)

    async def test_invalid_model_output_retries_without_consuming_quota(self):
        from main import sinh_lo_trinh
        payload = self.payload()
        with patch("path_api.publish", new_callable=AsyncMock) as queued:
            created = await self.client.post("/paths", json=payload)
        self.assertEqual(created.status_code, 201)
        async def invalid(_payload):
            raise ValueError("Tuần thiếu")
        with patch("main.generate_path", invalid), patch("main.asyncio.sleep", new_callable=AsyncMock):
            await sinh_lo_trinh(queued.await_args.args[2], self.pool)
        job = await self.client.get(f"/paths/jobs/{created.json()['jobId']}")
        self.assertEqual((job.json()["status"], job.json()["retryCount"], job.json()["errorCode"]),
                         ("failed", 3, "E-LP-04"))
        async with self.pool.acquire() as conn:
            count = await conn.fetchval("SELECT count(*) FROM learning_paths WHERE enrollment_id=$1", self.enrollment)
        self.assertEqual(count, 0)

    async def test_redelivered_job_reclaims_and_discards_old_result(self):
        from store import begin, finish
        payload = self.payload()
        with patch("path_api.publish", new_callable=AsyncMock):
            created = await self.client.post("/paths", json=payload)
        self.assertEqual(created.status_code, 201)
        job_id = created.json()["jobId"]
        self.assertIsNotNone(await begin(self.pool, job_id, "first-consumer"))
        self.assertIsNotNone(await begin(self.pool, job_id, "redelivered-consumer"))
        old = await finish(self.pool, job_id, "first-consumer", self.plan(), str(self.semester))
        self.assertIsNone(old)
        new = await finish(self.pool, job_id, "redelivered-consumer", self.plan(), str(self.semester))
        self.assertIsNotNone(new)
        async with self.pool.acquire() as conn:
            count = await conn.fetchval("SELECT count(*) FROM learning_paths WHERE enrollment_id=$1", self.enrollment)
        self.assertEqual(count, 1)

    async def test_quota_three_blocks_new_job(self):
        async with self.pool.acquire() as conn:
            for version in range(1, 4):
                await conn.execute("""INSERT INTO learning_paths
                    (id,enrollment_id,student_id,class_id,semester_id,version_no,
                     target_score,duration_weeks,hours_per_week,status)
                    VALUES($1,$2,$3,$4,$5,$6,8.5,2,6,'completed')""",
                    uuid4(), self.enrollment, self.student, self.class_id, self.semester, version)
        rejected = await self.client.post("/paths", json=self.payload())
        self.assertEqual((rejected.status_code, rejected.json()["code"]), (409, "E-LP-03"))

    def test_validation_rejects_missing_week_unknown_topic_and_page_overflow(self):
        payload = self.payload()
        valid = self.plan()
        for wrong in ([valid[0]], [{**valid[0], "topicId": str(uuid4())}, valid[1]],
                      [{**valid[0], "pageTo": 49}, valid[1]]):
            with self.assertRaises(ValueError):
                validate_plan({"weeks": wrong}, payload)
