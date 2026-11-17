# FC.QLTN.DUY - Quản lý trắc nghiệm - Duyệt và chỉnh sửa bộ câu hỏi

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------- | --------------- | -------- |
| 1   | 2026-11-15          | @pxt             | Khởi tạo tài liệu đặc tả chức năng, đối chiếu Figma SCR-QG-02 |
| 2   | 2026-11-17          | @pxt             | Bổ sung hộp chọn chuẩn đầu ra, nhãn căn cứ gán, ba cảnh báo gắn chuẩn và chặn lưu khi thiếu chuẩn (BR-37..39 MD.QLTN) |

---

## 2. Định nghĩa

Chức năng **Duyệt và chỉnh sửa bộ câu hỏi (Review Editor)** cho phép giảng viên thẩm định toàn bộ câu hỏi AI vừa sinh ra trước khi đưa vào ngân hàng dùng chung. Giảng viên đọc từng thẻ câu hỏi, sửa câu chữ, đổi lại đáp án đúng, đổi thứ tự, nhân bản hoặc xóa câu, và có thể thêm câu hỏi của riêng mình.

Khi giảng viên mở bộ câu hỏi, hệ thống cấp khóa chỉnh sửa độc quyền kèm đồng hồ đếm ngược 15 phút để tránh hai giảng viên cùng sửa một bộ. Giảng viên có thể tự lưu bản nháp bất kỳ lúc nào mà không cần thoát màn hình; nếu đóng tab hoặc hết giờ khóa khi còn thay đổi chưa lưu, hệ thống tự động lưu nháp trước khi giải phóng khóa, không làm mất dữ liệu.

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| DUY.CB.01 | **Người dùng:** Bấm "Mở duyệt" từ FC.QLTN.TTD hoặc từ thông báo in-app | Thao tác |
| DUY.CB.02 | **Hệ thống:** Kiểm tra khóa chỉnh sửa độc quyền của bộ câu hỏi | Tự động |
| DUY.CB.03 | **Hệ thống:** Cấp quyền sửa, khởi động đồng hồ đếm ngược 15 phút, hiển thị danh sách thẻ câu hỏi | Tự động |
| DUY.CB.04 | **Người dùng:** Đọc từng thẻ câu hỏi (số thứ tự, mức Bloom, nguồn trích dẫn, nội dung, 4-6 đáp án, lời giải thích) | Thao tác |
| DUY.CB.05 | **Người dùng:** Sửa nội dung câu hỏi, đáp án hoặc lời giải thích trực tiếp trên ô nhập liệu | Thao tác |
| DUY.CB.06 | **Người dùng:** Tích lại đáp án đúng (hỗ trợ câu một hoặc nhiều đáp án đúng) | Thao tác |
| DUY.CB.07 | **Người dùng:** Đổi thứ tự câu, nhân bản câu, xóa câu không đạt, hoặc bấm "+ Thêm câu hỏi thủ công" | Thao tác |
| DUY.CB.08 | **Người dùng:** Bấm "Lưu bản nháp" bất kỳ lúc nào để lưu tạm mà không thoát màn hình | Thao tác |
| DUY.CB.09 | **Hệ thống:** Kiểm tra danh sách còn ≥ 1 câu hợp lệ và mọi câu đã chọn đáp án đúng | Tự động |
| DUY.CB.10 | **Người dùng:** Bấm "Lưu vào Ngân hàng đề Bộ môn" | Thao tác |
| DUY.CB.11 | **Hệ thống:** Chuyển sang FC.QLTN.LNH để gắn nhãn và lưu vào kho | Tự động |

---

## 5. Bước thay thế (Alternate Flow)

| Code | Mô tả |
| ---- | ----- |
| DUY.TT.01 | AI sinh thiếu câu so với yêu cầu ban đầu: hệ thống hiển thị banner "Ngữ cảnh chỉ đủ tạo {N} câu đạt chuẩn" ngay khi mở màn, giảng viên vẫn duyệt tiếp với số câu thực tế hoặc thêm câu thủ công cho đủ |
| DUY.TT.02 | Câu hỏi AI sinh ra có độ tương đồng ngữ nghĩa ≥ 90% với câu đã có trong ngân hàng: hệ thống gắn badge vàng cảnh báo trùng lặp, giảng viên bấm "So sánh câu trùng" để chọn ghi đè câu cũ, giữ cả hai, hoặc xóa câu mới |

