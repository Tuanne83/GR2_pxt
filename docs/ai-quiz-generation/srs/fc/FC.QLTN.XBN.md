# FC.QLTN.XBN - Quản lý trắc nghiệm - Xuất bản bài kiểm tra

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------- | --------------- | -------- |
| 1   | 2026-11-15          | @pxt             | Khởi tạo tài liệu đặc tả chức năng |
| 2   | 2026-11-17          | @pxt             | Bổ sung bảng độ phủ chuẩn đầu ra khi xuất bản và đóng băng mã chuẩn trong bản chụp đề (BR-39 MD.QLTN) |

---

## 2. Định nghĩa

Chức năng **Xuất bản bài kiểm tra** cảnh báo giảng viên rằng đề sẽ được đóng băng, rồi sao toàn bộ nội dung câu hỏi và đáp án đã thiết lập ở FC.QLTN.TBK sang một bản chụp (snapshot) riêng của bài thi. Sau khi xuất bản, bài kiểm tra chuyển sang trạng thái "Đã xuất bản" và mở quyền làm bài cho sinh viên trong lớp.

Chức năng này cũng xử lý hai tình huống phát sinh sau khi đã xuất bản: giảng viên chủ động đóng đề sớm hơn hạn đóng đã đặt, và giảng viên phát hiện lỗi đáp án trên bài thi đã xuất bản cần sửa và chấm lại ngay trên bản chụp.

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| XBN.CB.01 | **Người dùng:** Từ FC.QLTN.TBK, bấm "Xuất bản bài thi cho lớp" | Thao tác |
| XBN.CB.02 | **Hệ thống:** Hiển thị modal cảnh báo đóng băng đề: "Đề thi sẽ được đóng băng snapshot độc lập cho lớp học, việc chỉnh sửa câu hỏi trong ngân hàng sau này sẽ không làm thay đổi bài thi này" | Tự động |
| XBN.CB.03 | **Người dùng:** Bấm "Xác nhận xuất bản" | Thao tác |
| XBN.CB.04 | **Hệ thống:** Sao toàn bộ nội dung câu hỏi và đáp án vào bản chụp riêng của bài thi (phiên bản tại thời điểm xuất bản) | Tự động |
| XBN.CB.04b | **Hệ thống:** Hiển thị bảng độ phủ chuẩn đầu ra của đề trong hộp thoại xác nhận xuất bản; nếu có chuẩn *Đang dùng* của môn chưa có câu nào thì nêu đích danh kèm 2 lựa chọn "Vẫn xuất bản" và "Quay lại bổ sung câu" | Tự động |
| XBN.CB.05 | **Hệ thống:** Chuyển bài kiểm tra sang trạng thái "Đã xuất bản", mở quyền làm bài cho sinh viên trong lớp theo thời gian mở đề, ghi nhật ký | Tự động |

---

## 5. Bước thay thế (Alternate Flow)

| Code | Mô tả |
| ---- | ----- |
| XBN.TT.01 | Giảng viên chủ động đóng bài kiểm tra đã xuất bản sớm hơn hạn đóng đã đặt: hệ thống chặn ngay truy cập làm bài của sinh viên còn lại và tính tương đương đã qua hạn đóng để mở kết quả (BR-26 MD.QLTN) |

---

## 6. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| XBN.NL.01 | Giảng viên bấm "Hủy" tại modal cảnh báo đóng băng → Không xuất bản, quay lại FC.QLTN.TBK | Thao tác | CB.02 | Quay lại FC.QLTN.TBK |
| XBN.NL.02 | Sau khi xuất bản, giảng viên phát hiện lỗi đáp án trên bản chụp (đã có sinh viên nộp bài) → Giảng viên sửa trực tiếp đáp án đúng trên bản chụp của bài thi đó và xác nhận chấm lại; hệ thống tính lại điểm cho toàn bộ bài đã nộp theo đáp án mới, không tạo phiên bản mới trong ngân hàng, không ảnh hưởng ngân hàng gốc | Thao tác | CB.05 | Kết thúc (đã chấm lại) |

---

