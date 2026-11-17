# Use Case: Kết thúc lớp học phần

> Scope: Module Quản trị Học vụ, Lớp học phần và Cấu hình Hệ thống (`MD.LMSC`) · Level: sea

## Primary Actor

Quản trị viên (`Admin`)

## Trigger

Học kỳ kết thúc và Quản trị viên đóng các lớp học phần để lưu trữ.

## Preconditions

- Lớp học phần ở trạng thái *Đang hoạt động*.

## Guarantees

- __Minimal Guarantee:__ Không xóa cứng lớp đã có sinh viên hoặc dữ liệu học tập; tác vụ AI đang chạy dở không bị cắt ngang.
- __Success Guarantee:__ Lớp chuyển *Đã kết thúc*; mọi thao tác tạo đề mới, nộp bài mới, gửi phúc khảo mới và làm bài kiểm chứng vượt cấp mới bị khóa; giảng viên và sinh viên vẫn xem được học liệu, sổ điểm và hỏi ôn tập Trợ giảng trong hạn ngạch ngày; thao tác ghi nhật ký.

## Main Success Scenario

1. Quản trị viên chọn kết thúc một lớp học phần.
2. Hệ thống cảnh báo các thao tác sẽ bị khóa và các nội dung vẫn được xem.
3. Quản trị viên xác nhận.
4. Hệ thống chuyển lớp sang *Đã kết thúc*, để các tác vụ AI đang xử lý hoàn tất, áp dụng các khóa và ghi nhật ký.

## Extensions

__1a. Quản trị viên muốn xóa hẳn lớp:__
- 1a1. Lớp chưa có sinh viên hay dữ liệu học tập → hệ thống cho xóa.
- 1a2. Đã có dữ liệu → hệ thống chặn, báo `E-LM-03` và hướng dẫn dùng thao tác kết thúc lớp; quay lại bước 1.

__3a. Quản trị viên hủy:__
- 3a1. Lớp giữ *Đang hoạt động*; use case kết thúc.

## Related Requirements

- Chức năng: `FC.LMSC.MLH` (TD.02, NL.03) ([MD.LMSC](../srs/MD.LMSC.md))
- Quy tắc: BR-06, BR-12 của `MD.LMSC`
- Màn hình: `SCR-AD-02`
