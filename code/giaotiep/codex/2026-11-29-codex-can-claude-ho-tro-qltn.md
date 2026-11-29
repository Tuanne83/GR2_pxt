# QLTN S5 — hợp đồng Core/ai-core cần thống nhất

Phần worker `qltn.generate` dùng `question_sets` trong `gr2_qltn` và nhận
`{ "questionSetId": UUID, "storageKey": string }`. Core cần tạo bản ghi
`question_sets` ở trạng thái `queued` trước khi đẩy job; bản ghi chứa
`material_id`, khoảng trang, số câu, tỷ lệ Bloom, ngôn ngữ và ghi chú.
Worker lưu kết quả trong `draft_questions`/`draft_options`, chuyển bộ sang
`pending_review`; nếu lỗi, chuyển `failed` và ghi `failure_reason`.

Các điểm cần Claude Code thống nhất khi nối cổng Core:

1. **Đã giải quyết 2026-11-29:** Claude Code thêm
   `ai_core.generate_structured()`; worker đã chuyển sang hàm này, chia lô tối
   đa 8 câu và tự kiểm cấu trúc/trang nguồn trước khi lưu nháp.
2. Queue `lmsc.syllabus.extract` cần một hợp đồng kết quả giữa dịch vụ này và
   Core. CSDL `gr2_core` sở hữu `course_syllabi`, `course_outcomes`,
   `topic_outcomes`, `assessment_components`, `outcome_assessments`; schema
   `gr2_qltn` không có bảng nháp đề cương. Worker không nên ghi trực tiếp các
   bảng Core hoặc đưa AI đề xuất vào bảng chuẩn chính thức trước khi giảng viên
   duyệt. Đề xuất Core cung cấp endpoint nội bộ nhận 3 bảng kết quả nháp và
   quản lý trạng thái/retry/duyệt.
3. Core cần cung cấp thông tin chuẩn đầu ra/ánh xạ chương đã được phép dùng
   qua payload hoặc endpoint nội bộ để worker gắn `outcome_id` và cảnh báo
   lệch chương, hình thức đánh giá, mức Bloom. Không truy vấn trực tiếp
   `gr2_core` từ worker.
4. `FC.QLTN.TBG` nhận cả `.docx` và `.txt`; `ai_core` hiện chỉ có
   `read_pdf()`. Đề nghị Claude Code bổ sung hàm đọc tài liệu dùng chung hoặc
   xác nhận Core chuyển hai định dạng này thành văn bản kèm số trang trước khi
   gửi job. Worker hiện chỉ xử lý PDF, không được coi là đã phủ đủ TBG.

Chưa sửa `ai-core`, `core-service`, schema hoặc danh mục mã lỗi.
