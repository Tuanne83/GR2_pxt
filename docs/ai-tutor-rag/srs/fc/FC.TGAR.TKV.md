---
type: fc-function
module: TGAR
fc_code: FC.TGAR.TKV
feature: ai-tutor-rag
status: draft
updated: 2026-11-15
links:
  - docs/ai-tutor-rag/srs/MD.TGAR.md
  - docs/ai-tutor-rag/srs/ai-tutor-rag-userflow.md
  - docs/ai-tutor-rag/ai-tutor-rag-brd.md
---

# FC.TGAR.TKV - Trợ giảng ảo hỏi đáp tài liệu môn học - Bảng điều khiển thống kê chủ đề thắc mắc ẩn danh

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------ | -------------- | -------- |
| 1 | 2026-11-15 | @pxt | Khởi tạo tài liệu đặc tả chức năng Bảng điều khiển thống kê chủ đề thắc mắc ẩn danh |
| 2 | 2026-11-15 | @senior-ba, @qa-reviewer, @tech-reviewer | Rà soát & cập nhật theo kết quả phản biện: bổ sung công thức tính `Tỷ lệ Ngoài phạm vi (%)` và loại trừ câu hỏi ngoài phạm vi khỏi Biểu đồ Top 5 chủ đề học liệu, lọc bỏ chuỗi định danh cá nhân trong văn bản câu hỏi đại diện, tách bảng `7.1` & `7.2`, bổ sung khung phân rã 3 lý do `Chưa hữu ích` (`FC.TGAR.TKV.05`) và chuẩn hóa kiểu `nvarchar` |

---

## 2. Định nghĩa

Chức năng **Bảng điều khiển thống kê chủ đề thắc mắc ẩn danh** (`FC.TGAR.TKV`) cung cấp cho **Giảng viên phụ trách lớp học phần** màn hình phân tích dữ liệu học tập cấp độ toàn lớp (`SCR-TR-04`), hiển thị biểu đồ **Top 5 chủ đề / từ khóa học liệu được sinh viên hỏi nhiều nhất**, biểu đồ xu hướng mật độ câu hỏi theo thời gian, tỷ lệ đánh giá hữu ích (*Thumbs Up %*) và danh sách các cụm câu hỏi phổ biến đại diện mà **bảo mật ẩn danh 100% danh tính cá nhân của sinh viên**.

Toàn bộ dữ liệu câu hỏi phát sinh trong lớp học phần (bao gồm cả câu hỏi từ các phiên đang hoạt động và các phiên đã được sinh viên xóa mềm theo `BR-09` của `MD.TGAR`) đều được cắt bỏ hoàn toàn thông tin định danh cá nhân (Họ tên, MSSV, Email) trước khi gom cụm ngữ nghĩa theo chương/chủ đề để đưa lên bảng điều khiển `SCR-TR-04`. Nhờ đó, sinh viên hoàn toàn yên tâm đặt mọi câu hỏi cơ bản mà không sợ bị đánh giá năng lực cá nhân, trong khi giảng viên nắm bắt chính xác những phần bài giảng cả lớp đang vướng mắc để kịp thời giải thích sâu hơn trên lớp hoặc bấm chuyển sang tạo **Câu trả lời chuẩn đã ghim** (`FC.TGAR.GHM`).

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| FC.TGAR.TKV.CB.01 | **Người dùng (Giảng viên):** Truy cập không gian quản lý của lớp học phần mình được phân công phụ trách và chọn mục **Thống kê Thắc mắc & Ghim FAQ** (`SCR-TR-04`). | Thao tác |
| FC.TGAR.TKV.CB.02 | **Hệ thống:** Kiểm tra quyền giảng viên phụ trách lớp (`BR-12` của `MD.TGAR`) và tổng hợp dữ liệu câu hỏi đã ẩn danh của lớp học phần theo khoảng thời gian mặc định (*7 ngày gần nhất*). | Tự động |
| FC.TGAR.TKV.CB.03 | **Hệ thống:** Hiển thị màn hình **Bảng điều khiển Thống kê Thắc mắc Ẩn danh** (`SCR-TR-04`) gồm 4 khu vực: (1) Các thẻ chỉ số tổng quan (Tổng số lượt hỏi của lớp, Tỷ lệ đánh giá Hữu ích 👍 `%`, Tỷ lệ câu hỏi ngoài phạm vi `%`, Số câu trả lời chuẩn đã ghim); (2) Biểu đồ cột ngang **Top 5 chủ đề / chương bài giảng được hỏi nhiều nhất**; (3) Biểu đồ đường biến động số lượng câu hỏi theo từng ngày; (4) Danh sách các cụm câu hỏi thắc mắc phổ biến trong phạm vi học liệu đã ẩn danh. | Tự động |
| FC.TGAR.TKV.CB.04 | **Người dùng (Giảng viên):** Chọn bộ lọc khoảng thời gian (*7 ngày qua*, *30 ngày qua*, *Toàn học kỳ*) hoặc nhấp vào một cột chủ đề trong **Top 5 chủ đề thắc mắc nhiều nhất** (ví dụ: *"Chương 3: Thuật toán định thời CPU — 84 lượt hỏi"*). | Thao tác |
| FC.TGAR.TKV.CB.05 | **Hệ thống:** Lọc danh sách bên dưới để hiển thị các mẫu câu hỏi đại diện (đã ẩn danh 100%) thuộc chủ đề vừa chọn kèm số lượt sinh viên hỏi tương tự và trang tài liệu liên quan, cùng nút hành động **Soạn & Ghim câu trả lời chuẩn** chuyển tiếp sang chức năng `FC.TGAR.GHM`. | Tự động |

