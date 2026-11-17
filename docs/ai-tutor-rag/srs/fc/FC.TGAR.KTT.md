---
type: fc-function
module: TGAR
fc_code: FC.TGAR.KTT
feature: ai-tutor-rag
status: draft
updated: 2026-11-15
links:
  - docs/ai-tutor-rag/srs/MD.TGAR.md
  - docs/ai-tutor-rag/srs/ai-tutor-rag-userflow.md
  - docs/ai-tutor-rag/ai-tutor-rag-brd.md
---

# FC.TGAR.KTT - Trợ giảng ảo hỏi đáp tài liệu môn học - Quản lý kho tri thức tài liệu lớp học

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------ | -------------- | -------- |
| 1 | 2026-11-15 | @pxt | Khởi tạo tài liệu đặc tả chức năng Quản lý kho tri thức tài liệu lớp học |
| 2 | 2026-11-15 | @senior-ba, @qa-reviewer, @tech-reviewer | Rà soát & cập nhật theo kết quả phản biện: loại bỏ hoàn toàn tên cột/thuật ngữ kỹ thuật (`page_number`, `overlap`, `Chunks`), bảo toàn chỉ mục bản cũ khi bản thay thế tại `TD.02` bị lỗi/hủy, đồng bộ trạng thái `Tạm ngưng` cho câu trả lời ghim (`FC.TGAR.GHM`) khi xóa/thay thế tài liệu, và làm rõ quy tắc cắt đoạn trang ngắn `< 300` từ |

---

## 2. Định nghĩa

Chức năng **Quản lý kho tri thức tài liệu lớp học** (`FC.TGAR.KTT`) cho phép **Giảng viên phụ trách lớp học phần** tải lên, theo dõi trạng thái xử lý, thay thế hoặc xóa các tài liệu bài giảng chính thống (Slide bài giảng, Giáo trình, Hướng dẫn thực hành định dạng `.pdf` có lớp văn bản số) để lập chỉ mục vào kho tri thức phân lập riêng của lớp học phần đó (`SCR-TR-03`), làm nguồn ngữ cảnh duy nhất cho Trợ giảng ảo trả lời sinh viên.

Khi giảng viên tải lên tệp `.pdf` hợp lệ ($\le 50$ MB, không đặt mật khẩu, có lớp văn bản số UTF-8), hệ thống lưu trữ tệp gốc, đẩy tác vụ xử lý ngầm để bóc tách nội dung theo từng trang, chia thành các đoạn văn bản từ `300` đến `500` từ (gối đầu `50` từ) gắn liền với số trang nguồn và lập chỉ mục vào kho tri thức riêng của lớp học phần. Vòng đời của mỗi tài liệu đi qua các trạng thái: `Đang tải lên` $\rightarrow$ `Đang xử lý` $\rightarrow$ `Đã sẵn sàng` (hoặc `Lỗi xử lý` / `Đã hủy`). Ngay khi lớp học phần có ít nhất `01` tài liệu đạt trạng thái *Đã sẵn sàng*, cổng hỏi đáp Trợ giảng ảo của sinh viên trong lớp tự động được mở khóa. Khi giảng viên xóa hoặc thay thế một tài liệu, hệ thống thu hồi ngay lập tức toàn bộ các đoạn chỉ mục tìm kiếm của phiên bản cũ trong một giao dịch nguyên tử.

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| FC.TGAR.KTT.CB.01 | **Người dùng (Giảng viên):** Truy cập không gian lớp học phần mình được phân công phụ trách và mở màn hình **Quản lý Kho tri thức Lớp học** (`SCR-TR-03`). | Thao tác |
| FC.TGAR.KTT.CB.02 | **Hệ thống:** Kiểm tra quyền giảng viên phụ trách lớp (`BR-12` của `MD.TGAR`) và hiển thị danh sách các tài liệu hiện có trong kho tri thức của lớp kèm trạng thái (*Đang tải lên*, *Đang xử lý*, *Đã sẵn sàng*, *Lỗi xử lý*, *Đã hủy*), dung lượng, số trang, số đoạn văn bản đã lập chỉ mục và thời gian cập nhật. | Tự động |
| FC.TGAR.KTT.CB.03 | **Người dùng (Giảng viên):** Nhấn nút **Tải lên tài liệu PDF mới** (hoặc kéo thả tệp vào khung tải lên) và chọn tệp bài giảng định dạng `.pdf` từ thiết bị cá nhân. | Thao tác |
| FC.TGAR.KTT.CB.04 | **Hệ thống:** Kiểm tra sơ bộ tệp tải lên: đúng phần mở rộng và định dạng `.pdf`, dung lượng `> 0 KB` và `<= 50 MB`, không bị khóa mật khẩu (nếu trùng tên với một tài liệu đang *Đã sẵn sàng* trong lớp thì gợi ý chuyển sang chế độ *Thay thế phiên bản mới* `TD.02`). Nếu hợp lệ, hệ thống ghi nhận bản ghi tài liệu ở trạng thái **Đang tải lên** và lưu tệp gốc vào kho lưu trữ của lớp học phần. | Tự động |
| FC.TGAR.KTT.CB.05 | **Hệ thống:** Chuyển trạng thái tài liệu sang **Đang xử lý**, hiển thị thanh tiến trình bóc tách trên bảng danh sách `SCR-TR-03` và đẩy tác vụ bóc tách - lập chỉ mục vào hàng đợi xử lý ngầm. | Tự động |
| FC.TGAR.KTT.CB.06 | **Hệ thống (Dịch vụ xử lý tài liệu chạy ngầm):** Kiểm tra tệp PDF có chứa lớp văn bản số UTF-8 hợp lệ (tối thiểu bình quân $\ge 20$ ký tự văn bản/trang trên các trang nội dung), bóc tách văn bản theo từng trang, cắt thành các đoạn từ `300` đến `500` từ (gối đầu `50` từ giữa hai đoạn liên tiếp; trường hợp trang cuối hoặc tài liệu ngắn dưới `300` từ thì giữ nguyên thành `01` đoạn riêng) gắn kèm tên tệp và số trang nguồn, sau đó sinh biểu diễn ngữ nghĩa và lưu vào kho tri thức riêng của lớp học phần. | Tự động |
| FC.TGAR.KTT.CB.07 | **Hệ thống:** Khi toàn bộ các đoạn văn bản của tài liệu đã được lập chỉ mục hoàn tất, hệ thống thực hiện trong một giao dịch nguyên tử: chuyển trạng thái tài liệu sang **Đã sẵn sàng**, cập nhật tổng số trang và tổng số đoạn văn bản đã lập chỉ mục trên `SCR-TR-03`, đồng thời tự động mở khóa cổng hỏi đáp Trợ giảng ảo (`FC.TGAR.HDS`) nếu đây là tài liệu *Đã sẵn sàng* đầu tiên của lớp. | Tự động |

