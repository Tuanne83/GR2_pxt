---
type: fc-function
module: TGAR
fc_code: FC.TGAR.QLP
feature: ai-tutor-rag
status: draft
updated: 2026-11-15
links:
  - docs/ai-tutor-rag/srs/MD.TGAR.md
  - docs/ai-tutor-rag/srs/ai-tutor-rag-userflow.md
  - docs/ai-tutor-rag/ai-tutor-rag-brd.md
---

# FC.TGAR.QLP - Trợ giảng ảo hỏi đáp tài liệu môn học - Quản lý phiên trò chuyện đa chủ đề và xóa mềm ẩn danh

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------ | -------------- | -------- |
| 1 | 2026-11-15 | @pxt | Khởi tạo tài liệu đặc tả chức năng Quản lý phiên trò chuyện đa chủ đề và xóa mềm ẩn danh |
| 2 | 2026-11-15 | @senior-ba, @qa-reviewer, @tech-reviewer | Rà soát & cập nhật theo kết quả phản biện: chặn tạo trùng phiên rỗng liên tiếp tại `CB.05`, làm rõ hành vi chuyển phiên khi đang có luồng truyền phản hồi tại `TD.01`, chốt thông báo lỗi độ dài tên phiên `1–100` ký tự tại `NL.02`, sửa `Trước`/`Sau` tại `TD.04` & `NL.04`, và tách bảng `7.1` & `7.2` |

---

## 2. Định nghĩa

Chức năng **Quản lý phiên trò chuyện đa chủ đề và xóa mềm ẩn danh** (`FC.TGAR.QLP`) cung cấp cho **Sinh viên** thanh danh sách bên trái trên màn hình không gian Trợ giảng ảo (`SCR-TR-01`) để tạo mới nhiều phiên trò chuyện độc lập theo từng chương/chủ đề của môn học, chuyển đổi qua lại giữa các phiên, đổi tên phiên cho dễ tra cứu và xóa phiên trò chuyện theo cơ chế **Xóa mềm & Ẩn danh** (*Soft Delete & Anonymization*).

Mỗi phiên trò chuyện hoạt động như một không gian ngữ cảnh độc lập: hệ thống chỉ duy trì bộ nhớ tối đa `5` lượt hỏi đáp gần nhất trong phạm vi cùng một phiên đó và cô lập hoàn toàn ngữ cảnh giữa các phiên khác nhau để tránh nhiễu chéo chủ đề. Khi sinh viên thực hiện xóa một phiên trò chuyện, hệ thống ẩn vĩnh viễn phiên đó khỏi giao diện cá nhân của sinh viên, đồng thời cắt bỏ liên kết định danh người hỏi trên các bản ghi câu hỏi thuộc phiên đó nhưng vẫn bảo toàn nội dung câu hỏi đã ẩn danh để không làm sai lệch số liệu thống kê Top 5 chủ đề thắc mắc của lớp học phần (`FC.TGAR.TKV`).

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| FC.TGAR.QLP.CB.01 | **Người dùng (Sinh viên):** Truy cập mục **Trợ giảng ảo** trong không gian lớp học phần mà sinh viên đã ghi danh (`SCR-TR-01`). | Thao tác |
| FC.TGAR.QLP.CB.02 | **Hệ thống:** Kiểm tra quyền ghi danh của sinh viên trong lớp học phần (`BR-12` của `MD.TGAR`), truy vấn danh sách các phiên trò chuyện chưa bị xóa mềm của sinh viên đó trong lớp học phần (sắp xếp theo thời điểm tương tác gần nhất lên đầu) và kiểm tra trạng thái kho tri thức của lớp (`BR-01` của `MD.TGAR`). | Tự động |
| FC.TGAR.QLP.CB.03 | **Hệ thống:** Hiển thị thanh danh sách phiên trò chuyện ở cột bên trái của màn hình `SCR-TR-01` và tự động mở phiên trò chuyện gần nhất (hoặc khởi tạo sẵn một phiên mới trống nếu sinh viên chưa có phiên nào). | Tự động |
| FC.TGAR.QLP.CB.04 | **Người dùng (Sinh viên):** Nhấn nút **+ Tạo cuộc trò chuyện mới** trên đầu thanh danh sách phiên bên trái khi muốn bắt đầu hỏi sang một chương hoặc chủ đề học tập mới. | Thao tác |
| FC.TGAR.QLP.CB.05 | **Hệ thống:** Kiểm tra nếu sinh viên đã có sẵn một phiên *"Cuộc trò chuyện mới"* đang hoàn toàn trống (chưa gửi câu hỏi nào) thì chuyển thẳng tiêu điểm về phiên trống đó; nếu chưa có thì khởi tạo một phiên trò chuyện mới với ngữ cảnh hoàn toàn trống (tách biệt độc lập với lịch sử của các phiên trước đó), đặt tên mặc định là *"Cuộc trò chuyện mới"* và chuyển vùng hội thoại trung tâm sang phiên mới này. | Tự động |
| FC.TGAR.QLP.CB.06 | **Hệ thống:** Ngay sau khi sinh viên gửi câu hỏi hợp lệ đầu tiên trong phiên đang mang tên mặc định *"Cuộc trò chuyện mới"* (thông qua `FC.TGAR.HDS`), hệ thống tự động trích xuất từ khóa chính của câu hỏi đầu tiên để đặt tiêu đề gợi nhớ cho phiên trò chuyện (tối đa `80` ký tự, ví dụ: *"Cơ chế cấp phát bộ nhớ động & Con trỏ"*). | Tự động |

