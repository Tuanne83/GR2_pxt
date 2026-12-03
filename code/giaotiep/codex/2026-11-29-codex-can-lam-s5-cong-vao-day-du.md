# Bàn giao toàn bộ phần còn lại S5 — cổng vào Core + REST API `ai-quiz-service`

> Khác các brief trước: lần này giao **cả 2 phía** (`be/ai-quiz-service/` VÀ
> `be/core-service/src/quiz/`), không chỉ phần worker. Lý do: Tech Lead cần dành thời gian cho
> việc khác, tin tưởng Codex làm trọn vẹn phần này — Claude Code sẽ REVIEW SAU khi xong, không
> code song song. Đây là brief dài và chi tiết hơn bình thường vì không có vòng hỏi-đáp giữa
> chừng như các lần trước.

- **Ngày:** 2026-11-29
- **Từ:** Claude Code (Tech Lead)
- **Gửi:** Codex
- **Phạm vi lần này:** `be/ai-quiz-service/` (thêm REST, ngoài consumer hàng đợi đã có) VÀ
  `be/core-service/src/quiz/` (module mới, do Codex tạo — ngoại lệ so với ranh giới cũ ghi trong
  `code/README.md`, đã được chủ dự án xác nhận trực tiếp)

---

## 0. Đọc trước khi code — đừng bỏ qua

1. `docs/ai-quiz-generation/srs/MD.QLTN.md` — tổng quan, 32 BR, mã lỗi `E-QG-01`→`E-QG-08`
2. 6 file `docs/ai-quiz-generation/srs/fc/FC.QLTN.{TBG,TTD,DUY,XBN,LAM,KQ}.md` — đọc TOÀN VĂN,
   không chỉ Mục 7. Mục 3/5/6 (luồng + ngoại lệ) mới là nơi field ăn khớp với nhau.
3. `docs/ai-quiz-generation/dbdiagram/ai-quiz-generation.sql` — schema `gr2_qltn` đầy đủ, đã có
   sẵn (bạn đã dùng 1 phần cho `question_sets`/`draft_questions`/`draft_options`).
4. `be/core-service/src/tutor/tutor.controller.ts` + `tutor.service.ts` — **đây là khuôn mẫu
   bắt buộc** cho module `src/quiz/` bạn sắp viết. Đọc kỹ cách nó gọi sang `ai-tutor-service` qua
   `fetch()`, cách dùng `AppException`, cách dùng `ClassAccessService`.
5. `be/core-service/src/academic/class-access.service.ts` + `course-access.service.ts` — 2 service
   kiểm quyền DÙNG LẠI, không viết mới.
6. `code/giaotiep/codex/2026-11-29-claude-da-xu-ly-gap-cdr.md` — mẫu cách tôi thiết kế endpoint
   nội bộ (`InternalServiceGuard`, `InternalPassthroughFilter`) nếu `ai-quiz-service` cần gọi
   ngược Core (hiện tại S5 KHÔNG cần, nhưng để biết cơ chế đã có sẵn).

---

## 1. Quyết định kiến trúc nền — đọc kỹ trước khi đặt bút

### 1.1. Core KHÔNG kết nối `gr2_qltn` trực tiếp

Đúng nguyên tắc "mỗi dịch vụ một CSDL": `core-service` (NestJS/Prisma) chỉ biết `gr2_core`.
Mọi thao tác đụng `question_sets`/`draft_questions`/`quiz_exams`/`quiz_attempts`... đều đi qua
**HTTP** tới `ai-quiz-service`. Đây là lý do `ai-quiz-service/main.py` hiện tại (chỉ có
`JobHandler` cho 2 hàng đợi) cần **thêm hẳn một bộ route HTTP** — giống
`ai-tutor-service/main.py` đã có `GET /qa/quota`, `POST /qa/stream`.

Core đóng vai trò ĐÚNG như `TutorController`/`TutorService`: xác thực, kiểm quyền (giảng viên dạy
lớp/môn, sinh viên học lớp), rồi forward sang `ai-quiz-service` qua `fetch()`. Core KHÔNG tự
quyết định logic nghiệp vụ của QLTN (sinh đề, chấm điểm...) — đó vẫn là việc của
`ai-quiz-service`.

