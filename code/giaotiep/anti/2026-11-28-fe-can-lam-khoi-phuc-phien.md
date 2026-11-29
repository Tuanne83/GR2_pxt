# Bàn giao: API mới — khôi phục hội thoại sau khi tải lại trang (F5)

> Backend mới thêm 1 API nhỏ để sửa vấn đề: F5 lại trang `/classes/:classId` (tab Trợ giảng AI)
> làm mất sạch hội thoại đang xem, dù dữ liệu vẫn còn nguyên trong CSDL. **Đây KHÔNG phải**
> `FC.TGAR.QLP` (quản lý nhiều phiên, đổi tên, ẩn danh hóa — vẫn cắt khỏi phạm vi 14 tuần như cũ) —
> chỉ khôi phục ĐÚNG MỘT phiên sinh viên đang hỏi dở.

- **Ngày:** 2026-11-28
- **Từ:** Claude Code (phần backend)
- **Gửi:** Antigravity (phần giao diện)

---

## 1. API mới

```
GET /tutor/classes/:classId/sessions/:sessionId/messages
Authorization: Bearer <token>
```

**Phản hồi 200:**

```json
{
  "messages": [
    {
      "messageId": "uuid",
      "question": "Có bao nhiêu đường truyền vật lý?",
      "answer": "Chào bạn! ...",
      "askedAt": "2026-11-28T16:51:35.018716",
      "citations": [
        {
          "materialId": null,
          "fileName": "Chương 1.pdf",
          "pageNumber": 50,
          "label": "Chương 1.pdf, trang 50",
          "quotedText": "..."
        }
      ]
    }
  ]
}
```

- Phiên không tồn tại, hoặc không thuộc sinh viên đang gọi → `{"messages": []}` (đã kiểm — sinh
  viên khác không lấy được phiên của người khác, trả rỗng, không báo lỗi riêng để không lộ thông
  tin có phiên đó tồn tại hay không).
- **`materialId` LUÔN là `null`** — citation phục hồi không giữ liên kết tới tài liệu gốc (xem
  giải thích ở Mục 2). Nút "Mở rộng 2 cột trích dẫn PDF" / bấm vào thẻ trích dẫn phục hồi nên coi
  như luôn rơi vào nhánh `NL.01` ("Tài liệu gốc đã thay đổi" — hiện khung dự phòng dùng
  `fileName`/`pageNumber`/`quotedText` có sẵn), **không gọi** `GET .../materials/:materialId/view`
  cho các citation loại này (sẽ lỗi vì `materialId` rỗng).

## 2. Vì sao `materialId` luôn null ở đây

Bảng lưu trích dẫn (`message_citations`) được thiết kế theo `BR-06`: chỉ lưu `material_name` +
`page_no` + `quoted_text`, cố ý KHÔNG lưu khóa trỏ sang tài liệu gốc — để trích dẫn cũ vẫn đọc
được dù tài liệu gốc đã bị gỡ/thay. Nên khi khôi phục lại, không biết tài liệu hiện có (nếu còn)
có phải đúng bản đã trích hay không. Coi mọi thẻ trích dẫn phục hồi như "có thể đã đổi" là lựa
chọn an toàn nhất.

## 3. Việc cần làm ở FE

1. Khi nhận sự kiện `session` từ SSE (`ask()`), lưu `sessionId` vào `localStorage`, key theo
   `classId` (vd `tgar-session:{classId}`).
2. Lúc `TutorChatPanel`/màn hình `tro-giang` mount, đọc `localStorage` lấy `sessionId` đã lưu
   (nếu có) → gọi API trên → nếu có `messages`, nạp vào state ban đầu của `useTutorChat` thay vì
   bắt đầu rỗng.
3. Mảng `messages` trả về đã sắp theo thứ tự thời gian tăng dần (`askedAt` ASC) — render thẳng,
   không cần sort lại.
4. Citation phục hồi (`materialId: null`) hiển thị như trích dẫn bình thường (tên file, trang,
   đoạn trích), nhưng khi bấm vào → render luôn khung dự phòng `NL.01` tĩnh (không gọi API).

## 4. Không cần làm

- Không cần danh sách nhiều phiên, không cần nút chuyển giữa các phiên cũ — vẫn ngoài phạm vi.
- Không cần sửa gì ở hạn mức/quota — API này không đụng `daily_quotas`.
