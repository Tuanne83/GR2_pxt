# Use Case: Sinh bộ câu hỏi trắc nghiệm bằng AI từ tài liệu bài giảng

> Scope: Phân hệ Quản lý trắc nghiệm (`ai-quiz-generation`) · Level: sea

## Primary Actor

Giảng viên phụ trách lớp học phần

## Trigger

Giảng viên muốn có nhanh một bộ câu hỏi trắc nghiệm cho một chương và bấm "Sinh câu hỏi bằng AI" trong mục Ngân hàng câu hỏi của môn.

## Preconditions

- Giảng viên đã đăng nhập, đang phụ trách lớp học phần ở trạng thái *Đang hoạt động* của môn.
- Phân hệ Sinh đề trắc nghiệm khả dụng cho lớp (công tắc toàn trường và cờ cấp lớp đều bật).
- Môn học đã có danh mục chương.

## Guarantees

- __Minimal Guarantee:__ Yêu cầu không hợp lệ không tạo tác vụ sinh đề nào và không tiêu tốn lượt gọi dịch vụ AI; tác vụ lỗi sau khi tự thử lại vẫn giữ nguyên cấu hình để giảng viên thử lại mà không phải tải tệp lại; không câu hỏi AI nào tự vào ngân hàng khi chưa được duyệt.
- __Success Guarantee:__ Một bộ câu hỏi ở trạng thái *Chờ duyệt* được lưu kèm tài liệu nguồn, khoảng trang, tỷ lệ Bloom, ngôn ngữ, ghi chú trọng tâm và danh sách câu hỏi có đáp án, lời giải thích, trích dẫn trang; giảng viên nhận thông báo in-app; lượt dùng tài liệu được tính thêm 1.

## Main Success Scenario

1. Giảng viên chọn một tài liệu có sẵn trong kho tài liệu của lớp hoặc tải tệp mới vào kho.
2. Hệ thống kiểm tra tệp đủ điều kiện sinh đề và hiển thị tổng số trang.
3. Giảng viên đặt khoảng trang, tổng số câu, tỷ lệ Nhận biết / Thông hiểu / Vận dụng, ngôn ngữ và có thể nhập ghi chú trọng tâm.
4. Hệ thống kiểm tra các tham số và hạn mức sử dụng của tài liệu.
5. Giảng viên xác nhận bắt đầu sinh câu hỏi.
6. Hệ thống tiếp nhận yêu cầu, đưa vào hàng đợi xử lý ngầm và hiển thị tác vụ trong ngăn kéo theo dõi tiến độ.
7. Dịch vụ AI bóc tách văn bản trong khoảng trang và soạn danh sách câu hỏi theo tham số.
8. Hệ thống lưu bộ câu hỏi ở trạng thái *Chờ duyệt* và gửi thông báo in-app "Đã tạo thành công {so_cau} câu hỏi từ tài liệu {ten_tai_lieu}".

## Extensions

__1a. Tệp sai định dạng hoặc vượt giới hạn dung lượng sinh đề:__
- 1a1. Hệ thống từ chối tệp và báo `E-QG-01`.
- 1a2. Giảng viên chọn tệp khác, quay lại bước 1.

__2a. Tệp PDF quét thuần ảnh, không có lớp văn bản:__
- 2a1. Hệ thống dừng, không tạo tác vụ và báo `E-QG-02`.
- 2a2. Giảng viên chọn tệp khác, quay lại bước 1.

__2b. Tệp có tỷ lệ ký tự lỗi mã hóa vượt 30%:__
- 2b1. Hệ thống dừng và báo `E-QG-06`, đề nghị chuyển sang tệp Word hoặc kiểm tra tệp gốc.
- 2b2. Giảng viên chọn tệp khác, quay lại bước 1.

__4a. Khoảng trang ngoài phạm vi tệp hoặc cách nhau quá 100 trang:__
- 4a1. Hệ thống báo `E-QG-03`, giữ các tham số đã nhập.
- 4a2. Giảng viên sửa khoảng trang, quay lại bước 4.

__4b. Tổng tỷ lệ ba mức Bloom khác 100%:__
- 4b1. Hệ thống báo `E-QG-04` kèm tổng hiện tại.
- 4b2. Giảng viên chỉnh tỷ lệ, quay lại bước 4.

__4c. Tài liệu đã được dùng để sinh đề đủ 20 lần:__
- 4c1. Hệ thống chặn yêu cầu, đề nghị chọn tài liệu khác hoặc tải lại tài liệu.
- 4c2. Use case kết thúc, không tạo tác vụ (Minimal Guarantee).

__6a. Giảng viên đóng tab hoặc chuyển sang việc khác:__
- 6a1. Tác vụ vẫn chạy phía máy chủ; use case tiếp tục ở bước 7 và giảng viên nhận thông báo khi xong.

__7a. Dịch vụ AI lỗi hoặc quá thời gian:__
- 7a1. Hệ thống tự thử lại tối đa 3 lần với khoảng cách tăng dần.
- 7a2. Thử lại thành công → tiếp tục bước 8.
- 7a3. Hỏng cả 3 lần → bộ câu hỏi chuyển *Lỗi sinh đề*, giảng viên nhận thông báo; giảng viên bấm *Thử lại* (quay lại bước 6 với cấu hình cũ) hoặc *Hủy / Đổi tệp khác* (kết thúc).

__7b. Tài liệu không đủ ngữ cảnh để sinh đủ số câu yêu cầu:__
- 7b1. Dịch vụ AI chỉ sinh số câu đạt chuẩn tối đa có thể, không bịa thêm.
- 7b2. Tiếp tục bước 8 với số câu thực tế; màn duyệt hiển thị thông báo sinh thiếu câu.

## Related Requirements

- Chức năng: `FC.QLTN.TBG`, `FC.QLTN.TTD` ([MD.QLTN](../srs/MD.QLTN.md))
- Quy tắc: BR-01 đến BR-08, BR-32, BR-33 của `MD.QLTN`; giới hạn dung lượng và số lần thử lại theo `BR-10` của `MD.LMSC`
- Màn hình: `SCR-QG-01`, `SCR-QG-01-D1` ([userflow](../srs/ai-quiz-generation-userflow.md))
