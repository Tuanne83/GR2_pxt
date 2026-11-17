# Use Case: Xem kết quả bài kiểm tra và lời giải thích

> Scope: Phân hệ Quản lý trắc nghiệm (`ai-quiz-generation`) · Level: sea

## Primary Actor

Sinh viên đã nộp bài

## Trigger

Sinh viên mở kết quả một bài kiểm tra đã nộp (ngay sau khi nộp hoặc quay lại xem sau).

## Preconditions

- Sinh viên đã có lượt làm bài được nộp cho bài kiểm tra.

## Guarantees

- __Minimal Guarantee:__ Đáp án và lời giải thích của đề thi chính thức không lộ cho bất kỳ sinh viên nào trước khi qua hạn đóng của lớp hoặc giảng viên đóng đề sớm; sinh viên chỉ xem được kết quả của chính mình.
- __Success Guarantee:__ Sinh viên xem được điểm, số câu đúng theo từng mức Bloom, đáp án đúng và lời giải thích bản mới nhất, đúng mức bảo mật của loại đề.

## Main Success Scenario

1. Sinh viên mở kết quả bài kiểm tra.
2. Hệ thống xác định loại đề và mốc thời gian của lớp.
3. Hệ thống hiển thị bảng điểm, số câu đúng theo từng mức Bloom, đáp án đúng được đánh dấu và lời giải thích của từng câu.

## Extensions

__2a. Đề thi chính thức chưa qua hạn đóng và chưa bị giảng viên đóng sớm:__
- 2a1. Hệ thống chỉ xác nhận đã nộp bài (kèm điểm tổng nếu giảng viên cho phép), giữ kín đáp án và lời giải thích.
- 2a2. Use case kết thúc; sinh viên quay lại sau mốc mở kết quả.

__3a. Giảng viên đã chấm lại do lỗi đáp án:__
- 3a1. Hệ thống hiển thị điểm đã tính lại theo đáp án đúng mới; tiếp tục bước 3.

## Related Requirements

- Chức năng: `FC.QLTN.KQ` ([MD.QLTN](../srs/MD.QLTN.md))
- Quy tắc: BR-23, BR-24, BR-27, BR-30 của `MD.QLTN`
- Màn hình: `SCR-QG-05B` ([userflow](../srs/ai-quiz-generation-userflow.md))