---

## 4. Bước thay thế (Alternate Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.TGAR.KTT.TD.01 | **Giảng viên xóa một tài liệu khỏi kho tri thức lớp học:** Tại `CB.02`, **Giảng viên** nhấn nút **Xóa tài liệu** trên một dòng tài liệu và xác nhận trên hộp thoại cảnh báo → **Hệ thống** thực hiện trong một giao dịch nguyên tử: (1) Thu hồi ngay lập tức toàn bộ các đoạn dữ liệu tìm kiếm của tài liệu đó khỏi kho tri thức hoạt động của lớp (nhưng vẫn giữ bản lưu đoạn trích dẫn tĩnh cho các tin nhắn lịch sử đã trả lời trước đó theo `BR-06` của `MD.TGAR`); (2) Chuyển các mục *Câu trả lời chuẩn đã ghim (`FC.TGAR.GHM`)* đang tham chiếu duy nhất đến tài liệu này sang trạng thái *Tạm ngưng*; (3) Nếu sau khi xóa, lớp học phần không còn tài liệu nào ở trạng thái *Đã sẵn sàng* thì tự động khóa tạm thời ô nhập câu hỏi của sinh viên (`BR-01`, `BR-02` của `MD.TGAR`). | Tương tác | CB.02 | Kết thúc (Làm mới `SCR-TR-03`) |
| FC.TGAR.KTT.TD.02 | **Giảng viên tải lên phiên bản mới để thay thế tài liệu đã có:** Tại `CB.02` hoặc `CB.03`, **Giảng viên** chọn **Thay thế phiên bản mới** cho một tài liệu hiện có → **Hệ thống** đưa tệp mới qua đầy đủ các bước kiểm tra và bóc tách (`CB.04` $\rightarrow$ `CB.06`) trong khi **vẫn duy trì nguyên vẹn chỉ mục và trạng thái `Đã sẵn sàng` của phiên bản cũ** phục vụ sinh viên hỏi đáp; ngay khi phiên bản mới lập chỉ mục xong tại `CB.07`, hệ thống thực hiện hoán đổi nguyên tử: kích hoạt các đoạn chỉ mục của bản mới, thu hồi toàn bộ đoạn chỉ mục của bản cũ, đánh dấu các thẻ trích dẫn cũ là *"Tài liệu gốc đã thay đổi"* và chuyển các mục *Pinned FAQ (`FC.TGAR.GHM`)* có số trang tham chiếu vượt quá tổng số trang mới sang *Tạm ngưng*. | Tương tác | CB.02 / CB.03 | CB.04 |
| FC.TGAR.KTT.TD.03 | **Giảng viên hủy tiến trình hoặc đóng trình duyệt khi tài liệu đang tải lên / đang xử lý:** Tại `CB.04` hoặc `CB.05`, nếu **Giảng viên** nhấn nút **Hủy xử lý** (hoặc đóng trình duyệt làm ngắt luồng tải tệp lên tại `CB.04`) → **Hệ thống** dừng tác vụ ngầm ngay lập tức, tự động dọn dẹp sạch toàn bộ dữ liệu dở dang của lần tải đó và chuyển trạng thái bản ghi sang **Đã hủy** (nếu là bản thay thế của `TD.02` thì khôi phục hiển thị về phiên bản cũ đang *Đã sẵn sàng*). | Tương tác / Tự động | CB.04 / CB.05 | Kết thúc (Cập nhật `SCR-TR-03`) |
| FC.TGAR.KTT.TD.04 | **Giảng viên bấm Thử lại trên tài liệu bị lỗi xử lý hệ thống:** Tại `CB.02`, đối với tài liệu đang ở trạng thái *Lỗi xử lý* do gián đoạn dịch vụ lập chỉ mục tạm thời (`NL.03`), **Giảng viên** nhấn nút **Thử lại** → **Hệ thống** xóa sạch dữ liệu dở dang của lần lỗi trước và đẩy lại tác vụ về bước `CB.05`. | Tương tác | CB.02 | CB.05 |

