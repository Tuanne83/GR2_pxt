---
type: dbdiagram-index
feature: ai-tutor-rag
status: draft
updated: 2026-11-17
links:
  - docs/ai-tutor-rag/srs/ai-tutor-rag-erd.md
---

# TGAR — Trợ giảng ảo hỏi đáp tài liệu — Schema CSDL (DBML)

| Tệp | Nội dung |
|---|---|
| [ai-tutor-rag.dbml](ai-tutor-rag.dbml) | Nguồn DBML — mở [dbdiagram.io](https://dbdiagram.io) rồi dán vào để xem sơ đồ |
| [ai-tutor-rag.sql](ai-tutor-rag.sql) | SQL PostgreSQL sinh tự động từ tệp DBML |

## Phạm vi

CSDL **riêng của dịch vụ này** theo nguyên tắc mỗi dịch vụ một CSDL. Khóa trỏ sang Core LMS và LTHT là tham chiếu logic. Vector nằm ở Qdrant, PostgreSQL chỉ giữ con trỏ. Không khai ràng buộc khóa ngoại vật lý xuyên dịch vụ.

Tổng cộng **8 bảng**, **5 kiểu liệt kê**, **6 khóa ngoại nội bộ**.

## Các bảng

| Bảng | Thực thể nghiệp vụ | Ghi chú |
|---|---|---|
| `knowledge_docs` | Tài liệu đã lập chỉ mục | Kho tri thức phân lập theo lớp |
| `doc_chunks` | Đoạn tài liệu | Giữ nội dung đoạn và con trỏ sang Qdrant |
| `chat_sessions` | Phiên hỏi đáp | Xóa mềm ẩn danh, xóa trắng sinh viên sở hữu |
| `chat_messages` | Lượt hỏi đáp | Có chỉ mục phục vụ thống kê Top 5 chủ đề |
| `message_citations` | Trích dẫn | Đóng băng đoạn trích để câu trả lời cũ vẫn đọc được |
| `answer_feedbacks` | Đánh giá câu trả lời | Mỗi câu trả lời 1 đánh giá |
| `pinned_faqs` | Câu trả lời chuẩn ghim | So khớp câu hỏi từ 0.80 |
| `daily_quotas` | Hạn mức ngày | Duy nhất theo sinh viên, lớp và ngày |
