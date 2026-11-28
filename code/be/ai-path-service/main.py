"""
ai-path-service — phân hệ LTHT (Lộ trình học tập cá nhân hóa).

Khung của Sprint 1 — phần ruột vào ở Sprint 7.
"""

import logging
from typing import Any

from ai_core import JobHandler, create_service

logger = logging.getLogger(__name__)

QUEUE_SINH_LO_TRINH = "ltht.plan"


async def sinh_lo_trinh(payload: dict[str, Any], pool: Any) -> None:
    """FC.LTHT.TMT — sinh lộ trình các chặng tuần từ mục tiêu và quỹ giờ."""
    logger.info("Nhận việc sinh lộ trình: %s", payload)


app = create_service([JobHandler(queue=QUEUE_SINH_LO_TRINH, handle=sinh_lo_trinh)])
