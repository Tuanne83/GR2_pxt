"""
Đọc PDF thành văn bản THEO TỪNG TRANG.

Vì sao phải theo trang chứ không gộp cả tệp: `BR-06` của `MD.TGAR` buộc mọi câu
trả lời trong phạm vi học liệu phải đính kèm thẻ trích dẫn `[Tên tài liệu, trang
X]` khớp số trang THẬT, và `FC.TGAR.TDP` phải mở trình xem PDF nhảy đúng trang
đó. Gộp cả tệp thành một chuỗi là mất vĩnh viễn thông tin trang — không cách nào
lấy lại.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass
from io import BytesIO

logger = logging.getLogger(__name__)

# `FC.TGAR.KTT.CB.06`: ngưỡng nhận biết PDF có lớp văn bản số — bình quân tối
# thiểu 20 ký tự/trang trên các trang nội dung. Bản quét thuần ảnh bóc ra gần
# như không ký tự nào, nên khoảng cách giữa hai loại rất rộng.
MIN_CHARS_PER_PAGE = 20


@dataclass(frozen=True)
class PdfPage:
    """Một trang đã bóc tách. `number` đếm từ 1 để khớp cách người đọc đánh trang."""

    number: int
    text: str


@dataclass(frozen=True)
class PdfDocument:
    pages: list[PdfPage]
    encrypted: bool

    @property
    def page_count(self) -> int:
        return len(self.pages)

    @property
    def total_chars(self) -> int:
        return sum(len(p.text.strip()) for p in self.pages)

    @property
    def has_text_layer(self) -> bool:
        """
        Có lớp văn bản số dùng được hay không — `NL.02` của `FC.TGAR.KTT`.

        Tính bình quân trên SỐ TRANG thay vì tổng ký tự: một tệp 200 trang quét
        ảnh có thể vẫn lọt vài trăm ký tự rác từ siêu dữ liệu và vượt một ngưỡng
        tổng, nhưng bình quân mỗi trang thì vẫn gần 0.
        """
        if self.page_count == 0:
            return False
        return self.total_chars / self.page_count >= MIN_CHARS_PER_PAGE


def read_pdf(data: bytes) -> PdfDocument:
    """
    Bóc tách một tệp PDF trong bộ nhớ.

    Tệp hỏng hoặc bị khóa mật khẩu KHÔNG ném lỗi ra ngoài: `NL.01` và `NL.02`
    của `FC.TGAR.KTT` đều dẫn tới cùng một kết cục nghiệp vụ (chuyển tài liệu
    sang *Lỗi xử lý* kèm `E-TR-04`), nên bên gọi chỉ cần biết "không có lớp văn
    bản" là đủ để quyết định — không phải bắt riêng từng loại ngoại lệ của thư
    viện đọc PDF.
    """
    # Nạp muộn: `pypdf` chỉ cần khi thật sự có tệp phải đọc.
    from pypdf import PdfReader
    from pypdf.errors import PdfReadError

    try:
        reader = PdfReader(BytesIO(data))
    except (PdfReadError, ValueError, OSError) as error:
        logger.warning("Không mở được tệp PDF: %s", error)
        return PdfDocument(pages=[], encrypted=False)

    if reader.is_encrypted:
        # Thử mở bằng mật khẩu rỗng — nhiều PDF chỉ đặt quyền in/sao chép chứ
        # không đặt mật khẩu mở, loại đó vẫn đọc được văn bản.
        try:
            if reader.decrypt("") == 0:
                logger.warning("Tệp PDF bị khóa mật khẩu, không bóc tách được")
                return PdfDocument(pages=[], encrypted=True)
        except Exception as error:  # noqa: BLE001 — thư viện ném nhiều loại khác nhau
            logger.warning("Tệp PDF bị khóa mật khẩu: %s", error)
            return PdfDocument(pages=[], encrypted=True)

    pages: list[PdfPage] = []
    for index, page in enumerate(reader.pages, start=1):
        try:
            text = page.extract_text() or ""
        except Exception as error:  # noqa: BLE001
            # Một trang hỏng KHÔNG làm mất cả tài liệu: các trang còn lại vẫn
            # lập chỉ mục được, và trích dẫn vẫn đúng vì số trang giữ nguyên.
            logger.warning("Không bóc tách được trang %d: %s", index, error)
            text = ""
        pages.append(PdfPage(number=index, text=_normalize(text)))

    return PdfDocument(pages=pages, encrypted=False)


def _normalize(text: str) -> str:
    """
    Gom khoảng trắng về một dấu cách.

    Bóc tách PDF hay cho ra chuỗi xuống dòng giữa câu (do dàn trang), làm việc
    chia đoạn theo từ đếm sai và câu trích dẫn đọc rời rạc. Không bỏ dấu, không
    hạ chữ thường — mô hình nhúng đa ngữ cần nguyên văn tiếng Việt.
    """
    return " ".join(text.split())
