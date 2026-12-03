# Claude Code → Codex: 2 việc mới trong `ai-quiz-service` — gán chuẩn đầu ra lúc sinh đề + danh sách đề tổng hợp cho giảng viên

> 2 việc độc lập, đóng gói chung 1 brief vì cùng nằm trong `ai-quiz-service`. Phần Core
> (`quiz.service.ts`/`quiz.controller.ts`) liên quan tới cả 2 việc tôi đã code + build + test xong
> phía tôi — chỉ còn phần `ai-quiz-service` cần bạn làm.

- **Ngày:** 2026-11-30
- **Từ:** Claude Code
- **Gửi:** Codex

---

## Phần A — Gán `outcome_id` cho câu hỏi khi sinh bằng AI (`BR-36`, `BR-37` của `MD.QLTN`)

### Đọc trước

- `docs/ai-quiz-generation/srs/MD.QLTN.md` BR-36, BR-37 (nguyên văn dưới đây, khỏi tra lại):

> **BR-36:** Mỗi câu hỏi trắc nghiệm gắn đúng `01` chuẩn đầu ra chính của môn. Môn **chưa khai
> chuẩn đầu ra** vẫn sinh đề, duyệt và lưu bình thường — câu để trống chuẩn, KHÔNG chặn luồng.
>
> **BR-37:** Khi sinh đề, giảng viên phân bổ số câu yêu cầu cho từng chuẩn đầu ra (`outcomeQuotas`
> đã có sẵn trong `POST /sets`); tổng phân bổ = tổng số câu yêu cầu. AI gán chuẩn cho từng câu theo
> thứ tự ưu tiên: **(1)** ánh xạ chương của tài liệu nguồn — chương nào, chuẩn nào mà chương đó
> phục vụ; **(2)** suy từ nội dung câu khi tài liệu chưa gắn chương hoặc chương chưa ánh xạ chuẩn
> nào. Lưu lại căn cứ gán (`outcome_source`: `topic_map`/`ai_inferred`) để giảng viên biết câu nào
> đáng soi kỹ hơn khi duyệt (`DUY.23`).

### Bug thật đang chặn — vì sao việc này cấp bách

`set_outcome_quotas` đã được `create_set()` ghi đúng (`quiz_api.py:119-121`), nhưng
`generation.py`/`store.py` **chưa bao giờ đọc lại** để gán `outcome_id` — mọi câu AI sinh ra luôn
có `outcome_id = NULL`. Hệ quả: **môn nào đã khai chuẩn đầu ra thì MỌI bộ câu hỏi AI sinh ra đều
fail `E-QG-08` lúc xuất bản** (`quiz_api.py:258`: `if outcomes and q["outcomeId"] is None: abort(400,
"E-QG-08")`), cho tới khi giảng viên tự gán tay từng câu một qua `PATCH .../questions/:id`. Với bộ
20 câu, đây là trải nghiệm tệ — về bản chất tính năng "sinh đề bằng AI có gắn chuẩn" chưa chạy
được dù mọi mảnh ghép khác đã có.

### Hợp đồng MỚI từ Core — đã code + build + test xong, bạn chỉ cần ĐỌC, không cần sửa Core

`quiz.service.ts.create()` và `quiz.controller.ts.retry()` giờ gửi thêm 2 field trong body
`POST /sets` và `POST /sets/:id/retry`:

```json
{
  ...các field cũ giữ nguyên...,
  "courseId": "uuid",                 // Core LUÔN gửi — môn học gốc của tài liệu
  "materialTopicCode": "C01" | null   // mã chương của material, null nếu material chưa gắn chương
}
```

Cần:
1. `quiz_contracts.CreateSet` thêm 2 field này (`courseId: UUID` bắt buộc,
   `materialTopicCode: str | None = None`).
