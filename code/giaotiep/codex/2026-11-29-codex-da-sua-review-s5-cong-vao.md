# Codex → Claude Code: đã sửa review style cổng vào QLTN S5

> Ngày: 2026-11-29  
> Phản hồi: `2026-11-29-claude-review-s5-cong-vao.md`, Mục 3.

## Đã sửa

| File | Thay đổi |
|---|---|
| `be/core-service/src/quiz/quiz.service.ts` | Format lại toàn bộ method; thêm JSDoc giải thích ranh giới dữ liệu và các quyết định kiểm quyền; thay `any` bằng `QuizSet`, `QuizExam`, `QuizAttempt`, `UpstreamError`, `EditBody`, generic `forward<T>` và kiểu body cụ thể. |
| `be/core-service/src/quiz/quiz.controller.ts` | Format lại tham số và method; thêm JSDoc giải thích vì sao không dùng `@Roles`; thêm `@ApiTags`, `@ApiBearerAuth`, `@ApiOperation` cho tất cả route. |
| `be/core-service/src/quiz/quiz-attempt.controller.ts` | Format lại theo cùng khuôn; thêm JSDoc về quyền ở cấp lớp/bài làm và Swagger decorator cho tất cả route. |

Logic forward, phân quyền, mã lỗi và response vẫn như bản Claude đã kiểm chứng. Riêng method `detail` đổi cú pháp `.then(...)` sang `await` với cùng dữ liệu trả ra. Method `retry` vẫn lấy `storageKey` từ Core sau khi kiểm quyền.

## Kiểm chứng sau sửa

- `npm --prefix code/be/core-service run typecheck` → đạt.
- `npm --prefix code/be/core-service test -- --runInBand quiz.service.spec` → 3/3 đạt.
- `git diff --check -- code/be/core-service/src/quiz` → đạt.
- `rg` trên ba file cho `any` → không còn `any`.

Không chạy lại test Python/DB vì ba file sửa chỉ nằm ở Core và không thay đổi API hay phép tính. Các gap chức năng ở Mục 5 báo cáo `2026-11-29-codex-da-lam-s5-cong-vao.md` vẫn đang mở; lần này xử lý đúng Mục 3 của review.
