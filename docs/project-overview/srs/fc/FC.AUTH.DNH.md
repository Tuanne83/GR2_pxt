---
type: fc-function
module: AUTH
fc_code: FC.AUTH.DNH
feature: project-overview
status: draft
updated: 2026-11-15
links:
  - docs/project-overview/srs/MD.AUTH.md
  - docs/project-overview/srs/project-overview-userflow.md
  - docs/project-overview/usecases/uc-change-account-password.md
  - docs/project-overview/usecases/uc-access-course-workspace.md
---

# FC.AUTH.DNH - Xác thực và Quản trị Tài khoản - Đăng nhập, đăng xuất và điều hướng phân quyền

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------ | -------------- | -------- |
| 1 | 2026-11-15 | @pxt | Khởi tạo tài liệu đặc tả chức năng Đăng nhập, đăng xuất và điều hướng phân quyền |
| 2 | 2026-11-15 | @senior-ba, @qa-reviewer, @tech-reviewer | Rà soát & cập nhật v2: bổ sung kiểm tra thời hạn hiệu lực `30` ngày của mật khẩu khởi tạo/tạm thời (`E-AU-02`), gán mã lỗi `E-AU-08` cho hành vi truy cập đường dẫn trái vai trò, chuẩn hóa kiểu dữ liệu tiếng Việt và bổ sung trường Mã phiên làm việc ở Mục 7.2 |

---

## 2. Định nghĩa

Chức năng **Đăng nhập, đăng xuất và điều hướng phân quyền** (`FC.AUTH.DNH`) cung cấp cổng xác thực tập trung tại màn hình `SCR-01` để **Quản trị viên**, **Giảng viên** và **Sinh viên** đăng nhập vào hệ thống bằng Email tổ chức hoặc Mã định danh học vụ (MSSV / MSGV / Mã Admin) kết hợp với mật khẩu, đồng thời kiểm soát phân quyền truy cập và kết thúc phiên làm việc an toàn khi người dùng đăng xuất.

Khi người dùng gửi thông tin đăng nhập, hệ thống chuẩn hóa chuỗi định danh đầu vào, đối chiếu mật khẩu và kiểm tra trạng thái tài khoản: nếu tài khoản đang ở trạng thái *Đã khóa* hoặc đang ở trạng thái *Chờ kích hoạt* nhưng mật khẩu khởi tạo/tạm thời đã quá hạn `30` ngày, hệ thống từ chối truy cập (`E-AU-02`); nếu tài khoản ở trạng thái *Chờ kích hoạt* và còn trong hạn `30` ngày, hệ thống chuyển hướng bắt buộc sang chức năng kích hoạt mật khẩu (`FC.AUTH.DMK`); nếu tài khoản ở trạng thái *Đang hoạt động*, hệ thống khởi tạo phiên làm việc hợp lệ và điều hướng người dùng tới đúng không gian làm việc theo vai trò (*Admin* vào `SCR-AD-01`, *Giảng viên* và *Sinh viên* vào `SCR-02`).

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| FC.AUTH.DNH.CB.01 | **Người dùng (Sinh viên / Giảng viên / Quản trị viên):** Truy cập địa chỉ nền tảng học tập; hệ thống kiểm tra nếu chưa có phiên đăng nhập hợp lệ thì hiển thị màn hình **Đăng nhập hệ thống** (`SCR-01`). | Thao tác / Tự động |
| FC.AUTH.DNH.CB.02 | **Người dùng:** Nhập **Email tổ chức hoặc Mã định danh** (MSSV / MSGV / Mã Admin), nhập **Mật khẩu** và nhấn nút **Đăng nhập** (hoặc nhấn phím `Enter`). | Thao tác |
| FC.AUTH.DNH.CB.03 | **Hệ thống:** Kiểm tra sơ bộ dữ liệu đầu vào (cắt khoảng trắng hai đầu của chuỗi định danh, đảm bảo cả hai trường không để trống), sau đó tra cứu tài khoản theo Email tổ chức hoặc Mã định danh (không phân biệt chữ hoa/thường) và đối chiếu mật khẩu. | Tự động |
| FC.AUTH.DNH.CB.04 | **Hệ thống:** Xác nhận thông tin đăng nhập chính xác và kiểm tra trạng thái hiện tại của tài khoản đạt trạng thái **Đang hoạt động** (không bị khóa và không còn cờ bắt buộc đổi mật khẩu lần đầu). | Tự động |
| FC.AUTH.DNH.CB.05 | **Hệ thống:** Khởi tạo phiên làm việc định danh (gắn Mã phiên làm việc duy nhất và vai trò của tài khoản), cập nhật thời điểm đăng nhập gần nhất và điều hướng người dùng vào màn hình trang chủ tương ứng với vai trò: Quản trị viên chuyển tới `SCR-AD-01` (*Quản trị người dùng & Tài khoản*); Giảng viên và Sinh viên chuyển tới `SCR-02` (*Trang chủ Dashboard Lớp học phần*). | Tự động |

