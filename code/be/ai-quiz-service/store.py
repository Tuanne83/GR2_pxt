"""Ghi nhận kết quả sinh đề vào CSDL riêng gr2_qltn."""

from __future__ import annotations

from random import SystemRandom
from typing import Any
from uuid import UUID, uuid4

from generation import GeneratedQuestion


def shuffled_options(options: tuple[tuple[str, bool], ...]) -> list[tuple[str, bool]]:
    """Trộn nội dung cùng cờ đúng trước khi gán A–F; giữ số đáp án đúng."""
    result = list(options)
    SystemRandom().shuffle(result)
    return result


async def begin(pool: Any, set_id: str) -> dict[str, Any] | None:
    async with pool.acquire() as conn:
        row = await conn.fetchrow(
            """UPDATE question_sets SET status='processing', started_at=now(),
               heartbeat_at=now(), failure_reason=NULL
               WHERE id=$1 AND status IN ('queued','failed') RETURNING *""", UUID(set_id))
        if not row:
            return None
        config = dict(row)
        config["outcome_quotas"] = [dict(quota) for quota in await conn.fetch(
            "SELECT outcome_id,requested_count FROM set_outcome_quotas WHERE question_set_id=$1 ORDER BY id",
            UUID(set_id))]
        return config


async def report_progress(pool: Any, set_id: str, count: int) -> None:
    async with pool.acquire() as conn:
        await conn.execute(
            """UPDATE question_sets SET generated_count=$2, heartbeat_at=now()
               WHERE id=$1 AND status='processing'""", UUID(set_id), count)


async def finish(pool: Any, set_id: str, material_id: str,
                 questions: list[GeneratedQuestion]) -> None:
    async with pool.acquire() as conn:
        async with conn.transaction():
            status = await conn.fetchval(
                "SELECT status FROM question_sets WHERE id=$1 FOR UPDATE", UUID(set_id))
            if status != "processing":
                return
            await conn.execute("DELETE FROM draft_options WHERE draft_question_id IN "
                               "(SELECT id FROM draft_questions WHERE question_set_id=$1)", UUID(set_id))
            await conn.execute("DELETE FROM draft_questions WHERE question_set_id=$1", UUID(set_id))
            for order, question in enumerate(questions, 1):
                question_id = uuid4()
                await conn.execute(
                    """INSERT INTO draft_questions
                       (id, question_set_id, order_no, stem, bloom_level, explanation,
                        source_material_id, source_page, source_section, is_multi_answer,
                        outcome_id, outcome_source)
                       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)""",
                    question_id, UUID(set_id), order, question.stem, question.bloom_level,
                    question.explanation, UUID(material_id), question.source_page,
                    question.source_section, sum(correct for _, correct in question.options) > 1,
                    UUID(question.outcome_id) if question.outcome_id else None,
                    question.outcome_source)
                # LLM thường đặt đáp án đúng đầu tiên. Gán nhãn sau khi trộn
                # để giảng viên/sinh viên không nhìn ra quy luật vị trí.
                for index, (content, correct) in enumerate(shuffled_options(question.options)):
                    await conn.execute(
                        """INSERT INTO draft_options
                           (id,draft_question_id,label,content,is_correct)
                           VALUES ($1,$2,$3,$4,$5)""", uuid4(), question_id,
                        chr(65 + index), content, correct)
            await conn.execute(
                """UPDATE question_sets SET status='pending_review', generated_count=$2,
                   completed_at=now(), heartbeat_at=now() WHERE id=$1 AND status='processing'""",
                UUID(set_id), len(questions))


async def fail(pool: Any, set_id: str, reason: str) -> None:
    async with pool.acquire() as conn:
        await conn.execute(
            """UPDATE question_sets SET status='failed', failure_reason=$2,
               retry_count=retry_count+1, completed_at=now()
               WHERE id=$1 AND status='processing'""", UUID(set_id), reason[:1000])
