"""
ai-grading-service — phân hệ CBTL (Chấm tự luận theo barem).

Khung của Sprint 1 — phần ruột vào ở Sprint 6.
"""

import logging
from typing import Any

from ai_core import JobHandler, create_service

logger = logging.getLogger(__name__)

QUEUE_CHAM_BAI = "cbtl.grade"


async def cham_bai_tu_luan(payload: dict[str, Any], pool: Any) -> None:
    """FC.CBTL.CTD — chấm theo từng tiêu chí barem, kèm trích câu văn bằng chứng."""
    logger.info("Nhận việc chấm bài tự luận: %s", payload)


app = create_service([JobHandler(queue=QUEUE_CHAM_BAI, handle=cham_bai_tu_luan)])
