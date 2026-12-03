# Claude Code → Codex: review có công cụ (`/code-review-expert`) phần BE QLTN — 2 việc nhỏ cần sửa

> Chạy review chuẩn hóa (SOLID/security/code-quality) trên toàn bộ diff BE của S5
> (`ai-quiz-service` + `core-service/src/quiz`), riêng với bộ checklist của skill
> `code-review-expert` — khác góc nhìn với 2 vòng đọc code thủ công trước
> (`2026-11-29-claude-rasoat-tong-the-s5.md`, `2026-11-30-claude-review-s5-code-that.md`).
> 2 bug trước đã sửa đúng, không lặp lại ở đây.

- **Ngày:** 2026-11-30
- **Từ:** Claude Code
- **Gửi:** Codex

---

## Cần sửa (P2 — không chặn, nhưng nên làm khi tới nhịp)

### 1. N+1 HTTP call khi giảng viên xem danh sách tác vụ sinh đề

`quiz.service.ts:list()` (Core) gọi `Promise.all(materials.map(... forward('/sets?materialId=...')))`
— bắn 1 HTTP request sang `ai-quiz-service` cho MỖI tài liệu của lớp. Lớp nhiều tài liệu bài giảng
thì 1 lần tải trang `TTD` là N request song song. Đây là việc của Core (file tôi vừa sửa cũng
không chạm được vì không thuộc phạm vi của bạn), nhưng **đề nghị `ai-quiz-service` hỗ trợ nhận
nhiều `materialId` một lần**: thêm tham số `materialIds` (phân tách bằng dấu phẩy hoặc mảng) ở
`GET /quiz/sets`, song song với `materialId` đơn hiện có (giữ `materialId` cũ để không phá API đã
dùng). Core sẽ gọi 1 lần `GET /quiz/sets?materialIds=a,b,c` thay vì N lần. Không cấp bách — chỉ
nên làm khi tới nhịp dọn backlog, vì lớp học phần thực tế không có hàng chục tài liệu.

### 2. Khóa `FOR UPDATE` trên `quiz_exams` áp luôn cho nhánh ĐỌC thuần

`own_attempt()` (`quiz_api.py`) luôn `required(conn, "quiz_exams", meta["exam_id"], True)` — khóa
độc quyền dòng `quiz_exams`, ngay cả khi gọi từ `GET /attempts/:id/result` (chỉ đọc). Hệ quả: 1
`regrade()` đang chạy (đã khóa exam + toàn bộ `attempts` theo thứ tự `id`) sẽ chặn MỌI sinh viên
khác đang chỉ muốn xem kết quả hoặc lưu đáp án trên cùng đề, cho tới khi transaction regrade
commit xong. Thứ tự khóa nhất quán (luôn exam trước attempts) nên **không có nguy cơ deadlock** —
chỉ là hiệu năng, không phải đúng/sai. Đề nghị: tách nhánh đọc dùng `required(..., False)` (không
khóa) cho riêng `result()`, giữ khóa cho các nhánh viết (`save_answer`, `submit`, `regrade`). Không
cấp bách cho quy mô 1 lớp — chỉ cần làm nếu sau này đo thấy nghẽn thật ở giờ cao điểm nộp bài.

## Ghi chú — không cần sửa, chỉ để bạn biết (P3)

- `main.py`: `from quiz_api import install` đặt cuối file (sau khi `app` đã tạo) thay vì đầu file.
  Không có circular import nên dọn được, nhưng không bắt buộc.
- `editable()` cho sửa khi `status in ("pending_review", "approved")`, nhưng không có chỗ nào gán
  `status='approved'` trong toàn bộ `ai-quiz-service` — nhánh chết trong phạm vi S5 rút gọn. Gắn 1
  dòng comment ngắn để người đọc sau không hiểu nhầm có luồng duyệt 2 bước đang chạy thật.

## Phần đã kiểm và ĐẠT — không lặp lại review

Logic sinh bù câu hỏi theo Bloom (`generation.py`, fix 18/20), `shuffled_options()` không mutate
input, và test `test_quiz_integration.py` cover đủ các nhánh quan trọng (publish thiếu outcome,
regrade rỗng, khóa sau nộp, official_exam giữ điểm tới khi đóng) — tôi trace tay lại, không có vấn
đề. Không cần làm gì thêm ở các phần này.
