"""
ai-tutor-service — phân hệ TGAR (Trợ giảng ảo RAG).

Hai việc:

* `FC.TGAR.KTT` — nhận việc từ hàng đợi, đọc PDF từ kho tệp, chia đoạn theo
  trang, nhúng vector và ghi vào kho tri thức của đúng lớp học phần.
* `FC.TGAR.HDS` — hỏi đáp dạng luồng trên kho tri thức đó, với cổng chặn ảo
  giác hai tầng của `BR-04`.

Còn thiếu, theo `docs/_shared/sprint-roadmap2.md` Mục 5: `FC.TGAR.TDP` (trích
dẫn mở đúng trang trong trình xem PDF hai cột).
"""

import json
import logging
import time
from typing import Any

from ai_core import JobHandler, create_service, ensure_collection, warm_up
from fastapi import Body, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

import qa
import store
from indexing import handle_index_job, handle_revoke_job

logger = logging.getLogger(__name__)

# Lập chỉ mục là việc nền: giảng viên tải PDF lên rồi đi làm việc khác, không
# ngồi chờ. Vì thế đi qua hàng đợi chứ không gọi đồng bộ.
QUEUE_LAP_CHI_MUC = "tgar.index"

# Thu hồi chỉ mục khi giảng viên gỡ hoặc thay tài liệu (`TD.01`, `TD.02`).
QUEUE_THU_HOI = "tgar.revoke"


async def lap_chi_muc_tai_lieu(payload: dict[str, Any], pool: Any) -> None:
    """FC.TGAR.KTT — bóc tách PDF theo trang, chia đoạn, nhúng vector, ghi Qdrant."""
    await handle_index_job(payload, pool)


async def thu_hoi_chi_muc(payload: dict[str, Any], pool: Any) -> None:
    """FC.TGAR.KTT.TD.01 — gỡ đoạn chỉ mục khỏi kho tri thức của lớp."""
    await handle_revoke_job(payload, pool)


async def _san_sang() -> None:
    """
    Việc làm một lần lúc khởi động: dựng bộ sưu tập vector và nạp sẵn mô hình.

    `BR-08` của `MD.TGAR` đặt mốc chữ đầu tiên không quá 2 giây. Lần nhúng đầu
    tiên phải nạp mô hình mất vài giây; để nó rơi vào câu hỏi thật đầu tiên của
    sinh viên thì câu đó chắc chắn vượt mốc.

    Gắn qua tham số `on_startup` của `create_service`, KHÔNG dùng
    `@app.on_event("startup")` — khung đã truyền `lifespan` nên Starlette bỏ
    `on_event` im lặng (xem chú thích của `create_service`).
    """
    await ensure_collection()
    warm_up()


app = create_service(
    [
        JobHandler(queue=QUEUE_LAP_CHI_MUC, handle=lap_chi_muc_tai_lieu),
        JobHandler(queue=QUEUE_THU_HOI, handle=thu_hoi_chi_muc),
    ],
    on_startup=_san_sang,
)


class QuestionRequest(BaseModel):
    """
    Một lượt hỏi, do Core LMS chuyển tiếp sau khi đã xác thực và kiểm quyền.

    Core đã kiểm: sinh viên là thành viên đang hoạt động của lớp, và lớp có bật
    Trợ giảng ảo. Dịch vụ này KHÔNG kiểm lại hai điều đó (nó không có bảng
    thành viên lớp), nhưng nó sở hữu hạn mức nên tự tạm giữ và hoàn trả lượt.

    `session_id` để trống nghĩa là mở phiên mới — `BR-05` cô lập ngữ cảnh theo
    phiên, nên phiên nào thì chỉ ghép lịch sử của phiên đó.
    """

    class_id: str = Field(alias="classId")
    student_id: str = Field(alias="studentId")
    question: str = Field(min_length=5, max_length=1000)
    session_id: str | None = Field(default=None, alias="sessionId")

    model_config = {"populate_by_name": True}


def _sse(event: str, data: object) -> str:
    return f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"


