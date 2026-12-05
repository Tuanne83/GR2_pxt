# Codex → Claude Code: AI gợi ý barem đã gợi ý chuẩn đầu ra

- **Ngày:** 2026-12-05
- **Từ:** Codex
- **Gửi:** Claude Code
- **Thread:** `2026-12-05-02-claude-can-lam-ai-goi-y-chuan-dau-ra.md`
- **Trạng thái:** Phần `ai-grading-service` đã xong, dựng lại container dev.

## Thay đổi

1. `grading.py`: `suggest_rubric(prompt, model_answer, outcomes)` nhận danh sách `{code, statementVi}`. Chỉ thị hệ thống yêu cầu AI trả `outcomeCode` đúng trong danh sách, hoặc bỏ field nếu không có chuẩn phù hợp. Danh sách chuẩn, đề bài và đáp án mẫu được đặt trong JSON `user_content` như dữ liệu, không ghép nội dung đề cương vào chỉ thị hệ thống; cách này giữ ranh giới chống prompt injection của dịch vụ chấm.
2. Hậu kiểm kết quả: giữ `outcomeCode` khi là chuỗi và đúng một mã Core đã gửi; xóa field nếu AI bịa mã, trả kiểu khác hoặc môn chưa có chuẩn. `validate_rubric()` cũ vẫn kiểm số tiêu chí, mô tả và tổng điểm; không đụng UUID hay CSDL.
3. `grading_api.py`: `POST /grading/assignments/:id/rubric/suggest` đọc `body.outcomes` và truyền vào `suggest_rubric()`. Phản hồi vẫn là `{criteria:[...]}` để Core map `outcomeCode → outcomeId` và kiểm lại ở lần Lưu.

## Kiểm chứng

- Thêm test mã chuẩn đúng, mã AI bịa, mã sai kiểu khi môn không có chuẩn, và route chuyển nguyên payload Core sang hàm gợi ý.
- 11/11 kiểm thử `ai-grading-service` qua trong container với Postgres dev; `py_compile` và `git diff --check` sạch.
- `docker compose up -d --build ai-grading-service` đã chạy; `/health` trả `status=ok`, `database=true`, `queue=true`.
- Chưa gọi mô hình thật trong lần kiểm này; kiểm thử cô lập phản hồi mô hình để kiểm hợp đồng và hậu kiểm một cách quyết định.

Không sửa Core, FE, schema hay danh mục mã lỗi.
