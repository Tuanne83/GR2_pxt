---
type: fc-function
module: AUTH
fc_code: FC.AUTH.QLT
feature: project-overview
status: draft
updated: 2026-11-15
links:
  - docs/project-overview/srs/MD.AUTH.md
  - docs/project-overview/srs/project-overview-userflow.md
  - docs/project-overview/usecases/uc-provision-user-account.md
  - docs/project-overview/html-wireframe/scr-ad-01-modal.html
---

# FC.AUTH.QLT - Xác thực và Quản trị Tài khoản - Tra cứu, đặt lại mật khẩu và khóa/mở khóa tài khoản

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------ | -------------- | -------- |
| 1 | 2026-11-15 | @pxt | Khởi tạo tài liệu đặc tả chức năng Tra cứu, đặt lại mật khẩu và khóa/mở khóa tài khoản |
| 2 | 2026-11-15 | @senior-ba, @qa-reviewer, @tech-reviewer | Rà soát & cập nhật v2: bổ sung kiểm tra chặn khóa tài khoản Giảng viên đang phụ trách lớp học phần đang mở (`E-AU-07`), tách riêng từng thuộc tính của thực thể Nhật ký kiểm toán (`AuditLog`) tại Mục 7.2, Việt hóa tên hành động kiểm toán và bổ sung cơ chế phát tín hiệu thu hồi phiên tức thì |

---

## 2. Định nghĩa

Chức năng **Tra cứu, đặt lại mật khẩu và khóa/mở khóa tài khoản** (`FC.AUTH.QLT`) cung cấp cho **Quản trị viên (`Admin`)** bảng điều khiển quản lý danh sách toàn bộ tài khoản người dùng trên màn hình `SCR-AD-01`, hỗ trợ tìm kiếm và lọc đa tiêu chí, cập nhật thông tin cơ bản, cấp lại mật khẩu khởi tạo tạm thời khi người dùng quên mật khẩu (hoặc khi mật khẩu tạm quá hạn `30` ngày), cũng như khóa hoặc mở khóa quyền truy cập hệ thống của một tài khoản.

Khi Quản trị viên thực hiện **Đặt lại mật khẩu**, hệ thống sinh mật khẩu tạm mới (cho phép Quản trị viên sao chép bàn giao), phát tín hiệu thu hồi mọi phiên đang mở của tài khoản đó và đưa tài khoản về trạng thái **Chờ kích hoạt** (kèm hạn hiệu lực `30` ngày mới) để bắt buộc người dùng đổi mật khẩu ở lần đăng nhập kế tiếp. Khi Quản trị viên thực hiện **Khóa tài khoản**, hệ thống kiểm tra đảm bảo tài khoản đó không phải là chính Quản trị viên đang đăng nhập và không phải là Giảng viên đang phụ trách lớp học phần đang mở (`E-AU-07`), sau đó chuyển trạng thái tài khoản sang **Đã khóa** và ngắt hiệu lực tức thì toàn bộ các phiên làm việc đang mở của tài khoản đó trên mọi thiết bị. Mọi thao tác đều bắt buộc lưu vết vào nhật ký kiểm toán hệ thống (`AuditLog`).

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| FC.AUTH.QLT.CB.01 | **Người dùng (Quản trị viên):** Truy cập màn hình **Quản trị Người dùng & Tài khoản** (`SCR-AD-01`). | Thao tác |
| FC.AUTH.QLT.CB.02 | **Hệ thống:** Kiểm tra quyền Quản trị viên và hiển thị thẻ thống kê tổng quan số lượng tài khoản (Tổng số người dùng, số Sinh viên, số Giảng viên, số tài khoản *Chờ kích hoạt* / *Đã khóa*) cùng bảng danh sách tài khoản phân trang, sắp xếp mặc định theo thời gian tạo mới nhất. | Tự động |
| FC.AUTH.QLT.CB.03 | **Người dùng (Quản trị viên):** Nhập từ khóa vào ô tìm kiếm (theo *Họ và tên*, *Mã định danh* hoặc *Email tổ chức*) và/hoặc chọn bộ lọc theo **Vai trò** (*Tất cả / Sinh viên / Giảng viên / Quản trị viên*), **Khoa / Viện** và **Trạng thái tài khoản** (*Tất cả / Đang hoạt động / Chờ kích hoạt / Đã khóa*). | Thao tác |
| FC.AUTH.QLT.CB.04 | **Hệ thống:** Truy vấn và làm mới bảng danh sách các tài khoản khớp điều kiện tìm kiếm/lọc kèm các nút thao tác trên từng dòng. | Tự động |
| FC.AUTH.QLT.CB.05 | **Người dùng (Quản trị viên):** Trên dòng của một tài khoản cần hỗ trợ cấp lại mật khẩu, nhấn nút **Đặt lại mật khẩu**; hệ thống mở hộp thoại xác nhận kèm chuỗi mật khẩu tạm tự sinh `12` ký tự (cho phép bấm *Sinh lại*, *Sao chép* hoặc chỉnh sửa từ `9` đến `64` ký tự); Quản trị viên nhấn **Xác nhận đặt lại mật khẩu**. | Thao tác |
| FC.AUTH.QLT.CB.06 | **Hệ thống:** Thực hiện trong một giao dịch nguyên tử: mã hóa và cập nhật mật khẩu tạm mới, chuyển trạng thái tài khoản sang **Chờ kích hoạt** (bật cờ bắt buộc đổi mật khẩu lần đầu và đặt lại thời hạn hiệu lực `30` ngày), phát tín hiệu thu hồi toàn bộ các phiên làm việc đang mở của tài khoản đó và ghi 01 dòng nhật ký kiểm toán hệ thống. | Tự động |
| FC.AUTH.QLT.CB.07 | **Hệ thống:** Hiển thị thông báo *"Đã đặt lại mật khẩu tạm thành công cho tài khoản {Mã định danh}!"* kèm nút sao chép nhanh để Quản trị viên bàn giao cho người dùng. | Tự động |

