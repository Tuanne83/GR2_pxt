# FC.QLTN.TBG - Quản lý trắc nghiệm - Tải bài giảng và cấu hình sinh đề

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------- | --------------- | -------- |
| 1   | 2026-11-15          | @pxt             | Khởi tạo tài liệu đặc tả chức năng, đối chiếu Figma SCR-QG-01 |
| 2   | 2026-11-15          | @pxt             | Thêm bước thay thế chọn tài liệu có sẵn trong kho tài liệu dùng chung của lớp |
| 3   | 2026-11-17          | @pxt             | Bổ sung phân bổ số câu theo chuẩn đầu ra môn học khi cấu hình sinh đề (BR-37 MD.QLTN) |

---

## 2. Định nghĩa

Chức năng **Tải bài giảng và cấu hình sinh đề** cho phép giảng viên tải lên một tài liệu bài giảng số hóa và đặt các tham số để dịch vụ AI sinh câu hỏi trắc nghiệm từ đúng nội dung đã chọn.

Khi giảng viên kéo thả hoặc chọn tệp, hệ thống kiểm tra định dạng, dung lượng và lớp văn bản số hóa, rồi đếm tổng số trang để hiển thị. Giảng viên tiếp tục đặt khoảng trang cần trích xuất, tổng số câu hỏi, tỷ lệ phân bổ theo ba mức thang đo nhận thức Bloom (Nhận biết, Thông hiểu, Vận dụng), ngôn ngữ đầu ra và có thể nhập thêm ghi chú trọng tâm tùy chọn để định hướng AI. Sau khi mọi tham số hợp lệ, giảng viên bấm bắt đầu sinh câu hỏi; hệ thống tiếp nhận yêu cầu, đưa vào hàng đợi xử lý ngầm và chuyển sang chức năng Theo dõi tiến độ sinh đề (FC.QLTN.TTD).

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| TBG.CB.01 | **Người dùng:** Vào mục "Ngân hàng câu hỏi" của môn học, bấm "Sinh câu hỏi bằng AI" | Thao tác |
| TBG.CB.02 | **Người dùng:** Kéo thả hoặc chọn tệp bài giảng từ máy (`.pdf`, `.docx`, `.txt`) | Thao tác |
| TBG.CB.03 | **Hệ thống:** Kiểm tra định dạng, dung lượng (≤ 20 MB) và lớp văn bản số hóa của tệp | Tự động |
| TBG.CB.04 | **Hệ thống:** Đếm tổng số trang của tệp, hiển thị tên tệp, số trang và trạng thái "Đã bóc tách Text Layer" | Tự động |
| TBG.CB.05 | **Người dùng:** Nhập khoảng trang cần sinh đề (Từ trang / Đến trang) | Thao tác |
| TBG.CB.06 | **Người dùng:** Nhập tổng số câu hỏi cần tạo (1-50) và tỷ lệ phân bổ theo ba mức Nhận biết / Thông hiểu / Vận dụng | Thao tác |
| TBG.CB.07 | **Người dùng:** Phân bổ số câu yêu cầu cho từng chuẩn đầu ra của môn; nếu môn chưa khai chuẩn đầu ra thì bỏ qua bước này | Thao tác |
| TBG.CB.08 | **Người dùng:** Chọn ngôn ngữ đầu ra; tùy chọn nhập ghi chú trọng tâm cho AI | Thao tác |
| TBG.CB.09 | **Hệ thống:** Kiểm tra toàn bộ ràng buộc dữ liệu đầu vào (khoảng trang, tổng tỷ lệ Bloom, tổng số câu phân bổ theo chuẩn bằng tổng số câu yêu cầu, hạn mức 20 lần sinh đề/tài liệu) | Tự động |
| TBG.CB.10 | **Người dùng:** Bấm "Bắt đầu sinh {N} câu hỏi bằng AI" | Thao tác |
| TBG.CB.11 | **Hệ thống:** Tiếp nhận yêu cầu, tạo bản ghi trạng thái "Đang sinh (Queue)", đẩy job vào hàng đợi `quiz_generation_queue`, ghi nhật ký truy cập, và chuyển sang FC.QLTN.TTD | Tự động |

