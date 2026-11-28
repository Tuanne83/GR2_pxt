import asyncio
import inspect
import logging
from contextlib import asynccontextmanager
from typing import AsyncIterator, Awaitable, Callable, Sequence

import asyncpg
from fastapi import FastAPI
from fastapi.responses import JSONResponse

from .config import Settings, load_settings
from .queue import JobHandler, connect, start_consumer

logger = logging.getLogger(__name__)


def create_service(
    handlers: Sequence[JobHandler] = (),
    on_startup: Callable[[], None] | Callable[[], Awaitable[None]] | None = None,
) -> FastAPI:
    """
    Dựng một dịch vụ AI hoàn chỉnh từ danh sách việc nó biết làm.

    Đây là khuôn chung của cả bốn dịch vụ: nạp cấu hình, bật log, nối CSDL,
    nối hàng đợi, mở điểm cuối `/health`. Nhờ vậy `main.py` của mỗi dịch vụ
    chỉ còn khoảng mười dòng, và sửa khuôn một lần thì cả bốn đều được sửa.

    Mỗi dịch vụ chạy CẢ phần đáp ứng đồng bộ (HTTP) LẪN phần tiêu thụ hàng đợi
    trong MỘT tiến trình — tách thành hai tiến trình nữa thì thành tám dịch vụ,
    trong khi phạm vi chỉ cần sáu.

    `on_startup` là việc cần làm một lần lúc khởi động (ví dụ nạp sẵn mô hình
    nhúng). Phải nhận qua tham số ở đây chứ KHÔNG dùng `@app.on_event("startup")`
    ở `main.py`: khung này đã truyền `lifespan` cho FastAPI, và Starlette coi hai
    cơ chế đó là loại trừ nhau — các hàm gắn bằng `on_event` sẽ bị bỏ IM LẶNG,
    không báo lỗi gì. Việc nạp mô hình mà không chạy thì chỉ lộ ra khi câu hỏi
    đầu tiên của sinh viên vượt mốc 2 giây của `BR-08`.
    """
    settings = load_settings()
    _setup_logging(settings)

    app = FastAPI(
        title=settings.service_name,
        lifespan=_lifespan(settings, handlers, on_startup),
    )

    @app.get("/health")
    async def health() -> JSONResponse:
        """
        Báo dịch vụ có dùng được không, kèm trạng thái từng phụ thuộc.

        Docker Compose dựa vào điểm cuối này để biết dịch vụ đã sẵn sàng. Trả
        chi tiết từng phần thay vì một chữ "ok" vì lúc hỏng, thứ cần biết ngay
        là hỏng ở CSDL hay ở hàng đợi.
        """
        checks = {
            "database": await _check_database(app),
            "queue": _check_queue(app),
        }
        healthy = all(checks.values())
        return JSONResponse(
            status_code=200 if healthy else 503,
            content={
                "service": settings.service_name,
                "status": "ok" if healthy else "degraded",
                "checks": checks,
                "queues": [h.queue for h in handlers],
            },
        )

    return app


def _lifespan(
    settings: Settings,
    handlers: Sequence[JobHandler],
    on_startup: Callable[[], None] | Callable[[], Awaitable[None]] | None = None,
):
    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        app.state.settings = settings

        # Hồ kết nối CSDL nhỏ: dịch vụ AI phần lớn thời gian chờ mô hình trả
        # lời, không chờ CSDL, nên mở nhiều kết nối chỉ chiếm chỗ vô ích.
        app.state.db = await asyncpg.create_pool(settings.asyncpg_dsn, min_size=1, max_size=5)

        app.state.queue_connection = await connect(settings.rabbitmq_url)
        for handler in handlers:
            await start_consumer(app.state.queue_connection, handler, app.state.db)

        if on_startup is not None:
            try:
                result = on_startup()
                # Nhận cả hàm thường lẫn hàm bất đồng bộ: nạp mô hình là việc
                # nặng CPU và đồng bộ, còn việc dựng bộ sưu tập vector thì bất
                # đồng bộ — cả hai đều nên gắn được vào đây.
                if inspect.isawaitable(result):
                    await result
            except Exception:
                # Không chặn dịch vụ khởi động: `/health` vẫn phải trả lời để
                # Compose biết container sống, và việc thật sẽ báo lỗi tại chỗ.
                logger.exception("Việc khởi động của %s thất bại", settings.service_name)

        logger.info("Dịch vụ %s đã sẵn sàng", settings.service_name)
        try:
            yield
        finally:
            await app.state.queue_connection.close()
            await app.state.db.close()

    return lifespan


async def _check_database(app: FastAPI) -> bool:
    pool = getattr(app.state, "db", None)
    if pool is None:
        return False
    try:
        async with pool.acquire() as conn:
            await conn.fetchval("SELECT 1")
        return True
    except Exception:
        logger.warning("Kiểm tra CSDL thất bại", exc_info=True)
        return False


def _check_queue(app: FastAPI) -> bool:
    connection = getattr(app.state, "queue_connection", None)
    return connection is not None and not connection.is_closed


def _setup_logging(settings: Settings) -> None:
    # Gắn tên dịch vụ vào mỗi dòng log: bốn dịch vụ AI đổ log vào cùng một
    # cửa sổ `docker compose logs`, không có tên thì không biết dòng nào của ai.
    logging.basicConfig(
        level=settings.log_level.upper(),
        format=f"%(asctime)s [{settings.service_name}] %(levelname)s %(name)s: %(message)s",
    )