---

## 4. Bước thay thế (Alternate Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.TGAR.TKV.TD.01 | **Xem thống kê lý do phản hồi Chưa hữu ích (👎 Thumbs Down):** Tại `CB.03`, **Giảng viên** nhấp vào thẻ **Tỷ lệ đánh giá Hữu ích** → **Hệ thống** mở khung phân rã số lượng phản hồi *Chưa hữu ích* (`FC.TGAR.TKV.05`) theo 3 nhóm lý do (*Trích dẫn sai trang*, *Giải thích khó hiểu*, *Thông tin chưa đủ*) kèm tên tài liệu liên quan để giảng viên biết tài liệu nào cần cập nhật rõ hơn hoặc cần ghim câu trả lời mẫu (`FC.TGAR.GHM`). | Tương tác | CB.03 | Kết thúc (Hoặc chuyển sang `FC.TGAR.GHM`) |
| FC.TGAR.TKV.TD.02 | **Lớp học phần chưa phát sinh câu hỏi nào trong khoảng thời gian lọc (Empty State):** Tại `CB.02` – `CB.03`, nếu trong khoảng thời gian đã chọn chưa có sinh viên nào đặt câu hỏi cho Trợ giảng ảo → **Hệ thống** hiển thị các thẻ chỉ số ở mức `0` (Tỷ lệ hữu ích hiển thị `--`) và hiển thị khung trạng thái trống: *"Chưa có dữ liệu câu hỏi nào của lớp trong khoảng thời gian này."* | Tự động | CB.02 | Kết thúc |

---

## 5. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.TGAR.TKV.NL.01 | **Người dùng không phải Giảng viên phụ trách lớp học phần truy cập:** Tại `CB.02`, nếu sinh viên hoặc giảng viên không được phân công phụ trách lớp học phần cố truy cập đường dẫn `SCR-TR-04` → **Hệ thống** chặn truy cập ngay lập tức theo `BR-12` của `MD.TGAR` và điều hướng về trang chủ môn học. | Tự động | CB.02 | Kết thúc |

---