---

## 5. Bước thay thế (Alternate Flow)

| Code | Mô tả |
| ---- | ----- |
| TBG.TT.01 | Giảng viên chọn một tài liệu có sẵn trong kho tài liệu của lớp thay vì tải tệp mới; hệ thống chỉ liệt kê tệp `.pdf/.docx/.txt` ≤ 20 MB, bỏ qua CB.02-CB.03 và tiếp tục từ CB.04. Tệp tải mới ở CB.02 cũng được lưu vào kho tài liệu của lớp |

---

## 6. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| TBG.NL.01 | Tệp sai định dạng hoặc vượt 20 MB → Báo lỗi `E-QG-01` "Tệp không hợp lệ. Vui lòng chọn tệp định dạng PDF, Word (.docx) hoặc Text (.txt) với dung lượng ≤ 20 MB." | Tự động | CB.03 | Giữ màn, chờ chọn lại tệp |
| TBG.NL.02 | Tệp PDF scan không có lớp văn bản → Báo lỗi `E-QG-02` "Tệp PDF không chứa dữ liệu văn bản đọc được (tệp scan thuần ảnh). Vui lòng sử dụng tệp văn bản số hóa." | Tự động | CB.03 | Giữ màn, chờ chọn lại tệp |
| TBG.NL.03 | Tệp có tỷ lệ ký tự lỗi mã hóa vượt 30% → Báo lỗi `E-QG-06` "Tệp tài liệu có dấu hiệu lỗi font mã hóa (ký tự hiển thị sai/rác vượt 30%). Vui lòng kiểm tra lại tệp gốc hoặc chuyển đổi sang định dạng Word." | Tự động | CB.03 | Giữ màn, chờ chọn lại tệp |
| TBG.NL.04 | Khoảng trang ngoài phạm vi tệp hoặc cách nhau quá 100 trang → Báo lỗi `E-QG-03` "Khoảng trang không hợp lệ. Trang bắt đầu và trang kết thúc phải nằm trong phạm vi từ 1 đến {tong_so_trang} và cách nhau không quá 100 trang." | Tự động | CB.08 | Giữ ô nhập khoảng trang |
| TBG.NL.05 | Tổng tỷ lệ ba mức Bloom khác 100% → Báo lỗi `E-QG-04` "Tổng tỷ lệ phân bổ theo thang Bloom phải bằng chính xác 100% (Hiện tại: {tong_phan_tram}%)." | Tự động | CB.08 | Giữ ô nhập tỷ lệ |
| TBG.NL.06 | Tài liệu đã được dùng để sinh đề đủ 20 lần → Chặn yêu cầu, đề nghị tải lại tài liệu hoặc chọn tài liệu khác | Tự động | CB.08 | Kết thúc |
| TBG.NL.07 | **Người dùng** bấm "Hủy thao tác" → Đóng màn, không tạo tác vụ sinh đề | Thao tác | CB.06 | Kết thúc |

---

