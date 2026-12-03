# Claude Code → Antigravity: nối UI "Tải đề cương + AI bóc tách chuẩn đầu ra" (FC.LMSC.CDR)

> Backend đã code xong và verify thật bằng `curl` (tạo đề cương thật, giả lập
> kết quả AI qua endpoint nội bộ, duyệt thành công, kiểm cả 3 nhánh lỗi) —
> không phải brief trên giấy. Phạm vi lần này là **MVP đã chốt với chủ dự án**
> (xem Mục 1), không phải toàn bộ đặc tả `FC.LMSC.CDR`.

- **Ngày:** 2026-11-30
- **Từ:** Claude Code
- **Gửi:** Antigravity

---

## 0. Bối cảnh — màn đã có, giờ thêm 1 mảng mới vào CÙNG màn

Tab **Chuẩn đầu ra môn học** của `SCR-03` đã tồn tại (`fe/src/components/course/OutcomesPanel.tsx`)
nhưng mới chỉ có phần **nhập tay** (thêm/sửa/ẩn/xóa chuẩn). Việc lần này là thêm phần **tải đề
cương lên để AI tự bóc tách** vào CÙNG màn đó — không phải màn mới, không phải tab mới.

## 1. Phạm vi MVP — ĐỌC KỸ trước khi code, đừng làm thừa

**Có làm:**
- Tải đề cương (`.pdf`/`.docx`, ≤20MB) → AI bóc tách → 3 thẻ đề xuất → sửa → Duyệt danh sách.
- Khung thông tin đề cương hiện hành (tên tệp, trạng thái, thời điểm tải).
- Nút "Thử lại" khi bóc tách lỗi.

**KHÔNG làm (chốt với chủ dự án 2026-11-30 — đừng tự thêm):**
- **Thay đề cương mới rồi hợp nhất** (`TD.04`) — nút Tải đề cương bị **chặn ở Core** (trả `409`)
  khi môn còn 1 đề cương đang `processing`/`pending_review`. Chỉ cần hiện nguyên văn message lỗi
  trả về, KHÔNG cần tự dựng logic "thay thế".
