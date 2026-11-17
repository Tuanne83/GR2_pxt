# FC.QLTN.TBK - Quản lý trắc nghiệm - Thiết lập bài kiểm tra cho lớp

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------- | --------------- | -------- |
| 1   | 2026-11-15          | @pxt             | Khởi tạo tài liệu đặc tả chức năng |
| 2   | 2026-11-17          | @pxt             | Bổ sung bảng độ phủ chuẩn đầu ra và bộ lọc chọn câu theo chuẩn khi lập đề (BR-39 MD.QLTN) |

---

## 2. Định nghĩa

Chức năng **Thiết lập bài kiểm tra cho lớp** cho phép giảng viên lấy các câu hỏi đã chọn từ kết quả lọc ở FC.QLTN.TKN để tạo một bài kiểm tra cho một lớp học cụ thể.

Giảng viên đặt tên bài thi, thời gian làm bài tính bằng phút, hạn nộp và hạn đóng; hệ thống soát lại cơ cấu đề theo chương và theo thang Bloom để giảng viên xác nhận trước khi chuyển sang xuất bản (FC.QLTN.XBN).

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| TBK.CB.01 | **Người dùng:** Từ FC.QLTN.TKN, chọn các câu hỏi phù hợp từ kết quả lọc | Thao tác |
| TBK.CB.02 | **Người dùng:** Bấm "Tạo bài kiểm tra từ bộ lọc" | Thao tác |
| TBK.CB.03 | **Hệ thống:** Hiển thị màn thiết lập bài kiểm tra với danh sách câu hỏi đã chọn | Tự động |
| TBK.CB.04 | **Người dùng:** Đặt tên bài thi | Thao tác |
| TBK.CB.05 | **Người dùng:** Đặt thời gian làm bài (phút), hạn nộp (Deadline) và hạn đóng (Close date) | Thao tác |
| TBK.CB.06 | **Hệ thống:** Hiển thị bảng cơ cấu đề (số câu theo Chương và theo mức Bloom) để giảng viên xác nhận | Tự động |
| TBK.CB.07 | **Người dùng:** Xem lại cơ cấu đề, xác nhận hợp lý | Thao tác |
| TBK.CB.08 | **Người dùng:** Bấm "Xuất bản bài thi cho lớp" | Thao tác |
| TBK.CB.09 | **Hệ thống:** Hiển thị bảng độ phủ chuẩn đầu ra của đề đang lập: mỗi chuẩn *Đang dùng* của môn kèm số câu đã chọn, nêu rõ chuẩn nào chưa có câu nào | Tự động |
| TBK.CB.10 | **Hệ thống:** Chuyển sang FC.QLTN.XBN | Tự động |

---

## 5. Bước thay thế (Alternate Flow)

N/A

---

## 6. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| TBK.NL.01 | Giảng viên chưa đặt tên bài thi hoặc để trống thời gian làm bài → Chặn chuyển sang bước xuất bản, báo thiếu trường bắt buộc | Tự động | CB.04-05 | Giữ màn |
| TBK.NL.02 | Hạn nộp hoặc hạn đóng đặt trước thời điểm hiện tại → Báo lỗi, yêu cầu chọn lại mốc thời gian hợp lệ | Tự động | CB.05 | Giữ màn |
| TBK.NL.03 | Hạn nộp đặt sau hạn đóng → Báo lỗi, vì hạn đóng phải là mốc cứng cuối cùng của cả lớp (BR-25 MD.QLTN) | Tự động | CB.05 | Giữ màn |
| TBK.NL.04 | Danh sách câu hỏi trống (giảng viên bỏ chọn hết trước khi vào màn này) → Chặn tạo bài kiểm tra, quay lại FC.QLTN.TKN | Tự động | CB.03 | Quay lại FC.QLTN.TKN |

---

