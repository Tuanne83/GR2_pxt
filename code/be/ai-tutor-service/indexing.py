"""
FC.TGAR.KTT — lập chỉ mục kho tri thức lớp học.

Dịch vụ này là bên DUY NHẤT ghi vào `knowledge_docs` và `doc_chunks`: hai bảng
đó nằm trong CSDL `gr2_tgar` của riêng nó. Core LMS chỉ đẩy việc vào hàng đợi
rồi thôi — nó không biết, và không được biết, cấu trúc hai bảng này.

Máy trạng thái (`tr_index_status`):

    queued → processing → ready
                       ↘ failed      (NL.02 bản quét, NL.03 dịch vụ lỗi)
    ready  → revoked                 (TD.01 gỡ tài liệu, TD.02 bị bản mới thay)

Hai điều quan trọng về tính đúng:

1. **Hoán đổi phiên bản là nguyên tử về mặt người dùng** (`TD.02`). Bản mới lập
   chỉ mục XONG rồi mới thu hồi bản cũ. Làm ngược lại thì có khoảng thời gian
   lớp không có tài liệu nào sẵn sàng, và `BR-01` sẽ khóa ô hỏi của sinh viên
   giữa lúc giảng viên chỉ đang thay tệp.

2. **Lỗi giữa chừng phải dọn sạch phần đã ghi** (`NL.03`). Lập chỉ mục một nửa
   còn tệ hơn không lập: sinh viên nhận được trích dẫn từ nửa tài liệu mà không
   ai biết là thiếu.
"""

from __future__ import annotations

import logging
from typing import Any
from uuid import uuid4

from ai_core import (
    PointInput,
    chunk_pages,
    delete_material,
    embed_passages,
    ensure_collection,
    get_object,
    read_pdf,
    upsert_points,
)

logger = logging.getLogger(__name__)

#: Câu thông báo của `E-TR-04`, lấy nguyên văn từ `FC.TGAR.KTT.NL.02`.
ERR_NO_TEXT_LAYER = (
    "File tài liệu không hợp lệ. Vui lòng tải lên file PDF có chứa văn bản "
    "(dung lượng dưới 50MB)."
)

#: Câu thông báo của `NL.03`, kèm nút Thử lại ở giao diện.
ERR_SERVICE_BUSY = (
    "Không thể lập chỉ mục tài liệu do dịch vụ xử lý đang bận. Vui lòng nhấn 'Thử lại'."
)


async def handle_index_job(payload: dict[str, Any], pool: Any) -> None:
    """
    Lập chỉ mục một tài liệu — `CB.04` đến `CB.07`.

    `pool` là `asyncpg.Pool` do khung `ai_core` mở sẵn.
    """
    material_id = payload["materialId"]
    class_id = payload["classId"]
    storage_key = payload["storageKey"]
    file_name = payload.get("fileName", "")
    job_id = payload.get("jobId")
    replaces = payload.get("replacesMaterialId")

    doc_id = await _begin(pool, material_id=material_id, class_id=class_id, job_id=job_id)

    try:
        await ensure_collection()
        data = await get_object(storage_key)
        document = read_pdf(data)

        # NL.02: bản quét thuần ảnh vẫn giữ tệp cho sinh viên đọc, nhưng KHÔNG
        # lập chỉ mục và KHÔNG hiện nút Thử lại — thử lại cũng không đổi được gì.
        if not document.has_text_layer:
            await _fail(pool, doc_id, ERR_NO_TEXT_LAYER, retryable=False)
            logger.warning(
                "Tài liệu %s không có lớp văn bản số (%d trang, %d ký tự)",
                material_id,
                document.page_count,
                document.total_chars,
            )
            return

        chunks = chunk_pages(document.pages)
        if not chunks:
            await _fail(pool, doc_id, ERR_NO_TEXT_LAYER, retryable=False)
            return

        vectors = embed_passages([c.content for c in chunks])

        points: list[PointInput] = []
        rows: list[tuple[Any, ...]] = []
        for chunk, vector in zip(chunks, vectors, strict=True):
            point_id = str(uuid4())
            points.append(
                PointInput(
                    point_id=point_id,
                    vector=vector,
                    material_id=material_id,
                    class_id=class_id,
                    page_number=chunk.page_number,
                    content=chunk.content,
                    file_name=file_name,
                )
            )
            rows.append(
                (uuid4(), doc_id, point_id, chunk.page_number, chunk.order, chunk.content, chunk.word_count)
            )

        await upsert_points(points)
        await _finish(pool, doc_id, rows)

        # TD.02: chỉ tới đây — khi bản mới đã sẵn sàng — mới thu hồi bản cũ.
        if replaces:
            await _revoke(pool, replaces, reason="replaced")
            logger.info("Đã hoán đổi chỉ mục: %s thay cho %s", material_id, replaces)

        logger.info(
            "Đã lập chỉ mục tài liệu %s: %d trang, %d đoạn", material_id, document.page_count, len(chunks)
        )

    except Exception as error:
        # NL.03: dọn sạch phần đã ghi rồi mới chuyển sang Lỗi xử lý. Giữ nguyên
        # chỉ mục bản CŨ nếu đây là bản thay thế — bản cũ vẫn đang phục vụ.
        logger.exception("Lập chỉ mục tài liệu %s thất bại: %s", material_id, error)
        await delete_material(material_id)
        await _clear_chunks(pool, doc_id)
        await _fail(pool, doc_id, ERR_SERVICE_BUSY, retryable=True)


