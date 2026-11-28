"""
Đọc tệp từ kho tương thích S3 (SeaweedFS).

Vì sao dịch vụ AI tự tải tệp thay vì nhờ Core gửi kèm: thông điệp hàng đợi chỉ
mang `storage_key`, không mang nội dung tệp. Nhồi 50 MB vào một thông điệp
RabbitMQ là dùng hàng đợi sai mục đích — hàng đợi để điều phối việc, không phải
để chuyển tệp. Kho tệp là hạ tầng dùng chung (như CSDL), nên dịch vụ đọc trực
tiếp không vi phạm nguyên tắc mỗi dịch vụ một CSDL.

`boto3` là thư viện đồng bộ nên mọi lời gọi chạy trong luồng riêng, không chặn
vòng lặp sự kiện của FastAPI.
"""

from __future__ import annotations

import asyncio
import logging
import os
from functools import lru_cache
from typing import TYPE_CHECKING

if TYPE_CHECKING:  # pragma: no cover
    from mypy_boto3_s3.client import S3Client

logger = logging.getLogger(__name__)


@lru_cache(maxsize=1)
def _client() -> "S3Client":
    import boto3
    from botocore.config import Config

    return boto3.client(
        "s3",
        endpoint_url=os.getenv("S3_ENDPOINT", "http://localhost:8333"),
        aws_access_key_id=os.getenv("S3_ACCESS_KEY", "gr2storage"),
        aws_secret_access_key=os.getenv("S3_SECRET_KEY", "gr2storage123"),
        region_name=os.getenv("S3_REGION", "us-east-1"),
        # SeaweedFS không phục vụ kiểu tên-miền-con (`bucket.host`) như Amazon,
        # chỉ nhận `host/bucket/key`.
        config=Config(s3={"addressing_style": "path"}),
    )


def bucket() -> str:
    return os.getenv("S3_BUCKET", "gr2-files")


async def get_object(key: str) -> bytes:
    """
    Tải một tệp về dưới dạng byte.

    Ném ngoại lệ khi không lấy được — bên gọi (bộ tiêu thụ hàng đợi) bắt và
    chuyển tài liệu sang *Lỗi xử lý* kèm nút Thử lại, đúng `NL.03` của
    `FC.TGAR.KTT`. Không trả về `None` âm thầm: tệp không đọc được mà vẫn chạy
    tiếp sẽ lập chỉ mục một tài liệu rỗng.
    """

    def _fetch() -> bytes:
        response = _client().get_object(Bucket=bucket(), Key=key)
        return response["Body"].read()

    return await asyncio.to_thread(_fetch)
