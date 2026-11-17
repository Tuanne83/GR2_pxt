# Use Case: Sinh đề trắc nghiệm AI và xuất bản bài kiểm tra

> Scope: Tổng quan Phân hệ Sinh Trắc nghiệm AI (`ai-quiz-generation` trong `project-overview`) · Level: sea

## Primary Actor

Giảng viên (`Instructor`)

## Trigger

Giảng viên mở không gian lớp học phần và chọn chức năng sinh câu hỏi trắc nghiệm tự động bằng AI hoặc tạo bài kiểm tra từ ngân hàng đề để xuất bản cho lớp.

## Preconditions

- Giảng viên đã đăng nhập hợp lệ và được phân công phụ trách lớp học phần đó.
- Tính năng Sinh đề trắc nghiệm AI đang được kích hoạt cho lớp học phần.

## Guarantees

- __Minimal Guarantee:__ Khi tệp tải lên không hợp lệ hoặc dịch vụ AI gặp lỗi xử lý, bộ câu hỏi lỗi không được lưu vào ngân hàng đề dùng chung; các bài kiểm tra đã xuất bản trước đó không bị thay đổi.
- __Success Guarantee:__ Bộ câu hỏi đã duyệt được lưu chuẩn hóa vào ngân hàng câu hỏi bộ môn, và bài kiểm tra được xuất bản kèm bản chụp đề thi độc lập (snapshot) với thời gian làm bài và thời hạn đóng rõ ràng cho sinh viên.

## Main Success Scenario

1. Giảng viên truy cập không gian lớp học phần, chọn chức năng sinh đề trắc nghiệm bằng AI và tải lên tài liệu bài giảng (PDF, Word hoặc Text) kèm cấu hình số lượng câu hỏi (tối đa 50 câu) và tỷ lệ phân bổ độ khó.
2. Hệ thống tiếp nhận tài liệu, khởi tạo yêu cầu sinh đề ở trạng thái Đang xử lý và đưa tác vụ vào hàng đợi xử lý bất đồng bộ.
3. Dịch vụ AI trích xuất nội dung bài giảng, sinh bộ câu hỏi trắc nghiệm nháp (kèm các lựa chọn đáp án, đáp án đúng và lời giải thích) rồi gửi thông báo nội bộ cho Giảng viên khi hoàn tất.
4. Giảng viên mở trình duyệt xem trước câu hỏi để kiểm tra, chỉnh sửa nội dung, thêm hoặc xóa câu hỏi trước khi xác nhận lưu vào ngân hàng câu hỏi dùng chung của bộ môn.
5. Giảng viên chọn lọc câu hỏi từ ngân hàng đề để thiết lập bài kiểm tra cho lớp, cài đặt thời gian làm bài, hạn nộp (Deadline) và hạn đóng (Close date), rồi bấm xuất bản.
6. Hệ thống tạo bản chụp đề thi cố định cho bài kiểm tra, mở quyền làm bài cho sinh viên trong lớp và gửi thông báo nội bộ.

## Extensions

__1a. Tệp tài liệu tải lên sai định dạng, vượt quá giới hạn dung lượng hoặc là tệp scan ảnh không có chữ:__
- 1a1. Hệ thống từ chối tiếp nhận và thông báo lý do lỗi tệp để Giảng viên chọn tài liệu khác.
- 1a2. Use case quay lại bước 1 (giữ Minimal Guarantee: không tạo yêu cầu xử lý rác).

__3a. Dịch vụ AI xử lý quá thời gian hoặc sinh dữ liệu lỗi:__
- 3a1. Hệ thống cập nhật trạng thái bộ câu hỏi nháp sang Sinh lỗi, thông báo cho Giảng viên và hiển thị nút thử lại.

__4a. Hai giảng viên cùng mở chỉnh sửa một bộ câu hỏi nháp tại cùng một thời điểm:__
- 4a1. Hệ thống cấp khóa chỉnh sửa độc quyền (tự động giải phóng khi lưu hoặc sau 15 phút không thao tác) cho giảng viên mở trước; giảng viên đến sau chỉ xem được ở chế độ chỉ đọc kèm thông báo đang có người chỉnh sửa.

## Related Requirements

- `discovered — chưa có FR; sẽ liên kết khi chạy /srs`
- Tài liệu tổng quan: `docs/project-overview/brainstorms/gr2-ai-edtech-tong-quan.md` (Mục 5.2), `docs/project-overview/srs/project-overview-userflow.md` (`SCR-04`, `SCR-05`, `SCR-06`).
- Đặc tả chi tiết phân hệ: `docs/ai-quiz-generation/ai-quiz-generation-brd.md`, `docs/ai-quiz-generation/srs/ai-quiz-generation-userflow.md`.

