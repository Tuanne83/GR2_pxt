---
type: fc-function
module: CBTL
fc_code: FC.CBTL.KGC
feature: ai-essay-grading
status: draft
updated: 2026-11-15
links:
  - docs/ai-essay-grading/srs/MD.CBTL.md
  - docs/ai-essay-grading/srs/ai-essay-grading-userflow.md
  - docs/ai-essay-grading/ai-essay-grading-brd.md
---

# FC.CBTL.KGC - Chấm bài tự luận theo barem điểm - Thẩm định và chấm điểm trên không gian 2 cột

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------ | -------------- | -------- |
| 1 | 2026-11-15 | @pxt | Khởi tạo tài liệu đặc tả chức năng Thẩm định và chấm điểm trên không gian 2 cột |
| 2 | 2026-11-15 | @senior-ba, @qa-reviewer, @tech-reviewer | Rà soát & cập nhật theo kết quả phản biện: đồng bộ nút Lưu & Công bố bổ sung tại `TD.02` và `FC.CBTL.KGC.11`, kiểm tra đồng thời khi bài vừa chuyển sang Đang phúc khảo tại `TD.03`, bổ sung `NL.04` (xác nhận khi chuyển bài chưa lưu) và `FC.CBTL.KGC.12` (thanh cảnh báo mất mạng) |

---

## 2. Định nghĩa

Chức năng **Thẩm định và chấm điểm trên không gian 2 cột** (`FC.CBTL.KGC`) cung cấp cho **Giảng viên phụ trách lớp học phần** giao diện làm việc chuyên sâu chia 2 cột (`SCR-EG-04`) để kiểm tra bằng chứng trích dẫn của AI, giữ nguyên hoặc ghi đè điểm thành phần theo từng tiêu chí barem và lưu quyết định chấm điểm cuối cùng (*Teacher-in-the-loop*).

Khi giảng viên chọn một bài nộp từ màn hình `SCR-EG-03` (hoặc từ hộp thoại đối chiếu đạo văn `FC.CBTL.DCD`), màn hình `SCR-EG-04` mở ra với bố cục 2 cột: **Cột trái** hiển thị toàn văn bài làm của sinh viên với các câu văn bằng chứng (`evidence`) được tô màu nổi bật tương ứng với từng tiêu chí barem (hoặc bật chế độ xem song song tệp ảnh quét bài viết tay gốc kèm thanh công cụ phóng to, thu nhỏ, xoay ảnh đối với bài thi viết tay OCR); **Cột phải** hiển thị danh sách các tiêu chí barem (`C1.1`, `C1.2`...) kèm điểm AI đề xuất, câu văn bằng chứng và nhận xét lý do trừ điểm. Giảng viên có thể nhấp sửa trực tiếp điểm số hoặc nhận xét của bất kỳ tiêu chí nào (hoặc tự nhập điểm từ đầu khi mở ở chế độ *Chấm thủ công* bài lỗi, hoặc điều chỉnh lại điểm của bài *Đã công bố* khi phát hiện chấm sót) rồi nhấn **Lưu đánh giá bài này** để chuyển bài nộp sang trạng thái **Đã duyệt** (hoặc **Đã công bố lại** kèm bôi đỏ điểm mới nếu sửa sau công bố).

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| FC.CBTL.KGC.CB.01 | **Người dùng (Giảng viên):** Từ bảng danh sách bài nộp `SCR-EG-03` (hoặc hộp thoại `SCR-EG-03-M2`), nhấp chọn một bài nộp đang ở trạng thái *Chờ GV duyệt* (hoặc *Đã duyệt*) để mở thẩm định. | Thao tác |
| FC.CBTL.KGC.CB.02 | **Hệ thống:** Kiểm tra quyền giảng viên phụ trách lớp (`BR-12` của `MD.CBTL`), tải nội dung bài nộp của sinh viên, tệp đính kèm/ảnh quét gốc (nếu có), bảng tiêu chí barem của bài tập cùng điểm đề xuất, câu văn bằng chứng và nhận xét do AI sinh ra tại `FC.CBTL.CTD`. | Tự động |
| FC.CBTL.KGC.CB.03 | **Hệ thống:** Hiển thị màn hình **Không gian chấm bài 2 cột** (`SCR-EG-04`): **Cột trái** hiển thị bài làm của sinh viên với các đoạn văn bằng chứng được tô màu theo mã tiêu chí (`C1.1`, `C1.2`...); **Cột phải** hiển thị thẻ từng tiêu chí barem với điểm AI đề xuất được điền sẵn vào ô điểm chốt, câu trích dẫn bằng chứng và ô nhận xét của từng tiêu chí, cùng tổng điểm toàn bài tự động cộng dồn trên thang `10.0`. | Tự động |
| FC.CBTL.KGC.CB.04 | **Người dùng (Giảng viên):** Nhấp vào một thẻ tiêu chí ở cột phải (cột trái tự động cuộn mượt đến đúng câu văn bằng chứng được tô sáng tương ứng), kiểm tra tính chính xác của điểm AI đề xuất, giữ nguyên hoặc nhập sửa lại điểm số (trong khoảng `[0.0, Điểm tối đa tiêu chí]`, bước nhảy `0.1`, làm tròn 1 chữ số thập phân) và chỉnh sửa/bổ sung nhận xét cho sinh viên. | Thao tác |
| FC.CBTL.KGC.CB.05 | **Hệ thống:** Kiểm tra điểm nhập tại mỗi tiêu chí hợp lệ (`0.0 <= Điểm <= Điểm tối đa tiêu chí`) và tự động tính lại **Tổng điểm bài làm** theo thời gian thực. | Tự động |
| FC.CBTL.KGC.CB.06 | **Người dùng (Giảng viên):** Nhấn nút **Lưu đánh giá bài này** (hoặc **Lưu & Chuyển sang bài tiếp theo**). | Thao tác |
| FC.CBTL.KGC.CB.07 | **Hệ thống:** Lưu điểm chốt của giảng viên và nhận xét theo từng tiêu chí vào cơ sở dữ liệu trong một giao dịch nguyên tử, cập nhật trạng thái bài nộp sang **Đã duyệt**, ghi nhận lịch sử thẩm định của giảng viên và thông báo lưu thành công (hoặc tải bài nộp tiếp theo trong danh sách lớp). | Tự động |

