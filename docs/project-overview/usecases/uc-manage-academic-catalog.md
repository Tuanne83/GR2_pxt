# Use Case: Quản lý danh mục học kỳ, Khoa/Viện và môn học

> Scope: Module Quản trị Học vụ, Lớp học phần và Cấu hình Hệ thống (`MD.LMSC`) · Level: sea

## Primary Actor

Quản trị viên (`Admin`)

## Trigger

Quản trị viên chuẩn bị danh mục đào tạo cho học kỳ mới: tạo học kỳ, thêm Khoa/Viện hoặc môn học, đặt học kỳ hiện hành.

## Preconditions

- Quản trị viên đã đăng nhập với vai trò Admin.

## Guarantees

- __Minimal Guarantee:__ Không có mã học kỳ, mã Khoa/Viện hay mã môn học trùng; không danh mục nào đã có lớp học phần hoặc dữ liệu tham chiếu bị xóa; nếu lỗi, danh mục hiện có giữ nguyên.
- __Success Guarantee:__ Học kỳ (mã duy nhất, ngày kết thúc sau ngày bắt đầu), Khoa/Viện (mã duy nhất) và môn học (mã duy nhất, 1–10 tín chỉ, thuộc 1 Khoa/Viện) được lưu; toàn hệ thống có đúng 1 học kỳ hiện hành; mọi thay đổi ghi nhật ký.

## Main Success Scenario

1. Quản trị viên mở màn hình quản trị danh mục.
2. Hệ thống hiển thị danh sách học kỳ, Khoa/Viện và môn học.
3. Quản trị viên tạo học kỳ mới với mã, tên, ngày bắt đầu, ngày kết thúc và có thể đặt làm học kỳ hiện hành.
4. Hệ thống kiểm tra mã chưa tồn tại và khoảng ngày hợp lệ, lưu học kỳ; nếu đặt hiện hành thì gỡ cờ của học kỳ hiện hành cũ trong cùng giao dịch; ghi nhật ký.
5. Quản trị viên tạo môn học với mã học phần, tên, số tín chỉ, Khoa/Viện quản lý và mô tả.
6. Hệ thống kiểm tra mã chưa tồn tại và số tín chỉ trong 1–10, lưu môn học và ghi nhật ký.

## Extensions

__3a. Quản trị viên thêm hoặc sửa Khoa/Viện:__
- 3a1. Quản trị viên nhập mã (viết hoa, không dấu cách) và tên; hệ thống kiểm tra mã chưa tồn tại, lưu và ghi nhật ký; tiếp tục bước 5.

__4a. Trùng mã học kỳ, Khoa/Viện hoặc môn học:__
- 4a1. Hệ thống chặn lưu và báo `E-LM-01`; quay lại bước nhập tương ứng.

__4b. Ngày kết thúc không sau ngày bắt đầu, hoặc số tín chỉ ngoài 1–10:__
- 4b1. Hệ thống chặn lưu và báo `E-LM-02`; quay lại bước nhập tương ứng.

__6a. Quản trị viên sửa mã của môn học đã mở lớp:__
- 6a1. Hệ thống không cho sửa mã học phần; chỉ sửa được tên, tín chỉ, mô tả.

__6b. Quản trị viên xóa một danh mục tạo nhầm:__
- 6b1. Danh mục chưa có lớp học phần hay tài khoản tham chiếu → hệ thống xóa và ghi nhật ký.
- 6b2. Đã có tham chiếu → hệ thống chặn và báo `E-LM-03`.

## Related Requirements

- Chức năng: `FC.LMSC.DMH` ([MD.LMSC](../srs/MD.LMSC.md))
- Quy tắc: BR-01, BR-02, BR-12 của `MD.LMSC`
- Màn hình: `SCR-AD-02`