---

## 4. Bước thay thế (Alternate Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.AUTH.QLT.TD.01 | **Quản trị viên Khóa một tài khoản đang hoạt động hoặc chờ kích hoạt:** Tại `CB.04`, **Quản trị viên** nhấn nút **Khóa tài khoản** trên dòng của một người dùng → **Hệ thống** kiểm tra điều kiện tiên quyết: (1) Không phải tài khoản của chính Quản trị viên đang đăng nhập; (2) Nếu là tài khoản *Giảng viên*, giảng viên đó hiện không đứng tên phụ trách chính bất kỳ lớp học phần nào đang ở trạng thái *Đang hoạt động* (`E-AU-07`) → Khi hợp lệ, **Quản trị viên** nhập lý do khóa (tùy chọn) trên hộp thoại xác nhận và bấm **Xác nhận khóa** → **Hệ thống** thực hiện trong một giao dịch nguyên tử: chuyển trạng thái tài khoản sang **Đã khóa**, phát tín hiệu thu hồi ngay lập tức mọi phiên đăng nhập đang hoạt động của tài khoản đó trên toàn hệ thống (`BR-06` của `MD.AUTH`), ghi nhận vào nhật ký kiểm toán và cập nhật huy hiệu trạng thái trên bảng `SCR-AD-01`. | Tương tác | CB.04 | Kết thúc (Làm mới `SCR-AD-01`) |
| FC.AUTH.QLT.TD.02 | **Quản trị viên Mở khóa một tài khoản đang bị khóa:** Tại `CB.04`, đối với tài khoản đang ở trạng thái *Đã khóa*, **Quản trị viên** nhấn nút **Mở khóa tài khoản** và xác nhận trên hộp thoại → **Hệ thống** kiểm tra nếu tài khoản trước khi khóa đã từng kích hoạt mật khẩu cá nhân thì khôi phục về trạng thái **Đang hoạt động** (nếu chưa từng kích hoạt thì đưa về **Chờ kích hoạt** và gia hạn `30` ngày kể từ lúc mở khóa), ghi nhận nhật ký kiểm toán và hiển thị thông báo *"Đã mở khóa tài khoản thành công!"*. | Tương tác | CB.04 | Kết thúc (Làm mới `SCR-AD-01`) |
| FC.AUTH.QLT.TD.03 | **Quản trị viên chỉnh sửa thông tin hành chính của tài khoản (Họ tên, Khoa/Viện):** Tại `CB.04`, **Quản trị viên** nhấn nút **Chỉnh sửa** trên một dòng tài khoản, cập nhật *Họ và tên* hoặc *Khoa/Viện trực thuộc* và bấm **Lưu thay đổi** → **Hệ thống** lưu thông tin mới, ghi nhật ký kiểm toán và cập nhật danh sách (không cho phép sửa *Mã định danh* hoặc đổi *Vai trò* của tài khoản đã phát sinh dữ liệu lớp học/bài nộp để bảo toàn toàn vẹn lịch sử học vụ). | Tương tác | CB.04 | Kết thúc (Làm mới `SCR-AD-01`) |

