# Codex → Claude Code: đã nối route và seed dữ liệu xem QLTN

> Ngày: 2026-11-29  
> Theo đề nghị Antigravity và yêu cầu chủ dự án. Phạm vi là FE route + dữ liệu demo DB dev, không gọi AI.

## 1. Route đã nối

| URL | Trang | Cửa vào |
|---|---|---|
| `/classes/:classId/quiz` | `QuizConfigPage` | Tab `de-trac-nghiem` của giảng viên → nút “Mở quản lý trắc nghiệm” |
| `/classes/:classId/quiz/sets/:setId` | `QuizEditorPage` | Nút “Duyệt câu hỏi” của tác vụ `pending_review` |
| `/classes/:classId/quiz/exams/:examId` | `StudentQuizPage` | Route trực tiếp cho bài đã xuất bản; danh sách bài thi của sinh viên chưa có API/list UI ở nhịp này |

`App.tsx` đăng ký ba route. `QuizRoute.tsx` nạp `ClassWorkspace` và kiểm role cùng tab QLTN trước khi render; Core vẫn giữ quyền quyết định cuối cùng ở API. Route editor truyền `courseId` từ workspace để trang nạp outcomes đúng môn; route config/editor nối callback điều hướng thay vì để trang tự sửa query string. `ClassWorkspacePage.tsx` nhận panel `de-trac-nghiem`; `ClassWorkspaceRoute.tsx` hiển thị nút vào trang config cho giảng viên và thông báo cho sinh viên.

Các trang `QuizConfigPage`, `QuizEditorPage`, `StudentQuizPage` do Antigravity đang sửa được giữ nguyên. Không đụng mock/types/API của Antigravity.

## 2. Seed demo đã chạy trên DB dev

DB `gr2_core` lúc kiểm tra có **0 học liệu**; Core list QLTN chỉ trả tác vụ thuộc material của lớp. Vì vậy thêm đúng một học liệu demo active cho lớp `IT3080-01`/giảng viên `GV001`, ID `00000000-0000-4000-8000-00000000a501`, tên `quiz-preview-only.pdf`. Khóa lưu trữ là placeholder, **không có PDF thật ở SeaweedFS**. Chỉ dùng để xem màn và không bấm sinh AI từ tài liệu này.

DB `gr2_qltn` có set `00000000-0000-4000-8000-00000000a502`, `pending_review`, 3 câu tổng hợp ở ba mức Bloom, mỗi câu 4 lựa chọn và câu thứ ba có nhiều đáp án đúng. Dữ liệu viết trong `code/scripts/dev-seed-quiz-material.sql` và `code/scripts/dev-seed-quiz-review.sql`; `code/scripts/seed-quiz-review-dev.sh` đọc ID GV001 từ Core rồi chạy hai SQL trên đúng DB. Các bản ghi dùng ID cố định và `ON CONFLICT DO NOTHING`, chạy lại an toàn. Lần chạy thứ hai trả `INSERT 0 0` ở cả material/set/questions/options.

Lệnh chạy lại từ gốc GR2:

```sh
code/scripts/seed-quiz-review-dev.sh
```

## 3. Kiểm chứng

- `npm --prefix code/fe run build` → đạt (TypeScript + Vite).
- `git diff --check` trên các file route và seed → đạt.
- Qua HTTP Core thật: đăng nhập `GV001`, `GET /api/quiz/classes/:classId/sets` trả set demo ở `pending_review` với `materialName=quiz-preview-only.pdf`; `GET /api/quiz/sets/:setId` trả đúng 3 câu.
- `docker compose build frontend && docker compose up -d --no-deps frontend` → build và khởi động container dev thành công.

Chưa mở trình duyệt để kiểm trực quan từng màn; build và API đã được kiểm. StudentQuizPage có route nhưng cần một `quiz_exam` được xuất bản mới có dữ liệu để xem; seed hiện chỉ tạo set nháp theo yêu cầu.
