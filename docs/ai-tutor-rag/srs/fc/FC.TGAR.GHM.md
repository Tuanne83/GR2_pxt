---
type: fc-function
module: TGAR
fc_code: FC.TGAR.GHM
feature: ai-tutor-rag
status: draft
updated: 2026-11-15
links:
  - docs/ai-tutor-rag/srs/MD.TGAR.md
  - docs/ai-tutor-rag/srs/ai-tutor-rag-userflow.md
  - docs/ai-tutor-rag/ai-tutor-rag-brd.md
---

# FC.TGAR.GHM - Trợ giảng ảo hỏi đáp tài liệu môn học - Quản lý và ghim câu trả lời chuẩn của giảng viên

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------ | -------------- | -------- |
| 1 | 2026-11-15 | @pxt | Khởi tạo tài liệu đặc tả chức năng Quản lý và ghim câu trả lời chuẩn của giảng viên |
| 2 | 2026-11-15 | @senior-ba, @qa-reviewer, @tech-reviewer | Rà soát & cập nhật theo kết quả phản biện: lưu kèm bản chụp văn bản trang PDF tham chiếu tại `CB.06` để phục vụ tô sáng & dự phòng trên `FC.TGAR.TDP`, bổ sung quy tắc ưu tiên khi khớp nhiều Pinned FAQ và tính 01 lượt hỏi tại `BR.GHM.01`, bổ sung `NL.04` (phân quyền & kho tri thức rỗng), sửa `TD.01`/`TD.03` và tách bảng `7.1` & `7.2` |

---

## 2. Định nghĩa

Chức năng **Quản lý và ghim câu trả lời chuẩn của giảng viên** (`FC.TGAR.GHM`) cho phép **Giảng viên phụ trách lớp học phần** biên soạn, chỉnh sửa, bật/tắt hoặc gỡ bỏ các **Câu trả lời chuẩn đã ghim** (*Pinned FAQ*) trên màn hình `SCR-TR-04` đối với những chủ đề hoặc câu hỏi thường gặp của lớp, giúp đảm bảo mọi sinh viên khi hỏi trúng chủ đề đó (độ tương đồng ngữ nghĩa $\ge 0.80$) đều nhận được câu trả lời chính xác tuyệt đối kèm nhãn **"Câu trả lời được Giảng viên phê duyệt"**.

