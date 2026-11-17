---
type: md-module
module: AUTH
feature: project-overview
status: draft
updated: 2026-11-15
links:
  - docs/project-overview/brainstorms/gr2-ai-edtech-tong-quan.md
  - docs/project-overview/srs/project-overview-userflow.md
  - docs/project-overview/usecases/uc-provision-user-account.md
  - docs/project-overview/usecases/uc-change-account-password.md
  - docs/project-overview/html-wireframe/scr-ad-01-modal.html
  - docs/_shared/project-profile.md
---

# MD.AUTH - Xác thực và Quản trị Tài khoản

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------ | -------------- | -------- |
| 1 | 2026-11-15 | @pxt | Khởi tạo tài liệu đặc tả SRS Module Xác thực và Quản trị Tài khoản (`MD.AUTH`) |
| 2 | 2026-11-15 | @senior-ba, @qa-reviewer, @tech-reviewer | Rà soát & cập nhật v2: bổ sung thời hạn hiệu lực `30` ngày cho mật khẩu khởi tạo/mật khẩu tạm, chặn khóa tài khoản Giảng viên đang phụ trách lớp học phần đang mở (`E-AU-07`), bổ sung mã lỗi truy cập trái vai trò (`E-AU-08`), làm rõ quy tắc độ phức tạp mật khẩu và đồng bộ kênh thông báo nội bộ (*In-app*) |

---

## 2. Định nghĩa

Module **Xác thực và Quản trị Tài khoản** (`MD.AUTH`) chịu trách nhiệm quản lý toàn bộ vòng đời định danh người dùng, cấp phát tài khoản tập trung, xác thực đăng nhập, kiểm soát chính sách mật khẩu lần đầu và phân quyền truy cập theo vai trò (*Quản trị viên*, *Giảng viên*, *Sinh viên*) trên toàn nền tảng Học tập Trực tuyến tích hợp AI. Do đặc thù môi trường đào tạo đại học, hệ thống không mở cổng tự đăng ký tự do mà toàn bộ tài khoản do Quản trị viên (`Admin`) khởi tạo tập trung (đơn lẻ hoặc nhập hàng loạt từ tệp danh sách) kèm mật khẩu khởi tạo ngẫu nhiên.

Kết quả xử lý: mỗi tài khoản người dùng được lưu trữ với định danh duy nhất gồm Mã định danh học vụ (Mã số sinh viên / Mã số giảng viên / Mã quản trị viên), Email tổ chức, Họ và tên, Khoa/Viện trực thuộc, Vai trò phân quyền (*Sinh viên*, *Giảng viên*, *Quản trị viên*), trạng thái vòng đời (*Chờ kích hoạt*, *Đang hoạt động*, *Đã khóa*) và thời hạn hiệu lực của mật khẩu khởi tạo/mật khẩu tạm. Mọi thao tác cấp phát tài khoản, đặt lại mật khẩu tạm, khóa hoặc mở khóa tài khoản của Quản trị viên và sự kiện kích hoạt mật khẩu của người dùng đều được ghi nhận đầy đủ vào nhật ký kiểm toán hệ thống.

Mục tiêu nghiệp vụ:

- Đảm bảo 100% người dùng truy cập nền tảng đều được định danh chính xác theo mã số và email tổ chức của nhà trường, ngăn chặn hoàn toàn truy cập trái phép giữa các vai trò (`E-AU-08`).
- Rút ngắn thời gian cấp phát tài khoản đầu mỗi học kỳ cho Quản trị viên thông qua công cụ nhập danh sách hàng loạt và tự động sinh mật khẩu khởi tạo.
- Bảo vệ an toàn tài khoản cá nhân bằng chính sách bắt buộc đổi mật khẩu khởi tạo ngay ở lần đăng nhập đầu tiên (*First-login policy*, có thời hạn kích hoạt trong vòng `30` ngày) với độ dài mật khẩu tối thiểu từ `9` đến `64` ký tự (trên 8 ký tự).
- Đảm bảo tính liên tục trong giảng dạy và học tập: hỗ trợ Quản trị viên tra cứu, cấp lại mật khẩu tạm hoặc khóa/mở khóa tài khoản tức thì (kèm kiểm tra ràng buộc giảng viên đang phụ trách lớp học phần đang mở trước khi khóa) và lưu vết kiểm toán minh bạch.

