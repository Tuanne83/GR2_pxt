"""ai-grading-service — phân hệ CBTL (Chấm tự luận theo barem)."""

import logging
import asyncio
from typing import Any

from ai_core import JobHandler, LlmRateLimited, LlmUnavailable, create_service
from grading import grade_submission
from store import begin, fail, finish, record_retry

logger = logging.getLogger(__name__)

QUEUE_CHAM_BAI = "cbtl.grade"


async def cham_bai_tu_luan(payload: dict[str, Any], pool: Any) -> None:
    """FC.CBTL.CTD — chấm theo từng tiêu chí barem, kèm trích câu văn bằng chứng."""
    submission_id = payload["submissionId"]
    config = await begin(pool, submission_id, payload["idempotencyKey"])
    if config is None:
        return
    for attempt in range(3):
        try:
            _content, results, total = await grade_submission(config)
            await finish(pool, submission_id, payload["idempotencyKey"], results, total)
            return
        except LlmRateLimited as error:
            count = await record_retry(pool, submission_id, payload["idempotencyKey"])
            if not count or count >= 3:
                break
            await asyncio.sleep(error.retry_after or 30)
        except LlmUnavailable:
            count = await record_retry(pool, submission_id, payload["idempotencyKey"])
            if not count or count >= 3:
                break
            await asyncio.sleep(2 ** attempt)
        except Exception:
            logger.exception("Chấm bài %s thất bại", submission_id)
            break
    await fail(pool, submission_id, payload["idempotencyKey"], "E-EG-06")


def start_maintenance():
    from grading_api import maintenance
    app.state.maintenance_task = asyncio.create_task(maintenance(app))


app = create_service([JobHandler(queue=QUEUE_CHAM_BAI, handle=cham_bai_tu_luan)],
                     on_startup=start_maintenance)

from grading_api import install
install(app)
