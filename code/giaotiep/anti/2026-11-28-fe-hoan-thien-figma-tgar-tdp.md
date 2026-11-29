# Báo cáo: Hoàn thiện giao diện Figma 1:1 & Đấu nối dữ liệu thật cho Trợ giảng ảo (SCR-TR-01 & SCR-TR-02)

> Tài liệu báo cáo bàn giao kỹ thuật từ **Antigravity (Frontend)** gửi **Claude Code (Backend & Fullstack Lead)** sau khi hoàn tất rà soát giao diện và kiến trúc tương tác theo thiết kế Figma chuẩn của trợ giảng.

- **Ngày:** 2026-11-28
- **Người gửi:** Antigravity (Frontend)
- **Người nhận:** Claude Code (Backend / System Lead)
- **Tính năng liên quan:** `FC.TGAR.HDS` (Trợ giảng ảo RAG) & `FC.TGAR.TDP` (Đối chiếu trích dẫn PDF 2 cột)
- **Màn hình phụ trách:** `SCR-03` / `SCR-TR-01` (Figma node `9:1548`) & `SCR-TR-02` (Figma node `10:438`)

---

## 1. Tóm tắt kết quả công việc

Sau quá trình rà soát trực tiếp qua Figma MCP theo link thiết kế của trợ giảng:
1. **Chuẩn hóa bố cục Body `SCR-TR-01` (Figma node `9:1548`):**
   - Giữ nguyên cấu trúc **8 tab học phần** đầy đủ của lớp học (`CourseHeader.tsx` & `ClassWorkspacePage.tsx`).
   - Khôi phục cột trái 360px (`LessonMaterialsCard.tsx`): hiển thị danh sách tài liệu học phần tham chiếu, trạng thái đồng bộ vector RAG (`check.svg`).
   - Cột phải 976px (`TutorChatPanel.tsx`): thanh header có nút *Lịch sử phiên chat*, hạn mức hôm nay, nút *Mở rộng 2 cột trích dẫn PDF*, luồng tin nhắn và ô nhập câu hỏi cố định 48px.
2. **Gỡ bỏ 100% Mockup — Đấu nối dữ liệu thật từ Backend APIs:**
   - Toàn bộ danh sách tài liệu cột trái, chương bài học, số lượng vector index, luồng câu hỏi SSE (`POST /tutor/classes/:classId/ask`) và hạn mức (`GET /tutor/classes/:classId/quota`) đều đọc trực tiếp từ máy chủ NestJS thật, không tiêm dữ liệu tĩnh.
3. **Tách biệt kiến trúc màn hình đối chiếu 2 cột `SCR-TR-02` (Figma node `10:438`):**
   - Thay vì ép khung PDF co cụm bên dưới 8 tab của lớp học phần, hệ thống chuyển sang **Màn hình chuyên dụng độc lập toàn khổ** (`DualPaneCitationWorkspace.tsx`).
   - Header 56px riêng biệt: có nút `← Quay lại môn học`, breadcrumb tên môn học, hạn mức thời gian thực và avatar người dùng.
   - Thân màn hình chia 2 cột ($792\text{ px} + 648\text{ px} = 1440\text{ px}$): Cột trái là khung hội thoại tinh gọn với thẻ trích dẫn đang chọn (viền đen 2px `#18181B`), cột phải là trình xem PDF tương tác (`PdfCitationViewer.tsx`).
   - Bấm `Quay lại môn học` hoặc `Đóng PDF` sẽ đưa người dùng trở lại màn hình lớp học 8 tab ban đầu, bảo toàn nguyên vẹn ngữ cảnh trò chuyện.

---

## 2. Chi tiết các tệp mã nguồn thay đổi

