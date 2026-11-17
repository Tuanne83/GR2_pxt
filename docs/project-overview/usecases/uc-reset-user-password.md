# Use Case: Cấp lại mật khẩu tạm cho người dùng

> Scope: Module Xác thực và Quản trị Tài khoản (`MD.AUTH`) · Level: sea

## Primary Actor

Quản trị viên (`Admin`)

## Stakeholders & Interests

| Stakeholder | Interest |
|---|---|
| Người dùng quên mật khẩu | Nhanh chóng lấy lại quyền truy cập; tài khoản không bị người khác dùng tiếp trên thiết bị cũ |

## Trigger

Người dùng báo quên mật khẩu và Quản trị viên tìm đến tài khoản đó để cấp lại.

## Preconditions

- Quản trị viên đã đăng nhập với vai trò Admin.

## Guarantees

- __Minimal Guarantee:__ Nếu Admin hủy hoặc mật khẩu tạm không hợp lệ, mật khẩu và phiên của người dùng giữ nguyên; mật khẩu tạm không bao giờ được ghi vào nhật ký hay hiển thị lại sau khi đóng hộp thoại.
- __Success Guarantee:__ Tài khoản có mật khẩu tạm mới, trạng thái *Chờ kích hoạt*, hạn 30 ngày mới, cờ bắt buộc đổi mật khẩu bật; mọi phiên đang mở của tài khoản bị thu hồi; thao tác được ghi nhật ký.

## Main Success Scenario

1. Quản trị viên tìm tài khoản theo họ tên, mã định danh hoặc email, có thể lọc theo vai trò, Khoa/Viện, trạng thái.
2. Hệ thống hiển thị danh sách tài khoản khớp điều kiện.
3. Quản trị viên chọn đặt lại mật khẩu cho một tài khoản.
4. Hệ thống sinh sẵn mật khẩu tạm 12 ký tự và nhắc tài khoản sẽ về *Chờ kích hoạt* với hạn 30 ngày.
5. Quản trị viên giữ, sinh lại hoặc sửa mật khẩu tạm rồi xác nhận.
6. Hệ thống lưu mật khẩu tạm, đặt lại trạng thái và hạn, thu hồi phiên đang mở, ghi nhật ký và hiển thị mật khẩu tạm để Admin sao chép bàn giao một lần.

## Extensions

__2a. Không có tài khoản nào khớp:__
- 2a1. Hệ thống hiển thị bảng trống kèm nút xóa bộ lọc; quay lại bước 1.

__5a. Mật khẩu tạm do Admin sửa ngoài 9–64 ký tự hoặc có khoảng trắng:__
- 5a1. Hệ thống chặn xác nhận và báo `E-AU-03`; quay lại bước 5.

__5b. Quản trị viên hủy:__
- 5b1. Không thay đổi gì; use case kết thúc.

## Related Requirements

- Chức năng: `FC.AUTH.QLT` ([MD.AUTH](../srs/MD.AUTH.md))
- Quy tắc: BR-03, BR-04, BR-06, BR-09, BR-12 của `MD.AUTH`
- Màn hình: `SCR-AD-01`
