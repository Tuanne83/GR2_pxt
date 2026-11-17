# Use Case: Làm bài kiểm tra trắc nghiệm

> Scope: Phân hệ Quản lý trắc nghiệm (`ai-quiz-generation`) · Level: sea

## Primary Actor

Sinh viên đang học trong lớp

## Trigger

Sinh viên bấm "Bắt đầu làm bài" trên một bài kiểm tra đã xuất bản của lớp.

## Preconditions

- Sinh viên có ghi danh ở trạng thái *Đang học* trong lớp.
- Bài kiểm tra đã xuất bản và chưa qua hạn đóng, chưa bị giảng viên đóng sớm.

## Guarantees

- __Minimal Guarantee:__ Lựa chọn đã chọn không bị mất khi trình duyệt gặp sự cố hay mất mạng; sinh viên không làm tiếp được sau khi hết giờ; bài đã nộp không sửa được.
- __Success Guarantee:__ Lượt làm bài được nộp (thủ công hoặc tự động khi hết giờ) với đúng các lựa chọn đã lưu và được chấm điểm theo nguyên tắc chọn đủ và chỉ đúng tập đáp án đúng mới tính đúng câu.

## Main Success Scenario

1. Sinh viên bắt đầu làm bài.
2. Hệ thống tải nội dung đề từ bản chụp của bài thi và khởi động đồng hồ đếm ngược.
3. Sinh viên chọn đáp án cho từng câu, chuyển câu qua bảng điều hướng.
4. Hệ thống lưu lựa chọn ngay sau mỗi lần chọn.
5. Sinh viên nộp bài.
6. Hệ thống ghi nhận bài nộp, chấm điểm và chuyển sang hiển thị kết quả theo quy tắc của loại đề.

## Extensions

__1a. Bài kiểm tra đã qua hạn đóng hoặc bị đóng sớm:__
- 1a1. Hệ thống không cho vào làm bài, chỉ hiện trạng thái đã đóng; use case kết thúc.

__3a. Sinh viên mất kết nối giữa lúc làm bài:__
- 3a1. Khi đăng nhập lại trong thời gian làm bài còn lại, hệ thống khôi phục đúng các lựa chọn đã lưu gần nhất; đồng hồ không dừng trong lúc mất kết nối.
- 3a2. Quay lại bước 3.

__3b. Đồng hồ về 0 trước khi sinh viên nộp:__
- 3b1. Hệ thống tự nộp với các câu đã chọn; câu chưa chọn tính là chưa trả lời; tiếp tục bước 6.

## Related Requirements

- Chức năng: `FC.QLTN.LAM` ([MD.QLTN](../srs/MD.QLTN.md))
- Quy tắc: BR-27, BR-28, BR-29, BR-31 của `MD.QLTN`
- Màn hình: `SCR-QG-05A` ([userflow](../srs/ai-quiz-generation-userflow.md))
