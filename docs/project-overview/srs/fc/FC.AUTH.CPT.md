---
type: fc-function
module: AUTH
fc_code: FC.AUTH.CPT
feature: project-overview
status: draft
updated: 2026-11-15
links:
  - docs/project-overview/srs/MD.AUTH.md
  - docs/project-overview/srs/project-overview-userflow.md
  - docs/project-overview/usecases/uc-provision-user-account.md
  - docs/project-overview/html-wireframe/scr-ad-01-modal.html
---

# FC.AUTH.CPT - Xác thực và Quản trị Tài khoản - Cấp phát tài khoản người dùng đơn lẻ và hàng loạt

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------ | -------------- | -------- |
| 1 | 2026-11-15 | @pxt | Khởi tạo tài liệu đặc tả chức năng Cấp phát tài khoản người dùng đơn lẻ và hàng loạt, đối chiếu Wireframe `SCR-AD-01-M2` |
| 2 | 2026-11-15 | @senior-ba, @qa-reviewer, @tech-reviewer | Rà soát & cập nhật v2: đồng bộ hộp chọn *Khoa / Viện trực thuộc* và nhãn *Tạo thông báo nội bộ chào mừng* trên `SCR-AD-01-M2`, chuyển trường Khoa/Viện sang khóa ngoại tham chiếu thực thể `Department`, bổ sung thời hạn `30` ngày cho mật khẩu khởi tạo và làm rõ kiểm tra tệp rỗng (`0` dòng dữ liệu) |

---

## 2. Định nghĩa

Chức năng **Cấp phát tài khoản người dùng đơn lẻ và hàng loạt** (`FC.AUTH.CPT`) cho phép **Quản trị viên (`Admin`)** khởi tạo tài khoản định danh tập trung cho **Sinh viên**, **Giảng viên** hoặc **Quản trị viên** thông qua hai phương thức trên màn hình `SCR-AD-01`: (1) Tạo mới từng tài khoản trên hộp thoại `SCR-AD-01-M2` (*Thêm người dùng & Cấp phát tài khoản*) và (2) Nhập danh sách tài khoản hàng loạt từ tệp bảng tính (`.xlsx`, `.csv`).

Khi mở hộp thoại tạo mới, hệ thống tự động sinh sẵn một chuỗi mật khẩu khởi tạo ngẫu nhiên dài `12` ký tự (cho phép Quản trị viên bấm *Sinh lại*, *Sao chép* hoặc tự chỉnh sửa miễn đạt độ dài từ `9` đến `64` ký tự). Khi Quản trị viên xác nhận cấp phát, hệ thống kiểm tra tính duy nhất của Mã định danh học vụ (MSSV / MSGV / Mã Admin) và Email tổ chức, liên kết tài khoản với đơn vị Khoa/Viện trực thuộc, khởi tạo tài khoản ở trạng thái **Chờ kích hoạt** (bắt buộc đổi mật khẩu ở lần đăng nhập đầu tiên trong thời hạn `30` ngày theo `BR-03`), tạo thông báo nội bộ chào mừng (nếu tích chọn), ghi vết vào nhật ký kiểm toán hệ thống và cung cấp thông tin đăng nhập để Quản trị viên bàn giao cho người dùng.

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| FC.AUTH.CPT.CB.01 | **Người dùng (Quản trị viên):** Truy cập màn hình **Quản trị Người dùng & Tài khoản** (`SCR-AD-01`) và nhấn nút **+ Thêm người dùng mới**. | Thao tác |
| FC.AUTH.CPT.CB.02 | **Hệ thống:** Kiểm tra quyền Quản trị viên và mở hộp thoại **Thêm người dùng & Cấp phát tài khoản** (`SCR-AD-01-M2`), mặc định chọn vai trò *Sinh viên (Student)*, tải danh sách *Khoa / Viện trực thuộc* và tự động sinh sẵn một chuỗi **Mật khẩu khởi tạo** ngẫu nhiên `12` ký tự. | Tự động |
| FC.AUTH.CPT.CB.03 | **Người dùng (Quản trị viên):** Chọn **Vai trò tài khoản** (*Sinh viên*, *Giảng viên* hoặc *Quản trị viên*), nhập **Họ và tên**, **Mã định danh (MSSV / MSGV / Mã Admin)**, **Email tổ chức / Tên đăng nhập** và chọn **Khoa / Viện trực thuộc** từ danh mục. | Thao tác |
| FC.AUTH.CPT.CB.04 | **Người dùng (Quản trị viên):** Giữ nguyên chuỗi mật khẩu khởi tạo tự sinh (hoặc nhấn **Sinh lại** để lấy chuỗi ngẫu nhiên khác, hoặc chỉnh sửa trực tiếp chuỗi mật khẩu), nhấn **Sao chép** để lưu lại mật khẩu bàn giao, tùy chọn bật/tắt ô *Tạo thông báo nội bộ (In-app) chào mừng khi người dùng đăng nhập lần đầu* và nhấn nút **Tạo tài khoản & Cấp phát**. | Thao tác |
| FC.AUTH.CPT.CB.05 | **Hệ thống:** Chuẩn hóa dữ liệu đầu vào (cắt khoảng trắng thừa, chuẩn hóa chữ thường cho Email) và kiểm tra: (1) Đầy đủ các trường bắt buộc (*Vai trò*, *Họ và tên*, *Mã định danh*, *Email tổ chức*, *Khoa/Viện*); (2) Định dạng Email hợp lệ; (3) Mật khẩu khởi tạo có độ dài từ `9` đến `64` ký tự (trên 8 ký tự) và không chứa khoảng trắng; (4) Mã định danh và Email tổ chức chưa từng tồn tại trên hệ thống. | Tự động |
| FC.AUTH.CPT.CB.06 | **Hệ thống:** Thực hiện trong một giao dịch nguyên tử: lưu bản ghi tài khoản mới với trạng thái **Chờ kích hoạt** (bật cờ bắt buộc đổi mật khẩu lần đầu và đặt thời hạn hiệu lực mật khẩu khởi tạo là `30` ngày), mã hóa một chiều mật khẩu khởi tạo, tạo bản ghi thông báo nội bộ chào mừng (nếu tích chọn) và ghi 01 dòng vào nhật ký kiểm toán hệ thống (`AuditLog`). | Tự động |
| FC.AUTH.CPT.CB.07 | **Hệ thống:** Đóng hộp thoại tạo mới, làm mới danh sách người dùng trên `SCR-AD-01` và hiển thị hộp thông báo kết quả cấp phát kèm nút **Sao chép thông tin tài khoản** để Quản trị viên bàn giao cho người dùng. | Tự động |

