"""ai-path-service — tạo lộ trình theo tuần từ chẩn đoán và học liệu của Core."""

import asyncio
import logging
from typing import Any
from uuid import uuid4

from ai_core import JobHandler, LlmRateLimited, LlmUnavailable, create_service
from generation import generate_path
from store import begin, fail, finish, retry

logger = logging.getLogger(__name__)

QUEUE_SINH_LO_TRINH = "ltht.plan"


async def sinh_lo_trinh(payload: dict[str, Any], pool: Any) -> None:
    """FC.LTHT.TMT — sinh lộ trình các chặng tuần từ mục tiêu và quỹ giờ."""
    job_id = payload["jobId"]
    claim = str(uuid4())
    job = await begin(pool, job_id, claim)
    if not job:
        return
    for attempt in range(job["retry_count"], 3):
        try:
            plan = await generate_path(payload)
            await finish(pool, job_id, claim, plan, payload["semesterId"])
            return
        except LlmRateLimited as error:
            count = await retry(pool, job_id, claim)
            if not count or count >= 3:
                break
            await asyncio.sleep(error.retry_after or 2 ** attempt)
        except (LlmUnavailable, ValueError) as error:
            logger.warning("Lộ trình %s chưa sinh được (lượt %s): %s", job_id, attempt + 1, error)
            count = await retry(pool, job_id, claim)
            if not count or count >= 3:
                break
            await asyncio.sleep(2 ** attempt)
        except Exception:
            logger.exception("Lộ trình %s lỗi không thể thử lại", job_id)
            break
    await fail(pool, job_id, claim)


app = create_service([JobHandler(queue=QUEUE_SINH_LO_TRINH, handle=sinh_lo_trinh)])

from path_api import install
install(app)
