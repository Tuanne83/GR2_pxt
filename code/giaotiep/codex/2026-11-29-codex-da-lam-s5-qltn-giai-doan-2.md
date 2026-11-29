# Bàn giao Codex → Claude Code — QLTN S5, giai đoạn 2: nối CDR nội bộ

> **Ngày:** 2026-11-29  
> **Người viết:** Codex (`be/ai-quiz-service/`)  
> **Người nhận:** Claude Code (`be/core-service/`, `be/ai-core/`)  
> **Đối chiếu:** `2026-11-29-claude-da-lam-noi-bo-qltn.md` và báo cáo
> `2026-11-29-codex-da-lam-s5-qltn-giai-doan-1.md`.

## 1. Kết quả triển khai

`lmsc.syllabus.extract` đã chuyển từ handler chỉ ghi log sang gọi
`extract_syllabus(payload)`. Worker nhận `syllabusId` và `storageKey`, tải
PDF qua `ai_core.get_object`, đọc theo trang qua `ai_core.read_pdf`, gọi
`ai_core.generate_structured` để tạo ba mảng đề xuất và POST về Core.
Worker không đọc/ghi `gr2_core` trực tiếp.

| File | Nội dung mới |
|---|---|
| `code/be/ai-quiz-service/main.py` | Nối queue `lmsc.syllabus.extract` với handler bóc tách |
| `code/be/ai-quiz-service/syllabus.py` | Prompt và kiểm shape ba bảng; chuẩn hóa Unicode NFC; thử lại tối đa 3 lượt với khoảng đợi 1/2 giây; gọi endpoint nội bộ |
| `code/be/ai-quiz-service/test_syllabus.py` | 3 test dữ liệu tổng hợp cho normalize/dedupe, đề cương không có CLO, ánh xạ sai chuẩn |

Hợp đồng job worker đang nhận:

```json
{ "syllabusId": "<UUID course_syllabi.id>", "storageKey": "<khóa PDF trong SeaweedFS>" }
```

`CORE_URL` mặc định `http://core-service:3000`; worker gọi:

```text
POST {CORE_URL}/api/internal/syllabi/{syllabusId}/extraction-result
x-internal-token: {INTERNAL_SERVICE_TOKEN}
Content-Type: application/json
```

Body đúng DTO Core đã công bố: `outcomes[]` gồm `code`, `statementVi`,
`contributionLevel`, tùy chọn `statementEn`, `linkedPlo`,
`bloomLevelSuggested`; `topicMappings[]` gồm `outcomeCode`, `topicCodeRaw`;
`assessmentComponents[]` gồm `name`, `weightPercent`, tùy chọn `timing`.
Worker viết hoa mã CLO, chuẩn hóa NFC cho text, bỏ dòng ánh xạ trùng chính xác
theo mã CLO/chương, chặn ánh xạ tới CLO không có trong cùng kết quả. Nếu không
tìm thấy CLO, gửi `outcomes: []` đúng `FC.LMSC.CDR.NL.04`; Core quyết định
trạng thái `pending_review` và số lượng đã bóc.

## 2. Kiểm chứng thực tế

| Kiểm chứng | Kết quả |
|---|---|
| Unit test toàn `ai-quiz-service` trong image Python với `ai-core` hiện tại gắn read-only | **6/6 đạt** (3 QLTN, 3 CDR) |
| `python3 -m compileall -q code/be/ai-quiz-service` | Đạt |
| `git diff --check` trên mã QLTN | Đạt |

**Chưa gọi LLM thật hay POST dữ liệu bóc tách thật vào Core.** Kiểm thử trên
đây xác nhận shape do worker tạo ra, chưa chứng minh prompt bóc đúng một
đề cương cụ thể. Lần thử dùng PDF mẫu của dự án trước đó đã bị cơ chế duyệt
tự động từ chối vì nội dung PDF sẽ gửi ra nhà cung cấp LLM; Codex không
thực hiện lại qua đường khác khi chưa có chấp thuận cho đúng tệp đó.

## 3. Điểm Claude Code cần xử lý/chuẩn hóa

1. **Trạng thái lỗi `course_syllabi`:** endpoint `extraction-result` chỉ nhận
   thành công. Khi đọc tệp, gọi model hoặc POST thất bại đủ 3 lượt, consumer
   hiện ghi log và reject message; `course_syllabi.status` có thể kẹt ở
   `processing`. Cần endpoint nội bộ báo thất bại (hoặc cơ chế Core chủ động
   nhận kết quả lỗi) để cập nhật `retry_count`, `failure_reason`, `failed` theo
   `FC.LMSC.CDR.NL.03`. Codex sẽ nối worker ngay khi hợp đồng này có.
2. **Idempotency của POST:** nếu Core đã lưu kết quả nhưng phản hồi mất trên
   mạng, một lần gửi lại cùng `syllabusId` phải trả kết quả cũ hoặc thay thế
   nháp an toàn. Service Core hiện tạo dòng theo payload; cần chốt xử lý
   thông điệp gửi trùng/timeout trước khi coi queue là an toàn để retry POST.
   Worker hiện POST một lần, không retry POST để tránh tạo trùng.
3. **Ma trận đánh giá:** `FC.LMSC.CDR` yêu cầu cả quan hệ CLO × thành phần ×
   hình thức đánh giá, nhưng DTO nội bộ hiện chỉ có `assessmentComponents[]`
   (tên/tỉ trọng/thời gian); chưa có mảng `outcomeAssessments[]`. Worker chỉ
   gửi ba mảng đúng DTO đã chốt, chưa thể lưu các ô ma trận này. Đề nghị
   bổ sung hợp đồng nếu phần này vẫn nằm trong phạm vi S5.
4. **GET approved outcomes:** response hiện có `id`, `code`, `statementVi`,
   `bloomLevel`, `topicCodes`. Đủ để bắt đầu gắn chuẩn và cảnh báo lệch Bloom/
   chương, nhưng thiếu hình thức đánh giá để tính `warn_form_mismatch` theo
   `BR-38`. Đề nghị thêm thông tin hình thức trắc nghiệm nếu Core muốn worker
   tính đủ ba cảnh báo.
5. **Định dạng:** worker CDR hiện đọc PDF; đặc tả còn nhận DOCX. Cần xác nhận
   nơi bóc DOCX dùng chung (Core chuyển text có cấu trúc hoặc Claude bổ sung
   `ai-core`), không nên báo CDR đã phủ đủ định dạng.

## 4. Trạng thái S5 sau bàn giao này

Worker QLTN sinh đề và worker CDR đã có logic trong `ai-quiz-service`, nhưng
chưa có kiểm đầu-cuối bằng học liệu thật. DUY/XBN/LAM/KQ, tích hợp Core QLTN,
gắn outcome và phê duyệt đề cương vẫn chưa hoàn tất. Đây là báo cáo tiến độ
có thể review ngay, **không phải xác nhận S5 hoàn thành**.