---

## 6. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| DUY.NL.01 | Bộ câu hỏi đang bị giảng viên khác mở chỉnh sửa → Báo `E-QG-05` "Bộ câu hỏi này đang được {ten_giang_vien} chỉnh sửa. Vui lòng quay lại sau.", chuyển sang chế độ chỉ xem | Tự động | CB.02 | Chuyển FC.QLTN.TKN (chỉ xem) |
| DUY.NL.02 | Đồng hồ khóa đạt mốc còn 2 phút và giảng viên không phản hồi tới khi về 0 → Tự động lưu nháp toàn bộ thay đổi, giải phóng khóa, chuyển màn về chế độ chỉ xem | Tự động | CB.04-08 | Kết thúc (chỉ xem) |
| DUY.NL.03 | Giảng viên bấm "+ Gia hạn thêm 15 phút" khi còn 2 phút → Cấp lại 15 phút, tối đa 3 lần gia hạn liên tiếp | Thao tác | CB.04-08 | Quay lại CB.04 |
| DUY.NL.04 | Đã gia hạn đủ 3 lần, đồng hồ lại về mốc 2 phút → Không cho gia hạn thêm, áp dụng như NL.02 khi hết giờ | Tự động | NL.03 | Kết thúc (chỉ xem) |
| DUY.NL.05 | Giảng viên chủ động đóng tab hoặc bấm "← Quay lại cấu hình" khi còn thay đổi chưa lưu → Hiện modal xác nhận, tự động lưu nháp toàn bộ thay đổi và giải phóng khóa trước khi thoát | Thao tác | CB.04-08 | Kết thúc (không mất dữ liệu) |
| DUY.NL.06 | Giảng viên bấm "Lưu vào Ngân hàng đề Bộ môn" khi còn câu chưa chọn đáp án đúng → Chặn lưu, báo `E-QG-07` "Câu hỏi số {so_thu_tu} chưa được chọn đáp án đúng. Vui lòng chọn ít nhất 1 đáp án đúng." | Tự động | CB.09 | Giữ màn |
| DUY.NL.08 | Giảng viên bấm "Lưu vào Ngân hàng đề Bộ môn" ở môn đã khai chuẩn đầu ra mà còn câu chưa gắn chuẩn → Chặn lưu, báo `E-QG-08` kèm số thứ tự các câu chưa gắn và cuộn tới câu đầu tiên vi phạm |
| DUY.NL.07 | Giảng viên xóa hết toàn bộ câu hỏi (còn 0 câu) rồi bấm lưu → Nút "Lưu vào Ngân hàng đề Bộ môn" bị vô hiệu hóa, hiển thị lời nhắc thêm câu hỏi | Tự động | CB.09 | Giữ màn |

---

## 7. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ----------------- | -------- |
| 1   | BR.01 (= BR-09 MD.QLTN) | Câu hỏi hợp lệ phải có nội dung ≥ 10 ký tự, 4-6 đáp án, ≥ 1 đáp án đúng, lời giải thích không trống | Hệ thống |
| 2   | BR.02 (= BR-10 MD.QLTN) | Hệ thống chặn lưu nếu còn câu chưa chọn đáp án đúng (`E-QG-07`) | Hệ thống |
| 3   | BR.03 (= BR-11 MD.QLTN) | Khóa chỉnh sửa độc quyền 15 phút, cảnh báo còn 2 phút | Hệ thống |
| 4   | BR.04 (= BR-12 MD.QLTN) | Khóa chỉ được gia hạn tối đa 3 lần liên tiếp | Hệ thống |
| 5   | BR.05 (= BR-13 MD.QLTN) | Đóng tab chủ động khi còn thay đổi chưa lưu không bị mất dữ liệu | Hệ thống |
| 6   | BR.06 (= BR-14 MD.QLTN) | Mất mạng/tắt máy đột ngột chỉ bảo toàn tới lần lưu tự động gần nhất | Hệ thống |
| 7   | BR.07 (= BR-15 MD.QLTN) | Không lưu được bộ câu hỏi rỗng | Hệ thống |
| 8   | BR.08 (= BR-16 MD.QLTN) | Cảnh báo trùng lặp ngữ nghĩa > 90% với ngân hàng | Hệ thống |
| 9   | BR.09 (= BR-33 MD.QLTN) | Mỗi câu AI sinh ra bắt buộc kèm nguồn trích dẫn (tên tệp, trang, mục) | Hệ thống |
| 10  | BR.10 (= BR-34 MD.QLTN) | Có nút "Lưu bản nháp" thủ công, tách biệt với auto-save khi đóng tab/hết khóa | Người dùng |
| 11  | BR.11 (= BR-35 MD.QLTN) | Giảng viên được đổi thứ tự và nhân bản câu hỏi trong bộ đang duyệt | Người dùng |
| 12  | BR.12 (= BR-38 MD.QLTN) | Mỗi câu hiển thị cảnh báo khi: chuẩn được gắn không thuộc các chuẩn mà chương của tài liệu nguồn phục vụ; hoặc đề cương không đánh giá chuẩn đó bằng trắc nghiệm; hoặc mức Bloom của câu lệch mức Bloom đã chốt cho chuẩn. Cảnh báo **không chặn** thao tác nào | Hệ thống |
| 13  | BR.13 (= BR-37 MD.QLTN) | Mỗi câu hiển thị căn cứ gán chuẩn (*theo ánh xạ chương* / *AI suy luận* / *giảng viên chọn*); giảng viên đổi chuẩn thì căn cứ chuyển thành *giảng viên chọn* | Hệ thống |
| 14  | BR.14 (= BR-39 MD.QLTN) | Ở môn đã khai chuẩn đầu ra, còn câu chưa gắn chuẩn thì chặn lưu vào ngân hàng (`E-QG-08`) | Hệ thống |