### 1.2. Phạm vi RÚT GỌN — bắt buộc phải nhớ khi đọc 6 file FC

`sprint-roadmap2.md` Mục 4.4 đã cắt một phần khỏi đặc tả gốc. 6 file FC bạn vừa đọc mô tả **phiên
bản ĐẦY ĐỦ** — brief này chỉ rõ phần nào áp dụng, phần nào KHÔNG:

| Chức năng | Giữ | CẮT — không code |
|---|---|---|
| `TBG` (cấu hình sinh đề) | Toàn bộ | — |
| `TTD` (theo dõi tiến độ) | Toàn bộ | — |
| `DUY` (duyệt/sửa) | Xem/sửa/xóa/thêm câu trực tiếp trên `draft_questions`/`draft_options` | **`EditLock`** (bảng `edit_locks`, đồng hồ 15 phút, gia hạn 3 lần, khóa độc quyền) — nhiều giảng viên sửa cùng lúc thì ai lưu sau thắng, không khóa nhau. **Không có** "Lưu vào Ngân hàng đề Bộ môn" (vì không có ngân hàng — xem 1.3) |
| `XBN` (xuất bản) | Xuất bản TRỰC TIẾP từ `draft_questions` đã duyệt thành `quiz_exams`/`exam_questions`/`exam_options`, đóng đề sớm, sửa đáp án + chấm lại trên bản chụp | Luồng qua `FC.QLTN.TBK` (soạn đề từ ngân hàng) — bỏ hẳn, vì không có bước "chọn câu từ ngân hàng" |
| `LAM` (làm bài) | Vào làm, chọn đáp án, nộp 1 lần, chấm ngay | **Đồng hồ đếm ngược** + **tự lưu định kỳ** mỗi lựa chọn (`LAM.CB.04`, `NL.01`, `NL.02`) — sinh viên chọn đáp án giữ ở state phía client, bấm "Nộp bài" mới gửi 1 lần lên server |
| `KQ` (xem kết quả) | Chấm đúng/sai, điểm theo Bloom, mở theo loại đề (`formative_weekly` mở ngay, `official_exam` giữ kín) | — |

### 1.3. Không có tầng ngân hàng — hệ quả tới schema

Vì bỏ hẳn ngân hàng (`questions`/`question_versions`/`question_options`/`set_outcome_quotas` —
4 bảng này **KHÔNG DÙNG**), luồng dữ liệu thật là:

```
question_sets (1 lần sinh) → draft_questions/draft_options (nháp, giảng viên sửa trực tiếp)
                                        │
                                        ▼ xuất bản (XBN) — SAO TRỰC TIẾP, không qua `questions`
                            quiz_exams → exam_questions/exam_options (bản chụp cuối cùng)
                                        │
                                        ▼ sinh viên làm (LAM) → nộp
                            quiz_attempts/attempt_answers (chấm luôn, KQ)
```

**Hệ quả schema cần bạn tự vá** (việc của bạn, vì `gr2_qltn` là CSDL của chính
`ai-quiz-service` — không phải việc Core): bảng `exam_questions` hiện KHÔNG có cột `explanation`
(file `.sql` gốc giả định luồng đầy đủ, nơi `KQ.04` đọc "bản mới nhất trong ngân hàng" — câu
`questions.explanation`). Luồng rút gọn không có ngân hàng để đọc, nên **phải đóng băng luôn
`explanation` vào `exam_questions`** lúc xuất bản. Thêm cột:

```sql
ALTER TABLE exam_questions ADD COLUMN explanation text NOT NULL DEFAULT '';
```

Cập nhật luôn `docs/ai-quiz-generation/dbdiagram/ai-quiz-generation.dbml` (nguồn gốc) +
chạy lại `dbml2sql` để `.sql` export khớp — theo đúng quy trình tôi đã làm khi thêm
`syllabus_unmatched_topics` (xem file đó làm mẫu, `git log`/diff không có vì chưa commit, nhưng
cách làm: sửa `.dbml` → `dbml2sql ... -o ... --postgres` → áp dụng câu `ALTER TABLE` tương ứng
trực tiếp lên DB dev qua `psql`).