---

## 4. Bước thay thế (Alternate Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.AUTH.CPT.TD.01 | **Quản trị viên nhập danh sách tài khoản hàng loạt từ tệp bảng tính (`.xlsx`, `.csv`):** Tại `CB.01`, **Quản trị viên** nhấn nút **Nhập danh sách hàng loạt (Import Excel/CSV)**, tải tệp mẫu chuẩn (nếu cần) và chọn tệp danh sách người dùng ($\le 10$ MB, từ `1` đến tối đa `500` dòng dữ liệu/lần) → **Hệ thống** kiểm tra cấu trúc cột bắt buộc (*Vai trò*, *Họ và tên*, *Mã định danh*, *Email tổ chức*, *Mã Khoa/Viện*), kiểm tra từng dòng dữ liệu (bao gồm kiểm tra trùng lặp với CSDL và trùng lặp giữa các dòng ngay trong tệp) và tự động sinh mật khẩu khởi tạo ngẫu nhiên `12` ký tự cho các dòng hợp lệ → **Hệ thống** hiển thị bảng xem trước kết quả kiểm tra (tổng số dòng hợp lệ, danh sách các dòng bị lỗi/trùng lặp kèm lý do chi tiết) → **Quản trị viên** nhấn **Xác nhận tạo `{N}` tài khoản hợp lệ** → **Hệ thống** khởi tạo đồng loạt toàn bộ `{N}` tài khoản hợp lệ ở trạng thái *Chờ kích hoạt* (hạn `30` ngày) trong một giao dịch nguyên tử, ghi nhật ký kiểm toán và cho phép Quản trị viên **Tải xuống tệp kết quả bàn giao (`.xlsx` / `.csv`)** chứa mật khẩu khởi tạo ngay tại phiên thao tác (`BR-08`, `BR-09`). | Tương tác | CB.01 | Kết thúc (Làm mới `SCR-AD-01`) |
| FC.AUTH.CPT.TD.02 | **Quản trị viên bấm Sinh lại hoặc Sao chép mật khẩu khởi tạo trên hộp thoại `SCR-AD-01-M2`:** Tại `CB.04`, khi **Quản trị viên** nhấn nút **Sinh lại** → **Hệ thống** tạo ngay một chuỗi mật khẩu ngẫu nhiên `12` ký tự mới vào ô mật khẩu; khi nhấn nút **Sao chép** → **Hệ thống** chép chuỗi mật khẩu vào bộ nhớ tạm và hiển thị nhãn *"Đã sao chép!"*. | Tương tác | CB.04 | CB.04 |
| FC.AUTH.CPT.TD.03 | **Quản trị viên hủy bỏ thao tác thêm mới hoặc hủy nhập hàng loạt:** Tại `CB.03` – `CB.04` (hoặc tại bảng xem trước của `TD.01`), **Quản trị viên** nhấn nút **Hủy bỏ** (hoặc nút đóng `×`) → **Hệ thống** đóng hộp thoại mà không lưu bất kỳ bản ghi tài khoản nào. | Tương tác | CB.03 / TD.01 | Quay về `SCR-AD-01` |