---

## 5. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.TGAR.KTT.NL.01 | **Tệp tải lên sai định dạng, rỗng (`0 KB`), bị khóa mật khẩu hoặc vượt quá dung lượng 50 MB (`E-TR-04`):** Tại `CB.04`, nếu tệp không phải `.pdf`, dung lượng bằng `0 KB` hoặc `> 50 MB`, hoặc tệp PDF bị đặt mật khẩu bảo vệ → **Hệ thống** chặn tải lên ngay lập tức và hiển thị thông báo lỗi `E-TR-04`: *"File tài liệu không hợp lệ. Vui lòng tải lên file PDF có chứa văn bản (dung lượng dưới 50MB)."* | Tự động | CB.04 | Giữ nguyên `SCR-TR-03` |
| FC.TGAR.KTT.NL.02 | **Tệp PDF là bản quét thuần ảnh chụp không có lớp văn bản số (`E-TR-04`):** Tại `CB.06`, nếu dịch vụ bóc tách phát hiện tệp PDF chỉ chứa ảnh quét mà không đạt ngưỡng tối thiểu bình quân $\ge 20$ ký tự văn bản UTF-8/trang → **Hệ thống** dừng xử lý, dọn dẹp toàn bộ dữ liệu tạm của tệp mới (nếu đang thay thế tại `TD.02` thì giữ nguyên phiên bản cũ *Đã sẵn sàng*), chuyển trạng thái tệp lỗi sang **Lỗi xử lý** (không hiện nút *Thử lại*) và hiển thị thông báo lỗi `E-TR-04`: *"File tài liệu không hợp lệ. Vui lòng tải lên file PDF có chứa văn bản (dung lượng dưới 50MB)."* | Tự động | CB.06 | Giữ nguyên `SCR-TR-03` |
| FC.TGAR.KTT.NL.03 | **Gián đoạn dịch vụ lập chỉ mục ngữ nghĩa sau 3 lần tự động thử lại:** Tại `CB.04` – `CB.06`, nếu quá trình tải tệp bị đứt kết nối hoặc quá trình sinh biểu diễn ngữ nghĩa gặp sự cố kết nối sau 3 lần hệ thống tự động thử lại → **Hệ thống** tự động thu hồi mọi đoạn dữ liệu đã ghi một phần của lần xử lý đó (bảo toàn chỉ mục bản cũ nếu đang thực hiện `TD.02`), chuyển trạng thái tệp sang **Lỗi xử lý** kèm thông báo *"Không thể lập chỉ mục tài liệu do dịch vụ xử lý đang bận. Vui lòng nhấn 'Thử lại'."* và hiển thị nút **Thử lại**. | Tự động | CB.04 / CB.06 | Giữ nguyên `SCR-TR-03` |
| FC.TGAR.KTT.NL.04 | **Người dùng không phải Giảng viên phụ trách lớp học phần truy cập:** Tại `CB.02`, nếu sinh viên hoặc giảng viên không phụ trách lớp học phần cố truy cập `SCR-TR-03` → **Hệ thống** chặn truy cập theo `BR-12` của `MD.TGAR` và điều hướng về trang chủ môn học. | Tự động | CB.02 | Kết thúc |

