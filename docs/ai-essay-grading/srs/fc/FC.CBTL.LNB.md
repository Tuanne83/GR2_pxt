---
type: fc-function
module: CBTL
fc_code: FC.CBTL.LNB
feature: ai-essay-grading
status: draft
updated: 2026-11-15
links:
  - docs/ai-essay-grading/srs/MD.CBTL.md
  - docs/ai-essay-grading/srs/ai-essay-grading-userflow.md
  - docs/ai-essay-grading/ai-essay-grading-brd.md
---

# FC.CBTL.LNB - Chấm bài tự luận theo barem điểm - Làm bài, tự động lưu nháp và nộp bài tự luận

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------ | -------------- | -------- |
| 1 | 2026-11-15 | @pxt | Khởi tạo tài liệu đặc tả chức năng Làm bài, tự động lưu nháp và nộp bài tự luận |
| 2 | 2026-11-15 | @senior-ba, @qa-reviewer, @tech-reviewer | Rà soát & cập nhật theo kết quả phản biện: bổ sung chặn nộp bài rỗng (`NL.05`), quy định rõ chọn 1 phương thức bài làm (soạn văn bản $\le 50.000$ ký tự hoặc tải tệp $> 0$ KB $\le 20$ MB), khóa đồng thời tại mốc Hạn đóng, bổ sung hộp thoại xác nhận khóa bài tại `FC.CBTL.LNB.08` và nút Bỏ qua nháp tại `FC.CBTL.LNB.03` |

---

## 2. Định nghĩa

Chức năng **Làm bài, tự động lưu nháp và nộp bài tự luận** (`FC.CBTL.LNB`) cung cấp không gian làm bài và nộp bài an toàn (`SCR-EG-02`) cho **Sinh viên** trong lớp học phần đối với các bài tập tự luận đã xuất bản.

