"""Các truy vấn CSDL riêng gr2_cbtl."""

from decimal import Decimal
from uuid import UUID, uuid4


async def begin(pool, submission_id: str, key: str):
    async with pool.acquire() as conn:
        async with conn.transaction():
            row = await conn.fetchrow(
                """UPDATE essay_submissions SET grading_started_at=now(),
                   grading_idempotency_key=$2,grading_error=NULL
                   WHERE id=$1 AND status='grading' AND grading_started_at IS NULL
                   RETURNING *""", UUID(submission_id), key)
            if not row:
                return None
            assignment = await conn.fetchrow(
                "SELECT * FROM essay_assignments WHERE id=$1", row["assignment_id"])
            criteria = await conn.fetch(
                "SELECT * FROM rubric_criteria WHERE assignment_id=$1 ORDER BY order_no,id",
                assignment["id"])
            return {**dict(row), **dict(assignment), "submission_id": row["id"],
                    "criteria": [dict(item) for item in criteria]}


async def record_retry(pool, submission_id: str, key: str):
    async with pool.acquire() as conn:
        return await conn.fetchval(
            """UPDATE essay_submissions SET grading_retry_count=grading_retry_count+1
               WHERE id=$1 AND status='grading' AND grading_idempotency_key=$2
               RETURNING grading_retry_count""",
            UUID(submission_id), key)


async def finish(pool, submission_id: str, key: str, results, total: Decimal):
    async with pool.acquire() as conn:
        async with conn.transaction():
            row = await conn.fetchrow(
                "SELECT assignment_id,status,grading_idempotency_key FROM essay_submissions WHERE id=$1 FOR UPDATE",
                UUID(submission_id))
            if not row or row["status"] != "grading" or row["grading_idempotency_key"] != key:
                return False
            criteria = await conn.fetch(
                "SELECT id,code FROM rubric_criteria WHERE assignment_id=$1", row["assignment_id"])
            ids = {item["code"]: item["id"] for item in criteria}
            for item in results:
                await conn.execute(
                    """INSERT INTO criterion_scores
                       (id,submission_id,criterion_id,ai_score,evidence_text,ai_feedback)
                       VALUES($1,$2,$3,$4,$5,$6)
                       ON CONFLICT(submission_id,criterion_id) DO UPDATE
                       SET ai_score=excluded.ai_score,evidence_text=excluded.evidence_text,
                           ai_feedback=excluded.ai_feedback""",
                    uuid4(), UUID(submission_id), ids[item.code], item.score,
                    item.evidence or "Không tìm thấy bằng chứng trong bài làm", item.feedback)
            await conn.execute(
                """UPDATE essay_submissions SET status='pending_review',ai_total_score=$2,
                   grading_started_at=NULL WHERE id=$1""", UUID(submission_id), total)
            return True


async def fail(pool, submission_id: str, key: str, reason: str):
    async with pool.acquire() as conn:
        await conn.execute(
            """UPDATE essay_submissions SET status='grading_error',grading_error=$2,
               grading_started_at=NULL WHERE id=$1 AND status='grading'
               AND grading_idempotency_key=$3""",
            UUID(submission_id), reason[:1000], key)