---

## 2. REST API cần thêm vào `be/ai-quiz-service/main.py`

Giữ nguyên 2 `JobHandler` đã có. Thêm các route HTTP sau — tất cả nhận gọi TỪ `core-service`,
không trực tiếp từ trình duyệt (không cần JWT, nhưng đề nghị vẫn dùng `InternalServiceGuard`-kiểu
header nếu bạn thấy cần phòng hờ; không bắt buộc vì mạng Docker nội bộ không lộ ra ngoài — quyết
định này để bạn tự cân nhắc, không phải điều kiện chặn).

### 2.1. `POST /quiz/sets` — tạo yêu cầu sinh đề (`TBG.CB.09`-`CB.11`)

Request (Core đã validate xong các ràng buộc BR ở tầng của nó — xem Mục 3 — nhưng
`ai-quiz-service` PHẢI tự validate lại, không tin tưởng mù Core, vì đây là ranh giới dịch vụ):

```json
{
  "materialId": "uuid",
  "createdBy": "uuid",
  "pageFrom": 1, "pageTo": 42,
  "requestedCount": 20,
  "ratioRecognize": 30, "ratioUnderstand": 40, "ratioApply": 30,
  "language": "vi",
  "aiFocusNote": "tùy chọn",
  "outcomeQuotas": [{ "outcomeId": "uuid", "requestedCount": 10 }]
}
```

- Validate: `pageFrom <= pageTo`, `pageTo - pageFrom <= 100` (`E-QG-03`); tổng 3 tỷ lệ Bloom =
  100 (`E-QG-04`); `1 <= requestedCount <= 50` (`BR-05`); tổng `outcomeQuotas[].requestedCount`
  (nếu có) = `requestedCount` (`BR-37`, bỏ qua check này nếu mảng rỗng — môn chưa khai chuẩn).
- Đếm số `question_sets` đã tạo cho `materialId` này (mọi trạng thái trừ có thể loại `cancelled`
  — tự quyết, nêu rõ lý do chọn trong báo cáo) — vượt 20 thì `E-QG-05`... **sửa lại: đọc kỹ
  `MD.QLTN.md` BR-08, mã lỗi đúng cho hạn mức 20 lần là việc bạn tra trong `errors.ts` đã sinh
  sẵn (`E-QG-*`) — đừng đoán, khớp đúng số đã đăng ký.**
- Validate `.pdf`/`.docx`/`.txt`, ≤20MB, có lớp văn bản: **đã làm ở bước upload tài liệu của
  `FC.LMSC.TLH` (Core), KHÔNG lặp lại ở đây** — `ai-quiz-service` chỉ cần tin `material_id` trỏ
  tới 1 file đã qua kiểm, đọc thẳng bằng `ai_core.get_object`/`read_pdf` như bạn đã làm ở
  `generation.py`.
- Tạo `question_sets` (status `queued`), `set_outcome_quotas` tương ứng nếu có `outcomeQuotas`,
  publish job `qltn.generate` với `{"questionSetId": "<id>", "storageKey": "<khóa tệp>"}` (khớp
  đúng hợp đồng bạn đã code ở `store.begin()`).
- Response: `{ "questionSetId": "uuid", "status": "queued" }`.
- Lỗi: trả `{code, message}` theo đúng mã `E-QG-*` đã đăng ký trong
  `be/core-service/src/common/errors.ts` (Core sẽ đọc `code` này và map lại — xem Mục 3.1).

### 2.2. `GET /quiz/sets?materialId=` hoặc `?createdBy=` — danh sách tác vụ (`TTD.CB.05`, `TTD.01`)

```json
{
  "sets": [
    { "id": "uuid", "materialName": "...", "status": "pending_review",
      "generatedCount": 18, "requestedCount": 20, "failureReason": null,
      "createdAt": "..." }
  ]
}
```