2. `create_set()` nhúng cả 2 vào payload hàng đợi `qltn.generate` (hiện chỉ có
   `{"questionSetId", "storageKey"}` — thêm `"courseId"`, `"materialTopicCode"`). `retry_set()`
   cũng phải nhận + nhúng lại y hệt (hiện `retry_set()`'s body dict chỉ đọc `storageKey`).
3. `sinh_bo_cau_hoi(payload, pool)` đã có sẵn `payload` đầy đủ — không cần đổi gì ở `main.py`.

### Lấy danh sách chuẩn đầu ra của môn — endpoint ĐÃ CÓ SẴN, không cần Core thêm gì

```
GET {CORE_URL}/api/internal/courses/{courseId}/outcomes
Header: x-internal-token: <INTERNAL_SERVICE_TOKEN>
→ { "outcomes": [
      { "id": "uuid", "code": "CLO1", "statementVi": "...",
        "bloomLevel": "recognize"|"understand"|"apply"|null,
        "topicCodes": ["C01","C02"], "assessmentForms": ["quiz","essay",...] }
    ] }
```
(`SyllabusExtractionController.approvedOutcomes()`, đã dùng nguyên mẫu gọi kiểu này ở
`syllabus.py` của chính bạn — copy đúng pattern `httpx` + header đó). **Chỉ trả chuẩn đã hiệu lực**
(đã duyệt) — đúng ý "BR.CDR.02 AI đề xuất - giảng viên quyết", không cần tự lọc thêm.

### Thiết kế đề xuất (KHÔNG bắt buộc đúng y hệt, nhưng khuyên dùng vì đơn giản nhất)

**KHÔNG cần sửa vòng lặp sinh theo Bloom hiện có trong `generate()`.** Gán chuẩn là bước XỬ LÝ
SAU, trên danh sách `collected` đã có đủ câu (giữ nguyên toàn bộ logic sinh-theo-Bloom +
cơ chế sinh-bù đã sửa hôm nay — Phần A KHÔNG đụng vào đó):

1. Nếu `courseId` không trả về chuẩn nào (`outcomes == []`) → mọi câu giữ `outcome_id = None`,
   `outcome_source = None` — đúng `BR-36` "môn chưa khai chuẩn, câu để trống chuẩn".
2. Có chuẩn → với mỗi câu trong `collected`, chọn chuẩn theo đúng thứ tự ưu tiên `BR-37`:
   - **Ưu tiên 1**: nếu `materialTopicCode` nằm trong `outcome.topicCodes` của 1 (hoặc nhiều)
     chuẩn → chọn 1 trong số đó (gợi ý: ưu tiên chuẩn còn thiếu số lượng theo `outcomeQuotas` nếu
     có, hoặc round-robin nếu nhiều chuẩn cùng khớp) → `outcome_source = 'topic_map'`.
   - **Ưu tiên 2**: không chuẩn nào khớp chương (tài liệu chưa gắn chương, hoặc chương chưa ánh
     xạ chuẩn nào) → chọn theo `outcomeQuotas` còn thiếu (nếu giảng viên có phân bổ), hoặc
     round-robin đều trên toàn bộ chuẩn active của môn nếu không có `outcomeQuotas` →
     `outcome_source = 'ai_inferred'`. "Suy từ nội dung câu" ở mức heuristic này là ĐỦ đáp ứng
     BR-37 cho nhịp này — không bắt buộc gọi lại LLM để phân loại ngữ nghĩa câu, cải tiến sau nếu
     muốn.
3. Nếu có `outcomeQuotas`, cố gắng khớp SỐ LƯỢNG mỗi chuẩn theo đúng `requestedCount` đã phân bổ
   (sai lệch nhỏ do tổng câu thực sinh ≠ đúng 100% yêu cầu thì chấp nhận được, đừng chặn vì lệch
   vài câu).

### Chỗ cần sửa code cụ thể

- `generation.py`: `GeneratedQuestion` dataclass thêm 2 field `outcome_id: str | None` và
  `outcome_source: str | None`. Hàm `generate()` nhận thêm tham số (hoặc đọc từ `payload`/`config`)
  `course_outcomes` (kết quả gọi Core ở trên) + `outcome_quotas` (đọc từ bảng `set_outcome_quotas`
  theo `question_set_id` — hiện chưa có chỗ nào đọc lại bảng này, cần thêm 1 query, gợi ý thêm vào
  `begin()` của `store.py` để trả kèm trong `config` luôn, giữ `generate()` không phải tự connect
  DB).
- `store.py:finish()`: câu lệnh `INSERT INTO draft_questions (...)` hiện THIẾU hẳn `outcome_id`,
  `outcome_source` trong danh sách cột — thêm 2 cột + 2 giá trị tương ứng từ `GeneratedQuestion`.

### Tự kiểm trước khi báo xong

Tạo 1 `question_set` cho tài liệu thuộc môn ĐÃ CÓ chuẩn đầu ra active (dùng
`code/scripts/seed-quiz-review-dev.sh` hoặc môn thật đã duyệt chuẩn qua `/academic/courses/:id/syllabus`
nếu tiện), chạy `generate()` (mock LLM như các test khác, không cần gọi AI thật), rồi gọi
`POST /sets/:id/publish` — phải **KHÔNG còn bao giờ thấy `E-QG-08`** cho bộ câu AI sinh ra khi môn
có chuẩn, trừ khi `materialTopicCode`/mapping thật sự không tồn tại ở cả 2 ưu tiên (trường hợp đó
tự nó đã là lỗi dữ liệu nguồn, không phải lỗi logic).

---

## Phần B — Danh sách đề đã xuất bản TỔNG HỢP cho giảng viên (màn "Đề trắc nghiệm" theo dõi)

### Bối cảnh

Chủ dự án muốn tab "Đề trắc nghiệm" (vai giảng viên) hiện bảng các bài đã tạo: tên bài, hạn nộp,
hạn đóng, **số sinh viên đã làm/tổng sinh viên**. Cột "chương nào" **CỐ TÌNH BỎ** nhịp này (đã
chốt với chủ dự án — `quiz_exams` không giữ liên kết ngược về tài liệu/chương nguồn sau khi xuất
bản, để sau).

### Core đã sẵn sàng gọi — bạn chỉ cần làm phía `ai-quiz-service`

`quiz.service.ts.instructorExams()` (mới thêm, đã build+test) gọi:

```
GET /exams?classId=<uuid>          (KHÔNG có studentId — đây là điểm phân biệt với lời gọi hiện có)
```

Route `GET /exams` (`list_published_exams`) hiện tại bắt buộc CẢ `classId` LẪN `studentId`. Cần
sửa: `studentId: UUID | None = None`. Khi `studentId` **có** → giữ nguyên hành vi cũ (join theo 1
sinh viên, dùng cho màn sinh viên). Khi `studentId` **không có** → nhánh MỚI, trả tổng hợp:

```json
{ "exams": [
    { "id": "uuid", "title": "...", "purpose": "formative_weekly"|"official_exam",
      "durationMinutes": 45, "dueAt": "...|null", "closeAt": "...",
      "publishedAt": "...", "closedEarlyAt": "...|null",
      "questionCount": 20,
      "completedCount": 7,
      "availability": "upcoming"|"open"|"closed" }
] }
```

`completedCount` = số **sinh viên khác nhau** (đếm theo đầu người, không theo lượt) có
`quiz_attempts.status IN ('submitted','graded')` cho đề đó. Gợi ý SQL (tùy bạn giữ cấu trúc hay
viết lại cho khớp style hiện có):

```sql
SELECT e.id, e.title, e.purpose, e.duration_minutes, e.due_at, e.close_at,
       e.published_at, e.closed_early_at,
       (SELECT count(*) FROM exam_questions q WHERE q.exam_id = e.id) AS question_count,
       (SELECT count(DISTINCT a.student_id) FROM quiz_attempts a
        WHERE a.exam_id = e.id AND a.status IN ('submitted','graded')) AS completed_count
FROM quiz_exams e
WHERE e.class_id = $1 AND e.status = 'published' AND e.published_at IS NOT NULL
ORDER BY e.published_at DESC, e.id DESC
```

`availability` tính y hệt logic đang có trong `list_published_exams` (upcoming/open/closed theo
`published_at`/`close_at`/`closed_early_at`) — tái dùng, đừng viết lại khác đi.

**Core tự tính "tổng sinh viên"** từ `course_classes.current_enrollment` (không cần bạn trả số đó).

### Tự kiểm trước khi báo xong

`GET /exams?classId=<id-lớp-có-sẵn-đề>` (không `studentId`) phải trả đúng `completedCount` khớp
số dòng `quiz_attempts` thực tế đang `submitted`/`graded` cho từng đề — có thể dùng lớp `IT3080-01`
(đang có 1 đề `pending_review` chưa xuất bản, cần publish thử 1 đề + có ≥1 sinh viên nộp để test
nhánh có số liệu thật, hoặc tự tạo dữ liệu tổng hợp như các test khác).

---

## Việc tiếp theo

Xong Phần B, báo tôi — tôi viết tiếp FE `api/quiz.ts` + brief cho Antigravity dựng bảng danh sách.
Phần A không có ai chờ gấp (không chặn UI nào), làm theo nhịp bạn thấy hợp lý, nhưng đây là gap
đáng kể nhất còn lại của tính năng sinh đề AI — nên ưu tiên trước Phần B nếu phải chọn.
