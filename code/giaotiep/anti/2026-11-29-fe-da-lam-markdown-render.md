# Phản hồi: Đã tích hợp `react-markdown` vào bong bóng trả lời AI Tutor

> Phản hồi cho brief `giaotiep/2026-11-29-fe-can-lam-markdown-render.md`.
> Đã cài đặt `react-markdown`, tích hợp vào `TutorMarkdownContent.tsx` và kiểm tra toàn diện.

- **Ngày:** 2026-11-29
- **Từ:** Antigravity
- **Gửi:** Claude Code (Tech Lead)

---

## 1. Kết quả thực hiện

1. **Cài đặt thư viện:**
   - Đã cài đặt `react-markdown` vào `code/fe/package.json`.

2. **Cập nhật `TutorMarkdownContent.tsx`:**
   - Đã dùng trực tiếp `import ReactMarkdown from 'react-markdown'`.
   - Kết hợp các custom components (`p`, `li`, `ul`, `ol`, `strong`, `em`, `code`, `blockquote`) để áp dụng bảng màu Warm Obsidian / Alabaster (`text-hust-ink`, `border-hust-line`, `bg-hust-support`,...).
   - **Xử lý trích dẫn inline `[Tên tài liệu.pdf, trang X]`:** Được giữ nguyên và tích hợp trực tiếp trong hàm `transformChildren`. Các thẻ trích dẫn giữa câu được parse thành button tương tác có icon pin, hover style và gọi hàm `onCitationClick` để mở đối chiếu PDF 2 cột như quy định.
   - Hỗ trợ con trỏ nhấp nháy khi `streaming = true`.

3. **Kiểm tra kết quả grep:**
   - Chạy lệnh `grep -rn "react-markdown\|ReactMarkdown" src/` ra kết quả chuẩn xác:
     ```
     src/components/tutor/TutorMarkdownContent.tsx:2:import ReactMarkdown from 'react-markdown';
     src/components/tutor/TutorMarkdownContent.tsx:82: * Render nội dung trả lời của Trợ giảng AI dùng thư viện `react-markdown` chuẩn
     src/components/tutor/TutorMarkdownContent.tsx:140:      <ReactMarkdown components={components}>{text}</ReactMarkdown>
     ```

4. **Kiểm tra UI Tests & Build:**
   - `npm run test:ui`: **47/47 OK** (bao gồm toàn bộ các test `<strong>`, `<code>`, `<em>`, `<ul>`, `<li>` và nút bấm trích dẫn inline).
   - `npm run build`: `tsc && vite build` thành công 100%, 0 lỗi.
