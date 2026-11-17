---
type: fc-function
module: AUTH
fc_code: FC.AUTH.DMK
feature: project-overview
status: draft
updated: 2026-11-15
links:
  - docs/project-overview/srs/MD.AUTH.md
  - docs/project-overview/srs/project-overview-userflow.md
  - docs/project-overview/usecases/uc-change-account-password.md
  - docs/project-overview/html-wireframe/scr-ad-01-modal.html
---

# FC.AUTH.DMK - Xác thực và Quản trị Tài khoản - Kích hoạt tài khoản lần đầu và đổi mật khẩu cá nhân

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------ | -------------- | -------- |
| 1 | 2026-11-15 | @pxt | Khởi tạo tài liệu đặc tả chức năng Kích hoạt tài khoản lần đầu và đổi mật khẩu cá nhân |
| 2 | 2026-11-15 | @senior-ba, @qa-reviewer, @tech-reviewer | Rà soát & cập nhật v2: loại bỏ trường kỹ thuật chuỗi băm mật khẩu khỏi Mục 7.2, bổ sung trường Thời hạn hiệu lực mật khẩu khởi tạo (`30` ngày), làm rõ quy tắc độ dài `9`–`64` ký tự không bắt buộc ký tự đặc biệt và cơ chế nhận diện Mã phiên làm việc hiện tại khi thu hồi các phiên khác |

---

## 2. Định nghĩa

Chức năng **Kích hoạt tài khoản lần đầu và đổi mật khẩu cá nhân** (`FC.AUTH.DMK`) cho phép **Sinh viên**, **Giảng viên** và **Quản trị viên** thiết lập mật khẩu cá nhân mới để kích hoạt tài khoản ở lần đăng nhập đầu tiên (hoặc sau khi được Quản trị viên cấp lại mật khẩu tạm), đồng thời cho phép người dùng đang hoạt động chủ động thay đổi mật khẩu cá nhân định kỳ.

Theo chính sách bảo mật bắt buộc đổi mật khẩu lần đầu (*First-login policy* — `BR-03` của `MD.AUTH`), ngay khi người dùng đăng nhập bằng mật khẩu khởi tạo do Quản trị viên bàn giao (trong thời hạn hiệu lực `30` ngày), hệ thống giữ người dùng tại biểu mẫu kích hoạt trên `SCR-01` và chặn mọi truy cập vào các phân hệ khác cho đến khi người dùng đặt mật khẩu mới hợp lệ (độ dài từ `9` đến `64` ký tự, tức trên 8 ký tự, không chứa khoảng trắng và khác mật khẩu khởi tạo). Sau khi cập nhật thành công trong một giao dịch nguyên tử, trạng thái tài khoản chuyển từ *Chờ kích hoạt* sang *Đang hoạt động*, kích hoạt thông báo nội bộ chào mừng (nếu có), ghi nhận nhật ký kiểm toán và điều hướng người dùng vào không gian làm việc đúng vai trò.

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| FC.AUTH.DMK.CB.01 | **Hệ thống:** Sau khi xác thực đúng thông tin đăng nhập tại `FC.AUTH.DNH` và phát hiện tài khoản đang ở trạng thái **Chờ kích hoạt** (còn trong hạn hiệu lực `30` ngày), hệ thống hiển thị biểu mẫu **Kích hoạt tài khoản — Đổi mật khẩu lần đầu** ngay trên màn hình `SCR-01` kèm thông báo nhắc chính sách bảo mật. | Tự động |
| FC.AUTH.DMK.CB.02 | **Người dùng (Sinh viên / Giảng viên / Quản trị viên):** Nhập **Mật khẩu cá nhân mới** (độ dài từ `9` đến `64` ký tự, không chứa khoảng trắng), nhập lại vào ô **Xác nhận mật khẩu mới** và nhấn nút **Kích hoạt & Hoàn tất đổi mật khẩu**. | Thao tác |
| FC.AUTH.DMK.CB.03 | **Hệ thống:** Kiểm tra tính hợp lệ của mật khẩu mới: (1) Độ dài từ `9` đến `64` ký tự (trên 8 ký tự); (2) Không chứa khoảng trắng (không bắt buộc ký tự đặc biệt để thuận tiện cho người dùng, nhưng hiển thị gợi ý khuyến khích kết hợp chữ và số); (3) Khác với mật khẩu khởi tạo/mật khẩu tạm đang dùng; (4) Chuỗi nhập tại ô *Xác nhận mật khẩu mới* trùng khớp hoàn toàn với ô *Mật khẩu cá nhân mới*. | Tự động |
| FC.AUTH.DMK.CB.04 | **Hệ thống:** Thực hiện trong một giao dịch nguyên tử: mã hóa một chiều mật khẩu mới và lưu thay thế mật khẩu khởi tạo, chuyển trạng thái tài khoản từ **Chờ kích hoạt** sang **Đang hoạt động**, gỡ cờ bắt buộc đổi mật khẩu lần đầu, xóa mốc hết hạn mật khẩu tạm, phát tín hiệu thu hồi các phiên đăng nhập khác (nếu có) và ghi 01 bản ghi vào nhật ký kiểm toán hệ thống. | Tự động |
| FC.AUTH.DMK.CB.05 | **Hệ thống:** Nâng cấp phiên làm việc hiện tại thành phiên chính thức, hiển thị thông báo *"Kích hoạt tài khoản và đổi mật khẩu thành công!"* và tự động điều hướng người dùng vào trang chủ tương ứng với vai trò (`SCR-AD-01` cho Quản trị viên; `SCR-02` cho Giảng viên và Sinh viên). | Tự động |