Phạm vi giai đoạn này là **xác thực tập trung bằng tài khoản nội bộ nhà trường cấp, quản lý vòng đời tài khoản 3 vai trò, chính sách đổi mật khẩu lần đầu và thông báo nội bộ (In-app)**. Ngoài phạm vi: tự đăng ký tài khoản công khai; đăng nhập qua mạng xã hội bên thứ ba; tự động khóa tài khoản khi nhập sai mật khẩu nhiều lần; gửi mật khẩu qua cổng tin nhắn SMS hoặc máy chủ thư điện tử (Email) bên ngoài.

---

## 3. Giao diện và Luồng quy trình

Module gồm màn hình Đăng nhập và kích hoạt mật khẩu lần đầu (`SCR-01`), biểu mẫu đổi mật khẩu cá nhân trong phần cài đặt tài khoản, màn hình Quản trị người dùng và danh sách tài khoản (`SCR-AD-01`), hộp thoại Thêm mới và cấp phát tài khoản đơn lẻ (`SCR-AD-01-M2`) và hộp thoại Nhập danh sách tài khoản hàng loạt từ tệp bảng tính.

| Step | Tên bước | Mô tả |
| ---- | -------- | ----- |
| Bước 1 | Cấp phát tài khoản đơn lẻ hoặc hàng loạt | Quản trị viên truy cập màn hình Quản trị người dùng (`SCR-AD-01`), chọn tạo tài khoản đơn lẻ trên hộp thoại `SCR-AD-01-M2` (chọn vai trò, nhập Họ tên, Mã định danh, Email tổ chức, chọn Khoa/Viện và mật khẩu khởi tạo tự sinh) hoặc tải tệp danh sách `.xlsx`/`.csv` để khởi tạo hàng loạt tài khoản ở trạng thái *Chờ kích hoạt* (hiệu lực mật khẩu khởi tạo `30` ngày) |
| Bước 2 | Đăng nhập và kiểm tra trạng thái tài khoản | Người dùng nhập Email tổ chức (hoặc Mã định danh) và mật khẩu tại màn hình `SCR-01`; hệ thống kiểm tra thông tin xác thực, đối chiếu trạng thái tài khoản (*Chờ kích hoạt*, *Đang hoạt động*, *Đã khóa*) và hạn hiệu lực mật khẩu khởi tạo để quyết định luồng tiếp theo |
| Bước 3 | Kích hoạt tài khoản và bắt buộc đổi mật khẩu lần đầu | Nếu tài khoản đang ở trạng thái *Chờ kích hoạt* (và mật khẩu khởi tạo/tạm thời còn trong hạn `30` ngày), hệ thống chặn vào trang chính và yêu cầu người dùng thiết lập mật khẩu cá nhân mới (độ dài từ `9` đến `64` ký tự, không chứa khoảng trắng, khác mật khẩu khởi tạo); sau khi lưu thành công, tài khoản chuyển sang *Đang hoạt động* |
| Bước 4 | Điều hướng phân quyền theo vai trò và quản lý phiên | Hệ thống khởi tạo phiên làm việc có mã định danh phiên riêng và điều hướng người dùng vào đúng không gian theo vai trò: Quản trị viên vào Bảng điều khiển quản trị (`SCR-AD-01`), Giảng viên và Sinh viên vào Trang chủ Lớp học phần (`SCR-02`); hỗ trợ tự đổi mật khẩu định kỳ và đăng xuất an toàn |
| Bước 5 | Tra cứu, đặt lại mật khẩu tạm và khóa/mở khóa tài khoản | Trong quá trình vận hành, Quản trị viên tìm kiếm tài khoản trên `SCR-AD-01` để đặt lại mật khẩu tạm (đưa tài khoản về trạng thái *Chờ kích hoạt* kèm hạn `30` ngày mới) hoặc khóa/mở khóa quyền truy cập của tài khoản (sau khi kiểm tra giảng viên không còn lớp học phần đang mở chưa bàn giao) và ghi nhận vào nhật ký kiểm toán |

