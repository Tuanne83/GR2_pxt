---
type: fc-function
module: CBTL
fc_code: FC.CBTL.CBD
feature: ai-essay-grading
status: draft
updated: 2026-11-15
links:
  - docs/ai-essay-grading/srs/MD.CBTL.md
  - docs/ai-essay-grading/srs/ai-essay-grading-userflow.md
  - docs/ai-essay-grading/ai-essay-grading-brd.md
---

# FC.CBTL.CBD - Chấm bài tự luận theo barem điểm - Phê duyệt hàng loạt và công bố điểm cả lớp

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------ | -------------- | -------- |
| 1 | 2026-11-15 | @pxt | Khởi tạo tài liệu đặc tả chức năng Phê duyệt hàng loạt và công bố điểm cả lớp |
| 2 | 2026-11-15 | @senior-ba, @qa-reviewer, @tech-reviewer | Rà soát & cập nhật theo kết quả phản biện: làm rõ giữ lại cả bài `Chấm lỗi` và `Đang chấm`, không tính `Không nộp bài` vào phổ điểm/điểm trung bình (làm tròn `ROUND_HALF_UP` 1 chữ số thập phân), lưu mốc công bố và hạn phúc khảo theo từng bài nộp khi công bố bổ sung (`TD.03`) |

---

## 2. Định nghĩa

Chức năng **Phê duyệt hàng loạt và công bố điểm cả lớp** (`FC.CBTL.CBD`) cho phép **Giảng viên phụ trách lớp học phần** xem thống kê phổ điểm toàn lớp trên hộp thoại xác nhận (`SCR-EG-03-M1`), tự động tách riêng các bài đang bị *Chấm lỗi* hoặc *Đang chấm* để giữ lại xử lý sau, đồng thời phê duyệt và công bố điểm chính thức một chạm cho toàn bộ các bài nộp hợp lệ trong lớp.

