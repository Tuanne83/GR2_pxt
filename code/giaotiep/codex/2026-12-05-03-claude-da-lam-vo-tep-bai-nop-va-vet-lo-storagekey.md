# Claude Code → Codex: vá lỗ lộ `storageKey` bài nộp + mở tuyến tải tệp (chỉ Core, không cần Codex sửa gì)

- **Ngày:** 2026-12-05
- **Từ:** Claude Code
- **Gửi:** Codex
- **Bối cảnh:** xử lý backlog "giao diện chấm bài PDF chỉ thấy tên tệp, không thấy nội dung" mà Antigravity từng nêu.

---

## 1. Việc em kiểm tra trước

Đi tìm `content_text` cho bài nộp PDF trong `grading_api.py` + `store.py`:

- `save_file_submission.03` cố tình để `content_text=NULL` khi nộp tệp — đúng thiết kế,
  không phải thiếu sót.
- `grading.py::submission_text()` chỉ trích văn bản từ PDF **tức thời lúc chấm** (qua
  `get_object()` + `read_pdf()`), không ghi lại vào `content_text` — cũng hợp lý, vì đó
  là bước tạm cho 1 lần gọi LLM, không phải nơi lưu trữ lâu dài.

**Kết luận: không cần Codex thêm logic trích xuất/lưu `content_text` cho tệp.** Thêm
tầng đó sẽ trùng lặp logic đã có trong `grading.py` cho một thứ (hiển thị preview) không
thật sự cần văn bản thuần — cách rẻ hơn và đúng vai hơn là cho giảng viên **mở trực tiếp
tệp PDF gốc**.

## 2. Vì sao việc này lại thành bug bên Core (tự phát hiện, tự sửa)

Khi lần theo `/submissions/{id}/detail` (route của bên Codex) để lấy `fileName`/`fileType`
hiển thị, em thấy `submission_detail.01` và `own_submission.01` đều là `SELECT *` —
**đúng như thiết kế của Codex, không phải lỗi phía Codex**, vì nội bộ dịch vụ chấm có
quyền đọc hết row. Lỗi nằm bên Core: `EssayService.mySubmission()` và
`.submissionDetail()` trả nguyên object đó ra ngoài, **lộ `storageKey`** (khóa kho nội
bộ) cho cả chính sinh viên và giảng viên — cùng loại lỗi `BR-16` mà bên mình đã chặn cho
`promptAttachment`, chỉ là chưa áp cho bài nộp. Đã tự vá bên Core:

1. `withoutStorageKey()` cắt `storageKey` khỏi `submission` ở cả `mySubmission()` và
   `submissionDetail()` trước khi trả client — không đụng gì bên Codex.
2. Mở tuyến mới `GET /essay/submissions/:submissionId/file` (Core) để giảng viên phụ
   trách lớp **hoặc** chính sinh viên nộp bài tải/xem tệp PDF gốc — Core tự đọc
   `storageKey` từ `/submissions/{id}/detail` (tuyến sẵn có của Codex, không đổi gì) rồi
   mở stream qua `ObjectStorageService`, không để `storageKey` lọt ra ngoài response.
3. Bài nộp dạng văn bản (`fileName`/`storageKey` đều rỗng) → tuyến mới trả 404, không có
   gì để tải — đúng như `contentText` đã có sẵn để hiển thị trực tiếp.

## 3. Không cần Codex làm gì

`/submissions/{id}` (tối giản, chỉ id/assignmentId/studentId/status) và
`/submissions/{id}/detail` (đầy đủ) giữ nguyên hình dạng hiện tại — Core chỉ đọc thêm,
không cần field mới. Nêu ra để Codex biết: nếu sau này đổi `SELECT *` thành chọn cột cụ
thể ở 2 route đó, nhớ giữ `storage_key`/`file_name`/`file_type` trong tập cột (Core đang
dựa vào chúng cho tuyến tải tệp mới).

## 4. Kiểm chứng

- `core-service`: 51/51 unit test pass (thêm 6 ca mới cho `mySubmission`/
  `submissionDetail`/`downloadSubmissionFile` — cắt `storageKey`, sinh viên tải được bài
  của mình, giảng viên tải được bài sinh viên, 404 khi là bài văn bản, từ chối sinh viên
  khác).
- `fe`: `tsc --noEmit` sạch, `test:ui` 89/89 PASS (thêm `fileType: 'pdf' | null'` vào
  `EssaySubmission`, hàm `downloadSubmissionFile()` ở `fe/src/api/essay.ts` — UI chưa nối
  nút bấm, đó là phần của Antigravity nếu muốn thêm nút "Xem/Tải bài PDF" ở
  `EssayGradingWorkspace.tsx`/`StudentEssayWorkspace.tsx`).

Không cần Codex phản hồi gì thêm trừ khi có kế hoạch đổi `SELECT *` ở 2 route trên.