Luồng tóm tắt: Cấp phát tài khoản đơn lẻ hoặc hàng loạt → Đăng nhập và kiểm tra trạng thái tài khoản → Kích hoạt tài khoản và bắt buộc đổi mật khẩu lần đầu → Điều hướng phân quyền theo vai trò và quản lý phiên → Tra cứu, đặt lại mật khẩu tạm và khóa/mở khóa tài khoản

Sơ đồ luồng màn hình chi tiết: [docs/project-overview/srs/project-overview-userflow.md](project-overview-userflow.md)

---

## 4. Danh sách các chức năng

| FC Code | Tên chức năng | Mô tả |
| ------- | ------------- | ----- |
| FC.AUTH.DNH | Đăng nhập, đăng xuất và điều hướng phân quyền | Xác thực người dùng bằng Email tổ chức hoặc Mã định danh kết hợp mật khẩu trên `SCR-01`; kiểm tra trạng thái hiệu lực của tài khoản; khởi tạo phiên làm việc, điều hướng đúng không gian theo vai trò (*Admin*, *Giảng viên*, *Sinh viên*), chặn truy cập trái vai trò (`E-AU-08`) và xử lý đăng xuất thu hồi phiên |
| FC.AUTH.DMK | Kích hoạt tài khoản lần đầu và đổi mật khẩu cá nhân | Yêu cầu người dùng đổi mật khẩu khởi tạo/mật khẩu tạm ngay ở lần đăng nhập đầu tiên (*First-login policy*) để chuyển tài khoản sang *Đang hoạt động*; cho phép người dùng đã kích hoạt chủ động đổi mật khẩu cá nhân định kỳ với quy tắc độ dài từ `9` đến `64` ký tự |
| FC.AUTH.CPT | Cấp phát tài khoản người dùng đơn lẻ và hàng loạt | Cho phép Quản trị viên khởi tạo tài khoản mới theo từng cá nhân (`SCR-AD-01-M2`) gắn với Khoa/Viện và mật khẩu ngẫu nhiên tự sinh (hỗ trợ sinh lại, sao chép, chỉnh sửa) hoặc nhập hàng loạt từ tệp bảng tính (`.xlsx`, `.csv`) kèm bước kiểm tra dữ liệu hợp lệ/trùng lặp trước khi lưu |
| FC.AUTH.QLT | Tra cứu, đặt lại mật khẩu và khóa/mở khóa tài khoản | Cung cấp công cụ cho Quản trị viên trên `SCR-AD-01` để tìm kiếm, lọc danh sách người dùng theo vai trò/Khoa-Viện/trạng thái, cấp lại mật khẩu tạm khi người dùng quên mật khẩu, khóa hoặc mở khóa tài khoản (chặn tự khóa chính mình hoặc khóa giảng viên đang có lớp mở) và lưu vết vào nhật ký kiểm toán |

---

## 5. Thông tin chung chức năng

