# Use Case: Khóa hoặc mở khóa tài khoản người dùng

> Scope: Module Xác thực và Quản trị Tài khoản (`MD.AUTH`) · Level: sea

## Primary Actor

Quản trị viên (`Admin`)

## Stakeholders & Interests

| Stakeholder | Interest |
|---|---|
| Nhà trường | Thu hồi ngay quyền truy cập của người nghỉ học, nghỉ việc hoặc vi phạm |
| Lớp học phần đang mở | Không bị mồ côi giảng viên phụ trách vì tài khoản giảng viên bị khóa giữa kỳ |

## Trigger

Quản trị viên cần thu hồi hoặc khôi phục quyền truy cập của một người dùng.

## Preconditions

- Quản trị viên đã đăng nhập với vai trò Admin và đã tìm được tài khoản cần thao tác.

## Guarantees

- __Minimal Guarantee:__ Quản trị viên không thể tự khóa chính mình; tài khoản Giảng viên đang phụ trách lớp *Đang hoạt động* không bị khóa; khi bị chặn hoặc hủy, trạng thái tài khoản giữ nguyên.
- __Success Guarantee:__ Khi khóa: tài khoản chuyển *Đã khóa*, mọi phiên đang mở bị thu hồi tức thì trên Core LMS và 4 phân hệ AI. Khi mở khóa: tài khoản trở về *Đang hoạt động* nếu đã từng kích hoạt, hoặc *Chờ kích hoạt* nếu chưa. Mọi thao tác ghi nhật ký với trạng thái trước và sau.

## Main Success Scenario

1. Quản trị viên chọn khóa một tài khoản đang hoạt động hoặc đang chờ kích hoạt.
2. Hệ thống kiểm tra tài khoản không phải của chính Admin đang đăng nhập và, nếu là Giảng viên, không đang phụ trách lớp học phần *Đang hoạt động* nào.
3. Quản trị viên xác nhận khóa.
4. Hệ thống chuyển tài khoản sang *Đã khóa*, thu hồi mọi phiên đang mở và ghi nhật ký.

## Extensions

__1a. Quản trị viên mở khóa một tài khoản đang bị khóa:__
- 1a1. Quản trị viên chọn mở khóa và xác nhận.
- 1a2. Hệ thống khôi phục trạng thái về *Đang hoạt động* (đã từng kích hoạt) hoặc *Chờ kích hoạt* (chưa kích hoạt), ghi nhật ký; use case kết thúc với Success Guarantee.

__2a. Là tài khoản của chính Admin, hoặc Giảng viên đang phụ trách lớp đang hoạt động:__
- 2a1. Hệ thống chặn và báo `E-AU-07`, hướng dẫn đổi giảng viên phụ trách các lớp đó trước (xem [uc-change-class-instructor](uc-change-class-instructor.md)).
- 2a2. Use case kết thúc, tài khoản giữ nguyên trạng thái.

__3a. Quản trị viên hủy:__
- 3a1. Không thay đổi gì; use case kết thúc.

## Related Requirements

- Chức năng: `FC.AUTH.QLT` ([MD.AUTH](../srs/MD.AUTH.md))
- Quy tắc: BR-06, BR-07, BR-12 của `MD.AUTH`; `BR-04` của `MD.LMSC` (chuyển giao giảng viên)
- Màn hình: `SCR-AD-01`