---

## 8. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `DUY.XX` với XX = STT (2 chữ số). Nguồn: Figma `SCR-QG-02 — Quiz Review Editor & Exclusive Lock` (node 43:328).

### Khối điều hướng & khóa chỉnh sửa

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------- | -------- | --------- | ------ | -------------------------- | ----- |
| 1   | DUY.01 | ← Quay lại cấu hình | Link/Button | N/A | N/A | | N | N | N | Kích hoạt DUY.NL.05 nếu còn thay đổi chưa lưu | |
| 2   | DUY.02 | Tên bộ câu hỏi | Text display | nvarchar | 255 | VD: *"Biên tập bộ câu hỏi: Cây AVL (20 câu)"* | Y | Y | N | | |
| 3   | DUY.03 | Đồng hồ đếm ngược khóa | Timer display | time | N/A | Bắt đầu 15:00 | Y | Y | N | Định dạng mm:ss, cảnh báo khi còn 2:00 | |
| 4   | DUY.04 | + Gia hạn thêm 15 phút | Button | N/A | N/A | | N | N | N | Vô hiệu hóa sau lần gia hạn thứ 3 | |
| 5   | DUY.05 | Lưu bản nháp | Button | N/A | N/A | | N | N | N | Lưu thủ công, giữ nguyên khóa (BR.10) | |
| 6   | DUY.06 | Lưu vào Ngân hàng đề Bộ môn | Button | N/A | N/A | | N | N | N | Disabled khi còn câu chưa chọn đáp án đúng hoặc danh sách rỗng | |

### Khối tổng quan bộ câu hỏi

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------- | -------- | --------- | ------ | -------------------------- | ----- |
| 7   | DUY.07 | Số câu đã sinh | Text display | nvarchar | 100 | VD: *"Danh sách 20 câu hỏi đã sinh ngầm thành công"* | Y | Y | N | | |
| 8   | DUY.08 | Số câu trùng lặp | Text display | nvarchar | 50 | VD: *"0 câu trùng lặp"* | Y | Y | N | | |
| 9   | DUY.09 | + Thêm câu hỏi thủ công | Link/Button | N/A | N/A | | N | N | N | Mở thẻ câu hỏi rỗng để giảng viên soạn tay | |