---

## 4. Bước thay thế (Alternate Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.AUTH.DMK.TD.01 | **Người dùng đã kích hoạt tài khoản chủ động đổi mật khẩu cá nhân định kỳ:** Khi đang làm việc với tài khoản ở trạng thái *Đang hoạt động*, **Người dùng** mở menu tài khoản cá nhân trên thanh điều hướng và chọn **Đổi mật khẩu cá nhân** → **Hệ thống** mở hộp thoại đổi mật khẩu gồm 3 trường: *Mật khẩu hiện tại*, *Mật khẩu mới* và *Xác nhận mật khẩu mới* → **Người dùng** điền đầy đủ và bấm **Lưu mật khẩu mới** → **Hệ thống** kiểm tra *Mật khẩu hiện tại* chính xác, kiểm tra *Mật khẩu mới* thỏa mãn đầy đủ điều kiện tại `CB.03`, cập nhật mật khẩu mới, giữ nguyên trạng thái *Đang hoạt động* và giữ nguyên Mã phiên làm việc hiện tại nhưng phát tín hiệu thu hồi toàn bộ các phiên đăng nhập khác của tài khoản này trên các thiết bị khác (`BR-10`), ghi nhật ký kiểm toán và thông báo *"Đổi mật khẩu cá nhân thành công!"* | Tương tác | Đang đăng nhập | Kết thúc (Đóng hộp thoại) |
| FC.AUTH.DMK.TD.02 | **Người dùng hủy bỏ bước kích hoạt mật khẩu lần đầu để quay lại màn hình đăng nhập:** Tại `CB.01`, nếu **Người dùng** nhấn nút **Đăng xuất / Quay lại màn hình đăng nhập** → **Hệ thống** hủy phiên tạm thời, giữ nguyên trạng thái *Chờ kích hoạt* cùng mật khẩu khởi tạo ban đầu của tài khoản và đưa người dùng về màn hình đăng nhập `SCR-01`. | Tương tác | CB.01 | Quay về `SCR-01` |

---

## 5. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.AUTH.DMK.NL.01 | **Mật khẩu mới có độ dài ngoài khoảng 9–64 ký tự, chứa khoảng trắng, trùng mật khẩu cũ hoặc xác nhận không khớp (`E-AU-03`):** Tại `CB.03` (hoặc trong `TD.01`), nếu mật khẩu mới có độ dài $\le 8$ ký tự hoặc $> 64$ ký tự, có khoảng trắng, trùng với mật khẩu hiện tại/mật khẩu khởi tạo, hoặc hai ô nhập không khớp nhau → **Hệ thống** từ chối lưu, bảo toàn nguyên vẹn mật khẩu hiện có và hiển thị thông báo lỗi `E-AU-03`: *"Mật khẩu mới phải có độ dài từ 9 đến 64 ký tự (trên 8 ký tự), không chứa khoảng trắng, khác mật khẩu hiện tại và khớp với mật khẩu xác nhận."* | Tự động | CB.03 / TD.01 | Giữ nguyên biểu mẫu |
| FC.AUTH.DMK.NL.02 | **Nhập sai mật khẩu hiện tại khi chủ động đổi mật khẩu định kỳ (`E-AU-04`):** Trong luồng `TD.01`, nếu chuỗi nhập tại ô *Mật khẩu hiện tại* không khớp với mật khẩu đang lưu của tài khoản → **Hệ thống** từ chối cập nhật, xóa trống ô *Mật khẩu hiện tại* và hiển thị thông báo lỗi `E-AU-04`: *"Mật khẩu hiện tại không chính xác. Vui lòng kiểm tra lại."* | Tự động | TD.01 | Giữ nguyên hộp thoại |
| FC.AUTH.DMK.NL.03 | **Người dùng ở trạng thái Chờ kích hoạt cố tình gõ đường dẫn URL để bỏ qua bước đổi mật khẩu lần đầu:** Tại `CB.01`, nếu người dùng chưa hoàn tất đổi mật khẩu lần đầu mà tự gõ đường dẫn sang `SCR-02`, `SCR-03` hoặc bất kỳ chức năng nào khác → **Hệ thống** chặn yêu cầu và tự động điều hướng ngược về biểu mẫu **Kích hoạt tài khoản — Đổi mật khẩu lần đầu** tại `CB.01`. | Tự động | CB.01 | Quay về `CB.01` |

