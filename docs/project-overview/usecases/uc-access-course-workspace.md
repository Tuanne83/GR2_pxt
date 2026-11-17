# Use Case: Truy cập không gian lớp học phần

> Scope: Module Quản trị Học vụ, Lớp học phần và Cấu hình Hệ thống (`MD.LMSC`) · Level: sea

## Primary Actor

Giảng viên hoặc Sinh viên

## Trigger

Người dùng đăng nhập (hoặc quay lại trang chủ) để mở một lớp học phần và làm việc.

## Preconditions

- Người dùng đã đăng nhập với tài khoản *Đang hoạt động* (xem [uc-change-account-password](uc-change-account-password.md)).

## Guarantees

- __Minimal Guarantee:__ Người dùng không thấy và không vào được dữ liệu của lớp mình không phụ trách hoặc không ghi danh; một phân hệ AI bị tắt hay gặp sự cố không làm lỗi trang chủ và không gian lớp.
- __Success Guarantee:__ Người dùng thấy đúng các lớp của mình theo học kỳ (mặc định học kỳ hiện hành) cùng thông báo nội bộ mới nhất, và mở được không gian lớp với các tab đúng vai trò; tab phân hệ AI chỉ hoạt động khi công tắc toàn trường, phạm vi áp dụng và cờ cấp lớp đều bật.

## Main Success Scenario

1. Hệ thống hiển thị trang chủ gồm các lớp của người dùng trong học kỳ hiện hành và số thông báo chưa đọc.
2. Người dùng chọn một lớp.
3. Hệ thống kiểm tra người dùng là giảng viên phụ trách hoặc sinh viên có ghi danh hợp lệ của lớp.
4. Hệ thống xác định trạng thái từng phân hệ AI của lớp theo công tắc 2 cấp.
5. Hệ thống mở không gian lớp với các tab: Tổng quan & Thành viên, Tài liệu học phần, Đề trắc nghiệm, Bài tự luận, Lộ trình học, Trợ giảng AI, và Báo cáo (chỉ giảng viên).

## Extensions

__1a. Người dùng lọc học kỳ khác hoặc tìm theo mã, tên lớp:__
- 1a1. Hệ thống lọc danh sách (lớp học kỳ cũ hoặc đã rút ở chế độ chỉ đọc); tiếp tục bước 2.

__1b. Người dùng chưa có lớp nào trong học kỳ:__
- 1b1. Hệ thống hiển thị trạng thái trống, hướng dẫn chờ Quản trị viên phân lớp; use case kết thúc.

__1c. Người dùng mở thông báo nội bộ:__
- 1c1. Hệ thống đánh dấu đã đọc, lưu thời điểm đọc và điều hướng tới lớp hoặc màn hình công việc liên quan.

__3a. Người dùng không phải thành viên của lớp (vd gõ thẳng đường dẫn):__
- 3a1. Hệ thống chặn, báo `E-LM-07` và đưa về trang chủ; use case kết thúc.

__4a. Một phân hệ AI đang tắt hoặc chưa kích hoạt cho lớp:__
- 4a1. Tab phân hệ đó hiển thị *Tạm ngưng / Bảo trì* và chặn tác vụ AI mới (`E-LM-09`); các tab khác và việc xem điểm, lịch sử vẫn hoạt động; tiếp tục bước 5.

## Related Requirements

- Chức năng: `FC.LMSC.KGL` ([MD.LMSC](../srs/MD.LMSC.md)); đăng nhập và điều hướng theo vai trò ở `FC.AUTH.DNH`
- Quy tắc: BR-02, BR-07, BR-08, BR-09, BR-11 của `MD.LMSC`
- Màn hình: `SCR-02`, `SCR-03` ([project-overview-userflow](../srs/project-overview-userflow.md))