Từ danh sách các cụm câu hỏi thắc mắc phổ biến trên bảng thống kê (`FC.TGAR.TKV`) hoặc bằng cách tạo mới trực tiếp, giảng viên có thể nhập câu hỏi mẫu/chủ đề, biên soạn nội dung câu trả lời chuẩn và chọn đính kèm tài liệu PDF cùng số trang tham chiếu bắt buộc (`BR-06`, `BR-07` của `MD.TGAR`). Ngay sau khi giảng viên bấm **Lưu & Ghim câu trả lời chuẩn**, hệ thống tự động trích xuất bản chụp văn bản của trang PDF tham chiếu, sinh biểu diễn ngữ nghĩa cho chủ đề đó và đưa vào bộ nhớ ưu tiên của lớp học phần. Bất cứ khi nào giảng viên chỉnh sửa nội dung hoặc bấm **Gỡ ghim**, hệ thống cập nhật hoặc thu hồi ngay lập tức trong một giao dịch nguyên tử để các lượt hỏi tiếp theo của sinh viên được áp dụng tức thì.

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| FC.TGAR.GHM.CB.01 | **Người dùng (Giảng viên):** Trên màn hình `SCR-TR-04`, nhấn nút **Soạn & Ghim câu trả lời chuẩn** tại một dòng chủ đề thắc mắc phổ biến trong bảng thống kê (`FC.TGAR.TKV.07`) hoặc nhấn nút **+ Tạo câu trả lời ghim mới**. | Thao tác |
| FC.TGAR.GHM.CB.02 | **Hệ thống:** Kiểm tra quyền giảng viên phụ trách lớp (`BR-12` của `MD.TGAR`) và kiểm tra lớp học phần có ít nhất `01` tài liệu PDF ở trạng thái *Đã sẵn sàng*, sau đó mở hộp thoại **Biên soạn Câu trả lời chuẩn (Pinned FAQ)**; nếu mở từ một dòng câu hỏi phổ biến thì tự động điền sẵn nội dung *Câu hỏi / Chủ đề mẫu* và gợi ý tài liệu liên quan. | Tự động |
| FC.TGAR.GHM.CB.03 | **Người dùng (Giảng viên):** Kiểm tra hoặc chỉnh sửa **Câu hỏi / Chủ đề mẫu** (từ `5` đến `500` ký tự sau khi cắt khoảng trắng), nhập **Nội dung câu trả lời chuẩn của Giảng viên** (hỗ trợ định dạng văn bản, công thức toán, đoạn mã ví dụ, từ `10` đến `5.000` ký tự), và chọn đính kèm ít nhất `01` **Tài liệu PDF & Số trang tham chiếu** từ danh sách tài liệu *Đã sẵn sàng* của lớp học phần. | Thao tác |
| FC.TGAR.GHM.CB.04 | **Người dùng (Giảng viên):** Nhấn nút **Lưu & Ghim câu trả lời chuẩn**. | Thao tác |
| FC.TGAR.GHM.CB.05 | **Hệ thống:** Kiểm tra tính hợp lệ của dữ liệu nhập: (1) *Câu hỏi mẫu* đạt từ `5` đến `500` ký tự và *Nội dung câu trả lời chuẩn* đạt từ `10` đến `5.000` ký tự; (2) Đã chọn tài liệu PDF *Đã sẵn sàng* kèm số trang hợp lệ nằm trong khoảng `1..Tổng số trang` của tài liệu đó; (3) Câu hỏi mẫu không trùng lặp ngữ nghĩa ($\ge 0.90$) với một mục đang ghim khác trong cùng lớp. | Tự động |
| FC.TGAR.GHM.CB.06 | **Hệ thống:** Thực hiện trong một giao dịch nguyên tử: (1) Trích xuất và lưu kèm bản chụp văn bản của trang PDF tham chiếu đã chọn (để phục vụ tô sáng và dự phòng trên `FC.TGAR.TDP`); (2) Lưu bản ghi câu trả lời chuẩn ở trạng thái **Đang ghim (Active)**; (3) Sinh biểu diễn ngữ nghĩa cho câu hỏi/chủ đề mẫu để phục vụ đối chiếu ưu tiên (ngưỡng `>= 0.80` tại `FC.TGAR.HDS.TD.02`); (4) Cập nhật danh sách **Câu trả lời chuẩn đã ghim** trên màn hình `SCR-TR-04`. | Tự động |

---

## 4. Bước thay thế (Alternate Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.TGAR.GHM.TD.01 | **Giảng viên chỉnh sửa nội dung một Câu trả lời chuẩn đã có:** Tại màn hình `SCR-TR-04`, **Giảng viên** nhấn nút **Chỉnh sửa** trên một mục *Pinned FAQ*, cập nhật nội dung câu trả lời hoặc trang tài liệu tham chiếu rồi bấm **Lưu cập nhật** → **Hệ thống** kiểm tra tính hợp lệ tại `CB.05` rồi cập nhật lại nội dung, bản chụp trang tham chiếu và biểu diễn ngữ nghĩa tại `CB.06` ngay lập tức cho các lượt hỏi tiếp theo của sinh viên (các tin nhắn đã trả lời trong lịch sử trước đó giữ nguyên bản chụp tại thời điểm trả lời). | Tương tác | CB.01 | CB.05 |
| FC.TGAR.GHM.TD.02 | **Giảng viên Gỡ ghim (Unpin) hoặc Xóa một Câu trả lời chuẩn:** Tại danh sách các mục đã ghim trên `SCR-TR-04`, **Giảng viên** gạt công tắc **Gỡ ghim** (hoặc nhấn **Xóa** và xác nhận trên hộp thoại) → **Hệ thống** gỡ bỏ ngay mục đó khỏi bộ nhớ đối chiếu ưu tiên của lớp học phần; kể từ thời điểm gỡ ghim, các câu hỏi tiếp theo của sinh viên về chủ đề đó sẽ tự động quay về luồng truy xuất học liệu thông thường (`FC.TGAR.HDS.CB.03`, `AC.12`). | Tương tác | CB.01 | Kết thúc |
| FC.TGAR.GHM.TD.03 | **Tài liệu PDF tham chiếu của một mục Pinned FAQ bị xóa hoặc thay thế phiên bản mới làm lệch số trang:** Khi giảng viên xóa tài liệu PDF (`FC.TGAR.KTT.TD.01`) hoặc thay thế phiên bản mới (`FC.TGAR.KTT.TD.02`) khiến tài liệu/số trang tham chiếu của một mục *Pinned FAQ* không còn hiệu lực → **Hệ thống** tự động chuyển mục *Pinned FAQ* đó sang trạng thái **Tạm ngưng (Cần cập nhật tài liệu tham chiếu)**, tạm khóa công tắc bật ghim và hiển thị nhãn nhắc giảng viên bấm *Chỉnh sửa* (`TD.01`) chọn lại tài liệu/số trang hợp lệ trước khi kích hoạt lại (`BR-06` của `MD.TGAR`). | Tự động | Sau CB.06 | Kết thúc (Chuyển trạng thái sang *Tạm ngưng*) |