---

## 6. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ---------------- | -------- |
| 1 | BR.DMK.01 | **Chính sách bắt buộc đổi mật khẩu lần đầu trong hạn 30 ngày (*First-login policy* — Tham chiếu `BR-03` của `MD.AUTH`):** Mọi tài khoản ở trạng thái *Chờ kích hoạt* (vừa được tạo mới hoặc vừa được Quản trị viên đặt lại mật khẩu tạm) bắt buộc phải hoàn tất đổi sang mật khẩu cá nhân mới trong vòng `30` ngày kể từ ngày cấp trước khi được phép truy cập bất kỳ màn hình nghiệp vụ nào của hệ thống. | Hệ thống |
| 2 | BR.DMK.02 | **Tiêu chuẩn độ dài và tính hợp lệ của mật khẩu mới (Tham chiếu `BR-04` của `MD.AUTH`):** Mật khẩu mới do người dùng thiết lập bắt buộc có độ dài từ `9` đến `64` ký tự (trên 8 ký tự), không chứa khoảng trắng (không bắt buộc ký tự đặc biệt), bắt buộc khác mật khẩu đang sử dụng và phải trùng khớp hoàn toàn giữa hai lần nhập (*Mật khẩu mới* và *Xác nhận mật khẩu mới*). | Hệ thống |
| 3 | BR.DMK.03 | **Bảo toàn phiên hiện tại và thu hồi các phiên khác sau khi đổi mật khẩu (Tham chiếu `BR-10`, `BR-12` của `MD.AUTH`):** Ngay khi mật khẩu mới được lưu thành công, hệ thống căn cứ theo Mã phiên làm việc hiện tại để giữ nguyên phiên đang thao tác nhưng phát tín hiệu thu hồi hiệu lực tất cả các phiên đăng nhập khác của tài khoản đó trên các thiết bị/trình duyệt khác và ghi nhận sự kiện vào nhật ký kiểm toán (không lưu nội dung mật khẩu). | Hệ thống |

---

## 7. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `FC.AUTH.DMK.XX` với `XX` = STT (2 chữ số). Màn hình áp dụng: Biểu mẫu Kích hoạt tài khoản trên `SCR-01` và Hộp thoại Đổi mật khẩu cá nhân.

### 7.1. Danh sách thành phần giao diện (UI Controls)

| STT | Code | Tên trường / Thành phần | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ----------------------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 1 | FC.AUTH.DMK.01 | Khung thông báo chính sách đổi mật khẩu lần đầu | Khung thông báo bảo mật | Chuỗi ký tự | 300 | Hiển thị cố định trên biểu mẫu kích hoạt lần đầu (`CB.01`) | Y | Y | N | Nội dung: *"Bắt buộc đổi mật khẩu lần đầu: Để bảo mật tài khoản, vui lòng thiết lập mật khẩu cá nhân mới (tối thiểu 9 ký tự) trước khi bắt đầu sử dụng hệ thống."* | Khớp `SCR-AD-01-M2` & `SCR-01` |
| 2 | FC.AUTH.DMK.02 | Ô nhập Mật khẩu hiện tại | Ô nhập mật khẩu | Chuỗi ký tự | 64 | Chỉ hiển thị trên hộp thoại đổi mật khẩu định kỳ (`TD.01`) | Y (tại `TD.01`) | N | N | Kiểm tra xác thực người dùng hiện tại trước khi cho phép đổi (`E-AU-04`) | Ẩn ở `CB.01` vì vừa nhập khi login |
| 3 | FC.AUTH.DMK.03 | Ô nhập Mật khẩu cá nhân mới | Ô nhập mật khẩu & Nút Ẩn/Hiện | Chuỗi ký tự | 64 | Độ dài từ `9` đến `64` ký tự, không có khoảng trắng | Y | N | N | Gợi ý: *"Nhập mật khẩu mới (9–64 ký tự, không khoảng trắng)"*; có nút Ẩn/Hiện mật khẩu | Kiểm tra `E-AU-03` |
| 4 | FC.AUTH.DMK.04 | Ô nhập Xác nhận mật khẩu mới | Ô nhập mật khẩu & Nút Ẩn/Hiện | Chuỗi ký tự | 64 | Phải khớp hoàn toàn với `FC.AUTH.DMK.03` | Y | N | N | Gợi ý: *"Nhập lại mật khẩu mới để xác nhận"* | Kiểm tra `E-AU-03` |
| 5 | FC.AUTH.DMK.05 | Chỉ báo kiểm tra điều kiện mật khẩu | Dòng gợi ý trực tiếp | Chuỗi ký tự | 200 | Đổi màu Xanh lá khi đạt đủ điều kiện độ dài `9`–`64` ký tự và khớp xác nhận | Y | Y | N | Giúp người dùng nhận biết ngay khi đang gõ trước khi bấm Lưu | |
| 6 | FC.AUTH.DMK.06 | Nút Kích hoạt & Hoàn tất / Lưu mật khẩu mới | Nút hành động chính | Không áp dụng | Không áp dụng | Kích hoạt kiểm tra và lưu mật khẩu mới (`CB.02` / `TD.01`) | N | N | N | Khóa nút tạm thời trong lúc hệ thống đang xử lý cập nhật | |
| 7 | FC.AUTH.DMK.07 | Nút Hủy / Quay lại màn hình đăng nhập | Nút hành động phụ | Không áp dụng | Không áp dụng | Đóng hộp thoại (ở `TD.01`) hoặc đăng xuất về `SCR-01` (ở `TD.02`) | N | N | N | Bảo toàn nguyên trạng mật khẩu cũ nếu người dùng hủy thao tác | |

