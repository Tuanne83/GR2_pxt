# Use Case: Đóng bài kiểm tra sớm hơn hạn đóng

> Scope: Phân hệ Quản lý trắc nghiệm (`ai-quiz-generation`) · Level: sea

## Primary Actor

Giảng viên phụ trách lớp học phần

## Trigger

Giảng viên cần dừng bài kiểm tra trước hạn đóng đã đặt, ví dụ khi phát hiện sự cố đề thi.

## Preconditions

- Bài kiểm tra đã xuất bản, chưa tới hạn đóng và thuộc lớp giảng viên đang phụ trách.

## Guarantees

- __Minimal Guarantee:__ Nếu giảng viên hủy, bài kiểm tra vẫn mở bình thường cho sinh viên; bài đã nộp không bị ảnh hưởng.
- __Success Guarantee:__ Bài kiểm tra được ghi nhận thời điểm đóng sớm; không sinh viên nào bắt đầu hoặc tiếp tục làm bài được nữa; với đề thi chính thức, đáp án và lời giải thích được mở cho sinh viên đã nộp như khi qua hạn đóng; thao tác được ghi nhật ký.

## Main Success Scenario

1. Giảng viên chọn đóng sớm một bài kiểm tra đang mở.
2. Hệ thống cho biết số sinh viên đã nộp, đang làm và chưa làm.
3. Giảng viên xác nhận đóng sớm.
4. Hệ thống ghi thời điểm đóng sớm, chặn mọi truy cập làm bài mới và tự nộp các lượt đang làm dở với lựa chọn đã lưu.
5. Hệ thống áp dụng quy tắc mở kết quả như đã qua hạn đóng và ghi nhật ký.

## Extensions

__3a. Giảng viên hủy:__
- 3a1. Bài kiểm tra tiếp tục mở; use case kết thúc.

## Related Requirements

- Chức năng: `FC.QLTN.XBN` (TT.01), `FC.QLTN.LAM`, `FC.QLTN.KQ` ([MD.QLTN](../srs/MD.QLTN.md))
- Quy tắc: BR-25, BR-26, BR-30, BR-32 của `MD.QLTN`
- Màn hình: chưa có màn hình riêng trong userflow