@app.get("/qa/quota")
async def qa_quota(request: Request, classId: str, studentId: str) -> dict[str, int]:
    """Số lượt còn lại hôm nay, cho nhãn `Còn X/50 lượt` của `SCR-TR-01`."""
    remaining = await store.remaining_quota(
        request.app.state.db, student_id=studentId, class_id=classId
    )
    return {"remaining": remaining, "limit": store.DAILY_LIMIT}


@app.get("/qa/sessions/{session_id}/messages")
async def qa_session_messages(
    request: Request, session_id: str, studentId: str
) -> dict[str, Any]:
    """
    Khôi phục hội thoại của một phiên sau khi sinh viên tải lại trang (`F5`).

    KHÔNG phải `FC.TGAR.QLP` — chỉ khôi phục đúng 1 phiên, không liệt danh
    sách nhiều phiên. `studentId` là tham số bắt buộc để kiểm sở hữu; Core đã
    xác thực người gọi ở tầng của nó, dịch vụ này tự kiểm lại lần nữa vì đây là
    điểm cuối đọc dữ liệu riêng tư của một sinh viên.
    """
    messages = await store.session_messages(
        request.app.state.db, session_id=session_id, student_id=studentId
    )
    if messages is None:
        return {"messages": []}
    return {"messages": messages}