---

## 4. Bước thay thế (Alternate Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.TGAR.QLP.TD.01 | **Chuyển đổi qua lại giữa các phiên trò chuyện hiện có:** Tại `CB.03`, **Sinh viên** nhấp chọn một phiên trò chuyện cũ trong danh sách cột trái → **Hệ thống** tải lại toàn bộ lịch sử tin nhắn cùng các thẻ trích dẫn PDF của phiên đó lên vùng hội thoại trung tâm và nạp tối đa `5` lượt hỏi đáp gần nhất của riêng phiên đó làm ngữ cảnh tiếp nối (nếu một phiên khác của sinh viên đang truyền câu trả lời dở dang, luồng truyền ở phiên cũ vẫn hoàn tất ngầm và nút *Gửi câu hỏi* ở mọi phiên của sinh viên tạm khóa cho đến khi luồng hiện tại hoàn tất theo `BR-08` của `MD.TGAR`). | Tương tác | CB.03 | Kết thúc |
| FC.TGAR.QLP.TD.02 | **Sinh viên chủ động đổi tên phiên trò chuyện:** Tại `CB.03`, **Sinh viên** nhấp biểu tượng **Đổi tên** trong menu thao tác của một dòng phiên trò chuyện, nhập tên mới (từ `1` đến `100` ký tự sau khi cắt khoảng trắng thừa) và nhấn `Enter` / Lưu → **Hệ thống** cập nhật tên hiển thị mới cho phiên trò chuyện đó trên thanh danh sách. | Tương tác | CB.03 | Kết thúc |
| FC.TGAR.QLP.TD.03 | **Sinh viên xóa phiên trò chuyện (Cơ chế Xóa mềm & Ẩn danh):** Tại `CB.03`, **Sinh viên** nhấp biểu tượng **Xóa phiên** trên một dòng phiên trò chuyện và nhấn **Xác nhận xóa** trên hộp thoại xác nhận → **Hệ thống** thực hiện trong một giao dịch nguyên tử: (1) Nếu phiên đó đang có câu trả lời truyền dở dang thì ngắt tiến trình sinh văn bản ngay lập tức; (2) Đánh dấu trạng thái phiên trò chuyện là *Đã xóa mềm (Soft-deleted)* để ẩn vĩnh viễn khỏi danh sách cá nhân của sinh viên; (3) Xóa bỏ thông tin định danh sinh viên khỏi các câu hỏi thuộc phiên đó nhưng giữ lại nội dung câu hỏi ẩn danh cùng nhãn chủ đề để phục vụ thống kê toàn lớp (`BR-09` của `MD.TGAR`). | Tương tác | CB.03 | Kết thúc (Chuyển sang phiên kế tiếp hoặc phiên trống mới) |
| FC.TGAR.QLP.TD.04 | **Khởi tạo hoặc tiếp nối phiên trò chuyện khi mở từ Ngăn kéo Lộ trình học tập (`MD.LTHT`):** Khi sinh viên bấm nút *Hỏi Trợ giảng AI* từ nhiệm vụ tuần trên lộ trình học tập (`FC.LTHT.HTG`) → **Hệ thống** tự động mở hoặc tạo phiên trò chuyện gắn với tên chủ đề tuần đang học, hiển thị nhãn ngữ cảnh trang bài giảng và điền sẵn câu hỏi gợi ý vào ô nhập để chờ sinh viên nhấn gửi tại `FC.TGAR.HDS.CB.01`. | Tự động | CB.01 | Kết thúc (Chuyển sang `FC.TGAR.HDS.CB.01`) |