Sinh viên có thể chọn phương thức làm bài trực tiếp bằng văn bản (tối đa `50.000` ký tự; hệ thống tự động lưu nháp định kỳ mỗi `30 giây` và hiển thị thanh khôi phục bản nháp nếu mất mạng hoặc tải lại trang) hoặc tải lên tệp bài làm đính kèm (`.pdf` văn bản số hóa ở chế độ chuẩn; thêm `.jpg`, `.jpeg`, `.png`, `.pdf` ảnh quét ở chế độ mở rộng bài viết tay, dung lượng `> 0 KB` và `<= 20 MB`). Quy trình nộp bài được phân tách rõ 2 giai đoạn để bảo vệ quyền lợi người học: (1) Khi sinh viên bấm **Nộp bài làm**, bài được ghi nhận ở trạng thái *Đã nộp* (gắn nhãn cam *Nộp trễ* nếu nộp sau *Hạn nộp* nhưng trước *Hạn đóng*) và sinh viên vẫn được phép tải bản mới nộp đè sau khi xác nhận hộp thoại cảnh báo ghi đè; (2) Khi sinh viên bấm **Xác nhận nộp để chấm** hoặc khi hệ thống chạm mốc **Hạn đóng (Close Date)**, bài nộp lập tức bị khóa cứng, chuyển sang trạng thái *Đang chấm* và đẩy vào hàng đợi chấm điểm tự động (`FC.CBTL.CTD`).

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| FC.CBTL.LNB.CB.01 | **Người dùng (Sinh viên):** Mở bài tập tự luận của lớp học phần để vào màn hình **Làm bài & Nộp bài tự luận** (`SCR-EG-02`). | Thao tác |
| FC.CBTL.LNB.CB.02 | **Hệ thống:** Kiểm tra thời gian máy chủ hiện tại so với *Hạn nộp (Deadline)* và *Hạn đóng (Close Date)*, kiểm tra trạng thái bài nộp hiện tại của sinh viên và kiểm tra xem có bản nháp tự lưu gần nhất hay không để hiển thị giao diện làm bài cùng bảng tiêu chí barem công khai. | Tự động |
| FC.CBTL.LNB.CB.03 | **Người dùng (Sinh viên):** Chọn phương thức làm bài: soạn thảo nội dung bài tự luận trực tiếp vào khung soạn thảo văn bản (tối đa `50.000` ký tự) hoặc chọn tải lên 01 tệp bài làm (`.pdf` số hóa / tệp ảnh quét viết tay có dung lượng `> 0 KB` và `<= 20 MB`). | Thao tác |
| FC.CBTL.LNB.CB.04 | **Hệ thống:** Trong lúc sinh viên đang gõ văn bản, định kỳ mỗi `30 giây` tự động lưu bản nháp (*Auto-save*) kèm thông báo thời gian lưu gần nhất; nếu tải tệp đính kèm thì kiểm tra định dạng hợp lệ và dung lượng `> 0 KB` và `<= 20 MB`. | Tự động |
| FC.CBTL.LNB.CB.05 | **Người dùng (Sinh viên):** Nhấn nút **Nộp bài làm** để lưu bài nộp lên hệ thống. | Thao tác |
| FC.CBTL.LNB.CB.06 | **Hệ thống:** Kiểm tra đồng thời theo dấu thời gian máy chủ: (1) Thời điểm nộp bài còn trước *Hạn đóng*; (2) Bài nộp không bị rỗng (phải có nội dung văn bản sau khi cắt khoảng trắng thừa hoặc có tệp đính kèm hợp lệ `> 0 KB`). Nếu hợp lệ, hệ thống ghi nhận bản nộp (trong vòng dưới `200ms`), cập nhật trạng thái bài nộp thành **Đã nộp** (nếu thời điểm nộp sau *Hạn nộp* nhưng trước *Hạn đóng* thì gắn thêm nhãn cam **Nộp trễ**) và hiển thị nút **Nộp lại bài** cùng nút **Xác nhận nộp để chấm**. | Tự động |
| FC.CBTL.LNB.CB.07 | **Người dùng (Sinh viên):** Kiểm tra lại bài đã nộp, nhấn nút **Xác nhận nộp để chấm** và bấm **Đồng ý khóa bài** trên hộp thoại xác nhận rằng bài làm sẽ bị khóa vĩnh viễn để chuyển sang chấm điểm. | Thao tác |
| FC.CBTL.LNB.CB.08 | **Hệ thống:** Thực hiện trong một giao dịch nguyên tử: khóa vĩnh viễn quyền chỉnh sửa/nộp lại đối với bài nộp này, xóa bản nháp tạm, hiển thị thông báo *"Đã nộp bài thành công."*, chuyển trạng thái bài nộp từ *Đã nộp* sang **Đang chấm** và đẩy tác vụ vào hàng đợi chấm điểm tự động (`FC.CBTL.CTD`). | Tự động |

---

## 4. Bước thay thế (Alternate Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.CBTL.LNB.TD.01 | **Khôi phục hoặc bỏ qua bản nháp tự động lưu (Auto-save 30 giây) sau khi mất kết nối / tải lại trang:** Tại `CB.02`, nếu hệ thống phát hiện có bản nháp được tự động lưu trong phiên làm việc trước mà mới hơn bản đã lưu → **Hệ thống** hiển thị thanh thông báo (**Banner Khôi phục nháp**): *"Phát hiện bản nháp tự lưu lúc {HH:mm:ss}. Bạn có muốn khôi phục để làm tiếp không?"* → **Sinh viên** bấm **Khôi phục bản nháp** để nạp lại toàn bộ văn bản vào khung soạn thảo (hoặc bấm **Bỏ qua** để ẩn thanh thông báo). | Tương tác | CB.02 | CB.03 |
| FC.CBTL.LNB.TD.02 | **Sinh viên nộp lại bài mới đè lên bản Đã nộp trước khi khóa bài:** Tại `CB.06`, khi bài đang ở trạng thái *Đã nộp* (chưa bấm *Xác nhận nộp để chấm* và chưa chạm *Hạn đóng*), **Sinh viên** bấm **Nộp lại bài** và cập nhật văn bản/tệp mới → **Hệ thống** hiển thị hộp thoại cảnh báo: *"Bản nộp mới sẽ ghi đè hoàn toàn bài làm đã nộp trước đó. Bạn có chắc chắn muốn tiếp tục?"* → **Sinh viên** chọn **Đồng ý ghi đè** để cập nhật bản nộp mới nhất (và cập nhật lại mốc thời gian nộp cùng nhãn *Nộp trễ* nếu đã qua *Hạn nộp*). | Tương tác | CB.06 | CB.06 |
| FC.CBTL.LNB.TD.03 | **Tự động khóa bài và chuyển sang Đang chấm khi chạm mốc Hạn đóng (Close Date):** Khi đồng hồ máy chủ chạm mốc *Hạn đóng*: (a) Đối với sinh viên đang ở trạng thái *Đã nộp*, hệ thống thực hiện khóa nguyên tử bản nộp hiện có (chặn mọi yêu cầu nộp đè đồng thời), chuyển trạng thái sang **Đang chấm** và đẩy vào hàng đợi chấm tự động (`FC.CBTL.CTD`); (b) Đối với sinh viên đến mốc *Hạn đóng* mà vẫn ở trạng thái *Chưa nộp* (kể cả khi chỉ mới có bản nháp tự lưu nhưng chưa từng bấm *Nộp bài làm*), hệ thống tự động chuyển sang trạng thái **Không nộp bài** (`BR-02` của `MD.CBTL`). | Tự động | CB.06 | CB.08 |