# Tất cả câu SQL của các tuyến REST nội bộ. Nhóm theo tên tuyến và thứ tự thao tác.
SQL = {
    'class_scope.assignment': 'SELECT class_id FROM essay_assignments WHERE id=$1',
    'class_scope.submission': '''SELECT a.class_id FROM essay_submissions s
        JOIN essay_assignments a ON a.id=s.assignment_id WHERE s.id=$1''',
    'prompt_attachment.update': '''UPDATE essay_assignments SET
        prompt_attachment_key=$2,prompt_attachment_name=$3,prompt_attachment_size_bytes=$4
        WHERE id=$1 RETURNING *''',
    'prompt_attachment.clear': '''UPDATE essay_assignments SET
        prompt_attachment_key=NULL,prompt_attachment_name=NULL,prompt_attachment_size_bytes=NULL
        WHERE id=$1 RETURNING *''',
    'create_assignment.01': 'INSERT INTO essay_assignments(id,class_id,created_by,title,prompt,model_answer,due_at,close_at,regrade_window_days)\n               VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)',
    'list_assignments.01': 'SELECT * FROM essay_assignments WHERE class_id=$1 ORDER BY due_at DESC',
    'get_assignment.01': 'SELECT * FROM essay_assignments WHERE id=$1',
    'get_assignment.02': 'SELECT * FROM rubric_criteria WHERE assignment_id=$1 ORDER BY order_no',
    'update_assignment.01': 'SELECT * FROM essay_assignments WHERE id=$1 FOR UPDATE',
    'update_assignment.02': 'SELECT count(*) FROM essay_submissions WHERE assignment_id=$1 AND submitted_at IS NOT NULL',
    'update_assignment.03': 'UPDATE essay_assignments SET title=$2,prompt=$3,model_answer=$4,due_at=$5,close_at=$6 WHERE id=$1',
    'update_assignment.04': 'UPDATE essay_assignments SET regrade_window_days=$2 WHERE id=$1',
    'update_rubric.01': 'SELECT * FROM essay_assignments WHERE id=$1 FOR UPDATE',
    'update_rubric.02': 'SELECT count(*) FROM essay_submissions WHERE assignment_id=$1 AND submitted_at IS NOT NULL',
    'update_rubric.03': 'DELETE FROM rubric_criteria WHERE assignment_id=$1',
    'update_rubric.04': 'INSERT INTO rubric_criteria(id,assignment_id,code,description,max_score,order_no,outcome_id,warn_form_mismatch)\n                                  VALUES($1,$2,$3,$4,$5,$6,$7,$8)',
    'rubric_view.01': 'SELECT * FROM rubric_criteria WHERE assignment_id=$1 ORDER BY order_no',
    'suggest_assignment_rubric.01': 'SELECT prompt,model_answer FROM essay_assignments WHERE id=$1',
    'publish_assignment.01': 'SELECT * FROM essay_assignments WHERE id=$1 FOR UPDATE',
    'publish_assignment.02': 'SELECT code,description,max_score FROM rubric_criteria WHERE assignment_id=$1',
    'publish_assignment.03': "UPDATE essay_assignments SET status='published',published_at=now() WHERE id=$1 AND status='draft'",
    'list_submissions.01': 'SELECT * FROM essay_submissions WHERE assignment_id=$1 ORDER BY submitted_at,id',
    'own_submission.01': 'SELECT * FROM essay_submissions WHERE assignment_id=$1 AND student_id=$2',
    'own_submission.02': '''SELECT cs.criterion_id,rc.code,rc.description,rc.max_score,
        cs.final_score,cs.lecturer_feedback,
        EXISTS(SELECT 1 FROM score_change_logs l
               WHERE l.submission_id=cs.submission_id AND l.criterion_id=cs.criterion_id)
          AS changed_after_publish
        FROM criterion_scores cs
        JOIN rubric_criteria rc ON rc.id=cs.criterion_id
        WHERE cs.submission_id=$1 ORDER BY rc.order_no''',
    'save_draft.01': 'SELECT * FROM essay_assignments WHERE id=$1 FOR UPDATE',
    'save_draft.02': 'SELECT * FROM essay_submissions WHERE assignment_id=$1 AND student_id=$2 FOR UPDATE',
    'save_draft.03': 'INSERT INTO essay_submissions(id,assignment_id,student_id,draft_text,draft_saved_at)\n                              VALUES($1,$2,$3,$4,now()) ON CONFLICT(assignment_id,student_id)\n                              DO UPDATE SET draft_text=excluded.draft_text,draft_saved_at=now(),\n                                  version=essay_submissions.version+1 RETURNING draft_saved_at',
    'save_submission.01': 'SELECT * FROM essay_assignments WHERE id=$1 FOR UPDATE',
    'save_submission.02': 'SELECT * FROM essay_submissions WHERE assignment_id=$1 AND student_id=$2 FOR UPDATE',
    'save_submission.03': "INSERT INTO essay_submissions(id,assignment_id,student_id,content_text,submitted_at,is_late,status)\n                              VALUES($1,$2,$3,$4,now(),$5,'submitted') ON CONFLICT(assignment_id,student_id)\n                              DO UPDATE SET content_text=excluded.content_text,file_name=NULL,storage_key=NULL,file_type=NULL,\n                              submitted_at=now(),\n                              is_late=excluded.is_late,status='submitted',version=essay_submissions.version+1\n                              RETURNING id,is_late,version",
    'save_file_submission.01': 'SELECT * FROM essay_assignments WHERE id=$1 FOR UPDATE',
    'save_file_submission.02': 'SELECT status FROM essay_submissions WHERE assignment_id=$1 AND student_id=$2 FOR UPDATE',
    'save_file_submission.03': "INSERT INTO essay_submissions\n                (id,assignment_id,student_id,file_name,storage_key,file_type,submitted_at,is_late,status)\n                VALUES($1,$2,$3,$4,$5,'pdf',now(),$6,'submitted')\n                ON CONFLICT(assignment_id,student_id) DO UPDATE SET\n                content_text=NULL,file_name=excluded.file_name,storage_key=excluded.storage_key,\n                file_type='pdf',submitted_at=now(),is_late=excluded.is_late,status='submitted',\n                version=essay_submissions.version+1 RETURNING id,is_late,version",
    'confirm_submission.01': "SELECT s.id,a.close_at FROM essay_submissions s\n                                   JOIN essay_assignments a ON a.id=s.assignment_id\n                                   WHERE s.id=$1 AND s.status='submitted' FOR UPDATE OF s",
    'confirm_submission.02': "UPDATE essay_submissions SET status='grading',locked_at=now(),\n                                   grading_started_at=NULL WHERE id=$1",
    'confirm_submission.03': "UPDATE essay_submissions SET status='submitted',locked_at=NULL\n                           WHERE id=$1 AND status='grading' AND grading_started_at IS NULL",
    'get_submission.01': 'SELECT id,assignment_id,student_id,status FROM essay_submissions WHERE id=$1',
    'submission_detail.01': 'SELECT * FROM essay_submissions WHERE id=$1',
    'submission_detail.02': 'SELECT * FROM rubric_criteria WHERE assignment_id=$1 ORDER BY order_no',
    'submission_detail.03': 'SELECT rc.id AS criterion_id,rc.code,rc.description,rc.max_score,\n                                 cs.ai_score,cs.evidence_text,cs.ai_feedback,cs.final_score,\n                                 cs.lecturer_feedback,coalesce(cs.is_manual,false) AS is_manual\n                                 FROM rubric_criteria rc LEFT JOIN criterion_scores cs\n                                 ON cs.criterion_id=rc.id AND cs.submission_id=$1\n                                 WHERE rc.assignment_id=$2 ORDER BY rc.order_no',
    'submission_detail.04': 'SELECT l.criterion_id,rc.code AS criterion_code,l.old_score,l.new_score,\n                                   l.reason,l.source,l.changed_by,l.changed_at FROM score_change_logs l\n                                   JOIN rubric_criteria rc ON rc.id=l.criterion_id\n                                   WHERE l.submission_id=$1 ORDER BY l.changed_at',
    'approve_submission.01': 'SELECT * FROM essay_submissions WHERE id=$1 FOR UPDATE',
    'approve_submission.02': 'SELECT cs.final_score,rc.max_score FROM rubric_criteria rc\n                                       LEFT JOIN criterion_scores cs ON cs.criterion_id=rc.id AND cs.submission_id=$1\n                                       WHERE rc.assignment_id=$2',
    'approve_submission.03': "UPDATE essay_submissions SET status='approved',final_total_score=$2,approved_by=$3,approved_at=now() WHERE id=$1",
    'save_scores.01': 'SELECT * FROM essay_submissions WHERE id=$1 FOR UPDATE',
    'save_scores.02': 'SELECT id,max_score FROM rubric_criteria WHERE assignment_id=$1',
    'save_scores.03': 'SELECT final_score FROM criterion_scores WHERE submission_id=$1 AND criterion_id=$2',
    'save_scores.04': "INSERT INTO score_change_logs(id,submission_id,criterion_id,old_score,new_score,reason,source,changed_by)\n                                      VALUES($1,$2,$3,$4,$5,$6,'manual_adjust',$7)",
    'save_scores.05': 'INSERT INTO criterion_scores(id,submission_id,criterion_id,final_score,lecturer_feedback,is_manual)\n                                  VALUES($1,$2,$3,$4,$5,$6)\n                                  ON CONFLICT(submission_id,criterion_id) DO UPDATE\n                                  SET final_score=excluded.final_score,\n                                      lecturer_feedback=excluded.lecturer_feedback,\n                                      is_manual=excluded.is_manual',
    'save_scores.06': "UPDATE essay_submissions SET final_total_score=$2,\n                               changed_after_publish=changed_after_publish OR $3,\n                               status=CASE WHEN $3 THEN 'republished'::eg_submission_status ELSE status END\n                               WHERE id=$1",
    'regrade_ai.01': "UPDATE essay_submissions SET status='grading',grading_retry_count=0,\n                                   grading_started_at=NULL,grading_idempotency_key=NULL,grading_error=NULL\n                                   WHERE id=$1 AND status='grading_error' RETURNING id",
    'regrade_ai.02': "UPDATE essay_submissions SET status='grading_error'\n                           WHERE id=$1 AND status='grading' AND grading_started_at IS NULL",
    'publish_scores.01': "SELECT id,class_id,status FROM essay_assignments WHERE id=$1 FOR UPDATE",
    'publish_scores.02': "SELECT s.id FROM essay_submissions s\n                                  WHERE s.assignment_id=$1 AND s.status IN ('approved','pending_review')\n                                  AND NOT EXISTS (SELECT 1 FROM rubric_criteria rc WHERE rc.assignment_id=$1\n                                      AND NOT EXISTS (SELECT 1 FROM criterion_scores cs WHERE cs.criterion_id=rc.id\n                                          AND cs.submission_id=s.id AND coalesce(cs.final_score,cs.ai_score) IS NOT NULL))\n                                  FOR UPDATE OF s",
    'publish_scores.03': "SELECT id FROM essay_submissions WHERE assignment_id=$1 AND status IN ('grading_error','grading')",
    'publish_scores.04': 'UPDATE criterion_scores cs SET final_score=coalesce(cs.final_score,cs.ai_score)\n                              WHERE cs.submission_id=ANY($1::uuid[])',
    'publish_scores.05': "UPDATE essay_submissions SET status='published',published_at=now(),\n                              final_total_score=coalesce(final_total_score,ai_total_score),\n                              approved_by=coalesce(approved_by,$2),approved_at=coalesce(approved_at,now())\n                              WHERE id=ANY($1::uuid[])",
    'publish_scores.06': 'UPDATE essay_assignments SET scores_published_at=coalesce(scores_published_at,now()) WHERE id=$1',
    'close_due_assignments.01': "UPDATE essay_assignments SET status='closed'\n                       WHERE status='published' AND close_at<=now()",
    'close_due_assignments.02': "SELECT id FROM essay_assignments WHERE status='closed'",
    'close_due_assignments.03': "UPDATE essay_submissions SET status='no_submission',locked_at=now()\n                       WHERE assignment_id=ANY($1::uuid[]) AND status='not_submitted'\n                       AND submitted_at IS NULL",
    'close_due_assignments.04': "UPDATE essay_submissions SET status='grading',locked_at=now(),\n                       grading_started_at=NULL WHERE assignment_id=ANY($1::uuid[])\n                       AND status='submitted' RETURNING id",
    'close_due_assignments.05': "UPDATE essay_submissions SET locked_at=now()\n                       WHERE status='grading'\n                       AND grading_started_at IS NULL AND locked_at < now()-interval '1 minute'\n                       RETURNING id",
    'close_due_assignments.06': "UPDATE essay_submissions\n                       SET grading_retry_count=grading_retry_count+1,grading_started_at=NULL,\n                           grading_idempotency_key=NULL,locked_at=now(),\n                           status=CASE WHEN grading_retry_count+1>=3 THEN 'grading_error'::eg_submission_status\n                                       ELSE 'grading'::eg_submission_status END,\n                           grading_error=CASE WHEN grading_retry_count+1>=3 THEN 'E-EG-06' ELSE NULL END\n                       WHERE status='grading'\n                       AND grading_started_at < now()-interval '15 minutes'\n                       RETURNING id,status",
}
