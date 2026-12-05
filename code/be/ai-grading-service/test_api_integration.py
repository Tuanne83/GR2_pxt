"""Luồng REST CBTL thật trên Postgres, không gọi mô hình hay RabbitMQ."""

import os
import unittest
from datetime import datetime, timedelta, timezone
from uuid import UUID, uuid4
from unittest.mock import AsyncMock, patch

import asyncpg
import httpx
from fastapi import FastAPI

from grading_api import close_due_assignments, install


@unittest.skipUnless(os.getenv("GRADING_TEST_DATABASE_URL"), "cần CSDL CBTL dev")
class GradingApiIntegrationTest(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.pool = await asyncpg.create_pool(os.environ["GRADING_TEST_DATABASE_URL"])
        self.app = FastAPI()
        install(self.app)
        self.app.state.db = self.pool
        self.app.state.queue_connection = object()
        self.client = httpx.AsyncClient(transport=httpx.ASGITransport(app=self.app),
                                        base_url="http://test", headers={"x-internal-token": "test-grading-token"})
        self.token = patch.dict(os.environ, {"INTERNAL_SERVICE_TOKEN": "test-grading-token"})
        self.token.start()
        self.outcomes = patch("grading_api.fetch_class_outcomes", new_callable=AsyncMock, return_value=[])
        self.outcome_mock = self.outcomes.start()
        self.assignment_id = None

    async def asyncTearDown(self):
        if self.assignment_id:
            async with self.pool.acquire() as conn:
                await conn.execute("DELETE FROM score_change_logs WHERE submission_id IN (SELECT id FROM essay_submissions WHERE assignment_id=$1)", self.assignment_id)
                await conn.execute("DELETE FROM criterion_scores WHERE submission_id IN (SELECT id FROM essay_submissions WHERE assignment_id=$1)", self.assignment_id)
                await conn.execute("DELETE FROM essay_submissions WHERE assignment_id=$1", self.assignment_id)
                await conn.execute("DELETE FROM rubric_criteria WHERE assignment_id=$1", self.assignment_id)
                await conn.execute("DELETE FROM essay_assignments WHERE id=$1", self.assignment_id)
        await self.client.aclose()
        self.outcomes.stop()
        self.token.stop()
        await self.pool.close()

    async def test_student_cannot_see_scores_before_publish_and_audit_after_edit(self):
        due = datetime.now(timezone.utc) + timedelta(hours=1)
        closed = due + timedelta(hours=1)
        student = str(uuid4())
        lecturer = str(uuid4())
        class_id = str(uuid4())
        created = await self.client.post("/grading/assignments", json={
            "classId": class_id, "createdBy": lecturer, "title": "Bài luận thử nghiệm",
            "prompt": "Phân tích bài toán", "dueAt": due.isoformat(), "closeAt": closed.isoformat()})
        self.assertEqual(created.status_code, 200, created.text)
        self.assignment_id = created.json()["id"]
        saved = await self.client.put(f"/grading/assignments/{self.assignment_id}/rubric", json={
            "criteria": [{"code": "C1.1", "description": "Phân tích", "maxScore": "5.0"},
                         {"code": "C1.2", "description": "Kết luận", "maxScore": "5.0"}], "outcomes": []})
        self.assertEqual(saved.status_code, 200, saved.text)
        criterion, unchanged = [item["id"] for item in saved.json()["criteria"]]
        self.assertEqual((await self.client.post(f"/grading/assignments/{self.assignment_id}/publish")).status_code, 200)
        submitted = await self.client.post(f"/grading/assignments/{self.assignment_id}/submissions", json={
            "studentId": student, "contentText": "Bài làm có phân tích."})
        self.assertEqual(submitted.status_code, 200, submitted.text)
        submission_id = submitted.json()["submissionId"]
        with patch("grading_api.publish", new_callable=AsyncMock):
            confirmed = await self.client.post(f"/grading/submissions/{submission_id}/confirm", json={})
        self.assertEqual(confirmed.status_code, 200, confirmed.text)
        async with self.pool.acquire() as conn:
            await conn.execute("UPDATE essay_submissions SET status='pending_review',ai_total_score=8 WHERE id=$1", UUID(submission_id))
            await conn.execute("""INSERT INTO criterion_scores(id,submission_id,criterion_id,ai_score,evidence_text,ai_feedback)
                               VALUES($1,$2,$3,4,'Bài làm có phân tích.','Đạt')""", uuid4(), UUID(submission_id), UUID(criterion))
            await conn.execute("""INSERT INTO criterion_scores(id,submission_id,criterion_id,ai_score,evidence_text,ai_feedback)
                               VALUES($1,$2,$3,4,'Bài làm có phân tích.','Đạt')""", uuid4(), UUID(submission_id), UUID(unchanged))
        view = await self.client.get(f"/grading/assignments/{self.assignment_id}/submissions/{student}")
        self.assertEqual(view.status_code, 200, view.text)
        self.assertNotIn("criterionScores", view.json())
        self.assertNotIn("aiTotalScore", view.json()["submission"])
        published = await self.client.post(f"/grading/assignments/{self.assignment_id}/publish-scores", json={"publishedBy": lecturer, "classId": class_id})
        self.assertEqual(published.status_code, 200, published.text)
        self.assertEqual(published.json()["publishedCount"], 1)
        edited = await self.client.put(f"/grading/submissions/{submission_id}/scores", json={
            "scores": [{"criterionId": criterion, "finalScore": "5.0"},
                       {"criterionId": unchanged, "finalScore": "4.0"}],
            "reason": "Bổ sung ý trong bài", "changedBy": lecturer, "classId": class_id})
        self.assertEqual(edited.status_code, 200, edited.text)
        self.assertTrue(edited.json()["changedAfterPublish"])
        detail = await self.client.get(f"/grading/submissions/{submission_id}/detail?classId={class_id}")
        self.assertEqual(detail.json()["submission"]["status"], "republished")
        self.assertEqual(len(detail.json()["scoreChangeLog"]), 1)
        visible = await self.client.get(f"/grading/assignments/{self.assignment_id}/submissions/{student}")
        criterion_scores = visible.json()["criterionScores"]
        self.assertEqual(criterion_scores[0]["finalScore"], "5.00")
        self.assertTrue(criterion_scores[0]["changedAfterPublish"])
        self.assertFalse(criterion_scores[1]["changedAfterPublish"])

    async def test_close_date_locks_submitted_and_marks_unsent_draft(self):
        due = datetime.now(timezone.utc) + timedelta(hours=1)
        created = await self.client.post("/grading/assignments", json={
            "classId": str(uuid4()), "createdBy": str(uuid4()), "title": "Bài luận đóng hạn",
            "prompt": "Nêu nhận định", "dueAt": due.isoformat(),
            "closeAt": (due + timedelta(hours=1)).isoformat()})
        self.assertEqual(created.status_code, 200, created.text)
        self.assignment_id = created.json()["id"]
        student_submitted, student_draft = str(uuid4()), str(uuid4())
        async with self.pool.acquire() as conn:
            await conn.execute("UPDATE essay_assignments SET status='published',close_at=now()-interval '1 second' WHERE id=$1", UUID(self.assignment_id))
            await conn.execute("""INSERT INTO essay_submissions(id,assignment_id,student_id,status,content_text,submitted_at)
                               VALUES($1,$2,$3,'submitted','Bài đã nộp',now())""",
                               uuid4(), UUID(self.assignment_id), UUID(student_submitted))
            await conn.execute("""INSERT INTO essay_submissions(id,assignment_id,student_id,status,draft_text)
                               VALUES($1,$2,$3,'not_submitted','Bài nháp')""",
                               uuid4(), UUID(self.assignment_id), UUID(student_draft))
        with patch("grading_api.publish", new_callable=AsyncMock) as published:
            await close_due_assignments(self.app)
        self.assertEqual(published.await_count, 1)
        async with self.pool.acquire() as conn:
            statuses = await conn.fetch("SELECT student_id,status FROM essay_submissions WHERE assignment_id=$1", UUID(self.assignment_id))
        self.assertEqual({str(row["student_id"]): row["status"] for row in statuses},
                         {student_submitted: "grading", student_draft: "no_submission"})

    async def test_full_view_restores_outcome_coverage_after_reload(self):
        due = datetime.now(timezone.utc) + timedelta(hours=1)
        created = await self.client.post("/grading/assignments", json={
            "classId": str(uuid4()), "createdBy": str(uuid4()), "title": "Bài luận có chuẩn",
            "prompt": "Phân tích", "dueAt": due.isoformat(), "closeAt": (due + timedelta(hours=1)).isoformat()})
        self.assertEqual(created.status_code, 200, created.text)
        self.assignment_id = created.json()["id"]
        outcome_used, outcome_unused = str(uuid4()), str(uuid4())
        outcomes = [{"id": outcome_used, "code": "CLO2", "assessmentForms": ["group"]},
                    {"id": outcome_unused, "code": "CLO4", "assessmentForms": ["essay"]}]
        self.outcome_mock.return_value = outcomes
        saved = await self.client.put(f"/grading/assignments/{self.assignment_id}/rubric", json={
            "criteria": [{"code": "C1.1", "description": "Phân tích", "maxScore": "10.0",
                          "outcomeId": outcome_used}], "outcomes": outcomes})
        self.assertEqual(saved.status_code, 200, saved.text)
        reopened = await self.client.get(f"/grading/assignments/{self.assignment_id}/full")
        self.assertEqual(reopened.status_code, 200, reopened.text)
        rubric = reopened.json()["rubric"]
        self.assertEqual(rubric["criteria"][0]["outcomeCode"], "CLO2")
        self.assertTrue(rubric["criteria"][0]["warnFormMismatch"])
        self.assertEqual({row["outcomeCode"]: row["points"] for row in rubric["coverage"]},
                         {"CLO2": "10.00", "CLO4": "0.00"})

    async def test_prompt_attachment_replace_and_remove_without_raw_columns(self):
        due = datetime.now(timezone.utc) + timedelta(hours=1)
        created = await self.client.post("/grading/assignments", json={
            "classId": str(uuid4()), "createdBy": str(uuid4()), "title": "Đề bài có phụ lục",
            "prompt": "Đọc phụ lục và phân tích", "dueAt": due.isoformat(),
            "closeAt": (due + timedelta(hours=1)).isoformat()})
        self.assertEqual(created.status_code, 200, created.text)
        self.assignment_id = created.json()["id"]
        path = f"/grading/assignments/{self.assignment_id}/prompt-attachment"
        first = {"storageKey": "essays/a/prompt/first.pdf", "fileName": "Đề số một.pdf", "sizeBytes": 1234}
        second = {"storageKey": "essays/a/prompt/second.pdf", "fileName": "Đề số hai.pdf", "sizeBytes": 4321}
        for reference in (first, second):
            saved = await self.client.put(path, json=reference)
            self.assertEqual(saved.status_code, 200, saved.text)
            self.assertEqual(saved.json()["promptAttachment"],
                             {"fileName": reference["fileName"], "sizeBytes": reference["sizeBytes"]})
            self.assertNotIn("promptAttachmentKey", saved.json())
            full = await self.client.get(f"/grading/assignments/{self.assignment_id}/full")
            self.assertEqual(full.json()["assignment"]["promptAttachment"], reference)
            listed = await self.client.get(f"/grading/assignments?classId={created.json()['classId']}")
            self.assertEqual(listed.json()["assignments"][0]["promptAttachment"],
                             {"fileName": reference["fileName"], "sizeBytes": reference["sizeBytes"]})
            student_view = await self.client.get(
                f"/grading/assignments/{self.assignment_id}/submissions/{uuid4()}")
            self.assertEqual(student_view.status_code, 200, student_view.text)
            self.assertEqual(student_view.json()["assignment"]["promptAttachment"],
                             {"fileName": reference["fileName"], "sizeBytes": reference["sizeBytes"]})
        for _ in range(2):
            removed = await self.client.delete(path)
            self.assertEqual(removed.status_code, 200, removed.text)
            self.assertIsNone(removed.json()["promptAttachment"])
        async with self.pool.acquire() as conn:
            cols = await conn.fetchrow("""SELECT prompt_attachment_key,prompt_attachment_name,
                                      prompt_attachment_size_bytes FROM essay_assignments WHERE id=$1""",
                                       UUID(self.assignment_id))
        self.assertEqual(tuple(cols.values()), (None, None, None))
        rejected = await self.client.put(path, json={**first, "sizeBytes": 20 * 1024 * 1024 + 1})
        self.assertEqual(rejected.status_code, 400)
        self.assertEqual(rejected.json()["code"], "E-EG-04")
        async with self.pool.acquire() as conn:
            await conn.execute("""INSERT INTO essay_submissions(id,assignment_id,student_id,status,submitted_at)
                               VALUES($1,$2,$3,'submitted',now())""",
                               uuid4(), UUID(self.assignment_id), uuid4())
        self.assertEqual((await self.client.put(path, json=first)).status_code, 409)
        self.assertEqual((await self.client.delete(path)).status_code, 409)

    async def test_suggest_route_forwards_outcomes_without_ids(self):
        due = datetime.now(timezone.utc) + timedelta(hours=1)
        created = await self.client.post("/grading/assignments", json={
            "classId": str(uuid4()), "createdBy": str(uuid4()), "title": "Đề bài gợi ý chuẩn",
            "prompt": "Phân tích thuật toán", "modelAnswer": "Dùng độ phức tạp",
            "dueAt": due.isoformat(), "closeAt": (due + timedelta(hours=1)).isoformat()})
        self.assertEqual(created.status_code, 200, created.text)
        self.assignment_id = created.json()["id"]
        outcomes = [{"code": "CLO1", "statementVi": "Phân tích thuật toán"}]
        suggested = [{"code": "C1.1", "description": "Phân tích", "maxScore": "10.0",
                      "outcomeCode": "CLO1"}]
        with patch("grading_api.suggest_rubric", new_callable=AsyncMock, return_value=suggested) as model:
            response = await self.client.post(
                f"/grading/assignments/{self.assignment_id}/rubric/suggest",
                json={"outcomes": outcomes})
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.json(), {"criteria": suggested})
        model.assert_awaited_once_with("Phân tích thuật toán", "Dùng độ phức tạp", outcomes)

    async def test_wrong_class_is_forbidden_on_all_five_teacher_routes(self):
        due = datetime.now(timezone.utc) + timedelta(hours=1)
        correct_class, wrong_class = str(uuid4()), str(uuid4())
        lecturer = str(uuid4())
        created = await self.client.post("/grading/assignments", json={
            "classId": correct_class, "createdBy": lecturer, "title": "Đề kiểm phạm vi lớp",
            "prompt": "Phân tích", "dueAt": due.isoformat(),
            "closeAt": (due + timedelta(hours=1)).isoformat()})
        self.assertEqual(created.status_code, 200, created.text)
        self.assignment_id = created.json()["id"]
        submission_id = uuid4()
        async with self.pool.acquire() as conn:
            await conn.execute("UPDATE essay_assignments SET status='published' WHERE id=$1", UUID(self.assignment_id))
            await conn.execute("""INSERT INTO essay_submissions(id,assignment_id,student_id,status)
                               VALUES($1,$2,$3,'pending_review')""", submission_id,
                               UUID(self.assignment_id), uuid4())
        requests = [
            self.client.get(f"/grading/submissions/{submission_id}/detail?classId={wrong_class}"),
            self.client.put(f"/grading/submissions/{submission_id}/scores", json={
                "classId": wrong_class, "changedBy": lecturer, "scores": []}),
            self.client.post(f"/grading/submissions/{submission_id}/approve", json={
                "classId": wrong_class, "approvedBy": lecturer}),
            self.client.post(f"/grading/submissions/{submission_id}/regrade-ai", json={
                "classId": wrong_class}),
            self.client.post(f"/grading/assignments/{self.assignment_id}/publish-scores", json={
                "classId": wrong_class, "publishedBy": lecturer}),
        ]
        for call in requests:
            result = await call
            self.assertEqual(result.status_code, 403, result.text)
            self.assertEqual(result.json()["code"], "E-SYS-403")
        legacy = await self.client.post(f"/grading/submissions/{submission_id}/regrade-ai")
        self.assertEqual(legacy.status_code, 409, legacy.text)
        async with self.pool.acquire() as conn:
            status = await conn.fetchval("SELECT status FROM essay_submissions WHERE id=$1", submission_id)
        self.assertEqual(status, "pending_review")


if __name__ == "__main__":
    unittest.main()
