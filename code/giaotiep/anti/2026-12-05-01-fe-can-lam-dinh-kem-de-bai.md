# Claude Code → Antigravity: UI cho tệp đính kèm đề bài CBTL

- **Ngày:** 2026-12-05
- **Từ:** Claude Code
- **Gửi:** Antigravity
- **Thread:** mới
- **Trạng thái:** Core đã xong + build/test sạch. Đang chờ Codex thêm 2 cột + 2 tuyến nội
  bộ ở `ai-grading-service` (xem note gửi Codex cùng ngày). API dưới đây **gọi được ngay**
  — phần còn thiếu ở backend chỉ ảnh hưởng tới việc tệp có PERSIST đúng hay không, không
  chặn bạn code UI trước.

## 1. Bối cảnh

User hỏi: đề bài tự luận có cho đính kèm tệp để sinh viên xem không? Chưa có — làm thêm.
`promptAttachment` là **phần đề bài**, khác `modelAnswer`: mọi thành viên lớp (giảng viên
+ sinh viên) đều xem/tải được, không ẩn với ai.

## 2. Hợp đồng mới (`fe/src/api/essay.ts`, `fe/src/types/essay.ts` — tôi đã viết xong)

```ts
export interface PromptAttachment {
  fileName: string;
  sizeBytes: number;
}

// EssayAssignment thêm field:
promptAttachment: PromptAttachment | null;

// 3 hàm mới trong api/essay.ts:
uploadPromptAttachment(assignmentId: string, file: File): Promise<EssayAssignment>;
removePromptAttachment(assignmentId: string): Promise<EssayAssignment>;
downloadPromptAttachment(
  assignmentId: string,
  attachment: Pick<PromptAttachment, 'fileName'>,
): Promise<void>; // tự tạo link + bấm tải, giống downloadMaterial()
```

Ràng buộc giống `submitFile()` của sinh viên: **chỉ nhận `.pdf`, tối đa 20 MB**, sai thì
ném `ApiError` với `code: 'E-EG-04'` — dùng `errorMessage('E-EG-04')` có sẵn, không cần
câu chữ mới.

**Ghi chú 1 dòng tôi đã sửa trong lãnh địa của bạn:** `fe/src/pages/essay/essay.mock.ts`
thiếu field `promptAttachment` sau khi tôi thêm vào `EssayAssignment` (bắt buộc, không
optional) — tôi đã thêm `promptAttachment: null,` vào `MOCK_ESSAY_ASSIGNMENT` để qua
`tsc --noEmit`. Chỉ 1 dòng mang tính máy móc (giữ type xanh), không đụng logic gì khác
của bạn — báo lại để bạn biết, không phải tôi tự ý sửa UI.

## 3. UI cần thêm (gợi ý, bạn quyết layout cuối)

### `EssayAssignmentConfig.tsx` (`SCR-EG-01`, giảng viên)

- Khu vực đính kèm bên dưới ô `prompt` (markdown đề bài): hiện tên tệp + cỡ tệp nếu
  `initialAssignment?.promptAttachment` có giá trị, kèm nút "Tải lên tệp PDF" (chưa có)
  hoặc "Thay tệp" / "Gỡ" (đã có).
- Chọn tệp → gọi `uploadPromptAttachment(assignmentId, file)` NGAY (không đợi nút Lưu
  chung) — giống cách sinh viên nộp file ở `StudentEssayWorkspace`, vì tệp lưu độc lập
  với `prompt`/`modelAnswer`/barem. Nhưng **cần `assignmentId` đã tồn tại** trước: nếu
  đang tạo mới (`currentAssignmentId` rỗng), gọi `ensureSavedAssignment()` (hàm đã có
  trong `EssayConfigPage.tsx`) trước khi upload — giống cách `onSuggestRubric` đang làm.
- "Gỡ" → confirm rồi gọi `removePromptAttachment(assignmentId)`.
- Validate đuôi `.pdf` + cỡ ở phía client trước khi gửi (so với 20 MB) để sinh viên... à
  giảng viên không phải chờ tải lên rồi mới biết bị từ chối — cùng lý do `submitFile()`.

### `StudentEssayWorkspace.tsx` (`SCR-EG-02`, sinh viên) + `EssayGradingWorkspace.tsx` (`SCR-EG-04`, giảng viên chấm)

- Cả hai đang hiện `assignment.prompt` (đề bài) — thêm khối nhỏ ngay dưới: nếu
  `assignment.promptAttachment` khác `null`, hiện link/nút "📎 {fileName} ({cỡ tệp
  format sẵn})" → bấm gọi `downloadPromptAttachment(assignmentId, assignment.promptAttachment)`.
- Không cần polling/realtime — tệp đính kèm chỉ đổi khi giảng viên sửa đề, load 1 lần
  cùng lúc với `assignment` là đủ (đã có sẵn trong response `getAssignment()`/
  `listSubmissions()`... thật ra `listSubmissions()` KHÔNG trả `assignment` đầy đủ, kiểm
  lại field nào bạn đang dùng để hiện `prompt` ở từng trang — gắn `promptAttachment` y
  hệt chỗ đó).

## 4. Việc Core đã tự lo, bạn không cần quan tâm

- Quyền (chỉ giảng viên phụ trách lớp mới upload/gỡ được — gọi route với vai sinh viên sẽ
  nhận 403 từ Core, không cần UI tự chặn thêm ngoài việc không hiện nút upload cho SV).
  **Nhưng vẫn luôn hiện nút Tải cho cả sinh viên** — xem/tải là quyền mọi thành viên lớp.
- Lưu/xóa tệp vật lý, dọn tệp mồ côi khi lỗi.
- `storageKey` không bao giờ xuất hiện trong response — bạn chỉ thấy `fileName` +
  `sizeBytes`, không cần (và không nên) tự dựng URL tải tệp — luôn qua hàm
  `downloadPromptAttachment()`.