Khi giảng viên nhấn nút **Duyệt tất cả & Công bố điểm** trên màn hình `SCR-EG-03`, hệ thống mở hộp thoại `SCR-EG-03-M1` hiển thị biểu đồ phân phối phổ điểm của nhóm bài nộp đã chấm xong (Điểm cao nhất, Điểm thấp nhất, Điểm trung bình làm tròn 1 chữ số thập phân, không tính sinh viên *Không nộp bài*), thông báo số lượng bài hợp lệ sẽ được công bố (gồm các bài ở trạng thái *Chờ GV duyệt* và *Đã duyệt*), số lượng bài đang bị *Chấm lỗi* / *Đang chấm* sẽ được tự động giữ lại và cảnh báo nếu còn cặp bài có cờ *Nghi vấn đạo văn ($\ge 80\%$)* chưa được giảng viên thẩm định. Khi giảng viên nhấn **Công bố các bài hợp lệ**, hệ thống chốt điểm chính thức cho toàn bộ bài hợp lệ sang trạng thái **Đã công bố**, ghi nhận mốc thời gian công bố và hạn nhận phúc khảo riêng trên từng bài nộp (mặc định `7 ngày` kể từ lúc bài đó được công bố) và gửi thông báo nội bộ cho từng sinh viên vào xem điểm.

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| FC.CBTL.CBD.CB.01 | **Người dùng (Giảng viên):** Tại màn hình Bảng điều khiển tiến độ chấm `SCR-EG-03`, nhấn vào nút **Duyệt tất cả & Công bố điểm**. | Thao tác |
| FC.CBTL.CBD.CB.02 | **Hệ thống:** Kiểm tra trong lớp có ít nhất `01` bài nộp hợp lệ đang ở trạng thái *Chờ GV duyệt* hoặc *Đã duyệt*, đồng thời thống kê phân loại toàn bộ bài nộp trong lớp tại thời điểm mở hộp thoại: (1) Nhóm `{N}` bài hợp lệ sẵn sàng công bố (*Chờ GV duyệt* + *Đã duyệt*); (2) Nhóm `{K}` bài chưa sẵn sàng công bố gồm các bài đang *Chấm lỗi* (`E-EG-06`) và *Đang chấm*; (3) Nhóm bài đang còn cờ đỏ *Nghi vấn đạo văn ($\ge 80\%$)* hoặc cờ vàng *OCR độ tin cậy thấp (<80%)* chưa được giảng viên đánh dấu đã thẩm định (`FC.CBTL.DCD.CB.06`). | Tự động |
| FC.CBTL.CBD.CB.03 | **Hệ thống:** Mở hộp thoại **Phổ điểm & Xác nhận Công bố điểm** (`SCR-EG-03-M1`) hiển thị: biểu đồ cột phân phối phổ điểm của các bài nộp đã chấm xong (không tính sinh viên *Không nộp bài*), các chỉ số thống kê (`Điểm cao nhất`, `Điểm thấp nhất`, `Điểm trung bình` làm tròn nửa lên 1 chữ số thập phân), số lượng `{N}` bài hợp lệ sẽ công bố và khung cảnh báo tách riêng `{K}` bài lỗi/đang chấm cùng cảnh báo đạo văn chưa xem (nếu có). | Tự động |
| FC.CBTL.CBD.CB.04 | **Người dùng (Giảng viên):** Xem xét phổ điểm của lớp và nhấn nút **Công bố các bài hợp lệ ({N} bài)**. | Thao tác |
| FC.CBTL.CBD.CB.05 | **Hệ thống:** Thực hiện trong một giao dịch nguyên tử cho đúng tập `{N}` bài nộp hợp lệ đã xác nhận: (1) Với các bài đang ở trạng thái *Chờ GV duyệt*, chốt điểm chính thức bằng điểm AI đã đề xuất; (2) Chuyển trạng thái toàn bộ `{N}` bài hợp lệ sang **Đã công bố** kèm dấu thời gian công bố và mốc hết hạn nhận phúc khảo của từng bài (`Thời điểm công bố bài + Số ngày phúc khảo`); (3) Giữ nguyên các bài đang ở trạng thái *Chấm lỗi* và *Đang chấm* tại danh sách chưa công bố để giảng viên xử lý sau. | Tự động |
| FC.CBTL.CBD.CB.06 | **Hệ thống:** Đóng hộp thoại `SCR-EG-03-M1`, cập nhật bảng danh sách trên `SCR-EG-03`, hiển thị thông báo *"Đã công bố điểm cho {N} sinh viên trong lớp."* và gửi thông báo nội bộ tới `{N}` sinh viên có bài vừa được công bố. | Tự động |

---

## 4. Bước thay thế (Alternate Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.CBTL.CBD.TD.01 | **Lớp học đang có một số bài ở trạng thái Chấm lỗi (`E-EG-06`) hoặc Đang chấm khi bấm công bố cả lớp:** Tại `CB.02` – `CB.03`, nếu lớp có `{K}` bài đang bị *Chấm lỗi* hoặc *Đang chấm* (ví dụ 58 bài hợp lệ và 2 bài *Chấm lỗi*) → **Hệ thống** hiển thị thông báo rõ trên hộp thoại `SCR-EG-03-M1`: *"Hệ thống sẽ công bố điểm cho {N} bài hợp lệ. Riêng {K} bài đang ở trạng thái 'Chấm lỗi' / 'Đang chấm' sẽ được tự động giữ lại để giảng viên Chấm lại hoặc Chấm thủ công sau."* (`BR-08` của `MD.CBTL`, `AC.09`). | Tự động | CB.02 | CB.04 |
| FC.CBTL.CBD.TD.02 | **Lớp học còn bài có cờ Nghi vấn đạo văn ($\ge 80\%$) hoặc OCR (< 80%) chưa được giảng viên thẩm định:** Tại `CB.03`, nếu trong số `{N}` bài sắp công bố có bài mang cờ cảnh báo chưa được giảng viên đánh dấu đã thẩm định (`FC.CBTL.DCD.CB.06`) → **Hệ thống** hiển thị khung nhắc cảnh báo trên hộp thoại để giảng viên chọn quay lại kiểm tra trước hoặc xác nhận vẫn công bố. | Tương tác | CB.03 | CB.04 |
| FC.CBTL.CBD.TD.03 | **Công bố điểm bổ sung cho các bài xử lý sau (bài Chấm lỗi vừa chấm tay xong hoặc chấm lại xong):** Sau khi lớp đã công bố đợt 1, khi giảng viên chấm xong các bài bị *Chấm lỗi* còn sót lại (chuyển sang *Đã duyệt*), giảng viên bấm **Duyệt tất cả & Công bố điểm** lần nữa (hoặc bấm *Lưu & Công bố bổ sung* tại `FC.CBTL.KGC.TD.02`) → **Hệ thống** công bố bổ sung cho các bài mới duyệt này với mốc thời gian công bố và hạn phúc khảo `7 ngày` tính từ thời điểm công bố bổ sung của chính bài đó mà không làm ảnh hưởng đến các bài đã công bố trước đó. | Tương tác | CB.01 | CB.06 |

