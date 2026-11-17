# Use Case: Quản lý tài liệu học phần của lớp

> Scope: Module Quản trị Học vụ, Lớp học phần và Cấu hình Hệ thống (`MD.LMSC`) · Level: sea

## Primary Actor

Giảng viên phụ trách lớp học phần

## Stakeholders & Interests

| Stakeholder | Interest |
|---|---|
| Sinh viên | Luôn có bản tài liệu mới nhất để đọc và để Trợ giảng, lộ trình học dựa vào |
| Phân hệ AI (QLTN, LTHT, TGAR) | Dùng đúng tài liệu của lớp; dữ liệu đã tham chiếu tài liệu không bị hỏng khi tài liệu thay đổi |

## Trigger

Giảng viên cần đưa bài giảng lên kho của lớp, thay bằng bản mới hoặc gỡ tài liệu không còn dùng.

## Preconditions

- Giảng viên là giảng viên phụ trách chính của lớp và lớp ở trạng thái *Đang hoạt động*.

## Guarantees

- __Minimal Guarantee:__ Tệp sai định dạng hoặc vượt giới hạn không được lưu; không tài liệu nào bị xóa cứng; câu hỏi, chặng lộ trình và trích dẫn Trợ giảng đã tham chiếu tài liệu vẫn hiển thị được đoạn trích và số trang đã lưu.
- __Success Guarantee:__ Tài liệu được lưu vào kho của lớp ở trạng thái *Đang dùng* kèm số trang, cờ lớp văn bản và chương liên quan (nếu chọn); tệp PDF có lớp văn bản được gửi sang lập chỉ mục Trợ giảng khi phân hệ này khả dụng cho lớp; sinh viên đang học thấy và tải được tài liệu; thao tác ghi nhật ký.

## Main Success Scenario

1. Giảng viên mở tab Tài liệu học phần và chọn tải lên.
2. Giảng viên chọn tệp, nhập tiêu đề và có thể gắn chương liên quan.
3. Hệ thống kiểm tra định dạng `.pdf/.docx/.txt` và dung lượng không vượt giới hạn giáo trình trong cấu hình (mặc định 50 MB), đếm số trang và xác định lớp văn bản.
4. Hệ thống lưu tài liệu phiên bản 1 và ghi nhật ký.
5. Hệ thống gửi tệp PDF có lớp văn bản sang lập chỉ mục Trợ giảng và hiển thị trạng thái lập chỉ mục.

## Extensions

__1a. Sinh viên mở tab Tài liệu học phần:__
- 1a1. Hệ thống hiển thị tài liệu *Đang dùng* ở chế độ chỉ xem; sinh viên xem hoặc tải xuống; use case kết thúc.

__1b. Lớp đã kết thúc hoặc người dùng không phải giảng viên phụ trách:__
- 1b1. Hệ thống chỉ cho xem và tải xuống; thao tác sửa bị từ chối (`E-LM-07` với người không có quyền); use case kết thúc.

__1c. Giảng viên thay phiên bản mới:__
- 1c1. Hệ thống kiểm tra tệp như bước 3, lưu bản mới trỏ về bản cũ, chuyển bản cũ sang *Đã thay thế*.
- 1c2. Trợ giảng lập chỉ mục bản mới và chỉ thu hồi chỉ mục bản cũ khi bản mới sẵn sàng; sinh viên có lộ trình thấy thanh gợi ý tái cân bằng; use case kết thúc.

__1d. Giảng viên gỡ tài liệu:__
- 1d1. Hệ thống liệt kê ảnh hưởng: số câu trả lời chuẩn Trợ giảng sẽ tạm ngưng, số chặng lộ trình đang giao đọc, số câu hỏi đang trích dẫn.
- 1d2. Giảng viên xác nhận → hệ thống chuyển tài liệu sang *Đã gỡ*, thu hồi chỉ mục và ghi nhật ký; hủy → không thay đổi; use case kết thúc.

__3a. Tệp sai định dạng, rỗng hoặc vượt giới hạn:__
- 3a1. Hệ thống từ chối và báo `E-LM-10`; quay lại bước 2.

__3b. Tệp PDF quét thuần ảnh:__
- 3b1. Hệ thống vẫn lưu để sinh viên đọc, gắn nhãn *Không dùng được cho AI*, bỏ qua bước 5; use case kết thúc.

## Related Requirements

- Chức năng: `FC.LMSC.TLH` ([MD.LMSC](../srs/MD.LMSC.md))
- Quy tắc: BR-06, BR-10, BR-14 của `MD.LMSC`; `BR-10` của `MD.LTHT`; `BR-02` của `MD.TGAR`
- Màn hình: tab Tài liệu học phần trên `SCR-03` (chưa có wireframe)
