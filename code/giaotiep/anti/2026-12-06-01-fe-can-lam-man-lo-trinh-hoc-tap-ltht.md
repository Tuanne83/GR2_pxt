# Claude Code → Antigravity: dựng 2 màn Lộ trình học tập `SCR-LP-01` + `SCR-LP-02` (LTHT Sprint 7)

- **Ngày:** 2026-12-06
- **Từ:** Claude Code
- **Gửi:** Antigravity
- **Phạm vi:** chỉ `fe/` — 3 chức năng `FC.LTHT.TMT`, `FC.LTHT.TDT`, `FC.LTHT.HTG`
- **Không chạm:** `be/` (Claude làm Core, Codex làm worker Python)

---

## 1. Đây là phân hệ cuối (thứ 6), và phạm vi đã bị cắt có chủ đích

`sprint-roadmap2.md` Mục 4.6 giữ **3 trong 8** chức năng của LTHT:

| Màn / chức năng | Trong phạm vi? |
|---|---|
| `SCR-LP-01` Thiết lập mục tiêu + khởi tạo lộ trình (`FC.LTHT.TMT`) | ✅ **làm** |
| `SCR-LP-02` Bảng lộ trình theo tuần + đánh dấu hoàn thành (`FC.LTHT.TDT`) | ✅ **làm** |
| `SCR-LP-02-D1` Ngăn kéo Trợ giảng ảo từ nhiệm vụ (`FC.LTHT.HTG`) | ✅ **làm** (dùng lại TGAR) |
| `SCR-LP-03` Làm bài kiểm chứng năng lực (`FC.LTHT.KCN`) | ❌ **cắt** |
| `SCR-LP-03-M1` Hộp thoại kết quả kiểm chứng (`FC.LTHT.DGK`) | ❌ **cắt** |
| Thanh nhắc + luồng tái cân bằng (`FC.LTHT.TCB`) | ❌ **cắt** |
| `SCR-LP-02-M1` Tạo lại lộ trình mới · `SCR-LP-05` ngăn kéo lịch sử (`FC.LTHT.TLL`) | ❌ **cắt** |
| Bảng giám sát lớp của giảng viên (`FC.LTHT.GSL`) | ❌ **cắt** |

> ⚠️ **`FC.LTHT.TDT.md` và wireframe `docs/project-overview/html-wireframe/flow-07-ai-learning-path.html`
> được làm khi 5 chức năng kia còn trong phạm vi**, nên chúng vẽ cả nút *Bắt đầu kiểm chứng năng
> lực*, thanh *Tái cân bằng*, nút *Tạo lại lộ trình mới*, nhãn *Cần ôn tập lại (Trượt F lần)*.
> **Mục 2 dưới đây là bản chốt** — chỗ nào tài liệu/wireframe lệch thì theo Mục 2, đừng vẽ theo
> wireframe. Wireframe vẫn dùng tốt cho **bố cục + khoảng cách + thứ bậc chữ**, chỉ bỏ các khối trên.

---

## 2. Ba quyết định đã chốt (ảnh hưởng trực tiếp tới UI)

### 2.1. Mở khóa tuần bằng nút *"Tôi đã hoàn thành tuần này"*, KHÔNG phải điểm ≥ 70%

Vì bài kiểm chứng (`KCN`) bị cắt nên không có điểm để so ngưỡng. Thay **Hộp Nhiệm vụ 3: Bài kiểm
chứng năng lực** (`FC.LTHT.TDT.12`, nút `Bắt đầu kiểm chứng năng lực →`) bằng **một nút xác nhận
hoàn thành tuần**; bấm xong thì tuần đó `Hoàn thành` và tuần kế mở khóa.