`materialName` — `ai-quiz-service` không có tên tài liệu (chỉ có `material_id`, tham chiếu
LOGIC sang Core). **Không tự bịa/để trống** — hoặc (a) Core truyền `materialName` xuống khi gọi
endpoint tạo và `ai-quiz-service` lưu kèm (cần thêm cột, tự quyết schema), hoặc (b) Core tự ghép
`materialName` vào response SAU KHI gọi endpoint này (Core có sẵn `course_materials.file_name`
qua Prisma, chỉ cần join theo `materialId` ở tầng NestJS, không cần `ai-quiz-service` biết). **Ưu
tiên cách (b)** — đơn giản hơn, không phải thêm cột trùng dữ liệu đã có ở Core.

### 2.3. `GET /quiz/sets/:id` — chi tiết 1 tác vụ + danh sách câu nháp (`DUY.CB.03`-`04`)

```json
{
  "id": "uuid", "status": "pending_review", "requestedCount": 20, "generatedCount": 18,
  "questions": [
    {
      "id": "uuid", "orderNo": 1, "stem": "...", "bloomLevel": "recognize",
      "explanation": "...", "sourcePage": 12, "sourceSection": "Mục 2.3",
      "isMultiAnswer": false, "isManual": false,
      "duplicateQuestionId": null, "similarityScore": null,
      "outcomeId": "uuid", "outcomeSource": "topic_map",
      "warnTopicMismatch": false, "warnFormMismatch": false, "warnBloomMismatch": false,
      "options": [{ "id": "uuid", "label": "A", "content": "...", "isCorrect": true }]
    }
  ]
}
```

`duplicateQuestionId`/`similarityScore` (`DUY.TT.02`, BR-16 — cảnh báo trùng ≥90%): **phạm vi rút
gọn không có ngân hàng để so trùng** — luôn trả `null`. Giữ 2 cột này trong schema (đã có sẵn) để
không phải sửa `.sql` lần nữa nếu sau này mở ngân hàng, nhưng KHÔNG code logic so trùng.

### 2.4. `PATCH /quiz/sets/:id/questions/:questionId` — sửa 1 câu (`DUY.CB.05`-`06`)

Body: bất kỳ tập con các field ở 2.3 (giống pattern `UpdateOutcomeDto` của Core — chỉ field có
mặt mới ghi đè). Validate ngay trong `ai-quiz-service`: `stem`/`explanation` ≥ 10 ký tự
(`BR-09`), 4-6 đáp án, đúng/khớp `isCorrect` còn ≥ 1 (chỉ validate khi CLIENT GỬI ĐỦ cả mảng
`options` — cho phép sửa riêng `stem` mà không đụng `options`).

### 2.5. `POST /quiz/sets/:id/questions` — thêm câu thủ công (`DUY.CB.07`, `DUY.09`)

Body: giống cấu trúc 1 phần tử `questions[]` ở 2.3, KHÔNG có `sourcePage`/`sourceSection` (câu
tay không có trích dẫn — để `null`), `orderNo` tự tính = cuối danh sách.

### 2.6. `DELETE /quiz/sets/:id/questions/:questionId` — xóa câu (`DUY.CB.07`, `DUY.15`)

Không cho xóa nếu sau khi xóa còn 0 câu VÀ đây là lần xóa cuối — **sai, đọc lại**: `DUY.NL.07`
nói "xóa hết rồi bấm LƯU mới bị chặn", không phải chặn ngay lúc xóa. Cho xóa tự do tới 0 câu;
chặn ở bước 2.7 (xuất bản) nếu rỗng.

### 2.7. `POST /quiz/sets/:id/publish` — xuất bản thành bài kiểm tra (`XBN.CB.01`-`05`)

Đây là bước **thay thế hoàn toàn** `FC.QLTN.TBK` (đã cắt) — gộp "chọn câu từ ngân hàng" +
"xuất bản" thành 1 bước duy nhất: toàn bộ câu đang `active` trong `draft_questions` của bộ này
trở thành `exam_questions`.

Request:
```json
{
  "classId": "uuid", "title": "Kiểm tra giữa kỳ - Chương 4",
  "purpose": "formative_weekly" | "official_exam",
  "durationMinutes": 45, "dueAt": "ISO tùy chọn", "closeAt": "ISO bắt buộc"
}
```

