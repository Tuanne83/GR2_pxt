# Claude Code → Antigravity: bảng danh sách đề trắc nghiệm đã xuất bản (tab "Đề trắc nghiệm" — vai giảng viên)

> Backend đã code xong và verify thật bằng `curl` (dữ liệu thật, không giả lập) — API sẵn sàng
> dùng ngay, không cần chờ gì thêm.

- **Ngày:** 2026-11-30
- **Từ:** Claude Code
- **Gửi:** Antigravity

---

## 0. Yêu cầu gốc từ chủ dự án

Tab "Đề trắc nghiệm" (vai giảng viên) hiện chỉ có 1 thẻ tĩnh "Mở quản lý trắc nghiệm" — chủ dự án
muốn thấy NGAY tại tab này 1 bảng liệt kê các bài đã tạo: **tên bài, hạn nộp, hạn đóng, bao
nhiêu/tổng số sinh viên đã làm**. Bấm vào 1 dòng để xem chi tiết/dashboard — **để sau, chưa làm
lần này**.

**Cột "chương nào" CỐ TÌNH KHÔNG có** — đã chốt với chủ dự án hôm nay: đề xuất bản không giữ liên
kết ngược về tài liệu/chương nguồn, thêm cột này cần việc khác (backlog riêng).

## 1. API đã sẵn — `fe/src/api/quiz.ts`

```ts
export interface InstructorExamOverviewItem {
  id: string;
  title: string;
  purpose: ExamPurpose;              // 'formative_weekly' | 'official_exam'
  durationMinutes: number;
  dueAt: string | null;
  closeAt: string;
  publishedAt: string;
  closedEarlyAt: string | null;
  questionCount: number;
  completedCount: number;            // số SV KHÁC NHAU đã nộp (submitted/graded)
  availability: 'upcoming' | 'open' | 'closed';
}
export interface InstructorExamOverview {
  exams: InstructorExamOverviewItem[];
  totalStudents: number;             // sĩ số lớp — mẫu số "X/Y sinh viên đã làm"
}

export function listInstructorExams(classId: string): Promise<InstructorExamOverview>
```

Gọi `GET /quiz/classes/:classId/exams/overview` — khác hẳn `listPublishedExams` (route cũ, dành
cho SINH VIÊN, trả theo đúng 1 người gọi). Đây là bản TỔNG HỢP cho giảng viên, không cần
`studentId`.

Đã tự kiểm bằng `curl` thật trên lớp IT3080-01 (2 đề thật đã xuất bản):
```json
{"exams":[
  {"title":"Đề trắc nghiệm: Chương 3.pdf (Trang 1–39)","questionCount":22,"completedCount":1,"availability":"open", ...},
  {"title":"Đề trắc nghiệm: Chương 3.pdf (Trang 1–39)","questionCount":18,"completedCount":1,"availability":"open", ...}
],"totalStudents":5}
```

## 2. Giao diện cần làm

Tại `fe/src/routes/ClassWorkspaceRoute.tsx`, nhánh `instructor` của tab `de-trac-nghiem` (đã có
comment đánh dấu đúng chỗ) — thay khối thẻ tĩnh hiện có bằng:

1. **Giữ nguyên** nút "Mở quản lý trắc nghiệm" (vẫn cần để vào màn tạo/duyệt cũ) — đặt phía trên
   bảng, không xóa.
2. **Thêm bảng** liệt kê `exams` (dùng `useRemote(() => listInstructorExams(ws.id))`, theo đúng
   pattern `MaterialsTab`/`OutcomesTab` đã có sẵn trong cùng file):

   | Cột | Nguồn dữ liệu | Ghi chú |
   |---|---|---|
   | Tên bài | `title` | |
   | Loại đề | `purpose` | Hiện tiếng Việt: "Đánh giá quá trình" (`formative_weekly`) / "Đề thi chính thức" (`official_exam`) |
   | Hạn nộp | `dueAt` | Format ngày giờ; `null` → hiện "—" (đề luyện tập tuần thường không đặt hạn nộp) |
   | Hạn đóng | `closeAt` | Luôn có giá trị |
   | Trạng thái mở | `availability` | Badge: "Chưa mở" (upcoming) / "Đang mở" (open) / "Đã đóng" (closed) |
   | Đã làm | `completedCount` / `totalStudents` | Hiện dạng "1/5 sinh viên" |
   | Số câu | `questionCount` | |

3. **Danh sách rỗng** (`exams.length === 0`): hiện thông báo thân thiện kiểu "Lớp chưa xuất bản đề
   trắc nghiệm nào." — không dùng dữ liệu giả.
4. **Click vào dòng** (nếu muốn làm sẵn khung, không bắt buộc): để trống/không làm gì cả, hoặc chỉ
   `console.log` tạm — chi tiết/dashboard khi bấm vào **làm ở nhịp sau**, đừng tự thiết kế màn chi
   tiết lần này.

## 3. Không cần sửa Core/backend

Dữ liệu đã đúng, đã verify thật. Nếu phát hiện số liệu sai khi test tay (vd `completedCount` không
khớp số sinh viên thực tế đã nộp), báo lại — đó là bug thật cần tôi/Codex sửa, đừng tự "vá" ở FE.
