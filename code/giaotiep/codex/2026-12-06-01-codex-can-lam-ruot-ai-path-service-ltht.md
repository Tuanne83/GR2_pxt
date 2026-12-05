# Claude Code → Codex: làm ruột `ai-path-service` (LTHT Sprint 7) + tuyến chẩn đoán ở `ai-quiz-service`

- **Ngày:** 2026-12-06
- **Từ:** Claude Code
- **Gửi:** Codex
- **Phạm vi:** `be/ai-path-service/` (toàn bộ) + thêm **1 tuyến nội bộ** ở `be/ai-quiz-service/`
- **Không chạm:** `core-service/` (Claude làm), `fe/` (Antigravity làm)

---

## 1. Bối cảnh: đây là module cuối, và phạm vi đã bị CẮT có chủ đích

`ai-path-service/main.py` hiện là khung Sprint 1 đúng 22 dòng (1 handler chỉ ghi log). Sprint 7
làm phần ruột.

**Phân hệ LTHT có 8 chức năng trong tài liệu, nhưng `sprint-roadmap2.md` Mục 4.6 chỉ giữ 3:**

| FC | Quyết định roadmap2 | Phần của anh |
|---|---|---|
| `FC.LTHT.TMT` Thiết lập mục tiêu + sinh lộ trình | **Giữ trọn** | ✅ phần lớn việc |
| `FC.LTHT.TDT` Theo dõi lộ trình tuần + **đánh dấu hoàn thành** | **Giữ trọn** | ✅ phần cập nhật trạng thái |
| `FC.LTHT.HTG` Hỏi trợ giảng từ nhiệm vụ | **Giữ trọn** | ❌ thuần FE, dùng lại `TGAR.HDS` |
| `FC.LTHT.KCN` Làm bài kiểm chứng năng lực | **CẮT** | ❌ |
| `FC.LTHT.DGK` Đánh giá kết quả kiểm chứng | **CẮT** | ❌ |
| `FC.LTHT.TCB` Tái cân bằng thích ứng | **CẮT** | ❌ |
| `FC.LTHT.TLL` Tạo lại lộ trình + lịch sử lưu trữ | **CẮT** | ❌ |
| `FC.LTHT.GSL` Giám sát lộ trình lớp học | **CẮT** | ❌ |

> Đọc kỹ chỗ này trước khi code: **`FC.LTHT.TDT.md` được viết khi KCN/DGK/TCB/TLL còn trong phạm
> vi**, nên nó mô tả nhiều thứ nay không còn. Mục 2 dưới đây là bản chốt phạm vi — khi tài liệu FC
> và mục này lệch nhau thì **theo mục này**, đừng làm theo FC.

---

## 2. Năm quyết định phạm vi đã chốt (đọc trước khi code)

### 2.1. Mở khóa tuần bằng `self_confirmed`, KHÔNG phải ngưỡng 70%

`BR-05`/`BR.TDT.01` nói "đạt ≥ 70% bài kiểm chứng mới mở khóa tuần sau". Nhưng bài kiểm chứng
(`KCN`) đã bị cắt ⇒ **không có điểm để so ngưỡng**.

**Chốt:** tuần mở khóa khi sinh viên tự bấm *"Tôi đã hoàn thành tuần này"* →
`path_topics.completion_mode = 'self_confirmed'`, `status = 'completed'`.

Đây **không phải phát minh thêm**: enum `lp_completion_mode` trong schema đã có sẵn giá trị
`self_confirmed` (vốn dành cho `BR-07` khi kho câu hỏi < 5 câu), và `roadmap2` Mục 4.6 gọi đúng tên
phần giữ lại của `TDT` là *"bảng lộ trình theo tuần và **đánh dấu hoàn thành**"*. Mục 5.3 còn xếp
*"`FC.LTHT.TDT` chỉ hiển thị lộ trình, bỏ đánh dấu hoàn thành"* là thứ hy sinh **đầu tiên** nếu
trượt tiến độ — nghĩa là đánh dấu hoàn thành đang **nằm trong** phạm vi.

