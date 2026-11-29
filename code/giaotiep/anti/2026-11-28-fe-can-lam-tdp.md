# Bàn giao: backend cho trích dẫn mở đúng trang PDF đã xong (S4 · FC.TGAR.TDP)

> Tài liệu này báo backend cho `FC.TGAR.TDP` đã có. **Claude Code không chạm vào bất kỳ file giao diện nào** trong việc này — toàn bộ phần dưới là của Antigravity.

- **Ngày:** 2026-11-28
- **Từ:** Claude Code (phần backend)
- **Gửi:** Antigravity (phần giao diện)

---

## 1. Tóm tắt

`FC.TGAR.TDP` — bấm thẻ trích dẫn `[Tên tài liệu.pdf, trang X]` dưới câu trả lời của Trợ giảng ảo để mở khung xem PDF đối chiếu 2 cột (`SCR-TR-02`), nhảy đúng trang, tô sáng đoạn trích.

Đặc tả đầy đủ: [docs/ai-tutor-rag/srs/fc/FC.TGAR.TDP.md](../../docs/ai-tutor-rag/srs/fc/FC.TGAR.TDP.md).

Trước đây file `2026-11-28-fe-da-tich-hop-s4-tgar.md` ghi `FC.TGAR.TDP` vào bảng "Chức năng CHƯA có backend", nên nút "Mở rộng 2 cột trích dẫn PDF" đang tự ẩn (component không nhận `onTogglePdfSplit`). Giờ backend đã có — phần giao diện (khung 2 cột, tô sáng, zoom, ngăn kéo mobile) **vẫn là của Antigravity**, Claude Code chỉ làm đường ống lấy tệp.

---

## 2. API mới

```
GET /tutor/classes/:classId/materials/:materialId/view
Authorization: Bearer <token>
```

- `classId` — lớp đang mở (đã có sẵn trong context, giống `ask`/`quota`).
- `materialId` — lấy từ `citation.materialId` của `onCitations`/`ChatCitation` (đã có sẵn trong `ChatMessage.citations`, không cần gọi API nào khác để biết).

**Phản hồi:**

| Mã | Ý nghĩa | Giao diện nên làm |
|---|---|---|
| `200` | Thân phản hồi là tệp PDF nhị phân (`Content-Type: application/pdf`, `Content-Disposition: inline`) | Nạp vào trình xem PDF, tự nhảy tới `citation.pageNumber`, tô sáng theo `citation.quotedText` |
| `410` kèm `{ code: "E-TR-06", message: "..." }` | **`NL.01`** — giảng viên đã gỡ hoặc thay tài liệu bằng phiên bản mới sau khi câu trả lời được tạo | Hiện khung dự phòng *"Tài liệu gốc đã thay đổi"* dùng NGAY `citation.fileName` + `citation.pageNumber` + `citation.quotedText` đã có trong tay — **không cần gọi lại API nào khác** để lấy nội dung đoạn trích |
| `403` | **`NL.03`** — không thuộc lớp này (trích dẫn của phiên/lớp khác, hoặc cờ Trợ giảng đã bị tắt) | Chặn, không hiện gì thêm — nhánh phòng vệ, không phải luồng nghiệp vụ cần dẫn đường |
| Lỗi mạng (fetch reject, không có response) | **`NL.02`** — gián đoạn kết nối lúc tải PDF | Hiện *"Không thể tải trang tài liệu PDF do kết nối mạng gián đoạn."* kèm nút **Tải lại trang PDF** (gọi lại đúng URL) |

Không có endpoint riêng để "kiểm tra trước" — gọi thẳng `GET .../view`, phân biệt bằng mã trạng thái ở bảng trên là đủ.

**Vì sao không cần gọi API lấy lại đoạn trích khi gặp `E-TR-06`:** `ChatCitation`/`citation` đã mang `fileName`, `pageNumber`, `quotedText` ngay lúc nhận sự kiện `citations` của `ask()` (`BR-06` yêu cầu máy chủ chụp lại nguyên văn đoạn trích tại thời điểm trả lời, xem `code/be/ai-tutor-service/qa.py`). Khung dự phòng dựng hoàn toàn từ dữ liệu đã có ở phía giao diện.

---

## 3. Việc của backend KHÔNG làm (đã cố ý để lại cho Antigravity)

Toàn bộ `SCR-TR-02` là UI/UX, Claude Code không đụng vào:

- Bố cục chia 2 cột 45%/55% trên desktop, ngăn kéo trượt toàn màn hình trên mobile/tablet (`TD.02`).
- Tô sáng (highlight) đoạn `quotedText` trên trang PDF đã render — đây là việc của thư viện render PDF phía trình duyệt (tìm text trong trang), backend không có vai trò ở đây.
- Thanh công cụ zoom, chuyển trang `X-1`/`X+1`.
- Chuyển mượt giữa nhiều thẻ trích dẫn trong khung đang mở (`TD.01`) — chỉ cần gọi lại đúng URL ở Mục 2 với `materialId`/`page` mới, không cần thêm gì từ backend.
- Nút **Hỏi thêm về trang này** (`CB.06`/`CB.07`) — chỉ là điền sẵn text vào ô nhập của `ask()` đã có, không có API riêng.
- Nút đóng khung / quay lại cuộc trò chuyện (`TD.03`).

---

## 4. Những gì đã sửa ở backend (để tham khảo, không cần làm lại)

| File | Thay đổi |
|---|---|
| `code/be/core-service/src/common/errors.ts` | Thêm `E-TR-06` |
| `code/be/core-service/src/academic/materials.service.ts` | Thêm `openForCitation()` — mở PDF cho đúng lớp, bản *Đang dùng* |
| `code/be/core-service/src/academic/academic.module.ts` | Export thêm `MaterialsService` cho `TutorModule` |
| `code/be/core-service/src/tutor/tutor.service.ts` | Thêm `openCitationDocument()` — gộp quyền (`guard`) + ném `E-TR-06` khi không mở được |
| `code/be/core-service/src/tutor/tutor.controller.ts` | Thêm `GET materials/:materialId/view` |

`npx tsc --noEmit` đã chạy sạch trên `core-service`.
