# Use Case: Thiết lập và xuất bản bài kiểm tra trắc nghiệm cho lớp

> Scope: Phân hệ Quản lý trắc nghiệm (`ai-quiz-generation`) · Level: sea

## Primary Actor

Giảng viên phụ trách lớp học phần

## Stakeholders & Interests

| Stakeholder | Interest |
|-------------|----------|
| Sinh viên trong lớp | Nhận đúng đề đã được giảng viên kiểm tra, không bị đổi nội dung giữa chừng |

## Trigger

Giảng viên muốn giao một bài kiểm tra trắc nghiệm cho lớp mình phụ trách.

## Preconditions

- Lớp học phần ở trạng thái *Đang hoạt động* và phân hệ Sinh đề trắc nghiệm khả dụng cho lớp.
- Ngân hàng của môn có câu hỏi phù hợp.

## Guarantees

- __Minimal Guarantee:__ Bài kiểm tra chưa xuất bản thì sinh viên không thấy; không có bài kiểm tra nào được xuất bản thiếu tên, thời gian làm bài hay mốc thời gian hợp lệ.
- __Success Guarantee:__ Bài kiểm tra ở trạng thái *Đã xuất bản* với bản chụp riêng của toàn bộ nội dung câu hỏi và đáp án tại thời điểm xuất bản, có thời gian làm bài, hạn nộp, hạn đóng; sinh viên đang học trong lớp được quyền làm bài khi tới thời gian mở; sự kiện được ghi nhật ký.

## Main Success Scenario

1. Giảng viên lọc ngân hàng câu hỏi và chọn các câu muốn đưa vào đề.
2. Giảng viên tạo bài kiểm tra từ các câu đã chọn.
3. Giảng viên đặt tên bài thi, thời gian làm bài, hạn nộp và hạn đóng.
4. Hệ thống hiển thị cơ cấu đề theo chương và theo mức Bloom để giảng viên đối chiếu.
5. Giảng viên xác nhận cơ cấu và yêu cầu xuất bản.
6. Hệ thống cảnh báo đề sẽ được đóng băng, không đổi theo ngân hàng về sau.
7. Giảng viên xác nhận xuất bản.
8. Hệ thống tạo bản chụp nội dung câu hỏi và đáp án, chuyển bài kiểm tra sang *Đã xuất bản* và mở quyền làm bài cho lớp.

## Extensions

__2a. Danh sách câu hỏi đã chọn rỗng:__
- 2a1. Hệ thống không cho tạo bài kiểm tra; quay lại bước 1.

__3a. Thiếu tên bài thi hoặc thời gian làm bài:__
- 3a1. Hệ thống chặn bước tiếp theo, chỉ rõ trường còn thiếu; quay lại bước 3.

__3b. Hạn nộp hoặc hạn đóng ở quá khứ, hoặc hạn nộp sau hạn đóng:__
- 3b1. Hệ thống báo mốc thời gian không hợp lệ (hạn đóng là mốc cứng cuối cùng của cả lớp); quay lại bước 3.

__7a. Giảng viên hủy ở hộp thoại cảnh báo đóng băng:__
- 7a1. Bài kiểm tra giữ trạng thái *Chưa xuất bản*; quay lại bước 3.

## Related Requirements

- Chức năng: `FC.QLTN.TBK`, `FC.QLTN.XBN` ([MD.QLTN](../srs/MD.QLTN.md))
- Quy tắc: BR-18, BR-20, BR-25, BR-32 của `MD.QLTN`; lớp đã kết thúc không tạo đề mới theo `BR-06` của `MD.LMSC`
- Màn hình: `SCR-QG-03`, `SCR-QG-04`, `SCR-QG-04-M1` ([userflow](../srs/ai-quiz-generation-userflow.md))
