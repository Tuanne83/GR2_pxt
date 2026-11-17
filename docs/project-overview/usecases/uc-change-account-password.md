# Use Case: Kích hoạt tài khoản và đổi mật khẩu cá nhân

> Scope: Module Xác thực và Quản trị Tài khoản (`MD.AUTH`) · Level: sea

## Primary Actor

Người dùng (Sinh viên, Giảng viên hoặc Quản trị viên)

## Trigger

Người dùng đăng nhập lần đầu bằng mật khẩu khởi tạo hoặc mật khẩu tạm do Admin cấp, hoặc người dùng đang đăng nhập chọn đổi mật khẩu cá nhân.

## Preconditions

- Tài khoản đã được Admin cấp phát và không ở trạng thái *Đã khóa*.

## Guarantees

- __Minimal Guarantee:__ Khi thông tin sai hoặc mật khẩu mới không hợp lệ, mật khẩu cũ giữ nguyên và không có phiên làm việc nào được cấp cho tài khoản chưa kích hoạt; hệ thống không tự khóa tài khoản dù nhập sai nhiều lần; thông báo sai không tiết lộ trường nào sai.
- __Success Guarantee:__ Mật khẩu cá nhân mới (9–64 ký tự, không khoảng trắng, khác mật khẩu cũ) được lưu ở dạng mã hóa; nếu là lần đầu, tài khoản chuyển *Đang hoạt động*, cờ bắt buộc đổi mật khẩu tắt, hạn mật khẩu tạm bị xóa và người dùng vào đúng không gian theo vai trò; nếu đổi định kỳ, phiên hiện tại giữ nguyên còn các phiên trên thiết bị khác bị thu hồi; sự kiện được ghi nhật ký.

## Main Success Scenario

1. Người dùng nhập email tổ chức hoặc mã định danh cùng mật khẩu khởi tạo trên màn hình đăng nhập.
2. Hệ thống xác thực thông tin và nhận diện tài khoản đang *Chờ kích hoạt*, mật khẩu tạm còn trong hạn 30 ngày.
3. Hệ thống chặn mọi điều hướng khác và yêu cầu đặt mật khẩu cá nhân mới.
4. Người dùng nhập mật khẩu mới và xác nhận lại.
5. Hệ thống kiểm tra độ dài 9–64 ký tự, không khoảng trắng, khác mật khẩu khởi tạo và khớp ô xác nhận.
6. Hệ thống lưu mật khẩu mới, chuyển tài khoản sang *Đang hoạt động*, tạo phiên làm việc và điều hướng: Admin vào bảng quản trị, Giảng viên và Sinh viên vào trang chủ lớp học.

## Extensions

__1a. Sai email, mã định danh hoặc mật khẩu:__
- 1a1. Hệ thống từ chối và báo `E-AU-01`, không khóa tài khoản; quay lại bước 1.

__2a. Tài khoản đã bị khóa, hoặc mật khẩu tạm đã quá 30 ngày:__
- 2a1. Hệ thống từ chối truy cập và báo `E-AU-02`, hướng dẫn liên hệ Admin; use case kết thúc.

__2b. Tài khoản đã *Đang hoạt động* (đăng nhập thường):__
- 2b1. Hệ thống tạo phiên và điều hướng theo vai trò như bước 6; use case kết thúc (không cần đổi mật khẩu).

__2c. Người dùng đã đăng nhập chủ động đổi mật khẩu định kỳ:__
- 2c1. Người dùng mở mục đổi mật khẩu, nhập mật khẩu hiện tại, mật khẩu mới và xác nhận.
- 2c2. Mật khẩu hiện tại sai → hệ thống báo `E-AU-04`; người dùng nhập lại ở 2c1.
- 2c3. Mật khẩu mới hợp lệ → hệ thống lưu, giữ phiên hiện tại, thu hồi các phiên khác của tài khoản và báo thành công; use case kết thúc với Success Guarantee.

__5a. Mật khẩu mới ngoài 9–64 ký tự, có khoảng trắng, trùng mật khẩu cũ hoặc không khớp xác nhận:__
- 5a1. Hệ thống từ chối và báo `E-AU-03`, mật khẩu cũ giữ nguyên; quay lại bước 4.

__6a. Người dùng truy cập đường dẫn không thuộc vai trò của mình:__
- 6a1. Hệ thống chặn, báo `E-AU-08` và đưa về không gian đúng vai trò.

## Related Requirements

- Chức năng: `FC.AUTH.DMK`, `FC.AUTH.DNH` ([MD.AUTH](../srs/MD.AUTH.md))
- Quy tắc: BR-03, BR-04, BR-05, BR-06, BR-10, BR-11, BR-12 của `MD.AUTH`
- Màn hình: `SCR-01` ([project-overview-userflow](../srs/project-overview-userflow.md))
