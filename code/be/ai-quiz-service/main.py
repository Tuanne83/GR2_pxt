"""
ai-quiz-service — phân hệ QLTN (Sinh đề trắc nghiệm).

Cũng là nơi chạy phần bóc tách đề cương của `FC.LMSC.CDR`: chuẩn đầu ra sinh
ra để đối chiếu với đề thi, nên đặt chung dịch vụ với phần sinh đề.

Khung của Sprint 1 — phần ruột vào ở Sprint 5.
"""

import logging
from typing import Any

from ai_core import JobHandler, create_service

logger = logging.getLogger(__name__)

QUEUE_SINH_DE = "qltn.generate"
QUEUE_BOC_TACH_DE_CUONG = "lmsc.syllabus.extract"


async def sinh_bo_cau_hoi(payload: dict[str, Any], pool: Any) -> None:
    """FC.QLTN.TBG và TTD — sinh bộ câu hỏi theo ba mức Bloom từ bài giảng."""
    logger.info("Nhận việc sinh đề: %s", payload)


async def boc_tach_chuan_dau_ra(payload: dict[str, Any], pool: Any) -> None:
    """FC.LMSC.CDR — đọc đề cương PDF, đề xuất danh sách chuẩn đầu ra."""
    logger.info("Nhận việc bóc tách chuẩn đầu ra: %s", payload)


app = create_service(
    [
        JobHandler(queue=QUEUE_SINH_DE, handle=sinh_bo_cau_hoi),
        JobHandler(queue=QUEUE_BOC_TACH_DE_CUONG, handle=boc_tach_chuan_dau_ra),
    ]
)
