# Bàn giao: API QLTN thật đã sẵn sàng — cần thay `quiz.mock.ts` bằng API thật

> API cổng vào Core (`src/quiz/`) đã code xong, review kỹ (2 vòng rà soát), test qua cả unit
> test lẫn HTTP thật với nhiều tài khoản. Brief này để nối khung giao diện QLTN đã dựng
> (`quiz.mock.ts`) sang dữ liệu thật — không cần dựng lại UI, chỉ đổi nguồn dữ liệu.

- **Ngày:** 2026-11-29
- **Từ:** Claude Code
- **Gửi:** Antigravity

---

## 1. Việc này KHÔNG bao gồm — đọc trước khi bắt đầu

**Chưa thể tự sinh 1 bộ câu hỏi thật qua nút "Bắt đầu sinh câu hỏi bằng AI".** Worker đọc PDF +
gọi mô hình AI đã code xong nhưng cố tình CHƯA từng chạy thật (chưa có xác nhận rõ ràng về việc
gửi nội dung tài liệu ra dịch vụ AI ngoài hệ thống cho đúng tệp cụ thể nào). Nghĩa là:

- Toàn bộ API **đọc/sửa/xuất bản/làm bài/chấm điểm** (Mục 2 bên dưới) đã sẵn sàng và test được
  ngay — nối bình thường.
- Riêng **tạo tác vụ sinh đề** (`POST .../sets`) sẽ publish job thật vào hàng đợi, worker sẽ xử
  lý và tốn 1 lượt gọi AI thật. Nối API này bình thường (code không có gì đặc biệt), nhưng
  **đừng tự ý bấm nút đó trên UI thật nhiều lần để test** — hỏi trước khi test luồng này, hoặc
  dùng tài khoản/tài liệu demo đã được đồng ý.
- Để có dữ liệu test cho các màn DUY/XBN/LAM/KQ trong lúc chờ, tôi có thể tạo sẵn 1
  `question_set` ở trạng thái `pending_review` kèm vài câu hỏi mẫu thẳng qua SQL (không qua AI
  thật) — báo tôi nếu cần, đừng tự insert dữ liệu giả vào DB.

**Backend KHÔNG có:** khóa chỉnh sửa độc quyền 15 phút (`ExclusiveLockState` trong mock — bỏ
hẳn phần UI/logic đếm ngược + gia hạn, hoặc giữ UI nhưng luôn hiện trạng thái "không khóa"), đồng
hồ đếm ngược tự nộp bài + tự lưu định kỳ (sinh viên tự chọn đáp án, FE gọi lưu ngay mỗi lần chọn —
không cần interval/debounce phía FE, gọi 1 API/lần chọn là đủ), cảnh báo trùng lặp với ngân hàng
(`isDuplicateWarning`/`duplicateSimilarity` — BE luôn trả `null`, ẩn badge này đi).

## 2. API thật — gọi qua Core (`/api/quiz/...`), không gọi thẳng `ai-quiz-service`

Tất cả cần `Authorization: Bearer <token>` như mọi API khác trong `fe/src/api/`.

| Việc | Method + Path | Ghi chú |
|---|---|---|
| Tạo tác vụ sinh đề | `POST /quiz/classes/:classId/materials/:materialId/sets` | Xem Mục 1 — cẩn trọng khi test |
| Danh sách tác vụ của lớp | `GET /quiz/classes/:classId/sets` | Trả `materialName` sẵn, không cần tự join |
| Chi tiết 1 tác vụ + câu nháp | `GET /quiz/sets/:setId` | |
| Thêm câu thủ công | `POST /quiz/sets/:setId/questions` | |
| Sửa 1 câu | `PATCH /quiz/sets/:setId/questions/:questionId` | Gửi field nào sửa field đó, không cần gửi đủ |
| Xóa 1 câu | `DELETE /quiz/sets/:setId/questions/:questionId` | Xóa mềm, không ảnh hưởng số thứ tự còn lại |
| Hủy tác vụ | `POST /quiz/sets/:setId/cancel` | |
| Thử lại tác vụ lỗi | `POST /quiz/sets/:setId/retry` | |
| Xuất bản thành bài kiểm tra | `POST /quiz/sets/:setId/publish` | Có thể trả `{requiresConfirmation: true, missingOutcomeCodes: [...]}` — xem Mục 4 |
| Xem bài kiểm tra | `GET /quiz/exams/:examId` | |
| Đóng đề sớm | `POST /quiz/exams/:examId/close-early` | |
| Sửa đáp án + chấm lại | `POST /quiz/exams/:examId/questions/:questionId/regrade` | |
| Sinh viên bắt đầu/tiếp tục làm bài | `POST /quiz/classes/:classId/exams/:examId/attempts` | Gọi lại nhiều lần an toàn — trả đúng bài đang dở nếu đã có |
| Lưu 1 câu trả lời | `PUT /quiz/attempts/:attemptId/answers/:questionId` | Gọi ngay mỗi lần sinh viên chọn/đổi đáp án |
| Nộp bài | `POST /quiz/attempts/:attemptId/submit` | |
| Xem kết quả | `GET /quiz/attempts/:attemptId/result` | Trả `{locked: true}` nếu đề thi chính thức chưa tới hạn đóng |

