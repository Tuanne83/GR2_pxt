---
type: fc-function
module: CBTL
fc_code: FC.CBTL.DCD
feature: ai-essay-grading
status: draft
updated: 2026-11-15
links:
  - docs/ai-essay-grading/srs/MD.CBTL.md
  - docs/ai-essay-grading/srs/ai-essay-grading-userflow.md
  - docs/ai-essay-grading/ai-essay-grading-brd.md
---

# FC.CBTL.DCD - Chấm bài tự luận theo barem điểm - Đối chiếu nghi vấn đạo văn nội bộ lớp

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------ | -------------- | -------- |
| 1 | 2026-11-15 | @pxt | Khởi tạo tài liệu đặc tả chức năng Đối chiếu nghi vấn đạo văn nội bộ lớp |
| 2 | 2026-11-15 | @senior-ba, @qa-reviewer, @tech-reviewer | Rà soát & cập nhật theo kết quả phản biện: làm rõ hiệu ứng khi bấm Đánh dấu đã thẩm định đạo văn (cập nhật nhãn `Đã thẩm định đạo văn ({S}%)` cho cả cặp bài nộp và gỡ khỏi danh sách cảnh báo tồn đọng khi công bố điểm tại `FC.CBTL.CBD.TD.02`), chuẩn hóa tham chiếu `BR` |

---

## 2. Định nghĩa

Chức năng **Đối chiếu nghi vấn đạo văn nội bộ lớp** (`FC.CBTL.DCD`) cho phép **Giảng viên phụ trách lớp học phần** mở hộp thoại so sánh trực quan song song 2 cột (`SCR-EG-03-M2`) giữa hai bài nộp trong cùng lớp học phần bị hệ thống gắn cờ đỏ **Nghi vấn đạo văn ($\ge 80\%$)**.

Khi giảng viên nhấp vào cờ đỏ *Nghi vấn đạo văn ($\ge 80\%$)* trên một dòng bài nộp tại màn hình `SCR-EG-03` (hoặc từ không gian chấm 2 cột `SCR-EG-04`), hệ thống mở hộp thoại `SCR-EG-03-M2` hiển thị tỷ lệ tương đồng ngữ nghĩa cụ thể (ví dụ `85%`), thông tin thời điểm nộp của từng sinh viên (để nhận biết bài nộp trước / bài nộp sau) và đặt nội dung hai bài làm cạnh nhau với toàn bộ các câu văn/đoạn văn trùng lặp được tô đỏ đồng bộ. Từ hộp thoại này, giảng viên có thể chuyển thẳng sang không gian chấm 2 cột (`FC.CBTL.KGC`) của từng bài để điều chỉnh điểm, ghi nhận nhận xét xử lý vi phạm quy chế hoặc xác nhận đã thẩm định cờ cảnh báo trước khi công bố điểm.

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| FC.CBTL.DCD.CB.01 | **Người dùng (Giảng viên):** Trên màn hình danh sách bài nộp `SCR-EG-03` (hoặc trên thanh tiêu đề của `SCR-EG-04`), nhấp vào huy hiệu cờ đỏ **🚩 Nghi vấn đạo văn ({S}%)** của một bài nộp. | Thao tác |
| FC.CBTL.DCD.CB.02 | **Hệ thống:** Truy xuất nội dung văn bản của bài nộp đang chọn (Bài A), danh sách các bài nộp đối ứng trong lớp có độ tương đồng `>= 80.0%` với Bài A (mặc định chọn bài có tỷ lệ tương đồng cao nhất là Bài B) và danh sách các cặp đoạn văn trùng lặp đã được đánh dấu. | Tự động |
| FC.CBTL.DCD.CB.03 | **Hệ thống:** Mở hộp thoại rộng **Đối chiếu Nghi vấn Đạo văn** (`SCR-EG-03-M2`) hiển thị: (1) Thanh thông tin tổng quan nêu rõ tỷ lệ tương đồng (`{S}%`) và mốc thời gian nộp bài của Sinh viên A so với Sinh viên B; (2) Khung so sánh văn bản song song 2 cột (Cột trái: Bài làm Sinh viên A; Cột phải: Bài làm Sinh viên B) với các đoạn văn trùng lặp được **bôi đỏ** và đánh số thứ tự cặp trùng khớp. | Tự động |
| FC.CBTL.DCD.CB.04 | **Người dùng (Giảng viên):** Cuộn đọc đối chiếu các đoạn văn bôi đỏ ở hai cột (khi nhấp vào một đoạn bôi đỏ ở cột trái, cột phải tự động cuộn đến đoạn trùng khớp tương ứng) để đánh giá mức độ sao chép thực tế. | Thao tác |
| FC.CBTL.DCD.CB.05 | **Người dùng (Giảng viên):** Nhấn nút **Mở chấm & Điều chỉnh điểm bài này** (cho Sinh viên A hoặc Sinh viên B) để chuyển sang không gian chấm 2 cột (`SCR-EG-04` - `FC.CBTL.KGC`) xử lý điểm số/nhận xét, hoặc nhấn nút **Đánh dấu đã thẩm định (Giữ nguyên điểm)**. | Thao tác |
| FC.CBTL.DCD.CB.06 | **Hệ thống:** Khi giảng viên nhấn *Đánh dấu đã thẩm định (Giữ nguyên điểm)* (hoặc sau khi điều chỉnh điểm tại `FC.CBTL.KGC`), hệ thống cập nhật trạng thái cờ của cặp bài nộp đang đối chiếu thành **Đã thẩm định đạo văn (`{S}%`)** trên bảng `SCR-EG-03`, gỡ cặp bài này khỏi danh sách cảnh báo đạo văn chưa xem xét trong hộp thoại công bố điểm (`FC.CBTL.CBD.TD.02`), và điều hướng sang màn hình `SCR-EG-04` (hoặc quay lại `SCR-EG-03`). | Tự động |

