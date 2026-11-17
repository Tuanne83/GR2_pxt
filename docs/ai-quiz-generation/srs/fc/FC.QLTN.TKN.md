# FC.QLTN.TKN - Quản lý trắc nghiệm - Tra cứu ngân hàng câu hỏi

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------- | --------------- | -------- |
| 1   | 2026-11-15          | @pxt             | Khởi tạo tài liệu đặc tả chức năng |
| 2   | 2026-11-15          | @pxt             | Bỏ vai trò Trưởng bộ môn khỏi phạm vi GR2, đồng bộ BR-19 mới |
| 3   | 2026-11-17          | @pxt             | Bổ sung bộ lọc và cột chuẩn đầu ra trong tra cứu ngân hàng câu hỏi (BR-36 MD.QLTN) |

---

## 2. Định nghĩa

Chức năng **Tra cứu ngân hàng câu hỏi** cho phép giảng viên lọc và xem lại toàn bộ câu hỏi đang nằm trong kho dùng chung của bộ môn, trong đúng phạm vi môn học mình được phân công giảng dạy.

Giảng viên lọc theo Chương hoặc Chủ đề, mức nhận thức theo thang Bloom và mục đích sử dụng; xem nội dung, đáp án, lời giải thích, nguồn trích dẫn và lịch sử các phiên bản của từng câu. Giảng viên xem được câu hỏi do đồng nghiệp cùng dạy môn tạo, nhưng chỉ người tạo câu hỏi mới được sửa câu đó.

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| TKN.CB.01 | **Người dùng:** Vào màn "Ngân hàng câu hỏi dùng chung cấp Bộ môn" của môn học | Thao tác |
| TKN.CB.02 | **Hệ thống:** Xác định phạm vi hiển thị: các môn giảng viên đang được phân công giảng dạy | Tự động |
| TKN.CB.03 | **Người dùng:** Chọn bộ lọc Chương/Chủ đề, mức Bloom, mục đích sử dụng | Thao tác |
| TKN.CB.04 | **Hệ thống:** Trả về danh sách câu hỏi khớp bộ lọc trong đúng phạm vi quyền | Tự động |
| TKN.CB.05 | **Người dùng:** Mở một câu hỏi để xem đầy đủ nội dung, đáp án, lời giải thích và nguồn trích dẫn | Thao tác |
| TKN.CB.06 | **Người dùng:** Xem lịch sử phiên bản (`v1`, `v2`...) của câu hỏi đó | Thao tác |

---

## 5. Bước thay thế (Alternate Flow)

N/A

---

## 6. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| TKN.NL.01 | Không có câu hỏi nào khớp bộ lọc → Hiển thị trạng thái rỗng, gợi ý nới bộ lọc hoặc chạy sinh đề mới (FC.QLTN.TBG) | Tự động | CB.04 | Giữ màn |
| TKN.NL.02 | Giảng viên không được phân công môn học đang truy cập → Chặn truy cập, không hiển thị dữ liệu của môn đó | Tự động | CB.02 | Kết thúc |
| TKN.NL.03 | Giảng viên bấm sửa câu hỏi do giảng viên khác tạo → Nút sửa không khả dụng, chỉ cho xem | Tự động | CB.05 | Giữ màn (chỉ xem) |

---

## 7. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ----------------- | -------- |
| 1   | BR.01 (= BR-19 MD.QLTN) | Giảng viên chỉ xem câu hỏi của các môn đang được phân công dạy; chỉ người tạo câu hỏi được sửa; sinh viên không truy cập trực tiếp | Hệ thống |
| 3   | BR.03 (= BR-36 MD.QLTN) | Ngân hàng lọc được theo chuẩn đầu ra, kể cả lựa chọn *Chưa gắn chuẩn* để giảng viên rà soát và bổ sung nhãn cho câu hỏi cũ | Hệ thống |
| 2   | BR.02 (= BR-23 MD.QLTN) | Lời giải thích hiển thị luôn là bản mới nhất trong ngân hàng, không phải bản đã đóng băng theo một bài thi cụ thể | Hệ thống |

---

## 8. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `TKN.XX` với XX = STT (2 chữ số). Chưa có thiết kế Figma cho màn `SCR-QG-03` — field suy từ `MD.QLTN.md` và `ai-quiz-generation-userflow.md`.

### Khối bộ lọc & danh sách

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------- | -------- | --------- | ------ | -------------------------- | ----- |
| 1   | TKN.01 | Bộ lọc Chương/Chủ đề | Combobox | nvarchar | 100 | Mặc định "Tất cả" | N | N | N | | |
| 2   | TKN.02 | Bộ lọc mức Bloom | Multi-select | nvarchar | 20 | Mặc định "Tất cả" | N | N | N | Nhận biết / Thông hiểu / Vận dụng | |
| 3   | TKN.03 | Bộ lọc mục đích sử dụng | Multi-select | nvarchar | 50 | Mặc định "Tất cả" | N | N | N | Quiz tuần / Thi chính thức | |
| 4   | TKN.04 | Danh sách câu hỏi | List/Table | N/A | N/A | | Y | Y | N | Mỗi dòng: nội dung rút gọn, mức Bloom, mục đích, phiên bản hiện tại | |
| 5   | TKN.05 | Lịch sử phiên bản | Timeline/List | N/A | N/A | | N | Y | N | Hiện khi mở chi tiết 1 câu hỏi | |
| 6   | TKN.06 | Nguồn trích dẫn | Text display | nvarchar | 255 | | N | Y | N | Trống với câu thêm tay | |
| 7   | TKN.07 | Nút sửa | Button | N/A | N/A | | N | N | N | Chỉ hiện với người có quyền sửa (chủ sở hữu câu hỏi) | |
| 9   | TKN.09 | Bộ lọc Chuẩn đầu ra | Dropdown đa chọn | nvarchar | 10 | Mặc định *Tất cả* | N | N | N | Liệt kê các chuẩn *Đang dùng* của môn kèm số câu đang gắn; có lựa chọn *Chưa gắn chuẩn* để soát câu cũ | Ẩn khi môn chưa khai chuẩn đầu ra |
| 10  | TKN.10 | Cột Chuẩn đầu ra trong bảng kết quả | Text display | nvarchar | 10 | Hiển thị mã CĐR của từng câu | N | Y | N | Ô trống hiển thị *"Chưa gắn"* bôi vàng để giảng viên bổ sung | |
| 8   | TKN.08 | Trạng thái rỗng | Empty state | N/A | N/A | | N | Y | N | Hiện khi không có câu khớp bộ lọc | |

---

## 9. Giao diện

- **Hình ảnh / Mockup:** Chưa có — chưa chạy `/wireframe-html` hoặc `/figma` cho màn `SCR-QG-03`.
- **Link Figma (màn hình chính):** Chưa có.
- **Link Figma (modal nếu có):** Chưa có.

---

## 10. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | --------------- | ----------------- | ----- |
| QLTN | Bước 5 | Thao tác | Câu hỏi đã có trong ngân hàng (Bước 4) | Giảng viên xem được danh sách câu hỏi khớp bộ lọc | Tra cứu và khai thác ngân hàng |
