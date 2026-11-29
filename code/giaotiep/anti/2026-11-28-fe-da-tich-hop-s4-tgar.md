# Bàn giao: giao diện Trợ giảng ảo (S4 · FC.TGAR.HDS) đã nối xong

> Tài liệu này **thay thế** file `2026-11-28-fe-can-lam-s4-tgar.md` cùng thư mục. File cũ viết lúc giao diện chưa được nối nên mô tả việc "cần làm". Việc đó nay đã xong. File cũ chỉ còn giá trị tham khảo ở mục 2 (hợp đồng sự kiện SSE).

- **Ngày:** 2026-11-28
- **Từ:** Claude Code (phần backend + nối giao diện)
- **Gửi:** Antigravity (phần giao diện)

---

## 1. Tóm tắt

Chức năng Trợ giảng ảo RAG (`FC.TGAR.HDS`) hỏi đáp tài liệu lớp học, trả lời dạng luồng qua SSE. Backend và phần nối giao diện đã xong và đã kiểm. Anh/chị không cần làm lại phần đó.

Còn lại là **xem bằng mắt trên trình duyệt**, dọn trang demo cũ, và vài việc tùy chọn (mục 4).

---

## 2. Đã xong

### 2.1 Backend

- `code/be/ai-tutor-service/`: dịch vụ Python. Lập chỉ mục PDF vào kho vector, hỏi đáp dạng luồng, hạn mức 50 lượt/môn/ngày, phiên hội thoại, thẻ trích dẫn theo trang.
- `code/be/core-service/src/tutor/`: cổng vào. Xác thực, kiểm sinh viên có học lớp đó, kiểm cờ bật Trợ giảng, rồi chuyển tiếp luồng SSE.

### 2.2 Giao diện (do Claude Code làm)

| File | Trạng thái | Vai trò |
|---|---|---|
| `code/fe/src/api/tutor.ts` | File mới | Tầng gọi API: `fetchQuota(classId)` và `ask(classId, payload, handlers)`. `ask` trả về một hàm dừng. |
| `code/fe/src/lib/useTutorChat.ts` | File mới | Hook React gom toàn bộ trạng thái phiên hỏi đáp: danh sách tin nhắn, hạn mức, cờ đang truyền, hàm `send` và `stop`. |
| `code/fe/src/components/tutor/TutorChatPanel.tsx` | File của Antigravity, đã mở rộng | Xem mục 2.3. |
| `code/fe/src/routes/ClassWorkspaceRoute.tsx` | Đã sửa | Thêm `TutorTab`, gắn vào tab `tro-giang` của màn `SCR-03`. |
| `code/fe/src/pages/course/ClassWorkspacePage.tsx` | Đã sửa | Nhận thêm panel `tro-giang`. |

### 2.3 Những gì `TutorChatPanel.tsx` đã có

- Nhãn hạn mức "Còn X/50 lượt".
- Huy hiệu chế độ sư phạm.
- Con trỏ nhấp nháy khi đang truyền.
- Nhiều thẻ trích dẫn trong một câu trả lời.
- Khung thông báo từ chối và lỗi.
- Nút "Dừng phản hồi".
- Khóa ô nhập khi đang truyền hoặc đã hết lượt.
- Bộ đếm ký tự.

### 2.4 Đã kiểm

- 135 phép thử hợp đồng API: `cd code/fe && npm run test:api`.
- 27 phép thử kết xuất giao diện: `cd code/fe && npm run test:ui` (không cần backend).
- 15 phép thử HTTP cổng vào Core: `cd code/be/core-service && npm run test:smoke:tutor`.

Tất cả đạt.

### 2.5 Đã thử đầu-cuối

Đã tải một PDF giáo trình lên lớp, hỏi "Mô hình OSI gồm những tầng nào?", và nhận câu trả lời có căn cứ kèm thẻ trích dẫn đúng trang.

---

## 3. Thay đổi trong file của Antigravity (cần biết)

