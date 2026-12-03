"""
Khung dùng chung cho bốn dịch vụ AI của GR2.

Thầy hướng dẫn yêu cầu sáu dịch vụ triển khai riêng, nghĩa là bốn dịch vụ
Python tách rời. Gói này giữ cho việc tách đó không kéo theo bốn bản sao của
cùng một phần khung: cấu hình, log, nối CSDL, nối hàng đợi và điểm cuối
`/health` viết MỘT lần ở đây, mỗi dịch vụ chỉ khai mình xử lý việc gì.

Dùng:

    from ai_core import JobHandler, create_service

    async def xu_ly(payload: dict) -> None:
        ...

    app = create_service([JobHandler(queue="tgar.index", handle=xu_ly)])
"""

from .chunk import Chunk, chunk_pages
from .config import Settings, load_settings
from .embed import embed_passages, embed_query, warm_up
from .llm import (
    LlmRateLimited,
    LlmStructuredOutputError,
    LlmTimeout,
    LlmUnavailable,
    OutOfScope,
    generate_structured,
    stream_answer,
)
from .pdf import PdfDocument, PdfPage, read_pdf
from .queue import JobHandler, connect, publish
from .service import create_service
from .storage import get_object
from .vector import Hit, PointInput, delete_material, ensure_collection, search, upsert_points

__all__ = [
    "Chunk",
    "Hit",
    "JobHandler",
    "LlmRateLimited",
    "LlmStructuredOutputError",
    "LlmTimeout",
    "LlmUnavailable",
    "OutOfScope",
    "PdfDocument",
    "PdfPage",
    "PointInput",
    "Settings",
    "chunk_pages",
    "connect",
    "create_service",
    "delete_material",
    "embed_passages",
    "embed_query",
    "ensure_collection",
    "generate_structured",
    "get_object",
    "load_settings",
    "publish",
    "read_pdf",
    "search",
    "stream_answer",
    "upsert_points",
    "warm_up",
]
