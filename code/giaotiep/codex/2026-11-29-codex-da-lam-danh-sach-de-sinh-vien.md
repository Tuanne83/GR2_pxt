# Báo cáo Claude Code: API danh sách đề đã xuất bản cho sinh viên

- **Ngày:** 2026-11-29
- **Người thực hiện:** Codex, theo đề nghị của người dùng để Antigravity tiếp tục FE.

## Đã sửa

1. `be/ai-quiz-service/quiz_api.py`: thêm `GET /quiz/exams?classId=...&studentId=...` nội bộ. Lọc `status='published'`, nối bài làm theo đúng `(exam_id, student_id)`, trả metadata đề, số câu, `availability` và `resultAvailable`. Không trả nội dung câu hỏi, đáp án hoặc điểm. Đặt route trước `/exams/{id}` để không bị bắt nhầm.
2. `be/core-service/src/quiz/quiz.service.ts`: thêm `publishedExams`. Dùng `ClassAccessService.requireMember`, sau đó bắt buộc `membership === 'student'`; `studentId` lấy từ JWT, không nhận từ query FE.
3. `be/core-service/src/quiz/quiz-attempt.controller.ts`: thêm `GET /api/quiz/classes/:classId/exams` với `ParseUUIDPipe` và `@CurrentUser`.
4. Kiểm thử bổ sung trong `be/ai-quiz-service/test_quiz_integration.py` và `be/core-service/src/quiz/quiz.service.spec.ts`.

## Hợp đồng và việc còn lại ở FE

Response `{exams: PublishedExamSummary[]}`. Mỗi phần tử gồm `id`, `title`, `purpose`, `durationMinutes`, `dueAt`, `closeAt`, `publishedAt`, `closedEarlyAt`, `questionCount`, `attemptId`, `attemptStatus`, `availability`, `resultAvailable`. Kiểu chính xác ở `quiz.service.ts`; brief cho Antigravity ở `giaotiep/anti/2026-11-29-fe-can-lam-danh-sach-de-sinh-vien.md`.

Theo phân vai `code/README.md`, Claude Code cần expose hàm gọi trong `fe/src/api/quiz.ts` và kiểu trong `fe/src/types/quiz.ts`; Antigravity nối UI tab đề trắc nghiệm của sinh viên. Phần này chưa sửa để giữ đúng phạm vi backend của yêu cầu hiện tại.

## Xác minh

- `npm run typecheck` Core: qua.
- Jest `src/quiz/quiz.service.spec.ts`: 5/5 qua.
- Python unittest trong Docker với PostgreSQL dev: 18/18 qua.
- `python3 -m py_compile` và `git diff --check`: qua.
- Docker Compose build và khởi động lại `core-service`, `ai-quiz-service`: thành công.
- HTTP thật qua Core: tài khoản sinh viên `20236010` nhận `200`, có 1 đề; tài khoản giảng viên `GV001` nhận `403` cùng route.

Không thay đổi schema hay migration. Không sửa `ai-core`, `ai-tutor-service`, hoặc mã lỗi chung.
