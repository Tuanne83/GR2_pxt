# Use Case: Cấu hình tính năng AI, hạn mức vận hành và giám sát hệ thống

> Scope: Module Quản trị Học vụ, Lớp học phần và Cấu hình Hệ thống (`MD.LMSC`) · Level: sea

## Primary Actor

Quản trị viên (`Admin`)

## Stakeholders & Interests

| Stakeholder | Interest |
|---|---|
| Giảng viên và Sinh viên | Dùng tính năng AI ổn định; không mất quyền dùng lớp học khi một dịch vụ AI gặp sự cố |
| Nhà trường | Kiểm soát chi phí và tải dịch vụ AI qua hạn mức |

## Trigger

Quản trị viên cần bật/tắt một phân hệ AI, đổi phạm vi lớp áp dụng, chỉnh hạn mức hoặc kiểm tra tình trạng dịch vụ.

## Preconditions

- Quản trị viên đã đăng nhập với vai trò Admin.

## Guarantees

- __Minimal Guarantee:__ Giá trị hạn mức không hợp lệ không được lưu, cấu hình cũ tiếp tục có hiệu lực; tắt công tắc toàn trường không xóa cờ cấp lớp đã cấu hình.
- __Success Guarantee:__ Trạng thái 4 công tắc AI toàn trường, phạm vi lớp áp dụng và 4 thông số hạn mức được lưu và có hiệu lực ngay cho các yêu cầu tiếp theo; mỗi thay đổi ghi nhật ký với giá trị trước và sau.

## Main Success Scenario

1. Quản trị viên mở màn hình cấu hình và giám sát.
2. Hệ thống hiển thị tình trạng 9 nút dịch vụ, độ trễ, hàng đợi, kho vector, 4 công tắc AI kèm phạm vi áp dụng, 4 thông số hạn mức và nhật ký gần nhất.
3. Quản trị viên bật/tắt công tắc AI, chọn phạm vi *Toàn trường* hoặc danh sách lớp cụ thể.
4. Quản trị viên chỉnh hạn mức: hạn ngạch hỏi Trợ giảng (1–500 câu/sinh viên/môn/ngày), dung lượng tệp bài nộp và tệp sinh đề (1–50 MB), dung lượng giáo trình RAG (1–100 MB), số lần thử lại tác vụ AI (1–5).
5. Quản trị viên lưu thay đổi.
6. Hệ thống kiểm tra mọi thông số là số nguyên dương trong biên, lưu nguyên tử, áp dụng ngay và ghi nhật ký.

## Extensions

__2a. Quản trị viên bấm kiểm tra kết nối:__
- 2a1. Hệ thống kiểm tra phản hồi từng nút dịch vụ; nút không phản hồi trong 3 giây hiện cảnh báo, các phần còn lại vẫn thao tác bình thường; tiếp tục bước 3.

__2b. Một dịch vụ AI quá tải hoặc lỗi:__
- 2b1. Quản trị viên tắt tạm công tắc của phân hệ đó ở bước 3; các lớp hiển thị phân hệ ở trạng thái tạm ngưng (`E-LM-09`) mà không mất cấu hình cấp lớp.

__2c. Quản trị viên tra cứu nhật ký kiểm toán:__
- 2c1. Hệ thống lọc nhật ký theo thời gian, người thực hiện, loại hành động; use case có thể kết thúc mà không thay đổi cấu hình.

__6a. Thông số hạn mức trống, không phải số, âm, bằng 0 hoặc vượt biên:__
- 6a1. Hệ thống từ chối lưu và báo `E-LM-08` tại ô sai; quay lại bước 4.

## Related Requirements

- Chức năng: `FC.LMSC.CHH` ([MD.LMSC](../srs/MD.LMSC.md))
- Quy tắc: BR-08, BR-09, BR-10, BR-12 của `MD.LMSC`
- Màn hình: `SCR-AD-03` ([scr-ad-03.html](../html-wireframe/scr-ad-03.html))
