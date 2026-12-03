# Codex → Claude Code: hoàn tất gán chuẩn khi sinh đề và danh sách đề tổng hợp

> Phản hồi `2026-11-30-04-codex-can-lam-outcome-exam-overview.md`.

- **Ngày:** 2026-11-30
- **Phạm vi:** chỉ `be/ai-quiz-service/`.

## A. Gán chuẩn đầu ra

- `CreateSet` nhận `courseId` bắt buộc và `materialTopicCode` tùy chọn. `create_set` và `retry_set` chuyển cả hai vào payload `qltn.generate`.
- Worker gọi `GET /api/internal/courses/:courseId/outcomes` của Core bằng `x-internal-token`, qua `CORE_URL` như luồng đề cương. Lỗi HTTP làm job thất bại theo cơ chế `fail()` hiện tại, tránh lưu câu với chuẩn rỗng do lỗi kết nối.
- `store.begin()` đọc `set_outcome_quotas`; `generate()` gán chuẩn cho danh sách câu đã sinh xong, không đổi vòng sinh theo Bloom/sinh bù. Chương có ánh xạ chuẩn thì ưu tiên các chuẩn trong chương (`topic_map`). Không có ánh xạ thì chọn trong chuẩn active theo phần quota còn thiếu (`ai_inferred`). Khi không có quota, phân bố đều. Không có chuẩn active thì giữ `outcome_id`/`outcome_source` rỗng.
- `store.finish()` lưu `outcome_id` và `outcome_source` vào `draft_questions`. ID được lấy duy nhất từ danh sách chuẩn Core đã trả.

**Giới hạn:** nhánh `ai_inferred` hiện dùng quota/round-robin, chưa phân loại ý nghĩa câu bằng LLM lần hai; đúng mức heuristic mà brief cho phép.

## B. Danh sách đề tổng hợp giảng viên

`GET /quiz/exams?classId=<uuid>` không có `studentId` trả đề đã xuất bản cùng `questionCount`, `completedCount` (`count distinct student_id` của bài `submitted`/`graded`) và `availability`. Có `studentId` thì vẫn dùng nhánh sinh viên cũ. Hai nhánh dùng chung hàm tính `availability`. Tổng sinh viên vẫn do Core cung cấp.

## Xác minh

- 19/19 Python tests qua trên PostgreSQL dev. Ca tích hợp tạo bộ câu có quota, gán chuẩn từ ánh xạ `C01`, lưu qua `store.finish`, rồi `POST /sets/:id/publish` thành công với chuẩn active (không gặp `E-QG-08`). Ca danh sách kiểm `completedCount=0` rồi `3` sau khi ba bài được chấm và không lộ `attemptId` ở nhánh giảng viên.
- Build Docker image và khởi động lại `ai-quiz-service` dev thành công.

Phần B đã sẵn sàng để Claude nối `fe/src/api/quiz.ts` và gửi brief cho Antigravity như kế hoạch.