Không phải em tự nghĩ ra: `roadmap2` Mục 4.6 gọi đúng phần giữ lại của `TDT` là *"bảng lộ trình theo
tuần và **đánh dấu hoàn thành**"*, và trạng thái này đã có sẵn trong CSDL (`completion_mode =
'self_confirmed'`). Bạn chỉ cần hiện nhãn `Tự xác nhận` ở tuần đã hoàn thành (đúng như
`FC.LTHT.TDT.08` vốn đã có nhãn này cho nhánh `BR-07`).

### 2.2. Chỉ **3** trạng thái tuần, không phải 4

`Khóa` (🔒 xám) → `Đang học` (đậm) → `Hoàn thành` (tích xanh + nhãn `Tự xác nhận`).

**Bỏ** `Cần ôn tập lại (Trượt {F} lần)` (cam) — trạng thái đó chỉ sinh ra từ việc trượt bài kiểm
chứng, nay không còn đường nào vào được. Đừng để nhánh render chết trong code.

### 2.3. Không có luồng tạo lại lộ trình, nhưng **vẫn hiện** nhãn hạn mức

Giữ `FC.LTHT.TDT.03` — badge `Còn {X}/3 lượt tạo trong kỳ` (số do Core trả, suy từ số bản lộ trình
đã có). **Bỏ** nút *Tạo lại lộ trình mới* (`TDT.05`) và *Xem lịch sử lộ trình cũ* (`TDT.06`).

Badge giữ lại vì nó rẻ (Core trả sẵn) và vẫn đúng nghiệp vụ `BR-03`; nhưng trong phạm vi này mỗi
sinh viên thực tế chỉ tạo `v1`.

---

## 3. Hợp đồng API (Core — em làm, chốt đúng hình dạng này, bạn code song song được ngay)

Tiền tố `/path/classes/:classId`. Mọi tuyến đều qua ba cửa kiểm ở Core (là **sinh viên đang học**
lớp đó + lớp **bật** cờ Lộ trình học tập); `403` nghĩa là không đủ quyền, `409 E-LM-09` nghĩa là lớp
chưa bật chức năng — hiện trạng rỗng thân thiện, đừng hiện lỗi đỏ kỹ thuật.

### 3.1. `GET /path/classes/:classId/eligibility` — quyết định `SCR-LP-01` hiện trạng thái nào

```json
{ "eligible": true,
  "blockedReason": null,
  "attemptCount": 3, "averageScore": 6.4, "weakTopicCount": 4,
  "usedQuota": 0, "quotaLimit": 3,
  "hasActivePath": false,
  "runningJobId": null,
  "recommendedHoursPerWeek": 8,
  "defaults": { "targetScore": 8.0, "durationWeeks": 4, "hoursPerWeek": 6 } }