---

## 4. Bước thay thế (Alternate Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.AUTH.DNH.TD.01 | **Tài khoản đăng nhập đúng mật khẩu, đang ở trạng thái Chờ kích hoạt và còn trong hạn 30 ngày:** Tại `CB.04`, nếu thông tin xác thực chính xác, tài khoản đang mang trạng thái **Chờ kích hoạt** và thời điểm hiện tại chưa vượt quá thời hạn hiệu lực `30` ngày của mật khẩu khởi tạo/mật khẩu tạm (`BR-03` của `MD.AUTH`) → **Hệ thống** cấp phiên tạm thời chỉ có quyền đổi mật khẩu lần đầu và chuyển hướng ngay sang biểu mẫu **Kích hoạt tài khoản — Đổi mật khẩu lần đầu** thuộc `FC.AUTH.DMK`. | Tự động | CB.04 | Chuyển sang `FC.AUTH.DMK` |
| FC.AUTH.DNH.TD.02 | **Người dùng chủ động Đăng xuất khỏi hệ thống:** Khi đang ở bất kỳ màn hình làm việc nào sau khi đăng nhập, **Người dùng** mở menu tài khoản cá nhân ở góc phải thanh điều hướng và nhấn **Đăng xuất** → **Hệ thống** thu hồi hiệu lực của Mã phiên làm việc hiện tại, xóa thông tin phiên trên trình duyệt và điều hướng người dùng quay về màn hình `SCR-01`. | Tương tác | Sau `CB.05` | Quay về `CB.01` (`SCR-01`) |
| FC.AUTH.DNH.TD.03 | **Người dùng bấm xem hướng dẫn khi Quên mật khẩu trên màn hình đăng nhập:** Tại `CB.01`, **Người dùng** nhấn vào liên kết **Quên mật khẩu?** → **Hệ thống** hiển thị hộp thoại hướng dẫn quy trình cấp lại mật khẩu tập trung của nhà trường: *"Để đảm bảo an toàn tài khoản học vụ, vui lòng liên hệ Quản trị viên hệ thống hoặc Giáo vụ Khoa/Viện để được cấp lại mật khẩu khởi tạo tạm thời."* | Tương tác | CB.01 | Giữ nguyên `SCR-01` |
| FC.AUTH.DNH.TD.04 | **Người dùng đã có phiên đăng nhập hợp lệ truy cập lại trang Đăng nhập:** Tại `CB.01`, nếu người dùng mở lại đường dẫn `SCR-01` khi phiên làm việc vẫn còn hiệu lực và tài khoản đang *Đang hoạt động* → **Hệ thống** tự động chuyển hướng thẳng vào không gian làm việc theo vai trò như tại `CB.05` mà không bắt nhập lại mật khẩu. | Tự động | CB.01 | CB.05 |

---

