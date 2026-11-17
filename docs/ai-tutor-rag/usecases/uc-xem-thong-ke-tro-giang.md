# Use Case: Xem báo cáo thống kê tương tác Trợ giảng AI và Top 5 chủ đề yếu

> Scope: Phân hệ Trợ giảng ảo hỏi đáp tài liệu môn học (`ai-tutor-rag`) · Level: sea-level

## Primary Actor

Giảng viên (`Instructor`) được phân công phụ trách chính của lớp học phần.

## Stakeholders & Interests

| Stakeholder | Interest |
|---|---|
| Giảng viên phụ trách | Nhận biết kịp thời các khái niệm/chủ đề sinh viên trong lớp đang gặp khó khăn để chủ động dành thời gian củng cố trên giảng đường. |
| Sinh viên | Được bảo vệ danh tính 100% (không lo bị giảng viên đánh giá định kiến khi đặt các câu hỏi kiến thức nền tảng). |
| Trưởng đơn vị đào tạo | Đánh giá được mức độ tương tác học tập và hiệu quả khai thác tài liệu môn học của sinh viên theo từng kỳ. |

## Trigger

Giảng viên nhấn vào mục **Báo cáo & Thống kê Trợ giảng** trên thanh điều hướng lớp học phần (`SCR-03` / `SCR-14` / `SCR-TG-04`).

## Preconditions

1. Giảng viên đã đăng nhập và là Giảng viên phụ trách chính của lớp học phần.
2. Lớp học phần đang hoạt động hoặc đã kết thúc.

## Guarantees

- **Minimal Guarantee:** Nếu hệ thống đang bận tính toán hoặc chưa có dữ liệu, hiển thị trạng thái dữ liệu trống rõ ràng; tuyệt đối không để lộ bất kỳ thông tin nhận dạng cá nhân nào (MSSV, Họ tên, Email, ID phiên) của sinh viên trong mọi tình huống.
- **Success Guarantee:** Hệ thống tổng hợp và hiển thị biểu đồ Top 5 chủ đề/từ khóa được hỏi nhiều nhất, biểu đồ xu hướng số lượng câu hỏi theo tuần/tháng, tổng số câu hỏi đã giải đáp, tỷ lệ phản hồi hữu ích (Thumbs Up), và cho phép giảng viên chọn nhanh câu hỏi từ báo cáo để chuyển sang ghim câu trả lời chuẩn (*Pinned FAQ*).

## Main Success Scenario

1. Giảng viên mở màn hình Báo cáo & Thống kê Trợ giảng AI của lớp học phần (`SCR-14`).
2. Hệ thống kiểm tra quyền phụ trách lớp của giảng viên, truy vấn toàn bộ dữ liệu câu hỏi `CHAT_MESSAGE` và đánh giá `ANSWER_FEEDBACK` của lớp (bao gồm cả các câu hỏi thuộc phiên đã bị sinh viên xóa mềm theo cơ chế ẩn danh `BR-09`).
3. Hệ thống tổng hợp và phân cụm dữ liệu theo chủ đề/từ khóa học thuật trong vòng 7 ngày qua (mặc định) hoặc khoảng thời gian giảng viên chọn.
4. Hệ thống hiển thị bảng điều khiển trực quan gồm:
   - Thẻ tổng quan: *Tổng số lượt hỏi đã giải đáp*, *Thời gian phản hồi trung bình (TTFT)*, *Tỷ lệ hữu ích (% Thumbs Up)*.
   - Biểu đồ cột: **Top 5 chủ đề / từ khóa thắc mắc nhiều nhất** của lớp (kèm số lượng câu hỏi và phần trăm tương ứng).
   - Biểu đồ đường: **Xu hướng mật độ câu hỏi theo ngày** trong tuần.
   - Bảng tổng hợp: Danh sách các câu hỏi phổ biến nhất đã được ẩn danh hoàn toàn thông tin người hỏi.
5. Giảng viên xem các chủ đề có số lượng thắc mắc cao vượt trội (ví dụ: *"Thuật toán Định thời CPU Round Robin"* chiếm 35% câu hỏi).
6. Giảng viên có thể nhấp trực tiếp vào nút **Ghim câu trả lời chuẩn** cạnh một câu hỏi phổ biến để chuyển sang giao diện biên soạn Pinned FAQ cho lớp.

## Extensions

- **2a. Lớp học phần chưa có bất kỳ câu hỏi nào được đặt:**
  - 2a1. Hệ thống hiển thị khung trạng thái trống (*Empty State*) kèm thông điệp: *"Chưa có dữ liệu hỏi đáp nào trong lớp học phần này. Báo cáo thống kê sẽ hiển thị khi sinh viên bắt đầu tương tác với Trợ giảng AI."*
  - 2a2. Use case kết thúc.
- **4a. Giảng viên lọc báo cáo theo khoảng thời gian khác:**
  - 4a1. Giảng viên thay đổi bộ lọc thời gian (ví dụ chọn *30 ngày qua* hoặc *Toàn bộ học kỳ*).
  - 4a2. Hệ thống tính toán lại các chỉ số thống kê tương ứng và làm mới biểu đồ.
  - 4a3. Luồng quay lại bước 4.

## Related Requirements

- Phủ chức năng: `FC.TGAR.TKV` thuộc `MD.TGAR`.
- Quy tắc nghiệp vụ liên quan: `BR-09` (Giữ dữ liệu ẩn danh từ phiên xóa mềm), `BR-10` (Bảo mật danh tính học tập 100% Anonymized), `BR-12` (Quyền phụ trách lớp).
- Màn hình liên quan: `SCR-14`, `SCR-TG-04`.
- Thực thể CSDL: `CHAT_MESSAGE`, `ANSWER_FEEDBACK`, `COURSE_TOPIC`.