---

## 5. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.TGAR.QLP.NL.01 | **Lớp học phần chưa có tài liệu nào ở trạng thái Đã sẵn sàng:** Tại `CB.02` – `CB.03`, nếu kho tri thức của lớp học phần hiện chưa có bất kỳ tài liệu PDF nào đạt trạng thái *Đã sẵn sàng* (`FC.TGAR.KTT`) → **Hệ thống** vẫn hiển thị lịch sử các phiên cũ (nếu có) ở chế độ xem lại nhưng khóa tạm thời ô nhập câu hỏi mới kèm thông báo: *"Trợ giảng ảo của lớp hiện chưa sẵn sàng do Giảng viên đang cập nhật tài liệu bài giảng. Bạn vui lòng quay lại sau nhé!"* (`BR-01` của `MD.TGAR`). | Tự động | CB.02 | Giữ nguyên `SCR-TR-01` (Khóa ô nhập) |
| FC.TGAR.QLP.NL.02 | **Tên phiên trò chuyện khi đổi tên bị bỏ trống hoặc vượt quá 100 ký tự:** Tại `TD.02`, nếu tên phiên sau khi cắt khoảng trắng thừa có độ dài `< 1` ký tự hoặc `> 100` ký tự khi sinh viên nhấn Lưu / `Enter` → **Hệ thống** chặn lưu, giữ ô nhập ở chế độ sửa kèm viền đỏ và hiển thị thông báo lỗi: *"Tên cuộc trò chuyện phải từ 1 đến 100 ký tự."* (Nếu sinh viên nhấn phím `Esc` hoặc nhấp ra ngoài thì khôi phục lại tên hợp lệ trước đó). | Tự động | TD.02 | TD.02 |
| FC.TGAR.QLP.NL.03 | **Sinh viên nhấn Hủy bỏ trên hộp thoại xác nhận xóa phiên:** Tại `TD.03`, nếu sinh viên nhấn **Hủy bỏ** → **Hệ thống** đóng hộp thoại xác nhận và giữ nguyên phiên trò chuyện trong danh sách. | Thao tác | TD.03 | CB.03 |
| FC.TGAR.QLP.NL.04 | **Sinh viên cố truy cập trái phép phiên trò chuyện của người khác hoặc lớp chưa ghi danh:** Tại `CB.02` hoặc `TD.01`, nếu phát hiện truy cập phiên trò chuyện không thuộc quyền sở hữu của sinh viên hiện tại → **Hệ thống** chặn truy cập ngay lập tức theo `BR-12` của `MD.TGAR`. | Tự động | CB.02 / TD.01 | Kết thúc |