---

## 5. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.CBTL.LNB.NL.01 | **Tệp đính kèm rỗng (`0 KB`), vượt quá dung lượng 20 MB hoặc sai định dạng cho phép (`E-EG-04`):** Tại `CB.04`, nếu sinh viên chọn tải lên tệp rỗng `0 KB`, dung lượng `> 20 MB` hoặc định dạng không nằm trong danh mục cho phép của bài tập (ví dụ `.zip`, `.exe`, `.docx`, hoặc tải ảnh `.jpg`/`.png` khi bài tập không bật chế độ viết tay OCR) → **Hệ thống** chặn tải tệp lên và hiển thị thông báo lỗi `E-EG-04`: *"Tệp vượt quá 20 MB hoặc không đúng định dạng cho phép. Vui lòng chọn tệp hợp lệ nhỏ hơn 20 MB."* | Tự động | CB.04 | Giữ nguyên `SCR-EG-02` |
| FC.CBTL.LNB.NL.02 | **Sinh viên bấm nộp bài khi đã qua mốc Hạn đóng (`E-EG-03`):** Tại `CB.02` hoặc `CB.05`, nếu thời điểm máy chủ hiện tại đã vượt qua mốc *Hạn đóng (Close Date)* của bài tập → **Hệ thống** vô hiệu hóa nút nộp bài, chặn lưu bài nộp và hiển thị thông báo lỗi `E-EG-03`: *"Bài tập đã đóng nhận bài lúc {Giờ_đóng}. Bạn không thể nộp thêm."* | Tự động | CB.02 / CB.05 | Kết thúc |
| FC.CBTL.LNB.NL.03 | **Sinh viên cố gắng nộp lại khi bài đã khóa để chấm (`E-EG-02`):** Tại `CB.02` hoặc `CB.06`, nếu bài nộp của sinh viên đã chuyển sang một trong các trạng thái đã khóa (*Đang chấm*, *Chờ GV duyệt*, *Đã duyệt*, *Chấm lỗi*, *Đã công bố*, *Đang phúc khảo*, *Đã công bố lại*) mà sinh viên gửi yêu cầu nộp lại → **Hệ thống** chặn thao tác và hiển thị thông báo lỗi `E-EG-02`: *"Bài của bạn đang được chấm hoặc đã được chấm nên không thể nộp lại."* | Tự động | CB.02 / CB.06 | Kết thúc |
| FC.CBTL.LNB.NL.04 | **Sinh viên bấm Hủy trên hộp thoại cảnh báo ghi đè bài cũ hoặc hộp thoại xác nhận khóa bài:** Tại `TD.02` hoặc `CB.07`, nếu **Sinh viên** nhấn **Hủy** trên hộp thoại xác nhận → **Hệ thống** đóng hộp thoại và bảo toàn nguyên vẹn trạng thái *Đã nộp* cùng bản bài làm hiện tại. | Thao tác | TD.02 / CB.07 | CB.06 |
| FC.CBTL.LNB.NL.05 | **Sinh viên bấm Nộp bài làm khi chưa nhập văn bản và chưa đính kèm tệp (Bài nộp rỗng):** Tại `CB.05` – `CB.06`, nếu khung soạn thảo văn bản trống (sau khi cắt khoảng trắng thừa) và cũng chưa có tệp bài làm hợp lệ nào được tải lên (hoặc văn bản vượt quá `50.000` ký tự) → **Hệ thống** chặn nộp bài và hiển thị thông báo nhắc: *"Vui lòng nhập nội dung bài làm (tối đa 50.000 ký tự) hoặc tải lên tệp đính kèm hợp lệ trước khi nộp bài."* | Tự động | CB.05 | CB.03 |

