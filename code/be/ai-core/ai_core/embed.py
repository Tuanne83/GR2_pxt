"""
Sinh biểu diễn ngữ nghĩa (vector) cho câu hỏi và đoạn tài liệu.

Mô hình: `intfloat/multilingual-e5-large`, chạy tại máy qua `fastembed` (ONNX).

Vì sao mô hình này, đo thật trên 5 đoạn giáo trình tiếng Việt với 7 câu hỏi
trong phạm vi và 7 câu ngoài phạm vi (xem Ghi chú của `BR-04` trong `MD.TGAR`):
nó là mô hình duy nhất trong bốn mô hình đa ngữ mà `fastembed` có truy xuất ĐÚNG
cả 7/7 đoạn cần tìm. Ba mô hình còn lại đều trượt ít nhất một câu, trong đó có
câu mà đoạn văn chứa đúng nguyên cụm từ được hỏi.

Vì sao `fastembed` chứ không `sentence-transformers`: bản kia kéo theo `torch`
khoảng 2 GB vào lớp Docker dùng chung của CẢ BỐN dịch vụ. `fastembed` chạy ONNX,
nhẹ hơn nhiều mà cùng mô hình.

Vì sao có tiền tố `query:` và `passage:`: họ mô hình e5 được huấn luyện bất đối
xứng — câu hỏi và đoạn văn phải mang tiền tố khác nhau. Bỏ tiền tố thì điểm
tương đồng lệch hẳn, và ngưỡng hiệu chỉnh ở `BR-04` sẽ vô nghĩa.
"""

from __future__ import annotations

import logging
import os
from functools import lru_cache
from typing import TYPE_CHECKING, Iterable

if TYPE_CHECKING:  # pragma: no cover — chỉ để kiểm kiểu, không nạp lúc chạy
    from fastembed import TextEmbedding

logger = logging.getLogger(__name__)

MODEL_NAME = os.getenv("EMBEDDING_MODEL", "intfloat/multilingual-e5-large")

#: Số chiều vector của `multilingual-e5-large`. Qdrant cần biết trước khi tạo
#: bộ sưu tập, nên khai ở đây cạnh tên mô hình — đổi mô hình thì phải đổi cả hai
#: VÀ dựng lại chỉ mục, vì vector cũ không so được với vector mới.
VECTOR_SIZE = int(os.getenv("EMBEDDING_DIM", "1024"))


@lru_cache(maxsize=1)
def _model() -> "TextEmbedding":
    """
    Nạp mô hình MỘT lần cho cả tiến trình, và chỉ khi thật sự cần.

    Nạp muộn là có chủ đích: cả bốn dịch vụ AI dùng chung lớp Docker này, nhưng
    chỉ `ai-tutor-service` cần vector. Nạp lúc khởi động sẽ bắt ba dịch vụ còn
    lại giữ hơn 2 GB mô hình trong RAM mà không bao giờ dùng tới.
    """
    from fastembed import TextEmbedding

    logger.info("Đang nạp mô hình nhúng %s", MODEL_NAME)
    model = TextEmbedding(model_name=MODEL_NAME)
    logger.info("Đã nạp mô hình nhúng %s, %d chiều", MODEL_NAME, VECTOR_SIZE)
    return model


def embed_passages(texts: Iterable[str]) -> list[list[float]]:
    """Nhúng các ĐOẠN TÀI LIỆU để lưu vào kho vector."""
    prefixed = [f"passage: {t}" for t in texts]
    return [v.tolist() for v in _model().embed(prefixed)]


def embed_query(text: str) -> list[float]:
    """Nhúng CÂU HỎI của người dùng để đi tìm đoạn tương đồng."""
    return next(iter(_model().embed([f"query: {text}"]))).tolist()


def warm_up() -> None:
    """
    Nạp sẵn mô hình trước khi có việc thật.

    `BR-08` của `MD.TGAR` đặt mốc chữ đầu tiên không quá 2 giây. Lần nhúng đầu
    tiên phải nạp mô hình (vài giây), nên nếu để nó rơi vào câu hỏi thật đầu
    tiên của sinh viên thì câu đó chắc chắn vượt mốc. Gọi hàm này lúc dịch vụ
    khởi động để trả giá đó trước, khi chưa ai chờ.
    """
    _model()
