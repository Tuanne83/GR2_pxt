# FC.QLTN.KQ - Quản lý trắc nghiệm - Xem kết quả và lời giải thích

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------- | --------------- | -------- |
| 1   | 2026-11-15          | @pxt             | Khởi tạo tài liệu đặc tả chức năng |

---

## 2. Định nghĩa

Chức năng **Xem kết quả và lời giải thích** chấm điểm tự động ngay khi sinh viên nộp bài, theo nguyên tắc chọn đúng và đủ toàn bộ đáp án đúng mới tính đúng câu, không chấm điểm từng phần.

Kết quả hiển thị bảng điểm tổng kết, số câu đúng theo từng mức Bloom, đáp án đúng và lời giải thích chi tiết. Với đề đánh giá quá trình, kết quả mở ngay sau khi nộp. Với đề thi chính thức, hệ thống chỉ xác nhận đã nộp và giữ kín đáp án, lời giải thích cho tới khi qua hạn đóng của cả lớp hoặc tới khi giảng viên chủ động đóng đề sớm hơn.

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| KQ.CB.01 | **Hệ thống:** Nhận bài nộp từ FC.QLTN.LAM | Tự động |
| KQ.CB.02 | **Hệ thống:** Chấm từng câu: tính đúng khi và chỉ khi sinh viên chọn đủ và chỉ đúng toàn bộ đáp án đã đánh dấu đúng | Tự động |
| KQ.CB.03 | **Hệ thống:** Tính điểm tổng kết và số câu đúng theo từng mức Bloom | Tự động |
| KQ.CB.04 | **Hệ thống:** Kiểm tra nhãn mục đích của bài kiểm tra | Tự động |
| KQ.CB.05 | **Hệ thống:** Nếu là "Đánh giá quá trình (Quiz tuần)", mở ngay bảng điểm, đáp án đúng (highlight xanh) và lời giải thích chi tiết | Tự động |
| KQ.CB.06 | **Người dùng:** Sinh viên xem bảng điểm, đáp án đúng và lời giải thích | Thao tác |

---

## 5. Bước thay thế (Alternate Flow)

| Code | Mô tả |
| ---- | ----- |
| KQ.TT.01 | Bài kiểm tra là "Đề thi chính thức (Giữa kỳ, Cuối kỳ)": sau CB.04, hệ thống chỉ hiển thị thông báo nộp thành công và điểm tổng (nếu giảng viên cho phép), giữ kín đáp án và lời giải thích cho tới khi qua hạn đóng của cả lớp (hoặc giảng viên đóng đề sớm), rồi mới mở toàn bộ đáp án đúng và lời giải thích như CB.06 |

---

## 6. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| KQ.NL.01 | Câu hỏi có nhiều đáp án đúng, sinh viên chỉ chọn một phần hoặc chọn dư → Tính sai toàn bộ câu đó, không chấm điểm phần | Tự động | CB.02 | Tiếp tục CB.03 |
| KQ.NL.02 | Giảng viên phát hiện lỗi đáp án trên bài đã xuất bản và chấm lại (FC.QLTN.XBN) → Hệ thống tính lại điểm câu bị ảnh hưởng cho toàn bộ bài đã nộp, cập nhật bảng điểm tổng kết | Tự động | CB.03 | Cập nhật KQ.CB.03 |
| KQ.NL.03 | Sinh viên cố xem đáp án/giải thích của đề thi chính thức trước khi qua hạn đóng → Chặn hiển thị, chỉ cho xem thông báo nộp thành công | Tự động | TT.01 | Giữ màn (ẩn giải thích) |

---

## 7. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ----------------- | -------- |
| 1   | BR.01 (= BR-27 MD.QLTN) | Mỗi câu hỏi chấm đúng khi và chỉ khi chọn đủ và chỉ đúng toàn bộ tập đáp án đúng; không chấm điểm từng phần | Hệ thống |
| 2   | BR.02 (= BR-30 MD.QLTN) | Quiz tuần mở đáp án và lời giải thích ngay; đề thi chính thức giữ kín tới khi qua hạn đóng hoặc giảng viên đóng đề sớm | Hệ thống |
| 3   | BR.03 (= BR-24 MD.QLTN) | Phát hiện lỗi đáp án sau xuất bản thì chấm lại trên bản chụp, không qua ngân hàng | Hệ thống |

---

## 8. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `KQ.XX` với XX = STT (2 chữ số). Chưa có thiết kế Figma cho màn `SCR-QG-05B` — field suy từ `MD.QLTN.md` và `ai-quiz-generation-userflow.md`.

### Khối kết quả & lời giải thích

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------- | -------- | --------- | ------ | -------------------------- | ----- |
| 1   | KQ.01 | Bảng điểm tổng kết (Scorecard) | Card display | N/A | N/A | | Y | Y | N | Hiện ngay với Quiz tuần, ẩn với đề thi chính thức tới hạn đóng | |
| 2   | KQ.02 | Số câu đúng theo mức Bloom | Chart/Table display | N/A | N/A | | Y | Y | N | Nhận biết / Thông hiểu / Vận dụng | |
| 3   | KQ.03 | Danh sách câu hỏi kèm đáp án đúng | List display | N/A | N/A | | N | Y | N | Highlight xanh đáp án đúng | |
| 4   | KQ.04 | Lời giải thích chi tiết | Text display | nvarchar | 1000 | | N | Y | N | Đọc theo bản mới nhất trong ngân hàng (không theo snapshot) | |
| 5   | KQ.05 | Thông báo nộp thành công (đề thi chính thức) | Banner | nvarchar | 100 | | N | Y | N | Hiện khi chưa qua hạn đóng | |

---

## 9. Giao diện

- **Hình ảnh / Mockup:** Chưa có — chưa chạy `/wireframe-html` hoặc `/figma` cho màn `SCR-QG-05B`.
- **Link Figma (màn hình chính):** Chưa có.
- **Link Figma (modal nếu có):** Chưa có.

---

## 10. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | --------------- | ----------------- | ----- |
| QLTN | Bước 8 | Tự động | Sinh viên đã nộp bài (Bước 7) | Điểm được chấm xong, kết quả hiển thị đúng theo mức bảo mật của loại đề | Chấm điểm và mở kết quả |
