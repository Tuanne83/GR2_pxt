# FC.QLTN.TTD - Quản lý trắc nghiệm - Theo dõi tiến độ sinh đề

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------- | --------------- | -------- |
| 1   | 2026-11-15          | @pxt             | Khởi tạo tài liệu đặc tả chức năng |

---

## 2. Định nghĩa

Chức năng **Theo dõi tiến độ sinh đề** hiển thị cho giảng viên danh sách các tác vụ sinh đề đang chạy ngầm qua hàng đợi, để giảng viên biết tác vụ nào đang xử lý, đã xong hay bị lỗi mà không cần ngồi chờ trên màn hình cấu hình.

Khi tác vụ hoàn tất, hệ thống gửi thông báo in-app và cho phép mở ngay màn duyệt câu hỏi. Khi tác vụ lỗi sau khi đã tự thử lại đủ số lần quy định, hệ thống chuyển trạng thái sang *Lỗi sinh đề* và cho giảng viên chọn thử lại với đúng cấu hình cũ hoặc hủy để đổi tài liệu khác.

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| TTD.CB.01 | **Hệ thống:** Sau khi FC.QLTN.TBG đẩy job vào hàng đợi `quiz_generation_queue`, mở ngăn kéo (Drawer) hiển thị tác vụ ở trạng thái "Đang xử lý" | Tự động |
| TTD.CB.02 | **Người dùng:** Đóng tab hoặc chuyển sang làm việc khác; tác vụ vẫn tiếp tục chạy phía server | Thao tác |
| TTD.CB.03 | **Hệ thống:** Dịch vụ AI xử lý bóc tách văn bản và sinh câu hỏi theo tham số đã cấu hình | Tự động |
| TTD.CB.04 | **Hệ thống:** Nhận kết quả thành công, chuyển trạng thái tác vụ sang "Chờ duyệt", ghi nhật ký và gửi thông báo in-app "Đã tạo thành công {so_cau} câu hỏi từ tài liệu {ten_tai_lieu}. Vui lòng kiểm tra và duyệt nội dung." | Tự động |
| TTD.CB.05 | **Người dùng:** Mở lại ngăn kéo (hoặc bấm vào thông báo), thấy tác vụ ở trạng thái "Chờ duyệt" kèm nút "Mở duyệt" | Thao tác |
| TTD.CB.06 | **Người dùng:** Bấm "Mở duyệt" để chuyển sang FC.QLTN.DUY | Thao tác |

---

## 5. Bước thay thế (Alternate Flow)

| Code | Mô tả |
| ---- | ----- |
| TTD.TT.01 | Tài liệu quá ngắn không đủ ngữ cảnh: hệ thống chỉ sinh được số câu đạt chuẩn tối đa có thể, hiển thị "Nội dung tài liệu trong khoảng trang đã chọn chỉ đủ để tạo {so_cau} câu hỏi chất lượng." rồi tiếp tục CB.04 với {so_cau} thực tế thay vì số câu yêu cầu ban đầu |

---

## 6. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| TTD.NL.01 | Dịch vụ AI quá thời gian hoặc lỗi → Hệ thống tự thử lại tối đa 3 lần với khoảng cách tăng dần | Tự động | CB.03 | Quay lại CB.03 |
| TTD.NL.02 | Thử lại đủ 3 lần vẫn lỗi → Chuyển trạng thái "Lỗi sinh đề", gửi thông báo in-app, hiển thị nút "Thử lại (Retry)" giữ nguyên cấu hình và nút "Hủy / Đổi file khác" | Tự động | CB.03 | Dừng tại Drawer |
| TTD.NL.03 | **Người dùng** bấm "Thử lại (Retry)" trên tác vụ lỗi → Đẩy lại đúng cấu hình cũ vào hàng đợi, không yêu cầu tải tệp lại | Thao tác | NL.02 | Quay lại CB.01 |
| TTD.NL.04 | **Người dùng** bấm "Hủy / Đổi file khác" trên tác vụ lỗi → Đóng tác vụ, quay về FC.QLTN.TBG | Thao tác | NL.02 | Kết thúc |
| TTD.NL.05 | Giảng viên tắt trình duyệt đột ngột khi tệp đang tải lên hoặc đang sinh (chưa tới trạng thái Chờ duyệt) → Khi đăng nhập lại hiển thị trạng thái "Đã hủy / Lỗi", tự động xóa file tạm và message rác khỏi hàng đợi | Tự động | CB.02 | Kết thúc |