---

## 5. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.TGAR.GHM.NL.01 | **Vi phạm độ dài trường bắt buộc (`5–500` / `10–5.000` ký tự) hoặc nhập số trang vượt quá tổng số trang của tài liệu PDF:** Tại `CB.05`, nếu *Câu hỏi mẫu* ngoài khoảng `5–500` ký tự, *Nội dung câu trả lời chuẩn* ngoài khoảng `10–5.000` ký tự, chưa chọn tài liệu tham chiếu hoặc nhập số trang `< 1` hay `> Tổng số trang` thực tế của tệp PDF đó → **Hệ thống** tô đỏ trường không hợp lệ và hiển thị thông báo nhắc kiểm tra lại trước khi lưu. | Tự động | CB.05 | CB.03 |
| FC.TGAR.GHM.NL.02 | **Câu hỏi/chủ đề mẫu trùng lặp ngữ nghĩa rất cao ($\ge 0.90$) với một mục đang ghim khác trong lớp:** Tại `CB.05`, nếu hệ thống phát hiện lớp học phần đã có một mục *Pinned FAQ* chưa xóa có độ tương đồng ngữ nghĩa `>= 0.90` với câu hỏi mẫu vừa nhập → **Hệ thống** hiển thị cảnh báo phát hiện mục trùng lặp kèm nút **Mở chỉnh sửa mục đã có** để giảng viên cập nhật tránh xung đột ưu tiên. | Tự động | CB.05 | TD.01 |
| FC.TGAR.GHM.NL.03 | **Giảng viên nhấn Hủy bỏ khi đang biên soạn:** Tại `CB.03`, nếu giảng viên nhấn nút **Hủy bỏ** → **Hệ thống** đóng hộp thoại biên soạn và giữ nguyên danh sách hiện tại trên `SCR-TR-04`. | Thao tác | CB.03 | Kết thúc |
| FC.TGAR.GHM.NL.04 | **Lớp học phần chưa có tài liệu PDF nào ở trạng thái Đã sẵn sàng hoặc người dùng không có quyền Giảng viên phụ trách lớp:** Tại `CB.01` – `CB.02`, nếu lớp học phần hiện chưa có tài liệu nào đạt trạng thái *Đã sẵn sàng* → **Hệ thống** vô hiệu hóa thao tác tạo ghim mới và nhắc giảng viên tải tài liệu bài giảng lên kho tri thức (`FC.TGAR.KTT`) trước; nếu người dùng không phải giảng viên phụ trách lớp → Hệ thống chặn truy cập theo `BR-12` của `MD.TGAR`. | Tự động | CB.01 / CB.02 | Kết thúc |

---