| STT | Hạng mục | Nội dung |
| --- | -------- | -------- |
| 1 | Tên chức năng | Xác thực và Quản trị Tài khoản |
| 2 | Mô tả | Quản lý tập trung danh sách tài khoản của Quản trị viên, Giảng viên và Sinh viên; xác thực đăng nhập, kiểm soát bắt buộc đổi mật khẩu lần đầu, phân quyền truy cập theo vai trò và hỗ trợ thu hồi/cấp lại quyền truy cập kèm nhật ký kiểm toán |
| 3 | Tác nhân | Quản trị viên (cấp phát tài khoản đơn lẻ/hàng loạt, tra cứu, đặt lại mật khẩu tạm, khóa/mở khóa tài khoản); Giảng viên và Sinh viên (đăng nhập, kích hoạt tài khoản lần đầu, đổi mật khẩu cá nhân, đăng xuất) |
| 4 | Điều kiện trước | Danh mục Khoa/Viện và 3 vai trò chuẩn (*Sinh viên*, *Giảng viên*, *Quản trị viên*) đã được khởi tạo trên hệ thống; đối với thao tác quản trị, người dùng phải đăng nhập hợp lệ với vai trò Quản trị viên |
| 5 | Điều kiện sau | Tài khoản mới được tạo ở trạng thái *Chờ kích hoạt* với định danh duy nhất và hạn kích hoạt mật khẩu tạm `30` ngày; người dùng đăng nhập và kích hoạt mật khẩu thành công được chuyển sang trạng thái *Đang hoạt động* và điều hướng đúng không gian vai trò; tài khoản bị khóa bị thu hồi ngay mọi phiên làm việc đang mở trên toàn bộ các phân hệ; mọi thao tác quản trị được ghi vào nhật ký kiểm toán |
| 6 | Ngoại lệ | Sai thông tin đăng nhập (`E-AU-01`); tài khoản đang bị khóa hoặc mật khẩu khởi tạo/tạm thời đã quá hạn `30` ngày (`E-AU-02`); mật khẩu mới không đạt độ dài từ `9` đến `64` ký tự, chứa khoảng trắng, trùng mật khẩu cũ hoặc xác nhận không khớp (`E-AU-03`); mật khẩu hiện tại không đúng khi tự đổi mật khẩu (`E-AU-04`); trùng Mã định danh hoặc Email tổ chức khi cấp phát (`E-AU-05`); tệp danh sách nhập hàng loạt sai định dạng/cấu trúc cột, rỗng (`0` dòng dữ liệu) hoặc vượt giới hạn `10 MB` / `500` dòng (`E-AU-06`); Quản trị viên thao tác tự khóa chính tài khoản của mình hoặc khóa Giảng viên đang phụ trách lớp học phần đang mở (`E-AU-07`); người dùng truy cập đường dẫn chức năng không thuộc vai trò phân quyền (`E-AU-08`) |
| 7 | Các yêu cầu đặc biệt | Mật khẩu người dùng bắt buộc được mã hóa một chiều trước khi lưu trữ, tuyệt đối không lưu hoặc hiển thị lại mật khẩu hiện hành dưới dạng văn bản thuần sau bước cấp phát ban đầu; khi tài khoản bị khóa hoặc đổi mật khẩu, tín hiệu thu hồi phiên phải có hiệu lực tức thì trên toàn bộ các phân hệ của nền tảng; thông báo đăng nhập sai không tiết lộ cụ thể trường nào sai để chống dò quét tài khoản |

---

