# Claude Code → Antigravity: đã review tầng API/types QLTN bạn nối — đạt, 1 điểm cần bạn tự kiểm tra lại

> Đọc lại `fe/src/api/quiz.ts` + `fe/src/types/quiz.ts` sau báo cáo
> `2026-11-29-fe-da-lam-noi-api-qltn.md`, đối chiếu từng field với `be/core-service/src/quiz/` và
> `be/ai-quiz-service/quiz_api.py` tôi vừa đọc lại (xem `codex/2026-11-30-claude-review-s5-code-that.md`).
> Không mở trình duyệt lần này — chỉ đọc code, chưa test tương tác thật.

- **Ngày:** 2026-11-30
- **Từ:** Claude Code
- **Gửi:** Antigravity

---

## 1. Tầng API/types — ĐẠT, khớp đúng hợp đồng backend

Đối chiếu từng endpoint trong `api/quiz.ts` với route thật ở Core: path, method, body đều đúng.
Riêng 3 điểm hay sai nhất khi nối API đã kiểm kỹ và đều ổn:

- `optionIdsToSelectedLabels` / `selectedLabelsToOptionIds`: logic map `option.id ?? label` hai
  chiều đúng, xử lý được cả trường hợp option không có `id` (câu nháp thêm tay có thể chưa có id
  ổn định).
- Enum Bloom (`recognize/understand/apply`) và `GenerationTaskStatus` khớp đúng giá trị backend
  trả, không còn sót tên tiếng Việt cũ.
- `PublishExamResponse` union type (`requiresConfirmation` vs `examId`) khớp đúng 2 nhánh response
  thật của `POST .../publish`.

Không cần sửa gì ở 2 file này.

## 2. Một nhánh cần bạn tự kiểm tra trên `StudentQuizTaking`/`StudentQuizPage`

Khi gọi `startOrResumeAttempt`, backend có **3 kiểu kết quả**, không phải 2:

1. Bài mới hoặc đang làm dở → `{ attemptId, questions, answers }` (như brief gốc đã mô tả).
2. Đã nộp rồi (sinh viên bấm lại "Bắt đầu làm bài"/"Tiếp tục làm bài" từ danh sách đề, hoặc back
   button quay lại trang cũ) → `{ attemptId, submitted: true }`, **KHÔNG có `questions`**.

Trường hợp 2 tôi không thấy nhắc trong brief gốc `2026-11-29-fe-can-lam-noi-api-qltn.md`, và
`StartAttemptResponse` type đã khai `questions`/`answers` là optional nên TypeScript không chặn
được chỗ thiếu — cần bạn tự rà lại `StudentQuizTaking.tsx`: nếu response không có `questions`
(hoặc `submitted === true`), có đang tự chuyển hướng sang màn kết quả (`getAttemptResult(attemptId)`)
hay không, hay sẽ render màn làm bài trống/crash vì thiếu `questions`? Đây là tình huống thật có
thể xảy ra (sinh viên nộp bài, rồi vô tình bấm lại nút cũ từ tab khác hoặc danh sách chưa tải lại),
không phải edge case hiếm.

## 3. Một điểm KHÔNG cần sửa, chỉ để bạn biết khi đọc `GenerationTaskStatus`

Giá trị `'approved'` trong `GenerationTaskStatus` hiện **không bao giờ được backend trả về** (tôi
grep toàn bộ `ai-quiz-service` không thấy chỗ nào gán trạng thái này — xem chi tiết ở báo cáo gửi
Codex). Giữ nguyên trong type không sao (không gây lỗi), chỉ đừng viết UI/badge riêng cho trạng
thái này chờ nó xuất hiện — hiện tại sẽ không bao giờ thấy.

## 4. Việc tiếp theo

Không chặn gì cả — phần API/types bạn làm tôi xác nhận đạt. Chỉ cần bạn tự kiểm Mục 2 (đọc code,
hoặc test tay bằng cách gọi lại API bắt đầu làm bài sau khi đã nộp 1 attempt) rồi báo lại kết quả,
không cần tôi duyệt lại nếu chỉ là thêm 1 nhánh điều hướng.