## 7. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ----------------- | -------- |
| 1   | BR.01 (= BR-20 MD.QLTN) | Khi xuất bản, toàn bộ nội dung câu hỏi và đáp án được sao sang bản chụp riêng | Hệ thống |
| 2   | BR.02 (= BR-24 MD.QLTN) | Phát hiện lỗi đáp án sau xuất bản thì sửa và chấm lại trên bản chụp, không qua ngân hàng | Người dùng / Hệ thống |
| 3   | BR.03 (= BR-26 MD.QLTN) | Giảng viên có thể đóng đề sớm hơn hạn đóng; hành động này tính tương đương đã qua hạn đóng | Người dùng |
| 5   | BR.05 (= BR-39 MD.QLTN) | Khi xuất bản, bản chụp đóng băng của từng câu lưu thêm mã chuẩn đầu ra bên cạnh nội dung câu và mức Bloom; chuẩn bị ẩn hoặc đổi mã sau đó không làm thay đổi bảng độ phủ của đề đã xuất bản | Hệ thống |
| 6   | BR.06 (= BR-39 MD.QLTN) | Chuẩn đầu ra chưa có câu nào trong đề chỉ sinh cảnh báo kèm xác nhận, **không chặn** xuất bản — giảng viên quyết | Hệ thống |
| 4   | BR.04 (= BR-32 MD.QLTN) | Trạng thái bài kiểm tra dùng đúng 2 giá trị: Chưa xuất bản / Đã xuất bản | Hệ thống |

---

## 8. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `XBN.XX` với XX = STT (2 chữ số). Chưa có thiết kế Figma cho màn/modal `SCR-QG-04-M1` — field suy từ `MD.QLTN.md` và `ai-quiz-generation-userflow.md`.

### Modal xác nhận đóng băng đề thi

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------- | -------- | --------- | ------ | -------------------------- | ----- |
| 1   | XBN.01 | Nội dung cảnh báo | Text display | nvarchar | 300 | "Đề thi sẽ được đóng băng snapshot độc lập cho lớp học..." | Y | Y | N | | |
| 2   | XBN.02 | Xác nhận xuất bản | Button | N/A | N/A | | N | N | N | | |
| 3   | XBN.03 | Hủy | Button | N/A | N/A | | N | N | N | | |

### Khối xử lý sau xuất bản

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------- | -------- | --------- | ------ | -------------------------- | ----- |
| 4   | XBN.04 | Đóng đề sớm | Button | N/A | N/A | | N | N | N | Chỉ hiện trên bài đã xuất bản, chưa tới hạn đóng | |
| 5   | XBN.05 | Sửa đáp án trên bản chụp | Button | N/A | N/A | | N | N | N | Chỉ cho sửa đúng/sai đáp án, không đổi nội dung câu hỏi | |
| 7   | XBN.07 | Bảng độ phủ chuẩn đầu ra trong hộp thoại xuất bản | Data table | N/A | N/A | Tính từ danh sách câu của đề | N | Y | N | Cột: `Mã CĐR`, `Số câu`, `Tỷ lệ %`; chuẩn có `0` câu bôi đỏ kèm dòng *"Chưa có câu nào cho {CĐR}"* | Ẩn khi môn chưa khai chuẩn |
| 8   | XBN.08 | Nút Vẫn xuất bản và Quay lại bổ sung câu | Button | N/A | N/A | Chỉ hiện khi có chuẩn bị bỏ sót | N | N | N | *Vẫn xuất bản* tiếp tục đóng băng đề; *Quay lại bổ sung câu* đưa về FC.QLTN.TBK giữ nguyên danh sách đang chọn | Không chặn (BR.06) |
| 6   | XBN.06 | Xác nhận chấm lại | Button | N/A | N/A | | N | N | N | Kích hoạt tính lại điểm cho toàn bộ bài đã nộp | |

---

## 9. Giao diện

- **Hình ảnh / Mockup:** Chưa có — chưa chạy `/wireframe-html` hoặc `/figma` cho modal `SCR-QG-04-M1`.
- **Link Figma (màn hình chính):** Chưa có.
- **Link Figma (modal nếu có):** Chưa có.

---

## 10. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | --------------- | ----------------- | ----- |
| QLTN | Bước 6 | Thao tác / Tự động | Bài kiểm tra đã thiết lập đầy đủ (Bước 6) | Bài kiểm tra ở trạng thái "Đã xuất bản" với bản chụp riêng | Xuất bản bài kiểm tra |
