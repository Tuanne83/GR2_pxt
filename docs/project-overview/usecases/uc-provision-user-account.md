# Use Case: Cấp phát tài khoản người dùng

> Scope: Module Xác thực và Quản trị Tài khoản (`MD.AUTH`) · Level: sea

## Primary Actor

Quản trị viên (`Admin`)

## Stakeholders & Interests

| Stakeholder | Interest |
|---|---|
| Giảng viên và Sinh viên | Nhận đúng tài khoản theo vai trò và mật khẩu khởi tạo để đăng nhập an toàn |
| Nhà trường | Chỉ người được định danh đúng mã số và email tổ chức mới truy cập được nền tảng |

## Trigger

Quản trị viên cần tạo tài khoản cho một người dùng mới hoặc cho cả danh sách người dùng đầu học kỳ.

## Preconditions

- Quản trị viên đã đăng nhập với vai trò Admin.
- Danh mục Khoa/Viện đã có trên hệ thống.

## Guarantees

- __Minimal Guarantee:__ Không lưu tài khoản trùng mã định danh hoặc email tổ chức; tệp lỗi cấu trúc không tạo ra bất kỳ tài khoản nào; mật khẩu không bao giờ được ghi vào nhật ký.
- __Success Guarantee:__ Mỗi tài khoản hợp lệ được lưu ở trạng thái *Chờ kích hoạt*, đúng vai trò và Khoa/Viện, có mật khẩu khởi tạo hiệu lực 30 ngày và cờ bắt buộc đổi mật khẩu lần đầu; mỗi lần cấp phát ghi 1 dòng nhật ký kiểm toán; Admin nhận được thông tin đăng nhập để bàn giao đúng một lần.

## Main Success Scenario

1. Quản trị viên yêu cầu thêm tài khoản mới.
2. Hệ thống hiển thị biểu mẫu kèm mật khẩu khởi tạo tự sinh 12 ký tự.
3. Quản trị viên chọn vai trò, nhập họ tên, mã định danh, email tổ chức, chọn Khoa/Viện; giữ, sinh lại hoặc sửa mật khẩu khởi tạo.
4. Quản trị viên xác nhận cấp phát.
5. Hệ thống kiểm tra dữ liệu bắt buộc, độ dài mật khẩu 9–64 ký tự không khoảng trắng, và mã định danh, email chưa tồn tại.
6. Hệ thống lưu tài khoản ở trạng thái *Chờ kích hoạt*, tạo thông báo chào mừng nếu được chọn, ghi nhật ký và hiển thị thông tin đăng nhập kèm nút sao chép.

## Extensions

__1a. Quản trị viên nhập hàng loạt từ tệp bảng tính:__
- 1a1. Quản trị viên tải tệp `.xlsx` hoặc `.csv`.
- 1a2. Hệ thống kiểm tra cấu trúc tệp, sinh mật khẩu cho từng dòng và hiển thị bảng đối chiếu dòng hợp lệ và dòng lỗi kèm lý do.
- 1a3. Quản trị viên chọn chỉ tạo các dòng hợp lệ; hệ thống tạo đồng loạt trong một giao dịch, ghi nhật ký và cho tải tệp kết quả bàn giao một lần; use case kết thúc với Success Guarantee.

__1a2a. Tệp sai định dạng, rỗng, vượt 10 MB hoặc 500 dòng, hoặc thiếu cột bắt buộc:__
- 1a2a1. Hệ thống từ chối toàn bộ tệp và báo `E-AU-06`; use case kết thúc, không tạo tài khoản nào.

__1a3a. Quản trị viên chọn hủy để sửa tệp:__
- 1a3a1. Không tạo tài khoản nào; use case kết thúc.

__5a. Trùng mã định danh hoặc email tổ chức:__
- 5a1. Hệ thống từ chối lưu, giữ biểu mẫu và báo `E-AU-05`; quay lại bước 3.

__5b. Thiếu thông tin bắt buộc hoặc mật khẩu khởi tạo do Admin sửa không đạt 9–64 ký tự:__
- 5b1. Hệ thống chỉ rõ trường chưa hợp lệ (mật khẩu báo `E-AU-03`); quay lại bước 3.

## Related Requirements

- Chức năng: `FC.AUTH.CPT` ([MD.AUTH](../srs/MD.AUTH.md))
- Quy tắc: BR-01, BR-02, BR-03, BR-04, BR-08, BR-09, BR-12 của `MD.AUTH`
- Màn hình: `SCR-AD-01`, `SCR-AD-01-M2` ([scr-ad-01-modal.html](../html-wireframe/scr-ad-01-modal.html))
