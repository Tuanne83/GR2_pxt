---
type: dbdiagram-index
feature: ai-learning-path
status: draft
updated: 2026-11-17
links:
  - docs/ai-learning-path/srs/ai-learning-path-erd.md
---

# LTHT — Lộ trình học tập cá nhân hóa — Schema CSDL (DBML)

| Tệp | Nội dung |
|---|---|
| [ai-learning-path.dbml](ai-learning-path.dbml) | Nguồn DBML — mở [dbdiagram.io](https://dbdiagram.io) rồi dán vào để xem sơ đồ |
| [ai-learning-path.sql](ai-learning-path.sql) | SQL PostgreSQL sinh tự động từ tệp DBML |

## Phạm vi

CSDL **riêng của dịch vụ này** theo nguyên tắc mỗi dịch vụ một CSDL. Khóa trỏ sang Core LMS và sang QLTN là tham chiếu logic. Chuẩn đầu ra KHÔNG lưu ở đây mà đi theo câu hỏi lấy từ ngân hàng QLTN. Không khai ràng buộc khóa ngoại vật lý xuyên dịch vụ.

Tổng cộng **5 bảng**, **7 kiểu liệt kê**, **4 khóa ngoại nội bộ**.

## Các bảng

| Bảng | Thực thể nghiệp vụ | Ghi chú |
|---|---|---|
| `learning_paths` | Lộ trình | Mỗi kỳ tối đa 3 bản; giữ bản sao đọc để không join chéo CSDL |
| `path_jobs` | Tác vụ sinh lộ trình | Tối đa 1 tác vụ đang chạy cho mỗi ghi danh |
| `path_topics` | Chặng tuần | Thứ tự mở khóa duy nhất trong lộ trình |
| `mastery_attempts` | Lượt kiểm chứng | Làm trong 15 phút, đạt khi từ 7.0 |
| `mastery_answers` | Câu trả lời kiểm chứng | Câu bốc từ ngân hàng QLTN |
