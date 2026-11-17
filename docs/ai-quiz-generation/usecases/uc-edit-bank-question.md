# Use Case: Sửa câu hỏi trong ngân hàng câu hỏi bộ môn

> Scope: Phân hệ Quản lý trắc nghiệm (`ai-quiz-generation`) · Level: sea

## Primary Actor

Giảng viên đã tạo câu hỏi

## Trigger

Giảng viên phát hiện một câu hỏi trong ngân hàng cần chỉnh nội dung, đáp án, lời giải thích hoặc nhãn phân loại.

## Preconditions

- Giảng viên đang được phân công dạy ít nhất một lớp của môn.
- Câu hỏi đã nằm trong ngân hàng và do chính giảng viên này tạo.

## Guarantees

- __Minimal Guarantee:__ Bài kiểm tra đã xuất bản không đổi nội dung câu hỏi, đáp án hay điểm đã chấm; không câu hỏi nào bị lưu ở trạng thái thiếu đáp án đúng; không câu hỏi đang được bài thi tham chiếu nào bị xóa cứng.
- __Success Guarantee:__ Nếu sửa nội dung hoặc đáp án, câu hỏi có phiên bản mới và phiên bản cũ giữ nguyên cho các bài thi đã dùng; nếu chỉ sửa lời giải thích, lời giải thích mới hiển thị ngay ở mọi nơi kể cả bài thi cũ; lượt sửa được ghi nhật ký với người sửa, thời điểm và nội dung thay đổi.

## Main Success Scenario

1. Giảng viên mở ngân hàng câu hỏi và lọc theo chương, mức Bloom, mục đích sử dụng.
2. Hệ thống hiển thị các câu hỏi thuộc những môn giảng viên đang được phân công dạy.
3. Giảng viên mở một câu hỏi do mình tạo, xem nội dung, đáp án, lời giải thích, nguồn trích dẫn và lịch sử phiên bản.
4. Giảng viên chỉnh nội dung, đáp án, lời giải thích hoặc nhãn rồi lưu.
5. Hệ thống kiểm tra câu hỏi vẫn hợp lệ: nội dung từ 10 ký tự, 4 đến 6 đáp án, ít nhất 1 đáp án đúng, lời giải thích không trống.
6. Hệ thống lưu thay đổi theo đúng loại sửa (tạo phiên bản mới, hoặc cập nhật lời giải thích tại chỗ), ghi nhật ký và báo lưu thành công.

## Extensions

__1a. Không có câu hỏi nào khớp bộ lọc:__
- 1a1. Hệ thống hiển thị trạng thái rỗng, gợi ý nới bộ lọc hoặc sinh đề mới; use case kết thúc.

__3a. Câu hỏi do giảng viên khác tạo:__
- 3a1. Hệ thống chỉ cho xem, không có nút sửa; use case kết thúc.

__4a. Giảng viên muốn bỏ câu hỏi khỏi ngân hàng:__
- 4a1. Nếu câu hỏi chưa được bài thi nào dùng, hệ thống xóa câu hỏi.
- 4a2. Nếu câu hỏi đã được ít nhất một bài thi đã xuất bản dùng, hệ thống chỉ ẩn câu hỏi khỏi tra cứu và lọc mới; bài thi cũ hiển thị bình thường.
- 4a3. Use case kết thúc.

__5a. Câu hỏi sau khi sửa không còn hợp lệ:__
- 5a1. Hệ thống chặn lưu, chỉ rõ trường vi phạm (thiếu đáp án đúng báo `E-QG-07`); quay lại bước 4.

## Related Requirements

- Chức năng: `FC.QLTN.TKN`, `FC.QLTN.SCH` ([MD.QLTN](../srs/MD.QLTN.md))
- Quy tắc: BR-09, BR-10, BR-19, BR-21, BR-22, BR-23, BR-32 của `MD.QLTN`
- Màn hình: `SCR-QG-03` ([userflow](../srs/ai-quiz-generation-userflow.md))
