# Use Case: Duyệt bộ câu hỏi và lưu vào ngân hàng câu hỏi bộ môn

> Scope: Phân hệ Quản lý trắc nghiệm (`ai-quiz-generation`) · Level: sea

## Primary Actor

Giảng viên phụ trách lớp học phần

## Trigger

Giảng viên mở một bộ câu hỏi ở trạng thái *Chờ duyệt* từ thông báo in-app hoặc từ ngăn kéo theo dõi tiến độ.

## Preconditions

- Bộ câu hỏi đang ở trạng thái *Chờ duyệt*.
- Giảng viên đã đăng nhập và đang phụ trách lớp học phần của môn.

## Guarantees

- __Minimal Guarantee:__ Không có câu hỏi nào vào ngân hàng khi thiếu đáp án đúng hoặc khi bộ câu hỏi rỗng; tại mọi thời điểm chỉ một giảng viên giữ quyền sửa; thay đổi của giảng viên không bị mất khi đóng tab hoặc hết giờ khóa (được lưu nháp), trừ các thay đổi sau lần lưu tự động cuối khi mất mạng đột ngột.
- __Success Guarantee:__ Mọi câu hỏi hợp lệ được ghi vào ngân hàng dùng chung của môn ở phiên bản `v1`, có đủ chương, mức Bloom, mục đích sử dụng, nguồn trích dẫn và người tạo; bộ câu hỏi chuyển *Đã duyệt*; khóa chỉnh sửa được giải phóng; lượt duyệt được ghi nhật ký.

## Main Success Scenario

1. Giảng viên mở bộ câu hỏi.
2. Hệ thống cấp khóa chỉnh sửa độc quyền 15 phút và hiển thị danh sách thẻ câu hỏi kèm mức Bloom, nguồn trích dẫn, đáp án và lời giải thích.
3. Giảng viên đọc từng câu; sửa nội dung, đáp án, lời giải thích; tích lại đáp án đúng; đổi thứ tự, nhân bản, xóa câu không đạt hoặc thêm câu thủ công.
4. Giảng viên gắn chương và mục đích sử dụng (*Đánh giá quá trình* hoặc *Đề thi chính thức*) cho bộ câu hỏi.
5. Giảng viên yêu cầu lưu vào ngân hàng.
6. Hệ thống kiểm tra bộ còn ít nhất 1 câu và mọi câu đều hợp lệ, có ít nhất 1 đáp án đúng.
7. Hệ thống ghi các câu vào ngân hàng của môn, chuyển bộ câu hỏi sang *Đã duyệt*, giải phóng khóa và báo "Đã lưu thành công {so_cau} câu hỏi vào Ngân hàng câu hỏi của bộ môn".

## Extensions

__2a. Bộ câu hỏi đang được giảng viên khác giữ khóa:__
- 2a1. Hệ thống mở ở chế độ chỉ xem và báo `E-QG-05` kèm tên người đang sửa.
- 2a2. Use case kết thúc, không thay đổi dữ liệu.

__2b. Bộ câu hỏi bị sinh thiếu so với số câu yêu cầu:__
- 2b1. Hệ thống hiển thị thông báo số câu thực tế; tiếp tục bước 3.

__3a. Câu hỏi AI sinh ra tương đồng từ 90% trở lên với câu đã có trong ngân hàng:__
- 3a1. Hệ thống gắn cảnh báo trùng lặp trên thẻ câu hỏi.
- 3a2. Giảng viên mở so sánh và chọn ghi đè câu cũ, giữ cả hai hoặc xóa câu mới; tiếp tục bước 3.

__3b. Giảng viên bấm "Lưu bản nháp":__
- 3b1. Hệ thống lưu toàn bộ thay đổi hiện tại, giữ nguyên khóa và đồng hồ; tiếp tục bước 3.

__3c. Đồng hồ khóa còn 2 phút:__
- 3c1. Hệ thống hỏi có gia hạn thêm 15 phút không.
- 3c2. Giảng viên gia hạn (tối đa 3 lần liên tiếp) → tiếp tục bước 3.
- 3c3. Giảng viên không phản hồi tới khi hết giờ, hoặc đã hết lượt gia hạn → hệ thống tự lưu nháp, giải phóng khóa, chuyển về chế độ chỉ xem; use case kết thúc, bộ câu hỏi giữ *Chờ duyệt*.

__3d. Giảng viên đóng tab hoặc quay lại khi còn thay đổi chưa lưu:__
- 3d1. Hệ thống hiện hộp thoại xác nhận, tự lưu nháp toàn bộ thay đổi và giải phóng khóa; use case kết thúc, bộ câu hỏi giữ *Chờ duyệt*.

__6a. Bộ câu hỏi không còn câu nào:__
- 6a1. Nút lưu không dùng được, hệ thống nhắc thêm câu hỏi; quay lại bước 3.

__6b. Còn câu chưa chọn đáp án đúng:__
- 6b1. Hệ thống chặn lưu và báo `E-QG-07` kèm số thứ tự câu vi phạm; quay lại bước 3.

## Related Requirements

- Chức năng: `FC.QLTN.DUY`, `FC.QLTN.LNH` ([MD.QLTN](../srs/MD.QLTN.md))
- Quy tắc: BR-09 đến BR-18, BR-32 đến BR-35 của `MD.QLTN`
- Màn hình: `SCR-QG-02` ([userflow](../srs/ai-quiz-generation-userflow.md), Figma node 43:328)