---

## 5. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.AUTH.QLT.NL.01 | **Quản trị viên tự khóa chính mình hoặc khóa Giảng viên đang phụ trách lớp học phần đang mở (`E-AU-07`):** Tại `TD.01`, nếu Quản trị viên bấm *Khóa tài khoản* trên chính bản ghi tài khoản của mình đang đăng nhập, hoặc tài khoản Giảng viên được chọn đang phụ trách chính cho `{K}` lớp học phần ở trạng thái *Đang hoạt động* → **Hệ thống** chặn thao tác khóa và hiển thị thông báo lỗi `E-AU-07`: *"Không thể khóa tài khoản Quản trị viên đang đăng nhập hoặc tài khoản Giảng viên đang phụ trách {K} lớp học phần đang mở. Vui lòng phân công giảng viên thay thế cho các lớp học phần đó trước khi khóa tài khoản."* | Tự động | TD.01 | Giữ nguyên `SCR-AD-01` |
| FC.AUTH.QLT.NL.02 | **Mật khẩu tạm do Quản trị viên tự chỉnh sửa khi đặt lại ngoài khoảng 9–64 ký tự (`E-AU-03`):** Tại `CB.05`, nếu Quản trị viên sửa chuỗi mật khẩu tạm nhưng nhập từ `8` ký tự trở xuống, vượt quá `64` ký tự hoặc có khoảng trắng → **Hệ thống** chặn xác nhận và hiển thị lỗi `E-AU-03`: *"Mật khẩu tạm phải có độ dài từ 9 đến 64 ký tự (trên 8 ký tự) và không chứa khoảng trắng."* | Tự động | CB.05 | Giữ nguyên hộp thoại Reset |
| FC.AUTH.QLT.NL.03 | **Không tìm thấy tài khoản nào khớp từ khóa hoặc bộ lọc:** Tại `CB.04`, nếu không có bản ghi nào thỏa mãn điều kiện tìm kiếm → **Hệ thống** hiển thị trạng thái bảng trống kèm dòng chữ *"Không tìm thấy tài khoản người dùng nào khớp với điều kiện lọc."* và nút **Xóa bộ lọc**. | Tự động | CB.04 | Giữ nguyên `SCR-AD-01` |

---

## 6. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ---------------- | -------- |
| 1 | BR.QLT.01 | **Hiệu lực tức thì khi Khóa tài khoản và Đặt lại mật khẩu (Tham chiếu `BR-03`, `BR-06`, `BR-10` của `MD.AUTH`):** Ngay khi Quản trị viên xác nhận *Khóa tài khoản* hoặc *Đặt lại mật khẩu*, hệ thống phát tín hiệu thu hồi phiên để ngắt hiệu lực ngay lập tức mọi phiên đăng nhập đang mở của tài khoản đích trên tất cả các phân hệ. Tài khoản được đặt lại mật khẩu bắt buộc quay về trạng thái *Chờ kích hoạt* với hạn hiệu lực `30` ngày mới. | Hệ thống |
| 2 | BR.QLT.02 | **Chặn tự khóa tài khoản quản trị đang đăng nhập, bảo vệ lớp học đang mở và bảo toàn định danh lịch sử (Tham chiếu `BR-07` của `MD.AUTH`):** Quản trị viên không được tự khóa tài khoản của chính mình và không được khóa tài khoản Giảng viên đang phụ trách lớp học phần đang mở khi chưa bàn giao lớp cho giảng viên thay thế (`E-AU-07`). Hệ thống không hỗ trợ xóa cứng tài khoản để bảo toàn tính toàn vẹn của sổ điểm và nhật ký kiểm toán. | Hệ thống |
| 3 | BR.QLT.03 | **Bắt buộc lưu vết Nhật ký kiểm toán quản trị (Tham chiếu `BR-12` của `MD.AUTH`):** Mọi thao tác đặt lại mật khẩu tạm, khóa tài khoản, mở khóa tài khoản và cập nhật thông tin người dùng đều phải tạo bản ghi không thể chỉnh sửa trong Nhật ký kiểm toán hệ thống (`AuditLog`). | Hệ thống |