---

## 6. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ---------------- | -------- |
| 1 | BR.KTT.01 | **Cô lập kho tri thức theo từng lớp học phần (Tham chiếu `BR-01`, `BR-12` của `MD.TGAR`):** Mỗi lớp học phần sở hữu một kho tri thức tài liệu độc lập tuyệt đối. Mọi đoạn văn bản được lập chỉ mục tại `FC.TGAR.KTT` bắt buộc phải gắn định danh lớp học phần và chỉ phục vụ truy xuất cho sinh viên của đúng lớp học phần đó. | Hệ thống |
| 2 | BR.KTT.02 | **Tiêu chuẩn kỹ thuật tệp PDF và quy tắc cắt đoạn gắn trang (Tham chiếu `BR-02` của `MD.TGAR`):** Tệp tài liệu bắt buộc có định dạng `.pdf`, dung lượng `<= 50 MB`, không đặt mật khẩu và có lớp văn bản số UTF-8 đạt tối thiểu bình quân `>= 20` ký tự/trang. Hệ thống cắt nhỏ văn bản thành các đoạn có độ dài từ `300` đến `500` từ, gối đầu `50` từ giữa hai đoạn liên tiếp (trường hợp trang cuối hoặc tài liệu ngắn dưới `300` từ thì giữ nguyên thành `01` đoạn chỉ mục riêng) và bắt buộc bảo toàn số trang nguồn trên từng đoạn để phục vụ trích dẫn. | Hệ thống |
| 3 | BR.KTT.03 | **Tính nguyên tử khi lập chỉ mục, hủy, thay thế và thu hồi tài liệu (Tham chiếu `BR-01`, `BR-02` của `MD.TGAR`):** Chỉ những tài liệu đã hoàn tất 100% quá trình lập chỉ mục và đạt trạng thái *Đã sẵn sàng* mới được đưa vào tập tìm kiếm của Trợ giảng ảo. Khi tài liệu mới bị lỗi/hủy giữa chừng, hệ thống chỉ dọn sạch dữ liệu dở dang của lần tải đó (nếu là bản thay thế cho tài liệu cũ đang hoạt động thì tuyệt đối giữ nguyên chỉ mục của bản cũ). Khi giảng viên xóa tài liệu, hệ thống thu hồi ngay toàn bộ đoạn chỉ mục của tài liệu đó; nếu lớp học phần không còn tài liệu nào *Đã sẵn sàng*, cổng hỏi đáp của sinh viên tự động chuyển sang trạng thái tạm khóa chờ học liệu. | Hệ thống |

---

## 7. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `FC.TGAR.KTT.XX` với `XX` = STT (2 chữ số). Màn hình áp dụng: `SCR-TR-03` (*Quản lý Kho tri thức Lớp học*).

### 7.1. Khối Tải lên Tài liệu & Trạng thái Cổng hỏi đáp của Lớp (Upload Zone & Readiness Banner)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 1 | FC.TGAR.KTT.01 | Nhãn trạng thái kích hoạt Trợ giảng ảo của lớp | Status Banner | nvarchar | 250 | Đổi màu Xanh lá (Khi có $\ge 1$ tài liệu *Đã sẵn sàng*) / Vàng cam (Khi `0` tài liệu *Đã sẵn sàng*) | Y | Y | N | Hiển thị: *"Trợ giảng ảo đang hoạt động ({M} tài liệu đã sẵn sàng)"* hoặc *"Trợ giảng ảo đang tạm khóa đối với sinh viên vì chưa có tài liệu nào ở trạng thái Đã sẵn sàng."* | Tuân thủ `BR.KTT.01` |
| 2 | FC.TGAR.KTT.02 | Khu vực kéo thả & Nút Tải lên tài liệu PDF mới | File Dropzone & Button | file (`.pdf`) | 50MB | Chỉ nhận `.pdf` $\le 50$ MB, có lớp văn bản số UTF-8 | Y (khi tải lên) | N | N | Bao gồm nút **Tải lên tài liệu PDF mới** và vùng kéo thả tệp trực tiếp (`CB.03`) | Kiểm tra `E-TR-04` |
| 3 | FC.TGAR.KTT.03 | Thông báo lỗi tải lên / xử lý tài liệu (`E-TR-04` / `NL.03`) | Error Alert Banner | nvarchar | 350 | Chỉ hiện khi tệp vi phạm `NL.01`, `NL.02` hoặc lỗi dịch vụ `NL.03` | N | Y | N | Với `NL.01`/`NL.02` (`E-TR-04`): *"File tài liệu không hợp lệ. Vui lòng tải lên file PDF có chứa văn bản (dung lượng dưới 50MB)."*; Với `NL.03`: *"Không thể lập chỉ mục tài liệu do dịch vụ xử lý đang bận. Vui lòng nhấn 'Thử lại'."* | Đáp ứng `AC.02` |

