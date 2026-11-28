"""
Kiểm `store.py` trên CSDL `gr2_tgar` THẬT — hạn mức, phiên, lượt hỏi đáp.

Phần này không thay thế bằng hàm giả được: điều cần chứng minh chính là hành vi
của `ON CONFLICT ... WHERE used_count < 50` và của giao dịch hoàn trả, tức là
hành vi của PostgreSQL. Thay CSDL bằng hàm giả là kiểm hàm giả.

Dữ liệu thử dùng `student_id`/`class_id` sinh mới mỗi lần chạy và được dọn ở
cuối, nên chạy nhiều lần không bẩn CSDL.

Chạy: TGAR_DATABASE_URL=... python test_store.py
"""

from __future__ import annotations

import asyncio
import os
import sys
from datetime import datetime, timedelta, timezone
from uuid import UUID, uuid4

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import asyncpg

import store

FAIL = 0


def check(label: str, ok: bool, detail: str = "") -> None:
    global FAIL
    if ok:
        print(f"  OK   {label}")
    else:
        print(f"  SAI  {label} — {detail}")
        FAIL += 1


async def run() -> None:
    dsn = os.getenv("TGAR_DATABASE_URL", "postgresql://gr2:gr2@localhost:5433/gr2_tgar")
    pool = await asyncpg.create_pool(dsn, min_size=1, max_size=5)

    student = str(uuid4())
    other_student = str(uuid4())
    klass = str(uuid4())
    other_class = str(uuid4())

    try:
        print("== Ngày hiệu lực theo UTC+7, không theo giờ máy chủ (BR.HDS.01) ==")
        # 17:30 UTC ngày 1 = 00:30 UTC+7 ngày 2 → phải tính sang ngày 2.
        moment = datetime(2026, 3, 1, 17, 30, tzinfo=timezone.utc)
        check(
            "00:30 giờ Việt Nam thuộc ngày mới",
            store.business_date(moment).isoformat() == "2026-03-02",
            store.business_date(moment).isoformat(),
        )
        # 16:30 UTC ngày 1 = 23:30 UTC+7 ngày 1 → vẫn ngày 1.
        check(
            "23:30 giờ Việt Nam vẫn ngày cũ",
            store.business_date(moment - timedelta(hours=1)).isoformat() == "2026-03-01",
        )

        print("== Tạm giữ lượt: trừ dần, mở phiên, mở bản ghi lượt hỏi ==")
        r1 = await store.reserve(
            pool, student_id=student, class_id=klass, question="Mô hình OSI gồm mấy tầng?"
        )
        check("còn 49 lượt sau lượt đầu", r1.remaining == 49, str(r1.remaining))
        check("đã mở phiên", isinstance(r1.session_id, UUID))

        r2 = await store.reserve(
            pool,
            student_id=student,
            class_id=klass,
            question="Còn tầng 4?",
            session_id=str(r1.session_id),
        )
        check("còn 48 lượt sau lượt hai", r2.remaining == 48, str(r2.remaining))
        check("dùng lại đúng phiên cũ", r2.session_id == r1.session_id)

        print("== Hạn mức cô lập theo sinh viên và theo lớp ==")
        r_other_student = await store.reserve(
            pool, student_id=other_student, class_id=klass, question="Câu hỏi của bạn khác"
        )
        check("sinh viên khác có hạn mức riêng", r_other_student.remaining == 49)
        r_other_class = await store.reserve(
            pool, student_id=student, class_id=other_class, question="Câu hỏi lớp khác"
        )
        check("lớp khác có hạn mức riêng", r_other_class.remaining == 49)

        print("== Hoàn trả: đúng ô ngày gửi, và CHỈ một lần (BR.HDS.01) ==")
        after = await store.refund(
            pool,
            reservation=r2,
            student_id=student,
            class_id=klass,
            status="completed",
            mode="out_of_scope",
        )
        check("hoàn xong còn 49", after == 49, str(after))
        again = await store.refund(
            pool,
            reservation=r2,
            student_id=student,
            class_id=klass,
            status="completed",
            mode="out_of_scope",
        )
        check("gọi hoàn lần hai không trừ thêm", again is None, str(again))
        check(
            "số lượt còn lại vẫn là 49",
            await store.remaining_quota(pool, student_id=student, class_id=klass) == 49,
        )

        print("== Không bao giờ vượt trần 50/50 ==")
        # Hoàn một lượt chưa từng tạm giữ (bản ghi khác) không được đẩy quá 50.
        r3 = await store.reserve(pool, student_id=student, class_id=klass, question="Lượt nữa")
        await store.refund(
            pool, reservation=r3, student_id=student, class_id=klass, status="timeout"
        )
        remaining = await store.remaining_quota(pool, student_id=student, class_id=klass)
        check("không vượt trần", remaining <= store.DAILY_LIMIT, str(remaining))

        print("== Chạm trần 50 lượt thì chặn, không trừ âm (E-TR-02) ==")
        capped_student = str(uuid4())
        async with pool.acquire() as conn:
            await conn.execute(
                """
                INSERT INTO daily_quotas (id, student_id, class_id, usage_date, used_count)
                VALUES ($1, $2, $3, $4, $5)
                """,
                uuid4(),
                UUID(capped_student),
                UUID(klass),
                store.business_date(),
                store.DAILY_LIMIT,
            )
        try:
            await store.reserve(
                pool, student_id=capped_student, class_id=klass, question="Lượt thứ 51"
            )
            check("phải ném QuotaExhausted", False, "lại cho hỏi tiếp")
        except store.QuotaExhausted:
            check("ném QuotaExhausted", True)
        async with pool.acquire() as conn:
            used = await conn.fetchval(
                "SELECT used_count FROM daily_quotas WHERE student_id = $1 AND class_id = $2",
                UUID(capped_student),
                UUID(klass),
            )
        check("bộ đếm KHÔNG tăng quá 50", used == store.DAILY_LIMIT, str(used))

        print("== Hai tab bấm Gửi cùng lúc: không cùng vượt trần ==")
        race_student = str(uuid4())
        async with pool.acquire() as conn:
            await conn.execute(
                """
                INSERT INTO daily_quotas (id, student_id, class_id, usage_date, used_count)
                VALUES ($1, $2, $3, $4, $5)
                """,
                uuid4(),
                UUID(race_student),
                UUID(klass),
                store.business_date(),
                store.DAILY_LIMIT - 1,
            )
        results = await asyncio.gather(
            *[
                store.reserve(pool, student_id=race_student, class_id=klass, question=f"song song {i}")
                for i in range(5)
            ],
            return_exceptions=True,
        )
        ok_count = sum(1 for r in results if isinstance(r, store.Reservation))
        blocked = sum(1 for r in results if isinstance(r, store.QuotaExhausted))
        check("đúng 1 lượt được nhận", ok_count == 1, str(ok_count))
        check("4 lượt còn lại bị chặn", blocked == 4, str(blocked))

        print("== Lưu câu trả lời + thẻ trích dẫn (CB.05, BR-06) ==")
        r4 = await store.reserve(
            pool,
            student_id=student,
            class_id=klass,
            question="Tầng vật lý làm gì?",
            session_id=str(r1.session_id),
        )
        await store.complete(
            pool,
            reservation=r4,
            answer_text="Tầng vật lý truyền bit [mang.pdf, trang 7].",
            mode="theory",
            citations=[
                {"fileName": "mang.pdf", "pageNumber": 7, "quotedText": "Tầng vật lý truyền bit."}
            ],
            top_similarity=0.812,
            first_token_ms=1850,
        )
        async with pool.acquire() as conn:
            row = await conn.fetchrow(
                """
                SELECT status, pedagogy_mode, top_similarity, first_token_ms, counted_in_quota
                  FROM chat_messages WHERE id = $1
                """,
                r4.message_id,
            )
            cite = await conn.fetchrow(
                "SELECT material_name, page_no, quoted_text FROM message_citations WHERE message_id = $1",
                r4.message_id,
            )
        check("trạng thái completed", row["status"] == "completed", str(row["status"]))
        check("ghi chế độ sư phạm", row["pedagogy_mode"] == "theory", str(row["pedagogy_mode"]))
        check("ghi điểm tương đồng", float(row["top_similarity"]) == 0.812, str(row["top_similarity"]))
        check("ghi số đo chữ đầu", row["first_token_ms"] == 1850, str(row["first_token_ms"]))
        check("vẫn tính 01 lượt", row["counted_in_quota"] is True)
        check("thẻ trích dẫn đúng trang", cite["page_no"] == 7, str(cite["page_no"]))
        check(
            "BR-06: lưu nguyên văn đoạn trích",
            cite["quoted_text"] == "Tầng vật lý truyền bit.",
            cite["quoted_text"],
        )

        print("== BR-05: ngữ cảnh chỉ lấy 5 lượt completed CỦA ĐÚNG phiên ==")
        turns = await store.recent_turns(pool, session_id=str(r1.session_id))
        check("chỉ có lượt đã hoàn tất", len(turns) == 1, str(len(turns)))
        check("đúng cặp hỏi–đáp", turns[0][0] == "Tầng vật lý làm gì?", turns[0][0])

        other_session = await store.reserve(
            pool, student_id=student, class_id=klass, question="Phiên khác hẳn"
        )
        await store.complete(
            pool,
            reservation=other_session,
            answer_text="Trả lời của phiên khác",
            mode="theory",
            citations=[],
            top_similarity=0.7,
            first_token_ms=1000,
        )
        turns_again = await store.recent_turns(pool, session_id=str(r1.session_id))
        check(
            "phiên khác KHÔNG rò sang",
            all("phiên khác" not in q.lower() for q, _ in turns_again),
            str(turns_again),
        )

        print("== TD.03a: dừng giữa chừng vẫn lưu phần đã hiện, vẫn tính lượt ==")
        r5 = await store.reserve(
            pool, student_id=student, class_id=klass, question="Giải thích dài dòng đi"
        )
        await store.complete(
            pool,
            reservation=r5,
            answer_text="Mô hình OSI gồm",
            mode="theory",
            citations=[],
            top_similarity=0.8,
            first_token_ms=1700,
            status="stopped",
        )
        async with pool.acquire() as conn:
            row5 = await conn.fetchrow(
                "SELECT status, counted_in_quota FROM chat_messages WHERE id = $1", r5.message_id
            )
        check("trạng thái stopped", row5["status"] == "stopped", str(row5["status"]))
        check("vẫn tính 01 lượt (BR-08)", row5["counted_in_quota"] is True)

    finally:
        async with pool.acquire() as conn:
            for sid in (student, other_student):
                await conn.execute(
                    """
                    DELETE FROM message_citations WHERE message_id IN (
                        SELECT m.id FROM chat_messages m JOIN chat_sessions s ON s.id = m.session_id
                         WHERE s.student_id = $1)
                    """,
                    UUID(sid),
                )
                await conn.execute(
                    """
                    DELETE FROM chat_messages WHERE session_id IN (
                        SELECT id FROM chat_sessions WHERE student_id = $1)
                    """,
                    UUID(sid),
                )
                await conn.execute("DELETE FROM chat_sessions WHERE student_id = $1", UUID(sid))
            await conn.execute(
                "DELETE FROM daily_quotas WHERE class_id = $1 OR class_id = $2",
                UUID(klass),
                UUID(other_class),
            )
        await pool.close()


def main() -> int:
    asyncio.run(run())
    print(f"\nKết quả: {'tất cả đạt' if FAIL == 0 else f'{FAIL} phép thử SAI'}")
    return 1 if FAIL else 0


if __name__ == "__main__":
    sys.exit(main())
