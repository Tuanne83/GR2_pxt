# Use Case: Đổi giảng viên phụ trách hoặc chỉnh sửa lớp học phần

> Scope: Module Quản trị Học vụ, Lớp học phần và Cấu hình Hệ thống (`MD.LMSC`) · Level: sea

## Primary Actor

Quản trị viên (`Admin`)

## Stakeholders & Interests

| Stakeholder | Interest |
|---|---|
| Giảng viên mới | Nhận đủ quyền quản trị lớp, bản nháp đề thi và hàng đợi chấm bài để dạy tiếp |
| Sinh viên đã có điểm | Người chấm trên điểm đã công bố không bị thay đổi |

## Trigger

Nhà trường điều chuyển giảng viên phụ trách giữa kỳ, hoặc cần sửa thông tin, sĩ số, cờ AI của một lớp đang mở.

## Preconditions

- Lớp học phần ở trạng thái *Đang hoạt động*.
- Giảng viên thay thế đã có tài khoản đang hoạt động.

## Guarantees

- __Minimal Guarantee:__ Khi lỗi hoặc hủy, lớp giữ nguyên giảng viên và thông tin cũ; sĩ số tối đa không bao giờ nhỏ hơn số sinh viên đang học.
- __Success Guarantee:__ Lớp có giảng viên phụ trách mới; giảng viên mới nhận toàn quyền quản trị lớp, bản nháp đề thi và hàng đợi chấm bài; khóa chỉnh sửa của giảng viên cũ được giải phóng ngay; người chấm trên các điểm đã công bố giữ nguyên; giảng viên mới nhận thông báo; thay đổi được ghi nhật ký với giá trị trước và sau.

## Main Success Scenario

1. Quản trị viên chọn chỉnh sửa một lớp học phần.
2. Hệ thống hiển thị thông tin hiện tại của lớp.
3. Quản trị viên chọn giảng viên phụ trách mới và xác nhận.
4. Hệ thống kiểm tra giảng viên mới mang vai trò Giảng viên và đang hoạt động.
5. Hệ thống chuyển quyền phụ trách, giải phóng khóa chỉnh sửa của giảng viên cũ, gửi thông báo cho giảng viên mới và ghi nhật ký.

## Extensions

__3a. Quản trị viên chỉ sửa tên, lịch học, phòng học, sĩ số tối đa hoặc cờ AI cấp lớp:__
- 3a1. Hệ thống kiểm tra sĩ số tối đa trong 1–300 và không nhỏ hơn sĩ số hiện tại; lưu và ghi nhật ký; use case kết thúc.
- 3a2. Sĩ số không hợp lệ → hệ thống báo `E-LM-05`; quay lại 3a.

__4a. Giảng viên mới không hợp lệ hoặc đã bị khóa:__
- 4a1. Hệ thống từ chối và báo `E-LM-05`; quay lại bước 3.

## Related Requirements

- Chức năng: `FC.LMSC.MLH` (TD.01) ([MD.LMSC](../srs/MD.LMSC.md))
- Quy tắc: BR-03, BR-04, BR-08, BR-12 của `MD.LMSC`; điều kiện khóa giảng viên ở `BR-07` của `MD.AUTH`
- Màn hình: `SCR-AD-02`