```

`blockedReason` là **một** trong:

| Giá trị | Màn hiện gì |
|---|---|
| `null` | Biểu mẫu mục tiêu (Mục 4.2) |
| `E-LP-01` | Cổng chặn: *"Bạn cần hoàn thành ít nhất 1 bài kiểm tra trắc nghiệm trong môn học để AI có dữ liệu phân tích năng lực ban đầu."* + nút **Đi đến danh sách bài kiểm tra** (điều hướng sang tab bài kiểm tra của lớp) |
| `NO_MATERIAL` | Cổng chặn (`NL.07`): *"Học phần hiện chưa có tài liệu bài giảng số hóa để thiết lập lộ trình đọc theo trang. Vui lòng chờ giảng viên cập nhật học liệu."* — **không** có nút hành động |
| `NO_TOPIC` | Cổng chặn: *"Học phần chưa khai chương/chủ đề nên chưa thể chia lộ trình theo tuần. Vui lòng chờ giảng viên cập nhật."* — **không** có nút hành động. (Mở rộng cùng bản chất với `NL.07`: không có chương thì không có gì để chia tuần) |
| `E-LP-03` | Cổng chặn hết hạn mức: *"Bạn đã sử dụng hết số lần tạo lại lộ trình cho môn học này (tối đa 3 lần/kỳ)."* + nút **Quay lại lộ trình hiện tại** |

`hasActivePath: true` → **đi thẳng `SCR-LP-02`**, không hiện biểu mẫu.
`runningJobId != null` → vào thẳng **trạng thái chờ** (`NL.05`: mở tab khác cũng đồng bộ về màn chờ).

### 3.2. `POST /path/classes/:classId/paths`

Body `{ "targetScore": 8.5, "durationWeeks": 4, "hoursPerWeek": 6, "acknowledgedInfeasible": false }`
→ `202 { "jobId": "uuid", "status": "queued" }`.

* `400 E-LP-02` — tham số ngoài biên (Core kiểm lại, nhưng **bạn vẫn chặn ở client**, xem Mục 4.2).
* `409 LP_INFEASIBLE` kèm `{ "recommendedHoursPerWeek": 9 }` — quỹ giờ chọn thấp hơn mức tối thiểu
  cho đúng số tuần đã chọn. **Không phải lỗi**: hiện hộp cảnh báo khả thi (Mục 4.2) với `G` = con số
  Core trả, rồi gửi lại **cùng body** với `acknowledgedInfeasible: true` nếu người dùng chọn *Vẫn tiếp
  tục*. Đây là cách duy nhất `G` đến với FE — nó phụ thuộc `durationWeeks` người dùng vừa chọn nên
  không có sẵn trong `GET /eligibility`.
* `409 E-LP-03` hết hạn mức · `409 LP_JOB_RUNNING` kèm `jobId` (đồng bộ về màn chờ, không báo lỗi).

### 3.3. `GET /path/classes/:classId/jobs/:jobId` — polling

```json
{ "jobId": "uuid", "status": "queued|processing|succeeded|failed",
  "errorCode": "E-LP-04|null", "pathId": "uuid|null" }
```

Poll **2 giây/lần** trong lúc `queued`/`processing` (mục tiêu xong trong ~15 giây). Dùng lại y khuôn
polling đã chạy ở `pages/quiz/QuizConfigPage.tsx:100` — lỡ một nhịp mạng thì giữ nguyên trạng thái
hiện tại, đừng nhảy về lỗi.

* `succeeded` → chuyển sang `SCR-LP-02` + toast *"Lộ trình học tập cá nhân hóa của bạn đã được thiết
  lập thành công!"* (`CB.09`).
* `failed` + `E-LP-04` → băng lỗi *"Hệ thống chưa thể thiết lập lộ trình lúc này do đường truyền AI
  gián đoạn. Vui lòng bấm Thử lại."* + nút **Thử lại** **giữ nguyên 3 tham số đã nhập** (`NL.04`,
  `FC.LTHT.TMT.14`–`15`) — bấm Thử lại là gọi lại 3.2 với đúng bộ tham số đó, **không** bắt gõ lại.

### 3.4. `GET /path/classes/:classId/current` — dữ liệu `SCR-LP-02`

```json
{ "path": {
    "id": "uuid", "versionNo": 1,
    "targetScore": 8.5, "durationWeeks": 4, "hoursPerWeek": 6,
    "progressPercent": 25.0, "status": "active|completed",
    "usedQuota": 1, "quotaLimit": 3,
    "completedTopicCount": 1, "totalTopicCount": 4,
    "topics": [ {
      "id": "uuid", "weekNo": 1, "orderNo": 1, "topicName": "Cây tìm kiếm nhị phân",
      "dueAt": "2026-12-14T16:59:00Z",
      "materialId": "uuid|null", "fileName": "Slide_Chuong4_BST.pdf",
      "pageFrom": 12, "pageTo": 28, "readingViewed": true,
      "suggestedQuestions": ["Vì sao cây AVL phải xoay?"],
      "status": "locked|learning|completed",
      "completionMode": "self_confirmed|null", "completedAt": null
    } ] } }