### 7.2. Danh sách trường dữ liệu (Data Dictionary / Fields)

| STT | Code | Tên trường dữ liệu | Thực thể nghiệp vụ | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ------------------ | ------------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 8 | FC.AUTH.DMK.08 | Cờ bắt buộc đổi mật khẩu lần đầu | Tài khoản người dùng (`UserAccount`) | Cờ luận lý (Đúng/Sai) | Không áp dụng | Mặc định `Đúng (true)` khi tạo mới/đặt lại mật khẩu tạm; chuyển thành `Sai (false)` tại `CB.04` | Y | Y | N | Đồng bộ với trạng thái `Chờ kích hoạt` / `Đang hoạt động` của tài khoản | Tuân thủ `BR.DMK.01` |
| 9 | FC.AUTH.DMK.09 | Thời hạn hiệu lực mật khẩu khởi tạo / mật khẩu tạm | Tài khoản người dùng (`UserAccount`) | Ngày giờ | Không áp dụng | Bằng thời điểm cấp phát/đặt lại cộng thêm `30` ngày; xóa về rỗng sau khi kích hoạt tại `CB.04` | N | Y | N | Dùng để kiểm tra hết hạn mật khẩu tạm (`E-AU-02`) | |
| 10 | FC.AUTH.DMK.10 | Thời điểm đổi mật khẩu gần nhất | Tài khoản người dùng (`UserAccount`) | Ngày giờ | Không áp dụng | Giờ máy chủ tại thời điểm lưu mật khẩu mới thành công | N | Y | N | Dùng làm mốc thu hồi hiệu lực của các phiên đăng nhập cũ (`BR.DMK.03`) | |

---

## 8. Giao diện

- **Màn hình tương ứng trên User Flow:** `SCR-01` (*Màn hình Đăng nhập & Kích hoạt mật khẩu lần đầu*) trong [docs/project-overview/srs/project-overview-userflow.md](../project-overview-userflow.md) và chính sách hiển thị tại [docs/project-overview/html-wireframe/scr-ad-01-modal.html](../../html-wireframe/scr-ad-01-modal.html).
- **Thiết bị hỗ trợ:** Máy tính để bàn (*Desktop*), Máy tính bảng (*Tablet*) và Điện thoại di động (*Mobile*).

---

## 9. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | -------------- | --------------- | ----- |
| MD.AUTH | Bước 3, Bước 4 | Thao tác / Tự động | Người dùng đã xác thực mật khẩu khởi tạo (ở trạng thái *Chờ kích hoạt*, còn hạn 30 ngày) hoặc đang đăng nhập hợp lệ (ở trạng thái *Đang hoạt động*). | Mật khẩu cá nhân mới (`9`–`64` ký tự) được lưu mã hóa; trạng thái tài khoản chuyển sang *Đang hoạt động* và thu hồi các phiên cũ trên thiết bị khác. | Kích hoạt tài khoản bằng cách đổi mật khẩu lần đầu hoặc chủ động đổi mật khẩu cá nhân định kỳ. |