---

## 6. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ---------------- | -------- |
| 1 | BR.LNB.01 | **Cơ chế nộp bài 2 bước và khóa nguyên tử tại Hạn đóng (Tham chiếu `BR-02` của `MD.CBTL`):** Trước *Hạn đóng*, khi sinh viên bấm *Nộp bài làm*, bài ở trạng thái *Đã nộp* và được phép nộp đè sau khi xác nhận cảnh báo (nếu nộp sau *Hạn nộp* nhưng trước *Hạn đóng* thì gắn nhãn *Nộp trễ*). Khi sinh viên bấm *Xác nhận nộp để chấm* hoặc khi chạm mốc *Hạn đóng*, bài nộp bị khóa cứng trong một giao dịch nguyên tử và chuyển sang *Đang chấm* (sinh viên chưa từng bấm *Nộp bài làm* khi qua *Hạn đóng* chuyển sang *Không nộp bài*). Mọi thao tác nộp lại sau khi bài đã khóa bị chặn bởi `E-EG-02`, sau *Hạn đóng* bị chặn bởi `E-EG-03`. | Hệ thống / Sinh viên |
| 2 | BR.LNB.02 | **Tự động lưu nháp 30 giây, chặn bài rỗng và kiểm soát tệp tải lên 20 MB (Tham chiếu `BR-03` của `MD.CBTL`):** Nội dung soạn thảo trực tiếp (tối đa `50.000` ký tự) được tự động lưu nháp mỗi `30 giây` kèm thanh khôi phục khi mở lại trang. Tệp bài nộp chỉ chấp nhận `.pdf` văn bản số hóa ở chế độ chuẩn (và thêm `.jpg`, `.jpeg`, `.png`, `.pdf` ảnh quét khi bài tập bật chế độ mở rộng viết tay OCR) với dung lượng `> 0 KB` và `<= 20 MB` mỗi tệp (`E-EG-04`). Hệ thống không cho phép nộp bài rỗng. | Hệ thống |

---

## 7. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `FC.CBTL.LNB.XX` với `XX` = STT (2 chữ số). Màn hình áp dụng: `SCR-EG-02` (*Làm bài & Nộp bài tự luận*).

### 7.1. Khối Thông tin đề bài, Barem công khai & Thanh khôi phục nháp (Assignment Info & Draft Restore)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 1 | FC.CBTL.LNB.01 | Thông tin đề bài, Hạn nộp & Hạn đóng | Info Card | nvarchar | 5000 | Hiển thị dữ liệu từ `FC.CBTL.TDB` | Y | Y | N | Hiển thị tiêu đề, nội dung đề bài, *Hạn nộp*, *Hạn đóng* và bảng tiêu chí barem điểm để sinh viên bám sát khi làm bài | |
| 2 | FC.CBTL.LNB.02 | Huy hiệu trạng thái bài nộp | Status Badge | varchar | 40 | Mặc định: `Chưa nộp` | Y | Y | N | Hiển thị trạng thái: `Chưa nộp`, `Đã nộp`, `Đã nộp (Nộp trễ)`, `Đang chấm`, `Không nộp bài`... | |
| 3 | FC.CBTL.LNB.03 | Thanh thông báo khôi phục bản nháp tự lưu | Restore Banner | nvarchar | 300 | Ẩn mặc định; hiện khi có nháp 30s chưa nộp | N | Y | N | Nội dung: *"Phát hiện bản nháp tự lưu lúc {HH:mm:ss}. Bấm 'Khôi phục' để nạp lại nội dung."* kèm nút **Khôi phục** và nút **Bỏ qua** | Kích hoạt `TD.01` |

