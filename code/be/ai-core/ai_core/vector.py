"""
Kho vector Qdrant — lưu và truy xuất đoạn tài liệu theo từng lớp học phần.

Thiết kế theo đúng quyết định đã ghi trong `ai-tutor-rag-erd.md`: MỘT bộ sưu tập
dùng chung, phân lập lớp bằng **bộ lọc payload** `class_id`, chứ không phải một
bộ sưu tập cho mỗi lớp. Lý do: mỗi học kỳ có hàng trăm lớp, tạo hàng trăm bộ sưu
tập làm Qdrant nặng về vận hành mà không thêm gì về nghiệp vụ.

Nhưng `BR-01` của `MD.TGAR` là ràng buộc TUYỆT ĐỐI (Trợ giảng lớp nào chỉ được
đọc tài liệu lớp đó), nên bộ lọc `class_id` KHÔNG được là tùy chọn: hàm tìm kiếm
ở đây bắt buộc nhận `class_id`, không có đường gọi nào bỏ qua nó được.

Qdrant là chỉ mục PHÁI SINH — dựng lại được từ PDF gốc. Nguồn sự thật về đoạn
văn bản là PostgreSQL (`doc_chunks`).
"""

from __future__ import annotations

import logging
import os
from dataclasses import dataclass
from typing import TYPE_CHECKING

from .embed import VECTOR_SIZE

if TYPE_CHECKING:  # pragma: no cover
    from qdrant_client import AsyncQdrantClient

logger = logging.getLogger(__name__)

COLLECTION = os.getenv("QDRANT_COLLECTION", "tgar_chunks")


@dataclass(frozen=True)
class Hit:
    """Một đoạn tìm được, đủ thông tin để dựng thẻ trích dẫn."""

    point_id: str
    score: float
    material_id: str
    page_number: int
    content: str
    file_name: str


def _client() -> "AsyncQdrantClient":
    from qdrant_client import AsyncQdrantClient

    return AsyncQdrantClient(url=os.getenv("QDRANT_URL", "http://localhost:6333"))


async def ensure_collection() -> None:
    """
    Tạo bộ sưu tập nếu chưa có, kèm chỉ mục cho trường lọc.

    Chỉ mục trên `class_id` và `material_id` là bắt buộc chứ không phải tối ưu:
    Qdrant lọc payload không có chỉ mục bằng cách quét tuần tự, nên khi kho lớn
    thì mốc 2 giây của `BR-08` không giữ được.
    """
    from qdrant_client import models

    client = _client()
    try:
        if not await client.collection_exists(COLLECTION):
            await client.create_collection(
                collection_name=COLLECTION,
                vectors_config=models.VectorParams(
                    size=VECTOR_SIZE,
                    # Cosine: cùng thang với phép đo đã hiệu chỉnh ngưỡng ở
                    # `BR-04`. Đổi sang khoảng cách khác là ngưỡng đó vô nghĩa.
                    distance=models.Distance.COSINE,
                ),
            )
            logger.info("Đã tạo bộ sưu tập Qdrant %s (%d chiều)", COLLECTION, VECTOR_SIZE)

        for field in ("class_id", "material_id"):
            await client.create_payload_index(
                collection_name=COLLECTION,
                field_name=field,
                field_schema=models.PayloadSchemaType.KEYWORD,
            )
    except Exception as error:  # noqa: BLE001
        # Chỉ mục đã tồn tại cũng rơi vào đây; không phải lỗi.
        logger.debug("ensure_collection: %s", error)
    finally:
        await client.close()


@dataclass(frozen=True)
class PointInput:
    point_id: str
    vector: list[float]
    material_id: str
    class_id: str
    page_number: int
    content: str
    file_name: str


async def upsert_points(points: list[PointInput]) -> None:
    """Ghi các đoạn của một tài liệu vào kho vector."""
    from qdrant_client import models

    if not points:
        return

    client = _client()
    try:
        await client.upsert(
            collection_name=COLLECTION,
            points=[
                models.PointStruct(
                    id=p.point_id,
                    vector=p.vector,
                    payload={
                        "material_id": p.material_id,
                        "class_id": p.class_id,
                        "page_number": p.page_number,
                        "content": p.content,
                        "file_name": p.file_name,
                    },
                )
                for p in points
            ],
            wait=True,
        )
    finally:
        await client.close()


async def search(
    *,
    class_id: str,
    query_vector: list[float],
    limit: int = 5,
    score_threshold: float | None = None,
) -> list[Hit]:
    """
    Tìm các đoạn tương đồng nhất TRONG đúng một lớp học phần.

    `class_id` là tham số bắt buộc và luôn thành bộ lọc — đây là chỗ thực thi
    `BR-01`. Không có biến thể nào của hàm này cho phép tìm xuyên lớp.

    `score_threshold` là ngưỡng lọc thô của tầng 1 trong `BR-04`; để trống thì
    trả về mọi kết quả kèm điểm, và bên gọi tự quyết định. Ngưỡng này KHÔNG phải
    cổng chặn duy nhất — tầng 2 (mô hình sinh tự xác nhận căn cứ) mới là chốt
    chặn chính.
    """
    from qdrant_client import models

    client = _client()
    try:
        result = await client.query_points(
            collection_name=COLLECTION,
            query=query_vector,
            query_filter=models.Filter(
                must=[models.FieldCondition(key="class_id", match=models.MatchValue(value=class_id))]
            ),
            limit=limit,
            score_threshold=score_threshold,
            with_payload=True,
        )
    finally:
        await client.close()

    hits: list[Hit] = []
    for point in result.points:
        payload = point.payload or {}
        hits.append(
            Hit(
                point_id=str(point.id),
                score=point.score,
                material_id=str(payload.get("material_id", "")),
                page_number=int(payload.get("page_number", 0)),
                content=str(payload.get("content", "")),
                file_name=str(payload.get("file_name", "")),
            )
        )
    return hits


async def delete_material(material_id: str) -> None:
    """
    Thu hồi toàn bộ đoạn chỉ mục của một tài liệu.

    Dùng cho `TD.01` (giảng viên gỡ tài liệu) và `TD.02` (hoán đổi sang phiên
    bản mới). Xóa khỏi Qdrant KHÔNG xóa đoạn trong PostgreSQL: `BR-06` yêu cầu
    trích dẫn cũ trong lịch sử hội thoại vẫn hiển thị được nội dung đã lưu.
    """
    from qdrant_client import models

    client = _client()
    try:
        await client.delete(
            collection_name=COLLECTION,
            points_selector=models.FilterSelector(
                filter=models.Filter(
                    must=[
                        models.FieldCondition(
                            key="material_id", match=models.MatchValue(value=material_id)
                        )
                    ]
                )
            ),
            wait=True,
        )
    finally:
        await client.close()
