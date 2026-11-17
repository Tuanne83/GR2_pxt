---
type: fc-function
module: LTHT
fc_code: FC.LTHT.GSL
feature: ai-learning-path
status: draft
updated: 2026-11-15
links:
  - docs/ai-learning-path/srs/MD.LTHT.md
  - docs/ai-learning-path/srs/ai-learning-path-userflow.md
  - docs/ai-learning-path/ai-learning-path-brd.md
---

# FC.LTHT.GSL - Lộ trình học tập cá nhân hóa - Giám sát lộ trình lớp học

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------ | -------------- | -------- |
| 1 | 2026-11-15 | @pxt | Khởi tạo tài liệu đặc tả chức năng Giám sát lộ trình lớp học |
| 2 | 2026-11-17 | @pxt | Bổ sung bảng mức làm chủ theo chuẩn đầu ra của lớp, suy từ chuẩn của câu hỏi trong ngân hàng QLTN (BR-13 của MD.LTHT) |
| 2 | 2026-11-15 | @senior-ba, @qa-reviewer, @tech-reviewer | Rà soát & cập nhật theo kết quả phản biện: xử lý mẫu số bằng 0 trên biểu đồ nhiệt khi chủ đề chưa có lượt thi, phân biệt cảnh báo ngân hàng đề `< 15` câu và `< 5` câu (`E-LP-05`), làm rõ công thức tính tiến độ trung bình & điểm kiểm chứng trung bình, và sắp xếp mặc định ưu tiên sinh viên Cần trợ giúp |

---

## 2. Định nghĩa

Chức năng **Giám sát lộ trình lớp học** (`FC.LTHT.GSL`) cung cấp cho **Giảng viên phụ trách lớp học phần** bảng điều khiển tổng hợp ở chế độ chỉ xem (*Read-only Dashboard* - `SCR-LP-04`) để theo dõi tiến độ tự học của cả lớp, phát hiện sớm danh sách sinh viên đang bị gắn cờ đỏ **Cần trợ giúp** (*At-risk* do trượt bài kiểm chứng năng lực từ 3 lần liên tiếp trở lên) và quan sát **Biểu đồ nhiệt (Heatmap)** các chương/chủ đề có tỷ lệ trượt cao nhất lớp nhằm kịp thời phụ đạo cá nhân hoặc bố trí giảng bù trên lớp trước kỳ thi.

Khi giảng viên mở mục **Giám sát lộ trình lớp** trong học phần mình phụ trách, hệ thống tổng hợp dữ liệu lộ trình hiện hành (*Đang thực hiện* hoặc *Hoàn thành*, không tính các bản *Đã lưu trữ*) của toàn bộ sinh viên trong lớp để hiển thị các chỉ số thống kê tổng quan, biểu đồ nhiệt tỷ lệ trượt kiểm chứng theo từng chương/chủ đề và bảng danh sách sinh viên kèm tiến độ hoàn thành (`%`), điểm kiểm chứng trung bình, chủ đề đang học và trạng thái cờ cảnh báo. Giảng viên chỉ có quyền xem (*Read-only*) để nắm bắt tình hình học tập và hỗ trợ sư phạm; hệ thống tuyệt đối không cho phép giảng viên chỉnh sửa, mở khóa hộ hay xóa lộ trình cá nhân của sinh viên.

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| FC.LTHT.GSL.CB.01 | **Người dùng (Giảng viên):** Truy cập vào không gian quản lý của lớp học phần mình được phân công phụ trách và chọn tab **Giám sát lộ trình lớp**. | Thao tác |
| FC.LTHT.GSL.CB.02 | **Hệ thống:** Kiểm tra quyền hạn của người dùng (bắt buộc là Giảng viên được phân công phụ trách lớp học phần đó) và truy vấn dữ liệu lộ trình học tập hiện hành (*Đang thực hiện* hoặc *Hoàn thành*) của toàn bộ sinh viên trong danh sách lớp. | Tự động |
| FC.LTHT.GSL.CB.03 | **Hệ thống:** Hiển thị màn hình **Bảng điều khiển Giám sát Lộ trình của Lớp** (`SCR-LP-04`) ở chế độ chỉ xem (*Read-only*) gồm 3 khu vực: (1) Thẻ thống kê nhanh toàn lớp (Số sinh viên đã tạo lộ trình, Tỷ lệ hoàn thành trung bình của lớp, Số sinh viên đang có cờ đỏ *Cần trợ giúp*); (2) Biểu đồ nhiệt (*Heatmap*) thống kê tỷ lệ trượt kiểm chứng theo từng chương/chủ đề của môn học; (3) Bảng danh sách sinh viên (sắp xếp mặc định đưa các sinh viên đang có cờ đỏ *Cần trợ giúp* lên đầu danh sách) kèm bộ lọc và thanh tìm kiếm. | Tự động |
| FC.LTHT.GSL.CB.04 | **Người dùng (Giảng viên):** Quan sát **Biểu đồ nhiệt (Heatmap)** để nhận diện chương/chủ đề có tỷ lệ sinh viên trượt bài kiểm chứng năng lực cao nhất lớp, hoặc bấm chọn bộ lọc **Cần trợ giúp (At-risk)** trên bảng danh sách sinh viên. | Thao tác |
| FC.LTHT.GSL.CB.05 | **Hệ thống:** Lọc và hiển thị danh sách các sinh viên đang có cờ đỏ **Cần trợ giúp** (trượt kiểm chứng liên tiếp $\ge 3$ lần tại ít nhất một chủ đề trên lộ trình hiện hành), làm nổi bật tên chủ đề sinh viên đang bị kẹt, số lần trượt liên tiếp hiện tại và điểm của lần kiểm chứng gần nhất. | Tự động |
| FC.LTHT.GSL.CB.06 | **Người dùng (Giảng viên):** Nhấp vào một dòng sinh viên đã tạo lộ trình trong danh sách để mở xem chi tiết tiến độ từng tuần trong lộ trình của sinh viên đó ở chế độ chỉ xem, từ đó nắm rõ những câu/khái niệm sinh viên đang hổng để chủ động liên hệ phụ đạo hoặc giảng giải thêm trên lớp. | Thao tác |