## 7. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ----------------- | -------- |
| 1   | BR.01 (= BR-25 MD.QLTN) | Thời gian làm bài, hạn nộp và hạn đóng là ba mốc khác nhau: hạn nộp khuyến nghị không chặn truy cập, hạn đóng là mốc cứng chặn truy cập toàn lớp | Hệ thống |
| 3   | BR.03 (= BR-39 MD.QLTN) | Màn lập đề hiển thị bảng độ phủ chuẩn đầu ra cập nhật theo danh sách câu đang chọn, nêu rõ chuẩn nào chưa có câu nào; đây là thông tin tham khảo, không chặn việc lập đề | Hệ thống |
| 2   | BR.02 (= BR-32 MD.QLTN) | Trạng thái bài kiểm tra dùng đúng 2 giá trị: Chưa xuất bản / Đã xuất bản | Hệ thống |

---

## 8. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `TBK.XX` với XX = STT (2 chữ số). Chưa có thiết kế Figma cho màn `SCR-QG-04` — field suy từ `MD.QLTN.md` và brainstorm (§5.3 Luồng 3).

### Khối thiết lập bài kiểm tra

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------- | -------- | --------- | ------ | -------------------------- | ----- |
| 1   | TBK.01 | Tên bài thi | Textbox | nvarchar | 200 | Placeholder: *"VD: Kiểm tra Chương 4 - Cây AVL"* | Y | N | N | | |
| 2   | TBK.02 | Danh sách câu hỏi đã chọn | List/Table | N/A | N/A | | Y | Y | N | Kế thừa từ FC.QLTN.TKN | |
| 3   | TBK.03 | Thời gian làm bài (phút) | Number input | int | 1-3 số | | Y | N | N | | |
| 4   | TBK.04 | Hạn nộp (Deadline) | Datetime picker | datetime | N/A | | Y | N | N | Mốc khuyến nghị, không chặn truy cập | |
| 5   | TBK.05 | Hạn đóng (Close date) | Datetime picker | datetime | N/A | | Y | N | N | Mốc cứng, phải sau Hạn nộp (TBK.NL.03) | |
| 6   | TBK.06 | Bảng cơ cấu đề theo Chương | Table display | N/A | N/A | | Y | Y | N | Tính tự động từ danh sách câu hỏi đã chọn | |
| 7   | TBK.07 | Bảng cơ cấu đề theo mức Bloom | Table display | N/A | N/A | | Y | Y | N | Nhận biết / Thông hiểu / Vận dụng | |
| 9   | TBK.09 | Bảng độ phủ chuẩn đầu ra của đề | Data table | N/A | N/A | Cập nhật theo danh sách câu đang chọn | N | Y | N | Cột: `Mã CĐR`, `Phát biểu rút gọn`, `Số câu trong đề`, `Tỷ lệ %`. Dòng có `0` câu bôi vàng | Ẩn khi môn chưa khai chuẩn đầu ra |
| 10  | TBK.10 | Bộ lọc chọn câu theo chuẩn đầu ra | Dropdown đa chọn | nvarchar | 10 | Mặc định *Tất cả* | N | N | N | Giúp bổ sung nhanh câu cho chuẩn đang thiếu ngay trong màn lập đề | |
| 8   | TBK.08 | Xuất bản bài thi cho lớp | Button | N/A | N/A | | N | N | N | Chuyển sang FC.QLTN.XBN | |

---

## 9. Giao diện

- **Hình ảnh / Mockup:** Chưa có — chưa chạy `/wireframe-html` hoặc `/figma` cho màn `SCR-QG-04`.
- **Link Figma (màn hình chính):** Chưa có.
- **Link Figma (modal nếu có):** Chưa có.

---

## 10. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | --------------- | ----------------- | ----- |
| QLTN | Bước 6 | Thao tác | Giảng viên đã chọn câu hỏi từ ngân hàng (Bước 5) | Bài kiểm tra có đủ thông tin, sẵn sàng xuất bản | Thiết lập bài kiểm tra cho lớp |