---

## 5. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.AUTH.CPT.NL.01 | **Trùng Mã định danh (MSSV / MSGV / Mã Admin) hoặc trùng Email tổ chức (`E-AU-05`):** Tại `CB.05`, nếu Mã định danh hoặc Email tổ chức đã tồn tại trong cơ sở dữ liệu → **Hệ thống** từ chối lưu, đánh dấu viền đỏ tại trường bị trùng trên hộp thoại `SCR-AD-01-M2` và hiển thị thông báo lỗi `E-AU-05`: *"Mã định danh hoặc Email tổ chức đã tồn tại trên hệ thống. Vui lòng kiểm tra lại."* | Tự động | CB.05 | Giữ nguyên `SCR-AD-01-M2` |
| FC.AUTH.CPT.NL.02 | **Bỏ trống trường bắt buộc, sai định dạng Email hoặc mật khẩu khởi tạo do Admin sửa ngoài khoảng 9–64 ký tự (`E-AU-03`):** Tại `CB.05`, nếu thiếu *Họ và tên*, *Mã định danh*, *Email tổ chức*, *Khoa/Viện*, hoặc chuỗi mật khẩu khởi tạo sau khi Quản trị viên chỉnh sửa có độ dài $\le 8$ ký tự / $> 64$ ký tự / chứa khoảng trắng → **Hệ thống** chặn lưu và hiển thị thông báo lỗi chỉ rõ trường chưa hợp lệ (`E-AU-03` đối với mật khẩu). | Tự động | CB.05 | Giữ nguyên `SCR-AD-01-M2` |
| FC.AUTH.CPT.NL.03 | **Tệp danh sách nhập hàng loạt sai định dạng, rỗng (`0` dòng dữ liệu), vượt quá 10 MB / 500 dòng hoặc thiếu cột bắt buộc (`E-AU-06`):** Tại `TD.01`, nếu tệp tải lên không phải `.xlsx` hoặc `.csv`, dung lượng `= 0 byte` hoặc `> 10 MB`, chỉ có dòng tiêu đề mà không có dòng dữ liệu nào (`0` dòng), vượt quá `500` dòng dữ liệu hoặc không đúng cấu trúc cột mẫu → **Hệ thống** dừng xử lý ngay lập tức, không tạo bất kỳ tài khoản nào và hiển thị thông báo lỗi `E-AU-06`: *"Tệp danh sách không đúng định dạng (.xlsx, .csv), không có dữ liệu (hoặc vượt quá 10MB / 500 dòng) hoặc thiếu cột thông tin bắt buộc. Vui lòng tải tệp mẫu chuẩn."* | Tự động | TD.01 | Giữ nguyên hộp thoại Import |
| FC.AUTH.CPT.NL.04 | **Tất cả các dòng trong tệp nhập hàng loạt đều bị lỗi hoặc trùng lặp:** Tại bước kiểm tra dòng của `TD.01`, nếu số dòng hợp lệ bằng `0` → **Hệ thống** hiển thị bảng chi tiết lỗi của từng dòng và vô hiệu hóa nút *Xác nhận tạo tài khoản*, yêu cầu Quản trị viên sửa lại tệp và tải lên lại. | Tự động | TD.01 | Giữ nguyên hộp thoại Import |

---