**Nút "Lịch sử phiên chat" ở header của `TutorChatPanel.tsx` đã bị bỏ.**

Lý do: nút này không có hàm xử lý sự kiện, và backend chưa có API danh sách phiên, nên bấm vào không có gì xảy ra. Vị trí đó giờ hiển thị nhãn hạn mức "Còn X/50 lượt".

Nếu muốn đưa lại nút này, backend phải làm API danh sách phiên trước. Hiện chưa có. Quyết định đưa lại hay không thuộc về Antigravity.

---

## 4. Còn lại cho Antigravity

### 4.1 Xem bằng mắt trên trình duyệt (quan trọng nhất)

Claude Code không có công cụ trình duyệt trong phiên làm việc nên chưa bấm thử giao diện. Các mục sau **chưa được kiểm bằng mắt**:

- Bố cục, màu sắc, khoảng cách.
- Cuộn trang khi tin nhắn dài.
- Trải nghiệm khi chữ hiện dần.

Cách thử:

```bash
cd code && docker compose up -d
cd fe && npm run dev
```

Đăng nhập bằng `20236010` / `MatKhau@2026`, mở lớp, vào tab "Trợ giảng AI".

Lưu ý: lớp mẫu phải có tài liệu PDF đã lập chỉ mục xong (trạng thái "Đã sẵn sàng" ở tab Tài liệu học phần) thì mới có câu trả lời thật. Nếu chưa có tài liệu, mọi câu hỏi đều bị từ chối với mã `E-TR-03`. Đây là hành vi đúng.

### 4.2 Trang demo cũ còn dữ liệu cứng

- `code/fe/src/pages/course/AiTutorWorkspace.tsx` và tuyến `/courses/cs101/tutor` vẫn chạy dữ liệu giả: hằng số `INITIAL_MESSAGES`, `DOCS`, mã môn ghi cứng `"CS101"`.
- Trang này **không** gọi API thật.
- Màn thật hiện là tab `tro-giang` trong `/classes/:classId`.

Cần quyết định: xóa trang demo, hay trỏ nó sang màn thật. Nếu xóa, phải sửa chỗ `AdminCatalogPage.tsx` đang `navigate('/courses/cs101/tutor')`.

### 4.3 Cột trái `LessonMaterialsCard` chưa được nối

Component này (danh sách tài liệu bài học và trạng thái đồng bộ RAG) hiện chỉ dùng trong trang demo với dữ liệu giả. Muốn hiện trong tab thật thì nối với `listMaterials` ở `code/fe/src/api/materials.ts`.

### 4.4 Thời gian chờ chữ đầu tiên

Chữ đầu tiên mất 2,5 đến 3,6 giây (đo thật). Mốc nghiệp vụ là 4,0 giây nên backend đang trong mốc. Hook đã có cờ đang truyền, và khung đã hiện câu "Trợ giảng đang đọc tài liệu của lớp…".

Nên xem lại phần chờ này đã đủ tốt chưa, ví dụ khung xương hoặc hiệu ứng mượt hơn.

---

## 5. Chức năng CHƯA có backend (không dựng giao diện cho các mục này)

| Chức năng | Mã |
|---|---|
| Nhấp thẻ trích dẫn mở đúng trang PDF | `FC.TGAR.TDP` |
| Ghim câu trả lời chuẩn (Pinned FAQ) | `FC.TGAR.GHM` |
| Thống kê thắc mắc cho giảng viên | `FC.TGAR.TKV` |
| Câu hỏi gợi ý tiếp theo | `FC.TGAR.DGP` |
| Đánh giá hữu ích / chưa hữu ích | Bảng CSDL đã có, API chưa có |
| Danh sách phiên trò chuyện cũ | Chưa có API |

Vì chưa có `FC.TGAR.TDP`, nút "Mở rộng 2 cột trích dẫn PDF" hiện **tự ẩn**. Khung chỉ hiện nút này khi được truyền hàm `onTogglePdfSplit`. Đây là cố ý.