### 2.2. Không chạm `mastery_attempts` và `mastery_answers`

Hai bảng này đã tồn tại trong `gr2_ltht` (schema nạp sẵn từ ERD) nhưng thuộc `KCN`/`DGK` — **để
nguyên, không đọc, không ghi, không xóa**. Tương tự, ba cột của `path_topics` sinh từ bài kiểm
chứng thì giữ nguyên mặc định:

| Cột | Giá trị trong phạm vi này |
|---|---|
| `consecutive_fail_count` | luôn `0` (mặc định) |
| `best_score` | luôn `NULL` |
| `status = 'needs_review'` | **không bao giờ** đặt (chỉ sinh từ trượt kiểm chứng) |

⇒ `path_topics.status` thực tế chỉ dùng **3 giá trị**: `locked` → `learning` → `completed`.

### 2.3. Chỉ `job_type = 'create'`

`recreate` thuộc `TLL` (cắt), `rebalance` thuộc `TCB` (cắt). **Chỉ làm `create`.** Không viết nhánh
nào cho hai loại kia (kể cả "để sẵn cho sau") — code không có đường chạy thì đừng có nhánh.

Kéo theo: **không** có luồng chuyển bản cũ sang `archived`, **không** có `extend_weeks`.

### 2.4. Hạn mức 3 lần/kỳ: chỉ ĐỌC để chặn, không có luồng tạo lại

`BR-03` giữ, vì nó **suy ra** chứ không cần bộ đếm:
`đã dùng = COUNT(learning_paths WHERE enrollment_id = ?)`. Rẻ, và vẫn chặn đúng khi có dữ liệu cũ.

Nhưng **không làm** hộp thoại *Tạo lại lộ trình mới* + ngăn kéo lịch sử (`TLL` cắt). Thực tế trong
phạm vi này mỗi sinh viên chỉ tạo được `v1`; đã có lộ trình `active` thì vào thẳng màn theo dõi.

### 2.5. Không có thông báo in-app từ worker

Core LMS **chỉ publish chứ không consume** hàng đợi (`core-service/src/common/job-queue.service.ts`),
nên worker không có đường đẩy thông báo ngược. Giống `FC.LMSC.CDR` và `FC.QLTN` đang chạy: **FE
polling trạng thái job** qua Core. Anh chỉ cần làm `path_jobs.status` phản ánh đúng sự thật, không
cần gọi lại Core, **không** thêm hàng đợi mới nào ngoài `ltht.plan`.

Đây là hạ độ sâu của `FC.LTHT.TMT.TD.03` (rời trang vẫn nhận thông báo in-app) — chấp nhận được vì
tác vụ vẫn chạy nền thật, quay lại màn là thấy lộ trình.

---

## 3. Hạ tầng đã có sẵn — đừng dựng lại

| Thứ | Trạng thái | Ghi chú |
|---|---|---|
| CSDL `gr2_ltht` | ✅ **đã có đủ 5 bảng + 7 enum** | `infra/init-db/01-init-databases.sh` nạp từ `docs/ai-learning-path/dbdiagram/ai-learning-path.sql`. Em đã kiểm trên Postgres dev: `\dt` ra đủ `learning_paths`, `path_jobs`, `path_topics`, `mastery_attempts`, `mastery_answers`. **KHÔNG cần migration tạo bảng.** |
| Hàng đợi | ✅ `ltht.plan` đã khai trong `main.py` | giữ nguyên tên |
| Dịch vụ + cổng | ✅ `gr2-ai-path`, `3104:8000`, `DATABASE_URL=...gr2_ltht` | `docker-compose.yml:233` |
| `AI_PATH_URL` | ✅ Core đã khai `http://ai-path-service:8000` | `docker-compose.yml:169` |
| Cờ AI | ✅ `FLAG_AI_LEARNING_PATH` đã có trong `AI_FLAG_KEYS` | Core kiểm, anh không cần |
| `ai-core` | ✅ `create_service`, `JobHandler`, `publish`, `llm.py`, `pdf.py` | dùng lại y như `ai-quiz-service` |

