# Use Case: Quản lý phiên hỏi đáp Trợ giảng ảo và xóa mềm ẩn danh

> Scope: Phân hệ Trợ giảng ảo hỏi đáp tài liệu môn học (`ai-tutor-rag`) · Level: sea-level

## Primary Actor

Sinh viên (`Student`) đang theo học lớp học phần.

## Stakeholders & Interests

| Stakeholder | Interest |
|---|---|
| Sinh viên | Tự do phân loại luồng học tập theo từng chương/chủ đề, giữ không gian học tập gọn gàng và được bảo vệ quyền riêng tư tuyệt đối khi xóa lịch sử học tập. |
| Giảng viên phụ trách | Nhận đủ dữ liệu câu hỏi từ mọi phiên (kể cả phiên đã xóa) để có mẫu thống kê phân tích chính xác các chủ đề sinh viên hay thắc mắc. |

## Trigger

Sinh viên thao tác trên cột danh sách phiên trò chuyện ở bên trái màn hình Trợ giảng ảo (`SCR-TG-01`): nhấn nút **+ Tạo phiên mới**, nhấn biểu tượng chỉnh sửa tên phiên hoặc nhấn biểu tượng xóa phiên.

## Preconditions

1. Sinh viên đã đăng nhập và đang ở màn hình Trợ giảng ảo của lớp học phần (`SCR-TG-01`).
2. Tài khoản sinh viên có trạng thái `Đang học` trong lớp học phần.

## Guarantees

- **Minimal Guarantee:** Nếu thao tác đổi tên hoặc xóa phiên bị hủy hoặc gặp sự cố, dữ liệu phiên và lịch sử hội thoại hiện tại được giữ nguyên vẹn; bộ đếm hạn mức hỏi trong ngày (`DAILY_QUOTA`) không bị ảnh hưởng hay bị reset bởi thao tác xóa phiên.
- **Success Guarantee:** 
  - Khi tạo mới: phiên mới được tạo với tiêu đề mặc định và sẵn sàng nhận câu hỏi (cô lập hoàn toàn với các phiên khác).
  - Khi đổi tên: tên phiên mới (1–100 ký tự) được cập nhật và lưu vết thành công.
  - Khi xóa: phiên biến mất vĩnh viễn khỏi giao diện cá nhân của sinh viên, trường `student_id` trên `CHAT_SESSION` bị xóa trắng (`NULL`) để ẩn danh 100%, nhưng toàn bộ nội dung câu hỏi được giữ lại trong kho dữ liệu thống kê của lớp học phần.

## Main Success Scenario (Luồng Tạo phiên mới & Quản lý)

1. Sinh viên nhấn nút **+ Tạo phiên mới** trên thanh danh sách phiên bên trái màn hình `SCR-TG-01`.
2. Hệ thống khởi tạo một bản ghi `CHAT_SESSION` mới ở trạng thái hoạt động với tiêu đề mặc định *"Phiên trò chuyện mới"*, gắn với lớp học phần và tài khoản của sinh viên.
3. Hệ thống chuyển khung chat chính sang phiên vừa tạo, hiển thị thông điệp chào mừng và gợi ý các chủ đề ôn tập phổ biến.
4. Sinh viên nhấn nút **Đổi tên phiên**, nhập tên có ý nghĩa (ví dụ: *"Ôn tập Bộ nhớ ảo & Phân trang"*) và nhấn Lưu (hoặc Enter).
5. Hệ thống kiểm tra tên hợp lệ (1 đến 100 ký tự, không toàn khoảng trắng), lưu tên mới vào `CHAT_SESSION` và cập nhật tiêu đề trên giao diện.
6. Sinh viên thực hiện các câu hỏi trong phiên này (ngữ cảnh tối đa 5 lượt hỏi đáp gần nhất được duy trì độc lập trong phiên này).

## Extensions

- **4a. Tên phiên để trống hoặc chỉ chứa khoảng trắng:**
  - 4a1. Hệ thống báo lỗi và giữ nguyên tên phiên cũ trước khi chỉnh sửa.
  - 4a2. Sinh viên nhập lại tên $\rightarrow$ Luồng tiếp tục tại bước 5.
- **4b. Tên phiên vượt quá 100 ký tự:**
  - 4b1. Hệ thống tự động cắt về 100 ký tự hoặc chặn nhập thêm, hiển thị nhắc nhở độ dài.
  - 4b2. Sinh viên xác nhận $\rightarrow$ Luồng tiếp tục tại bước 5.
- **Sub-flow Xóa phiên trò chuyện (Xóa mềm & Ẩn danh):**
  - S1. Tại bất kỳ phiên nào trong danh sách, sinh viên nhấp vào biểu tượng menu ba chấm (`...`) và chọn **Xóa phiên trò chuyện**.
  - S2. Hệ thống hiển thị hộp thoại xác nhận: *"Bạn có chắc chắn muốn xóa phiên trò chuyện này? Sau khi xóa, phiên sẽ không còn xuất hiện trong danh sách cá nhân của bạn, nhưng các câu hỏi sẽ được ẩn danh để phục vụ cải tiến chất lượng bài giảng."*
  - S3. Sinh viên nhấn nút **Xác nhận xóa**.
  - S4. Hệ thống thực hiện cập nhật giao dịch nguyên tử:
    - Đặt cờ `is_deleted = true`, cập nhật `deleted_at = NOW()`.
    - Xóa trắng định danh sở hữu: đặt `student_id = NULL` trên bản ghi `CHAT_SESSION`.
    - Giữ nguyên toàn bộ nội dung các lượt câu hỏi `CHAT_MESSAGE` để phục vụ bảng thống kê ẩn danh của giảng viên.
    - Giữ nguyên số lượt đã dùng trong ngày trên `DAILY_QUOTA` (xóa phiên không được hoàn lại lượt hỏi).
  - S5. Hệ thống gỡ phiên khỏi danh sách hiển thị cá nhân của sinh viên và tự động chuyển màn hình sang phiên gần nhất còn lại (hoặc tạo phiên trống nếu không còn phiên nào).
  - S6. Use case kết thúc.
- **Sub-flow Hủy xóa phiên:**
  - H1. Tại bước S2, sinh viên nhấn nút **Hủy bỏ** (hoặc bấm ra ngoài hộp thoại).
  - H2. Hệ thống đóng hộp thoại xác nhận và giữ nguyên vẹn phiên trò chuyện.
  - H3. Use case kết thúc.

## Related Requirements

- Phủ chức năng: `FC.TGAR.QLP` thuộc `MD.TGAR`.
- Quy tắc nghiệp vụ liên quan: `BR-05` (Giới hạn ngữ cảnh 5 lượt/phiên), `BR-09` (Chính sách Xóa mềm & Ẩn danh), `BR-10` (Bảo mật danh tính 100% Anonymized), `BR-12` (Cô lập phiên cá nhân).
- Màn hình liên quan: `SCR-TG-01`.
- Thực thể CSDL: `CHAT_SESSION`, `CHAT_MESSAGE`, `DAILY_QUOTA`.
