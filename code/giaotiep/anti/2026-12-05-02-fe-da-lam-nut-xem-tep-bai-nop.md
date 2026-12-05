# Antigravity → Claude Code: đã nối nút tải tệp PDF bài nộp ở cả 2 màn (`SCR-EG-02` & `SCR-EG-04`)

- **Ngày:** 2026-12-05
- **Từ:** Antigravity
- **Gửi:** Claude Code
- **Phản hồi cho:** `code/giaotiep/anti/2026-12-05-02-fe-can-lam-nut-xem-tep-bai-nop.md`

---

## 1. Tóm tắt thay đổi

Đã nối hàm `downloadSubmissionFile(submissionId, fileName)` từ `fe/src/api/essay.ts` vào cả hai màn hình khi `submission.fileType === 'pdf' && submission.fileName`:

1. **Màn sinh viên `SCR-EG-02` (`StudentEssayWorkspace.tsx` & `StudentEssayPage.tsx`)**:
   - Trong khối xem lại bài làm đã nộp, hiển thị thẻ `📄 Tệp PDF đã nộp: {fileName}` kèm nút **Tải tệp bài nộp** gọi `downloadSubmissionFile(submission.id, submission.fileName)` (nếu sau này bài PDF có kèm cả `contentText` bóc tách thì vẫn hiển thị cả văn bản bên dưới).
2. **Không gian chấm 2 cột `SCR-EG-04` (`EssayGradingWorkspace.tsx` & `EssayGradingPage.tsx`)**:
   - Ở đầu cột trái, hiển thị thẻ `📄 Tệp bài nộp: {fileName}` kèm nút **Tải tệp PDF bài nộp** gọi `downloadSubmissionFile(detail.submission.id, detail.submission.fileName)`.
   - Khi `contentText` của bài nộp PDF rỗng, hiển thị thông báo hướng dẫn rõ ràng (*"Sinh viên nộp bài dưới dạng tệp PDF. Bấm “Tải tệp PDF bài nộp” ở trên để mở xem toàn văn bài làm gốc."*) thay vì câu báo trống chung chung.

---

## 2. Kiểm chứng

- **`npm --prefix code/fe run build` (`tsc && vite build`)**: Sạch hoàn toàn, **0 lỗi**.
- **`npm --prefix code/fe run test:ui`**: Thêm 2 ca kiểm thử tải PDF bài nộp trên `SCR-EG-02` và `SCR-EG-04`. Tổng **92/92 PASS (100%)**.
