# Use Case: Đánh giá chất lượng câu trả lời Trợ giảng AI

> Scope: Phân hệ Trợ giảng ảo hỏi đáp tài liệu môn học (`ai-tutor-rag`) · Level: sea-level

## Primary Actor

Sinh viên (`Student`) đang theo học lớp học phần.

## Stakeholders & Interests

| Stakeholder | Interest |
|---|---|
| Sinh viên | Bày tỏ phản hồi trực tiếp về câu trả lời để hệ thống hoàn thiện hơn, nhanh chóng chọn các câu hỏi gợi ý tiếp theo để đào sâu nội dung. |
| Giảng viên phụ trách | Theo dõi tỷ lệ hài lòng/hữu ích của sinh viên đối với Trợ giảng AI trên bảng điều khiển để đánh giá chất lượng tài liệu môn học. |
| Nhóm phát triển AI | Thu thập dữ liệu phản hồi (RLHF / feedback loop) để tinh chỉnh prompt sư phạm và thuật toán truy xuất ngữ cảnh RAG. |

## Trigger

Sinh viên nhấp vào biểu tượng đánh giá **Hữu ích (Thumbs Up)** hoặc **Chưa hữu ích (Thumbs Down)** (hoặc nhấp vào một trong các thẻ câu hỏi gợi ý tiếp theo) nằm ngay bên dưới một câu trả lời đã hoàn tất trên màn hình `SCR-TG-01`.

## Preconditions

1. Trợ giảng AI đã hoàn tất việc truyền phản hồi cho một câu hỏi trong phiên trò chuyện hiện tại.
2. Tin nhắn đó chưa từng được đánh giá (hoặc sinh viên muốn thay đổi đánh giá trước đó).

## Guarantees

- **Minimal Guarantee:** Nếu kết nối mạng gián đoạn khi gửi phản hồi, hệ thống giữ nguyên trạng thái hiển thị của tin nhắn và cho phép sinh viên bấm đánh giá lại; không làm ảnh hưởng đến nội dung bài học hay số lượt hỏi trong ngày.
- **Success Guarantee:** Hệ thống lưu bản ghi đánh giá `ANSWER_FEEDBACK` (gồm loại `up` hoặc `down`, các lý do cụ thể và nhận xét), cập nhật trạng thái màu sắc trên biểu tượng nút bấm và tổng hợp vào tỷ lệ hữu ích trên Bảng điều khiển của Giảng viên.

## Main Success Scenario (Luồng Đánh giá Chưa hữu ích & Góp ý)

1. Sinh viên đọc câu trả lời của Trợ giảng AI và nhấp vào biểu tượng **Chưa hữu ích (Thumbs Down)** ở cuối tin nhắn.
2. Hệ thống làm sáng nút Thumbs Down và mở một menu popover nhỏ gồm danh sách các lý do thường gặp:
   - *Trích dẫn sai trang* (`wrong_page`)
   - *Giải thích khó hiểu* (`hard_to_understand`)
   - *Thông tin chưa đầy đủ* (`insufficient`)
   và một ô nhập văn bản góp ý tùy chọn (tối đa 200 ký tự).
3. Sinh viên tích chọn một hoặc nhiều lý do (ví dụ chọn *Trích dẫn sai trang*), nhập góp ý ngắn (tùy chọn) và nhấn **Gửi phản hồi**.
4. Hệ thống tạo mới (hoặc cập nhật) bản ghi `ANSWER_FEEDBACK` liên kết với `message_id`, ghi nhận lý do và thời điểm gửi.
5. Hệ thống đóng menu popover, hiển thị thông báo nhẹ *"Cảm ơn bạn đã phản hồi để Trợ giảng hoàn thiện hơn!"* và lưu trạng thái đã đánh giá trên giao diện.

## Extensions

- **1a. Sinh viên bấm đánh giá Hữu ích (Thumbs Up):**
  - 1a1. Sinh viên nhấp vào biểu tượng **Hữu ích (Thumbs Up)**.
  - 1a2. Hệ thống làm sáng nút Thumbs Up, tạo bản ghi `ANSWER_FEEDBACK` với `rating = up` mà không cần mở popup lý do.
  - 1a3. Hệ thống hiển thị thông báo cảm ơn ngắn và use case kết thúc.
- **2a. Sinh viên hủy bỏ việc gửi lý do góp ý:**
  - 2a1. Sau khi bấm Thumbs Down, sinh viên nhấp ra ngoài menu popover mà không chọn lý do nào.
  - 2a2. Hệ thống ghi nhận đánh giá `rating = down` với lý do để trống, lưu vào CSDL và đóng popover.
- **3a. Sinh viên nhập văn bản góp ý vượt quá 200 ký tự:**
  - 3a1. Bộ đếm ký tự trong ô góp ý báo đỏ, hệ thống chặn nhập thêm ký tự thứ 201.
  - 3a2. Sinh viên điều chỉnh độ dài và nhấn Gửi phản hồi $\rightarrow$ Luồng tiếp tục tại bước 4.
- **Alternative Flow — Sinh viên bấm câu hỏi gợi ý tiếp theo:**
  - AF1. Thay vì đánh giá, sinh viên nhấp vào 01 trong 3 thẻ câu hỏi gợi ý bên dưới câu trả lời hoàn tất.
  - AF2. Hệ thống tự động điền câu hỏi gợi ý vào ô nhập và kích hoạt use case [Hỏi đáp tài liệu môn học với Trợ giảng AI](uc-hoi-dap-tai-lieu.md) (tính 01 lượt vào hạn mức ngày).

## Related Requirements

- Phủ chức năng: `FC.TGAR.DGP` thuộc `MD.TGAR`.
- Quy tắc nghiệp vụ liên quan: `BR-03` (Bấm câu hỏi gợi ý tính 1 lượt hỏi), `BR-10` (Ẩn danh đánh giá phục vụ thống kê).
- Màn hình liên quan: `SCR-TG-01`.
- Thực thể CSDL: `CHAT_MESSAGE`, `ANSWER_FEEDBACK`.
