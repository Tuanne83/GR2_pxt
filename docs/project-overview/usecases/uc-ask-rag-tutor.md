# Use Case: Nạp học liệu và hỏi đáp với Trợ giảng ảo RAG

> Scope: Tổng quan Phân hệ Trợ giảng Ảo RAG (`ai-tutor-rag` trong `project-overview`) · Level: sea

## Primary Actor

Sinh viên (`Student`)

## Stakeholders & Interests

| Stakeholder | Interest |
|---|---|
| Giảng viên (`Instructor`) | Cung cấp giáo trình/slide chính thống để AI trả lời đúng phạm vi môn học; xem thống kê ẩn danh các chủ đề hay được hỏi nhất và ghim câu trả lời chuẩn để cải thiện giảng dạy. |

## Trigger

Sinh viên mở cửa sổ Trợ giảng ảo trong lớp học phần để đặt câu hỏi về kiến thức môn học, hoặc Giảng viên tải giáo trình lên kho tri thức của lớp và theo dõi thống kê câu hỏi.

## Preconditions

- Người dùng đã truy cập vào không gian lớp học phần hợp lệ.
- Chức năng Trợ giảng ảo RAG đang được bật cho lớp học phần.
- Để sinh viên hỏi đáp theo giáo trình, lớp học phần đã có ít nhất một tài liệu bài giảng ở trạng thái Sẵn sàng.

## Guarantees

- __Minimal Guarantee:__ Khi câu hỏi vượt quá hạn mức ngày, nằm ngoài phạm vi tài liệu lớp hoặc tài liệu Giảng viên tải lên gặp gián đoạn, hệ thống không bịa câu trả lời từ kiến thức bên ngoài và không lưu dữ liệu vector dở dang.
- __Success Guarantee:__ Câu trả lời của Trợ giảng ảo bám sát giáo trình lớp học kèm thẻ trích dẫn số trang chính xác (hoặc hỏi ngược gợi mở theo phương pháp Socratic nếu là bài tập); dữ liệu thống kê chủ đề thắc mắc hiển thị cho Giảng viên được ẩn danh 100% thông tin sinh viên.

## Main Success Scenario

1. Giảng viên tải tài liệu bài giảng của lớp lên phân hệ Tài liệu; hệ thống cắt đoạn, tạo biểu diễn vector và lập chỉ mục vào kho tri thức của lớp đến trạng thái Sẵn sàng.
2. Sinh viên mở không gian Trợ giảng ảo của lớp học, tạo phiên trao đổi mới và gửi câu hỏi thắc mắc về kiến thức bài học.
3. Hệ thống kiểm tra hạn mức hỏi trong ngày của sinh viên, sau đó tìm kiếm các đoạn tài liệu liên quan nhất thuộc đúng lớp học (ưu tiên nội dung đã được Giảng viên ghim chuẩn nếu phù hợp).
4. Trợ giảng ảo tổng hợp câu trả lời giải thích bám sát tài liệu giảng dạy kèm thẻ trích dẫn tên tài liệu và số trang nguồn.
5. Sinh viên bấm vào thẻ trích dẫn để mở trình xem tài liệu ngay bên cạnh tại đúng số trang được dẫn chiếu.
6. Hệ thống tổng hợp ẩn danh các câu hỏi thường gặp thành biểu đồ Top chủ đề thắc mắc để Giảng viên nắm bắt lỗ hổng kiến thức của lớp và ghim câu trả lời chuẩn khi cần.

## Extensions

__1a. Giảng viên đóng trình duyệt khi tài liệu đang xử lý nạp tri thức hoặc tệp tải lên bị lỗi:__
- 1a1. Hệ thống hủy tiến trình nạp đang chạy, dọn dẹp các đoạn dữ liệu dở dang và cập nhật trạng thái tài liệu thành Đã hủy / Lỗi để Giảng viên tải lại.

__2a. Sinh viên đã sử dụng hết hạn mức câu hỏi trong ngày (mặc định 50 câu/ngày):__
- 2a1. Hệ thống chặn gửi thêm câu hỏi mới và thông báo đã đạt giới hạn sử dụng trong ngày.

__3a. Không tìm thấy đoạn kiến thức phù hợp trong tài liệu giáo trình của lớp:__
- 3a1. Trợ giảng ảo phản hồi lịch sự bằng thông báo từ chối trả lời do nội dung nằm ngoài phạm vi tài liệu lớp học.

__3b. Hệ thống nhận diện sinh viên đang yêu cầu giải hộ trực tiếp bài tập về nhà hoặc viết sẵn toàn bộ mã nguồn:__
- 3b1. Trợ giảng ảo kích hoạt chế độ sư phạm Socratic, không đưa lời giải trực tiếp mà gợi ý khái niệm trong bài giảng và đặt câu hỏi dẫn dắt từng bước tư duy.

## Related Requirements

- `discovered — chưa có FR; sẽ liên kết khi chạy /srs`
- Tài liệu tổng quan: `docs/project-overview/brainstorms/gr2-ai-edtech-tong-quan.md` (Mục 5.4, 6.4), `docs/project-overview/srs/project-overview-userflow.md` (`SCR-09`, `SCR-14`).
- Đặc tả chi tiết phân hệ: `docs/ai-tutor-rag/ai-tutor-rag-brd.md`, `docs/ai-tutor-rag/srs/ai-tutor-rag-userflow.md`.