## 6. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ---------------- | -------- |
| 1 | BR.GHM.01 | **Ưu tiên đối chiếu Câu trả lời chuẩn đã ghim ở ngưỡng 0.80, quy tắc phân xử và tính lượt hỏi (Tham chiếu `BR-03`, `BR-07` của `MD.TGAR`):** Mọi câu trả lời chuẩn ở trạng thái *Đang ghim (Active)* trong lớp học phần đều được hệ thống đối chiếu trước tiên khi sinh viên đặt câu hỏi. Nếu độ tương đồng ngữ nghĩa đạt từ `0.80` trở lên (nếu khớp nhiều mục $\ge 0.80$ thì chọn mục có điểm tương đồng cao nhất, nếu bằng điểm thì chọn mục được giảng viên cập nhật gần nhất), hệ thống trả về nguyên văn nội dung giảng viên đã biên soạn kèm huy hiệu *"Câu trả lời được Giảng viên phê duyệt"* và tính `01` lượt hỏi trong hạn mức ngày của sinh viên (`AC.12`). | Hệ thống |
| 2 | BR.GHM.02 | **Bắt buộc đính kèm trích dẫn tài liệu và lưu bản chụp trang hợp lệ khi ghim (Tham chiếu `BR-06`, `BR-07` của `MD.TGAR`):** Để đảm bảo tính nhất quán 100% câu trả lời đều có nguồn đối chiếu PDF 2 cột (`FC.TGAR.TDP`), mỗi câu trả lời chuẩn khi ghim bắt buộc phải liên kết tới ít nhất `01` tài liệu PDF đang ở trạng thái *Đã sẵn sàng* của lớp học phần kèm số trang hợp lệ và bản chụp văn bản của trang đó. | Hệ thống / Giảng viên |
| 3 | BR.GHM.03 | **Hiệu lực tức thì khi Ghim và Gỡ ghim (Tham chiếu `BR-07` của `MD.TGAR`):** Việc kích hoạt ghim, chỉnh sửa hoặc gỡ ghim có hiệu lực ngay lập tức đối với các lượt hỏi mới của sinh viên trong lớp học phần mà không cần khởi động lại dịch vụ hay lập chỉ mục lại kho tài liệu PDF. | Hệ thống |

---

## 7. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `FC.TGAR.GHM.XX` với `XX` = STT (2 chữ số). Màn hình áp dụng: Khu vực Quản lý Pinned FAQ và Hộp thoại Biên soạn trên `SCR-TR-04`.

### 7.1. Khối Bảng Danh sách Câu trả lời chuẩn đã ghim (Pinned FAQ Management Table)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 1 | FC.TGAR.GHM.01 | + Tạo câu trả lời ghim mới | Button | N/A | N/A | Primary Button tại khu vực Pinned FAQ trên `SCR-TR-04`; khóa nếu lớp có `0` tài liệu *Đã sẵn sàng* | N | N | N | Nhấn để mở hộp thoại biên soạn mới một câu trả lời chuẩn (`CB.01`) | |
| 2 | FC.TGAR.GHM.02 | Bảng danh sách Câu trả lời chuẩn đã ghim | Data Table / Card List | N/A | N/A | Sắp xếp theo số lần được kích hoạt trả lời giảm dần | Y | Y | N | Các cột: `STT`, `Câu hỏi / Chủ đề mẫu`, `Nội dung câu trả lời chuẩn (Tóm tắt)`, `Tài liệu & Trang trích dẫn`, `Số lượt đã trả lời SV`, `Trạng thái (Đang ghim / Đã gỡ ghim / Tạm ngưng)`, `Thao tác` | |
| 3 | FC.TGAR.GHM.03 | Công tắc Bật / Gỡ ghim nhanh (`Toggle Pin`) | Switch / Action Button | boolean | N/A | Mặc định: `Đang ghim (ON)` | Y | N | N | Cho phép giảng viên gỡ ghim hoặc bật ghim lại ngay trên danh sách (`TD.02`); nếu mục đang `Tạm ngưng` do mất tài liệu (`TD.03`) thì yêu cầu mở sửa chọn lại tài liệu trước khi bật | Đáp ứng `AC.12` |
| 4 | FC.TGAR.GHM.04 | Chỉnh sửa / Xóa mục ghim | Action Buttons & Confirm Modal | N/A | N/A | Hiển thị trên từng dòng của bảng `FC.TGAR.GHM.02` | N | N | N | Nhấn **Chỉnh sửa** để mở hộp thoại cập nhật (`TD.01`); nhấn **Xóa** và xác nhận để gỡ bỏ vĩnh viễn (`TD.02`) | |

