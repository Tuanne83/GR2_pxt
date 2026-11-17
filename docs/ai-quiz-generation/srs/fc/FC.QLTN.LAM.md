# FC.QLTN.LAM - Quản lý trắc nghiệm - Làm bài trắc nghiệm

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------- | --------------- | -------- |
| 1   | 2026-11-15          | @pxt             | Khởi tạo tài liệu đặc tả chức năng |

---

## 2. Định nghĩa

Chức năng **Làm bài trắc nghiệm** cung cấp giao diện làm bài tập trung cho sinh viên khi bài kiểm tra đã được xuất bản và đang trong thời gian mở. Sinh viên trả lời từng câu, chuyển câu qua bảng điều hướng và theo dõi đồng hồ đếm ngược.

Lựa chọn của sinh viên được hệ thống lưu liên tục trong suốt quá trình làm bài, không cần bấm lưu thủ công. Nếu sinh viên mất kết nối tạm thời, khi đăng nhập lại trong thời gian làm bài còn lại thì được tiếp tục làm bài với đúng các lựa chọn đã lưu gần nhất; đồng hồ không dừng lại trong thời gian mất kết nối. Hết giờ làm bài, hệ thống tự động nộp bài.

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| LAM.CB.01 | **Người dùng:** Sinh viên bấm "Bắt đầu làm bài" từ danh sách bài thi của lớp, trong thời gian bài kiểm tra đang mở | Thao tác |
| LAM.CB.02 | **Hệ thống:** Tải nội dung bài thi từ bản chụp (snapshot), khởi động đồng hồ đếm ngược theo thời gian làm bài đã đặt | Tự động |
| LAM.CB.03 | **Người dùng:** Chọn đáp án cho từng câu hỏi | Thao tác |
| LAM.CB.04 | **Hệ thống:** Lưu lựa chọn ngay sau mỗi lần sinh viên chọn, không cần bấm lưu | Tự động |
| LAM.CB.05 | **Người dùng:** Dùng bảng điều hướng để chuyển qua các câu hỏi khác | Thao tác |
| LAM.CB.06 | **Người dùng:** Bấm "Nộp bài" khi đã hoàn tất | Thao tác |
| LAM.CB.07 | **Hệ thống:** Xác nhận nộp bài, chuyển sang FC.QLTN.KQ | Tự động |

---

## 5. Bước thay thế (Alternate Flow)

N/A

---

## 6. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| LAM.NL.01 | Đồng hồ đếm ngược về 00:00 mà sinh viên chưa bấm nộp bài → Hệ thống tự động nộp bài với đúng các câu đã chọn, các câu còn lại tính là chưa trả lời | Tự động | CB.03-05 | Chuyển FC.QLTN.KQ |
| LAM.NL.02 | Sinh viên mất kết nối mạng giữa lúc làm bài → Khi đăng nhập lại trong thời gian làm bài còn lại, tiếp tục làm bài với các lựa chọn đã lưu gần nhất; đồng hồ hiển thị đã trôi hết thời gian mất kết nối, không cộng lại | Tự động | CB.03-05 | Quay lại CB.03 |
| LAM.NL.03 | Sinh viên cố truy cập bài thi khi đã qua hạn đóng hoặc giảng viên đã đóng đề sớm → Chặn vào làm bài, chỉ hiển thị trạng thái đã đóng | Tự động | CB.01 | Kết thúc |

---

## 7. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ----------------- | -------- |
| 1   | BR.01 (= BR-28 MD.QLTN) | Lựa chọn của sinh viên được lưu liên tục; hết giờ thì hệ thống tự nộp bài | Hệ thống |
| 2   | BR.02 (= BR-29 MD.QLTN) | Mất kết nối giữa lúc làm bài: tiếp tục làm bài với lựa chọn đã lưu gần nhất khi đăng nhập lại; đồng hồ không dừng | Hệ thống |
| 3   | BR.03 (= BR-31 MD.QLTN) | Thời gian tải màn làm bài lần đầu ≤ 2 giây, chuyển câu ≤ 500 mili giây, áp dụng cho bài tối đa 50 câu | Hệ thống |

---

## 8. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `LAM.XX` với XX = STT (2 chữ số). Chưa có thiết kế Figma cho màn `SCR-QG-05A` — field suy từ `MD.QLTN.md` và `ai-quiz-generation-userflow.md`.

### Khối làm bài tính giờ

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------- | -------- | --------- | ------ | -------------------------- | ----- |
| 1   | LAM.01 | Đồng hồ đếm ngược | Timer display | time | N/A | Bắt đầu theo thời gian làm bài đã đặt | Y | Y | N | Không dừng khi mất kết nối (BR.02) | |
| 2   | LAM.02 | Bảng điều hướng câu hỏi (Palette) | Grid/List | N/A | N/A | | Y | Y | N | Đánh dấu câu đã trả lời / chưa trả lời | |
| 3   | LAM.03 | Nội dung câu hỏi hiện tại | Text display | nvarchar | 1000 | | Y | Y | N | Đọc từ bản chụp, không đọc ngân hàng | |
| 4   | LAM.04 | Đáp án A-F | Radio/Checkbox | nvarchar | 500 | | Y | N | N | Radio khi 1 đáp án đúng, Checkbox khi nhiều đáp án đúng | |
| 5   | LAM.05 | Nộp bài | Button | N/A | N/A | | N | N | N | | |

---

## 9. Giao diện

- **Hình ảnh / Mockup:** Chưa có — chưa chạy `/wireframe-html` hoặc `/figma` cho màn `SCR-QG-05A`.
- **Link Figma (màn hình chính):** Chưa có.
- **Link Figma (modal nếu có):** Chưa có.

---

## 10. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | --------------- | ----------------- | ----- |
| QLTN | Bước 7 | Thao tác / Tự động | Bài kiểm tra đã xuất bản và đang trong thời gian mở (Bước 6) | Bài làm của sinh viên đã nộp, sẵn sàng chấm điểm | Làm bài trắc nghiệm |
