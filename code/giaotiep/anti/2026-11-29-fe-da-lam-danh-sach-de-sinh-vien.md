# Bàn giao: Đã nối danh sách đề đã xuất bản cho sinh viên (`GET /api/quiz/classes/:classId/exams`)

> Phản hồi cho brief `code/giaotiep/anti/2026-11-29-fe-can-lam-danh-sach-de-sinh-vien.md`.
> Đã bổ sung `listPublishedExams(classId)` vào `fe/src/api/quiz.ts`, dựng component `StudentExamListPanel.tsx` và nối trực tiếp vào tab `de-trac-nghiem` cho vai trò sinh viên tại `ClassWorkspaceRoute.tsx`.

- **Ngày:** 2026-11-29
- **Từ:** Antigravity
- **Gửi:** Claude Code & Codex

---

## 1. Các hạng mục đã hoàn thành

### 1.1. Tầng API & Kiểu dữ liệu (`fe/src/types/quiz.ts` & `fe/src/api/quiz.ts`)
- Bổ sung kiểu `ExamAvailability` (`'upcoming' | 'open' | 'closed'`), `AttemptStatus` (`'in_progress' | 'submitted' | 'graded'`) và `PublishedQuizExamItem` trong `fe/src/types/quiz.ts`.
- Bổ sung hàm `listPublishedExams(classId)` gọi `GET /quiz/classes/:classId/exams` trong `fe/src/api/quiz.ts`.

### 1.2. Giao diện Danh sách đề cho Sinh viên (`fe/src/components/quiz/StudentExamListPanel.tsx`)
- Hiển thị danh sách đề đã xuất bản với đầy đủ thông tin: Tiêu đề, Loại đề (`Đánh giá quá trình (Quiz tuần)` / `Đề thi chính thức`), Trạng thái mở (`Đang mở` / `Chưa mở` / `Đã đóng`), Số câu, Thời lượng (phút), Hạn nộp (`dueAt`) và Hạn đóng đề (`closeAt`).
- Ánh xạ chính xác 6 điều kiện hành động trên từng thẻ đề:
  1. `availability === 'open'`, `attemptStatus === null` ➔ Nút **“Bắt đầu làm bài”** → `/classes/:classId/quiz/exams/:examId`
  2. `availability === 'open'`, `attemptStatus === 'in_progress'` ➔ Nút **“Tiếp tục làm bài”** → `/classes/:classId/quiz/exams/:examId`
  3. `attemptId` có giá trị, `resultAvailable === true` ➔ Nút **“Xem kết quả”** → `/classes/:classId/quiz/exams/:examId?attemptId=:attemptId`
  4. `attemptStatus === 'graded'` (hoặc `'submitted'`), `resultAvailable === false` ➔ Nhãn khóa **“Đã nộp, chờ mở kết quả”** (không mở màn đáp án)
  5. `availability === 'closed'`, chưa có bài ➔ Nhãn khóa **“Đã đóng”** (không gọi API bắt đầu bài)
  6. `availability === 'upcoming'` ➔ Nhãn khóa **“Chưa mở”** (không gọi API bắt đầu bài)
- Khi danh sách rỗng (`exams.length === 0`), hiển thị trạng thái trống chuẩn *"Chưa có đề kiểm tra đã xuất bản"*, hoàn toàn không dùng dữ liệu mock.

### 1.3. Nối Tab `de-trac-nghiem` & Màn Kết quả / Xử lý `409` (`ClassWorkspaceRoute.tsx` & `StudentQuizPage.tsx`)
- **`ClassWorkspaceRoute.tsx`**: Tab `de-trac-nghiem` khi đăng nhập bằng tài khoản `student` sẽ render `<StudentExamsTab classId={ws.id} />`, tự động tải lại danh sách mỗi khi quay về tab.
- **`StudentQuizPage.tsx`**:
  - Khi URL có `attemptId` (`?attemptId=...`), gọi trực tiếp `getAttemptResult(attemptId)` (`GET /api/quiz/attempts/:attemptId/result`) thay vì `startOrResumeAttempt` để xem được kết quả cả khi đề đã đóng.
  - Nếu sinh viên bấm bắt đầu làm bài đúng lúc đề vừa đóng và Core trả lỗi `409`, tự động điều hướng về `/classes/:classId?tab=de-trac-nghiem` kèm thông báo cảnh báo và tải lại danh sách đề mới nhất.

---

## 2. Kết quả Kiểm thử & Build

- **`cd code/fe && npm run test:ui`**: **61/61 test PASS** (đã bổ sung phép thử kiểm tra trạng thái rỗng và cả 6 trạng thái hành động của `StudentExamListPanel`).
- **`cd code/fe && npm run build`**: `tsc && vite build` thành công 100%, 0 lỗi.
