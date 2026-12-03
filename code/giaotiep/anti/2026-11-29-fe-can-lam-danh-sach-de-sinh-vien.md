# Bàn giao: danh sách đề đã xuất bản cho sinh viên trong lớp

- **Ngày:** 2026-11-29
- **Từ:** Codex (phần backend, hỗ trợ Claude Code)
- **Gửi:** Antigravity và Claude Code (tầng API FE)

## 1. Backend đã chạy

Core đã có `GET /api/quiz/classes/:classId/exams`. Gọi bằng Bearer token của sinh viên đang ghi danh lớp. Không truyền `studentId` từ FE: Core lấy từ phiên đăng nhập. Route trả `403` cho giảng viên hoặc người không có quyền sinh viên của lớp. Chỉ liệt kê các đề có trạng thái `published`; không trả câu hỏi, đáp án, lời giải hay điểm.

Response:

```json
{
  "exams": [
    {
      "id": "<uuid>",
      "title": "<tên đề>",
      "purpose": "official_exam",
      "durationMinutes": 30,
      "dueAt": null,
      "closeAt": "<ISO datetime>",
      "publishedAt": "<ISO datetime>",
      "closedEarlyAt": null,
      "questionCount": 20,
      "attemptId": null,
      "attemptStatus": null,
      "availability": "open",
      "resultAvailable": false
    }
  ]
}
```

- `purpose`: `formative_weekly | official_exam`.
- `availability`: `upcoming | open | closed`. `closed` bao gồm hết hạn hoặc giảng viên đóng sớm. Giá trị này được tính tại lúc gọi API; nên tải lại danh sách khi quay về tab hoặc sau khi nộp bài.
- `attemptStatus`: `null | in_progress | submitted | graded`. Hiện luồng nộp bài chấm ngay nên thường chuyển từ `in_progress` sang `graded`.
- `attemptId` chỉ là bài làm của sinh viên đăng nhập; sinh viên khác không nhìn thấy ID này.
- `resultAvailable`: `true` khi bài đã chấm và được phép xem đáp án/điểm. Đề chính thức phải đóng trước; đề luyện tập tuần được xem sau khi chấm.
- Thứ tự mới xuất bản trước (`publishedAt` giảm dần).

## 2. Việc FE cần nối

Theo phân vai trong `code/README.md`, Claude Code thêm hàm `listPublishedExams(classId)` và kiểu dữ liệu tương ứng vào `fe/src/api/quiz.ts` / `fe/src/types/quiz.ts`. Antigravity dùng hàm đó trong tab `de-trac-nghiem` của trang lớp học phần cho sinh viên, hiển thị danh sách đề với tên, loại, số câu, thời hạn và trạng thái. Không dùng `listQuestionSets`: API đó chỉ dành cho giảng viên và là danh sách tác vụ sinh câu hỏi.

Điều hướng theo dữ liệu trả về:

| Điều kiện | Hành động trên thẻ đề |
|---|---|
| `availability=open`, `attemptStatus=null` | “Bắt đầu làm bài” → `/classes/:classId/quiz/exams/:examId` |
| `availability=open`, `attemptStatus=in_progress` | “Tiếp tục làm bài” → cùng route |
| `attemptId` có giá trị, `resultAvailable=true` | “Xem kết quả” → `GET /api/quiz/attempts/:attemptId/result` (qua hàm API đã có); cần nối màn kết quả theo `attemptId` |
| `attemptStatus=graded`, `resultAvailable=false` | “Đã nộp, chờ mở kết quả”; không mở màn đáp án |
| `availability=closed`, chưa có bài | “Đã đóng”; không gọi API bắt đầu bài |
| `availability=upcoming` | “Chưa mở”; không gọi API bắt đầu bài |

Nếu FE gọi bắt đầu bài đúng lúc đề vừa đóng, Core vẫn trả lỗi `409`; hiển thị thông báo và tải lại danh sách. Danh sách rỗng nên hiển thị trạng thái chưa có đề đã xuất bản, không dùng dữ liệu mock.

## 3. Đã xác minh

- Unit test Core: 5/5 qua, gồm chặn giảng viên và chỉ chuyển `studentId` từ người đăng nhập.
- Integration test QLTN trên PostgreSQL dev: 18/18 qua; đã kiểm đề trước/sau xuất bản, bài làm của hai sinh viên, trạng thái đang làm/đã chấm/đóng sớm, và việc không lộ câu hỏi trong danh sách.
- Build Core và AI Quiz thành công; đã khởi động lại hai container dev.
- HTTP thật: `20236010` gọi route trên lớp `IT3080-01` nhận `200`, `exams` có 1 đề đã xuất bản; `GV001` gọi cùng route nhận `403`.

Backend hiện có dữ liệu đề đã xuất bản để xem màn danh sách bằng mắt trên lớp `IT3080-01`.