---

## 4. Bước thay thế (Alternate Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.LTHT.GSL.TD.01 | **Lớp học hiện không có sinh viên nào bị gắn cờ Cần trợ giúp (Empty State tích cực):** Tại `CB.03` hoặc khi giảng viên bật bộ lọc *Cần trợ giúp* tại `CB.05`, nếu số lượng sinh viên đang có cờ đỏ *Cần trợ giúp* trong lớp bằng `0` → **Hệ thống** hiển thị khung trạng thái trống tích cực (*Positive Empty State*): *"Tuyệt vời! Hiện không có sinh viên nào cần hỗ trợ"* (`AC.11`). | Tự động | CB.03 / CB.05 | Kết thúc |
| FC.LTHT.GSL.TD.02 | **Tìm kiếm và lọc danh sách sinh viên theo trạng thái lộ trình:** Tại `CB.04`, **Giảng viên** nhập Mã số sinh viên (MSSV) / Họ tên vào ô tìm kiếm hoặc chọn lọc theo trạng thái lộ trình (*Tất cả*, *Cần trợ giúp*, *Đang thực hiện*, *Hoàn thành 100%*, *Chưa tạo lộ trình*) → **Hệ thống** cập nhật bảng danh sách sinh viên khớp với điều kiện lọc ngay lập tức. | Tương tác | CB.03 | CB.04 / CB.06 |
| FC.LTHT.GSL.TD.03 | **Cảnh báo chương/chủ đề thiếu câu hỏi Đánh giá quá trình (`< 15` câu hoặc `< 5` câu):** Tại `CB.03`, nếu môn học có chương/chủ đề hiện chỉ có dưới `15` câu hỏi mang nhãn *Đánh giá quá trình (Quiz tuần)* trong ngân hàng câu hỏi → **Hệ thống** hiển thị nhãn nhắc màu vàng cam (`Cảnh báo: Chỉ có {Q}/15 câu hỏi khuyến nghị`) hoặc nhãn cảnh báo khẩn màu đỏ nếu `< 5` câu (`Khẩn cấp: Dưới 5 câu hỏi - Sinh viên không thể làm bài kiểm chứng E-LP-05`) ngay trên biểu đồ chủ đề kèm liên kết nhanh để giảng viên chuyển sang phân hệ Quản lý trắc nghiệm (`MD.QLTN`) bổ sung câu hỏi (`BR-07` của `MD.LTHT`). | Tự động | CB.03 | CB.06 |

