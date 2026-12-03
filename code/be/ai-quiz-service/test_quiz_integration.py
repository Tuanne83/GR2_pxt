"""Opt-in DB integration: QUIZ_TEST_DATABASE_URL; synthetic data, no LLM."""
import os
import unittest
from datetime import datetime, timedelta, timezone
from uuid import uuid4
from unittest.mock import AsyncMock, patch
import asyncpg
import httpx
from fastapi import FastAPI
from quiz_api import install
from generation import GeneratedQuestion, assign_outcomes
from store import begin, finish, report_progress

@unittest.skipUnless(os.getenv('QUIZ_TEST_DATABASE_URL'), 'requires isolated dev DB connection')
class QuizIntegrationTests(unittest.IsolatedAsyncioTestCase):
    async def test_full_exam_lifecycle(self):
        pool = await asyncpg.create_pool(os.environ['QUIZ_TEST_DATABASE_URL'])
        app = FastAPI(); install(app); app.state.db=pool; app.state.queue_connection=None
        material,teacher,student,cls = [str(uuid4()) for _ in range(4)]
        exams=[]; sets=[]
        try:
            with patch.dict(os.environ,{'INTERNAL_SERVICE_TOKEN':'test-token'}), patch('quiz_api.publish',new_callable=AsyncMock):
                async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app),base_url='http://test',headers={'x-internal-token':'test-token'}) as client:
                    async def call(method,url,body=None,status=200):
                        r=await client.request(method,url,json=body)
                        self.assertEqual(r.status_code,status,r.text)
                        return r.json()
                    await call('GET','/quiz/sets?createdBy='+teacher,status=200)
                    exam_list_url=f'/quiz/exams?classId={cls}&studentId={student}'
                    self.assertEqual((await call('GET',exam_list_url))['exams'],[])
                    unauth=await client.get('/quiz/sets?createdBy='+teacher,headers={'x-internal-token':'wrong'})
                    self.assertEqual(unauth.status_code,403)
                    body=dict(materialId=material,courseId=str(uuid4()),materialTopicCode=None,createdBy=teacher,storageKey='synthetic.pdf',pageFrom=1,pageTo=2,requestedCount=1,ratioRecognize=100,ratioUnderstand=0,ratioApply=0)
                    data=await call('POST','/quiz/sets',body);sid=data['questionSetId'];sets.append(sid)
                    async with pool.acquire() as conn:
                        await conn.execute("UPDATE question_sets SET status='pending_review' WHERE id=$1",__import__('uuid').UUID(sid))
                    q=dict(stem='Synthetic question for integration',explanation='Synthetic explanation for integration',bloomLevel='recognize',options=[dict(content='Choice '+x,isCorrect=x in 'AC') for x in 'ABCD'])
                    added=await call('POST',f'/quiz/sets/{sid}/questions',q)
                    await call('PATCH',f'/quiz/sets/{sid}/questions/{added["id"]}',{'stem':'Updated synthetic question'})
                    pub=dict(classId=cls,createdBy=teacher,title='Synthetic exam',purpose='official_exam',durationMinutes=30,closeAt=(datetime.now(timezone.utc)+timedelta(hours=1)).isoformat(),outcomes=[])
                    # Môn đã khai CLO: xác nhận bỏ qua cảnh báo độ phủ vẫn không
                    # được xuất bản câu chưa gắn chuẩn (BR-39/E-QG-08).
                    with_clo = {**pub, 'outcomes':[{'id':str(uuid4()),'code':'CLO1'}],
                                'confirmMissingOutcomes':True}
                    missing_clo = await call('POST',f'/quiz/sets/{sid}/publish',with_clo,400)
                    self.assertEqual(missing_clo['code'],'E-QG-08')
                    ex=await call('POST',f'/quiz/sets/{sid}/publish',pub);eid=ex['examId'];exams.append(eid)
                    listed=(await call('GET',exam_list_url))['exams']
                    self.assertEqual(len(listed),1)
                    self.assertEqual(listed[0]['id'],eid)
                    self.assertEqual(listed[0]['questionCount'],1)
                    self.assertEqual(listed[0]['availability'],'open')
                    self.assertIsNone(listed[0]['attemptId'])
                    self.assertFalse(listed[0]['resultAvailable'])
                    self.assertNotIn('questions',listed[0])
                    instructor_list=(await call('GET',f'/quiz/exams?classId={cls}'))['exams']
                    self.assertEqual(instructor_list[0]['completedCount'],0)
                    self.assertNotIn('attemptId',instructor_list[0])
                    attempt=await call('POST',f'/quiz/exams/{eid}/attempts',{'studentId':student});aid=attempt['attemptId'];eq=attempt['questions'][0]
                    self.assertIn('deadlineAt',attempt)
                    listed=(await call('GET',exam_list_url))['exams']
                    self.assertEqual(listed[0]['attemptId'],aid)
                    self.assertEqual(listed[0]['attemptStatus'],'in_progress')
                    another_student=str(uuid4())
                    self.assertIsNone((await call('GET',f'/quiz/exams?classId={cls}&studentId={another_student}'))['exams'][0]['attemptId'])
                    timed=await call('POST',f'/quiz/exams/{eid}/attempts',{'studentId':another_student})
                    async with pool.acquire() as conn:
                        await conn.execute("UPDATE quiz_attempts SET started_at=now()-interval '31 minutes' WHERE id=$1",__import__('uuid').UUID(timed['attemptId']))
                    timed_list=(await call('GET',f'/quiz/exams?classId={cls}&studentId={another_student}'))['exams'][0]
                    self.assertEqual(timed_list['attemptStatus'],'graded')
                    async with pool.acquire() as conn:
                        mode=await conn.fetchval('SELECT submit_mode FROM quiz_attempts WHERE id=$1',__import__('uuid').UUID(timed['attemptId']))
                    self.assertEqual(mode,'auto_timeout')
                    late_student=str(uuid4())
                    late=await call('POST',f'/quiz/exams/{eid}/attempts',{'studentId':late_student})
                    async with pool.acquire() as conn:
                        await conn.execute("UPDATE quiz_attempts SET started_at=now()-interval '31 minutes' WHERE id=$1",__import__('uuid').UUID(late['attemptId']))
                    await call('PUT',f'/quiz/attempts/{late["attemptId"]}/answers/{eq["id"]}',{'studentId':late_student,'selectedLabels':'A'},409)
                    async with pool.acquire() as conn:
                        mode=await conn.fetchval('SELECT submit_mode FROM quiz_attempts WHERE id=$1',__import__('uuid').UUID(late['attemptId']))
                    self.assertEqual(mode,'auto_timeout')
                    self.assertNotIn('explanation',eq)
                    self.assertTrue(all('isCorrect' not in o for o in eq['options']))
                    again=await call('POST',f'/quiz/exams/{eid}/attempts',{'studentId':student});self.assertEqual(aid,again['attemptId'])
                    await call('PUT',f'/quiz/attempts/{aid}/answers/{eq["id"]}',{'studentId':str(uuid4()),'selectedLabels':'AC'},403)
                    await call('PUT',f'/quiz/attempts/{aid}/answers/{eq["id"]}',{'studentId':student,'selectedLabels':'A'})
                    submitted=await call('POST',f'/quiz/attempts/{aid}/submit',{'studentId':student});self.assertEqual(submitted,{'submitted':True,'locked':True,'score':None})
                    listed=(await call('GET',exam_list_url))['exams']
                    self.assertEqual(listed[0]['attemptStatus'],'graded')
                    self.assertFalse(listed[0]['resultAvailable'])
                    instructor_list=(await call('GET',f'/quiz/exams?classId={cls}'))['exams']
                    self.assertEqual(instructor_list[0]['completedCount'],3)
                    await call('PUT',f'/quiz/attempts/{aid}/answers/{eq["id"]}',{'studentId':student,'selectedLabels':'AC'},409)
                    closed_student=str(uuid4())
                    closed_attempt=await call('POST',f'/quiz/exams/{eid}/attempts',{'studentId':closed_student})
                    await call('POST',f'/quiz/exams/{eid}/close-early',{})
                    async with pool.acquire() as conn:
                        closed_row=await conn.fetchrow('SELECT status,submit_mode FROM quiz_attempts WHERE id=$1',__import__('uuid').UUID(closed_attempt['attemptId']))
                    self.assertEqual((closed_row['status'],closed_row['submit_mode']),('graded','closed_by_lecturer'))
                    listed=(await call('GET',exam_list_url))['exams']
                    self.assertEqual(listed[0]['availability'],'closed')
                    self.assertTrue(listed[0]['resultAvailable'])
                    result=await call('GET',f'/quiz/attempts/{aid}/result?studentId={student}');self.assertEqual(float(result['score']),0)
                    empty_answer = await call('POST',f'/quiz/exams/{eid}/questions/{eq["id"]}/regrade',
                                              {'correctLabels':''},400)
                    self.assertEqual(empty_answer['code'],'E-QG-07')
                    await call('POST',f'/quiz/exams/{eid}/questions/{eq["id"]}/regrade',{'correctLabels':'A'})
                    result=await call('GET',f'/quiz/attempts/{aid}/result?studentId={student}');self.assertEqual(float(result['score']),10);self.assertEqual(float(result['previousScore']),0)
                    self.assertEqual(result['questions'][0]['explanation'],q['explanation'])
                    await call('POST',f'/quiz/exams/{eid}/attempts',{'studentId':str(uuid4())},409)
                    await call('DELETE',f'/quiz/sets/{sid}/questions/{added["id"]}')
                    await call('POST',f'/quiz/sets/{sid}/publish',pub,400)
                    active_outcome=str(uuid4())
                    generated_set=await call('POST','/quiz/sets',{
                        **body,'outcomeQuotas':[{'outcomeId':active_outcome,'requestedCount':1}]})
                    generated_id=generated_set['questionSetId'];sets.append(generated_id)
                    self.assertIsNotNone(await begin(pool,generated_id))
                    async with pool.acquire() as conn:
                        await conn.execute("UPDATE question_sets SET heartbeat_at=now()-interval '1 minute' WHERE id=$1",__import__('uuid').UUID(generated_id))
                        old_heartbeat=await conn.fetchval('SELECT heartbeat_at FROM question_sets WHERE id=$1',__import__('uuid').UUID(generated_id))
                    await report_progress(pool,generated_id,1)
                    async with pool.acquire() as conn:
                        progress_row=await conn.fetchrow('SELECT status,generated_count,heartbeat_at FROM question_sets WHERE id=$1',__import__('uuid').UUID(generated_id))
                    self.assertEqual((progress_row['status'],progress_row['generated_count']),('processing',1))
                    self.assertGreater(progress_row['heartbeat_at'],old_heartbeat)
                    generated_question=GeneratedQuestion('Câu hỏi sinh tự động có căn cứ?',
                        'recognize','Giải thích từ tài liệu.',1,None,
                        (('Đúng',True),('Sai B',False),('Sai C',False),('Sai D',False)))
                    assigned=assign_outcomes([generated_question],
                        [{'id':active_outcome,'topicCodes':['C01']}],
                        [{'outcome_id':active_outcome,'requested_count':1}],'C01')
                    await finish(pool,generated_id,material,assigned)
                    await report_progress(pool,generated_id,9)
                    async with pool.acquire() as conn:
                        final_progress=await conn.fetchrow('SELECT status,generated_count FROM question_sets WHERE id=$1',__import__('uuid').UUID(generated_id))
                    self.assertEqual((final_progress['status'],final_progress['generated_count']),('pending_review',1))
                    generated_exam=await call('POST',f'/quiz/sets/{generated_id}/publish',{
                        **pub,'outcomes':[{'id':active_outcome,'code':'CLO1'}]})
                    exams.append(generated_exam['examId'])
                    self.assertEqual(generated_exam['status'],'published')
        finally:
            async with pool.acquire() as conn:
                for eid in exams:
                    from uuid import UUID
                    eid=UUID(eid)
                    await conn.execute('DELETE FROM attempt_answers WHERE attempt_id IN (SELECT id FROM quiz_attempts WHERE exam_id=$1)',eid)
                    await conn.execute('DELETE FROM quiz_attempts WHERE exam_id=$1',eid)
                    await conn.execute('DELETE FROM exam_options WHERE exam_question_id IN (SELECT id FROM exam_questions WHERE exam_id=$1)',eid)
                    await conn.execute('DELETE FROM exam_questions WHERE exam_id=$1',eid)
                    await conn.execute('DELETE FROM quiz_exams WHERE id=$1',eid)
                for sid in sets:
                    from uuid import UUID
                    sid=UUID(sid)
                    await conn.execute('DELETE FROM draft_options WHERE draft_question_id IN (SELECT id FROM draft_questions WHERE question_set_id=$1)',sid)
                    await conn.execute('DELETE FROM draft_questions WHERE question_set_id=$1',sid)
                    await conn.execute('DELETE FROM set_outcome_quotas WHERE question_set_id=$1',sid)
                    await conn.execute('DELETE FROM question_sets WHERE id=$1',sid)
            await pool.close()
