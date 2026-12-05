"""Kiểm tra khóa trạng thái trên PostgreSQL dev, không gọi mô hình."""

import os
import unittest
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from uuid import uuid4

import asyncpg
from grading import CriterionScore
from store import begin, fail, finish, record_retry


@unittest.skipUnless(os.getenv("GRADING_TEST_DATABASE_URL"), "cần CSDL CBTL dev")
class StoreIntegrationTests(unittest.IsolatedAsyncioTestCase):
    async def test_late_ai_result_cannot_replace_teacher_review(self):
        pool = await asyncpg.create_pool(os.environ["GRADING_TEST_DATABASE_URL"])
        assignment, criterion, submission = uuid4(), uuid4(), uuid4()
        try:
            async with pool.acquire() as conn:
                await conn.execute("""INSERT INTO essay_assignments
                    (id,class_id,created_by,title,prompt,due_at,close_at,status)
                    VALUES($1,$2,$3,'Kiểm thử','Phân tích dữ liệu',$4,$5,'published')""",
                    assignment, uuid4(), uuid4(), datetime.now(timezone.utc).replace(tzinfo=None)+timedelta(days=1),
                    datetime.now(timezone.utc).replace(tzinfo=None)+timedelta(days=2))
                await conn.execute("""INSERT INTO rubric_criteria
                    (id,assignment_id,code,description,max_score,order_no)
                    VALUES($1,$2,'C1.1','Phân tích',10.0,1)""", criterion, assignment)
                await conn.execute("""INSERT INTO essay_submissions
                    (id,assignment_id,student_id,content_text,status)
                    VALUES($1,$2,$3,'Bài làm kiểm thử','grading')""", submission, assignment, uuid4())
            self.assertIsNotNone(await begin(pool, str(submission), "job-one"))
            self.assertIsNone(await begin(pool, str(submission), "job-two"))
            self.assertIsNone(await record_retry(pool, str(submission), "job-two"))
            await fail(pool, str(submission), "job-two", "E-EG-06")
            async with pool.acquire() as conn:
                still_grading = await conn.fetchval("SELECT status FROM essay_submissions WHERE id=$1", submission)
            self.assertEqual(still_grading, "grading")
            async with pool.acquire() as conn:
                await conn.execute("UPDATE essay_submissions SET status='approved',final_total_score=7.0 WHERE id=$1", submission)
            saved = await finish(pool, str(submission), "job-one",
                                 [CriterionScore("C1.1", Decimal("10.0"), "Bài làm kiểm thử", "Đủ ý")],
                                 Decimal("10.0"))
            self.assertFalse(saved)
            async with pool.acquire() as conn:
                row = await conn.fetchrow("SELECT status,final_total_score,ai_total_score FROM essay_submissions WHERE id=$1", submission)
                count = await conn.fetchval("SELECT count(*) FROM criterion_scores WHERE submission_id=$1", submission)
            self.assertEqual((row["status"], row["final_total_score"], row["ai_total_score"]),
                             ("approved", Decimal("7.0"), None))
            self.assertEqual(count, 0)
        finally:
            async with pool.acquire() as conn:
                await conn.execute("DELETE FROM criterion_scores WHERE submission_id=$1", submission)
                await conn.execute("DELETE FROM essay_submissions WHERE id=$1", submission)
                await conn.execute("DELETE FROM rubric_criteria WHERE id=$1", criterion)
                await conn.execute("DELETE FROM essay_assignments WHERE id=$1", assignment)
            await pool.close()
