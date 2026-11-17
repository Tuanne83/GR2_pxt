# Use Case: Sửa lỗi đáp án và chấm lại bài kiểm tra đã xuất bản

> Scope: Phân hệ Quản lý trắc nghiệm (`ai-quiz-generation`) · Level: sea

## Primary Actor

Giảng viên phụ trách lớp học phần

## Stakeholders & Interests

| Stakeholder | Interest |
|-------------|----------|
| Sinh viên đã nộp bài | Điểm được tính lại công bằng theo đáp án đúng, có vết giải trình |

## Trigger

Giảng viên phát hiện một câu trong bài kiểm tra đã xuất bản đang đánh dấu sai đáp án đúng.

## Preconditions

- Bài kiểm tra đã xuất bản và thuộc lớp giảng viên đang phụ trách.

## Guarantees

- __Minimal Guarantee:__ Ngân hàng câu hỏi gốc và các bài kiểm tra khác không bị thay đổi; nội dung câu hỏi trên bản chụp không đổi, chỉ đáp án đúng được sửa; nếu giảng viên hủy giữa chừng, không điểm nào bị tính lại.
- __Success Guarantee:__ Đáp án đúng trên bản chụp của bài thi được sửa; toàn bộ lượt làm bài đã nộp được tính lại điểm cho câu đó và tổng điểm; thao tác được ghi nhật ký với người sửa, thời điểm, đáp án cũ và mới.

## Main Success Scenario

1. Giảng viên mở bài kiểm tra đã xuất bản và chọn câu cần sửa đáp án.
2. Giảng viên đánh dấu lại đáp án đúng trên bản chụp của bài thi.
3. Hệ thống cho biết số lượt làm bài đã nộp sẽ bị tính lại.
4. Giảng viên xác nhận chấm lại.
5. Hệ thống lưu đáp án mới trên bản chụp, tính lại kết quả câu đó cho mọi lượt làm bài đã nộp, cập nhật tổng điểm và ghi nhật ký.

## Extensions

__2a. Câu hỏi sau khi sửa không còn đáp án đúng nào:__
- 2a1. Hệ thống chặn lưu và báo `E-QG-07`; quay lại bước 2.

__4a. Giảng viên hủy:__
- 4a1. Bản chụp giữ đáp án cũ, không điểm nào bị tính lại; use case kết thúc.

## Related Requirements

- Chức năng: `FC.QLTN.XBN` (NL.02), `FC.QLTN.KQ` ([MD.QLTN](../srs/MD.QLTN.md))
- Quy tắc: BR-20, BR-24, BR-27, BR-32 của `MD.QLTN`
- Màn hình: chưa có màn hình riêng trong userflow