---

## 7. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `FC.AUTH.QLT.XX` với `XX` = STT (2 chữ số). Màn hình áp dụng: `SCR-AD-01` (*Quản trị Người dùng & Tài khoản*).

### 7.1. Danh sách thành phần giao diện (UI Controls)

| STT | Code | Tên trường / Thành phần | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ----------------------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 1 | FC.AUTH.QLT.01 | Thanh thẻ thống kê tổng quan người dùng | Khối 4 thẻ thống kê | Số nguyên | Không áp dụng | Tự động tính toán theo dữ liệu thực tế | Y | Y | N | Hiển thị: `Tổng số tài khoản`, `Sinh viên`, `Giảng viên`, `Chờ kích hoạt / Đã khóa` | |
| 2 | FC.AUTH.QLT.02 | Ô tìm kiếm từ khóa & Bộ lọc (Vai trò, Khoa/Viện, Trạng thái) | Ô tìm kiếm & 3 Hộp chọn lọc | Chuỗi ký tự | 150 | Mặc định hiển thị `Tất cả` | N | N | N | Tìm kiếm nhanh theo Họ tên, Mã định danh (MSSV/MSGV) hoặc Email tổ chức (`CB.03`) | |
| 3 | FC.AUTH.QLT.03 | Bảng danh sách tài khoản người dùng | Bảng dữ liệu phân trang | Không áp dụng | Không áp dụng | Phân trang mặc định `20` dòng/trang | Y | Y | N | Các cột: `Mã định danh`, `Họ và tên`, `Email tổ chức`, `Vai trò`, `Khoa / Viện`, `Trạng thái`, `Đăng nhập gần nhất`, `Thao tác` | |
| 4 | FC.AUTH.QLT.04 | Huy hiệu Trạng thái tài khoản | Nhãn trạng thái màu | Chuỗi ký tự | 30 | Xanh lá: `Đang hoạt động`; Vàng: `Chờ kích hoạt`; Đỏ: `Đã khóa` | Y | Y | N | Hiển thị trực quan trạng thái hiện hành của từng tài khoản | |
| 5 | FC.AUTH.QLT.05 | Nút Đặt lại mật khẩu & Hộp thoại cấp mật khẩu tạm | Nút hành động & Hộp thoại | Chuỗi ký tự | 64 | Sinh sẵn mật khẩu tạm `12` ký tự, có nút *Sinh lại*, *Sao chép* | N | N | N | Kích hoạt `CB.05` $\rightarrow$ `CB.07`; nhắc rõ tài khoản sẽ chuyển về *Chờ kích hoạt* (hạn 30 ngày) | |
| 6 | FC.AUTH.QLT.06 | Nút Khóa / Mở khóa tài khoản & Hộp thoại xác nhận | Nút hành động & Hộp thoại xác nhận | Chuỗi ký tự | 350 | Tự động vô hiệu hóa nút *Khóa* trên dòng của chính Admin đang đăng nhập (`E-AU-07`) | N | N | N | Kích hoạt `TD.01` (Khóa tài khoản) hoặc `TD.02` (Mở khóa tài khoản) | Kiểm tra lớp đang phụ trách |

### 7.2. Danh sách trường dữ liệu (Data Dictionary / Fields)