---

## 5. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.CBTL.CBD.NL.01 | **Chưa có bài nộp nào chấm xong hợp lệ để công bố (Tất cả đang Đang chấm, Chấm lỗi hoặc đã công bố hết):** Tại `CB.02`, nếu số lượng bài ở trạng thái *Chờ GV duyệt* / *Đã duyệt* bằng `0` → **Hệ thống** không mở xác nhận công bố mà hiển thị thông báo nhắc giảng viên chờ tiến trình chấm tự động hoàn tất hoặc xử lý các bài đang bị *Chấm lỗi*. | Tự động | CB.02 | Kết thúc (Giữ nguyên `SCR-EG-03`) |
| FC.CBTL.CBD.NL.02 | **Giảng viên nhấn Hủy / Đóng hộp thoại xác nhận công bố (`SCR-EG-03-M1`):** Tại `CB.03`, nếu **Giảng viên** nhấn nút **Hủy bỏ** → **Hệ thống** đóng hộp thoại `SCR-EG-03-M1`, giữ nguyên trạng thái các bài nộp (chưa công bố điểm cho sinh viên). | Thao tác | CB.03 | Kết thúc (Về `SCR-EG-03`) |

---

## 6. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ---------------- | -------- |
| 1 | BR.CBD.01 | **Không tự động công bố điểm nếu không có xác nhận của Giảng viên (Tham chiếu `BR-05` của `MD.CBTL`):** Điểm số sau khi AI chấm xong chỉ ở trạng thái *Chờ GV duyệt* và ẩn hoàn toàn đối với sinh viên. Điểm chỉ được hiển thị cho sinh viên sau khi giảng viên chủ động xác nhận công bố trên `SCR-EG-03-M1`. | Hệ thống / Giảng viên |
| 2 | BR.CBD.02 | **Tự động bóc tách và giữ lại các bài Chấm lỗi / Đang chấm khi công bố hàng loạt (Tham chiếu `BR-08` của `MD.CBTL`):** Khi giảng viên thực hiện công bố điểm hàng loạt cho cả lớp, hệ thống bắt buộc phải tự động loại trừ các bài đang ở trạng thái *Chấm lỗi* (`E-EG-06`) và *Đang chấm* ra khỏi danh sách công bố để không công bố điểm rỗng/sai cho sinh viên, chỉ phát hành điểm cho các bài đã ở trạng thái *Chờ GV duyệt* hoặc *Đã duyệt*. | Hệ thống |

---

## 7. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `FC.CBTL.CBD.XX` với `XX` = STT (2 chữ số). Màn hình áp dụng: `SCR-EG-03-M1` (*Modal Phổ điểm & Xác nhận Công bố điểm*).

