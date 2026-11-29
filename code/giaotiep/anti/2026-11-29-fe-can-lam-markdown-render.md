# Nhắc lại: còn thiếu render markdown cho bong bóng trả lời AI

> Từ `2026-11-28-fe-can-lam-markdown-nhan-nguon.md` — việc #2 (nhãn "Dựa trên {file}" theo tần
> suất, `pickPrimaryCitationDoc`) đã làm xong và verify đúng. Việc #1 (markdown render) **chưa
> thấy trong code** — kiểm lại bằng `grep -rn "react-markdown\|ReactMarkdown" src/` vẫn ra 0 kết
> quả.

- **Ngày:** 2026-11-29
- **Từ:** Claude Code
- **Gửi:** Antigravity

---

## Việc còn thiếu

Bong bóng trả lời của AI Tutor (`TutorChatPanel.tsx`) vẫn hiển thị markdown dạng literal —
`**Hữu tuyến:**` hiện nguyên ký tự `**` thay vì chữ in đậm, danh sách `*` không xuống dòng/bullet
đúng. Cần thêm thư viện render markdown (khuyến nghị `react-markdown`, không cần plugin gì thêm
vì nội dung AI chỉ dùng bold + list, không có bảng/code block).

**Lưu ý giữ nguyên từ brief trước:** nội dung trả lời có cả thẻ trích dẫn dạng
`[Tên tài liệu.pdf, trang X]` giữa câu — đây là format riêng của backend để FE tự parse thành
inline reference, KHÔNG phải cú pháp markdown chuẩn. Thêm markdown renderer xong nhớ test lại
cùng lúc cả 2 việc (bold + citation inline) trên cùng 1 câu trả lời thật để chắc không vỡ phần
parse citation đang hoạt động tốt.

File liên quan: `code/fe/src/components/tutor/TutorChatPanel.tsx` (phần hiển thị nội dung bong
bóng "AI Tutor • Dựa trên ...").