## 5. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.AUTH.DNH.NL.01 | **Bỏ trống trường thông tin trên biểu mẫu đăng nhập:** Tại `CB.02`, nếu người dùng để trống ô *Email tổ chức / Mã định danh* hoặc ô *Mật khẩu* khi bấm *Đăng nhập* → **Hệ thống** chặn gửi biểu mẫu, viền đỏ trường còn trống và hiển thị dòng nhắc: *"Vui lòng nhập đầy đủ Email/Mã định danh và Mật khẩu."* | Tự động | CB.02 | Giữ nguyên `SCR-01` |
| FC.AUTH.DNH.NL.02 | **Sai Email/Mã định danh hoặc sai mật khẩu (`E-AU-01`):** Tại `CB.03`, nếu không tìm thấy tài khoản khớp với chuỗi định danh hoặc mật khẩu nhập vào không khớp → **Hệ thống** từ chối đăng nhập, xóa trống ô mật khẩu, giữ nguyên trạng thái hoạt động của tài khoản (không tự động khóa tài khoản khi nhập sai nhiều lần theo `BR-05`) và hiển thị thông báo lỗi `E-AU-01`: *"Thông tin đăng nhập hoặc mật khẩu không chính xác. Vui lòng kiểm tra lại."* | Tự động | CB.03 | Giữ nguyên `SCR-01` |
| FC.AUTH.DNH.NL.03 | **Tài khoản đang ở trạng thái Đã khóa hoặc mật khẩu khởi tạo/tạm thời đã hết hạn 30 ngày (`E-AU-02`):** Tại `CB.04` (hoặc khi người dùng đang thao tác trên hệ thống mà bị Quản trị viên khóa tài khoản tại `FC.AUTH.QLT`), nếu trạng thái tài khoản là **Đã khóa** hoặc tài khoản **Chờ kích hoạt** đã quá `30` ngày kể từ thời điểm cấp mật khẩu tạm → **Hệ thống** từ chối cấp phiên (hoặc thu hồi ngay phiên đang mở trên toàn bộ các phân hệ, đẩy người dùng về `SCR-01`) và hiển thị thông báo lỗi `E-AU-02`: *"Tài khoản của bạn hiện đang bị khóa hoặc mật khẩu khởi tạo tạm thời đã hết hạn (quá 30 ngày). Vui lòng liên hệ Quản trị viên hệ thống để được hỗ trợ."* | Tự động | CB.04 / Đang hoạt động | Giữ nguyên / Quay về `SCR-01` |
| FC.AUTH.DNH.NL.04 | **Truy cập trái phép vào đường dẫn không thuộc vai trò phân quyền (`E-AU-08`):** Sau `CB.05`, nếu người dùng đã đăng nhập cố tình nhập trực tiếp đường dẫn URL của phân hệ không thuộc vai trò của mình (ví dụ: Sinh viên truy cập màn hình Quản trị `SCR-AD-01` hoặc màn hình Duyệt câu hỏi của Giảng viên) → **Hệ thống** chặn truy cập, hiển thị thông báo lỗi `E-AU-08`: *"Bạn không có quyền truy cập vào chức năng này."* và điều hướng quay về trang chủ đúng vai trò của người dùng. | Tự động | Sau `CB.05` | Quay về trang chủ vai trò |

---

## 6. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ---------------- | -------- |
| 1 | BR.DNH.01 | **Đa phương thức định danh đầu vào và bảo mật thông báo lỗi (Tham chiếu `BR-02`, `BR-05` của `MD.AUTH`):** Người dùng được phép dùng cả *Email tổ chức* lẫn *Mã định danh học vụ* (MSSV / MSGV / Mã Admin) trên cùng một ô nhập liệu để đăng nhập. Khi xác thực thất bại, hệ thống chỉ trả về một thông báo chung `E-AU-01` mà không chỉ rõ sai tài khoản hay sai mật khẩu, đồng thời không tự động khóa tài khoản khi nhập sai nhiều lần. | Hệ thống |
| 2 | BR.DNH.02 | **Kiểm soát chặt chẽ trạng thái tài khoản và hạn mật khẩu tạm khi xác thực (Tham chiếu `BR-03`, `BR-06` của `MD.AUTH`):** Chỉ tài khoản ở trạng thái *Đang hoạt động* mới được cấp quyền truy cập vào không gian làm việc chính. Tài khoản *Chờ kích hoạt* còn trong hạn `30` ngày bị buộc chuyển sang luồng đổi mật khẩu lần đầu (`FC.AUTH.DMK`); tài khoản *Đã khóa* hoặc quá hạn kích hoạt `30` ngày bị chặn hoàn toàn (`E-AU-02`). | Hệ thống |
| 3 | BR.DNH.03 | **Điều hướng và cô lập không gian làm việc theo vai trò (Tham chiếu `BR-01`, `BR-11` của `MD.AUTH`):** Mỗi phiên làm việc gắn chặt với một Mã phiên làm việc duy nhất và vai trò duy nhất của tài khoản (*Sinh viên*, *Giảng viên*, *Quản trị viên*). Hệ thống tự động điều hướng người dùng tới đúng trang chủ của vai trò đó sau khi đăng nhập và chặn mọi yêu cầu truy cập trái vai trò với mã lỗi `E-AU-08`. | Hệ thống |