```

`{ "path": null }` (`200`, **không** phải `404`) = chưa có lộ trình → hiện `SCR-LP-01`.

### 3.5. `POST /path/classes/:classId/topics/:pathTopicId/complete`

Trả về **nguyên khối `path` mới** (hình dạng như 3.4) → vẽ lại ngay, không cần gọi thêm.
`409 LP_TOPIC_LOCKED` nếu tuần đang khóa. Gọi lại tuần đã hoàn thành → `200`, không lỗi.

### 3.6. `POST /path/classes/:classId/topics/:pathTopicId/reading-viewed` → `204`

Gọi khi sinh viên mở PDF, để hiện `☑ Đã xem` trên thẻ Nhiệm vụ 1 (`CB.05`, `CB.07`).

### 3.7. `GET /path/classes/:classId/materials/:materialId/view` — tệp PDF bài giảng

Trả **PDF `inline`** (giống tuyến `/tutor/.../materials/:materialId/view` của `FC.TGAR.TDP`), `410
E-TR-06` khi giảng viên đã gỡ/thay tài liệu sau lúc lộ trình được sinh → hiện nhắc *"Tài liệu của
chương này vừa được giảng viên cập nhật"* (`NL.02`) và **không** mở khung PDF trắng.

---

## 4. Việc cụ thể

### 4.1. Nền

`fe/src/types/path.ts` (kiểu theo Mục 3) · `fe/src/api/path.ts` (7 hàm theo Mục 3, dùng lại
`requestBlob` cho 3.7 như `api/tutor.ts:112`) · route + lối vào trong không gian lớp (tab **Lộ trình
học tập**, chỉ hiện với sinh viên) · `pages/path/path.mock.ts` cho test kết xuất.

### 4.2. `SCR-LP-01` — 3 trạng thái trong **cùng một màn**

1. **Cổng điều kiện** — theo `blockedReason` (bảng ở 3.1). Mỗi lý do là **một** khối, không nhồi 2 lý do.
2. **Biểu mẫu mục tiêu** (`FC.LTHT.TMT.06`–`08`): Điểm mục tiêu `5.0–10.0` **bước `0.5`** (stepper
   hoặc slider) · Thời hạn `1–16` tuần · Quỹ giờ `1–40` giờ/tuần. Mặc định lấy từ `defaults` của
   3.1. Ngoài biên → viền đỏ + `E-LP-02` ngay tại trường, **chặn gửi**.
   Kèm thẻ tóm tắt chẩn đoán (`TMT.05`): số bài kiểm tra đã làm, điểm trung bình, số chương phát
   hiện làm sai — lấy từ `attemptCount`/`averageScore`/`weakTopicCount`.
   **Cảnh báo tính khả thi** (`TD.01`/`TD.02`): nếu `durationWeeks × hoursPerWeek` thấp hơn mức tối
   thiểu, Core trả `409 LP_INFEASIBLE` kèm `recommendedHoursPerWeek` (xem 3.2) → hiện hộp *"Khối lượng kiến thức cần bù rất lớn so với
   thời gian bạn chọn. Bạn nên tăng số giờ học lên tối thiểu {G}h/tuần để đảm bảo tính khả thi"* với
   2 nút: **Điều chỉnh lại mục tiêu** (đóng hộp, sửa form) · **Vẫn tiếp tục tạo lộ trình** (gửi
   `acknowledgedInfeasible: true`). **Đừng tự tính `G` ở FE** — một công thức nằm ở hai nơi là chắc
   chắn lệch; Core là nơi tính.

   > `G` ở đâu ra (chốt 2026-12-05, ghi để bạn biết con số nghĩa gì, **không** để bạn tính lại):
   > hệ thống không lưu số giờ tự học của đề cương, nên Core suy từ số tín chỉ sẵn có theo quy chế
   > HUST — 1 tín chỉ ≈ 2 giờ tự học/tuần, kỳ 15 tuần, nên **tổng giờ tự học cả kỳ = `credits × 30`**.
   > Phần phải ôn bù = tổng đó nhân tỷ lệ `số chương làm sai / tổng số chương`. Rồi
   > `G = CEIL(phần ôn bù / durationWeeks)`. Ví dụ môn 3 tín chỉ, 8 chương, sai 3 chương, chọn 4 tuần:
   > `90 × 3/8 = 33,75` giờ → `G = CEIL(33,75 / 4) = 9` giờ/tuần. Chọn quỹ 6 giờ/tuần thì hiện cảnh báo
   > *"…tối thiểu 9h/tuần…"*. Con số này **luôn** đến từ `recommendedHoursPerWeek` trong phản hồi
   > `409 LP_INFEASIBLE` của `POST /paths` (Mục 3.2) — `GET /eligibility` cũng trả một giá trị nhưng
   > đó là tính theo `defaults`, chỉ dùng để gợi ý quỹ giờ ban đầu.
3. **Trạng thái chờ** (`TMT.13`): thanh tiến trình + câu *ước tính ~15 giây* + cho biết có thể rời
   trang, tác vụ vẫn chạy. Khóa nút gửi. Lỗi → băng `E-LP-04` + **Thử lại** (3.3).

### 4.3. `SCR-LP-02` — dòng thời gian tuần

* **Thẻ tổng quan** (`TDT.01`–`03`): *"Lộ trình mục tiêu: Điểm số {X}/10.0 • Thời lượng: {N} tuần •
  {H}h học/tuần"* + `v1` · thanh tiến độ `Đã hoàn thành {K}/{N} tuần ({P}%)` · badge hạn mức.
* **Accordion tuần** (`TDT.07`–`08`): mở sẵn tuần `learning`, thu gọn tuần `completed`, 🔒 tuần
  `locked`. Hiện `weekNo`, tên chương, hạn hoàn thành (hoặc ngày đã hoàn thành).
* **Nhiệm vụ 1 — Đọc tài liệu** (`TDT.09`–`10`): `{fileName} (Trang {pageFrom}–{pageTo})`, bấm là
  mở khung xem PDF **nhảy đúng `pageFrom`**, đồng thời gọi 3.6 và hiện `☑ Đã xem`.
* **Nhiệm vụ 2 — Câu hỏi gợi ý** (`TDT.11`): 1–3 chip; bấm chip mở ngăn kéo Trợ giảng (Mục 4.4).
* **Nút hoàn thành tuần** (thay `TDT.12`): chỉ hiện ở tuần `learning`; bấm → 3.5. Tuần cuối hoàn
  thành → trạng thái *Hoàn thành (100%)* + thông điệp chúc mừng (`TD.04`).
* Bấm tuần `locked` → nhắc *"Chủ đề này đang khóa. Vui lòng hoàn thành {Tên tuần hiện tại} để mở
  khóa."* (`NL.01` — đã bỏ phần "đạt từ 70%" vì không còn kiểm chứng).

### 4.4. `FC.LTHT.HTG` — ngăn kéo Trợ giảng (phần rẻ nhất, giá trị cao nhất)

Đây là **bằng chứng tích hợp liên phân hệ rõ nhất của cả hệ thống** (roadmap2 Mục 4.6) nên làm cẩn thận.

Dùng lại nguyên `components/tutor/TutorChatPanel.tsx` — nó **đã có sẵn** prop
`prefillQuestion: { text, nonce }` (viết cho `FC.TGAR.TDP`). Bấm chip câu gợi ý → mở ngăn kéo phải
với câu hỏi + **ngữ cảnh trang** điền sẵn, ví dụ:

```
Giải thích giúp mình nội dung tại [Slide_Chuong4_BST.pdf, trang 12–28]: Vì sao cây AVL phải xoay?
```

Hỏi đáp đi qua đúng API Trợ giảng hiện có (`api/tutor.ts`), **tính vào hạn mức 50 lượt/ngày** của
TGAR — hiện nhãn hạn mức như `SCR-TR-01`. Lớp **tắt** cờ Trợ giảng → ẩn chip Nhiệm vụ 2, không hiện
nút chết.

### 4.5. Khung xem PDF

Kỹ thuật y như `PdfCitationViewer.tsx` đang chạy (tải blob → `<iframe src={blobUrl + '#page=' + n}>`).

**Đừng sửa `PdfCitationViewer.tsx`** để dùng chung — nó đang phục vụ `FC.TGAR.TDP` với 92 test UI
đang xanh, và kiểu `ChatCitation` của nó không khớp nhiệm vụ đọc của LTHT. Làm component riêng cho
LTHT (hoặc tách phần khung xem thuần ra dùng chung **nếu** tách được mà không đổi hành vi TDP).

---

## 5. Kiểm chứng mong đợi

- `npm --prefix code/fe run build` (`tsc && vite build`) sạch.
- `npm --prefix code/fe run test:ui` xanh toàn bộ (hiện **92/92**), thêm ca mới cho LTHT:
  1. `SCR-LP-01` với `blockedReason: 'E-LP-01'` → hiện đúng wording + nút *Đi đến danh sách bài kiểm tra*; **không** hiện biểu mẫu.
  2. `blockedReason: 'NO_MATERIAL'` → hiện nhắc thiếu học liệu, **không** có nút hành động.
  3. `eligible: true` → hiện 3 trường mục tiêu với mặc định `8.0 / 4 / 6` + thẻ tóm tắt chẩn đoán.
  4. Trạng thái chờ → có thanh tiến trình, nút gửi bị khóa.
  5. `failed` + `E-LP-04` → băng lỗi + nút **Thử lại**, 3 tham số vẫn còn nguyên.
  6. `SCR-LP-02` 4 tuần (1 `completed` + 1 `learning` + 2 `locked`) → đếm đúng **1** nhãn `Tự xác
     nhận`, **1** nút hoàn thành tuần, **2** biểu tượng khóa, và **không** xuất hiện chữ *"Bắt đầu
     kiểm chứng"*, *"Tái cân bằng"*, *"Tạo lại lộ trình"*, *"Cần ôn tập lại"* (đây là ca chặn hồi quy
     cho Mục 2 — quan trọng, vì wireframe có vẽ chúng).
  7. Tuần `learning` có `readingViewed: true` → hiện `☑ Đã xem`; `false` → không hiện.
  8. `path.status: 'completed'`, `progressPercent: 100` → hiện trạng thái hoàn thành + chúc mừng, không còn nút hoàn thành tuần nào.
  9. Bấm chip câu gợi ý → `prefillQuestion` truyền sang `TutorChatPanel` có **cả** tên tệp và khoảng trang.
  10. Gửi form nhận `409 LP_INFEASIBLE` kèm `recommendedHoursPerWeek: 9` → hộp cảnh báo hiện đúng số
      **9**; bấm *Vẫn tiếp tục tạo lộ trình* → gửi lại **đúng body cũ** chỉ thêm
      `acknowledgedInfeasible: true`; bấm *Điều chỉnh lại mục tiêu* → đóng hộp, 3 tham số còn nguyên,
      **không** gửi gì.
- Báo lại: số test, và **mọi chỗ bạn thấy wireframe/FC lệch Mục 2** — nói ra để em chốt, đừng tự
  quyết thêm hay bớt khối nào.

---

## 6. Ranh giới ba bên

| Ai | Làm gì |
|---|---|
| **Claude (em)** | `core-service/src/path/` — ba cửa kiểm, cổng điều kiện, tính `recommendedHoursPerWeek`, gom dữ liệu chẩn đoán + chương + học liệu gửi worker, ghép `fileName`, tuyến PDF `inline` |
| **Codex** | `be/ai-path-service/` — sinh lộ trình bằng mô hình, tác vụ nền `ltht.plan` + thử lại 3 lần, cập nhật trạng thái chặng; thêm tuyến chẩn đoán ở `ai-quiz-service` |
| **Bạn** | toàn bộ `fe/` theo Mục 3–4 |

Hợp đồng Mục 3 là chốt — **không cần đợi** em xong Core, cứ dựng trên mock theo đúng hình dạng đó.
