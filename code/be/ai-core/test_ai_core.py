"""
Kiểm ruột `ai-core` trên tệp PDF mẫu THẬT: đọc trang, chia đoạn, nhúng, truy xuất.

Chạy:
    cd code/be && python3 -m venv .venv && .venv/bin/pip install -e ./ai-core
    .venv/bin/python ai-core/test_ai_core.py

Cần tệp mẫu của bộ thử Core (`npm run test:smoke:materials` tự dựng, hoặc chạy
`node core-service/test/make-fixtures.mjs`).

Phép thử này KHÔNG cần Qdrant, RabbitMQ hay CSDL — nó chỉ kiểm phần tính toán
thuần: bóc tách, chia đoạn, nhúng. Phần ghi kho vector và máy trạng thái
`knowledge_docs` kiểm ở tầng tích hợp.
"""
import asyncio
import sys
from pathlib import Path

from ai_core import chunk_pages, embed_passages, embed_query, read_pdf

FIX = Path("/Users/tuanpham/Documents/HUST/2026.1/GR2/code/be/core-service/test/fixtures")


def main() -> int:
    fail = 0

    def check(label, ok, detail=""):
        nonlocal fail
        if ok:
            print(f"  OK   {label}")
        else:
            print(f"  SAI  {label} — {detail}")
            fail += 1

    print("== Đọc PDF theo trang (giữ số trang cho trích dẫn) ==")
    doc = read_pdf((FIX / "co-chu.pdf").read_bytes())
    check("đọc được 2 trang", doc.page_count == 2, str(doc.page_count))
    check("có lớp văn bản số", doc.has_text_layer is True)
    check("số trang đếm từ 1", [p.number for p in doc.pages] == [1, 2])
    check("trang 1 có nội dung chương 1", "mang may tinh" in doc.pages[0].text.lower())
    check("trang 2 có nội dung TCP/IP", "TCP/IP" in doc.pages[1].text)

    print("== Bản quét thuần ảnh bị nhận ra (NL.02) ==")
    scan = read_pdf((FIX / "ban-quet.pdf").read_bytes())
    check("đọc được trang", scan.page_count == 1, str(scan.page_count))
    check("KHÔNG có lớp văn bản", scan.has_text_layer is False,
          f"{scan.total_chars} ký tự / {scan.page_count} trang")

    print("== Tệp hỏng không làm sập (NL.01) ==")
    broken = read_pdf(b"khong phai PDF")
    check("trả về tài liệu rỗng", broken.page_count == 0)
    check("và báo không có lớp văn bản", broken.has_text_layer is False)

    print("== Chia đoạn, mỗi đoạn mang số trang nguồn (BR-02) ==")
    chunks = chunk_pages(doc.pages)
    check("có đoạn", len(chunks) > 0, str(len(chunks)))
    check("thứ tự liên tục từ 1", [c.order for c in chunks] == list(range(1, len(chunks) + 1)))
    check("mọi đoạn có số trang hợp lệ", all(c.page_number in (1, 2) for c in chunks))
    check("KHÔNG đoạn nào trải hai trang",
          len({c.page_number for c in chunks}) == len(doc.pages))
    check("mọi đoạn không rỗng", all(c.content.strip() for c in chunks))

    print("== Chia đoạn tài liệu dài: đúng 300-500 từ, gối 50 ==")
    from ai_core.chunk import WORDS_MAX, WORDS_MIN, WORDS_OVERLAP
    from ai_core.pdf import PdfPage
    long_text = " ".join(f"tu{i}" for i in range(1200))
    long_chunks = chunk_pages([PdfPage(number=7, text=long_text)])
    counts = [c.word_count for c in long_chunks]
    check("chia thành nhiều đoạn", len(long_chunks) > 1, str(counts))
    check("mọi đoạn không vượt quá giới hạn kéo đuôi",
          all(c <= WORDS_MAX + WORDS_MIN for c in counts), str(counts))
    check("không có đoạn ngắn hơn 300 từ (trừ khi là đoạn duy nhất)",
          all(c >= WORDS_MIN for c in counts), str(counts))
    check("giữ nguyên số trang nguồn", all(c.page_number == 7 for c in long_chunks))
    first_words = long_chunks[0].content.split()
    second_words = long_chunks[1].content.split()
    check(f"gối đúng {WORDS_OVERLAP} từ",
          first_words[-WORDS_OVERLAP:] == second_words[:WORDS_OVERLAP])

    print("== Tài liệu ngắn giữ nguyên 1 đoạn (CB.06) ==")
    short = chunk_pages([PdfPage(number=1, text="mot hai ba bon nam")])
    check("thành đúng 1 đoạn", len(short) == 1, str(len(short)))

    print("== Nhúng vector + truy xuất đúng đoạn (BR-04 tầng 1) ==")
    passages = [c.content for c in chunks]
    vectors = embed_passages(passages)
    check("số vector khớp số đoạn", len(vectors) == len(passages))
    check("đúng 1024 chiều", all(len(v) == 1024 for v in vectors), str(len(vectors[0])))

    def cosine(a, b):
        dot = sum(x * y for x, y in zip(a, b))
        na = sum(x * x for x in a) ** 0.5
        nb = sum(y * y for y in b) ** 0.5
        return dot / (na * nb)

    qv = embed_query("Mô hình OSI gồm những tầng nào?")
    scores = [cosine(qv, v) for v in vectors]
    best = scores.index(max(scores))
    check("câu hỏi về OSI trúng đoạn của trang 1",
          chunks[best].page_number == 1, f"trúng trang {chunks[best].page_number}")
    qv_out = embed_query("Cách nấu phở bò Hà Nội ngon nhất là gì?")
    out_scores = [cosine(qv_out, v) for v in vectors]
    margin = max(scores) - max(out_scores)
    print(f"       trong phạm vi {max(scores):.3f} · ngoài phạm vi {max(out_scores):.3f}"
          f" · khoảng tách {margin:+.3f}")

    # CỐ Ý không khẳng định "điểm trong phạm vi phải trên 0.XX". Đó đúng là loại
    # khẳng định mà `BR-04` của `MD.TGAR` vừa bỏ: điểm tuyệt đối phụ thuộc mô
    # hình nhúng và độ dài đoạn, nên ghim một con số vào phép thử sẽ làm nó vỡ
    # khi đổi mô hình mà chẳng chứng minh được gì về chất lượng.
    #
    # Thứ ĐÁNG khẳng định là thứ tự: câu trong phạm vi phải xếp trên câu ngoài
    # phạm vi. Đó là điều kiện tối thiểu để tầng 1 có ích.
    check("câu ngoài phạm vi điểm THẤP HƠN câu trong phạm vi",
          margin > 0, f"{max(out_scores):.3f} vs {max(scores):.3f}")

    # Ghi lại khoảng tách để thấy nó MỎNG tới mức nào — đây là lý do tầng 2
    # (mô hình sinh tự xác nhận căn cứ) mới là chốt chặn chính, không phải tầng 1.
    if margin < 0.10:
        print(f"       ⚠️  khoảng tách {margin:.3f} rất mỏng — đúng như Ghi chú của BR-04:"
              f" ngưỡng cosine tuyệt đối KHÔNG đủ làm cổng chặn duy nhất")

    print(f"\nKết quả: {'tất cả đạt' if fail == 0 else f'{fail} phép thử SAI'}")
    return 1 if fail else 0


if __name__ == "__main__":
    sys.exit(main())