---

## 5. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.LTHT.GSL.NL.01 | **Người dùng không phải Giảng viên phụ trách lớp học phần truy cập đường dẫn trực tiếp:** Tại `CB.02`, nếu sinh viên hoặc giảng viên không được phân công phụ trách lớp học phần đó cố tình truy cập đường dẫn màn hình `SCR-LP-04` → **Hệ thống** chặn truy cập ngay lập tức, trả về thông báo từ chối quyền truy cập (*"Bạn không có quyền truy cập bảng giám sát của lớp học phần này"*) và điều hướng về trang chủ môn học. | Tự động | CB.02 | Kết thúc |
| FC.LTHT.GSL.NL.02 | **Chưa có sinh viên nào trong lớp khởi tạo lộ trình học tập:** Tại `CB.02` – `CB.03`, nếu đầu học kỳ chưa có sinh viên nào trong lớp tạo lộ trình (`S = 0`) → **Hệ thống** hiển thị các thẻ thống kê ở mức `0%` và hiển thị thông báo hướng dẫn: *"Hiện chưa có sinh viên nào trong lớp khởi tạo lộ trình học tập. Khuyến khích sinh viên hoàn thành bài kiểm tra trắc nghiệm đầu tiên để bắt đầu thiết lập lộ trình."* | Tự động | CB.02 / CB.03 | Kết thúc |

---

## 6. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ---------------- | -------- |
| 1 | BR.GSL.01 | **Phân quyền chỉ xem (Read-only) nghiêm ngặt đối với Giảng viên phụ trách (Tham chiếu `BR-12` của `MD.LTHT`):** Chỉ giảng viên được phân công phụ trách lớp học phần mới được truy cập `SCR-LP-04` của lớp đó. Trên toàn bộ màn hình giám sát và khung xem chi tiết lộ trình của từng sinh viên, giảng viên chỉ có quyền xem (*Read-only*); hệ thống tuyệt đối không cung cấp bất kỳ nút hay thao tác nào cho phép giảng viên sửa mục tiêu, mở khóa tuần học hộ, thay đổi điểm kiểm chứng hoặc xóa lộ trình cá nhân của sinh viên. | Hệ thống / Giảng viên |
| 2 | BR.GSL.02 | **Đồng bộ tự động cờ đỏ Cần trợ giúp (Tham chiếu `BR-08` của `MD.LTHT`):** Sinh viên có bất kỳ chủ đề nào trong lộ trình đang thực hiện có số lần trượt kiểm chứng liên tiếp `>= 3` lần sẽ tự động xuất hiện trong danh sách lọc *Cần trợ giúp* kèm tên chủ đề bị kẹt. Ngay khi sinh viên tự ôn tập và thi đạt `>= 7.0/10` (`>= 70%`) tại chủ đề đó (hoặc tự xác nhận hoàn thành khi thiếu câu hỏi `E-LP-05` và không còn chủ đề nào trượt `>= 3` lần), cờ đỏ *Cần trợ giúp* tự động được gỡ bỏ khỏi bảng điều khiển của giảng viên. | Hệ thống |
| 4 | BR.GSL.04 | **Mức làm chủ theo chuẩn đầu ra (Tham chiếu `BR-13` của `MD.LTHT`):** Bảng mức làm chủ theo chuẩn tính trực tiếp từ các lượt kiểm chứng đã nộp của lớp, ghép mỗi câu với chuẩn đầu ra của câu hỏi gốc trong ngân hàng `MD.QLTN`; LTHT không lưu lại chuẩn nên đổi chuẩn của câu hỏi bên QLTN thì bảng này tự khớp theo. Chuẩn chưa có câu kiểm chứng nào hiển thị *"Chưa có dữ liệu"*, không tính vào trung bình. Môn chưa khai chuẩn đầu ra thì ẩn cả bảng. | Hệ thống |
| 3 | BR.GSL.03 | **Cách tính Biểu đồ nhiệt (Heatmap) chủ đề yếu nhất lớp và xử lý mẫu số bằng 0:** Tỷ lệ trượt kiểm chứng của mỗi chương/chủ đề trên biểu đồ nhiệt được tính bằng `(Tổng số lượt làm bài kiểm chứng đạt < 7.0/10 của chủ đề đó trong lớp / Tổng số lượt làm bài kiểm chứng của chủ đề đó trong lớp) × 100%`. Nếu chủ đề chưa có sinh viên nào làm bài kiểm chứng (`Tổng số lượt thi = 0`), hệ thống hiển thị nhãn trung tính màu xám `Chưa có dữ liệu (0 lượt thi)`. Khi có dữ liệu (`>= 1` lượt thi), hệ thống phân tầng màu trực quan (Xanh lá: `< 20%`, Vàng cam: `20% – 40%`, Đỏ đậm: `> 40%`) để giảng viên nhận biết ngay chương cần giảng bù. | Hệ thống |