---

## 4. Bước thay thế (Alternate Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.CBTL.KGC.TD.01 | **Đối chiếu song song ảnh quét bài viết tay gốc và văn bản OCR (Đặc biệt khi cờ vàng OCR < 80%):** Tại `CB.03`, nếu bài nộp là bài thi viết tay (và có thể đang gắn cờ vàng *Độ tin cậy OCR thấp (<80%)*) → **Giảng viên** bật chế độ **Soi ảnh quét gốc song song** ở cột trái, sử dụng các nút **Phóng to (+)**, **Thu nhỏ (-)**, **Xoay ảnh (↻)** để đọc trực tiếp chữ viết tay của sinh viên trên ảnh gốc, đối chiếu với văn bản OCR và nhập/ghi đè điểm chính xác ở cột phải (`BR-06` của `MD.CBTL`, `AC.08`). | Tương tác | CB.03 | CB.06 |
| FC.CBTL.KGC.TD.02 | **Chấm thủ công đối với bài ở trạng thái Chấm lỗi (`E-EG-06`) và Công bố bổ sung:** Nếu giảng viên mở `SCR-EG-04` từ nút **Chấm thủ công** của một bài đang bị *Chấm lỗi* (`FC.CBTL.QLC.TD.02`) → **Hệ thống** hiển thị bài làm của sinh viên ở cột trái và hiển thị bảng tiêu chí barem với các ô điểm/nhận xét để trống ở cột phải → **Giảng viên** tự nhập điểm và nhận xét cho từng tiêu chí rồi nhấn **Lưu đánh giá bài này** để chuyển bài từ *Chấm lỗi* sang **Đã duyệt** (nếu lớp học đã từng công bố điểm đợt 1 trước đó, hệ thống hiển thị thêm nút **Lưu & Công bố bổ sung** để phát hành điểm ngay cho sinh viên này kèm thời hạn nhận phúc khảo đầy đủ) (`BR-04`, `BR-08` của `MD.CBTL`, `AC.06`). | Tương tác | CB.01 | CB.07 |
| FC.CBTL.KGC.TD.03 | **Giảng viên chủ động điều chỉnh điểm bài Đã công bố khi phát hiện chấm sót (Bôi đỏ điểm sửa):** Nếu giảng viên mở lại một bài nộp đang ở trạng thái *Đã công bố* (hoặc *Đã công bố lại*) trên `SCR-EG-04` và sửa điểm một hoặc nhiều tiêu chí kèm nhập lý do điều chỉnh (`>= 10` ký tự) → Khi bấm lưu, **Hệ thống** kiểm tra nguyên tử bài nộp chưa chuyển sang *Đang phúc khảo* (nếu sinh viên vừa gửi đơn phúc khảo trong lúc giảng viên đang mở trang thì thông báo chuyển sang chế độ xét duyệt phúc khảo `FC.CBTL.GPK`), lưu vết kiểm toán (người sửa, thời điểm, điểm cũ, điểm mới, lý do), chuyển trạng thái bài sang **Đã công bố lại**, tự động **bôi đỏ** điểm số mới trên cả giao diện giảng viên lẫn sinh viên và gửi thông báo nội bộ *"Giảng viên đã điều chỉnh điểm bài {Tên_bài}."* cho sinh viên (`BR-11` của `MD.CBTL`, `AC.12`). | Tương tác | CB.04 | CB.07 |