### 7.2. Khối Bảng Danh sách Tài liệu Kho tri thức Lớp học (Knowledge Base Document Table)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 4 | FC.TGAR.KTT.04 | Bảng danh sách tài liệu học phần | Data Table | N/A | N/A | Sắp xếp theo thời gian tải lên mới nhất | Y | Y | N | Các cột: `STT`, `Tên tài liệu (.pdf)`, `Phiên bản`, `Dung lượng (MB)`, `Số trang`, `Số đoạn văn bản đã lập chỉ mục`, `Trạng thái xử lý`, `Thời gian cập nhật`, `Thao tác` | |
| 5 | FC.TGAR.KTT.05 | Huy hiệu trạng thái xử lý tài liệu | Status Badge & Progress | nvarchar | 50 | 5 trạng thái: `Đang tải lên`, `Đang xử lý`, `Đã sẵn sàng`, `Lỗi xử lý`, `Đã hủy` | Y | Y | N | Hiển thị kèm thanh phần trăm tiến độ khi đang ở trạng thái `Đang tải lên` hoặc `Đang xử lý` | |
| 6 | FC.TGAR.KTT.06 | Thay thế phiên bản mới | Action Button & Modal | N/A | N/A | Hiển thị trên dòng tài liệu `Đã sẵn sàng` | N | N | N | Mở hộp thoại chọn tệp PDF phiên bản mới kèm thông báo giữ nguyên bản cũ trong lúc chờ hoán đổi nguyên tử (`TD.02`) | |
| 7 | FC.TGAR.KTT.07 | Hủy xử lý / Thử lại | Action Button | N/A | N/A | Hiện nút *Hủy xử lý* khi đang chạy (`TD.03`); hiện nút *Thử lại* khi `Lỗi xử lý` do dịch vụ (`NL.03`, `TD.04`) | N | N | N | Không hiển thị nút *Thử lại* đối với tệp bị từ chối do sai định dạng hoặc quét thuần ảnh (`E-TR-04`) | |
| 8 | FC.TGAR.KTT.08 | Xóa tài liệu & Hộp thoại xác nhận xóa | Action Button & Confirm Modal | nvarchar | 400 | Hiển thị cảnh báo thu hồi chỉ mục trước khi xóa | N | N | N | Cảnh báo: *"Xóa tài liệu này sẽ gỡ bỏ toàn bộ nội dung của tài liệu khỏi bộ nhớ tìm kiếm của Trợ giảng ảo và tạm ngưng các câu trả lời chuẩn đang tham chiếu tài liệu này. Bạn có chắc chắn muốn xóa?"* | Kích hoạt `TD.01` |

---

## 8. Giao diện

- **Màn hình tương ứng trên User Flow:** `SCR-TR-03` (*Quản lý Kho tri thức Lớp học*) trong [docs/ai-tutor-rag/srs/ai-tutor-rag-userflow.md](../ai-tutor-rag-userflow.md).
- **Thiết bị hỗ trợ:** Máy tính để bàn (*Desktop*) và Máy tính bảng (*Tablet*) dành cho Giảng viên.

---

## 9. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | -------------- | --------------- | ----- |
| MD.TGAR | Bước 1 | Thao tác / Tự động | Giảng viên đã đăng nhập và được phân công phụ trách lớp học phần. | Tài liệu PDF hợp lệ được cắt đoạn 300–500 từ gắn số trang, lập chỉ mục vào kho tri thức riêng của lớp và đạt trạng thái *Đã sẵn sàng*, mở khóa cổng hỏi đáp cho sinh viên. | Giảng viên tải lên, lập chỉ mục, thay thế hoặc xóa tài liệu PDF trong kho tri thức của lớp học phần trên màn hình `SCR-TR-03`. |
