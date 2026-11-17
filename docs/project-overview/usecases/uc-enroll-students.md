# Use Case: Ghi danh và rút sinh viên khỏi lớp học phần

> Scope: Module Quản trị Học vụ, Lớp học phần và Cấu hình Hệ thống (`MD.LMSC`) · Level: sea

## Primary Actor

Quản trị viên (`Admin`)

## Trigger

Quản trị viên cần đưa danh sách sinh viên vào lớp, bổ sung sinh viên trong kỳ hoặc rút sinh viên khỏi lớp.

## Preconditions

- Lớp học phần ở trạng thái *Đang hoạt động*.
- Tài khoản sinh viên cần ghi danh đã được cấp phát.

## Guarantees

- __Minimal Guarantee:__ Số sinh viên *Đang học* không bao giờ vượt sĩ số tối đa, kể cả khi nhiều thao tác ghi danh diễn ra đồng thời; tệp lỗi không ghi danh ai; không xóa bản ghi ghi danh của sinh viên đã có dữ liệu học tập.
- __Success Guarantee:__ Sinh viên hợp lệ có bản ghi ghi danh *Đang học* (tạo mới, hoặc khôi phục bản ghi cũ nếu từng rút lớp); sĩ số hiện tại của lớp được cập nhật; mỗi sinh viên vừa ghi danh nhận thông báo; thao tác ghi nhật ký.

## Main Success Scenario

1. Quản trị viên mở danh sách sinh viên của lớp và tải tệp danh sách mã số sinh viên `.xlsx` hoặc `.csv`.
2. Hệ thống loại dòng trùng trong tệp và đối chiếu từng mã: tài khoản tồn tại, đúng vai trò Sinh viên, không bị khóa, chưa *Đang học* trong lớp.
3. Hệ thống hiển thị bảng đối chiếu dòng hợp lệ và dòng lỗi kèm lý do.
4. Quản trị viên xác nhận ghi danh các dòng hợp lệ.
5. Hệ thống khóa bản ghi lớp, kiểm tra lại sĩ số sau khi thêm không vượt sĩ số tối đa, tạo hoặc khôi phục bản ghi ghi danh, tăng sĩ số, gửi thông báo và ghi nhật ký.

## Extensions

__1a. Quản trị viên thêm lẻ một sinh viên theo mã số hoặc email:__
- 1a1. Hệ thống kiểm tra như bước 2 và còn chỗ trống, rồi ghi danh như bước 5; use case kết thúc.

__1b. Quản trị viên rút một sinh viên khỏi lớp:__
- 1b1. Sinh viên chưa có bài làm, bài nộp hay lộ trình trong lớp → hệ thống xóa bản ghi ghi danh.
- 1b2. Đã có dữ liệu học tập → hệ thống chuyển bản ghi sang *Đã rút lớp*, ghi thời điểm rút, chặn làm bài mới.
- 1b3. Hệ thống giảm sĩ số và ghi nhật ký; use case kết thúc.

__2a. Tệp sai định dạng, vượt 5 MB hoặc thiếu cột mã số sinh viên:__
- 2a1. Hệ thống dừng và báo `E-LM-06`; use case kết thúc, không ghi danh ai.

__3a. Không còn dòng hợp lệ nào:__
- 3a1. Nút xác nhận bị vô hiệu hóa; Quản trị viên hủy để cấp tài khoản trước ([uc-provision-user-account](uc-provision-user-account.md)); use case kết thúc.

__5a. Tổng sĩ số sau khi thêm vượt sĩ số tối đa:__
- 5a1. Hệ thống chặn và báo `E-LM-06`; quay lại bước 3.

## Related Requirements

- Chức năng: `FC.LMSC.GDS` ([MD.LMSC](../srs/MD.LMSC.md))
- Quy tắc: BR-05, BR-06, BR-11, BR-12 của `MD.LMSC`
- Màn hình: `SCR-AD-02`, `SCR-AD-02-M1`