### 7.2. Khối Soạn thảo văn bản, Tải tệp đính kèm & Nộp bài (Submission Editor & Actions)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 4 | FC.CBTL.LNB.04 | Khung soạn thảo bài làm trực tiếp | Rich Text / Markdown Editor | nvarchar | 50000 | Tự động lưu nháp mỗi `30 giây`; tối đa `50.000` ký tự | N (nếu tải tệp) | N | N | Cho phép sinh viên gõ bài tự luận trực tiếp kèm bộ đếm số từ/ký tự và trạng thái `Đã tự động lưu nháp lúc HH:mm:ss` | |
| 5 | FC.CBTL.LNB.05 | Vùng kéo thả / Chọn tệp bài nộp | File Upload Dropzone | file | 20 MB | Chấp nhận `.pdf` (hoặc thêm `.jpg`, `.jpeg`, `.png` khi bật OCR), `> 0 KB` và `<= 20 MB` | N (nếu gõ chữ) | N | N | Kiểm tra định dạng và dung lượng; nếu vượt quá 20 MB, rỗng hoặc sai định dạng thì báo lỗi `E-EG-04` | |
| 6 | FC.CBTL.LNB.06 | Hộp thoại cảnh báo ghi đè bài nộp cũ | Confirm Dialog | nvarchar | 400 | Hiển thị khi bấm *Nộp lại bài* đè lên bản *Đã nộp* | N | Y | N | Nội dung: *"Tệp/bài làm mới sẽ ghi đè hoàn toàn bản đã nộp trước đó. Bạn có chắc chắn muốn tiếp tục?"* kèm nút **Đồng ý ghi đè** và **Hủy** | Kích hoạt `TD.02` |
| 7 | FC.CBTL.LNB.07 | Nộp bài làm / Nộp lại bài | Button | N/A | N/A | Secondary/Primary Button; khóa khi quá *Hạn đóng* | N | N | N | Nhấn để lưu bài làm ở trạng thái *Đã nộp* (phản hồi xác nhận `< 200ms`) | Kích hoạt `CB.05` |
| 8 | FC.CBTL.LNB.08 | Xác nhận nộp để chấm & Hộp thoại xác nhận khóa bài | Button & Confirm Modal | nvarchar | 350 | Primary Button; hiển thị khi đã có bản *Đã nộp* | N | N | N | Khi nhấn sẽ hiện hộp thoại xác nhận: *"Sau khi xác nhận nộp để chấm, bài làm sẽ bị khóa vĩnh viễn và không thể nộp lại. Bạn có chắc chắn?"* kèm nút **Đồng ý khóa bài** và **Hủy** | Kích hoạt `CB.07` → `CB.08` |

---

## 8. Giao diện

- **Màn hình tương ứng trên User Flow:** `SCR-EG-02` (*Làm bài & Nộp bài tự luận*) trong [docs/ai-essay-grading/srs/ai-essay-grading-userflow.md](../ai-essay-grading-userflow.md).
- **Thiết bị hỗ trợ:** Giao diện đáp ứng (*Responsive*) trên Desktop, Laptop, Tablet và Mobile.

---

## 9. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | -------------- | --------------- | ----- |
| MD.CBTL | Bước 2 | Thao tác / Tự động | Bài tập tự luận đã được xuất bản và sinh viên thuộc danh sách lớp học phần. | Bài làm được lưu ở trạng thái *Đã nộp* và chuyển sang khóa ở trạng thái *Đang chấm* khi sinh viên bấm *Xác nhận nộp để chấm* hoặc khi chạm mốc *Hạn đóng*. | Sinh viên làm bài (tự lưu nháp 30s), tải tệp $\le 20$ MB, nộp/nộp đè trước hạn đóng và khóa bài để đẩy vào hàng đợi chấm trên `SCR-EG-02`. |
