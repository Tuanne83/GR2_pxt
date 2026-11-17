# Use Case: Làm bài kiểm tra, nộp bài tự luận và gửi phúc khảo

> Scope: Tổng quan Hoạt động Kiểm tra & Đánh giá (`project-overview`) · Level: sea

## Primary Actor

Sinh viên (`Student`)

## Trigger

Sinh viên mở một bài kiểm tra trắc nghiệm hoặc bài tập tự luận đang hoạt động trong lớp học phần để làm bài, xem kết quả sau công bố hoặc gửi đơn phúc khảo điểm tự luận.

## Preconditions

- Sinh viên đã đăng nhập hợp lệ và đã được gán vào lớp học phần tương ứng.
- Bài kiểm tra hoặc bài tập tự luận đã được Giảng viên xuất bản.

## Guarantees

- __Minimal Guarantee:__ Khi mất kết nối tạm thời lúc đang làm trắc nghiệm, các câu đã chọn trước đó không bị mất; khi bài đã khóa hoặc quá hạn đóng, hệ thống không ghi đè mất bài làm cũ của sinh viên.
- __Success Guarantee:__ Bài làm hợp lệ được tiếp nhận (gắn nhãn nộp trễ nếu nộp sau Deadline nhưng trước Hạn đóng); bài tự luận xác nhận nộp được đẩy vào hàng đợi chấm; kết quả chi tiết và đơn phúc khảo hợp lệ được lưu nhận đầy đủ.

## Main Success Scenario

1. Sinh viên truy cập lớp học phần, chọn mục bài kiểm tra trắc nghiệm hoặc bài tập tự luận đang mở.
2. Đối với bài trắc nghiệm, sinh viên thực hiện chọn đáp án từng câu (hệ thống tự động lưu nháp liên tục trong suốt thời gian đếm ngược) và bấm nộp bài trước khi hết giờ.
3. Đối với bài tự luận, sinh viên nhập nội dung bài làm hoặc tải tệp văn bản lên, có thể nộp thay thế bản mới khi chưa khóa rồi bấm xác nhận nộp để chấm.
4. Hệ thống xác nhận tiếp nhận bài làm ngay lập tức và chuyển bài tự luận vào hàng đợi chờ dịch vụ AI cùng Giảng viên chấm điểm.
5. Sau khi Giảng viên công bố điểm, sinh viên mở xem bảng điểm chi tiết (gồm đáp án và lời giải thích với trắc nghiệm; hoặc điểm từng tiêu chí, nhận xét và bằng chứng trích dẫn với tự luận).
6. Nếu chưa đồng ý với kết quả chấm tự luận trong thời hạn cho phép, sinh viên chọn tiêu chí thắc mắc, nhập giải trình và gửi đơn phúc khảo tới Giảng viên.

## Extensions

__2a. Sinh viên bị gián đoạn kết nối mạng trong lúc đang làm bài trắc nghiệm:__
- 2a1. Hệ thống lưu lại bản nháp các câu đã trả lời gần nhất; nếu kết nối khôi phục khi vẫn còn thời gian làm bài, sinh viên tiếp tục làm phần còn lại.

__3a. Sinh viên cố gắng nộp bài sau Hạn đóng hoặc nộp lại khi bài tự luận đã ở trạng thái Đang chấm / Đã chấm:__
- 3a1. Hệ thống chặn thao tác nộp hoặc ghi đè và hiển thị thông báo đã hết hạn hoặc bài đã được khóa để chấm.

__3b. Sinh viên đã tải bản nháp tự luận nhưng chưa bấm xác nhận chấm đến thời điểm Hạn đóng:__
- 3b1. Hệ thống tự động chốt bản nộp cuối cùng ngay khi chạm mốc Hạn đóng và đưa vào hàng đợi chấm.

__6a. Đã hết thời hạn gửi đơn phúc khảo do Giảng viên quy định:__
- 6a1. Hệ thống ẩn hoặc khóa chức năng gửi đơn phúc khảo và thông báo đã hết thời hạn tiếp nhận phúc khảo.

## Related Requirements

- `discovered — chưa có FR; sẽ liên kết khi chạy /srs`
- Tài liệu tổng quan: `docs/project-overview/brainstorms/gr2-ai-edtech-tong-quan.md` (Mục 5.3, 5.5, 6.2), `docs/project-overview/srs/project-overview-userflow.md` (`SCR-07`, `SCR-11`, `SCR-13`).
- Đặc tả chi tiết phân hệ: `docs/ai-quiz-generation/ai-quiz-generation-brd.md`, `docs/ai-essay-grading/ai-essay-grading-brd.md`.