async def handle_revoke_job(payload: dict[str, Any], pool: Any) -> None:
    """Thu hồi chỉ mục khi giảng viên gỡ tài liệu — `TD.01`."""
    material_id = payload["materialId"]
    reason = payload.get("reason", "removed")
    await _revoke(pool, material_id, reason=reason)
    logger.info("Đã thu hồi chỉ mục tài liệu %s (%s)", material_id, reason)


# ──────────────── Phần ghi CSDL ────────────────


async def _begin(pool: Any, *, material_id: str, class_id: str, job_id: str | None) -> Any:
    """
    Tạo hoặc đặt lại bản ghi tài liệu về trạng thái *Đang xử lý*.

    Dùng `ON CONFLICT` trên `material_id` (cột duy nhất) để chạy lại một việc —
    nút *Thử lại* của `TD.04` hoặc thông điệp bị RabbitMQ gửi lại — không tạo
    bản ghi thứ hai cho cùng một tài liệu.
    """
    async with pool.acquire() as conn:
        return await conn.fetchval(
            """
            INSERT INTO knowledge_docs
                (id, material_id, class_id, index_status, chunk_count, progress_percent, correlation_id)
            VALUES ($1, $2, $3, 'processing', 0, 0, $4)
            ON CONFLICT (material_id) DO UPDATE
                SET index_status = 'processing',
                    chunk_count = 0,
                    progress_percent = 0,
                    error_message = NULL,
                    correlation_id = EXCLUDED.correlation_id,
                    indexed_at = NULL,
                    revoked_at = NULL
            RETURNING id
            """,
            uuid4(),
            material_id,
            class_id,
            job_id,
        )


async def _finish(pool: Any, doc_id: Any, rows: list[tuple[Any, ...]]) -> None:
    """Ghi các đoạn và chuyển sang *Đã sẵn sàng* trong MỘT giao dịch."""
    async with pool.acquire() as conn:
        async with conn.transaction():
            await conn.execute("DELETE FROM doc_chunks WHERE knowledge_doc_id = $1", doc_id)
            await conn.copy_records_to_table(
                "doc_chunks",
                records=rows,
                columns=[
                    "id",
                    "knowledge_doc_id",
                    "qdrant_point_id",
                    "page_no",
                    "chunk_order",
                    "content",
                    "word_count",
                ],
            )
            await conn.execute(
                """
                UPDATE knowledge_docs
                   SET index_status = 'ready',
                       chunk_count = $2,
                       progress_percent = 100,
                       error_message = NULL,
                       indexed_at = now()
                 WHERE id = $1
                """,
                doc_id,
                len(rows),
            )


async def _fail(pool: Any, doc_id: Any, message: str, *, retryable: bool) -> None:
    """
    Chuyển sang *Lỗi xử lý* kèm lý do.

    `retryable` quyết định giao diện có hiện nút *Thử lại* hay không: bản quét
    thuần ảnh (`NL.02`) thì thử lại bao nhiêu lần cũng vậy, còn dịch vụ bận
    (`NL.03`) thì nên thử lại. Lưu vào `error_message` dưới dạng câu nguyên văn
    để giao diện hiện thẳng, kèm tiền tố đánh dấu khi không nên thử lại.
    """
    async with pool.acquire() as conn:
        await conn.execute(
            """
            UPDATE knowledge_docs
               SET index_status = 'failed',
                   error_message = $2,
                   progress_percent = 0
             WHERE id = $1
            """,
            doc_id,
            message if retryable else f"[khong-thu-lai] {message}",
        )


async def _clear_chunks(pool: Any, doc_id: Any) -> None:
    async with pool.acquire() as conn:
        await conn.execute("DELETE FROM doc_chunks WHERE knowledge_doc_id = $1", doc_id)


async def _revoke(pool: Any, material_id: str, *, reason: str) -> None:
    """
    Thu hồi chỉ mục của một tài liệu.

    Xóa vector khỏi Qdrant nhưng GIỮ `doc_chunks` trong PostgreSQL: `BR-06` yêu
    cầu thẻ trích dẫn cũ trong lịch sử hội thoại vẫn hiển thị được nội dung đoạn
    đã lưu tại thời điểm trả lời, kèm nhãn *Tài liệu gốc đã thay đổi*.
    """
    await delete_material(material_id)
    async with pool.acquire() as conn:
        await conn.execute(
            """
            UPDATE knowledge_docs
               SET index_status = 'revoked',
                   revoked_at = now(),
                   error_message = $2
             WHERE material_id = $1
            """,
            material_id,
            f"Đã thu hồi chỉ mục ({reason})",
        )