| STT | Code | Tên trường dữ liệu | Thực thể nghiệp vụ | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ------------------ | ------------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 7 | FC.AUTH.QLT.07 | Mã định danh bản ghi nhật ký kiểm toán | Nhật ký kiểm toán (`AuditLog`) | Chuỗi định danh duy nhất | 36 | Sinh tự động khi phát sinh thao tác quản trị | Y | Y | Y | Khóa chính của sự kiện kiểm toán hệ thống | |
| 8 | FC.AUTH.QLT.08 | Mã tài khoản người thực hiện thao tác | Nhật ký kiểm toán (`AuditLog`) | Chuỗi định danh duy nhất | 36 | Khóa ngoại tham chiếu tới tài khoản thực hiện | Y | Y | N | Ghi nhận ai là người đã thực hiện thao tác quản trị | |
| 9 | FC.AUTH.QLT.09 | Loại hành động quản trị | Nhật ký kiểm toán (`AuditLog`) | Chuỗi ký tự | 50 | Các giá trị: `Cấp phát tài khoản đơn lẻ`, `Cấp phát tài khoản hàng loạt`, `Đặt lại mật khẩu tạm`, `Khóa tài khoản`, `Mở khóa tài khoản`, `Cập nhật người dùng`, `Kích hoạt mật khẩu lần đầu` | Y | Y | N | Phân loại sự kiện phục vụ tra cứu lịch sử tại `SCR-AD-03` | Tuân thủ `BR.QLT.03` |
| 10 | FC.AUTH.QLT.10 | Loại đối tượng bị tác động | Nhật ký kiểm toán (`AuditLog`) | Chuỗi ký tự | 50 | Ví dụ: `Tài khoản người dùng`, `Lớp học phần`, `Cấu hình hệ thống` | Y | Y | N | Xác định nhóm thực thể nghiệp vụ chịu tác động | |
| 11 | FC.AUTH.QLT.11 | Mã định danh đối tượng bị tác động | Nhật ký kiểm toán (`AuditLog`) | Chuỗi ký tự | 50 | Lưu Mã định danh của tài khoản/lớp học/cấu hình đích | Y | Y | N | Liên kết bản ghi nhật ký với đối tượng cụ thể | |
| 12 | FC.AUTH.QLT.12 | Chi tiết trạng thái trước và sau thay đổi | Nhật ký kiểm toán (`AuditLog`) | Chuỗi ký tự | 500 | Ghi nhận tóm tắt giá trị trước/sau và lý do (tuyệt đối không lưu mật khẩu) | Y | Y | N | Phục vụ kiểm toán an toàn thông tin toàn hệ thống | |
| 13 | FC.AUTH.QLT.13 | Thời điểm ghi nhật ký | Nhật ký kiểm toán (`AuditLog`) | Ngày giờ | Không áp dụng | Giờ máy chủ tại thời điểm giao dịch thành công | Y | Y | N | Không cho phép sửa hoặc xóa bản ghi nhật ký đã tạo | |

---

## 8. Giao diện

- **Màn hình tương ứng trên User Flow & Wireframe:** `SCR-AD-01` (*Quản trị Người dùng & Tài khoản*) và luồng hiển thị nhật ký trên `SCR-AD-03` ([docs/project-overview/html-wireframe/scr-ad-03.html](../../html-wireframe/scr-ad-03.html)).
- **Thiết bị hỗ trợ:** Máy tính để bàn (*Desktop*) và Máy tính bảng (*Tablet*) dành cho Quản trị viên.

---

## 9. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | -------------- | --------------- | ----- |
| MD.AUTH | Bước 5 | Thao tác / Tự động | Quản trị viên đã đăng nhập hợp lệ vào `SCR-AD-01`; tài khoản người dùng đã tồn tại trên hệ thống. | Mật khẩu tạm hoặc trạng thái *Đã khóa* / *Đang hoạt động* được cập nhật nguyên tử (sau khi kiểm tra giảng viên không còn lớp đang mở), thu hồi phiên làm việc cũ và ghi vết vào nhật ký kiểm toán. | Quản trị viên tra cứu tài khoản, đặt lại mật khẩu tạm thời và khóa/mở khóa tài khoản người dùng. |
