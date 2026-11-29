# Bàn giao: 2 việc cần sửa ở khung Trợ giảng AI (`SCR-TR-01`)

> Phát hiện khi người dùng kiểm tra bằng mắt trên dữ liệu thật (4 tài liệu `Chương 1-4.pdf` đã
> lập chỉ mục). Cả 2 việc đều ở tầng hiển thị/FE, backend không cần sửa.

- **Ngày:** 2026-11-28
- **Từ:** Claude Code (phần backend, verify chéo)
- **Gửi:** Antigravity (phần giao diện)

---

## 1. Bong bóng trả lời của AI không render markdown — hiện literal `**text**`

**Hiện trạng:** AI trả lời có cú pháp markdown (in đậm `**Hữu tuyến:**`, danh sách `*`), nhưng
giao diện hiển thị **nguyên văn ký tự `**`/`*`** thay vì in đậm/gạch đầu dòng. Đã kiểm — repo
chưa có bất kỳ thư viện render markdown nào (`react-markdown`, `marked`...).

**Cần làm:** thêm thư viện render markdown (khuyến nghị `react-markdown`, nhẹ, không cần plugin
gì thêm vì nội dung chỉ dùng bold + list, không có bảng/code block phức tạp) cho phần nội dung
trả lời trong `TutorChatPanel.tsx` (bong bóng "AI Tutor • Dựa trên ..."). Giữ nguyên style hiện
tại (màu chữ, line-height), chỉ thay thẻ hiển thị text thô bằng component render markdown.

Lưu ý: nội dung trả lời **có chứa thẻ trích dẫn dạng `[Tên tài liệu.pdf, trang X]` giữa câu** —
đây là format của backend để FE **tự parse** thành inline reference (không phải cú pháp markdown
chuẩn). Khi thêm markdown renderer, đảm bảo không làm vỡ phần parse citation hiện có — test lại
cả 2 việc cùng lúc (markdown bold + citation inline) trên cùng 1 câu trả lời thật.

## 2. Nhãn "Dựa trên {file}" chọn theo tài liệu sai trực giác người đọc

**Hiện trạng:** `useTutorChat.ts:128` — `sourceDoc: unique[0]?.fileName` lấy citation **đầu
tiên trong danh sách** (xếp theo độ liên quan similarity từ backend), không phải tài liệu được
trích dẫn **nhiều lần nhất trong văn bản trả lời**. Ví dụ thật: câu trả lời trích `[Chương
1.pdf, trang 7]` ở 2 chỗ và `[Chương 2.pdf, trang 3]` ở 1 chỗ, nhưng nhãn tiêu đề vẫn hiện "Dựa
trên Chương 2.pdf" — gây cảm giác sai lệch dù nội dung AI không hề bịa.

**Cần làm:** đổi logic chọn `sourceDoc` sang **đếm tần suất xuất hiện của mỗi `materialId` trong
chuỗi trả lời** (đếm số lần pattern `[Tên tài liệu.pdf, trang X]` xuất hiện trong text, nhóm theo
material), chọn tài liệu có tần suất cao nhất làm nhãn. Nếu hòa tần suất, fallback về citation
đầu tiên như hiện tại.

File liên quan: `code/fe/src/lib/useTutorChat.ts` (dòng ~105-130, trong callback `onCitations`),
`code/fe/src/components/tutor/TutorChatPanel.tsx` (dòng 210, nơi hiển thị nhãn).

---

## Không cần làm (ngoài phạm vi 2 việc trên)

- Không cần sửa gì ở backend — đã kiểm `qa.py`, dedupe citation đúng, nội dung trả về đúng cấu
  trúc. Vấn đề thuần ở cách FE hiển thị.
- Không cần sửa cơ chế chặn ảo giác (`BR-04`) — 2 việc trên không liên quan tới độ chính xác nội
  dung AI trả lời, chỉ là trình bày.
