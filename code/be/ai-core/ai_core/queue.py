import asyncio
import json
import logging
from dataclasses import dataclass
from typing import Any, Awaitable, Callable

import aio_pika
from aio_pika.abc import AbstractIncomingMessage, AbstractRobustConnection

logger = logging.getLogger(__name__)

# Kiểu của hàm xử lý một việc: nhận nội dung việc đã giải mã và hồ kết nối CSDL
# của chính dịch vụ đó, làm xong thì trả về.
#
# Hồ kết nối được truyền vào thay vì để hàm tự mở: nó do khung tạo lúc khởi động
# (xem `service.py`), còn hàm xử lý thì khai ở `main.py` lúc nạp mô-đun — sớm hơn.
# Truyền tường minh như vậy tránh phải dùng một biến toàn cục ẩn.
JobFn = Callable[[dict[str, Any], Any], Awaitable[None]]


@dataclass(frozen=True)
class JobHandler:
    """Gắn một hàng đợi với hàm xử lý việc lấy từ hàng đợi đó."""

    queue: str
    handle: JobFn


async def connect(url: str) -> AbstractRobustConnection:
    """
    Nối tới RabbitMQ ở chế độ tự nối lại.

    Dùng `connect_robust` vì thứ tự khởi động của các container không bảo đảm:
    dịch vụ AI có thể lên trước RabbitMQ. Tự nối lại giúp không phải sắp xếp
    thứ tự khởi động thủ công, cũng không chết khi RabbitMQ khởi động lại.
    """
    return await aio_pika.connect_robust(url)


async def start_consumer(
    connection: AbstractRobustConnection,
    handler: JobHandler,
    pool: Any = None,
) -> None:
    channel = await connection.channel()

    # Mỗi lần chỉ nhận một việc. Việc của các phân hệ AI là việc nặng và dài
    # (đọc PDF, gọi mô hình ngôn ngữ) — ôm nhiều việc cùng lúc chỉ làm tất cả
    # cùng chậm, trong khi hàng đợi vốn đã giữ hộ phần chưa xử lý.
    await channel.set_qos(prefetch_count=1)

    # `durable` để việc không bốc hơi khi RabbitMQ khởi động lại.
    queue = await channel.declare_queue(handler.queue, durable=True)

    async def on_message(message: AbstractIncomingMessage) -> None:
        try:
            payload = json.loads(message.body)
        except json.JSONDecodeError:
            # Nội dung hỏng thì thử lại bao nhiêu lần cũng hỏng — bỏ luôn,
            # nhưng ghi lại nguyên văn để còn truy được ai đã gửi.
            logger.error(
                "Bỏ qua việc có nội dung không phải JSON trên hàng đợi %s: %r",
                handler.queue,
                message.body[:500],
            )
            await message.reject(requeue=False)
            return

        try:
            await handler.handle(payload, pool)
        except Exception:
            # KHÔNG đưa việc lại hàng đợi: lỗi do mã hoặc do dữ liệu thì lần
            # sau vẫn lỗi, đưa lại chỉ tạo vòng lặp vô tận làm ngập log. Cơ chế
            # thử lại có kiểm soát sẽ thêm ở Sprint 4 cùng hàng đợi lỗi.
            logger.exception("Xử lý việc trên hàng đợi %s thất bại", handler.queue)
            await message.reject(requeue=False)
            return

        await message.ack()

    await queue.consume(on_message)
    logger.info("Đang lắng nghe hàng đợi %s", handler.queue)


async def publish(connection: AbstractRobustConnection, queue: str, payload: dict[str, Any]) -> None:
    """Đẩy một việc vào hàng đợi. Dùng khi một dịch vụ AI gọi việc của dịch vụ khác."""
    channel = await connection.channel()
    await channel.declare_queue(queue, durable=True)
    await channel.default_exchange.publish(
        aio_pika.Message(
            body=json.dumps(payload).encode(),
            delivery_mode=aio_pika.DeliveryMode.PERSISTENT,
        ),
        routing_key=queue,
    )


async def wait_until_ready(url: str, timeout_seconds: float = 60.0) -> None:
    """
    Chờ RabbitMQ sẵn sàng, dùng cho kịch bản kiểm thử khởi động.

    `connect_robust` tự chờ trong lúc chạy, nhưng khi muốn khẳng định "hệ đã
    lên" thì cần một chỗ chờ tường minh có hạn.
    """
    deadline = asyncio.get_event_loop().time() + timeout_seconds
    while True:
        try:
            connection = await aio_pika.connect(url)
            await connection.close()
            return
        except Exception:
            if asyncio.get_event_loop().time() >= deadline:
                raise
            await asyncio.sleep(1)