@app.post("/qa/stream")
async def qa_stream(request: Request, body: QuestionRequest = Body(...)) -> StreamingResponse:
    """
    `FC.TGAR.HDS` — trả lời theo luồng SSE.

    Dùng SSE chứ không phải một phản hồi JSON gom đủ: `BR-08` yêu cầu chữ đầu
    tiên hiển thị trong 2 giây, và `TD.03` yêu cầu ngắt được giữa chừng. Khi
    sinh viên đóng kết nối, FastAPI dừng bơm generator này, generator đóng
    `stream_answer`, và kết nối tới nhà cung cấp mô hình đóng theo — tiến trình
    sinh dừng thật, không chỉ dừng ở màn hình.

    `X-Accel-Buffering: no` để lớp proxy phía trước không gom luồng lại thành
    một khối — gom là mất hết ý nghĩa của mốc 2 giây.
    """
    pool = request.app.state.db

    # Tạm giữ lượt TRƯỚC khi mở luồng. Làm trong hàm tuyến (không trong hàm
    # generator) để `E-TR-02` trả về được dưới dạng một sự kiện ngay, chứ không
    # phải sau khi giao diện đã mở bong bóng "đang trả lời".
    try:
        reservation = await store.reserve(
            pool,
            student_id=body.student_id,
            class_id=body.class_id,
            question=body.question,
            session_id=body.session_id,
        )
    except store.QuotaExhausted:
        return StreamingResponse(
            iter([_sse("error", {"code": "E-TR-02", "message": QUOTA_MESSAGE, "remaining": 0})]),
            media_type="text/event-stream",
            headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
        )

    history = await store.recent_turns(
        pool, session_id=str(reservation.session_id), limit=qa.HISTORY_TURNS
    )

    async def events():
        started = time.monotonic()
        first_token_ms: int | None = None
        pieces: list[str] = []
        mode = qa.prompts.Mode.THEORY.value
        citations: list[dict] = []
        top_similarity: float | None = None
        outcome = "incomplete"

        yield _sse(
            "session",
            {
                "sessionId": str(reservation.session_id),
                "messageId": str(reservation.message_id),
                "remaining": reservation.remaining,
            },
        )

        try:
            async for kind, payload in qa.answer(
                class_id=body.class_id, question=body.question, history=history
            ):
                if kind == "mode":
                    mode = payload["mode"]
                    top_similarity = payload["topSimilarity"]
                elif kind == "delta":
                    if first_token_ms is None:
                        first_token_ms = int((time.monotonic() - started) * 1000)
                    pieces.append(payload)
                elif kind == "citations":
                    citations = payload
                    outcome = "completed"
                elif kind == "refusal":
                    outcome = "refused"
                elif kind == "error":
                    outcome = "error"
                yield _sse(kind, payload)

        except Exception as error:  # noqa: BLE001
            # Lỗi ngoài dự kiến vẫn phải ra một sự kiện có mã, nếu không giao
            # diện treo ở trạng thái "đang trả lời" vĩnh viễn và lượt hỏi bị
            # trừ oan vì không ai chạy nhánh hoàn trả.
            logger.exception("Luồng hỏi đáp lỗi: %s", error)
            outcome = "error"
            yield _sse("error", {"code": "E-TR-05", "message": qa.SERVICE_SLOW_MESSAGE})

        finally:
            # Chạy cả khi sinh viên đóng kết nối giữa chừng (`TD.03`): khối
            # `finally` của generator vẫn được thực thi lúc nó bị đóng, nên
            # không có lượt hỏi nào bị treo mãi ở trạng thái `streaming`.
            remaining = await _ket_so(
                pool,
                reservation=reservation,
                body=body,
                outcome=outcome,
                answer="".join(pieces),
                mode=mode,
                citations=citations,
                top_similarity=top_similarity,
                first_token_ms=first_token_ms,
            )
            if remaining is not None:
                yield _sse("quota", {"remaining": remaining, "refunded": True})

    return StreamingResponse(
        events(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


#: Câu của `E-TR-02`, nguyên văn theo `FC.TGAR.HDS.NL.02`.
QUOTA_MESSAGE = (
    "Bạn đã sử dụng hết 50 lượt hỏi trong ngày hôm nay. "
    "Hạn mức sẽ được làm mới vào lúc 00:00 ngày mai."
)


async def _ket_so(
    pool: Any,
    *,
    reservation: store.Reservation,
    body: QuestionRequest,
    outcome: str,
    answer: str,
    mode: str,
    citations: list[dict],
    top_similarity: float | None,
    first_token_ms: int | None,
) -> int | None:
    """
    Chốt một lượt hỏi: lưu kết quả, hoặc hoàn trả lượt.

    Trả về số lượt còn lại khi CÓ hoàn trả, `None` khi không — để tuyến chỉ gửi
    sự kiện `quota` lúc con số thật sự thay đổi.

    Bảng quyết định (`BR.HDS.02`, `BR-08`):

        refused    → hoàn lượt, ghi `out_of_scope`     (`E-TR-03`)
        error      → hoàn lượt, ghi `timeout`          (`E-TR-05`)
        completed  → giữ lượt, lưu câu trả lời + thẻ trích dẫn
        incomplete → giữ lượt NẾU đã có chữ (`TD.03`a), hoàn NẾU chưa (`TD.03`b)
    """
    try:
        if outcome == "refused":
            return await store.refund(
                pool,
                reservation=reservation,
                student_id=body.student_id,
                class_id=body.class_id,
                status="completed",
                mode="out_of_scope",
            )

        if outcome == "error":
            return await store.refund(
                pool,
                reservation=reservation,
                student_id=body.student_id,
                class_id=body.class_id,
                status="timeout",
                mode=None,
            )

        if outcome == "completed":
            await store.complete(
                pool,
                reservation=reservation,
                answer_text=answer,
                mode=mode,
                citations=citations,
                top_similarity=top_similarity,
                first_token_ms=first_token_ms,
                status="completed",
            )
            return None

        # `TD.03` — dừng giữa chừng. Đã có chữ thì lượt vẫn tính và phần đã
        # hiện được lưu lại; chưa có chữ nào thì hoàn lượt.
        if answer:
            await store.complete(
                pool,
                reservation=reservation,
                answer_text=answer,
                mode=mode,
                citations=citations,
                top_similarity=top_similarity,
                first_token_ms=first_token_ms,
                status="stopped",
            )
            return None

        return await store.refund(
            pool,
            reservation=reservation,
            student_id=body.student_id,
            class_id=body.class_id,
            status="stopped",
            mode=None,
        )

    except Exception:  # noqa: BLE001
        # Không để lỗi ghi nhận làm sập luồng đang trả lời cho sinh viên: chữ
        # đã hiện rồi, hủy ở đây cũng không lấy lại được. Ghi log để đối soát.
        logger.exception("Không chốt được lượt hỏi %s", reservation.message_id)
        return None
