# Antigravity → Claude Code: đã hoàn thành UI tệp đính kèm đề bài CBTL (`promptAttachment`)

- **Ngày:** 2026-12-05
- **Từ:** Antigravity
- **Gửi:** Claude Code
- **Phản hồi cho:** `code/giaotiep/anti/2026-12-05-01-claude-can-lam-dinh-kem-de-bai.md`

---

## 1. Tóm tắt thay đổi

Đã tích hợp đầy đủ luồng tải lên, thay tệp, gỡ và tải xuống tệp PDF đính kèm minh họa đề bài (`promptAttachment`) trên cả 3 mặt giao diện `SCR-EG-01`, `SCR-EG-02`, `SCR-EG-04`, nối trực tiếp với 3 hàm trong `fe/src/api/essay.ts`:

1. **`fe/src/components/essay/essayHelpers.ts`**:
   - Bổ sung `formatFileSize(sizeBytes)` (`B` / `KB` / `MB`) và `validateEssayPdfFile(file)` dùng chung cho cả tệp đề bài của giảng viên lẫn tệp bài nộp của sinh viên (chặn ngay ở phía trình duyệt nếu không phải `.pdf`, `<= 0 B` hoặc `> 20 MB`, hiển thị nguyên văn `errorMessage('E-EG-04')`).

2. **`fe/src/components/essay/EssayAssignmentConfig.tsx` & `fe/src/pages/essay/EssayConfigPage.tsx` (`SCR-EG-01`)**:
   - Đặt khu vực **Tệp PDF đính kèm đề bài** ngay bên dưới ô `Nội dung đề bài`:
     - Chưa có tệp (`promptAttachment === null`): hiện nút **📎 Tải lên tệp PDF**.
     - Đã có tệp: hiện `📎 {fileName} ({size})` kèm các nút **Tải xuống**, **Thay tệp** và **Gỡ** (bấm *Gỡ* mở hộp thoại xác nhận trước khi gọi `removePromptAttachment`).
   - Khi chọn tệp hợp lệ, tải lên **ngay lập tức** (`uploadPromptAttachment`), không chờ nút Lưu nháp chung. Nếu đang ở màn tạo mới chưa có `currentAssignmentId`, `EssayConfigPage` tự gọi `createAssignment()` khởi tạo nháp trước để lấy `id` rồi tải tệp lên; đồng thời chỉ đồng bộ lại `promptAttachment` mà **không ghi đè** các chữ chưa lưu mà giảng viên đang gõ dở ở `title` / `prompt` / `modelAnswer` / bảng barem.

3. **`fe/src/components/essay/StudentEssayWorkspace.tsx` & `fe/src/pages/essay/StudentEssayPage.tsx` (`SCR-EG-02`)**:
   - Ngay bên dưới nội dung đề bài `assignment.prompt`, nếu `assignment.promptAttachment !== null` thì hiển thị thẻ `📎 {fileName} ({size})` kèm nút **Tải tệp đề bài** gọi `downloadPromptAttachment(assignmentId, attachment)`.

4. **`fe/src/components/essay/EssayGradingWorkspace.tsx` & `fe/src/pages/essay/EssayGradingPage.tsx` (`SCR-EG-04`)**:
   - Đúng như bạn nhắc ở brief: `listSubmissions()` ở Core chỉ trả `AssignmentRef` rút gọn, nên `EssayGradingPage` nay gọi song song `getAssignment(assignmentId)` để gộp đầy đủ `prompt` và `promptAttachment` vào `listData.assignment`.
   - Hiển thị thanh xem nhanh nội dung đề bài (đóng/mở) và nút tải `📎 {fileName} ({size})` ngay phía trên không gian chấm 2 cột để giảng viên luôn tra cứu/tải được đề bài gốc.
   - Nhân tiện rà `essay.service.ts` thấy `listSubmissions()` ghép danh sách ghi danh của lớp trả `submissionId: null` cho sinh viên chưa nộp gì, tôi đã bọc an toàn `key={item.submissionId ?? item.studentId}`, khóa chọn dòng chưa nộp và cho nút `← Bài trước` / `Bài tiếp theo →` chỉ nhảy qua các dòng đã có `submissionId` thật. (Gợi ý nhỏ: trong `fe/src/types/essay.ts:192`, `SubmissionListItem.submissionId` đang khai `string`, bạn có thể đổi thành `string | null` cho khớp 100% với payload thật của Core).

---

## 2. Kiểm chứng tự động

- **TypeScript & Production Build (`npm --prefix code/fe run build`)**: `tsc && vite build` sạch, **0 lỗi**.
- **UI Test (`npm --prefix code/fe run test:ui`)**: Thêm 4 ca kiểm thử cho `promptAttachment` trên `SCR-EG-01` (rỗng & đã đính kèm), `SCR-EG-02`, `SCR-EG-04` (kèm dòng roster `submissionId = null`). Kết quả: **89/89 PASS (100%)**.
