# Use Case: Mở lớp học phần và phân công giảng viên phụ trách

> Scope: Module Quản trị Học vụ, Lớp học phần và Cấu hình Hệ thống (`MD.LMSC`) · Level: sea

## Primary Actor

Quản trị viên (`Admin`)

## Stakeholders & Interests

| Stakeholder | Interest |
|---|---|
| Giảng viên | Được phân công đúng lớp, có không gian giảng dạy với đúng các phân hệ AI cần dùng |
| Sinh viên | Được đưa vào đúng lớp đã đăng ký để học và làm bài |

## Trigger

Quản trị viên mở một lớp học phần mới cho học kỳ.

## Preconditions

- Quản trị viên đã đăng nhập với vai trò Admin.
- Học kỳ và môn học gốc đã có trong danh mục; tài khoản giảng viên cần phân công đã tồn tại và đang hoạt động.

## Guarantees

- __Minimal Guarantee:__ Không tạo lớp dở dang; không có hai lớp trùng mã trong cùng học kỳ; lớp đang vận hành không bị xáo trộn.
- __Success Guarantee:__ Lớp học phần được tạo ở trạng thái *Đang hoạt động*, gắn đúng 1 học kỳ, 1 môn học và 1 giảng viên phụ trách chính, có lịch học, phòng học, sĩ số tối đa và 4 cờ AI cấp lớp; giảng viên nhận thông báo phân công; thao tác được ghi nhật ký.

## Main Success Scenario

1. Quản trị viên mở hộp thoại mở lớp mới.
2. Hệ thống hiển thị danh sách học kỳ (mặc định học kỳ hiện hành), môn học và giảng viên đang hoạt động.
3. Quản trị viên chọn học kỳ và môn học; hệ thống tự hiển thị Khoa/Viện quản lý.
4. Quản trị viên nhập mã lớp, tên lớp, lịch học, phòng học, sĩ số tối đa và chọn giảng viên phụ trách chính.
5. Quản trị viên chọn các phân hệ AI được bật cho lớp (mặc định bật cả 4) và chọn khởi tạo lớp trống hoặc tải danh sách sinh viên.
6. Quản trị viên xác nhận mở lớp.
7. Hệ thống kiểm tra mã lớp chưa tồn tại trong học kỳ, giảng viên hợp lệ và sĩ số tối đa trong 1–300.
8. Hệ thống tạo lớp, cấp quyền phụ trách cho giảng viên, gửi thông báo phân công và ghi nhật ký.

## Extensions

__5a. Quản trị viên tải danh sách sinh viên ngay khi mở lớp:__
- 5a1. Sau bước 8, hệ thống chuyển sang luồng ghi danh hàng loạt ([uc-enroll-students](uc-enroll-students.md)).

__6a. Quản trị viên hủy hộp thoại:__
- 6a1. Không tạo lớp; use case kết thúc.

__7a. Mã lớp đã tồn tại trong cùng học kỳ:__
- 7a1. Hệ thống từ chối và báo `E-LM-04`; quay lại bước 4.

__7b. Chưa chọn giảng viên, giảng viên vừa bị khóa, hoặc sĩ số tối đa ngoài 1–300:__
- 7b1. Hệ thống từ chối và báo `E-LM-05`; quay lại bước 4.

## Related Requirements

- Chức năng: `FC.LMSC.MLH` ([MD.LMSC](../srs/MD.LMSC.md))
- Quy tắc: BR-03, BR-04, BR-08, BR-11, BR-12 của `MD.LMSC`
- Màn hình: `SCR-AD-02`, `SCR-AD-02-M1` ([scr-ad-02-modal.html](../html-wireframe/scr-ad-02-modal.html))