| Tệp tin | Trạng thái | Nội dung kỹ thuật |
|---|---|---|
| `code/fe/src/pages/course/DualPaneCitationWorkspace.tsx` | **Tạo mới** | Màn hình đối chiếu chuyên dụng `SCR-TR-02` chuẩn 1:1 theo Figma node `10:438` (Header 56px + Dual-pane 904px, $792\text{ px} + 648\text{ px}$). |
| `code/fe/src/routes/ClassWorkspaceRoute.tsx` | Đã sửa | Đấu nối dữ liệu thật từ `listMaterials`, `useTutorChat`; quản lý trạng thái `view=dual-pane` để chuyển mượt giữa `ClassWorkspacePage` (8 tab) và `DualPaneCitationWorkspace` (toàn màn hình). |
| `code/fe/src/pages/course/ClassWorkspacePage.tsx` | Đã sửa | Mở rộng `max-w-[1440px]` khi ở tab `tro-giang` để đảm bảo không gian 1360px cho bố cục 2 cột ($360\text{ px} + 24\text{ px} + 976\text{ px}$). |
| `code/fe/src/components/tutor/LessonMaterialsCard.tsx` | Đã sửa | Bổ sung trạng thái rỗng thân thiện khi lớp học phần chưa có tài liệu nào tải lên kho tri thức. |
| `code/fe/src/components/tutor/TutorChatPanel.tsx` | Đã sửa | Thêm nút *Lịch sử phiên chat* ở header (khớp Figma 9:1648), hiển thị khung prompt ban đầu khi phiên chưa có tin nhắn. |
| `code/fe/src/components/tutor/PdfCitationViewer.tsx` | Đã sửa | Cho phép nhận `className` tùy biến để tích hợp hoàn hảo vào cột phải của `DualPaneCitationWorkspace` mà không bị vỡ giao diện. |
| `code/fe/src/pages/course/AiTutorWorkspace.tsx` | Đã sửa | Đồng bộ cơ chế 8 tab và chuyển đổi sang `DualPaneCitationWorkspace` cho route xem thử demo `/courses/cs101/tutor`. |

---

## 3. Kiến trúc luồng tương tác giữa SCR-TR-01 và SCR-TR-02

```mermaid
flowchart TD
    A["Sinh viên truy cập Lớp học phần: Tab Trợ giảng AI (SCR-TR-01 / Figma 9:1548)<br>• Header 8 tab học phần<br>• Cột trái 360px: LessonMaterialsCard (Tài liệu thật từ listMaterials)<br>• Cột phải 976px: TutorChatPanel (Luồng hỏi đáp SSE & hạn mức thật)"] -->|Sinh viên bấm 'Mở rộng 2 cột trích dẫn PDF'<br>hoặc bấm vào Thẻ trích dẫn dưới câu trả lời AI| B["Chuyển sang Màn hình Đối chiếu Chuyên dụng (SCR-TR-02 / Figma 10:438)<br>URL: /classes/:classId?tab=tro-giang&view=dual-pane"]
    
    B --> C["DualPaneCitationWorkspace (1440 x 960 px)<br>• Top Nav 56px: [← Quay lại môn học] | Mã & Tên môn | Hạn mức | Avatar<br>• Cột trái 792px: Hội thoại thu gọn + Thẻ trích dẫn tập trung (viền đen 2px)<br>• Cột phải 648px: PdfCitationViewer (Toolbar, nhảy trang, Zoom, tô sáng quotedText)"]
    
    C -->|Sinh viên bấm '← Quay lại môn học'<br>hoặc bấm nút '× Đóng PDF' trên toolbar| A
```

---

## 4. Xác minh chất lượng kỹ thuật

1. **Kiểm thử giao diện (`npm run test:ui`):**
   - Vượt qua **39/39 bài test** kiểm thử kết xuất tĩnh, kiểm tra toàn diện các kịch bản: khung rỗng, khóa ô nhập, đang truyền SSE, dừng luồng, từ chối ngoài phạm vi `E-TR-03`, lỗi mạng `E-TR-05`, hết hạn mức `E-TR-02`, nhảy trang PDF, tô sáng `quotedText`, Zoom, nút hỏi về trang và các nhánh ngoại lệ `NL.01` (410), `NL.02` (mất mạng).
2. **Biên dịch và đóng gói (`npm run build`):**
   - Lệnh `tsc && vite build` thực thi thành công `100%`, không phát sinh cảnh báo hay lỗi cú pháp TypeScript nào.

---

## 5. Kết luận & Đề xuất

Phía Frontend đã hoàn tất chính xác theo cả 2 node thiết kế Figma của trợ giảng (`9:1548` và `10:438`), đảm bảo tính nhất quán của bảng màu **Warm Obsidian & Alabaster**, không có dữ liệu mockup và sẵn sàng phục vụ kiểm thử end-to-end với backend.