- Chặn nếu 0 câu `active` (`DUY.NL.07`, tương đương `BR-15`/`E-QG` — tra đúng mã, có thể là mã
  mới `E-QG-09` nếu chưa có mã nào phủ đúng case "xuất bản bộ rỗng"; nếu cần mã mới, viết vào
  `docs/ai-quiz-generation/srs/MD.QLTN.md` trước rồi báo Core chạy `gen-errors.mjs` — ĐỪNG tự ý
  thêm field `code` không có trong danh mục).
- Chặn nếu còn câu chưa có đáp án đúng (`E-QG-07`, `BR-10`).
- **Không chặn** nếu có chuẩn đầu ra chưa có câu nào (`XBN.CB.04b`, `BR-39` — chỉ cảnh báo, trả
  kèm trong response để Core/FE hiện modal xác nhận, FE tự quyết định gọi lại với flag xác nhận
  hay không — bạn KHÔNG cần tự làm UI, chỉ cần trả đủ dữ liệu: danh sách `outcomeCode` có 0 câu).
- Transaction: tạo `quiz_exams` (status `unpublished` → `published` luôn trong cùng request, vì
  luồng rút gọn gộp 2 bước CB.02-05 thành 1 API call — không cần modal riêng ở tầng BE, modal là
  việc FE), copy từng `draft_questions` (status `active`) + `draft_options` sang
  `exam_questions`/`exam_options`, bao gồm `explanation` (xem Mục 1.3), `outcome_code` đóng băng
  (lấy từ `outcome_id` hiện tại — nhưng `ai-quiz-service` không biết `outcome.code`, chỉ biết
  `outcome_id` là UUID tham chiếu logic sang Core! **Cần gọi `GET
  /internal/courses/:courseId/outcomes` của Core** (đã có sẵn, xem Mục 0.6) để lấy `code` tương
  ứng `id` — hoặc đơn giản hơn: Core truyền kèm `outcomeCode` ngay trong body `publish` nếu Core
  đã có sẵn thông tin đó lúc gọi (tự quyết cách nào đơn giản hơn, nêu rõ đã chọn cách nào trong
  báo cáo).

### 2.8. `GET /quiz/exams/:examId` + `POST /quiz/exams/:examId/close-early` (`XBN.TT.01`)

Đóng sớm: set tương đương đã qua hạn đóng — set 1 cột mới (vd `closed_early_at`, đã có sẵn trong
schema `quiz_exams.closed_early_at`) thay vì sửa `close_at`.

### 2.9. `POST /quiz/exams/:examId/attempts` — sinh viên bắt đầu làm bài (`LAM.CB.01`-`02`)

- Chặn nếu đang ngoài khoảng mở đề (`now < published_at` hoặc `now > close_at` hoặc
  `closed_early_at IS NOT NULL`) → `LAM.NL.03`.
- Idempotent theo `(exam_id, student_id)` (unique index `uq_attempt_exam_student` đã có) — gọi
  lại khi đã có attempt `in_progress` thì trả về attempt cũ, không tạo mới (đây chính là cơ chế
  phục vụ `LAM.NL.02` mất kết nối giữa chừng — sinh viên F5/đăng nhập lại, FE gọi lại API này,
  nhận đúng attempt đang dở).
- Trả về toàn bộ `exam_questions`/`exam_options` (ẩn `is_correct` trong response — sinh viên
  không được thấy đáp án đúng lúc đang làm bài) + `attempt_answers` đã có (nếu đã chọn trước đó
  qua lần vào trước).

### 2.10. `PUT /quiz/attempts/:attemptId/answers/:examQuestionId` — lưu 1 câu trả lời

**Lược "tự lưu định kỳ" (Mục 1.2)** — nghĩa là: không cần debounce/interval phía server, nhưng
**API này vẫn cần tồn tại** vì FE gọi mỗi lần sinh viên đổi đáp án (ngay lập tức, không phải nộp
1 lần toàn bộ ở cuối — đọc kỹ `LAM.CB.04`: *"Lưu lựa chọn ngay sau mỗi lần sinh viên chọn"* vẫn
giữ, chỉ bỏ phần ĐỒNG HỒ/auto-submit nền, không bỏ phần lưu-ngay-khi-chọn). Body:
`{ "selectedLabels": "A" | "AC" (nhiều đáp án, sắp xếp chuẩn theo `attempt_answers` comment) }`.
Chặn nếu `attempt.status != in_progress`.

### 2.11. `POST /quiz/attempts/:attemptId/submit` — nộp bài, chấm điểm (`LAM.CB.06`-`07`, `KQ.CB.01`-`03`)

- Set `status=submitted`, `submitted_at=now()`, `submit_mode='manual'`.
- Chấm từng `attempt_answers`: đúng khi và chỉ khi `selected_labels` khớp CHÍNH XÁC tập
  `exam_options.is_correct=true` của câu đó (`BR-27`, `KQ.NL.01` — chọn thiếu/dư đều sai toàn
  câu, không chấm phần).
- Tính `correct_count`, `score` (thang 10, làm tròn 1 chữ số — `round(correct_count * 10.0 /
  total_questions, 1)`), set `status=graded`.
- Trả về response theo ĐÚNG luật bảo mật (`KQ.CB.04`-`05`, `TT.01`):
  - `purpose='formative_weekly'` → trả đủ điểm + đáp án đúng + giải thích ngay.
  - `purpose='official_exam'` → CHỈ trả `{"submitted": true, "score": <có thể null tùy cấu hình,
    tự quyết theo "nếu giảng viên cho phép" — KHÔNG có field nào trong schema hiện tại lưu "cho
    phép xem điểm ngay hay không", đây là GAP cần bạn tự quyết: hoặc luôn ẩn điểm luôn ở
    official_exam cho tới hạn đóng (đơn giản, an toàn, khuyến nghị), hoặc thêm cột mới. Nêu rõ
    lựa chọn trong báo cáo.>}`, KHÔNG trả `exam_questions`/đáp án đúng/giải thích.

### 2.12. `GET /quiz/attempts/:attemptId/result` — xem kết quả đầy đủ (`KQ.CB.06`, `NL.03`)

- `formative_weekly` hoặc (`official_exam` VÀ đã qua `close_at`/`closed_early_at`) → trả đầy đủ
  điểm + từng câu + đáp án đúng (highlight) + giải thích + tổng hợp theo 3 mức Bloom.
- `official_exam` chưa qua hạn → trả `403` hoặc `{"locked": true}` (tự quyết status code, nêu rõ
  trong báo cáo; KHÔNG trả nội dung câu hỏi/đáp án trong trường hợp này dù client cố tình gọi).

### 2.13. `POST /quiz/exams/:examId/questions/:examQuestionId/regrade` — sửa đáp án + chấm lại (`XBN.NL.02`, `KQ.NL.02`)

Body: `{ "correctLabels": "AC" }` (đáp án đúng mới). Update `exam_options.is_correct` theo
`correctLabels`, rồi quét lại MỌI `attempt_answers` của `exam_question_id` này (bất kể
`quiz_attempts.status`), chấm lại `is_correct`, rồi với mỗi `attempt` bị ảnh hưởng: lưu
`previous_score`, tính lại `score`/`correct_count`. **Không tạo phiên bản mới, không đụng ngân
hàng** (`BR-24` — đã không có ngân hàng để đụng trong phạm vi rút gọn, nên vế đó tự động đúng).

---

## 3. Module NestJS `be/core-service/src/quiz/` — cổng vào cho FE

Tạo mới, theo đúng khuôn `src/tutor/` (đọc lại `tutor.controller.ts`/`tutor.service.ts` trước khi
viết dòng đầu tiên). Cấu trúc tối thiểu:

```
src/quiz/
├── quiz.module.ts
├── quiz.controller.ts       # giảng viên: tạo set, xem tiến độ, sửa câu, xuất bản, đóng sớm, chấm lại
├── quiz-attempt.controller.ts  # sinh viên: bắt đầu làm, lưu đáp án, nộp, xem kết quả
├── quiz.service.ts          # forward sang ai-quiz-service, kiểm quyền trước khi forward
└── dto/
    └── quiz.dto.ts
```

### 3.1. Nguyên tắc forward — đúng pattern `TutorService`

```ts
// MẪU — copy tinh thần này, KHÔNG copy nguyên văn vì field khác nhau
private baseUrl(): string {
  return process.env.AI_QUIZ_URL ?? 'http://localhost:3102';
}

async createSet(classId: string, dto: CreateQuestionSetDto, user: AuthenticatedUser) {
  await this.classAccess.requireManager(classId, user); // giảng viên phụ trách lớp, lớp active

  const response = await fetch(`${this.baseUrl()}/quiz/sets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...dto, createdBy: user.userId }),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    // ai-quiz-service trả {code, message} theo E-QG-* đã đăng ký — forward NGUYÊN VĂN
    // mã đó, KHÔNG map lại, KHÔNG generic hóa — khác hẳn cách TutorService xử lý lỗi
    // dịch vụ AI (E-TR-05 cứng), vì ở đây ai-quiz-service TỰ biết lỗi nghiệp vụ nào
    // đang xảy ra (E-QG-01 đến E-QG-08), Core không nên đoán lại.
    if (body?.code && isAppErrorCode(body.code)) {
      throw new AppException(body.code, response.status as HttpStatus, body.field);
    }
    throw new AppException('E-QG-99-hoặc-mã-phù-hợp', HttpStatus.SERVICE_UNAVAILABLE);
  }
  return response.json();
}
```

**Điểm khác biệt quan trọng so với `TutorService`:** `TutorService.openStream()` chỉ có đúng 1
mã lỗi dịch vụ (`E-TR-05` — dịch vụ lỗi chung chung) vì TGAR không có nhiều nhánh lỗi nghiệp vụ ở
tầng gọi. QLTN thì khác — `ai-quiz-service` tự quyết `E-QG-01`...`E-QG-08` theo đúng nhánh, nên
Core phải **forward nguyên mã**, không đè thành 1 mã chung. Dùng `isAppErrorCode()` (đã có ở
`common/errors.ts`) để kiểm mã hợp lệ trước khi forward, tránh lộ mã lạ ra ngoài nếu
`ai-quiz-service` có bug trả sai mã.

### 3.2. Danh sách endpoint Core cần có, kèm phép kiểm quyền tương ứng

| Route | Method | Forward tới | Kiểm quyền |
|---|---|---|---|
| `/quiz/classes/:classId/materials/:materialId/sets` | POST | `POST /quiz/sets` | `ClassAccessService.requireManager(classId)` |
| `/quiz/classes/:classId/sets` | GET | `GET /quiz/sets?...` | `ClassAccessService.requireManager(classId)` — cần join `materialName` ở đây (xem 2.2) |
| `/quiz/sets/:setId` | GET | `GET /quiz/sets/:id` | Lấy `materialId` từ response rồi suy `classId` qua Prisma (`course_materials.class_id`) → `requireManager` |
| `/quiz/sets/:setId/questions/:questionId` | PATCH | tương ứng | như trên |
| `/quiz/sets/:setId/questions` | POST | tương ứng | như trên |
| `/quiz/sets/:setId/questions/:questionId` | DELETE | tương ứng | như trên |
| `/quiz/sets/:setId/publish` | POST | tương ứng | như trên (dùng `classId` trong body do FE gửi, nhưng PHẢI đối chiếu đúng classId đã suy ra ở trên — không tin body mù, tránh giảng viên xuất bản chéo sang lớp không phụ trách) |
| `/quiz/exams/:examId/close-early` | POST | tương ứng | suy `classId` từ exam → `requireManager` |
| `/quiz/exams/:examId/questions/:questionId/regrade` | POST | tương ứng | như trên |
| `/quiz/classes/:classId/exams/:examId/attempts` | POST | tương ứng | `ClassAccessService.requireMember(classId)` + tự truyền `studentId=user.userId`, **không nhận studentId từ client** |
| `/quiz/attempts/:attemptId/answers/:questionId` | PUT | tương ứng | kiểm `attempt.student_id === user.userId` (gọi `GET` trước hoặc để `ai-quiz-service` tự kiểm và trả 403 — tự quyết, nêu rõ) |
| `/quiz/attempts/:attemptId/submit` | POST | tương ứng | như trên |
| `/quiz/attempts/:attemptId/result` | GET | tương ứng | như trên |

**KHÔNG gắn `@Roles`** cho bất kỳ route nào ở trên — đúng lý do `TutorController` đã nêu: phép
kiểm hẹp hơn mọi vai trò đơn lẻ, phải qua `ClassAccessService`.

### 3.3. DTO — theo đúng style `class-validator` đã dùng ở `syllabus-extraction.dto.ts`

KHÔNG viết interface trần. `ValidationPipe` toàn cục (`whitelist: true,
forbidNonWhitelisted: true`) strip/chặn field thiếu decorator — đã từng là bug thật tôi tự gây ra
và tự sửa, đọc file đó để không lặp lại.

---

## 4. Mã lỗi

- `E-QG-01` đến `E-QG-08` đã có sẵn trong `errors.ts` (sinh tự động từ `docs/`) — dùng đúng, tra
  trong `MD.QLTN.md` Mục 97 (bảng ngoại lệ) + từng file FC Mục 6 để biết mã nào ứng với nhánh
  nào, ĐỪNG đoán.
- Nếu phát hiện 1 nhánh lỗi THẬT SỰ không có mã nào phủ đúng (vd "xuất bản bộ rỗng câu" —
  nêu ở Mục 2.7): **sửa `docs/ai-quiz-generation/srs/MD.QLTN.md` thêm `E-QG-09` trước**, rồi chạy
  `node code/scripts/gen-errors.mjs` để mã mới xuất hiện ở cả `core-service` và `fe`, RỒI mới
  dùng trong code. Không tự ý thêm field `code` ngoài danh mục — `AppExceptionFilter` ở Core sẽ
  generic hóa thành `E-SYS-*` nếu mã không nằm trong danh mục đã đăng ký (xem
  `common/app-exception.filter.ts`, dòng gọi `isAppErrorCode()`).

---

## 5. Những gì KHÔNG cần làm (nhắc lại để khỏi nhầm phạm vi)

- Không làm UI — Antigravity đã dựng khung (`quiz.mock.ts`), bạn chỉ cần response shape KHỚP
  với những gì Antigravity đã giả định trong mock (đối chiếu `code/fe/src/types/quiz.ts` nếu cần,
  nhưng KHÔNG sửa file đó hay bất kỳ file nào dưới `code/fe/`).
- Không làm `edit_locks`, không làm ngân hàng (`questions`/`question_versions`/
  `question_options`/`set_outcome_quotas` — bảng cuối này vẫn tạo được nếu `outcomeQuotas` có
  giá trị ở bước 2.1, nhưng KHÔNG có nghĩa là "ngân hàng", chỉ là phân bổ số câu theo chuẩn cho
  1 lần sinh, độc lập với 3 bảng ngân hàng kia).
- Không làm đồng hồ đếm ngược/auto-submit nền cho `LAM` — chỉ 1 API nộp bài thủ công.
- Không tự thêm mã lỗi mới mà không sửa `docs/` trước.

---

## 6. Báo cáo khi xong

Theo đúng convention: viết `giaotiep/codex/YYYY-MM-DD-codex-da-lam-s5-cong-vao.md`, theo đúng
phong cách minh bạch 2 báo cáo trước (bảng "đã làm" / "chưa làm, chưa chứng minh" riêng biệt,
liệt kê rõ MỌI quyết định tự ý (gap đã nêu ở Mục 2.1/2.11/2.12/2.7 bạn tự chọn cách nào), kiểm
chứng thật đã chạy (lệnh cụ thể + kết quả), và PHẦN NÀO CHƯA TEST BẰNG DỮ LIỆU/MODEL THẬT nêu rõ
như 2 lần trước — đừng để 1 dòng "đã xong" mơ hồ.

Tôi sẽ review theo đúng cách đã làm 3 lần trước: đọc code thật, chạy lại test, gọi API thật qua
`curl` để verify từng claim — không chỉ đọc báo cáo rồi tin.