---

## 7. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `FC.LTHT.GSL.XX` với `XX` = STT (2 chữ số). Màn hình áp dụng: `SCR-LP-04` (*Bảng điều khiển Giám sát Lộ trình của Lớp - Read-only*).

### 7.1. Khối Thẻ Thống kê tổng quan & Biểu đồ nhiệt chủ đề (Overview KPI Cards & Topic Heatmap)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 1 | FC.LTHT.GSL.01 | Thẻ Số sinh viên đã tạo lộ trình | KPI Metric Card | varchar | 50 | Định dạng: `{S}/{Tổng SV lớp} sinh viên ({P}%)` | Y | Y | N | Hiển thị số lượng và tỷ lệ sinh viên trong lớp học phần đang có lộ trình học tập (*Đang thực hiện* hoặc *Hoàn thành*) | |
| 2 | FC.LTHT.GSL.02 | Thẻ Tiến độ hoàn thành trung bình của lớp | KPI Metric Card | decimal(5,2) | 10 | Định dạng: `{Avg_P}%` (Mặc định `0%` khi `S = 0`) | Y | Y | N | Trung bình cộng tỷ lệ hoàn thành lộ trình (`%`) trên phiên bản lộ trình hiện hành (*Đang thực hiện* hoặc *Hoàn thành*, không tính bản *Đã lưu trữ*) của `{S}` sinh viên đã khởi tạo lộ trình trong lớp | |
| 3 | FC.LTHT.GSL.03 | Thẻ Số sinh viên Cần trợ giúp (At-risk) | KPI Metric Card | int | 5 | Định dạng: `{R} sinh viên cần hỗ trợ` | Y | Y | N | Đếm số sinh viên hiện đang có cờ đỏ *Cần trợ giúp* (trượt kiểm chứng $\ge 3$ lần liên tiếp). Nhấp vào thẻ để lọc nhanh danh sách bên dưới | |
| 4 | FC.LTHT.GSL.04 | Biểu đồ nhiệt (Heatmap) tỷ lệ trượt theo chủ đề | Heatmap Chart / Bar Grid | N/A | N/A | Hiển thị danh sách tất cả chương/chủ đề của môn học | Y | Y | N | Hiển thị tên chương/chủ đề, số sinh viên đã học đến chủ đề đó, tỷ lệ lượt trượt kiểm chứng (`%` hoặc `Chưa có dữ liệu (0 lượt thi)` màu xám), màu cảnh báo nhiệt và nhãn cảnh báo vàng (`< 15` câu) / đỏ khẩn cấp (`< 5` câu - `E-LP-05`) kèm liên kết sang `MD.QLTN` | Tuân thủ `BR.GSL.03`, `TD.03` |