---

## 4. Bước thay thế (Alternate Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.CBTL.DCD.TD.01 | **Một bài nộp trùng lặp từ 80% trở lên với nhiều hơn 1 bài khác trong lớp:** Tại `CB.02` – `CB.03`, nếu Bài A có độ tương đồng `>= 80.0%` với cả Bài B (`88%`) và Bài C (`82%`) → **Hệ thống** hiển thị danh sách chọn nhanh (*Dropdown / Tabs*) ở đầu cột phải để giảng viên chuyển đổi đối chiếu lần lượt giữa `Bài A ↔ Bài B (88%)` và `Bài A ↔ Bài C (82%)`. | Tương tác | CB.03 | CB.04 |

---

## 5. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.CBTL.DCD.NL.01 | **Giảng viên đóng hộp thoại đối chiếu mà chưa ra quyết định xử lý:** Tại `CB.04`, nếu **Giảng viên** nhấn nút **Đóng (`×`)** mà chưa bấm *Đánh dấu đã thẩm định* hoặc chưa vào sửa điểm → **Hệ thống** đóng hộp thoại `SCR-EG-03-M2` và vẫn giữ nguyên cờ đỏ *Nghi vấn đạo văn ($\ge 80\%$)* ở trạng thái chưa thẩm định trên bài nộp (vẫn nhắc trong danh sách cảnh báo khi giảng viên mở hộp thoại công bố điểm cả lớp `FC.CBTL.CBD.TD.02`). | Thao tác | CB.04 | Về lại `SCR-EG-03` |

---

## 6. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ---------------- | -------- |
| 1 | BR.DCD.01 | **Ngưỡng gắn cờ 80% và cập nhật 2 chiều (Tham chiếu `BR-07` của `MD.CBTL`):** Cờ đỏ *Nghi vấn đạo văn* được kích hoạt khi độ tương đồng ngữ nghĩa giữa hai bài nộp trong cùng lớp đạt từ `80.0%` trở lên. Khi một bài nộp muộn trùng `>= 80.0%` với một bài nộp sớm (kể cả khi bài nộp sớm đã ở trạng thái *Chờ GV duyệt* hoặc *Đã duyệt*), hệ thống phải gắn cờ đỏ cho cả hai bài và hiển thị rõ dấu thời gian nộp của từng bài để giảng viên phân biệt người nộp trước và người nộp sau. | Hệ thống |
| 2 | BR.DCD.02 | **Giảng viên giữ quyền quyết định xử lý học vụ cuối cùng (Tham chiếu `BR-05`, `BR-07` của `MD.CBTL`):** Hệ thống chỉ thực hiện phát hiện, gắn cờ cảnh báo và bôi đỏ các đoạn văn trùng lặp để hỗ trợ giảng viên kiểm chứng; hệ thống không tự ý trừ điểm hay hủy bài của sinh viên nếu không có thao tác điều chỉnh điểm của giảng viên. | Hệ thống / Giảng viên |

---

