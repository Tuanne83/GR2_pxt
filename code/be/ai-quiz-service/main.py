"""
ai-quiz-service — phân hệ QLTN (Sinh đề trắc nghiệm).

Cũng là nơi chạy phần bóc tách đề cương của `FC.LMSC.CDR`: chuẩn đầu ra sinh
ra để đối chiếu với đề thi, nên đặt chung dịch vụ với phần sinh đề.

Khung của Sprint 1 — phần ruột vào ở Sprint 5.
"""

import logging
from typing import Any

from ai_core import JobHandler, create_service
from generation import fetch_course_outcomes, generate
from store import begin, fail, finish, report_progress
from syllabus import extract_syllabus

logger = logging.getLogger(__name__)

QUEUE_SINH_DE = "qltn.generate"
QUEUE_BOC_TACH_DE_CUONG = "lmsc.syllabus.extract"


async def sinh_bo_cau_hoi(payload: dict[str, Any], pool: Any) -> None:
    """FC.QLTN.TBG và TTD — sinh bộ câu hỏi theo ba mức Bloom từ bài giảng."""
    set_id = payload["questionSetId"]
    config = await begin(pool, set_id)
    if config is None:
        logger.info("Bỏ qua tác vụ không ở trạng thái chờ: %s", set_id)
        return
    try:
        config["course_outcomes"] = await fetch_course_outcomes(payload["courseId"])
        async def on_progress(count: int) -> None:
            await report_progress(pool, set_id, count)

        questions = await generate(payload, config, on_progress=on_progress)
        await finish(pool, set_id, str(config["material_id"]), questions)
    except Exception as error:
        logger.exception("Sinh bộ câu hỏi %s thất bại", set_id)
        await fail(pool, set_id, str(error))


async def boc_tach_chuan_dau_ra(payload: dict[str, Any], pool: Any) -> None:
    """FC.LMSC.CDR — đọc đề cương PDF, đề xuất danh sách chuẩn đầu ra."""
    await extract_syllabus(payload)


app = create_service(
    [
        JobHandler(queue=QUEUE_SINH_DE, handle=sinh_bo_cau_hoi),
        JobHandler(queue=QUEUE_BOC_TACH_DE_CUONG, handle=boc_tach_chuan_dau_ra),
    ]
)

from quiz_api import install
install(app)