## 7. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ----------------- | -------- |
| 1   | BR.01 (= BR-01 MD.QLTN) | Tệp phải thuộc `.pdf`, `.docx`, `.txt`, dung lượng ≤ 20 MB và có lớp văn bản số hóa | Hệ thống |
| 2   | BR.02 (= BR-02 MD.QLTN) | Tỷ lệ ký tự lỗi mã hóa vượt 30% thì chặn sinh đề | Hệ thống |
| 3   | BR.03 (= BR-04 MD.QLTN) | Khoảng trang phải nằm trong tổng số trang, trang bắt đầu ≤ kết thúc, cách nhau ≤ 100 trang | Hệ thống |
| 4   | BR.04 (= BR-03 MD.QLTN) | Tổng tỷ lệ ba mức Bloom (Nhận biết + Thông hiểu + Vận dụng) phải bằng đúng 100% | Người dùng / Hệ thống |
| 5   | BR.05 (= BR-05 MD.QLTN) | Mỗi lần yêu cầu sinh tối đa 50 câu, tối thiểu 1 câu | Hệ thống |
| 6   | BR.06 (= BR-08 MD.QLTN) | Mỗi tài liệu chỉ được dùng để sinh đề tối đa 20 lần | Hệ thống |
| 7   | BR.07 (= BR-37 MD.QLTN) | Tổng số câu phân bổ cho các chuẩn đầu ra phải bằng đúng tổng số câu yêu cầu của cả bộ; môn chưa khai chuẩn đầu ra thì ẩn khối phân bổ và vẫn sinh đề bình thường | Người dùng / Hệ thống |
| 8   | BR.08 (= BR-37 MD.QLTN) | Tài liệu nguồn đã gắn chương thì hệ thống gợi ý sẵn các chuẩn mà chương đó phục vụ theo ánh xạ trong đề cương, đặt lên đầu danh sách chọn | Hệ thống |

---

## 8. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `TBG.XX` với XX = STT (2 chữ số). Nguồn: Figma `SCR-QG-01 — AI Quiz Generation Configuration` (node 43:416).

### Khối 1 — Tài liệu nguồn trích xuất

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------- | -------- | --------- | ------ | -------------------------- | ----- |
| 1   | TBG.01 | Khu vực kéo thả tệp | File upload | file | N/A | Chấp nhận `.pdf`, `.docx`, `.txt` | Y | N | N | Kéo thả hoặc bấm chọn tệp; chặn ngay nếu sai định dạng (E-QG-01) | |
| 2   | TBG.02 | Tên tệp đã chọn | Text display | nvarchar | 255 | VD: *Slide_Chuong4_BST_AVL.pdf* | Y | Y | N | Hiển thị sau khi tải thành công | |
| 3   | TBG.03 | Trạng thái bóc tách | Badge/Text display | nvarchar | 50 | VD: *"42 trang • Đã bóc tách Text Layer"* | Y | Y | N | Tổng trang do hệ thống đếm, không cho sửa tay | |
| 4   | TBG.04 | Đổi tệp khác | Link/Button | N/A | N/A | | N | N | N | Quay lại bước chọn tệp, xóa cấu hình trang đã nhập | |
| 5   | TBG.05 | Từ trang | Number input | int | 1-4 số | Mặc định trống | Y | N | N | ≥ 1, ≤ Đến trang | |
| 6   | TBG.06 | Đến trang | Number input | int | 1-4 số | Mặc định trống | Y | N | N | ≤ tổng số trang tệp, cách "Từ trang" ≤ 100 | |

### Khối 2b — Phân bổ theo chuẩn đầu ra môn học

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------- | -------- | --------- | ------ | -------------------------- | ----- |
| 20  | TBG.20 | Bảng phân bổ số câu theo chuẩn đầu ra | Data table + Number input | int | 1-2 số | Mỗi dòng là 1 chuẩn *Đang dùng* của môn, mặc định 0 | N | N | N | Cột: `Mã CĐR`, `Phát biểu rút gọn`, `Mức độ đóng góp`, `Số câu yêu cầu`. Tổng các dòng phải bằng tổng số câu của bộ (BR.07) | Ẩn cả khối khi môn chưa khai chuẩn đầu ra |
| 21  | TBG.21 | Gợi ý chuẩn theo chương của tài liệu | Badge/Text display | nvarchar | 100 | Hiển thị khi tài liệu nguồn đã gắn chương | N | Y | N | VD: *"Chương 4 phục vụ CLO1 — đã đặt lên đầu danh sách"*; lấy từ ánh xạ chương trong đề cương (BR.08) | |
| 22  | TBG.22 | Dòng nhắc môn chưa khai chuẩn đầu ra | Inline notice | nvarchar | 200 | Chỉ hiện khi môn chưa có chuẩn nào *Đang dùng* | N | Y | N | *"Môn học chưa khai chuẩn đầu ra. Câu hỏi sinh ra sẽ không gắn chuẩn. Khai tại tab Chuẩn đầu ra môn học."* | Không chặn thao tác sinh đề |