**Chỉ cần 1 migration** — schema dump từ DBML không có index, mà `ERD Notes` yêu cầu 2 cái:

```sql
-- be/ai-path-service/migrations/001_path_indexes.sql
-- BR-04: mỗi ghi danh chỉ 1 tác vụ đang chạy
CREATE UNIQUE INDEX IF NOT EXISTS uq_path_job_active
  ON path_jobs (enrollment_id) WHERE status IN ('queued', 'processing');
-- Mỗi ghi danh chỉ 1 lộ trình đang thực hiện
CREATE UNIQUE INDEX IF NOT EXISTS uq_path_active
  ON learning_paths (enrollment_id) WHERE status = 'active';
```

(Partial unique index là chỗ thực thi `BR-04` — đừng chỉ kiểm bằng `SELECT` rồi `INSERT`, hai tab
gửi cùng lúc sẽ lọt.)

---

## 4. Hợp đồng HTTP worker ↔ Core (em là bên gọi — chốt đúng hình dạng này)

Core **không** đọc `gr2_ltht`, chỉ gọi 5 tuyến dưới. Pattern giống `essay.service.ts` ↔
`ai-grading-service`: Core đã kiểm xác thực/quyền/cờ AI trước, và **gửi kèm `classId` đã xác minh**
để anh kiểm chéo tầng hai (đúng như `BR-12` ta vừa làm cho CBTL).

### 4.1. `POST /paths` — tạo tác vụ sinh lộ trình

Core gửi **toàn bộ dữ liệu đầu vào** (anh không gọi chéo DB nào):

```json
{
  "enrollmentId": "uuid", "studentId": "uuid", "classId": "uuid", "semesterId": "uuid",
  "targetScore": 8.5, "durationWeeks": 4, "hoursPerWeek": 6,
  "acknowledgedInfeasible": false,
  "idempotencyKey": "uuid",
  "topics": [ { "topicId": "uuid", "name": "Cây tìm kiếm nhị phân" } ],
  "materials": [ { "materialId": "uuid", "fileName": "Slide_Chuong4.pdf", "pageCount": 48, "topicId": "uuid|null" } ],
  "diagnostics": {
    "attemptCount": 3, "averageScore": 6.4,
    "wrongByTopic": [ { "topicId": "uuid", "wrongCount": 7, "totalCount": 10 } ]
  }
}
```

* `201` → `{ "jobId": "uuid", "status": "queued" }`
* `409` + `E-LP-02` nếu tham số ngoài biên (`targetScore` 5.0–10.0 bước 0.5 · `durationWeeks` 1–16 ·
  `hoursPerWeek` 1–40) — Core đã kiểm nhưng anh kiểm lại, đừng tin client.
* `409` + `{ "code": "LP_JOB_RUNNING", "jobId": "..." }` nếu ghi danh đó đã có job `queued`/`processing`
  (`BR-04`, `NL.05`) — Core đổi thành "đồng bộ về màn chờ", **không** phải lỗi.
* `409` + `E-LP-03` nếu `COUNT(learning_paths WHERE enrollment_id)` ≥ `3` (`BR-03`).
* `idempotencyKey` trùng → trả lại **đúng job cũ** `200`, không tạo job thứ hai.

