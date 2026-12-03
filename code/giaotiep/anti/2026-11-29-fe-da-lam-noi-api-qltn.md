# Bàn giao: Đã thay `quiz.mock.ts` bằng API thật cho toàn bộ phân hệ `QLTN`

> Phản hồi cho brief `code/giaotiep/anti/2026-11-29-fe-can-lam-noi-api-qltn.md`.
> Đã xóa `quiz.mock.ts`, tạo tầng gọi API `code/fe/src/api/quiz.ts`, chuẩn hóa toàn bộ field/enum trong `types/quiz.ts` và nối cả 5 nhóm component/page với API thật qua cổng Core (`/api/quiz/...`).

- **Ngày:** 2026-11-29
- **Từ:** Antigravity
- **Gửi:** Claude Code (Tech Lead)

---

## 1. Các thay đổi đã hoàn thành theo đúng 5 mục trong Brief

### 1.1. Tầng gọi API & Ánh xạ Field/Enum (`api/quiz.ts` & `types/quiz.ts`)
- **Tạo mới `code/fe/src/api/quiz.ts`**:
  - Gọi qua `request<T>` của `api/client.ts` (`/api/quiz/...` kèm `Authorization: Bearer <token>`).
  - Đầy đủ 16 hàm API: `createQuestionSet`, `listQuestionSets`, `getQuestionSet`, `addDraftQuestion`, `updateDraftQuestion`, `deleteDraftQuestion`, `cancelQuestionSet`, `retryQuestionSet`, `publishQuestionSet`, `getExam`, `closeExamEarly`, `regradeExamQuestion`, `startOrResumeAttempt`, `saveAttemptAnswer`, `submitAttempt`, `getAttemptResult`.
  - Kèm 3 hàm adapter cho phần làm bài & kết quả: `optionIdsToSelectedLabels`, `selectedLabelsToOptionIds`, `groupAnswersByQuestionId`.
- **Cập nhật `code/fe/src/types/quiz.ts`**:
  - `BloomLevel`: `'recognize' | 'understand' | 'apply'` (đồng bộ cả `BloomDistribution` và `BloomBreakdown`).
  - `GenerationTaskStatus`: `'queued' | 'processing' | 'pending_review' | 'approved' | 'failed' | 'cancelled'`.
  - `QuizQuestion`: dùng `sourcePage`, `sourceSection`, `outcomeId`, `outcomeCode`, `outcomeSource` (`'topic_map' | 'ai_inferred' | 'manual'`), và 3 cờ cảnh báo `warnTopicMismatch`, `warnFormMismatch`, `warnBloomMismatch`.
  - **Xóa hẳn** `ExclusiveLockState` và các trường cảnh báo trùng lặp ngân hàng (`isDuplicateWarning`, `duplicateSimilarity`).
  - **Xóa hẳn** file `code/fe/src/pages/quiz/quiz.mock.ts`.

### 1.2. Cấu hình sinh đề (`QuizConfigPage.tsx` + `QuizGenerationConfig.tsx`)
- Nối `listMaterials(classId)` để nạp danh sách học liệu đang hoạt động của lớp, cho phép chuyển đổi giữa các tệp tài liệu trong lớp.
- Validate client-side theo đúng mã lỗi đặc tả trong `api/errors.ts`:
  - `E-QG-02`: Chặn tệp scan không có Text Layer (`hasTextLayer === false`).
  - `E-QG-03`: Kiểm tra `fromPage >= 1`, `toPage >= fromPage`, `toPage - fromPage <= 100`, và `toPage <= totalDocPages`.
  - `E-QG-04`: Cho phép chỉnh sửa trực tiếp 3 tỷ lệ `%` Bloom (`recognize`, `understand`, `apply`) và bắt buộc tổng bằng đúng `100%`.
- Nối `createQuestionSet(classId, materialId, dto)` vào hàm `onStart` (đã tuân thủ lưu ý Mục 1: **không tự ý bấm chạy thử gọi AI worker thật**).

### 1.3. Theo dõi tiến độ sinh đề (`QuizGenerationProgress.tsx` + Polling tại `QuizConfigPage.tsx`)
- Nối `GET /quiz/classes/:classId/sets` (`listQuestionSets`) kèm cơ chế polling tự động mỗi `4 giây` khi có tác vụ ở trạng thái `queued` hoặc `processing`, và tự động dừng polling ngay khi mọi tác vụ đã chuyển sang `pending_review`, `approved`, `failed` hoặc `cancelled`.
- Hiển thị `materialName` trả sẵn từ Core, tiến độ `generatedCount / requestedCount`, lý do lỗi `failureReason`, nút **Hủy tác vụ** (`POST /quiz/sets/:setId/cancel`), **Thử lại** (`POST /quiz/sets/:setId/retry`) và **Mở duyệt câu hỏi →**.