---

### Khối 2 — Số lượng & phân bổ thang đo Bloom

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------- | -------- | --------- | ------ | -------------------------- | ----- |
| 7   | TBG.07 | Tổng số câu hỏi | Stepper (+/-) | int | 1-2 số | Mặc định 20 | Y | N | N | Khoảng hợp lệ 1-50 | |
| 8   | TBG.08 | Tỷ lệ Nhận biết (%) | Stepper/Slider | int | 1-3 số | Mặc định 30% | Y | N | N | 0-100, dùng cùng Thông hiểu + Vận dụng = 100 | |
| 9   | TBG.09 | Tỷ lệ Thông hiểu (%) | Stepper/Slider | int | 1-3 số | Mặc định 40% | Y | N | N | 0-100 | |
| 10  | TBG.10 | Tỷ lệ Vận dụng (%) | Stepper/Slider | int | 1-3 số | Mặc định 30% | Y | N | N | 0-100 | |
| 11  | TBG.11 | Số câu mỗi mức (hiển thị) | Text display | int | N/A | Tính tự động | Y | Y | N | VD: "6 câu" / "8 câu" / "6 câu", làm tròn dồn vào Thông hiểu | |
| 12  | TBG.12 | Thông báo đạt 100% | Validation message | nvarchar | 50 | "✓ Tổng phân bổ đạt đúng 100%" | Y | Y | N | Đổi sang cảnh báo đỏ khi tổng ≠ 100% | |

### Khối 3 — Ràng buộc sư phạm & định dạng

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------- | -------- | --------- | ------ | -------------------------- | ----- |
| 13  | TBG.13 | Tự động sinh Lời giải & trích dẫn trang | Checkbox | bit | N/A | Mặc định tích, không cho bỏ | Y | Y | N | Luôn bật theo BR-09/BR-33, hiển thị để giảng viên biết | |
| 14  | TBG.14 | Quét trùng lặp ≥ 90% với ngân hàng | Checkbox | bit | N/A | Mặc định tích, không cho bỏ | Y | Y | N | Luôn bật theo BR-16 | |
| 15  | TBG.15 | Ngôn ngữ đầu ra | Combobox | nvarchar | 20 | Mặc định *Tiếng Việt* | Y | N | N | Danh sách: Tiếng Việt, Tiếng Anh | |
| 16  | TBG.16 | Ghi chú trọng tâm cho AI | Textarea | nvarchar | 500 | Placeholder: *"Tập trung sâu vào..."* | N | N | N | Tùy chọn, không giới hạn nội dung cụ thể | |

### Khối 4 — Hành động

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------- | -------- | --------- | ------ | -------------------------- | ----- |
| 17  | TBG.17 | Hủy thao tác | Button | N/A | N/A | | N | N | N | Đóng màn, không lưu gì | |
| 18  | TBG.18 | Bắt đầu sinh {N} câu hỏi bằng AI | Button | N/A | N/A | Label động theo TBG.07 | N | N | N | Disabled khi còn ràng buộc chưa đạt (TBG.NL.01-06) | |

---

## 9. Giao diện

- **Hình ảnh / Mockup:** Figma frame `SCR-QG-01 — AI Quiz Generation Configuration`.
- **Link Figma (màn hình chính):** https://www.figma.com/design/7dg586TbNk80UwW1zUFFYd/GR2---PXT?node-id=42-328
- **Link Figma (modal nếu có):** Không có modal riêng cho chức năng này.

---

## 10. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | --------------- | ----------------- | ----- |
| QLTN | Bước 1 | Thao tác / Tự động | Giảng viên đã đăng nhập, được phân công giảng dạy môn học | Yêu cầu sinh đề được đẩy vào hàng đợi, trạng thái "Đang sinh (Queue)" | Tải bài giảng và cấu hình sinh đề — điểm vào của toàn bộ luồng Quản lý trắc nghiệm |