## 6. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ---------------- | -------- |
| 1 | BR.TKV.01 | **Bảo mật ẩn danh 100% danh tính sinh viên trên mọi báo cáo (Tham chiếu `BR-10` của `MD.TGAR`):** Trên toàn bộ màn hình `SCR-TR-04` và dữ liệu trả về cho giảng viên, hệ thống tuyệt đối không hiển thị Họ tên, Mã số sinh viên (MSSV), Email, mã phiên trò chuyện cá nhân hay bất kỳ thông tin nào có thể suy luận ra danh tính người hỏi. Trước khi lưu và hiển thị câu hỏi đại diện của cụm chủ đề, hệ thống tự động lọc/che mọi mẫu thông tin cá nhân (Email, Số điện thoại, MSSV) nếu sinh viên vô tình gõ trong nội dung câu hỏi. | Hệ thống |
| 2 | BR.TKV.02 | **Tổng hợp đầy đủ cả câu hỏi thuộc phiên đã xóa mềm và tách biệt câu hỏi ngoài phạm vi (Tham chiếu `BR-04`, `BR-09` của `MD.TGAR`):** Số liệu tổng số lượt hỏi và biểu đồ Top 5 chủ đề thắc mắc tính cả các câu hỏi thuộc các phiên trò chuyện đã bị sinh viên xóa mềm khỏi giao diện cá nhân. Biểu đồ **Top 5 chủ đề bài giảng** và **Bảng cụm câu hỏi phổ biến** chỉ gom cụm trên các câu hỏi hợp lệ **nằm trong phạm vi học liệu của lớp** (qua được cổng chặn hai tầng của `BR-04`, hoặc khớp Pinned FAQ); các câu hỏi bị từ chối ngoài phạm vi (`E-TR-03`) chỉ dùng để tính chỉ số `Tỷ lệ Ngoài phạm vi (%)`. | Hệ thống |
| 3 | BR.TKV.03 | **Cách tính Tỷ lệ đánh giá Hữu ích, Tỷ lệ Ngoài phạm vi và xử lý mẫu số bằng 0:** (1) `Tỷ lệ đánh giá Hữu ích (%) = (Tổng số lượt bấm Hữu ích 👍 / Tổng số lượt câu trả lời có sinh viên bấm 👍 hoặc 👎) × 100%` (làm tròn 1 chữ số thập phân; nếu chưa có đánh giá nào thì hiển thị `-- (Chưa có đánh giá)`); (2) `Tỷ lệ Ngoài phạm vi (%) = (Số lượt hỏi bị từ chối E-TR-03 / Tổng số lượt hỏi đã xử lý trong kỳ) × 100%` (nếu tổng số lượt hỏi bằng `0` thì hiển thị `0%`). | Hệ thống |

---

## 7. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `FC.TGAR.TKV.XX` với `XX` = STT (2 chữ số). Màn hình áp dụng: Khu vực Thống kê ẩn danh trên `SCR-TR-04` (*Dashboard Thống kê Chủ đề Thắc mắc & Ghim Câu trả lời chuẩn*).

### 7.1. Khối Bộ lọc, Thẻ Chỉ số Tổng quan & Biểu đồ Thống kê (KPI Cards & Analytics Charts)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 1 | FC.TGAR.TKV.01 | Bộ lọc khoảng thời gian thống kê | Segmented Control / Select | nvarchar | 50 | Mặc định: `7 ngày qua`; Tùy chọn: `30 ngày qua`, `Toàn học kỳ` | Y | N | N | Làm mới toàn bộ thẻ KPI và biểu đồ trên `SCR-TR-04` theo kỳ hạn chọn | |
| 2 | FC.TGAR.TKV.02 | Cụm 4 Thẻ chỉ số tổng quan (KPI Cards) | KPI Metric Grid | nvarchar | 100 | Hiển thị: `Tổng lượt hỏi`, `Tỷ lệ Hữu ích (%)`, `Tỷ lệ Ngoài phạm vi (%)`, `Số câu đã ghim` | Y | Y | N | Nếu chưa có đánh giá nào thì thẻ Tỷ lệ Hữu ích hiển thị `-- (Chưa có đánh giá)` (`BR.TKV.03`) | |
| 3 | FC.TGAR.TKV.03 | Biểu đồ cột ngang Top 5 Chủ đề / Từ khóa được hỏi nhiều nhất | Horizontal Bar Chart | N/A | N/A | Xếp hạng từ cao xuống thấp (Tối đa 5 chủ đề dẫn đầu; nếu bằng lượt hỏi thì ưu tiên chủ đề có câu hỏi mới nhất) | Y | Y | N | Hiển thị tên chương/chủ đề trong phạm vi học liệu, số lượt hỏi và tỷ lệ `%`; nhấp vào cột để lọc danh sách câu hỏi đại diện | Đáp ứng `AC.11` |
| 4 | FC.TGAR.TKV.04 | Biểu đồ đường Xu hướng mật độ câu hỏi theo thời gian | Line Chart | N/A | N/A | Trục hoành: Ngày; Trục tung: Số lượt hỏi | Y | Y | N | Giúp giảng viên quan sát các đợt cao điểm sinh viên ôn tập trước kỳ kiểm tra/thi | Đáp ứng `AC.11` |
| 5 | FC.TGAR.TKV.05 | Khung phân rã lý do đánh giá Chưa hữu ích (`👎`) | Popover / Breakdown Card | nvarchar | 500 | Mở khi giảng viên nhấp vào thẻ `Tỷ lệ Hữu ích (%)` (`TD.01`) | N | Y | N | Hiển thị số lượt và tỷ lệ `%` của 3 nhóm lý do (`Trích dẫn sai trang`, `Giải thích khó hiểu`, `Thông tin chưa đủ`) kèm tên tài liệu liên quan và góp ý đã ẩn danh | Hỗ trợ `TD.01` |