---

## 5. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.CBTL.KGC.NL.01 | **Giảng viên nhập điểm tiêu chí vượt quá điểm tối đa của tiêu chí hoặc nhỏ hơn 0.0:** Tại `CB.04` – `CB.05`, nếu giảng viên nhập điểm `< 0.0` hoặc `> Điểm tối đa của tiêu chí đó` (hoặc để trống ô điểm khi bấm lưu ở chế độ *Chấm thủ công*) → **Hệ thống** chặn lưu, viền đỏ ô điểm của tiêu chí bị lỗi và hiển thị thông báo yêu cầu nhập điểm hợp lệ trong khoảng `[0.0, Điểm_tối_đa]`. | Tự động | CB.05 | CB.04 (Giữ nguyên `SCR-EG-04`) |
| FC.CBTL.KGC.NL.02 | **Giảng viên mất kết nối mạng giữa lúc đang chấm điểm trên không gian 2 cột (`BR-05` của `MD.CBTL`):** Tại `CB.04` – `CB.06`, nếu trình duyệt của giảng viên bị rớt mạng tạm thời → **Hệ thống** giữ nguyên toàn bộ điểm số và nhận xét giảng viên vừa nhập trên màn hình (không làm mất dữ liệu đang gõ), hiển thị thanh cảnh báo *"Mất kết nối mạng — Đang chờ kết nối lại"* (`FC.CBTL.KGC.12`) và tạm khóa nút **Lưu đánh giá bài này** cho đến khi kết nối mạng khôi phục. | Tự động | CB.04 | CB.06 |
| FC.CBTL.KGC.NL.03 | **Giảng viên sửa điểm bài Đã công bố nhưng chưa nhập lý do giải thích (< 10 ký tự):** Tại `TD.03`, nếu bài nộp đã từng công bố điểm cho sinh viên mà giảng viên sửa lại điểm nhưng để trống hoặc nhập lý do giải thích dưới `10` ký tự → **Hệ thống** chặn lưu và nhắc nhập lý do điều chỉnh tối thiểu `10` ký tự để lưu vết minh bạch cho sinh viên (`BR-11` của `MD.CBTL`). | Tự động | TD.03 | TD.03 (Giữ nguyên `SCR-EG-04`) |
| FC.CBTL.KGC.NL.04 | **Giảng viên bấm chuyển bài trước/sau hoặc quay lại khi đang có thay đổi điểm chưa lưu:** Tại `CB.04`, nếu giảng viên đã sửa điểm hoặc nhận xét trên màn hình mà bấm `← Bài trước`, `Bài tiếp theo →` hoặc `Quay lại danh sách` khi chưa bấm Lưu → **Hệ thống** hiển thị hộp thoại xác nhận *"Bạn có thay đổi điểm/nhận xét chưa lưu. Bạn muốn Lưu trước khi chuyển hay Bỏ qua thay đổi?"*. | Tương tác | CB.04 | CB.06 |

---

