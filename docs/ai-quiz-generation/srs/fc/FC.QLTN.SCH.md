# FC.QLTN.SCH - Quản lý trắc nghiệm - Sửa câu hỏi trong ngân hàng

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------- | --------------- | -------- |
| 1   | 2026-11-15          | @pxt             | Khởi tạo tài liệu đặc tả chức năng |

---

## 2. Định nghĩa

Chức năng **Sửa câu hỏi trong ngân hàng** cho phép giảng viên cập nhật nội dung, đáp án, lời giải thích hoặc nhãn phân loại của một câu hỏi đã nằm sẵn trong kho dùng chung, từ màn Tra cứu ngân hàng (FC.QLTN.TKN).

Sửa nội dung câu hỏi hoặc đáp án sẽ sinh ra một phiên bản mới, giữ nguyên phiên bản cũ cho các bài thi đã xuất bản đang dùng câu đó. Riêng lời giải thích luôn đọc theo bản mới nhất, không tách phiên bản, vì không ảnh hưởng tới việc chấm điểm. Nếu phát hiện lỗi đáp án trên một bài thi đã xuất bản, việc sửa lỗi đó đi theo một nhánh riêng (xem FC.QLTN.XBN), không qua chức năng này.

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| SCH.CB.01 | **Người dùng:** Từ FC.QLTN.TKN, mở một câu hỏi đang sở hữu quyền sửa, bấm "Sửa" | Thao tác |
| SCH.CB.02 | **Hệ thống:** Hiển thị nội dung hiện tại của câu hỏi (phiên bản mới nhất) ở chế độ chỉnh sửa | Tự động |
| SCH.CB.03 | **Người dùng:** Sửa nội dung câu hỏi, đáp án, đánh dấu lại đáp án đúng, lời giải thích hoặc nhãn phân loại | Thao tác |
| SCH.CB.04 | **Người dùng:** Bấm "Lưu thay đổi" | Thao tác |
| SCH.CB.05 | **Hệ thống:** Kiểm tra câu hỏi vẫn hợp lệ (≥ 10 ký tự, 4-6 đáp án, ≥ 1 đáp án đúng, lời giải thích không trống) | Tự động |
| SCH.CB.06 | **Hệ thống:** Nếu nội dung câu hỏi hoặc đáp án thay đổi, tạo phiên bản mới (`v{n+1}`), giữ nguyên phiên bản cũ | Tự động |
| SCH.CB.07 | **Hệ thống:** Nếu chỉ lời giải thích thay đổi, cập nhật trực tiếp trên phiên bản hiện tại, không tạo phiên bản mới | Tự động |
| SCH.CB.08 | **Hệ thống:** Ghi nhật ký người sửa, thời điểm và nội dung thay đổi; thông báo lưu thành công | Tự động |

---

## 5. Bước thay thế (Alternate Flow)

N/A

---

## 6. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| SCH.NL.01 | Câu hỏi sửa không còn đủ 4-6 đáp án hoặc nội dung dưới 10 ký tự → Chặn lưu, báo lỗi tại trường vi phạm | Tự động | CB.05 | Giữ màn |
| SCH.NL.02 | Giảng viên bỏ hết đáp án đúng khi sửa → Chặn lưu, báo `E-QG-07` | Tự động | CB.05 | Giữ màn |
| SCH.NL.03 | Giảng viên khác (không phải người sở hữu) cố mở sửa → Nút sửa không khả dụng, chỉ cho xem | Tự động | CB.01 | Chuyển FC.QLTN.TKN (chỉ xem) |
| SCH.NL.04 | Giảng viên bấm "Hủy" khi đang sửa → Không lưu thay đổi, giữ nguyên phiên bản hiện tại | Thao tác | CB.03 | Quay lại FC.QLTN.TKN |

---

## 7. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ----------------- | -------- |
| 1   | BR.01 (= BR-09 MD.QLTN) | Câu hỏi hợp lệ phải có nội dung ≥ 10 ký tự, 4-6 đáp án, ≥ 1 đáp án đúng, lời giải thích không trống | Hệ thống |
| 2   | BR.02 (= BR-21 MD.QLTN) | Sửa nội dung câu hỏi hoặc đáp án sinh phiên bản mới, giữ nguyên phiên bản cũ cho bài thi đã dùng | Hệ thống |
| 3   | BR.03 (= BR-22 MD.QLTN) | Không xóa cứng câu hỏi đang được ít nhất một bản chụp bài thi tham chiếu, chỉ ẩn khỏi kết quả lọc mới | Hệ thống |
| 4   | BR.04 (= BR-23 MD.QLTN) | Lời giải thích luôn đọc theo bản mới nhất, không tách phiên bản theo snapshot | Hệ thống |
| 5   | BR.05 (= BR-32 MD.QLTN) | Mọi lượt sửa được ghi vào nhật ký truy cập | Hệ thống |

---

## 8. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `SCH.XX` với XX = STT (2 chữ số). Chưa có thiết kế Figma riêng — tái dùng bố cục thẻ câu hỏi của `SCR-QG-02` (xem FC.QLTN.DUY Mục 8), field suy từ `MD.QLTN.md`.

### Khối sửa câu hỏi

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------- | -------- | --------- | ------ | -------------------------- | ----- |
| 1   | SCH.01 | Nội dung câu hỏi | Textarea | nvarchar | 1000 | | Y | N | N | ≥ 10 ký tự | |
| 2   | SCH.02 | Đáp án A-F | Radio/Checkbox + Textarea | nvarchar | 500 | | Y | N | N | 4-6 lựa chọn | |
| 3   | SCH.03 | Lời giải thích | Textarea | nvarchar | 1000 | | Y | N | N | ≥ 10 ký tự, không tách phiên bản (BR.04) | |
| 4   | SCH.04 | Chương / Chủ đề | Combobox | nvarchar | 100 | | Y | N | N | | |
| 5   | SCH.05 | Mục đích sử dụng | Radio group | nvarchar | 50 | | Y | N | N | | |
| 6   | SCH.06 | Số hiệu phiên bản hiện tại | Text display | nvarchar | 10 | VD: "v2" | Y | Y | N | | |
| 7   | SCH.07 | Lưu thay đổi | Button | N/A | N/A | | N | N | N | | |
| 8   | SCH.08 | Hủy | Button | N/A | N/A | | N | N | N | | |

---

## 9. Giao diện

- **Hình ảnh / Mockup:** Chưa có — chưa chạy `/wireframe-html` hoặc `/figma` cho màn sửa câu hỏi trong ngân hàng.
- **Link Figma (màn hình chính):** Chưa có.
- **Link Figma (modal nếu có):** Chưa có.

---

## 10. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | --------------- | ----------------- | ----- |
| QLTN | Bước 5 | Thao tác / Tự động | Câu hỏi đã có trong ngân hàng, giảng viên có quyền sửa | Câu hỏi có phiên bản mới (nếu đổi nội dung/đáp án) hoặc lời giải thích cập nhật tại chỗ | Sửa câu hỏi trong ngân hàng |