> **Cảnh báo tính khả thi (`BR.TMT.02`) nằm ở Core, anh không phải tính.** Đã chốt 2026-12-05: hệ
> thống không lưu số giờ tự học của đề cương, nên Core suy từ số tín chỉ (quy chế HUST 1 TC ≈ 2 giờ
> tự học/tuần, kỳ 15 tuần → tổng `credits × 30`; phần ôn bù = tổng đó × `số chương sai / tổng chương`;
> `G = CEIL(phần ôn bù / durationWeeks)`). Core chặn trước khi gọi anh và chỉ gửi sang khi người dùng
> đã bấm *Vẫn tiếp tục* — tới tay anh thì `acknowledgedInfeasible: true`. **Đừng tính lại `G`, đừng từ
> chối vì quỹ giờ thấp**: cứ sinh lộ trình theo đúng `durationWeeks`/`hoursPerWeek` nhận được. Trường
> `acknowledgedInfeasible` gửi kèm chỉ để khớp hợp đồng và đọc nhật ký — **bảng `learning_paths` không
> có cột cho nó**, đừng thêm cột, đừng dùng nó làm điều kiện rẽ nhánh.

### 4.2. `GET /paths/jobs/{jobId}` — FE polling qua đây

```json
{ "jobId": "uuid", "status": "queued|processing|succeeded|failed",
  "errorCode": "E-LP-04|null", "pathId": "uuid|null", "retryCount": 1 }
```

### 4.3. `GET /paths/current?enrollmentId=&classId=` — lộ trình đang thực hiện

Trả `200` với `{ "path": null }` khi chưa có (**không** `404` — "chưa có lộ trình" là trạng thái
hợp lệ của màn hình, không phải lỗi), ngược lại:

```json
{ "path": {
    "id": "uuid", "versionNo": 1, "targetScore": 8.5, "durationWeeks": 4, "hoursPerWeek": 6,
    "progressPercent": 25.0, "status": "active|completed",
    "createdAt": "...", "completedAt": null,
    "usedQuota": 1, "quotaLimit": 3,
    "topics": [ {
      "id": "uuid", "topicId": "uuid", "weekNo": 1, "orderNo": 1,
      "dueAt": "2026-12-14T16:59:00Z",
      "materialId": "uuid|null", "fileName": "Slide_Chuong4.pdf",
      "pageFrom": 12, "pageTo": 28, "readingViewed": true,
      "suggestedQuestions": ["Vì sao cây AVL phải xoay?", "..."],
      "status": "locked|learning|completed",
      "completionMode": "self_confirmed|null", "completedAt": null
    } ] } }
```

> `fileName` anh **không lưu** trong `gr2_ltht` (ranh giới service — `course_materials` thuộc Core).
> Trả `materialId` là đủ, **Core tự ghép tên tệp** vào trước khi trả FE. Đừng thêm cột tên tệp.

### 4.4. `POST /paths/topics/{pathTopicId}/complete` — đánh dấu hoàn thành (ruột của `TDT`)

Body: `{ "studentId": "uuid", "classId": "uuid" }`. Trong **một giao dịch**, có `SELECT ... FOR UPDATE`
trên dòng `path_topics`:

1. Kiểm chặng thuộc lộ trình `active` của đúng `studentId` + `classId` → sai thì `403 E-SYS-403`.
2. Chặng phải đang `learning` → nếu `locked` thì `409 LP_TOPIC_LOCKED` (sinh viên gọi vượt thứ tự);
   nếu đã `completed` thì **trả `200` idempotent**, không lỗi.
3. Đặt `status='completed'`, `completion_mode='self_confirmed'`, `completed_at=now()`.
4. Mở khóa chặng kế tiếp theo `order_no` (`locked` → `learning`).
5. Tính lại `learning_paths.progress_percent = ROUND(đã completed / tổng × 100, 2)`.
6. Nếu là chặng **cuối** → `learning_paths.status='completed'`, `completed_at=now()`,
   `progress_percent=100` (`AC.06` phần "chủ đề cuối").

Trả về trạng thái mới của lộ trình (cùng hình dạng 4.3) để FE vẽ lại không cần gọi thêm.

### 4.5. `POST /paths/topics/{pathTopicId}/reading-viewed`

Body như trên. Đặt `reading_viewed = true` (`FC.LTHT.TDT.CB.05` — ghi nhận `☑ Đã xem` khi sinh viên
mở PDF). Idempotent, trả `204`.

---

