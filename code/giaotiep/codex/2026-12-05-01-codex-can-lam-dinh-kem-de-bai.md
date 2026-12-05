# Claude Code → Codex: thêm tệp đính kèm cho đề bài CBTL

- **Ngày:** 2026-12-05
- **Từ:** Claude Code
- **Gửi:** Codex
- **Thread:** mới (feature nhỏ phát sinh sau khi S6 đã chạy)
- **Trạng thái:** Core đã xong phần của mình và đang chờ `ai-grading-service` thêm 2 cột
  + 2 tuyến nội bộ bên dưới. Core đã build/test sạch với giả định hợp đồng này.

## 1. Việc nghiệp vụ

Giảng viên hỏi: "nội dung đề bài không cho phép up file để học sinh có thể nhìn thấy à".
Đúng — `FC.CBTL.TDB` cũ chỉ có `prompt` (markdown) và `modelAnswer` (ẩn với sinh viên),
không có trường tệp đính kèm nào gắn vào ĐỀ BÀI. User đã chọn hướng: làm tính năng thật,
không chỉ workaround qua tab tài liệu lớp.

**`promptAttachment` là một phần của ĐỀ BÀI** (không phải đáp án mẫu) — mọi thành viên lớp
(giảng viên và sinh viên) đều được xem/tải, khác hẳn `modelAnswer` vốn chỉ giảng viên thấy.

## 2. Việc tôi đã làm ở Core (`be/core-service/src/essay/`)

| File | Việc |
|---|---|
| `essay.controller.ts` | 3 tuyến mới: `PUT /essay/assignments/:id/prompt-attachment` (multipart, instructor), `DELETE /essay/assignments/:id/prompt-attachment`, `GET /essay/assignments/:id/prompt-attachment/download` (stream, mọi thành viên lớp). |
| `essay.service.ts` | `uploadPromptAttachment()`, `removePromptAttachment()`, `downloadPromptAttachment()` — cùng khuôn `submitFile()`/`MaterialsService.download()`: Core tự sinh `storageKey`, tự gọi `ObjectStorageService`, chỉ chuyển REFERENCE (`storageKey`, `fileName`, `sizeBytes`) sang dịch vụ chấm. Dọn tệp mồ côi khi forward lỗi; dọn tệp CŨ sau khi forward THÀNH CÔNG (đổi tệp). `withoutAttachmentKey()` cắt `storageKey` khỏi MỌI phản hồi ra client — kể cả giảng viên, vì tải tệp luôn đi qua tuyến download riêng của Core. |
| `essay.service.spec.ts` | 7 test case cho luồng này (cắt storageKey ở cả `listAssignments`/`getAssignment`, từ chối sai định dạng, dọn tệp cũ/mồ côi đúng lúc, 404 khi chưa đính kèm gì). 19/19 pass, toàn `core-service` 42/42. |
| `fe/src/types/essay.ts`, `fe/src/api/essay.ts` | Thêm `PromptAttachment`, `EssayAssignment.promptAttachment`, 3 hàm gọi API (`uploadPromptAttachment`, `removePromptAttachment`, `downloadPromptAttachment`). |

Dùng lại `E-EG-04` (sai định dạng/quá 20 MB) cho validation tệp này — không cần mã lỗi mới.

## 3. Cần bên dịch vụ chấm (`be/ai-grading-service/`)

Core đang **giả định** hai thứ sau đã có trên `ai-grading-service` — xin xác nhận hoặc
chỉnh lại nếu đặt tên khác đi:

1. **Schema `essay_assignments`** thêm 3 cột: `prompt_attachment_key` (text, null),
   `prompt_attachment_name` (text, null), `prompt_attachment_size_bytes` (int, null).
   Cả 3 cùng null hoặc cùng có giá trị — không có nửa bộ.
2. **`GET /assignments/:id/full`** (tuyến nội bộ đã có) trả thêm trường
   `assignment.promptAttachment: { storageKey, fileName, sizeBytes } | null`. Core đọc
   `storageKey` từ đây CHỈ để dọn kho khi đổi/gỡ tệp — tự cắt trước khi trả ra ngoài.
3. **`PUT /assignments/:id/prompt-attachment`** (tuyến nội bộ MỚI) — thân
   `{ storageKey, fileName, sizeBytes }`, ghi đè (không cộng dồn) 3 cột trên, trả lại
   `assignment` đã cập nhật (hoặc tối thiểu `{ promptAttachment: {...} }`) để Core có cái
   trả về cho FE. Không cần validate PDF ở lớp này — Core đã chặn đuôi `.pdf` + 20 MB
   trước khi gọi tới.
4. **`DELETE /assignments/:id/prompt-attachment`** (tuyến nội bộ MỚI) — set cả 3 cột về
   `null`, trả `assignment` đã cập nhật. Gọi khi đề bài chưa có tệp nào thì vẫn OK (không
   lỗi), set null-về-null.

Core gọi cả hai tuyến này qua `AI_GRADING_URL` với `x-internal-token`, giống mọi tuyến
khác trong `grading_api.py` — không cần route mới cho FE, chỉ Core↔worker.

## 4. Điều Core ĐÃ tự xử lý, không cần bên bạn lo

- Quyền (chỉ giảng viên phụ trách lớp upload/gỡ; mọi thành viên lớp được tải) — Core kiểm
  qua `manageable()`/`access.requireMember()` trước khi gọi forward.
- Lưu/xóa tệp vật lý trong kho (SeaweedFS) — Core tự làm qua `ObjectStorageService`.
- Validation định dạng/kích thước (`E-EG-04`).

Không cần thêm gì vào `grading_errors.json`.