---

## 6. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ---------------- | -------- |
| 1 | BR.QLP.01 | **Cô lập ngữ cảnh giữa các phiên, giới hạn cửa sổ nhớ 5 lượt và chống tạo phiên rỗng trùng lặp (Tham chiếu `BR-05` của `MD.TGAR`):** Mỗi phiên trò chuyện chỉ lưu giữ và truyền tối đa `5` cặp hỏi - đáp gần nhất trong chính phiên đó làm ngữ cảnh hội thoại cho câu hỏi tiếp theo. Các phiên trò chuyện khác nhau của cùng một sinh viên hoàn toàn độc lập, không chia sẻ chéo bộ nhớ ngữ cảnh. Nếu sinh viên đã có sẵn 01 phiên mới đang trống (chưa có tin nhắn), thao tác bấm *Tạo cuộc trò chuyện mới* sẽ điều hướng về phiên trống đó thay vì tạo bản ghi rỗng trùng lặp. | Hệ thống |
| 2 | BR.QLP.02 | **Chính sách Xóa mềm và Bảo toàn dữ liệu thống kê ẩn danh (Tham chiếu `BR-09`, `BR-10` của `MD.TGAR`):** Khi sinh viên xóa một phiên trò chuyện, hệ thống tuyệt đối không xóa cứng dữ liệu thống kê chủ đề câu hỏi của lớp mà thực hiện xóa mềm (*Soft Delete*) để ẩn vĩnh viễn phiên đó khỏi danh sách của sinh viên, đồng thời cắt đứt liên kết định danh cá nhân của sinh viên khỏi các câu hỏi trong phiên đã xóa. | Hệ thống |
| 3 | BR.QLP.03 | **Phân quyền sở hữu phiên trò chuyện cá nhân (Tham chiếu `BR-12` của `MD.TGAR`):** Sinh viên chỉ được xem, đổi tên và xóa các phiên trò chuyện do chính mình tạo ra trong lớp học phần đã ghi danh; ngay cả giảng viên phụ trách lớp cũng không được xem nội dung lịch sử các phiên trò chuyện cá nhân của từng sinh viên. | Hệ thống |

---

## 7. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `FC.TGAR.QLP.XX` với `XX` = STT (2 chữ số). Màn hình áp dụng: Cột danh sách phiên bên trái trên `SCR-TR-01` (*Không gian Trợ giảng ảo Đa phiên*).

### 7.1. Khối Thanh Danh sách Phiên trò chuyện & Tìm kiếm (Session Sidebar & Inline Rename)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 1 | FC.TGAR.QLP.01 | + Tạo cuộc trò chuyện mới | Button | N/A | N/A | Primary Full-width Button trên đầu Sidebar trái | N | N | N | Nhấn để khởi tạo một phiên trò chuyện mới độc lập ngữ cảnh (`CB.04`); khóa tạm thời nếu đang có câu trả lời đang truyền dở dang | |
| 2 | FC.TGAR.QLP.02 | Ô tìm kiếm nhanh phiên trò chuyện | Search Input | nvarchar | 100 | Placeholder: *Tìm cuộc trò chuyện theo chủ đề...* | N | N | N | Lọc tức thì không phân biệt hoa thường/dấu theo tiêu đề phiên; hiện *"Không tìm thấy cuộc trò chuyện phù hợp"* nếu không khớp | |
| 3 | FC.TGAR.QLP.03 | Danh sách các phiên trò chuyện theo chủ đề | Session List | nvarchar | 100 | Nhóm theo thời gian: *Hôm nay*, *7 ngày qua*, *Trước đó* | Y | Y | N | Mỗi mục hiển thị tiêu đề phiên trò chuyện, dấu hiệu phiên đang mở và nút menu thao tác | Chỉ hiển thị phiên chưa xóa mềm |
| 4 | FC.TGAR.QLP.04 | Nút Menu thao tác phiên (`...`) | Icon Menu Button | N/A | N/A | Hiển thị trên từng dòng phiên trò chuyện | N | N | N | Mở menu gồm 2 tùy chọn: **Đổi tên** (`TD.02`) và **Xóa cuộc trò chuyện** (`TD.03`) | |
| 5 | FC.TGAR.QLP.05 | Ô nhập đổi tên phiên trò chuyện tại chỗ & Nhắc lỗi | Inline Text Input | nvarchar | 100 | Hiển thị khi bấm *Đổi tên* (`TD.02`); ràng buộc `1–100` ký tự | Y (khi sửa) | N | N | Nếu `< 1` hoặc `> 100` ký tự thì chặn lưu và báo lỗi: *"Tên cuộc trò chuyện phải từ 1 đến 100 ký tự."* (`NL.02`); nhấn `Esc` để khôi phục tên cũ | |

