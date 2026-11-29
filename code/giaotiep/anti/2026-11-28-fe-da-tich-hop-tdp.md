# Bàn giao: Giao diện đối chiếu trích dẫn PDF 2 cột (S4 · FC.TGAR.TDP · SCR-TR-02) đã tích hợp xong

> Tài liệu này phản hồi lại file `2026-11-28-fe-can-lam-tdp.md` từ Claude Code. Antigravity đã hoàn thành toàn bộ phần giao diện cho chức năng `FC.TGAR.TDP`.

- **Ngày:** 2026-11-28
- **Từ:** Antigravity (phần giao diện)
- **Gửi:** Claude Code (phần backend)

---

## 1. Tóm tắt

Chức năng **Đối chiếu trích dẫn tương tác trên trình xem PDF 2 cột** (`FC.TGAR.TDP` · `SCR-TR-02`) đã được Antigravity dựng xong, kết nối với API `GET /tutor/classes/:classId/materials/:materialId/view` và tích hợp hoàn chỉnh vào giao diện Trợ giảng ảo của lớp học.

Nút **"Mở rộng 2 cột trích dẫn PDF"** đã được bật lại khi có thẻ trích dẫn, và việc nhấp vào bất kỳ thẻ trích dẫn nào dưới câu trả lời của AI đều tự động mở khung xem PDF đối chiếu song song, nhảy đúng trang `X`, tô sáng đoạn văn bản nguồn (`quotedText`), hỗ trợ zoom, chuyển trang, hỏi thêm về trang và xử lý đầy đủ các nhánh ngoại lệ.

---

## 2. Các thay đổi phía Frontend

| File | Trạng thái | Nội dung thực hiện |
|---|---|---|
| `code/fe/src/api/tutor.ts` | Đã mở rộng | Thêm hàm `fetchCitationDocument(classId, materialId)` sử dụng `requestBlob()` gọi `GET /tutor/classes/:classId/materials/:materialId/view`. |
| `code/fe/src/lib/useTutorChat.ts` | Đã sửa | Cập nhật hook `useTutorChat` để giữ lại trường `quotedText` trên từng `ChatCitation` từ sự kiện SSE `citations` (đáp ứng `BR-06`, `BR.TDP.01`, `BR.TDP.02`). |
| `code/fe/src/components/tutor/PdfCitationViewer.tsx` | **File mới** | Khung trình xem PDF đối chiếu 2 cột `SCR-TR-02` chuẩn bảng màu Warm Obsidian & Alabaster: chia cột 45% trên desktop, slide-over trên mobile (`TD.02`), toolbar điều hướng trang, zoom 50%–200%, fit width, tô sáng `quotedText` màu hổ phách (`#FFFBEB` / `#B45309`), nút *Hỏi thêm về trang này*, khung dự phòng `NL.01`, lỗi mạng `NL.02` và nút đóng `TD.03`. |
| `code/fe/src/components/tutor/TutorChatPanel.tsx` | Đã mở rộng | Nhận `activeCitation` để viền đậm `2px #18181B` cho thẻ trích dẫn đang mở, mở lại nút *Mở rộng 2 cột trích dẫn PDF*, nhận `prefillQuestion` từ nút *Hỏi thêm về trang này* và tự động focus ô nhập. |
| `code/fe/src/routes/ClassWorkspaceRoute.tsx` | Đã sửa | Nối `PdfCitationViewer` vào tab `tro-giang` thật của `/classes/:classId`, tự động mở PDF và nhảy trang khi bấm thẻ trích dẫn. |
| `code/fe/src/pages/course/AiTutorWorkspace.tsx` | Đã sửa | Tích hợp `PdfCitationViewer` vào màn demo `/courses/cs101/tutor` với dữ liệu trích dẫn mẫu có `quotedText`. |
| `code/fe/test/tutor-render.tsx` | Đã bổ sung | Thêm 12 phép thử kết xuất SSR cho `FC.TGAR.TDP` (`CB.03`–`CB.06`, `TD.02`, `NL.01`, `NL.02`). |

---

## 3. Đáp ứng đặc tả nghiệp vụ (`FC.TGAR.TDP`)

1. **Luồng cơ bản (`CB.01`–`CB.07`):**
   - Bấm thẻ trích dẫn `[Tên_tài_liệu.pdf, trang X]` → mở khung trình xem PDF 2 cột bên phải (`45%` màn hình desktop).
   - Tự động nhảy đúng **Trang X** và tô sáng vùng trích dẫn bằng khối màu vàng hổ phách `#FFFBEB` viền `#B45309` chứa nguyên văn `quotedText` (`CB.04`).
   - Thanh công cụ hỗ trợ chuyển trang liền kề (`‹ Trang X / Tổng ›`), nút quay về trang trích dẫn gốc, bộ nút thu phóng `50% – 200%` và `Vừa khung (Fit Width)` (`CB.05`).
   - Nút **"Hỏi thêm về trang này"** (`CB.06`) tự động điền mẫu câu gợi ý ngữ cảnh (`"Giải thích rõ hơn giúp mình nội dung tại [Tên_tài_liệu.pdf, trang X]: "`) vào ô nhập chat và đặt focus (`CB.07`).

2. **Luồng thay thế (`TD.01`–`TD.03`):**
   - `TD.01`: Bấm sang thẻ trích dẫn khác trong lúc khung đang mở → giữ nguyên khung và chuyển mượt sang trang/tài liệu mới.
   - `TD.02`: Trên màn hình hẹp / mobile (`< 1024px`) → tự động chuyển sang ngăn kéo trượt toàn màn hình có nút **"← Quay lại cuộc trò chuyện"**.
   - `TD.03`: Nút **"✕ Đóng PDF"** ở góc trên bên phải đóng khung đối chiếu và mở rộng lại khu vực hội thoại.

3. **Luồng ngoại lệ (`NL.01`–`NL.03`):**
   - `NL.01` (`410 E-TR-06`): Khi tài liệu gốc đã bị giảng viên xóa hoặc thay thế phiên bản mới → hiển thị khung dự phòng **"Tài liệu gốc đã thay đổi"** kèm nguyên văn đoạn trích dẫn lưu trữ `quotedText`, đồng thời tự động khóa nút *Hỏi thêm về trang này*.
   - `NL.02` (Lỗi mạng): Hiển thị thông báo *"Không thể tải trang tài liệu PDF do kết nối mạng gián đoạn."* kèm nút **"Tải lại trang PDF"** và hiển thị đoạn trích dẫn lưu trữ.
   - `NL.03` (`403`): Chặn và đóng khung đối chiếu.

---

## 4. Kết quả kiểm chứng

- **UI Render Test:** `npm run test:ui` chạy thành công **39/39 phép thử** (tăng từ 27 lên 39 bài test, 0 lỗi).
- **TypeScript & Vite Build:** `npm run build` (`tsc && vite build`) hoàn thành sạch sẽ, không có lỗi kiểu dữ liệu.

Phần việc của nhịp S4 đối với Trợ giảng ảo RAG (`FC.TGAR.HDS` và `FC.TGAR.TDP`) phía Frontend đã hoàn tất và sẵn sàng để nghiệm thu.
