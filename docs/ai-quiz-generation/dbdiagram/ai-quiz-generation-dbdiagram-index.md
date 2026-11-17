---
type: dbdiagram-index
feature: ai-quiz-generation
status: draft
updated: 2026-11-17
links:
  - docs/ai-quiz-generation/srs/ai-quiz-generation-erd.md
---

# QLTN — Sinh đề trắc nghiệm — Schema CSDL (DBML)

| Tệp | Nội dung |
|---|---|
| [ai-quiz-generation.dbml](ai-quiz-generation.dbml) | Nguồn DBML — mở [dbdiagram.io](https://dbdiagram.io) rồi dán vào để xem sơ đồ |
| [ai-quiz-generation.sql](ai-quiz-generation.sql) | SQL PostgreSQL sinh tự động từ tệp DBML |

## Phạm vi

CSDL **riêng của dịch vụ này** theo nguyên tắc mỗi dịch vụ một CSDL. Khóa trỏ sang Core LMS (môn học, lớp, chương, chuẩn đầu ra, tài liệu, người dùng) là tham chiếu logic. Không khai ràng buộc khóa ngoại vật lý xuyên dịch vụ.

Tổng cộng **13 bảng**, **10 kiểu liệt kê**, **14 khóa ngoại nội bộ**.

## Các bảng

| Bảng | Thực thể nghiệp vụ | Ghi chú |
|---|---|---|
| `question_sets` | Yêu cầu sinh đề | Mang trạng thái tác vụ ngầm; mỗi tài liệu dùng tối đa 20 lần |
| `set_outcome_quotas` | Phân bổ số câu theo chuẩn | Số chuẩn thay đổi theo môn nên tách thành dòng |
| `edit_locks` | Khóa chỉnh sửa | Hết hạn sau 15 phút, gia hạn tối đa 3 lần |
| `draft_questions` | Câu hỏi nháp | Mang chuẩn đầu ra, căn cứ gán và 3 cờ cảnh báo |
| `draft_options` | Lựa chọn của câu nháp | Nhãn A đến F, duy nhất trong câu |
| `questions` | Câu hỏi ngân hàng | Ngân hàng cấp môn; có chỉ mục lọc theo chuẩn và theo chương |
| `question_versions` | Phiên bản câu hỏi | Sửa câu sinh bản mới để đề đã xuất bản không đổi theo |
| `question_options` | Lựa chọn theo phiên bản | Nhãn A đến F |
| `quiz_exams` | Bài kiểm tra | Có hạn nộp, hạn đóng và mốc đóng sớm |
| `exam_questions` | Câu đã đóng băng trong đề | Đóng băng cả mã chuẩn để bảng độ phủ không sai lệch |
| `exam_options` | Lựa chọn đã đóng băng | Chỉ sửa khi chấm lại do lỗi đáp án |
| `quiz_attempts` | Lượt làm bài | Duy nhất theo cặp đề và sinh viên |
| `attempt_answers` | Câu trả lời | Đúng khi chọn đủ và chỉ đúng tập đáp án đúng |