### 7.2. Khối Hộp thoại Xác nhận Xóa mềm & Trạng thái Kho tri thức (Modals & Context Banners)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 6 | FC.TGAR.QLP.06 | Hộp thoại Xác nhận xóa phiên trò chuyện | Confirm Modal | nvarchar | 300 | Hiển thị khi bấm *Xóa cuộc trò chuyện* (`TD.03`) | N | Y | N | Nội dung: *"Bạn có chắc chắn muốn xóa cuộc trò chuyện '{Tên phiên}' khỏi danh sách cá nhân không? Thao tác này không thể hoàn tác."* kèm nút **Xác nhận xóa** và **Hủy bỏ** | Đáp ứng `AC.09` |
| 7 | FC.TGAR.QLP.07 | Khung thông báo khi Kho tri thức lớp chưa sẵn sàng | Readiness Empty Banner | nvarchar | 300 | Chỉ hiện khi lớp có `0` tài liệu *Đã sẵn sàng* (`NL.01`) | N | Y | N | Nội dung: *"Trợ giảng ảo của lớp hiện chưa sẵn sàng do Giảng viên đang cập nhật tài liệu bài giảng. Bạn vui lòng quay lại sau nhé!"* | Tuân thủ `BR-01` |
| 8 | FC.TGAR.QLP.08 | Nhãn ngữ cảnh Chủ đề tuần (Khi mở từ Lộ trình học tập) | Context Pill | nvarchar | 200 | Chỉ hiện khi mở từ nhiệm vụ tuần `MD.LTHT` (`TD.04`) | N | Y | N | Hiển thị: *"Đang hỏi theo ngữ cảnh: {Tên chủ đề tuần} ({Tên_tài_liệu.pdf}, trang {A}–{B})"* | Hỗ trợ `TD.04` |

---

## 8. Giao diện

- **Màn hình tương ứng trên User Flow:** Cột danh sách phiên bên trái của màn hình `SCR-TR-01` (*Không gian Trợ giảng ảo Đa phiên - Student Chat Workspace*) trong [docs/ai-tutor-rag/srs/ai-tutor-rag-userflow.md](../ai-tutor-rag-userflow.md).
- **Thiết bị hỗ trợ:** Cột cố định bên trái trên Desktop (`>= 1024px`) và thu gọn thành ngăn kéo trượt (*Collapsible Left Drawer*) trên Tablet / Mobile.

---

## 9. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | -------------- | --------------- | ----- |
| MD.TGAR | Bước 2, Bước 6 | Thao tác / Tự động | Sinh viên đã đăng nhập và có trong danh sách lớp học phần. | Phiên trò chuyện mới được khởi tạo độc lập ngữ cảnh, được đổi tên hoặc được xóa mềm ẩn danh đúng quy tắc `BR-09`. | Sinh viên tạo mới, chuyển đổi, đổi tên và xóa mềm các phiên trò chuyện theo chủ đề trên màn hình `SCR-TR-01`. |