---

## 7. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `FC.AUTH.DNH.XX` với `XX` = STT (2 chữ số). Màn hình áp dụng: `SCR-01` (*Màn hình Đăng nhập*) và Thanh điều hướng chung (*Top Header*).

### 7.1. Danh sách thành phần giao diện (UI Controls)

| STT | Code | Tên trường / Thành phần | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ----------------------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 1 | FC.AUTH.DNH.01 | Ô nhập Email tổ chức / Mã định danh | Ô nhập văn bản | Chuỗi ký tự | 150 | Mặc định rỗng; tự động cắt khoảng trắng hai đầu | Y | N | N | Gợi ý: *"Nhập Email trường cấp hoặc Mã số (MSSV / MSGV)"* | Không phân biệt hoa/thường |
| 2 | FC.AUTH.DNH.02 | Ô nhập Mật khẩu & Nút Ẩn/Hiện mật khẩu | Ô nhập mật khẩu & Nút biểu tượng | Chuỗi ký tự | 64 | Mặc định ẩn ký tự dưới dạng dấu chấm tròn (`•`) | Y | N | N | Cho phép bấm biểu tượng con mắt để kiểm tra chuỗi mật khẩu đang gõ | |
| 3 | FC.AUTH.DNH.03 | Nút Đăng nhập | Nút hành động chính | Không áp dụng | Không áp dụng | Chuyển trạng thái *Đang xác thực...* và khóa tạm khi đang gửi yêu cầu | N | N | N | Kích hoạt kiểm tra xác thực (`CB.02` $\rightarrow$ `CB.05`) | Hỗ trợ phím tắt `Enter` |
| 4 | FC.AUTH.DNH.04 | Liên kết Quên mật khẩu & Hộp thoại hướng dẫn | Liên kết & Hộp thoại thông tin | Chuỗi ký tự | 300 | Mở hộp thoại hướng dẫn liên hệ Quản trị viên (`TD.03`) | N | Y | N | Nội dung: *"Để đảm bảo an toàn tài khoản học vụ, vui lòng liên hệ Quản trị viên hệ thống hoặc Giáo vụ Khoa/Viện để được cấp lại mật khẩu khởi tạo tạm thời."* | |
| 5 | FC.AUTH.DNH.05 | Khung thông báo lỗi đăng nhập (`E-AU-01` / `E-AU-02` / `E-AU-08`) | Khung cảnh báo lỗi | Chuỗi ký tự | 350 | Ẩn mặc định; hiển thị màu đỏ khi phát sinh `NL.01`..`NL.04` | N | Y | N | Hiển thị đúng nguyên văn câu thông báo lỗi tương ứng | Đáp ứng `AC.07`..`AC.09` |
| 6 | FC.AUTH.DNH.06 | Menu Tài khoản cá nhân & Nút Đăng xuất | Trình đơn thả xuống & Nút bấm | Không áp dụng | Không áp dụng | Hiển thị ở góc phải thanh điều hướng sau khi đăng nhập | N | N | N | Hiển thị Họ tên, Mã định danh, Vai trò, mục *Đổi mật khẩu cá nhân* (`FC.AUTH.DMK`) và nút *Đăng xuất* (`TD.02`) | |

