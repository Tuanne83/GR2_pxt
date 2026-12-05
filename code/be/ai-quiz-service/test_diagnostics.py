"""Dữ liệu chẩn đoán LTHT phải cô lập theo lớp và giữ nhóm chương rỗng."""

import os
import unittest
from datetime import datetime, timedelta, timezone
from uuid import uuid4
from unittest.mock import patch

import asyncpg
import httpx
from fastapi import FastAPI

from quiz_api import install


@unittest.skipUnless(os.getenv("QUIZ_TEST_DATABASE_URL"), "cần Postgres QLTN dev")
class DiagnosticsIntegration(unittest.IsolatedAsyncioTestCase):
    async def test_scoped_attempts_and_null_topic(self):
        pool = await asyncpg.create_pool(os.environ["QUIZ_TEST_DATABASE_URL"])
        app = FastAPI()
        install(app)
        app.state.db = pool
        student, other, class_id, other_class = (uuid4() for _ in range(4))
        course, topic, owner = uuid4(), uuid4(), uuid4()
        exam, foreign_exam = uuid4(), uuid4()
        q1, q2, v1, v2, eq1, eq2, attempt = (uuid4() for _ in range(7))
        try:
            async with pool.acquire() as conn:
                for exam_id, cls in ((exam, class_id), (foreign_exam, other_class)):
                    await conn.execute("""INSERT INTO quiz_exams
                        (id,class_id,created_by,title,purpose,duration_minutes,close_at,status)
                        VALUES($1,$2,$3,'Kiểm chẩn đoán','formative_weekly',15,$4,'published')""",
                        exam_id, cls, owner, datetime.now(timezone.utc).replace(tzinfo=None)+timedelta(days=1))
                for question_id, topic_id in ((q1, topic), (q2, None)):
                    await conn.execute("""INSERT INTO questions
                        (id,course_id,topic_id,owner_id,purpose,explanation)
                        VALUES($1,$2,$3,$4,'formative_weekly','Giải thích')""",
                        question_id, course, topic_id, owner)
                for version, question, eq, order in ((v1,q1,eq1,1),(v2,q2,eq2,2)):
                    await conn.execute("""INSERT INTO question_versions
                        (id,question_id,version_no,stem,bloom_level,created_by)
                        VALUES($1,$2,1,'Câu hỏi','recognize',$3)""", version, question, owner)
                    await conn.execute("""INSERT INTO exam_questions
                        (id,exam_id,question_version_id,order_no,stem,bloom_level)
                        VALUES($1,$2,$3,$4,'Câu hỏi','recognize')""", eq, exam, version, order)
                await conn.execute("""INSERT INTO quiz_attempts
                    (id,exam_id,student_id,submitted_at,score,status)
                    VALUES($1,$2,$3,now(),6.0,'graded')""", attempt, exam, student)
                for eq, correct in ((eq1,False),(eq2,True)):
                    await conn.execute("""INSERT INTO attempt_answers
                        (id,attempt_id,exam_question_id,is_correct)
                        VALUES($1,$2,$3,$4)""", uuid4(), attempt, eq, correct)
            with patch.dict(os.environ, {"INTERNAL_SERVICE_TOKEN": "quiz-test-token"}):
                async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app),
                                             base_url="http://test",
                                             headers={"x-internal-token":"quiz-test-token"}) as client:
                    ok = await client.get(f"/quiz/diagnostics?classId={class_id}&studentId={student}")
                    outsider = await client.get(f"/quiz/diagnostics?classId={class_id}&studentId={other}")
                    foreign = await client.get(f"/quiz/diagnostics?classId={other_class}&studentId={student}")
            self.assertEqual(ok.status_code, 200, ok.text)
            self.assertEqual((ok.json()["attemptCount"], ok.json()["averageScore"]), (1, 6.0))
            self.assertEqual({row["topicId"]: (row["wrongCount"], row["totalCount"])
                              for row in ok.json()["wrongByTopic"]},
                             {str(topic): (1,1), None: (0,1)})
            self.assertEqual(ok.json()["topicsWithProcessQuestions"], [str(topic)])
            self.assertEqual(outsider.json()["attemptCount"], 0)
            self.assertEqual(foreign.json()["attemptCount"], 0)
        finally:
            async with pool.acquire() as conn:
                await conn.execute("DELETE FROM attempt_answers WHERE attempt_id=$1", attempt)
                await conn.execute("DELETE FROM quiz_attempts WHERE id=$1", attempt)
                await conn.execute("DELETE FROM exam_questions WHERE id=ANY($1::uuid[])", [eq1,eq2])
                await conn.execute("DELETE FROM question_versions WHERE id=ANY($1::uuid[])", [v1,v2])
                await conn.execute("DELETE FROM questions WHERE id=ANY($1::uuid[])", [q1,q2])
                await conn.execute("DELETE FROM quiz_exams WHERE id=ANY($1::uuid[])", [exam,foreign_exam])
            await pool.close()
