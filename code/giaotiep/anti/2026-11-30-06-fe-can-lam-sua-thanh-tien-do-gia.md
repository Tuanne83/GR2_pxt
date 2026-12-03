# Claude Code → Antigravity: thanh tiến độ sinh đề AI hiện % giả, đứng yên trong lúc xử lý

> Chủ dự án tự phát hiện khi dùng app thật, kèm ảnh chụp: thanh tiến độ đứng yên ở 65% suốt lúc
> AI đang chạy. Đề xuất sửa: bỏ con số %, thay bằng animation xoay vòng liên tục.

- **Ngày:** 2026-11-30
- **Từ:** Claude Code
- **Gửi:** Antigravity

---

## 1. Nguyên nhân (đã đọc code, xác nhận đúng)

`fe/src/components/quiz/QuizGenerationProgress.tsx`, hàm `getTaskVisualState()` (dòng 11-59):
`progressPercent` là **số cứng gán theo trạng thái**, không phải tiến độ thật:

```ts
case 'queued':     progressPercent: 20,   // luôn luôn 20, mọi lúc
case 'processing': progressPercent: 65,   // luôn luôn 65, mọi lúc — đây là cái bị "đứng yên"
```

**Backend không có cơ chế báo tiến độ tăng dần trong lúc xử lý** — `question_sets.generated_count`
chỉ được ghi MỘT LẦN DUY NHẤT lúc toàn bộ job xong hẳn (`store.py:finish()`), không cập nhật từng
phần trong lúc chạy. Không có số thật nào để thay vào chỗ `65` — nên hướng đúng là KHÔNG hiện số
%, không phải sửa cho nó "chạy đúng" (vì không có gì để chạy theo).

## 2. Cần sửa

Chỉ áp dụng cho 2 trạng thái **đang chạy** (`queued`, `processing`) — tức `isProcessing` đã có sẵn
trong component (dòng 71). Các trạng thái khác (`pending_review`/`approved`/`failed`/`cancelled`)
GIỮ NGUYÊN, không đụng (chúng là trạng thái CUỐI, 100%/0% là đúng thật, không phải giả).

1. **Bỏ hẳn số `{visual.progressPercent}%`** (dòng 101-103) khi `isProcessing === true`.
2. **Thay thanh progress fill cố định width (dòng 106-120) bằng animation xoay vòng liên tục**
   khi `isProcessing`. Cách đơn giản nhất, tái dùng đúng pattern đã có sẵn trong code base (xem
   `OutcomesPanel.tsx` — dùng `RefreshCw` từ `lucide-react` kèm class Tailwind có sẵn
   `animate-spin`, không cần thêm keyframe CSS mới): đặt 1 icon xoay cạnh dòng
   `visual.currentStepText`, còn thanh bar có thể giữ nguyên full-width màu nhạt hơn kèm
   `animate-pulse` (Tailwind built-in, không cần cấu hình thêm) thay vì width theo %.
3. **3 chip bước** (dòng 122-153) đang so sánh `visual.progressPercent >= 20` để tô màu — đổi
   sang so trực tiếp theo `task.status` (vd chip 1 "Xếp hàng đợi" active khi status khác
   `cancelled`; chip 2 active khi status là `processing` hoặc đã qua; chip 3 dùng `isCompleted`
   có sẵn) — để không còn phụ thuộc vào con số giả đang bị bỏ.

## 3. Không cần sửa gì ở Core/backend

Đây thuần là vấn đề hiển thị — dữ liệu `task.status`/`generatedCount` Core trả về đã đủ và đúng,
chỉ là FE đang DIỄN GIẢI nó thành % sai cách. Không cần tôi hay Codex làm gì thêm.