### 7.2. Danh sách trường dữ liệu (Data Dictionary / Fields)

| STT | Code | Tên trường dữ liệu | Thực thể nghiệp vụ | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ------------------ | ------------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 7 | FC.AUTH.DNH.07 | Mã định danh tài khoản người dùng | Tài khoản người dùng (`UserAccount`) | Chuỗi định danh duy nhất | 36 | Sinh tự động khi tạo tài khoản | Y | Y | Y | Khóa chính định danh duy nhất của người dùng trên toàn hệ thống | |
| 8 | FC.AUTH.DNH.08 | Mã định danh học vụ (MSSV / MSGV / Mã Admin) | Tài khoản người dùng (`UserAccount`) | Chuỗi ký tự | 50 | Chuỗi ký tự chữ và số | Y | Y | Y | Mã số sinh viên, mã cán bộ giảng dạy hoặc mã quản trị viên | Dùng để đăng nhập |
| 9 | FC.AUTH.DNH.09 | Địa chỉ Email tổ chức | Tài khoản người dùng (`UserAccount`) | Chuỗi ký tự | 150 | Định dạng thư điện tử hợp lệ | Y | Y | Y | Email định danh nhà trường cấp cho người dùng | Dùng để đăng nhập |
| 10 | FC.AUTH.DNH.10 | Vai trò hệ thống | Tài khoản người dùng (`UserAccount`) | Chuỗi ký tự | 30 | 1 trong 3 giá trị: `Sinh viên`, `Giảng viên`, `Quản trị viên` | Y | Y | N | Quyết định không gian điều hướng và quyền hạn truy cập | Tuân thủ `BR.DNH.03` |
| 11 | FC.AUTH.DNH.11 | Trạng thái tài khoản | Tài khoản người dùng (`UserAccount`) | Chuỗi ký tự | 30 | 3 trạng thái: `Chờ kích hoạt`, `Đang hoạt động`, `Đã khóa` | Y | Y | N | Kiểm soát cổng đăng nhập theo `BR.DNH.02` | |
| 12 | FC.AUTH.DNH.12 | Thời điểm đăng nhập gần nhất | Tài khoản người dùng (`UserAccount`) | Ngày giờ | Không áp dụng | Cập nhật tự động theo giờ máy chủ khi `CB.05` hoàn tất | N | Y | N | Phục vụ Quản trị viên theo dõi tình trạng hoạt động của tài khoản | |
| 13 | FC.AUTH.DNH.13 | Mã định danh phiên làm việc hiện tại | Phiên đăng nhập (`UserSession`) | Chuỗi định danh duy nhất | 36 | Sinh mới mỗi khi đăng nhập thành công tại `CB.05` | Y | Y | Y | Dùng để nhận diện phiên hiện tại và thu hồi phiên tức thì khi khóa tài khoản hoặc đổi mật khẩu | |

---

## 8. Giao diện

- **Màn hình tương ứng trên User Flow:** `SCR-01` (*Màn hình Đăng nhập*) và `SCR-02` (*Trang chủ Dashboard*) trong [docs/project-overview/srs/project-overview-userflow.md](../project-overview-userflow.md).
- **Thiết bị hỗ trợ:** Máy tính để bàn (*Desktop*), Máy tính bảng (*Tablet*) và Điện thoại di động (*Mobile*).

---

## 9. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | -------------- | --------------- | ----- |
| MD.AUTH | Bước 2, Bước 4 | Thao tác / Tự động | Tài khoản đã được Quản trị viên khởi tạo trên hệ thống. | Người dùng có tài khoản *Đang hoạt động* được khởi tạo phiên làm việc và điều hướng đúng không gian theo vai trò; tài khoản *Chờ kích hoạt* (còn hạn 30 ngày) được chuyển sang bước đổi mật khẩu lần đầu; tài khoản *Đã khóa* hoặc quá hạn 30 ngày bị từ chối truy cập. | Xác thực thông tin đăng nhập, kiểm tra trạng thái tài khoản, điều hướng phân quyền theo vai trò và xử lý đăng xuất. |