## 6. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ---------------- | -------- |
| 1 | BR.KGC.01 | **Quyền kiểm soát điểm số cuối cùng của Giảng viên (Tham chiếu `BR-05`, `BR-08` của `MD.CBTL`):** Điểm và nhận xét do AI sinh ra chỉ mang tính tham khảo ở trạng thái *Chờ GV duyệt*. Giảng viên có toàn quyền giữ nguyên hoặc ghi đè điểm của bất kỳ tiêu chí nào trong khoảng từ `0.0` đến điểm tối đa của tiêu chí đó (làm tròn 1 chữ số thập phân). Khi giảng viên đã lưu *Đã duyệt* (hoặc đang *Chấm thủ công*), mọi kết quả trả về muộn từ tiến trình AI ngầm đều bị bỏ qua (`BR-08` của `MD.CBTL`). | Hệ thống / Giảng viên |
| 2 | BR.KGC.02 | **Hiển thị song song ảnh quét bài viết tay gốc và cảnh báo OCR < 80% (Tham chiếu `BR-06` của `MD.CBTL`):** Với bài nộp viết tay qua OCR, cột trái bắt buộc cung cấp trình xem tệp ảnh quét gốc (kèm công cụ phóng to, thu nhỏ, xoay ảnh) song song với văn bản OCR và hiển thị rõ cờ vàng cảnh báo nếu độ tin cậy nhận diện OCR dưới `80.0%`. | Hệ thống |
| 3 | BR.KGC.03 | **Lưu vết kiểm toán và bôi đỏ mọi điểm số sửa sau công bố (Tham chiếu `BR-11` của `MD.CBTL`):** Bất kỳ sự thay đổi điểm số nào diễn ra sau khi bài nộp đã được công bố điểm lần đầu đều bắt buộc phải có lý do giải thích (`>= 10` ký tự), được ghi vào nhật ký kiểm toán (lưu điểm cũ, điểm mới, người sửa, thời gian) và hiển thị **bôi đỏ** điểm mới trên cả màn hình giảng viên lẫn sinh viên. | Hệ thống |

---

## 7. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `FC.CBTL.KGC.XX` với `XX` = STT (2 chữ số). Màn hình áp dụng: `SCR-EG-04` (*Không gian chấm bài 2 cột - Grading Workspace ở Chế độ chấm chuẩn / Chấm thủ công*).

### 7.1. Khối Thanh điều hướng bài nộp & Cột trái — Bài làm sinh viên / Ảnh quét gốc (Left Pane: Student Submission & OCR Image Viewer)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 1 | FC.CBTL.KGC.01 | Thanh thông tin sinh viên & Điều hướng bài trước/sau | Workspace Header | nvarchar | 200 | Hiển thị: `MSSV - Họ tên • Trạng thái • Cờ cảnh báo` | Y | Y | N | Kèm nút `← Bài trước`, `Bài tiếp theo →`, nút quay về `SCR-EG-03` và cho phép nhấp vào cờ `🚩 Nghi vấn đạo văn` để mở nhanh `FC.CBTL.DCD` | |
| 2 | FC.CBTL.KGC.02 | Khung văn bản bài làm có tô màu bằng chứng | Highlighted Document Viewer | nvarchar | 50000 | Tự động tô màu các câu bằng chứng theo mã tiêu chí | Y | Y | N | Khi nhấp vào tiêu chí `C1.1` ở cột phải, khung văn bản tự cuộn đến câu bằng chứng của `C1.1` | |
| 3 | FC.CBTL.KGC.03 | Cảnh báo Độ tin cậy OCR thấp (< 80%) | Warning Banner | nvarchar | 300 | Chỉ hiện với bài viết tay có độ tin cậy OCR `< 80%` | N | Y | N | Nội dung: *"⚠️ Độ tin cậy nhận diện chữ viết tay đạt {C}% (< 80%). Vui lòng đối chiếu trực tiếp với ảnh quét bài làm gốc."* | Tuân thủ `BR.KGC.02` |
| 4 | FC.CBTL.KGC.04 | Khung xem ảnh quét bài viết tay gốc & Thanh công cụ ảnh | Split Image Canvas & Toolbar | N/A | N/A | Chỉ hiện với bài nộp viết tay OCR | N | Y | N | Hỗ trợ xem song song cạnh văn bản OCR, nút **Phóng to (+)**, **Thu nhỏ (-)**, **Xoay trái/phải (↺/↻)**, **Khớp màn hình** | Đáp ứng `AC.08` |