## 6. Quy tắc nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Diễn giải |
| --- | ---------- | ---------------- | --------- |
| 1 | BR-01 | Hệ thống chỉ hỗ trợ cấp phát tài khoản tập trung bởi Quản trị viên theo 3 vai trò cố định: *Sinh viên (Student)*, *Giảng viên (Instructor)* và *Quản trị viên (Admin)*; mỗi tài khoản bắt buộc gắn với 01 Khoa/Viện trực thuộc | Không mở cổng tự đăng ký công khai. Mỗi tài khoản gắn cố định với 01 vai trò chính để kiểm soát chặt chẽ ranh giới quyền hạn giữa người quản trị hạ tầng, người giảng dạy và người học |
| 2 | BR-02 | Mã định danh học vụ (MSSV / MSGV / Mã Admin) và Email tổ chức là duy nhất trên toàn hệ thống (không phân biệt chữ hoa/thường và tự động cắt khoảng trắng thừa ở hai đầu) | Khi tạo đơn lẻ hoặc nhập hàng loạt, nếu phát hiện trùng Mã định danh hoặc trùng Email tổ chức với tài khoản đã tồn tại (hoặc trùng giữa các dòng trong cùng tệp tải lên), hệ thống từ chối bản ghi trùng và báo mã lỗi `E-AU-05` |
| 3 | BR-03 | Mọi tài khoản vừa được khởi tạo mới hoặc vừa được Quản trị viên đặt lại mật khẩu tạm đều mang trạng thái *Chờ kích hoạt* (bật cờ bắt buộc đổi mật khẩu lần đầu — *First-login policy*) và mật khẩu khởi tạo/tạm thời có thời hạn hiệu lực `30` ngày kể từ thời điểm cấp | Nếu người dùng đăng nhập trong vòng `30` ngày, hệ thống chỉ cho phép truy cập biểu mẫu đổi mật khẩu lần đầu (chặn mọi điều hướng khác). Nếu quá `30` ngày mà tài khoản vẫn chưa kích hoạt, mật khẩu tạm tự động hết hiệu lực (`E-AU-02`) và người dùng cần liên hệ Quản trị viên để cấp lại mật khẩu tạm mới |
| 4 | BR-04 | Mật khẩu hợp lệ (cả mật khẩu khởi tạo do Admin chỉnh sửa và mật khẩu cá nhân mới của người dùng) phải có độ dài từ `9` đến `64` ký tự (tức trên 8 ký tự), không chứa khoảng trắng (không bắt buộc ký tự đặc biệt đối với mật khẩu người dùng tự đặt); khi đổi mật khẩu cá nhân thì mật khẩu mới phải khác mật khẩu hiện tại và khớp với ô xác nhận | Nếu vi phạm bất kỳ điều kiện nào, hệ thống từ chối lưu và hiển thị thông báo lỗi `E-AU-03`. Riêng chuỗi mật khẩu tự sinh mặc định trên hộp thoại cấp phát của Quản trị viên luôn có độ dài `12` ký tự kết hợp chữ hoa, chữ thường, chữ số và ký tự đặc biệt để đảm bảo độ mạnh ban đầu |
| 5 | BR-05 | Hệ thống cho phép đăng nhập bằng Email tổ chức hoặc Mã định danh kết hợp mật khẩu; khi sai thông tin xác thực thì hiển thị thông báo chung `E-AU-01` và không tự động khóa tài khoản khi nhập sai nhiều lần | Tuân thủ quyết định nghiệp vụ: trong môi trường học tập đại học, tránh việc sinh viên quên mật khẩu hoặc bị người khác cố tình nhập sai dẫn đến khóa tài khoản hàng loạt ngay trong giờ làm bài kiểm tra |
| 6 | BR-06 | Tài khoản ở trạng thái *Đã khóa* bị từ chối đăng nhập (`E-AU-02`); nếu tài khoản đang có phiên làm việc mở tại thời điểm bị Quản trị viên khóa thì tín hiệu thu hồi phiên được phát đi để ngắt hiệu lực phiên đó ngay lập tức trên toàn bộ các phân hệ | Đảm bảo khi Quản trị viên khóa một tài khoản vi phạm hoặc nghỉ học/nghỉ việc, người đó không thể tiếp tục thực hiện bất kỳ thao tác nào trên cả Core LMS lẫn 4 phân hệ AI |
| 7 | BR-07 | Quản trị viên không được tự khóa tài khoản Quản trị viên đang đăng nhập; đồng thời không được khóa tài khoản của Giảng viên đang là Giảng viên phụ trách chính của ít nhất `01` lớp học phần đang ở trạng thái *Đang hoạt động* (`E-AU-07`) | Để khóa tài khoản của một Giảng viên đang đứng lớp trong kỳ, Quản trị viên bắt buộc phải chuyển quyền phụ trách các lớp học phần đang mở của giảng viên đó sang một giảng viên khác tại `FC.LMSC.MLH` (hoặc kết thúc lớp) trước khi khóa, nhằm tránh làm mồ côi lớp học phần và treo các bài chờ duyệt |
| 8 | BR-08 | Khi nhập danh sách tài khoản hàng loạt từ tệp bảng tính (`.xlsx`, `.csv`, dung lượng $\le 10$ MB, từ `1` đến tối đa `500` dòng dữ liệu/lần), hệ thống phải kiểm tra cấu trúc tệp và hiển thị bảng đối chiếu trước khi khởi tạo | Tệp sai định dạng, rỗng (`0` dòng dữ liệu), vượt quá `10 MB` / `500` dòng hoặc thiếu cột bắt buộc (*Vai trò*, *Họ và tên*, *Mã định danh*, *Email tổ chức*, *Mã Khoa/Viện*) bị từ chối toàn bộ (`E-AU-06`). Nếu tệp có một số dòng lỗi/trùng lặp và các dòng còn lại hợp lệ, hệ thống liệt kê rõ từng dòng lỗi để Quản trị viên chọn *Chỉ tạo các dòng hợp lệ* (trong một giao dịch nguyên tử) hoặc *Hủy để sửa lại tệp* |
| 9 | BR-09 | Sau khi hoàn tất cấp phát tài khoản (đơn lẻ hoặc hàng loạt) hoặc đặt lại mật khẩu tạm, hệ thống cho phép Quản trị viên sao chép hoặc tải xuống danh sách thông tin tài khoản kèm mật khẩu khởi tạo đúng một lần ngay tại phiên thao tác | Vì mật khẩu được mã hóa một chiều khi lưu trữ, sau khi đóng hộp thoại kết quả cấp phát, ngay cả Quản trị viên cũng không thể xem lại mật khẩu cũ mà chỉ có thể thực hiện chức năng *Đặt lại mật khẩu tạm* mới |
| 10 | BR-10 | Mỗi phiên đăng nhập được định danh bằng một Mã phiên làm việc riêng; khi người dùng chủ động đổi mật khẩu định kỳ, hệ thống giữ nguyên phiên hiện tại đang thao tác nhưng phát tín hiệu thu hồi toàn bộ các phiên đăng nhập khác của tài khoản đó trên các thiết bị/trình duyệt khác | Đảm bảo trải nghiệm liền mạch trên thiết bị người dùng vừa đổi mật khẩu trong khi vẫn ngắt kết nối ngay lập tức trên mọi thiết bị khác nếu tài khoản từng bị lộ mật khẩu |
| 11 | BR-11 | Điều hướng sau đăng nhập thành công (khi tài khoản ở trạng thái *Đang hoạt động*) được quyết định nghiêm ngặt bởi vai trò của tài khoản; mọi hành vi truy cập đường dẫn URL trái vai trò đều bị chặn với mã lỗi `E-AU-08` | Tài khoản *Quản trị viên* chuyển tới màn hình Quản trị hệ thống (`SCR-AD-01`); tài khoản *Giảng viên* và *Sinh viên* chuyển tới Trang chủ Dashboard Lớp học phần (`SCR-02`) |
| 12 | BR-12 | Mọi sự kiện tạo mới tài khoản (đơn lẻ/hàng loạt), đặt lại mật khẩu tạm, khóa tài khoản, mở khóa tài khoản và kích hoạt mật khẩu lần đầu bắt buộc phải ghi vết vào Nhật ký kiểm toán hệ thống (`AuditLog`) | Bản ghi nhật ký lưu rõ: thời điểm thực hiện, tài khoản thực hiện, loại hành động quản trị, đối tượng đích bị tác động và chi tiết trạng thái trước/sau (tuyệt đối không ghi chuỗi mật khẩu vào nhật ký) |