## 6. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ---------------- | -------- |
| 1 | BR.CPT.01 | **Kiểm tra tính duy nhất của Mã định danh, Email tổ chức và liên kết Khoa/Viện (Tham chiếu `BR-01`, `BR-02` của `MD.AUTH`):** Mỗi tài khoản bắt buộc gắn với 01 vai trò (*Sinh viên*, *Giảng viên*, *Quản trị viên*), 01 đơn vị Khoa/Viện trong danh mục, 01 Mã định danh duy nhất và 01 Email tổ chức duy nhất. Trong cùng một tệp nhập hàng loạt, nếu có 2 dòng trùng Mã định danh hoặc Email với nhau thì dòng xuất hiện sau bị đánh dấu lỗi trùng lặp (`E-AU-05`). | Hệ thống |
| 2 | BR.CPT.02 | **Quy tắc sinh mật khẩu khởi tạo, trạng thái Chờ kích hoạt và thời hạn 30 ngày (Tham chiếu `BR-03`, `BR-04`, `BR-09` của `MD.AUTH`):** Mật khẩu khởi tạo tự sinh có độ dài `12` ký tự (gồm chữ hoa, chữ thường, số và ký tự đặc biệt); nếu Quản trị viên tự sửa thì phải đảm bảo độ dài từ `9` đến `64` ký tự (`> 8` ký tự) và không có khoảng trắng. Mọi tài khoản vừa tạo đều mang trạng thái *Chờ kích hoạt* với thời hạn hiệu lực mật khẩu khởi tạo là `30` ngày. Danh sách mật khẩu khởi tạo chỉ được phép sao chép/tải xuống ngay tại phiên vừa tạo trước khi đóng hộp thoại kết quả. | Hệ thống |
| 3 | BR.CPT.03 | **Giao dịch nguyên tử khi nhập hàng loạt và lưu vết kiểm toán (Tham chiếu `BR-08`, `BR-12` của `MD.AUTH`):** Khi Quản trị viên xác nhận khởi tạo các dòng hợp lệ từ tệp bảng tính, toàn bộ các dòng hợp lệ được tạo trong một giao dịch nguyên tử và ghi nhận vào nhật ký kiểm toán kèm số lượng tài khoản đã cấp phát. | Hệ thống |

---

## 7. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `FC.AUTH.CPT.XX` với `XX` = STT (2 chữ số). Màn hình áp dụng: `SCR-AD-01` và Modal `SCR-AD-01-M2` (*Thêm người dùng & Cấp phát tài khoản*).

### 7.1. Danh sách thành phần giao diện (UI Controls)

| STT | Code | Tên trường / Thành phần | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ----------------------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 1 | FC.AUTH.CPT.01 | Thanh chọn Vai trò tài khoản (Role) | Thanh chọn phân đoạn (3 nút) | Chuỗi ký tự | 30 | Mặc định chọn: `Sinh viên (Student)` | Y | N | N | 3 lựa chọn: `Sinh viên (Student)`, `Giảng viên (Instructor)`, `Quản trị viên (Admin)` | Khớp `SCR-AD-01-M2` |
| 2 | FC.AUTH.CPT.02 | Ô nhập Họ và tên | Ô nhập văn bản | Chuỗi ký tự | 100 | Không để trống | Y | N | N | Gợi ý: *"VD: Nguyễn Văn An"* | Khớp `SCR-AD-01-M2` |
| 3 | FC.AUTH.CPT.03 | Ô nhập Mã định danh (MSSV / MSGV) | Ô nhập văn bản | Chuỗi ký tự | 50 | Duy nhất trên toàn hệ thống | Y | N | Y | Gợi ý: *"VD: 20210001"* | Kiểm tra `E-AU-05` |
| 4 | FC.AUTH.CPT.04 | Ô nhập Email tổ chức / Tên đăng nhập | Ô nhập thư điện tử | Chuỗi ký tự | 150 | Định dạng email hợp lệ, duy nhất | Y | N | Y | Gợi ý: *"VD: an.nv210001@sis.hust.edu.vn"* | Kiểm tra `E-AU-05` |
| 5 | FC.AUTH.CPT.05 | Hộp chọn Khoa / Viện trực thuộc | Hộp chọn danh sách | Chuỗi ký tự | 150 | Chọn từ danh mục Khoa/Viện của trường | Y | N | N | Ví dụ: *Trường Công nghệ Thông tin & TT (SoICT)* | Khớp `SCR-AD-01-M2` |
| 6 | FC.AUTH.CPT.06 | Ô Mật khẩu khởi tạo + Nút Ẩn/Hiện, Sinh lại, Sao chép | Khối thẻ mật khẩu (Ô nhập + 3 nút) | Chuỗi ký tự | 64 | Tự sinh ngẫu nhiên `12` ký tự; Admin có thể sửa (`9`–`64` ký tự) | Y | N | N | Có nút con mắt *Ẩn/Hiện*, nút **Sinh lại** và nút **Sao chép** ngay trên thẻ mật khẩu | Khớp `SCR-AD-01-M2` |
| 7 | FC.AUTH.CPT.07 | Khung lưu ý Bắt buộc đổi mật khẩu lần đầu | Khung thông báo bảo mật | Chuỗi ký tự | 300 | Hiển thị cố định màu vàng hổ phách bên dưới ô mật khẩu | Y | Y | N | Nội dung: *"Bắt buộc đổi mật khẩu lần đầu (First-login policy): Người dùng được cấp tài khoản phải tiến hành đổi sang mật khẩu cá nhân mới trong vòng 30 ngày khi đăng nhập lần đầu tại màn hình SCR-01."* | Khớp `SCR-AD-01-M2` |
| 8 | FC.AUTH.CPT.08 | Tùy chọn tạo thông báo nội bộ chào mừng | Ô đánh dấu (Checkbox) | Cờ luận lý (Đúng/Sai) | Không áp dụng | Mặc định chọn (`Đúng`) | N | N | N | Nhãn: *"Tạo thông báo nội bộ (In-app) chào mừng và hướng dẫn khi người dùng đăng nhập lần đầu"* | Khớp `SCR-AD-01-M2` & `project-profile.md` |
| 9 | FC.AUTH.CPT.09 | Nút Tạo tài khoản & Cấp phát / Nút Hủy bỏ | Nút hành động chính & phụ | Không áp dụng | Không áp dụng | Nút chính kích hoạt `CB.05`; nút phụ đóng hộp thoại (`TD.03`) | N | N | N | Khóa nút tạm thời khi đang gửi yêu cầu tạo tài khoản | Khớp `SCR-AD-01-M2` |
| 10 | FC.AUTH.CPT.10 | Hộp thoại Nhập hàng loạt & Bảng xem trước kết quả kiểm tra | Khu vực kéo thả tệp & Bảng xem trước | Tệp bảng tính (`.xlsx`, `.csv`) | 10MB | Hỗ trợ tải tệp mẫu chuẩn, hiển thị dòng hợp lệ / dòng lỗi và nút tải tệp kết quả bàn giao | N | N | N | Áp dụng cho luồng nhập danh sách hàng loạt (`TD.01`) | Kiểm tra `E-AU-06` |