### 7.2. Khối Bảng Cụm Câu hỏi Phổ biến Ẩn danh & Trạng thái Trống (Anonymized Topic Table & Empty State)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 6 | FC.TGAR.TKV.06 | Danh sách Cụm câu hỏi thắc mắc phổ biến (Ẩn danh 100%) | Anonymized Topic Table | nvarchar | 500 | Sắp xếp theo tần suất hỏi giảm dần | Y | Y | N | Các cột: `Chủ đề / Chương`, `Câu hỏi đại diện (Đã ẩn danh)`, `Số lượt hỏi tương tự`, `Tài liệu & Trang liên quan`, `Trạng thái Ghim FAQ`, `Thao tác` | Tuyệt đối không có cột Tên/MSSV (`BR.TKV.01`) |
| 7 | FC.TGAR.TKV.07 | Soạn & Ghim câu trả lời chuẩn | Action Button | N/A | N/A | Hiển thị trên từng dòng cụm chủ đề của bảng `FC.TGAR.TKV.06` | N | N | N | Nhấn để mở hộp thoại biên soạn Pinned FAQ (`FC.TGAR.GHM`) với câu hỏi đại diện và tài liệu gợi ý được điền sẵn (`CB.05`) | Liên kết `FC.TGAR.GHM` |
| 8 | FC.TGAR.TKV.08 | Khung Trạng thái trống khi chưa có câu hỏi | Empty State Box | nvarchar | 250 | Chỉ hiện khi tổng số câu hỏi trong kỳ lọc bằng `0` (`TD.02`) | N | Y | N | Nội dung: *"Chưa có dữ liệu câu hỏi nào của lớp trong khoảng thời gian này."* | |

---

## 8. Giao diện

- **Màn hình tương ứng trên User Flow:** Khu vực biểu đồ thống kê ẩn danh trên màn hình `SCR-TR-04` (*Dashboard Thống kê Chủ đề Thắc mắc & Ghim Câu trả lời chuẩn*) trong [docs/ai-tutor-rag/srs/ai-tutor-rag-userflow.md](../ai-tutor-rag-userflow.md).
- **Thiết bị hỗ trợ:** Máy tính để bàn (*Desktop* `>= 1024px`) và Máy tính bảng (*Tablet*) dành cho Giảng viên.

---

## 9. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | -------------- | --------------- | ----- |
| MD.TGAR | Bước 7 | Thao tác / Tự động | Giảng viên được phân công phụ trách lớp học phần; dữ liệu câu hỏi của lớp đã được thu thập ẩn danh. | Giảng viên xem được biểu đồ Top 5 chủ đề thắc mắc nhiều nhất, xu hướng câu hỏi theo thời gian và danh sách câu hỏi phổ biến ẩn danh 100% để cải tiến bài giảng hoặc chọn ghim câu trả lời chuẩn. | Giảng viên mở màn hình `SCR-TR-04` để phân tích thống kê ẩn danh các chủ đề sinh viên thắc mắc nhiều nhất trong lớp. |