---

## 7. Tiêu chí chấp nhận (Acceptance Criteria): Thông tin đầu vào, đầu ra

| STT | Mã điều kiện | Mô tả tiêu chí | Điều kiện Đạt |
| --- | ------------ | -------------- | ------------- |
| 1 | AC.01 | Cấp phát tài khoản đơn lẻ thành công | Given Quản trị viên đang mở hộp thoại Thêm người dùng (`SCR-AD-01-M2`), When Quản trị viên chọn vai trò *Sinh viên*, nhập Họ và tên `"Nguyễn Văn An"`, Mã định danh `"20210001"`, Email `"an.nv210001@sis.hust.edu.vn"`, chọn Khoa/Viện *"Trường Công nghệ Thông tin & TT (SoICT)"*, giữ mật khẩu khởi tạo tự sinh `12` ký tự, tích chọn tạo thông báo nội bộ chào mừng và bấm *Tạo tài khoản & Cấp phát*, Then hệ thống lưu tài khoản mới ở trạng thái *Chờ kích hoạt* (hạn kích hoạt `30` ngày), ghi nhận 01 dòng nhật ký kiểm toán và hiển thị thông báo tạo thành công kèm nút sao chép thông tin đăng nhập |
| 2 | AC.02 | Chặn tạo tài khoản đơn lẻ khi trùng Mã định danh hoặc Email tổ chức | Given trên hệ thống đã tồn tại tài khoản có Mã định danh `"20210001"` hoặc Email `"an.nv210001@sis.hust.edu.vn"`, When Quản trị viên nhập lại một trong hai thông tin trên và bấm *Tạo tài khoản & Cấp phát*, Then hệ thống từ chối lưu, giữ nguyên hộp thoại và hiển thị lỗi `E-AU-05` *"Mã định danh hoặc Email tổ chức đã tồn tại trên hệ thống. Vui lòng kiểm tra lại."* |
| 3 | AC.03 | Nhập danh sách tài khoản hàng loạt có kiểm tra dòng hợp lệ và dòng lỗi | Given Quản trị viên tải lên tệp `.xlsx` gồm `50` dòng người dùng trong đó có `48` dòng hợp lệ và `02` dòng bị trùng mã định danh với dữ liệu hiện có (hoặc trùng nhau trong tệp), When hệ thống hoàn tất phân tích tệp tải lên, Then màn hình hiển thị bảng đối chiếu phân tách rõ `48` dòng hợp lệ và `02` dòng lỗi kèm lý do; khi Quản trị viên bấm xác nhận khởi tạo cho các dòng hợp lệ, hệ thống tạo đúng `48` tài khoản ở trạng thái *Chờ kích hoạt* và cho phép tải tệp kết quả bàn giao |
| 4 | AC.04 | Chặn tệp nhập hàng loạt sai định dạng, rỗng (0 dòng) hoặc sai cấu trúc cột | Given Quản trị viên mở chức năng nhập tài khoản hàng loạt, When Quản trị viên tải lên tệp `.pdf`, tệp `.xlsx` rỗng chỉ có tiêu đề mà không có dòng dữ liệu nào, tệp vượt quá `500` dòng hoặc thiếu cột bắt buộc (*Mã định danh*, *Email tổ chức*, *Mã Khoa/Viện*), Then hệ thống dừng xử lý ngay lập tức, không tạo bất kỳ bản ghi nào và hiển thị lỗi `E-AU-06` *"Tệp danh sách không đúng định dạng (.xlsx, .csv), không có dữ liệu (hoặc vượt quá 10MB / 500 dòng) hoặc thiếu cột thông tin bắt buộc. Vui lòng tải tệp mẫu chuẩn."* |
| 5 | AC.05 | Đăng nhập lần đầu và bắt buộc đổi mật khẩu khởi tạo (*First-login policy*) | Given tài khoản của sinh viên `"20210001"` đang ở trạng thái *Chờ kích hoạt* và còn trong hạn `30` ngày kể từ ngày cấp, When sinh viên nhập đúng Email/Mã định danh và mật khẩu khởi tạo tại `SCR-01`, Then hệ thống không đưa vào trang chủ ngay mà hiển thị biểu mẫu *Kích hoạt tài khoản — Đổi mật khẩu lần đầu*; khi sinh viên nhập mật khẩu mới dài `9` ký tự trở lên (không chứa khoảng trắng, khác mật khẩu khởi tạo) và xác nhận khớp, hệ thống cập nhật mật khẩu, chuyển trạng thái tài khoản sang *Đang hoạt động* và điều hướng vào `SCR-02` |
| 6 | AC.06 | Chặn mật khẩu mới ngoài biên độ dài 9–64 ký tự hoặc không khớp xác nhận | Given người dùng đang ở biểu mẫu đổi mật khẩu lần đầu hoặc đổi mật khẩu định kỳ, When người dùng nhập mật khẩu mới chỉ có `8` ký tự (hoặc `65` ký tự, hoặc chứa khoảng trắng, hoặc trùng với mật khẩu hiện tại, hoặc ô nhập lại không khớp) và bấm Lưu, Then hệ thống từ chối cập nhật, bảo toàn mật khẩu cũ và hiển thị lỗi `E-AU-03` *"Mật khẩu mới phải có độ dài từ 9 đến 64 ký tự (trên 8 ký tự), không chứa khoảng trắng, khác mật khẩu hiện tại và khớp với mật khẩu xác nhận."* |
| 7 | AC.07 | Đăng nhập thành công, điều hướng đúng vai trò và chặn truy cập trái vai trò | Given tài khoản đã ở trạng thái *Đang hoạt động*, When người dùng nhập đúng thông tin xác thực trên `SCR-01` và bấm *Đăng nhập*, Then hệ thống khởi tạo phiên làm việc và điều hướng: nếu là *Quản trị viên* thì vào `SCR-AD-01`; nếu là *Giảng viên* hoặc *Sinh viên* thì vào `SCR-02`; nếu sau đó Sinh viên tự gõ đường dẫn truy cập màn hình của Quản trị viên hoặc Giảng viên thì hệ thống chặn lại, báo lỗi `E-AU-08` *"Bạn không có quyền truy cập vào chức năng này."* và điều hướng về `SCR-02` |
| 8 | AC.08 | Báo lỗi khi nhập sai thông tin đăng nhập (không tự khóa tài khoản) | Given người dùng đang ở màn hình `SCR-01`, When người dùng nhập sai mật khẩu hoặc nhập Email/Mã định danh chưa tồn tại (kể cả khi nhập sai liên tiếp nhiều lần), Then hệ thống từ chối đăng nhập, giữ nguyên trạng thái hoạt động của tài khoản và hiển thị lỗi `E-AU-01` *"Thông tin đăng nhập hoặc mật khẩu không chính xác. Vui lòng kiểm tra lại."* |
| 9 | AC.09 | Chặn đăng nhập đối với tài khoản bị khóa hoặc mật khẩu tạm quá hạn 30 ngày | Given tài khoản của người dùng đã bị Quản trị viên chuyển sang trạng thái *Đã khóa* (hoặc đang ở trạng thái *Chờ kích hoạt* nhưng đã quá `30` ngày kể từ ngày cấp mật khẩu tạm), When người dùng đăng nhập tại `SCR-01` (hoặc đang có phiên làm việc mở khi bị khóa), Then hệ thống thu hồi phiên ngay lập tức, từ chối truy cập và hiển thị thông báo `E-AU-02` *"Tài khoản của bạn hiện đang bị khóa hoặc mật khẩu khởi tạo tạm thời đã hết hạn (quá 30 ngày). Vui lòng liên hệ Quản trị viên hệ thống để được hỗ trợ."* |
| 10 | AC.10 | Tự đổi mật khẩu cá nhân định kỳ và giữ phiên hiện tại | Given người dùng đã đăng nhập với tài khoản *Đang hoạt động* và mở mục *Đổi mật khẩu cá nhân*, When người dùng nhập sai mật khẩu hiện tại thì hệ thống chặn và báo lỗi `E-AU-04` *"Mật khẩu hiện tại không chính xác."*; khi nhập đúng mật khẩu hiện tại và mật khẩu mới hợp lệ ($\ge 9$ ký tự), hệ thống cập nhật mật khẩu mới, giữ nguyên phiên làm việc trên thiết bị hiện tại, thu hồi các phiên trên thiết bị khác và thông báo thành công |
| 11 | AC.11 | Quản trị viên đặt lại mật khẩu tạm cho người dùng quên mật khẩu | Given Quản trị viên chọn thao tác *Đặt lại mật khẩu* trên một tài khoản tại `SCR-AD-01`, When Quản trị viên xác nhận mật khẩu tạm mới, Then hệ thống cập nhật mật khẩu tạm, chuyển trạng thái tài khoản về *Chờ kích hoạt* với thời hạn hiệu lực `30` ngày mới, thu hồi các phiên đang mở của tài khoản đó và ghi vết vào nhật ký kiểm toán |
| 12 | AC.12 | Chặn Quản trị viên tự khóa chính mình hoặc khóa Giảng viên đang phụ trách lớp đang mở | Given Quản trị viên đang ở màn hình `SCR-AD-01`, When Quản trị viên bấm *Khóa tài khoản* trên chính tài khoản đang đăng nhập của mình hoặc trên tài khoản của một Giảng viên đang phụ trách ít nhất `01` lớp học phần ở trạng thái *Đang hoạt động*, Then hệ thống chặn thao tác và hiển thị lỗi `E-AU-07` *"Không thể khóa tài khoản Quản trị viên đang đăng nhập hoặc tài khoản Giảng viên đang phụ trách lớp học phần đang mở (vui lòng phân công giảng viên thay thế cho lớp trước khi khóa)."* |