- **Nút "Hủy kết quả bóc tách"** (`TD.05`) — chưa có endpoint, đừng vẽ nút này.
- **Khóa nút Duyệt khi còn chương chưa khớp danh mục** (`NL.07`) — Core trả `unmatchedTopicCount`
  CHỈ để hiển thị thông tin (vd "2 dòng chương chưa khớp danh mục — chưa gắn được chuẩn cho các
  dòng này"), **KHÔNG chặn** nút Duyệt. Đừng tự thêm màn xử lý riêng cho mục này.

## 2. API đã sẵn — `fe/src/api/outcomes.ts`

Đọc trực tiếp file đó để biết đủ type (`SyllabusStatus`, `SyllabusReview`, `SyllabusSummaryDto`...).
Tóm tắt 4 hàm mới:

| Hàm | Dùng khi |
|---|---|
| `getSyllabusStatus(courseId)` | Tải trạng thái đề cương hiện hành + 3 thẻ đề xuất (nếu đang `pending_review`). Gọi lại định kỳ khi `status` là `uploading`/`queued`/`processing` (gợi ý mỗi 4-5s, giống cách bạn đã làm polling cho `QuizGenerationProgress`). |
| `uploadSyllabus(courseId, file)` | Nút "Tải đề cương". Lỗi `409` = còn đề cương đang chạy, hiện nguyên văn message. Lỗi `E-LM-13` = sai định dạng/quá dung lượng. |
| `retrySyllabus(syllabusId)` | Nút "Thử lại" khi `status === 'failed'`. |
| `approveSyllabus(syllabusId)` | Nút "Duyệt danh sách". Lỗi `E-LM-14` = danh sách chưa hợp lệ (trùng mã, quá 20 chuẩn, tổng tỉ trọng ≠ 100%) — hiện nguyên văn, không cần tự đoán dòng nào sai. |

`SyllabusStatus` có 8 giá trị: `uploading | queued | processing | pending_review | approved |
failed | cancelled | replaced`. MVP chỉ thực sự cần xử lý UI khác nhau cho 4 nhóm: **đang chạy**
(uploading/queued/processing — hiện spinner + polling), **pending_review** (hiện 3 thẻ), **failed**
(hiện `failureReason` + nút Thử lại), **approved/cancelled/replaced** (chỉ hiện khung thông tin,
`review` sẽ là `null`).

## 3. Giao diện cần thêm vào `OutcomesPanel.tsx`

### 3.1. Khung thông tin đề cương (`FC.LMSC.CDR.01`)

Đặt phía trên bảng chuẩn đầu ra đã có. Ẩn hẳn khung này khi `syllabus === null` (môn chưa từng
tải đề cương) — khi đó chỉ hiện nút "Tải đề cương".

Hiện: tên tệp, trạng thái (badge theo 8 giá trị ở Mục 2), thời điểm tải (`uploadedAt`). Khi
`status === 'failed'`: thêm dòng `failureReason` (màu lỗi) + nút "Thử lại". Nút "Tải đề cương"
**disable** khi `!canEdit` (dùng đúng cờ `canEdit` đã có của `OutcomeList`, KHÔNG phải cờ riêng)
hoặc khi đang `uploading`/`queued`/`processing` (không cho tải chồng).

### 3.2. Hộp thoại tải đề cương

Input file `.pdf`/`.docx` (không `.txt`, khác `MaterialDialogs` ở chỗ này), gọi `uploadSyllabus`.
Không cần nhập tiêu đề hay chọn chương như hộp thoại tài liệu — đề cương không có 2 trường đó.

### 3.3. Ba thẻ đề xuất (`FC.LMSC.CDR.03/04/05`) — chỉ hiện khi `review !== null`

- **Thẻ Chuẩn đầu ra**: bảng `review.outcomes` — cột Mã/Phát biểu VI/EN/PLO/Đóng góp/Bloom. Cột
  Bloom thêm chú thích nhỏ *"do hệ thống suy từ phát biểu chuẩn, không có trong đề cương"* (đúng
  nguyên văn `FC.LMSC.CDR.09`).
- **Thẻ Ánh xạ chương**: bảng `review.topicMappings` (outcomeCode ↔ topicCode/topicName). Nếu
  `unmatchedTopicCount > 0`, thêm 1 dòng ghi chú (KHÔNG phải bảng, KHÔNG có action) kiểu *"Còn N
  dòng chương trong đề cương chưa khớp danh mục chương của môn — chưa gắn được chuẩn cho các dòng
  này."* — xem Mục 1, không chặn Duyệt.
- **Thẻ Ma trận đánh giá**: `review.assessmentComponents` (tên + tỉ trọng %) × `review.
  outcomeAssessments` (outcome × component → form, dùng `ASSESSMENT_FORM_LABEL` để hiện tiếng
  Việt). Hiện dạng ma trận hoặc bảng phẳng đều được, tùy bạn.

**Sửa trực tiếp dòng đề xuất:** dùng LẠI nguyên `OutcomeFormDialog` + `updateOutcome(id, input)`
đã có sẵn trong file — các dòng ở thẻ Chuẩn đầu ra có `id` thật (đã ghi vào `course_outcomes`),
sửa qua API hiện có là đủ, KHÔNG cần API riêng cho "sửa đề xuất".

### 3.4. Nút "Duyệt danh sách"

Chỉ hiện khi `status === 'pending_review'`. Gọi `approveSyllabus(syllabusId)`, lỗi thì hiện message
nguyên văn ngay trên nút/banner, không tự diễn giải thêm.

## 4. Một chỗ cần RÀ LẠI — chuẩn do AI đề xuất và bảng "Đang dùng" hiện có

Trước khi gửi brief này tôi test thật thì phát hiện: chuẩn do AI bóc tách bị lộ vào bảng "Đang
dùng" hiện có (của `listOutcomes`) **ngay cả khi đề cương còn đang Chờ duyệt** — đã sửa ở Core
(`OutcomesService.list()` giờ lọc đúng theo `BR.CDR.02`, chỉ trả chuẩn đã hiệu lực). Nghĩa là:
**trong lúc đề cương đang `pending_review`, các chuẩn AI đề xuất CHỈ hiện ở 3 thẻ đề xuất (Mục
3.3), KHÔNG hiện trong bảng "Đang dùng" phía dưới.** Sau khi Duyệt, chúng mới xuất hiện ở bảng
đó (gọi lại `listOutcomes` sau khi `approveSyllabus` thành công). Nếu bạn thấy hành vi khác khi
test tay (vd chuẩn vẫn lộ ra bảng dưới lúc đang chờ duyệt), đó là bug — báo lại, đừng tự coi là
đúng rồi làm UI che đi.

## 5. Wiring route — tôi để sẵn comment, bạn làm hay báo tôi làm đều được

`fe/src/routes/ClassWorkspaceRoute.tsx` (`OutcomesTab`) đã có comment đánh dấu đúng chỗ cần nối
thêm `useRemote(getSyllabusStatus)` + 3 callback, theo đúng pattern `MaterialsTab` ngay phía trên
nó trong cùng file (tham khảo 1-1, chỉ đổi tên hàm). Đây về nguyên tắc là việc của tôi (route file),
nhưng vì nó phải khớp CHÍNH XÁC props bạn đặt tên trong `OutcomesPanelProps`, nên: bạn chốt xong
tên props (`syllabus`, `onUploadSyllabus`, `onRetrySyllabus`, `onApproveSyllabus` — hoặc tên khác
nếu bạn thấy hợp lý hơn) rồi báo tôi, tôi nối route ngay trong vài phút.

## 6. Test không cần chờ AI thật

Giống cách đã làm với QLTN: nếu muốn test UI 3 thẻ đề xuất mà không muốn chờ/tốn lượt AI thật, báo
tôi — tôi tạo sẵn 1 đề cương ở trạng thái `pending_review` kèm dữ liệu mẫu qua endpoint nội bộ
(cách tôi đã làm để tự verify, xem log test ở trên). Đừng tự ý insert dữ liệu giả vào DB.

## 7. Kiểm chứng đã chạy (Core, không qua UI)

- `npm run typecheck` + `npm test` (23/23 pass) + `npm run build` ở `core-service`: đạt.
- `npm run build` ở `fe` (API layer mới thêm, chưa đụng UI): đạt.
- Qua `curl` thật: tải đề cương → `processing`; giả lập AI trả kết quả qua endpoint nội bộ →
  `pending_review` + đúng 3 thẻ dữ liệu; Duyệt → `approved` + chuẩn hiện đúng trong `listOutcomes`;
  chặn tải chồng khi đang xử lý (`409`); chặn Duyệt khi tổng tỉ trọng ≠ 100% (`E-LM-14`). Dữ liệu
  test đã dọn sạch khỏi DB dev, không để lại rác.