### 7.1. Khối Thống kê Phổ điểm lớp học & Xác nhận Công bố (`SCR-EG-03-M1`)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 1 | FC.CBTL.CBD.01 | Thẻ chỉ số Điểm Trung bình, Cao nhất, Thấp nhất | KPI Stat Cards | decimal(3,1) | 4 | Tính trên tập các bài nộp đã chấm hợp lệ (không tính `Không nộp bài`) | Y | Y | N | Hiển thị 3 chỉ số: `Điểm trung bình lớp` (làm tròn nửa lên 1 chữ số thập phân), `Điểm cao nhất (Max)`, `Điểm thấp nhất (Min)` (thang 10.0) | |
| 2 | FC.CBTL.CBD.02 | Biểu đồ phân phối phổ điểm của lớp | Histogram / Bar Chart | N/A | N/A | Chia theo các khoảng điểm: `< 4.0`, `4.0–5.4`, `5.5–6.9`, `7.0–8.4`, `8.5–10.0` | Y | Y | N | Hiển thị số lượng và tỷ lệ phần trăm bài làm ở từng dải điểm để giảng viên đánh giá chất lượng chấm | |
| 3 | FC.CBTL.CBD.03 | Khung thông báo tách riêng bài Chấm lỗi / Đang chấm | Info / Warning Box | nvarchar | 400 | Hiển thị khi số bài `Chấm lỗi` hoặc `Đang chấm` `> 0` | N | Y | N | Nội dung: *"Có {K} bài ở trạng thái 'Chấm lỗi' / 'Đang chấm' sẽ được tự động giữ lại để xử lý sau; hệ thống chỉ công bố {N} bài hợp lệ."* | Đáp ứng `AC.09` |
| 4 | FC.CBTL.CBD.04 | Khung cảnh báo bài có cờ Đạo văn / OCR chưa thẩm định | Warning Banner | nvarchar | 400 | Hiển thị khi còn bài gắn cờ chưa được GV đánh dấu đã thẩm định | N | Y | N | Nhắc số lượng bài có cờ *Nghi vấn đạo văn $\ge 80\%$* hoặc *OCR $< 80\%$* chưa thẩm định trong đợt công bố này | |
| 5 | FC.CBTL.CBD.05 | Công bố các bài hợp lệ (`{N}` bài) | Button | N/A | N/A | Primary Button; khóa khi `N = 0` | N | N | N | Nhấn để chốt và công bố điểm cho toàn bộ `{N}` bài hợp lệ, đồng thời gửi thông báo cho sinh viên | Kích hoạt `CB.04` |
| 6 | FC.CBTL.CBD.06 | Hủy bỏ / Đóng | Button | N/A | N/A | Secondary Button | N | N | N | Nhấn để đóng hộp thoại mà chưa công bố điểm | Kích hoạt `NL.02` |

---

## 8. Giao diện

- **Màn hình tương ứng trên User Flow:** `SCR-EG-03-M1` (*Modal Phổ điểm & Xác nhận Công bố điểm*) trong [docs/ai-essay-grading/srs/ai-essay-grading-userflow.md](../ai-essay-grading-userflow.md).
- **Thiết bị hỗ trợ:** Hộp thoại (*Modal*) trên màn hình Desktop (`>= 1024px`) của Giảng viên.

---

## 9. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | -------------- | --------------- | ----- |
| MD.CBTL | Bước 6 | Thao tác / Tự động | Lớp học có các bài nộp đã ở trạng thái *Chờ GV duyệt* hoặc *Đã duyệt* trên `SCR-EG-03`. | Toàn bộ bài hợp lệ chuyển sang trạng thái *Đã công bố* và gửi thông báo cho sinh viên; các bài *Chấm lỗi* được tự động giữ lại để xử lý sau. | Giảng viên kiểm tra phổ điểm trên hộp thoại `SCR-EG-03-M1` và xác nhận công bố điểm hàng loạt cho cả lớp. |