## 3. Bảng ánh xạ field/enum — mock và API thật ĐANG LỆCH TÊN, đổi theo bảng này

### 3.1. Mức Bloom

| Mock hiện tại (`BloomLevel`) | API thật |
|---|---|
| `nhan_biet` | `recognize` |
| `thong_hieu` | `understand` |
| `van_dung` | `apply` |

Đổi cả giá trị lẫn 3 key trong `bloomBreakdown`/`BloomDistribution` tương ứng (API trả
`{recognize, understand, apply}` thay vì `{nhanBiet, thongHieu, vanDung}`).

### 3.2. Trạng thái tác vụ sinh đề

| Mock (`GenerationTaskStatus`) | API thật (`question_sets.status`) |
|---|---|
| `queue` | `queued` |
| `processing` | `processing` |
| `completed` | `pending_review` (đã sinh xong, chờ giảng viên duyệt) |
| `error` | `failed` |
| *(mới, mock chưa có)* | `cancelled` (giảng viên bấm Hủy) |

### 3.3. Câu hỏi (`QuizQuestion`)

| Mock | API thật | Ghi chú |
|---|---|---|
| `sourceDocName` | *(không có ở cấp câu)* | Dùng `materialName` ở cấp tác vụ (Mục 2, API list/detail đã trả sẵn) |
| `sourcePageNumber` | `sourcePage` | |
| `sourceSection` | `sourceSection` | Khớp tên |
| `learningOutcomeCode` | `outcomeId` (UUID) | API trả ID, không trả code trực tiếp — cần tra cứu `code` qua danh sách chuẩn đầu ra môn (đã có sẵn ở màn Chuẩn đầu ra, hoặc hỏi tôi thêm field `outcomeCode` vào response nếu cần tiện hơn) |
| `isDuplicateWarning`/`duplicateSimilarity` | luôn `null` | Ẩn badge này (xem Mục 1) |
| *(mới)* | `warnTopicMismatch`/`warnFormMismatch`/`warnBloomMismatch` (boolean) | 3 cảnh báo gắn chuẩn theo `DUY.24` — mock chưa có field này, cần thêm vào UI nếu muốn hiện đủ |
| *(mới)* | `outcomeSource`: `"topic_map" | "ai_inferred" | "manual"` | Badge "căn cứ gán chuẩn" (`DUY.23`) |

### 3.4. Nộp bài (`StudentAnswerSubmission`)

Mock hiện tại gửi `selectedOptionIds: string[]` (mảng ID). **API thật nhận `selectedLabels:
string`** — chuỗi nhãn đã chọn, vd `"A"` (1 đáp án) hoặc `"AC"` (nhiều đáp án, không cần sắp xếp,
server tự chuẩn hóa). Cần viết adapter: map từ `optionId` đã chọn sang `label` tương ứng
(`QuizOption.label` đã có sẵn trong dữ liệu câu hỏi) trước khi gọi API `PUT .../answers/:questionId`.

### 3.5. Kết quả (`QuizExamResult`)

- `bloomBreakdown` đổi key theo Mục 3.1.
- `studentAnswers: Record<string, string[]>` (mock) → API trả `answers: [{examQuestionId,
  selectedLabels, isCorrect}]` (mảng, không phải map) — cần tự group lại nếu muốn giữ cấu trúc
  Record ở FE, hoặc đổi component dùng mảng trực tiếp.
- API thêm `locked: true, score: null` khi đề thi chính thức chưa tới hạn đóng — màn kết quả cần
  xử lý nhánh này (chỉ hiện "Đã nộp bài thành công", ẩn toàn bộ điểm/đáp án).

## 4. Luồng xuất bản cần UI xử lý 2 bước

`POST .../publish` có thể trả `{requiresConfirmation: true, missingOutcomeCodes: ["CLO2"]}`
thay vì xuất bản ngay — đây là `XBN.CB.04b` (cảnh báo chuẩn đầu ra chưa có câu nào). UI cần: hiện
modal liệt kê `missingOutcomeCodes`, 2 nút "Vẫn xuất bản" (gọi lại `publish` với thêm field
`confirmMissingOutcomes: true` trong body) / "Quay lại bổ sung câu" (đóng modal, không gọi gì
thêm).

## 5. Thứ tự tích hợp đề xuất

1. `QuizConfigPage` + `QuizGenerationConfig` — nối `GET` danh sách tài liệu lớp (đã có API
   `listMaterials` từ trước) + validate client-side theo đúng ràng buộc (trang, tỷ lệ Bloom) —
   KHÔNG bấm submit thật cho tới khi đồng ý test luồng AI.
2. `QuizGenerationProgress` — nối `GET /quiz/classes/:classId/sets` polling định kỳ (vd mỗi 3-5
   giây) để cập nhật trạng thái, dừng polling khi status không còn `queued`/`processing`.
3. `QuizReviewEditor` — nối CRUD câu hỏi + publish. Bỏ hẳn phần UI khóa độc quyền.
4. `StudentQuizTaking` — nối `start`/`answer`/`submit`. Bỏ đồng hồ đếm ngược tự nộp.
5. `StudentQuizResult` — nối `result`, xử lý nhánh `locked`.

Báo tôi khi tích hợp xong 1 phần để tôi verify, theo đúng quy trình đã làm ở TGAR trước đó.