### 7.2. Khối Hộp thoại Biên soạn & Cập nhật Câu trả lời chuẩn (Pinned FAQ Editor Modal)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 5 | FC.TGAR.GHM.05 | Câu hỏi / Chủ đề thắc mắc mẫu | Text Input / Textarea | nvarchar | 500 | Từ `5` đến `500` ký tự; tự điền sẵn nếu bấm từ bảng thống kê | Y | N | Y (trong các mục chưa xóa của lớp) | Nội dung câu hỏi chuẩn dùng để so khớp ngữ nghĩa ($\ge 0.80$) với câu hỏi của sinh viên | |
| 6 | FC.TGAR.GHM.06 | Nội dung câu trả lời chuẩn của Giảng viên | Rich Text / Markdown Editor | nvarchar | 5000 | Từ `10` đến `5.000` ký tự; hỗ trợ Markdown, LaTeX, Code | Y | N | N | Nội dung chính thức sẽ hiển thị nguyên văn cho sinh viên kèm nhãn *"Câu trả lời được Giảng viên phê duyệt"* | Đáp ứng `AC.12` |
| 7 | FC.TGAR.GHM.07 | Chọn Tài liệu PDF & Số trang tham chiếu | Select & Number Input | nvarchar | 250 | Chỉ liệt kê tài liệu *Đã sẵn sàng* của lớp; số trang `1..MaxPage` | Y | N | N | Tạo thẻ trích dẫn `📄 [Tên_tài_liệu.pdf, trang X]` và trích xuất bản chụp văn bản trang `X` | Tuân thủ `BR.GHM.02` |
| 8 | FC.TGAR.GHM.08 | Khung cảnh báo câu hỏi ghim trùng lặp (`>= 0.90`) | Warning Alert & Link Button | nvarchar | 300 | Chỉ hiện khi phát hiện trùng lặp ngữ nghĩa $\ge 0.90$ (`NL.02`) | N | Y | N | Hiển thị cảnh báo đã có mục ghim tương tự trong lớp kèm nút **Mở chỉnh sửa mục đã có** | Đáp ứng `NL.02` |
| 9 | FC.TGAR.GHM.09 | Lưu & Ghim câu trả lời chuẩn / Hủy bỏ | Button Group | N/A | N/A | Nút chính: `Lưu & Ghim câu trả lời chuẩn`; Nút phụ: `Hủy bỏ` | Y | N | N | Kiểm tra hợp lệ (`CB.05`) và kích hoạt ghim câu trả lời chuẩn cho toàn lớp (`CB.06`) hoặc đóng hộp thoại (`NL.03`) | |

---

## 8. Giao diện

- **Màn hình tương ứng trên User Flow:** Khu vực quản lý *Pinned FAQ* trên màn hình `SCR-TR-04` (*Dashboard Thống kê Chủ đề Thắc mắc & Ghim Câu trả lời chuẩn*) trong [docs/ai-tutor-rag/srs/ai-tutor-rag-userflow.md](../ai-tutor-rag-userflow.md).
- **Thiết bị hỗ trợ:** Máy tính để bàn (*Desktop* `>= 1024px`) và Máy tính bảng (*Tablet*) dành cho Giảng viên.

---

## 9. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | -------------- | --------------- | ----- |
| MD.TGAR | Bước 3, Bước 4, Bước 7 | Thao tác / Tự động | Giảng viên được phân công phụ trách lớp học phần; lớp có ít nhất 01 tài liệu PDF *Đã sẵn sàng*. | Câu trả lời chuẩn của giảng viên được lưu ở trạng thái *Đang ghim* kèm thẻ trích dẫn và bản chụp trang PDF; khi sinh viên hỏi câu hỏi có độ tương đồng $\ge 0.80$, hệ thống ưu tiên trả về nội dung này kèm nhãn phê duyệt của giảng viên và tính 01 lượt hỏi trong ngày. | Giảng viên biên soạn, chỉnh sửa và ghim (hoặc gỡ ghim) câu trả lời chuẩn (*Pinned FAQ*) cho các chủ đề thắc mắc phổ biến của lớp trên `SCR-TR-04`. |