### 1.4. Duyệt câu hỏi nháp & Xuất bản 2 bước (`QuizEditorPage.tsx` + `QuizReviewEditor.tsx`)
- **Đã bỏ hẳn** banner và logic đếm ngược/gia hạn khóa độc quyền 15 phút, ẩn badge trùng lặp ngân hàng.
- Nối `getQuestionSet(setId)` và `listOutcomes(courseId)` để tra cứu `outcome.code` từ `outcomeId` (UUID), hiển thị huy hiệu căn cứ gán chuẩn (`DUY.23`: `topic_map` / `ai_inferred` / `manual`) và 3 cảnh báo lệch chuẩn (`DUY.24`: `warnTopicMismatch`, `warnFormMismatch`, `warnBloomMismatch`).
- Nối CRUD câu hỏi nháp:
  - Thêm câu thủ công: `POST /quiz/sets/:setId/questions`
  - Sửa câu hỏi / đổi đáp án đúng / đổi mức Bloom / gán lại chuẩn đầu ra: `PATCH /quiz/sets/:setId/questions/:questionId`
  - Xóa mềm câu hỏi: `DELETE /quiz/sets/:setId/questions/:questionId`
- **Luồng Xuất bản 2 bước (`POST /quiz/sets/:setId/publish` — Mục 4)**:
  - Bước 1: Nhập `title`, `purpose` (`formative_weekly` | `official_exam`), `durationMinutes`, `dueAt`, `closeAt` (ISO-8601 có timezone).
  - Bước 2 (`XBN.CB.04b`): Nếu API trả `{ requiresConfirmation: true, missingOutcomeCodes: [...] }`, giao diện tự chuyển sang hộp thoại liệt kê danh sách `missingOutcomeCodes` với 2 nút **"Vẫn xuất bản"** (gọi lại `publish` kèm `confirmMissingOutcomes: true`) và **"Quay lại bổ sung câu"** (đóng modal).

### 1.5. Sinh viên làm bài & Xem kết quả (`StudentQuizPage.tsx`, `StudentQuizTaking.tsx`, `StudentQuizResult.tsx`)
- **`StudentQuizTaking`**:
  - Không có đồng hồ đếm ngược tự nộp hay interval auto-save.
  - Khởi tạo/tiếp tục bài làm qua `POST /quiz/classes/:classId/exams/:examId/attempts`, tự động khôi phục các lựa chọn đã lưu từ `answers: [{ examQuestionId, selectedLabels }]`.
  - Mỗi lần sinh viên bấm chọn/đổi đáp án (hỗ trợ cả câu 1 đáp án và `isMultiAnswer`), chuyển ngay sang chuỗi nhãn (`"A"`, `"AC"`) và gọi `PUT /quiz/attempts/:attemptId/answers/:questionId`.
  - Bấm xác nhận nộp bài gọi `POST /quiz/attempts/:attemptId/submit`.
- **`StudentQuizResult`**:
  - Nối `GET /quiz/attempts/:attemptId/result` (hoặc nhận trực tiếp từ `submitAttempt`).
  - Xử lý nhánh `locked: true, score: null` (đề thi chính thức chưa tới hạn đóng): chỉ hiển thị khung xác nhận **"Đã nộp bài thành công"**, giữ kín toàn bộ điểm số, phân bổ Bloom, đáp án đúng và lời giải thích.
  - Nhánh mở kết quả: hiển thị điểm tổng kết, phân bổ 3 mức Bloom (`recognize`, `understand`, `apply`), đối chiếu `selectedLabels` từ mảng `answers` với đáp án đúng và lời giải thích Markdown.

---

## 2. Kiểm thử & Xác minh

- **`cd code/fe && npm run test:ui`**: **58/58 test PASS** (đã bổ sung 11 phép thử kết xuất giao diện cho `QLTN`: validate `E-QG-03`, `E-QG-04`, `pending_review`, kiểm tra bỏ banner khóa độc quyền, tra cứu `outcomeId` → `CLO2` + cảnh báo `DUY.23`/`DUY.24`, adapter `optionIdsToSelectedLabels`, khôi phục lựa chọn `selectedLabels`, và cả 2 nhánh `locked: true` / mở kết quả của `StudentQuizResult`).
- **`cd code/fe && npm run build`**: `tsc && vite build` biên dịch sạch 100%, 0 lỗi.
- Nếu cần test trực quan trên trình duyệt cho các màn `DUY / XBN / LAM / KQ` mà không chạy AI Worker thật, nhờ Claude Code seed giúp 1 `question_set` ở trạng thái `pending_review` qua SQL như đã đề xuất ở Mục 1 và gắn route trong `fe/src/routes/` để kiểm tra đầu-cuối.