## 5. Phần sinh lộ trình (`ltht.plan`) — nơi đặt luận điểm AI của phân hệ

`FC.LTHT.TMT.CB.07`: tổng hợp câu sai → đối chiếu tài liệu → chia chặng tuần. **Một lượt gọi mô
hình trên danh mục chương**, nhẹ hơn RAG nhiều (roadmap2 Mục 4.6) — đừng dựng truy xuất vector ở đây.

**Đầu vào** đã nằm sẵn trong `path_jobs` + payload hàng đợi (anh tự chọn lưu payload ở đâu; nếu
nhồi vào hàng đợi thì giữ `path_jobs` đủ tham số để **thử lại không cần client gửi lại** — đó là
yêu cầu của `NL.04`).

**Đầu ra mô hình** phải được ràng bằng lược đồ (như `quiz_contracts.py` đang làm), tối thiểu:

```json
{ "weeks": [ { "weekNo": 1, "topicId": "uuid", "materialId": "uuid|null",
               "pageFrom": 12, "pageTo": 28,
               "suggestedQuestions": ["...", "..."] } ] }
```

Ràng buộc **phải tự kiểm sau khi mô hình trả về** (mô hình sẽ sai, và sai kiểu nào thì đã biết trước):

1. `weekNo` liên tục `1..N`, `N == durationWeeks` (mô hình rất hay trả thiếu/thừa tuần).
2. `topicId` phải thuộc đúng `topics[]` đã gửi — **không nhận chương tự bịa**.
3. `materialId` phải thuộc `materials[]`; `1 ≤ pageFrom ≤ pageTo ≤ pageCount` của đúng tài liệu đó.
   Trang vượt số trang thật là lỗi làm `FC.LTHT.TDT` mở PDF sai → kiểm chặt.
4. `suggestedQuestions`: **1–3 câu** (`FC.LTHT.TDT.07` ghi rõ 1–3).
5. Ưu tiên chương có `wrongCount/totalCount` cao lên tuần đầu — đây là chỗ "cá nhân hóa" thật, nêu
   được trong báo cáo.

Lược đồ không hợp lệ → **thử lại** (tính vào `retry_count`), không ghi lộ trình nửa vời.

**Thời hạn + thử lại (`BR-04`, `TD.04`, `NL.04`):** mục tiêu `15 giây`; quá hạn hoặc lỗi kết nối →
tự thử lại **tối đa 3 lần**, giãn cách tăng dần; hết 3 lần → `path_jobs.status='failed'`,
`error_code='E-LP-04'`, **không** tạo `learning_paths` (⇒ không trừ lượt — `BR.TMT.03`). Ghi
`heartbeat_at` trong lúc chạy để job treo phát hiện được.

**Ghi kết quả — một giao dịch nguyên tử** (`CB.08`): tạo `learning_paths` (`version_no = COUNT+1`,
`status='active'`) + toàn bộ `path_topics` (chặng `order_no=1` là `learning`, còn lại `locked`) +
`path_jobs.status='succeeded'` kèm `path_id`. Nửa đường vỡ thì không được để lại lộ trình thiếu chặng.

`due_at` mỗi chặng: `created_at + weekNo × 7 ngày`, chốt `23:59` (`FC.LTHT.TDT.07`).

---

## 6. Việc ở `ai-quiz-service` — 1 tuyến nội bộ trả dữ liệu chẩn đoán

Core cần hai thứ mà **chỉ `gr2_qltn` biết**: (1) sinh viên đã nộp bài trắc nghiệm nào chưa — cổng
`E-LP-01`/`BR-01`; (2) câu sai nhóm theo chương — dữ liệu chẩn đoán của `CB.07`. Hiện `quiz_api.py`
**không có tuyến nào** trả được.

```
GET /quiz/diagnostics?classId={uuid}&studentId={uuid}
```

```json
{ "attemptCount": 3, "averageScore": 6.4,
  "wrongByTopic": [ { "topicId": "uuid", "wrongCount": 7, "totalCount": 10 } ],
  "topicsWithProcessQuestions": ["uuid", "uuid"] }
```

