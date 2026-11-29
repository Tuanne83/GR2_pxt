"""
FC.TGAR.HDS — hạn mức lượt hỏi, phiên trò chuyện và lưu lượt hỏi đáp.

Vì sao những bảng này nằm ở `gr2_tgar` chứ không ở `gr2_core`: theo
`ai-tutor-rag-erd.md`, hạn mức được suy từ chính các lượt hỏi (`daily_quotas`
cạnh `chat_messages`), nên tách hai thứ sang hai CSDL là tự tạo ra hai nguồn sự
thật phải đồng bộ. Core chỉ sở hữu xác thực, quyền thành viên lớp và cờ bật/tắt
Trợ giảng; mọi thứ về *lượt hỏi* thuộc dịch vụ này.

Hai chỗ dễ sai, đã xử lý tường minh:

1. **Ngày hiệu lực là ngày `UTC+7`, không phải ngày của máy chủ.** `BR.HDS.01`
   đặt mốc làm mới hạn mức là `00:00 UTC+7`. Container chạy theo `UTC`, nên nếu
   lấy `CURRENT_DATE` thì từ 00:00 đến 07:00 giờ Việt Nam hệ thống sẽ tính sang
   ngày hôm trước — sinh viên hỏi lúc 1 giờ sáng bị trừ vào hạn mức ngày cũ.

2. **Hoàn trả gắn với ngày GỬI câu hỏi và chỉ một lần.** Một câu hỏi gửi lúc
   23:59:50 có thể bị quá hạn 30 giây sang ngày mới; hoàn trả phải vào đúng ô
   của ngày gửi, không phải ngày lúc hoàn. Tính "chỉ một lần" dựa vào cờ
   `chat_messages.counted_in_quota`: chỉ hoàn khi cờ còn `true`, và việc hạ cờ
   nằm trong cùng giao dịch — nên gọi hoàn hai lần cũng chỉ trừ một lượt.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from typing import Any
from uuid import UUID, uuid4

logger = logging.getLogger(__name__)

#: `BR-03` / `BR.HDS.01`: 50 lượt mỗi sinh viên, mỗi môn, mỗi ngày.
DAILY_LIMIT = 50

#: Múi giờ nghiệp vụ. Hạn mức làm mới lúc `00:00` theo múi này.
VN_TZ = timezone(timedelta(hours=7))

#: Tiêu đề phiên mặc định — cắt từ câu hỏi đầu, cột `title` giới hạn 100 ký tự.
TITLE_MAX = 100


def business_date(moment: datetime | None = None) -> date:
    """Ngày hiệu lực theo `UTC+7` của một thời điểm (mặc định: bây giờ)."""
    now = moment or datetime.now(timezone.utc)
    if now.tzinfo is None:
        now = now.replace(tzinfo=timezone.utc)
    return now.astimezone(VN_TZ).date()


@dataclass(frozen=True)
class Reservation:
    """Một lượt hỏi đã được tạm giữ, đủ thông tin để hoàn trả đúng ô."""

    message_id: UUID
    session_id: UUID
    usage_date: date
    remaining: int


class QuotaExhausted(Exception):
    """Đã dùng hết 50 lượt trong ngày — `E-TR-02`, khóa ô nhập đến `00:00`."""


async def reserve(
    pool: Any,
    *,
    student_id: str,
    class_id: str,
    question: str,
    session_id: str | None = None,
) -> Reservation:
    """
    `CB.02` — tạm giữ 01 lượt hỏi và mở bản ghi lượt hỏi đáp.

    Việc tăng bộ đếm dùng `ON CONFLICT ... WHERE used_count < 50` nên hai tab
    bấm Gửi cùng lúc KHÔNG thể cùng vượt trần: câu lệnh nào không tăng được thì
    không trả về dòng nào, và ta ném `QuotaExhausted`. Đặt điều kiện trong câu
    lệnh thay vì đọc-rồi-ghi là cách duy nhất đúng ở đây — đọc trước rồi mới
    ghi là kẽ hở kinh điển cho hai yêu cầu song song.

    Ném `QuotaExhausted` khi đã hết lượt. Không bắt ngoại lệ này rồi trả lời
    tiếp: hạn mức là ràng buộc nghiệp vụ, không phải lời khuyên.
    """
    usage_date = business_date()

    async with pool.acquire() as conn:
        async with conn.transaction():
            used = await conn.fetchval(
                """
                INSERT INTO daily_quotas (id, student_id, class_id, usage_date, used_count)
                VALUES ($1, $2, $3, $4, 1)
                ON CONFLICT (student_id, class_id, usage_date) DO UPDATE
                    SET used_count = daily_quotas.used_count + 1
                  WHERE daily_quotas.used_count < $5
                RETURNING used_count
                """,
                uuid4(),
                UUID(student_id),
                UUID(class_id),
                usage_date,
                DAILY_LIMIT,
            )
            if used is None:
                raise QuotaExhausted(
                    f"Sinh viên {student_id} đã dùng hết {DAILY_LIMIT} lượt ngày {usage_date}"
                )

            resolved_session = (
                UUID(session_id)
                if session_id
                else await _open_session(
                    conn, class_id=class_id, student_id=student_id, question=question
                )
            )

            message_id = await conn.fetchval(
                """
                INSERT INTO chat_messages
                    (id, session_id, question_text, status, counted_in_quota, asked_at)
                VALUES ($1, $2, $3, 'streaming', true, now())
                RETURNING id
                """,
                uuid4(),
                resolved_session,
                question,
            )

    return Reservation(
        message_id=message_id,
        session_id=resolved_session,
        usage_date=usage_date,
        remaining=DAILY_LIMIT - used,
    )


async def _open_session(conn: Any, *, class_id: str, student_id: str, question: str) -> UUID:
    """Mở phiên mới, lấy câu hỏi đầu làm tiêu đề."""
    title = question.strip()[:TITLE_MAX] or "Phiên trò chuyện"
    return await conn.fetchval(
        """
        INSERT INTO chat_sessions (id, class_id, student_id, title, created_at, last_message_at)
        VALUES ($1, $2, $3, $4, now(), now())
        RETURNING id
        """,
        uuid4(),
        UUID(class_id),
        UUID(student_id),
        title,
    )


async def refund(
    pool: Any,
    *,
    reservation: Reservation,
    student_id: str,
    class_id: str,
    status: str,
    mode: str | None = None,
) -> int | None:
    """
    `NL.03` / `NL.04` — hoàn trả 01 lượt hỏi, đúng ô của ngày đã gửi.

    `status` là nhãn `tr_message_status`: `timeout` khi quá 30 giây, `completed`
    khi từ chối ngoài phạm vi (lượt hỏi đã xử lý xong, chỉ là không có câu trả
    lời). Trả về số lượt còn lại sau khi hoàn, hoặc `None` nếu lượt này đã được
    hoàn trước đó.

    `GREATEST(used_count - 1, 0)` là chốt an toàn cuối: dù có đường nào lọt qua
    cờ `counted_in_quota`, bộ đếm cũng không thể âm.
    """
    async with pool.acquire() as conn:
        async with conn.transaction():
            lowered = await conn.fetchval(
                """
                UPDATE chat_messages
                   SET counted_in_quota = false,
                       status = $2::tr_message_status,
                       pedagogy_mode = COALESCE($3::tr_pedagogy_mode, pedagogy_mode),
                       completed_at = now()
                 WHERE id = $1 AND counted_in_quota
                RETURNING id
                """,
                reservation.message_id,
                status,
                mode,
            )
            if lowered is None:
                logger.info("Lượt hỏi %s đã được hoàn trước đó", reservation.message_id)
                return None

            used = await conn.fetchval(
                """
                UPDATE daily_quotas
                   SET used_count = GREATEST(used_count - 1, 0)
                 WHERE student_id = $1 AND class_id = $2 AND usage_date = $3
                RETURNING used_count
                """,
                UUID(student_id),
                UUID(class_id),
                reservation.usage_date,
            )

    return DAILY_LIMIT - (used or 0)


async def complete(
    pool: Any,
    *,
    reservation: Reservation,
    answer_text: str,
    mode: str,
    citations: list[dict],
    top_similarity: float | None,
    first_token_ms: int | None,
    status: str = "completed",
) -> None:
    """
    `CB.05` — lưu câu trả lời, thẻ trích dẫn và số đo thời gian.

    `status='stopped'` cho `TD.03`(a): sinh viên bấm Dừng sau khi đã có chữ.
    Lượt hỏi đó **vẫn tính 01 lượt** (`BR-08`), nên hàm này KHÔNG chạm hạn mức.

    `quoted_text` lưu nguyên văn đoạn đã dùng để trả lời. Đây là yêu cầu của
    `BR-06`: về sau giảng viên gỡ hoặc thay tài liệu thì thẻ trích dẫn cũ vẫn
    hiển thị được nội dung tại thời điểm trả lời, kèm nhãn *Tài liệu gốc đã
    thay đổi* — nên không thể chỉ lưu khoá trỏ sang `doc_chunks`.
    """
    async with pool.acquire() as conn:
        async with conn.transaction():
            await conn.execute(
                """
                UPDATE chat_messages
                   SET answer_text = $2,
                       pedagogy_mode = $3::tr_pedagogy_mode,
                       top_similarity = $4,
                       status = $5::tr_message_status,
                       first_token_ms = $6,
                       completed_at = now()
                 WHERE id = $1
                """,
                reservation.message_id,
                answer_text,
                mode,
                top_similarity,
                status,
                first_token_ms,
            )

            if citations:
                await conn.executemany(
                    """
                    INSERT INTO message_citations
                        (id, message_id, chunk_id, material_name, page_no, quoted_text)
                    VALUES ($1, $2, $3, $4, $5, $6)
                    """,
                    [
                        (
                            uuid4(),
                            reservation.message_id,
                            None,
                            citation["fileName"],
                            citation["pageNumber"],
                            citation.get("quotedText", ""),
                        )
                        for citation in citations
                    ],
                )

            await conn.execute(
                "UPDATE chat_sessions SET last_message_at = now() WHERE id = $1",
                reservation.session_id,
            )


async def recent_turns(pool: Any, *, session_id: str, limit: int = 5) -> list[tuple[str, str]]:
    """
    `BR-05` — tối đa 5 lượt hỏi đáp gần nhất CỦA ĐÚNG phiên này.

    Lọc theo `session_id` là chỗ thực thi việc cô lập giữa các phiên: lấy theo
    sinh viên thì ngữ cảnh của một phiên sẽ rò sang phiên khác.

    Chỉ lấy lượt `completed` — lượt bị từ chối hoặc quá hạn không có câu trả lời
    nên đưa vào ngữ cảnh chỉ làm mô hình học theo cách trả lời sai.
    """
    async with pool.acquire() as conn:
        rows = await conn.fetch(
            """
            SELECT question_text, answer_text
              FROM chat_messages
             WHERE session_id = $1
               AND status = 'completed'
               AND answer_text IS NOT NULL
             ORDER BY asked_at DESC
             LIMIT $2
            """,
            UUID(session_id),
            limit,
        )
    return [(row["question_text"], row["answer_text"]) for row in reversed(rows)]


async def session_messages(
    pool: Any, *, session_id: str, student_id: str
) -> list[dict[str, Any]] | None:
    """
    Toàn bộ lượt hỏi-đáp đã hoàn thành của một phiên — khôi phục hội thoại sau
    khi sinh viên tải lại trang (`F5`).

    KHÔNG phải `FC.TGAR.QLP` (quản lý nhiều phiên, đổi tên, ẩn danh hóa — đã
    cắt khỏi phạm vi 14 tuần theo `sprint-roadmap2.md` Mục 4.3). Đây chỉ khôi
    phục ĐÚNG MỘT phiên sinh viên đang hỏi dở, phát hiện thật 2026-11-28: F5 lại
    trang làm mất sạch hội thoại trên giao diện dù dữ liệu vẫn còn nguyên.

    Trả `None` khi phiên không tồn tại HOẶC không thuộc `student_id` này — gộp
    chung hai trường hợp (giống tinh thần `E-TR-06` ở `FC.TGAR.TDP`): không cần
    phân biệt "phiên không có" với "phiên của người khác" ở tầng API công khai.

    `materialId` của mỗi thẻ trích dẫn luôn là `None` — bảng `message_citations`
    cố ý không lưu khóa trỏ sang `course_materials` (`BR-06`: trích dẫn phải
    đọc được kể cả khi tài liệu gốc đã đổi), nên khi khôi phục lại không biết
    tài liệu hiện có còn là bản đã trích hay không. Giao diện coi mọi thẻ trích
    dẫn phục hồi như đã ở trạng thái "tài liệu gốc có thể đã thay đổi" — chấp
    nhận được vì đây chỉ là xem lại, không phải nhánh nghiệp vụ chính.
    """
    async with pool.acquire() as conn:
        owner = await conn.fetchval(
            "SELECT student_id FROM chat_sessions WHERE id = $1", UUID(session_id)
        )
        if owner is None or str(owner) != student_id:
            return None

        rows = await conn.fetch(
            """
            SELECT id, question_text, answer_text, asked_at
              FROM chat_messages
             WHERE session_id = $1
               AND status = 'completed'
               AND answer_text IS NOT NULL
             ORDER BY asked_at ASC
            """,
            UUID(session_id),
        )

        citation_rows = await conn.fetch(
            """
            SELECT message_id, material_name, page_no, quoted_text
              FROM message_citations
             WHERE message_id = ANY($1::uuid[])
            """,
            [row["id"] for row in rows],
        )

    citations_by_message: dict[UUID, list[dict[str, Any]]] = {}
    for c in citation_rows:
        citations_by_message.setdefault(c["message_id"], []).append(
            {
                "materialId": None,
                "fileName": c["material_name"],
                "pageNumber": c["page_no"],
                "label": f"{c['material_name']}, trang {c['page_no']}",
                "quotedText": c["quoted_text"],
            }
        )

    return [
        {
            "messageId": str(row["id"]),
            "question": row["question_text"],
            "answer": row["answer_text"],
            "askedAt": row["asked_at"].isoformat(),
            "citations": citations_by_message.get(row["id"], []),
        }
        for row in rows
    ]


async def remaining_quota(pool: Any, *, student_id: str, class_id: str) -> int:
    """Số lượt còn lại hôm nay, cho giao diện hiện `Còn X/50 lượt`."""
    async with pool.acquire() as conn:
        used = await conn.fetchval(
            """
            SELECT used_count FROM daily_quotas
             WHERE student_id = $1 AND class_id = $2 AND usage_date = $3
            """,
            UUID(student_id),
            UUID(class_id),
            business_date(),
        )
    return DAILY_LIMIT - (used or 0)