### 7.2. Khối Bộ lọc, Bảng danh sách Sinh viên & Khung xem chi tiết Read-only (Student Monitoring Table)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 5 | FC.LTHT.GSL.05 | Ô tìm kiếm sinh viên | Search Input | nvarchar | 100 | Placeholder: *Tìm theo MSSV hoặc Họ tên sinh viên...* | N | N | N | Lọc tức thì bảng danh sách sinh viên theo mã số sinh viên hoặc họ tên | |
| 6 | FC.LTHT.GSL.06 | Bộ lọc nhanh trạng thái & Cờ Cần trợ giúp | Filter Tabs / Combobox | varchar | 50 | Mặc định: `Tất cả`; Nút bật nhanh: `🚩 Cần trợ giúp ({R})` | Y | N | N | Các lựa chọn lọc: `Tất cả`, `🚩 Cần trợ giúp (At-risk)`, `Đang thực hiện`, `Hoàn thành 100%`, `Chưa tạo lộ trình` | |
| 7 | FC.LTHT.GSL.07 | Bảng danh sách tiến độ lộ trình sinh viên | Data Table | N/A | N/A | Phân trang mặc định `20 dòng/trang`; sắp xếp mặc định đưa `🚩 Cần trợ giúp` lên đầu | Y | Y | N | Các cột: `STT`, `MSSV`, `Họ và tên`, `Điểm mục tiêu` (`--` nếu chưa tạo), `Tiến độ hoàn thành (%)`, `Tuần/Chủ đề hiện tại`, `Điểm kiểm chứng TB` (trung bình cộng điểm cao nhất của các chủ đề đã làm bài kiểm chứng trên lộ trình hiện hành; không tính chủ đề tự xác nhận `E-LP-05`; hiển thị `--` nếu chưa làm bài nào), `Trạng thái / Cờ cảnh báo` (`🚩 Cần trợ giúp: Trượt {K} lần tại {Tên chủ đề}`) | Chế độ chỉ xem (*Read-only*) |
| 8 | FC.LTHT.GSL.08 | Khung Trạng thái trống (Khi `R = 0` hoặc `S = 0`) | Empty State Box | nvarchar | 300 | Hiển thị khi lọc `Cần trợ giúp` mà `R = 0` (`TD.01`) hoặc cả lớp chưa ai tạo lộ trình (`NL.02`) | N | Y | N | Khi `R = 0`: *"Tuyệt vời! Hiện không có sinh viên nào cần hỗ trợ"* (`AC.11`). Khi `S = 0`: *"Hiện chưa có sinh viên nào trong lớp khởi tạo lộ trình học tập..."* (`NL.02`) | |
| 10 | FC.LTHT.GSL.10 | Bảng mức làm chủ theo chuẩn đầu ra của lớp | Data Table | N/A | N/A | Tính từ các lượt kiểm chứng đã nộp | N | Y | N | Cột: `Mã CĐR`, `Phát biểu rút gọn`, `Số câu đã làm`, `Tỷ lệ đúng %`, `Số sinh viên dưới ngưỡng`. Chuẩn có tỷ lệ thấp được làm nổi bật; chuẩn chưa có dữ liệu hiển thị *"Chưa có dữ liệu"* (`BR.GSL.04`) | Ẩn khi môn chưa khai chuẩn đầu ra |
| 9 | FC.LTHT.GSL.09 | Ngăn kéo / Hộp thoại Xem chi tiết lộ trình sinh viên | Read-only Drawer / Modal | N/A | N/A | Mở khi giảng viên nhấp vào 1 dòng sinh viên đã tạo lộ trình (vô hiệu hóa với dòng `Chưa tạo lộ trình`) | N | Y | N | Hiển thị toàn bộ các tuần học, điểm từng lần làm bài kiểm chứng và các câu hỏi sinh viên làm sai ở chế độ **Chỉ xem (Read-only)** (không có nút sửa/xóa) | Tuân thủ `BR.GSL.01` |

---

## 8. Giao diện

- **Màn hình tương ứng trên User Flow:** `SCR-LP-04` (*Bảng điều khiển Giám sát Lộ trình của Lớp - Read-only*) trong [docs/ai-learning-path/srs/ai-learning-path-userflow.md](../ai-learning-path-userflow.md).
- **Thiết bị hỗ trợ:** Tối ưu cho màn hình máy tính để bàn (*Desktop* `>= 1024px`) của Giảng viên.

---

## 9. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | -------------- | --------------- | ----- |
| MD.LTHT | Bước 7 | Thao tác | Giảng viên đã đăng nhập và được phân công phụ trách lớp học phần; cờ cảnh báo *Cần trợ giúp* và tiến độ từ Bước 5 đã được đồng bộ. | Giảng viên xem được tiến độ tự học của cả lớp, danh sách sinh viên có cờ *Cần trợ giúp* và biểu đồ nhiệt các chủ đề yếu nhất lớp ở chế độ chỉ xem để kịp thời phụ đạo hoặc giảng bù. | Giảng viên phụ trách lớp mở bảng điều khiển `SCR-LP-04` để giám sát tiến độ, lọc sinh viên cần trợ giúp và phân tích biểu đồ nhiệt chủ đề yếu. |