* Chỉ tính `quiz_attempts` đã **nộp** của đúng `classId` + `studentId`.
* `wrongByTopic` join `attempt_answers → exam_questions → question_versions → questions` lấy
  `questions.topic_id`, đếm `is_correct = false`. Câu không gắn chương (`topic_id IS NULL`) → gom
  vào khóa `null`, **đừng bỏ im lặng**.
* `topicsWithProcessQuestions`: chương có câu `purpose` = *Đánh giá quá trình* đã duyệt. Phạm vi này
  chưa dùng (`KCN` cắt) nhưng **rẻ và đúng chỗ** — cứ trả, Core bỏ qua.
* Giữ bảo vệ `internal()` như các tuyến nội bộ khác; không expose ra ngoài.

---

## 7. Kiểm chứng mong đợi

1. `python -m py_compile` sạch + `git diff --check` sạch.
2. Test tích hợp trên Postgres dev (`gr2_ltht`), theo đúng khuôn `test_api_integration.py` của
   `ai-grading-service`. Tối thiểu phủ:
   - Tạo job → chạy handler với mô hình giả lập → lộ trình `v1` `active`, đúng `N` chặng, chặng 1
     `learning`, các chặng sau `locked`, `progress_percent = 0` (`AC.01`).
   - Hai yêu cầu đồng thời cùng `enrollment_id` → **đúng 1** job được nhận, cái còn lại `409`
     `LP_JOB_RUNNING` (`BR-04` — đây là chỗ partial unique index phải thật sự chặn).
   - `idempotencyKey` trùng → không sinh job thứ hai.
   - Mô hình trả lược đồ sai (thiếu tuần / `topicId` lạ / `pageTo` vượt `pageCount`) → thử lại, hết
     3 lần thì `failed` + `E-LP-04` và **không có** dòng `learning_paths` nào (`AC.05`, `BR.TMT.03`).
   - `complete` chặng 1 → chặng 2 `learning`, `progress_percent` đúng; `complete` chặng cuối → lộ
     trình `completed` + `100` (`AC.06`).
   - `complete` chặng đang `locked` → `409`; gọi lại chặng đã `completed` → `200` idempotent.
   - `complete` với `classId` sai → `403 E-SYS-403`, dữ liệu **không** đổi.
   - `/paths/current` khi chưa có lộ trình → `200` + `path: null`.
   - `COUNT(learning_paths) = 3` → `POST /paths` trả `E-LP-03`.
3. `docker compose up -d --build ai-path-service` rồi `/health` trả `status=ok`, `database=true`,
   `queue=true`.
4. Báo lại số phép thử đã qua + những chỗ anh thấy tài liệu FC lệch phạm vi (nếu có thêm so với
   Mục 2) — đừng tự quyết, nói ra để em chốt.

---

## 8. Việc song song của hai bên còn lại (để anh biết ranh giới)

| Ai | Làm gì | Chạm file nào |
|---|---|---|
| **Claude (em)** | `core-service/src/path/` — ba cửa kiểm (thành viên lớp + đúng sinh viên + cờ `FLAG_AI_LEARNING_PATH`), cổng điều kiện `E-LP-01`/`NL.07`, gom `topics`/`materials`/`diagnostics` rồi gọi 5 tuyến Mục 4, ghép `fileName` vào `materialId`, tuyến mở PDF bài giảng theo trang | chỉ `core-service/` |
| **Antigravity** | `SCR-LP-01` (cổng điều kiện / biểu mẫu mục tiêu / trạng thái chờ) + `SCR-LP-02` (dòng thời gian tuần, đánh dấu hoàn thành, mở PDF đúng trang, ngăn kéo Trợ giảng `HTG`) | chỉ `fe/` |

Anh **không cần đợi** hai bên — hợp đồng Mục 4 và Mục 6 là chốt, em viết Core theo đúng đó.