---

## 7. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ----------------- | -------- |
| 1   | BR.01 (= BR-06 MD.QLTN) | Tác vụ sinh đề chạy ngầm, tự thử lại tối đa 3 lần với khoảng cách tăng dần; hỏng cả 3 lần thì chuyển *Lỗi sinh đề* | Hệ thống |
| 2   | BR.02 (= BR-07 MD.QLTN) | Tài liệu không đủ ngữ cảnh thì sinh số câu đạt chuẩn tối đa có thể, báo rõ con số, không bịa thêm cho đủ | Hệ thống |
| 3   | BR.03 (= BR-32 MD.QLTN) | Mỗi lần tạo hoặc thử lại tác vụ được ghi vào nhật ký truy cập | Hệ thống |

---

## 8. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `TTD.XX` với XX = STT (2 chữ số). Chưa có thiết kế Figma cho màn này — field suy từ `MD.QLTN.md` và `ai-quiz-generation-userflow.md` (màn `SCR-QG-01-D1`).

### Ngăn kéo Lịch sử & Tiến độ sinh đề ngầm

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------- | -------- | --------- | ------ | -------------------------- | ----- |
| 1   | TTD.01 | Danh sách tác vụ | List/Table | N/A | N/A | Sắp xếp mới nhất trên đầu | Y | Y | N | Mỗi dòng 1 job sinh đề | |
| 2   | TTD.02 | Tên tài liệu nguồn | Text display | nvarchar | 255 | | Y | Y | N | | |
| 3   | TTD.03 | Trạng thái tác vụ | Badge | nvarchar | 30 | Enum: Đang xử lý / Chờ duyệt / Lỗi sinh đề | Y | Y | N | Đúng 5 giá trị chuẩn theo BR-32 (bảng trạng thái module) | |
| 4   | TTD.04 | Số câu đã sinh | Text display | int | N/A | | N | Y | N | Hiện khi trạng thái Chờ duyệt, có thể thấp hơn số câu yêu cầu | |
| 5   | TTD.05 | Lý do lỗi | Text display | nvarchar | 255 | | N | Y | N | Chỉ hiện khi trạng thái Lỗi sinh đề | |
| 6   | TTD.06 | Mở duyệt | Button | N/A | N/A | | N | N | N | Chỉ bật khi trạng thái Chờ duyệt | |
| 7   | TTD.07 | Thử lại (Retry) | Button | N/A | N/A | | N | N | N | Chỉ bật khi trạng thái Lỗi sinh đề, giữ nguyên cấu hình cũ | |
| 8   | TTD.08 | Hủy / Đổi file khác | Button | N/A | N/A | | N | N | N | Chỉ bật khi trạng thái Lỗi sinh đề | |

---

## 9. Giao diện

- **Hình ảnh / Mockup:** Chưa có — chưa chạy `/wireframe-html` hoặc `/figma` cho màn `SCR-QG-01-D1`.
- **Link Figma (màn hình chính):** Chưa có.
- **Link Figma (modal nếu có):** Chưa có.

---

## 10. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | --------------- | ----------------- | ----- |
| QLTN | Bước 2 | Tự động | Yêu cầu sinh đề đã vào hàng đợi (Bước 1) | Bộ câu hỏi ở trạng thái "Chờ duyệt" hoặc "Lỗi sinh đề" | Theo dõi tiến độ sinh đề |
