---
type: dbdiagram-index
feature: ai-essay-grading
status: draft
updated: 2026-11-17
links:
  - docs/ai-essay-grading/srs/ai-essay-grading-erd.md
---

# CBTL — Chấm bài tự luận theo barem — Schema CSDL (DBML)

| Tệp | Nội dung |
|---|---|
| [ai-essay-grading.dbml](ai-essay-grading.dbml) | Nguồn DBML — mở [dbdiagram.io](https://dbdiagram.io) rồi dán vào để xem sơ đồ |
| [ai-essay-grading.sql](ai-essay-grading.sql) | SQL PostgreSQL sinh tự động từ tệp DBML |

## Phạm vi

CSDL **riêng của dịch vụ này** theo nguyên tắc mỗi dịch vụ một CSDL. Khóa trỏ sang Core LMS (lớp, chuẩn đầu ra, người dùng) là tham chiếu logic. Không khai ràng buộc khóa ngoại vật lý xuyên dịch vụ.

Tổng cộng **8 bảng**, **6 kiểu liệt kê**, **11 khóa ngoại nội bộ**.

## Các bảng

| Bảng | Thực thể nghiệp vụ | Ghi chú |
|---|---|---|
| `essay_assignments` | Bài tập tự luận | Hạn nộp, hạn đóng và số ngày nhận phúc khảo |
| `rubric_criteria` | Tiêu chí barem | Gắn chuẩn đầu ra ở cấp tiêu chí; tổng điểm bằng 10.0 |
| `essay_submissions` | Bài nộp | Mỗi sinh viên 1 bài; có nháp tự lưu, OCR và trạng thái chấm |
| `criterion_scores` | Điểm theo tiêu chí | Tách điểm AI đề xuất và điểm giảng viên chốt |
| `similarity_matches` | Cặp bài nghi trùng | Ghi nhận khi tương đồng từ 80 phần trăm |
| `regrade_requests` | Đơn phúc khảo | Trong thời hạn cấu hình của bài tập |
| `regrade_criteria` | Tiêu chí bị khiếu nại | Duy nhất theo cặp đơn và tiêu chí |
| `score_change_logs` | Nhật ký sửa điểm | Chỉ ghi thêm, bằng chứng kiểm toán khi sửa sau công bố |
