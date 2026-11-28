"""
Chia văn bản đã bóc tách thành các đoạn để nhúng vector.

Kích thước và độ gối do `BR-02` của `MD.TGAR` và `FC.TGAR.KTT.CB.06` quy định:
đoạn từ 300 đến 500 từ, gối đầu 50 từ giữa hai đoạn liên tiếp, mỗi đoạn gắn kèm
số trang nguồn. Tài liệu ngắn dưới 300 từ giữ nguyên thành một đoạn.

Vì sao gối đầu: một câu bị cắt ngang ranh giới đoạn sẽ không đoạn nào chứa đủ ý,
nên truy xuất trượt đúng chỗ cần. Gối 50 từ bảo đảm mọi câu nằm trọn trong ít
nhất một đoạn.
"""

from __future__ import annotations

from dataclasses import dataclass

from .pdf import PdfPage

# `BR-02` của `MD.TGAR`.
WORDS_MAX = 500
WORDS_MIN = 300
WORDS_OVERLAP = 50


@dataclass(frozen=True)
class Chunk:
    """
    Một đoạn đã chia, đủ thông tin để trích dẫn lại.

    `page_number` là trang nguồn — thứ không thể suy lại sau khi đã nhúng, nên
    phải mang theo từ đây tới Qdrant và tới thẻ trích dẫn trên giao diện.
    """

    order: int
    page_number: int
    content: str

    @property
    def word_count(self) -> int:
        return len(self.content.split())


def chunk_pages(pages: list[PdfPage]) -> list[Chunk]:
    """
    Chia theo TỪNG TRANG, không gộp văn bản nhiều trang vào một đoạn.

    Đây là quyết định đánh đổi có chủ đích. Gộp liên trang cho đoạn đầy hơn,
    nhưng một đoạn trải hai trang thì trích dẫn chỉ ghi được MỘT số trang — và
    `BR-06` buộc số trang phải khớp chỗ người đọc tìm thấy nội dung. Thà có vài
    đoạn ngắn ở cuối trang còn hơn trích dẫn trỏ sai trang.

    Hệ quả: trang cuối hoặc trang ít chữ sẽ thành đoạn dưới 300 từ. Đúng như
    `CB.06` cho phép ("tài liệu ngắn dưới 300 từ thì giữ nguyên thành 01 đoạn").
    """
    chunks: list[Chunk] = []
    order = 0

    for page in pages:
        for content in _split_words(page.text):
            order += 1
            chunks.append(Chunk(order=order, page_number=page.number, content=content))

    return chunks


def _split_words(text: str) -> list[str]:
    """
    Cắt một trang thành các đoạn 300–500 từ, gối 50 từ.

    Bước nhảy giữa hai đoạn là `WORDS_MAX - WORDS_OVERLAP`, nên đoạn sau luôn
    lặp lại 50 từ cuối của đoạn trước.

    Phần đuôi ngắn hơn `WORDS_MIN` được **gộp vào đoạn trước** thay vì tạo thêm
    một đoạn tí xíu: một đoạn 12 từ gần như không mang ý nghĩa nào để truy xuất,
    chỉ làm loãng kho vector. Gộp vào có thể làm đoạn cuối dài hơn 500 từ một
    chút — chấp nhận được, vì đó là đoạn cuối trang.
    """
    words = text.split()
    if not words:
        return []

    if len(words) <= WORDS_MAX:
        return [" ".join(words)]

    step = WORDS_MAX - WORDS_OVERLAP
    parts: list[str] = []
    start = 0

    while start < len(words):
        window = words[start : start + WORDS_MAX]
        remaining = len(words) - (start + len(window))

        # Phần còn lại quá ngắn để đứng riêng thì kéo luôn vào đoạn này.
        if 0 < remaining < WORDS_MIN:
            window = words[start:]

        parts.append(" ".join(window))

        if start + len(window) >= len(words):
            break
        start += step

    return parts
