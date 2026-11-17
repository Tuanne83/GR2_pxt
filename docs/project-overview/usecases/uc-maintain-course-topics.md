# Use Case: Duy trì danh mục chương của môn học

> Scope: Module Quản trị Học vụ, Lớp học phần và Cấu hình Hệ thống (`MD.LMSC`) · Level: sea

## Primary Actor

Giảng viên dạy môn

## Stakeholders & Interests

| Stakeholder | Interest |
|---|---|
| Giảng viên khác cùng dạy môn | Dùng chung danh mục chương; câu hỏi và lộ trình đã gắn chương không bị mất nhãn |
| Sinh viên | Lộ trình học và Trợ giảng phân loại đúng theo chương của môn |

## Trigger

Giảng viên cần thêm, đổi tên, sắp xếp lại hoặc bỏ bớt chương của môn mình dạy.

## Preconditions

- Giảng viên đang phụ trách ít nhất 1 lớp học phần *Đang hoạt động* của môn.

## Guarantees

- __Minimal Guarantee:__ Không có hai chương trùng mã trong một môn; chương đã được câu hỏi, chặng lộ trình, tài liệu hay câu hỏi Trợ giảng dùng không bị xóa; khi lỗi, danh mục giữ nguyên.
- __Success Guarantee:__ Danh mục chương của môn được cập nhật (tối đa 50 chương, mã ≤ 10 ký tự, tên 1–150 ký tự), dùng ngay được cho mọi lớp của môn và cho các phân hệ AI; mọi thay đổi ghi nhật ký với người thực hiện.

## Main Success Scenario

1. Giảng viên mở khu vực danh mục chương trong tab Tài liệu học phần.
2. Hệ thống kiểm tra quyền sửa và hiển thị danh sách chương theo thứ tự, gồm cả chương đã ẩn.
3. Giảng viên thêm chương với mã và tên.
4. Hệ thống kiểm tra mã chưa trùng trong môn, độ dài hợp lệ và môn chưa đủ 50 chương.
5. Hệ thống lưu chương vào cuối danh mục ở trạng thái *Đang dùng* và ghi nhật ký.

## Extensions

__2a. Giảng viên không phụ trách lớp đang hoạt động nào của môn:__
- 2a1. Hệ thống chỉ cho xem; mọi yêu cầu sửa bị từ chối với `E-LM-12`; use case kết thúc.

__3a. Giảng viên sửa mã hoặc tên chương:__
- 3a1. Hệ thống kiểm tra như bước 4 (trừ trần số chương), lưu; dữ liệu đang gắn chương tự hiển thị tên mới; use case kết thúc.

__3b. Giảng viên kéo-thả đổi thứ tự:__
- 3b1. Hệ thống cập nhật thứ tự toàn bộ chương trong một giao dịch và ghi nhật ký; use case kết thúc.

__3c. Giảng viên ẩn hoặc hiện lại chương:__
- 3c1. Chương ẩn không còn chọn được cho dữ liệu mới, dữ liệu cũ giữ nhãn; use case kết thúc.

__3d. Giảng viên xóa chương:__
- 3d1. Chương chưa được dùng → hệ thống xóa và dồn lại thứ tự.
- 3d2. Đã được dùng → hệ thống chặn, báo `E-LM-03` và gợi ý ẩn chương.

__4a. Mã trùng hoặc dữ liệu chương không hợp lệ:__
- 4a1. Hệ thống báo `E-LM-11`; quay lại bước 3.

__4b. Môn đã đủ 50 chương:__
- 4b1. Hệ thống không cho thêm, nhắc gộp hoặc xóa chương không dùng; use case kết thúc.

## Related Requirements

- Chức năng: `FC.LMSC.DMC` ([MD.LMSC](../srs/MD.LMSC.md))
- Quy tắc: BR-13 của `MD.LMSC`
- Màn hình: tab Tài liệu học phần trên `SCR-03` (chưa có wireframe)
