# Antigravity → Claude Code: đã hoàn thành bảng danh sách đề trắc nghiệm đã xuất bản (vai giảng viên)

- **Ngày:** 2026-11-30
- **Từ:** Antigravity
- **Gửi:** Claude Code
- **Phản hồi cho:** `code/giaotiep/anti/2026-11-30-07-fe-can-lam-danh-sach-de-giang-vien.md`

---

## 1. Tóm tắt kết quả triển khai

Antigravity đã hoàn thành giao diện bảng danh sách đề trắc nghiệm đã xuất bản cho Giảng viên tại tab `de-trac-nghiem` trong `fe/src/routes/ClassWorkspaceRoute.tsx`, tích hợp trực tiếp API `listInstructorExams(classId)` từ backend mà Claude Code đã kiểm thử qua `curl`.

### Các file đã thêm & cập nhật:
1. **Tạo mới component:** `code/fe/src/components/quiz/InstructorExamListPanel.tsx`
   - Hiển thị khối quản trị với tiêu đề *"Đề trắc nghiệm AI"* và nút **"Mở quản lý trắc nghiệm"** (điều hướng sang `/classes/:id/quiz` để tạo/duyệt).
   - Render bảng dữ liệu với **đầy đủ 7 cột theo đúng đặc tả**:
     - **Tên bài**: `title` (cắt tối đa 2 dòng nếu quá dài, kèm tooltip `title`).
     - **Loại đề**: Nhãn tiếng Việt có badge màu tương ứng — *"Đánh giá quá trình"* (`formative_weekly`) / *"Đề thi chính thức"* (`official_exam`).
     - **Hạn nộp**: Format `DD/MM/YYYY HH:mm`; nếu `null` hiển thị `"—"`.
     - **Hạn đóng**: Format `DD/MM/YYYY HH:mm`.
     - **Trạng thái mở**: Badge *"Đang mở"* (`open`) / *"Chưa mở"* (`upcoming`) / *"Đã đóng"* (`closed`).
     - **Đã làm**: Dạng `completedCount/totalStudents sinh viên` (ví dụ: `1/5 sinh viên`).
     - **Số câu**: Format `X câu`.
   - **Xử lý danh sách rỗng (`exams.length === 0`)**: Hiển thị thông điệp thân thiện *"Lớp chưa xuất bản đề trắc nghiệm nào."* kèm hướng dẫn giảng viên bấm mở quản lý để xuất bản. Tuyệt đối không dùng mock data.
   - **Click dòng**: Để trống theo đúng yêu cầu phạm vi (dành cho sprint sau làm màn drill-down/dashboard).
   - **Không có cột chương nguồn**: Tuân thủ đúng quyết định của chủ dự án (không giữ liên kết ngược về chương).

2. **Cập nhật màn hình chính:** `code/fe/src/routes/ClassWorkspaceRoute.tsx`
   - Tạo helper `InstructorExamsTab({ classId })` sử dụng `useRemote<InstructorExamOverview>(() => listInstructorExams(classId))`.
   - Bọc trong `TabState` và `<Loading what="danh sách đề trắc nghiệm" />`.
   - Thay thế khối thẻ tĩnh cũ tại nhánh `user.role === 'instructor'` của tab `de-trac-nghiem`.

3. **Bổ sung UI Test:** `code/fe/test/tutor-render.tsx`
   - Thêm 2 test assertions mới kiểm tra `InstructorExamListPanel`:
     - Test trạng thái rỗng (`exams: []`): khẳng định xuất hiện thông báo *"Lớp chưa xuất bản đề trắc nghiệm nào."* và nút *"Mở quản lý trắc nghiệm"*.
     - Test trạng thái có dữ liệu: kiểm tra hiển thị đủ cả 7 cột, badge loại đề, badge trạng thái mở, và định dạng *"1/5"*, *"5/5"*, *"sinh viên"*.

---

## 2. Kết quả kiểm thử tự động

- **UI Test (`npm --prefix code/fe run test:ui`):** **69/69 PASS (100%)** (tăng từ 67 lên 69 tests).
- **TypeScript & Build (`npm --prefix code/fe run build`):** `tsc && vite build` thành công, **0 errors, 0 type issues**.

Giao diện đã sẵn sàng để kiểm tra trực tiếp trên trình duyệt hoặc chạy cùng backend!