## 7. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `FC.CBTL.DCD.XX` với `XX` = STT (2 chữ số). Màn hình áp dụng: `SCR-EG-03-M2` (*Modal Đối chiếu Nghi vấn Đạo văn - Side-by-side Text Comparison*).

### 7.1. Khối Thông tin cặp bài đối chiếu & Khung so sánh văn bản 2 cột (Side-by-side Plagiarism Comparison Modal)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 1 | FC.CBTL.DCD.01 | Huy hiệu Tỷ lệ tương đồng ngữ nghĩa | Danger Badge | decimal(5,2) | 10 | Định dạng: `Độ tương đồng: {S}% (Nghi vấn cao ≥ 80%)` | Y | Y | N | Hiển thị nổi bật tỷ lệ phần trăm tương đồng giữa hai bài làm đang đối chiếu | |
| 2 | FC.CBTL.DCD.02 | Bộ chọn bài nộp đối ứng (khi trùng nhiều bài) | Combobox | nvarchar | 150 | Mặc định chọn bài có tỷ lệ tương đồng cao nhất | Y | N | N | Liệt kê các bài nộp trong lớp có độ tương đồng `>= 80%` với bài đang xét kèm `%` tương ứng | Hỗ trợ `TD.01` |
| 3 | FC.CBTL.DCD.03 | Khung văn bản Bài nộp 1 (Cột trái) | Scrollable Text Pane | nvarchar | 50000 | Hiển thị họ tên, MSSV, thời điểm nộp (`DD/MM/YYYY HH:mm:ss`) | Y | Y | N | Hiển thị toàn văn bài làm của sinh viên thứ nhất với các câu/đoạn trùng lặp được **bôi đỏ** | |
| 4 | FC.CBTL.DCD.04 | Khung văn bản Bài nộp 2 (Cột phải) | Scrollable Text Pane | nvarchar | 50000 | Hiển thị họ tên, MSSV, thời điểm nộp (`DD/MM/YYYY HH:mm:ss`) | Y | Y | N | Hiển thị toàn văn bài làm của sinh viên đối ứng với các đoạn trùng lặp được **bôi đỏ** và cuộn đồng bộ khi nhấp | |
| 5 | FC.CBTL.DCD.05 | Mở chấm & Điều chỉnh điểm (Bài 1 / Bài 2) | Button Group | N/A | N/A | Primary Action Buttons dưới mỗi cột | N | N | N | Nhấn để mở thẳng không gian chấm 2 cột (`SCR-EG-04`) của sinh viên tương ứng để sửa điểm/ghi chú | Kích hoạt `CB.05` |
| 6 | FC.CBTL.DCD.06 | Đánh dấu đã thẩm định (Giữ nguyên điểm) | Button | N/A | N/A | Secondary Button | N | N | N | Xác nhận giảng viên đã xem xét cặp bài nghi vấn đạo văn này (`Đã thẩm định đạo văn {S}%`) và đóng hộp thoại | Kích hoạt `CB.06` |
| 7 | FC.CBTL.DCD.07 | Đóng hộp thoại (`×`) | Icon Button | N/A | N/A | Góc trên bên phải của Modal | N | N | N | Đóng hộp thoại mà chưa đánh dấu đã thẩm định (`NL.01`) | |

---

## 8. Giao diện

- **Màn hình tương ứng trên User Flow:** `SCR-EG-03-M2` (*Modal Đối chiếu Nghi vấn Đạo văn - Side-by-side Text Comparison*) trong [docs/ai-essay-grading/srs/ai-essay-grading-userflow.md](../ai-essay-grading-userflow.md).
- **Thiết bị hỗ trợ:** Hộp thoại rộng (*Wide Modal*) tối ưu cho màn hình Desktop (`>= 1024px`) của Giảng viên.

---

## 9. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | -------------- | --------------- | ----- |
| MD.CBTL | Bước 4 | Thao tác | Có ít nhất một cặp bài nộp trong lớp bị gắn cờ đỏ *Nghi vấn đạo văn ($\ge 80\%$)* từ Bước 3. | Giảng viên đối chiếu trực quan các đoạn văn trùng lặp bôi đỏ giữa hai bài nộp và chuyển sang không gian chấm 2 cột để xử lý điểm hoặc xác nhận đã thẩm định. | Giảng viên nhấp vào cờ nghi vấn đạo văn trên `SCR-EG-03` để mở hộp thoại đối chiếu song song hai bài nộp `SCR-EG-03-M2`. |
