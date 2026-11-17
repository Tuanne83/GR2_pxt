# Use Case: Giám sát lộ trình học tập lớp học và can thiệp sinh viên nguy cơ

> Scope: Phân hệ Lộ trình học tập cá nhân hóa (`ai-learning-path`) · Level: sea-level

## Primary Actor

Giảng viên (`Instructor`) được phân công phụ trách chính của lớp học phần.

## Stakeholders & Interests

| Stakeholder | Interest |
|---|---|
| Giảng viên phụ trách | Nhìn thấy bức tranh toàn cảnh về tiến độ tự học của cả lớp, phát hiện sớm những sinh viên có nguy cơ rớt môn (cờ đỏ Cần trợ giúp) để chủ động lên lịch phụ đạo trước kỳ thi. |
| Sinh viên có nguy cơ | Nhận được sự hỗ trợ sư phạm kịp thời từ thầy/cô mà không cảm thấy bị cô lập hay bế tắc khi học trực tuyến. |
| Đơn vị Quản lý Đào tạo | Nâng cao tỷ lệ qua môn và chất lượng học tập thực chất của học phần. |

## Trigger

Giảng viên nhấp vào mục **Giám sát Lộ trình học tập** trên thanh điều hướng Không gian lớp học (`SCR-03` / `SCR-14`).

## Preconditions

1. Giảng viên đã đăng nhập và là Giảng viên phụ trách chính của lớp học phần (`Single Instructor Model`).
2. Lớp học phần đang ở trạng thái `Đang hoạt động`.

## Guarantees

- **Minimal Guarantee:** Bảng điều khiển hiển thị hoàn toàn ở chế độ chỉ đọc (**Read-only**); giảng viên **không có quyền chỉnh sửa, can thiệp hoặc xóa lộ trình cá nhân của sinh viên** (`BR-12`); thông tin được hiển thị bảo mật trong phạm vi lớp học.
- **Success Guarantee:** Hệ thống hiển thị danh sách sinh viên kèm tỷ lệ hoàn thành lộ trình, bộ lọc nhóm sinh viên bị gắn cờ đỏ *Cần trợ giúp*, và biểu đồ nhiệt các chương/chủ đề có tỷ lệ trượt kiểm chứng cao nhất lớp để giảng viên lên kế hoạch giảng bù.

## Main Success Scenario

1. Giảng viên mở màn hình Giám sát Lộ trình học tập của lớp (`SCR-14`).
2. Hệ thống kiểm tra quyền phụ trách lớp của giảng viên, truy vấn tiến độ học tập từ toàn bộ các bản ghi `LEARNING_PATH` và kết quả kiểm chứng `MASTERY_ATTEMPT` của sinh viên trong lớp.
3. Hệ thống hiển thị bảng điều khiển tổng quan:
   - Thẻ chỉ số: *Tổng số sinh viên đã tạo lộ trình*, *Tỷ lệ hoàn thành trung bình toàn lớp*, *Số lượng sinh viên có cờ đỏ Cần trợ giúp*.
   - Khối cảnh báo: Danh sách sinh viên đang bị gắn cờ đỏ **Cần trợ giúp** (sinh viên trượt bài kiểm chứng $\ge 3$ lần liên tiếp tại cùng một chủ đề theo `BR-08`).
   - Biểu đồ nhiệt (*Heatmap*): Thống kê tỷ lệ trượt kiểm chứng phân bổ theo từng chương/chủ đề môn học.
   - Bảng chi tiết: Danh sách toàn bộ sinh viên trong lớp, MSSV, Họ tên, Phiên bản lộ trình đang chạy, Tỷ lệ hoàn thành (`%`) và Điểm kiểm chứng gần nhất.
4. Giảng viên nhấp vào bộ lọc **Chỉ xem sinh viên Cần trợ giúp**.
5. Bảng danh sách lọc ra đúng các sinh viên đang gặp khó khăn (ví dụ có 3 sinh viên đang trượt liên tiếp tại chủ đề *"Thuật toán Định thời CPU"*).
6. Giảng viên nhấp vào một sinh viên để xem chi tiết chặng tuần đang bị kẹt và số lần trượt liên tiếp.
7. Giảng viên sử dụng thông tin này để gửi thông báo nội bộ hẹn lịch phụ đạo trực tiếp hoặc dành thêm thời gian giảng bù nội dung này trên lớp.

## Extensions

- **3a. Lớp học hiện không có sinh viên nào bị gắn cờ Cần trợ giúp:**
  - 3a1. Khối cảnh báo hiển thị trạng thái tích xanh trống: *"Tuyệt vời! Hiện tại cả lớp đang bám sát tiến độ học tập và không có sinh viên nào cần hỗ trợ khẩn cấp."*
  - 3a2. Luồng tiếp tục tại bước 3.
- **3b. Lớp học chưa có sinh viên nào khởi tạo lộ trình học tập:**
  - 3b1. Hệ thống hiển thị khung trạng thái trống (*Empty State*) kèm thông điệp: *"Chưa có sinh viên nào trong lớp thiết lập lộ trình học tập cá nhân hóa. Giảng viên có thể nhắc nhở sinh viên tham gia trên lớp."*
  - 3b2. Use case kết thúc.
- **4a. Giảng viên xem Biểu đồ nhiệt để điều chỉnh bài giảng trên lớp:**
  - 4a1. Giảng viên quan sát thấy Chương 3 có tỷ lệ trượt kiểm chứng lên tới `45%` (màu đỏ đậm trên heatmap).
  - 4a2. Giảng viên ghi nhận chủ đề này để bổ sung thêm ví dụ thực hành trong buổi học tiếp theo.

## Related Requirements

- Phủ chức năng: `FC.LTHT.GSL` thuộc `MD.LTHT`.
- Quy tắc nghiệp vụ liên quan: `BR-08` (Cơ chế gắn cờ Cần trợ giúp), `BR-12` (Quyền Giảng viên phụ trách, chế độ Read-only).
- Màn hình liên quan: `SCR-14`.
- Thực thể CSDL: `LEARNING_PATH`, `PATH_TOPIC`, `MASTERY_ATTEMPT`, `CLASS_ENROLLMENT`.