### Khối thẻ câu hỏi (Question card)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------- | -------- | --------- | ------ | -------------------------- | ----- |
| 10  | DUY.10 | Số thứ tự câu | Text display | nvarchar | 20 | VD: *"Câu 1 / 20"* | Y | Y | N | | |
| 11  | DUY.11 | Nhãn mức Bloom | Badge | nvarchar | 20 | Enum: Nhận biết / Thông hiểu / Vận dụng | Y | N | N | Sửa được nếu giảng viên đánh giá lại mức | |
| 12  | DUY.12 | Nguồn trích dẫn | Text display | nvarchar | 255 | VD: *"Slide_Chuong4_BST.pdf (Trang 18, Mục 4.3)"* | N | Y | N | Trống với câu giảng viên thêm tay (BR.09) | |
| 13  | DUY.13 | Đổi thứ tự (reorder) | Icon button | N/A | N/A | | N | N | N | Kéo-thả đổi vị trí trong danh sách | |
| 14  | DUY.14 | Nhân bản câu | Icon button | N/A | N/A | | N | N | N | Tạo bản sao ngay dưới câu gốc | |
| 15  | DUY.15 | Xóa câu | Icon button | N/A | N/A | | N | N | N | Xóa khỏi danh sách đang duyệt | |
| 16  | DUY.16 | Nội dung câu hỏi | Textarea | nvarchar | 1000 | | Y | N | N | ≥ 10 ký tự (BR.01) | |
| 17  | DUY.17 | Đáp án A-F | Radio/Checkbox + Textarea | nvarchar | 500 | 4-6 lựa chọn | Y | N | N | Radio khi 1 đáp án đúng, Checkbox khi nhiều đáp án đúng | |
| 18  | DUY.18 | Đánh dấu đáp án đúng | Radio/Checkbox | bit | N/A | | Y | N | N | Bắt buộc ≥ 1 trước khi lưu (BR.02) | |
| 19  | DUY.19 | Giải thích đáp án & căn cứ học vụ | Textarea | nvarchar | 1000 | | Y | N | N | ≥ 10 ký tự (BR.01) | |
| 20  | DUY.20 | Badge trùng lặp | Badge | nvarchar | 50 | "Trùng lặp > 90% với Ngân hàng đề" | N | Y | N | Hiện khi phát hiện trùng (DUY.TT.02) | |
| 22  | DUY.22 | Hộp chọn Chuẩn đầu ra của câu | Dropdown | nvarchar | 10 | Mặc định là chuẩn AI đã gán | N | N | N | Liệt kê các chuẩn *Đang dùng* của môn; chuẩn mà chương của tài liệu nguồn phục vụ đặt lên đầu. Ẩn khi môn chưa khai chuẩn | Đổi chuẩn làm căn cứ gán chuyển thành *giảng viên chọn* |
| 23  | DUY.23 | Nhãn căn cứ gán chuẩn | Badge | nvarchar | 30 | Theo dữ liệu AI trả về | N | Y | N | 3 giá trị: *Theo ánh xạ chương*, *AI suy luận*, *Giảng viên chọn* | Giúp biết câu nào đáng soi kỹ |
| 24  | DUY.24 | Cảnh báo gắn chuẩn trên thẻ câu hỏi | Badge cảnh báo | nvarchar | 150 | Ẩn mặc định | N | Y | N | 3 nội dung: *"Chuẩn này không thuộc chương của tài liệu nguồn"*, *"Đề cương không đánh giá {CĐR} bằng trắc nghiệm"*, *"Mức Bloom của câu lệch mức của {CĐR}"*. Một câu có thể mang nhiều cảnh báo | Không chặn lưu (BR.12) |
| 25  | DUY.25 | Bộ lọc Chỉ hiện câu có cảnh báo | Toggle | boolean | N/A | Mặc định tắt | N | N | N | Bật thì danh sách chỉ còn câu đang mang ít nhất 1 cảnh báo gắn chuẩn | Hiển thị kèm số đếm |
| 21  | DUY.21 | So sánh câu trùng | Button | N/A | N/A | | N | N | N | Mở ô so sánh: Ghi đè / Giữ cả hai / Xóa | |

---

## 9. Giao diện

- **Hình ảnh / Mockup:** Figma frame `SCR-QG-02 — Quiz Review Editor & Exclusive Lock`.
- **Link Figma (màn hình chính):** https://www.figma.com/design/7dg586TbNk80UwW1zUFFYd/GR2---PXT?node-id=42-328
- **Link Figma (modal nếu có):** Modal gia hạn khóa và modal xác nhận thoát chưa có frame riêng trong Figma — chưa có link.

---

## 10. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | --------------- | ----------------- | ----- |
| QLTN | Bước 3 | Thao tác / Tự động | Bộ câu hỏi ở trạng thái "Chờ duyệt" (Bước 2) | Mọi câu còn lại đã có đáp án đúng, sẵn sàng gắn nhãn và lưu | Duyệt và chỉnh sửa bộ câu hỏi |
