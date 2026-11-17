# Use Case: Biên soạn và ghim câu trả lời chuẩn cho lớp học

> Scope: Phân hệ Trợ giảng ảo hỏi đáp tài liệu môn học (`ai-tutor-rag`) · Level: sea-level

## Primary Actor

Giảng viên (`Instructor`) được phân công phụ trách chính của lớp học phần.

## Stakeholders & Interests

| Stakeholder | Interest |
|---|---|
| Giảng viên phụ trách | Định hướng giải thích chính thống cho các nội dung phức tạp hoặc câu hỏi nhiều sinh viên hỏi sai, giảm tải việc phải trả lời lặp lại. |
| Sinh viên | Nhận được câu trả lời chính xác 100% đã được thầy/cô duyệt kèm nguồn tham chiếu đáng tin cậy. |

## Trigger

Giảng viên truy cập tab **Quản lý Câu trả lời chuẩn (Pinned FAQ)** trên màn hình Quản lý Trợ giảng ảo (`SCR-TG-04`), nhấn nút **+ Thêm câu trả lời chuẩn** (hoặc chọn ghim trực tiếp từ một chủ đề thắc mắc phổ biến trên Bảng thống kê).

## Preconditions

1. Giảng viên đã đăng nhập và là Giảng viên phụ trách chính của lớp học phần.
2. Lớp học phần đang ở trạng thái `Đang hoạt động`.

## Guarantees

- **Minimal Guarantee:** Nếu thao tác tạo/sửa/gỡ ghim bị hủy bỏ hoặc dữ liệu không hợp lệ, danh sách câu trả lời chuẩn hiện tại không bị xáo trộn; nếu tài liệu tham chiếu bị xóa, trạng thái ghim chuyển sang tạm ngưng (`suspended`) thay vì gây lỗi hệ thống.
- **Success Guarantee:** Bản ghi `PINNED_FAQ` được lưu trữ ở trạng thái `pinned` (kèm nội dung câu hỏi mẫu, câu trả lời chuẩn và trang tài liệu tham chiếu); khi sinh viên hỏi câu hỏi khớp ngữ nghĩa $\ge 0.80$, hệ thống tự động ưu tiên trả lời bằng nội dung này kèm nhãn *"Câu trả lời được Giảng viên phê duyệt"*.

## Main Success Scenario

1. Giảng viên mở màn hình Quản lý Pinned FAQ (`SCR-TG-04`) và nhấn nút **+ Thêm câu trả lời chuẩn mới**.
2. Hệ thống hiển thị biểu mẫu biên soạn:
   - *Câu hỏi mẫu đại diện* (từ 5 đến 500 ký tự).
   - *Câu trả lời chuẩn của giảng viên* (từ 10 đến 5.000 ký tự, hỗ trợ định dạng Markdown, công thức toán LaTeX).
   - *Tài liệu tham chiếu* (hộp chọn tệp từ kho tài liệu `COURSE_MATERIAL` của lớp).
   - *Trang tài liệu tham chiếu* (số nguyên dương hợp lệ).
3. Giảng viên nhập đầy đủ thông tin mẫu (ví dụ câu hỏi: *"Cách phân biệt tiến trình và luồng trong hệ điều hành?"*, câu trả lời chuẩn kèm dẫn chứng trang 14 của slide Chương 2) và nhấn **Lưu & Ghim cho lớp học**.
4. Hệ thống kiểm tra tính hợp lệ của các trường dữ liệu, lưu bản ghi `PINNED_FAQ` mới ở trạng thái `pinned`, liên kết với lớp học phần và tài khoản giảng viên tạo.
5. Hệ thống sinh vector nhúng cho câu hỏi mẫu để đưa vào tập so khớp ưu tiên khi sinh viên gửi câu hỏi.
6. Hệ thống hiển thị thông báo thành công: *"Đã ghim câu trả lời chuẩn cho lớp học phần thành công!"* và cập nhật danh sách FAQ trên `SCR-TG-04`.

## Extensions

- **3a. Câu hỏi mẫu dưới 5 ký tự hoặc câu trả lời dưới 10 ký tự:**
  - 3a1. Hệ thống báo đỏ các ô nhập thiếu dữ liệu, vô hiệu hóa nút Lưu.
  - 3a2. Giảng viên bổ sung nội dung $\rightarrow$ Luồng tiếp tục tại bước 3.
- **3b. Số trang tham chiếu vượt quá tổng số trang của tài liệu đã chọn:**
  - 3b1. Hệ thống cảnh báo: *"Số trang nhập vào ({X}) vượt quá tổng số trang của tài liệu ({Tổng trang}). Vui lòng kiểm tra lại."*
  - 3b2. Giảng viên sửa lại số trang hợp lệ $\rightarrow$ Luồng tiếp tục tại bước 3.
- **Sub-flow Gỡ ghim câu trả lời chuẩn:**
  - G1. Tại danh sách Pinned FAQ, giảng viên nhấn nút **Gỡ ghim** trên một câu hỏi đã ghim trước đó và xác nhận.
  - G2. Hệ thống chuyển trạng thái của bản ghi sang `unpinned`.
  - G3. Các câu hỏi tiếp theo của sinh viên về chủ đề này sẽ không còn ưu tiên câu trả lời ghim nữa mà quay về luồng truy xuất RAG học liệu thông thường.
  - G4. Use case kết thúc.
- **Sub-flow Tài liệu tham chiếu bị xóa khỏi kho lớp học:**
  - T1. Khi giảng viên xóa tài liệu gốc khỏi kho tri thức, hệ thống kiểm tra các `PINNED_FAQ` liên quan.
  - T2. Hệ thống tự động chuyển trạng thái của FAQ sang **Tạm ngưng (`suspended`)** và hiển thị cảnh báo vàng nhắc giảng viên chọn lại tài liệu tham chiếu mới.
  - T3. Use case kết thúc.

## Related Requirements

- Phủ chức năng: `FC.TGAR.GHM` thuộc `MD.TGAR`.
- Quy tắc nghiệp vụ liên quan: `BR-07` (Cơ chế ưu tiên Pinned FAQ khi tương đồng $\ge 0.80$), `BR-12` (Chỉ Giảng viên phụ trách được ghim).
- Màn hình liên quan: `SCR-TG-04`.
- Thực thể CSDL: `PINNED_FAQ`, `COURSE_MATERIAL`.