### 7.2. Khối Cột phải — Bảng tiêu chí Barem, Bằng chứng, Điểm chốt & Lưu đánh giá (Right Pane: Rubric Grading Cards)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 5 | FC.CBTL.KGC.05 | Thẻ tiêu chí Barem & Điểm AI đề xuất | Rubric Card | nvarchar | 1000 | Hiển thị mã `C1.1`, tên tiêu chí, điểm tối đa và nhãn `AI đề xuất: {X}/{Max} đ` | Y | Y | N | Ở chế độ *Chấm thủ công* bài lỗi thì nhãn AI đề xuất hiển thị `Chấm thủ công` | |
| 6 | FC.CBTL.KGC.06 | Hộp trích dẫn câu văn bằng chứng (`Evidence`) | Quote Box | nvarchar | 2000 | Trích từ bài làm hoặc báo *Không tìm thấy bằng chứng* | Y | Y | N | Nhấp vào hộp trích dẫn để cuộn cột trái đến đúng vị trí câu văn đó trong bài làm | |
| 7 | FC.CBTL.KGC.07 | Ô nhập Điểm chốt của Giảng viên theo tiêu chí | Number Input | decimal(3,1) | 4 | Mặc định điền sẵn điểm AI đề xuất (trống nếu chấm tay) | Y | N | N | Ràng buộc `0.0 <= Điểm <= Điểm tối đa tiêu chí` (bước nhảy `0.1`). Tự động **bôi đỏ** nếu sửa điểm sau khi bài đã công bố | |
| 8 | FC.CBTL.KGC.08 | Ô Nhận xét & Lý do trừ điểm của tiêu chí | Textarea | nvarchar | 1000 | Mặc định điền sẵn nhận xét của AI | Y | N | N | Giảng viên có thể giữ nguyên hoặc chỉnh sửa lời nhận xét cho từng tiêu chí | |
| 9 | FC.CBTL.KGC.09 | Ô nhập Lý do điều chỉnh điểm sau công bố | Textarea | nvarchar | 500 | Chỉ hiện và bắt buộc khi sửa điểm bài *Đã công bố* | Y (khi sửa sau công bố) | N | N | Tối thiểu `10` ký tự giải thích lý do điều chỉnh điểm để lưu vết kiểm toán và gửi sinh viên | Kích hoạt `TD.03` / `NL.03` |
| 10 | FC.CBTL.KGC.10 | Tổng điểm bài làm (`/10.0`) | Total Score Badge | decimal(3,1) | 4 | Tự động tính bằng tổng điểm các tiêu chí (`0.0–10.0`) | Y | Y | N | Hiển thị tổng điểm chốt hiện tại; bôi đỏ kèm hiển thị `(Điểm cũ: X.X)` nếu sửa sau công bố | |
| 11 | FC.CBTL.KGC.11 | Lưu đánh giá bài này / Lưu & Bài tiếp theo / Lưu & Công bố bổ sung | Button Group | N/A | N/A | Primary Button; tạm khóa khi mất kết nối mạng | N | N | N | Nhấn để lưu điểm chốt sang *Đã duyệt* (hoặc bấm *Lưu & Công bố bổ sung* tại `TD.02` nếu lớp đã công bố đợt 1; hoặc sang *Đã công bố lại* nếu sửa sau công bố) | Kích hoạt `CB.06`, `TD.02` |
| 12 | FC.CBTL.KGC.12 | Thanh cảnh báo mất kết nối mạng tạm thời | Offline Alert Banner | nvarchar | 250 | Ẩn mặc định; hiện khi trình duyệt rớt mạng (`NL.02`) | N | Y | N | Nội dung: *"Mất kết nối mạng — Đang chờ kết nối lại. Dữ liệu đang nhập trên màn hình vẫn được bảo toàn."* | Đáp ứng `NL.02` |

---

## 8. Giao diện

- **Màn hình tương ứng trên User Flow:** `SCR-EG-04` (*Không gian chấm bài 2 cột - Grading Workspace*) trong [docs/ai-essay-grading/srs/ai-essay-grading-userflow.md](../ai-essay-grading-userflow.md).
- **Thiết bị hỗ trợ:** Tối ưu cho màn hình máy tính để bàn (*Desktop* `>= 1024px`) của Giảng viên.

---

## 9. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | -------------- | --------------- | ----- |
| MD.CBTL | Bước 5 | Thao tác | Bài nộp đang ở trạng thái *Chờ GV duyệt* (hoặc *Chấm lỗi* khi mở chấm thủ công, hoặc *Đã công bố* khi điều chỉnh điểm). | Điểm chốt và nhận xét từng tiêu chí của giảng viên được lưu lại; bài nộp chuyển sang trạng thái *Đã duyệt* (hoặc *Đã công bố lại* có bôi đỏ điểm sửa). | Giảng viên thẩm định bài làm, bằng chứng trích dẫn (hoặc ảnh quét viết tay gốc) và chốt điểm trên không gian 2 cột `SCR-EG-04`. |