### 7.2. Danh sách trường dữ liệu (Data Dictionary / Fields)

| STT | Code | Tên trường dữ liệu | Thực thể nghiệp vụ | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ------------------ | ------------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 11 | FC.AUTH.CPT.11 | Họ và tên người dùng | Tài khoản người dùng (`UserAccount`) | Chuỗi ký tự | 100 | Lưu đầy đủ dấu tiếng Việt | Y | N | N | Hiển thị trên toàn bộ các phân hệ lớp học, bài thi và báo cáo | |
| 12 | FC.AUTH.CPT.12 | Mã Khoa / Viện trực thuộc tham chiếu | Tài khoản người dùng (`UserAccount`) | Chuỗi định danh duy nhất | 36 | Khóa ngoại tham chiếu tới thực thể Khoa/Viện (`Department`) | Y | N | N | Phục vụ phân loại giảng viên và sinh viên theo đơn vị quản lý đào tạo | |
| 13 | FC.AUTH.CPT.13 | Mã người khởi tạo tài khoản | Tài khoản người dùng (`UserAccount`) | Chuỗi định danh duy nhất | 36 | Tham chiếu tới tài khoản Quản trị viên thực hiện cấp phát | Y | Y | N | Lưu vết phục vụ đối soát quản trị (`BR.CPT.03`) | |
| 14 | FC.AUTH.CPT.14 | Thời điểm khởi tạo tài khoản | Tài khoản người dùng (`UserAccount`) | Ngày giờ | Không áp dụng | Giờ máy chủ tại thời điểm lưu thành công (`CB.06`) | Y | Y | N | | |

---

## 8. Giao diện

- **Màn hình tương ứng trên User Flow & Wireframe:** `SCR-AD-01` (*Quản trị Người dùng & Tài khoản*) và Modal `SCR-AD-01-M2` tại [docs/project-overview/html-wireframe/scr-ad-01-modal.html](../../html-wireframe/scr-ad-01-modal.html).
- **Thiết bị hỗ trợ:** Máy tính để bàn (*Desktop*) và Máy tính bảng (*Tablet*) dành cho Quản trị viên.

---

## 9. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | -------------- | --------------- | ----- |
| MD.AUTH | Bước 1 | Thao tác / Tự động | Quản trị viên đã đăng nhập hợp lệ vào hệ thống quản trị; danh mục Khoa/Viện đã sẵn sàng. | Tài khoản mới (đơn lẻ hoặc hàng loạt) được lưu ở trạng thái *Chờ kích hoạt* (hạn 30 ngày) kèm mật khẩu khởi tạo và bản ghi nhật ký kiểm toán. | Quản trị viên tạo mới và cấp phát tài khoản người dùng đơn lẻ trên `SCR-AD-01-M2` hoặc nhập hàng loạt từ tệp bảng tính. |
