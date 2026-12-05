---
type: fc-function
module: CBTL
fc_code: FC.CBTL.TDB
feature: ai-essay-grading
status: draft
updated: 2026-11-15
links:
  - docs/ai-essay-grading/srs/MD.CBTL.md
  - docs/ai-essay-grading/srs/ai-essay-grading-userflow.md
  - docs/ai-essay-grading/ai-essay-grading-brd.md
---

# FC.CBTL.TDB - Chấm bài tự luận theo barem điểm - Thiết lập đề bài tự luận và cấu hình barem điểm

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------ | -------------- | -------- |
| 1 | 2026-11-15 | @pxt | Khởi tạo tài liệu đặc tả chức năng Thiết lập đề bài tự luận và cấu hình barem điểm |
| 2 | 2026-11-17 | @pxt | Bổ sung gắn chuẩn đầu ra cho từng tiêu chí barem, cảnh báo hình thức đánh giá và bảng độ phủ chuẩn (BR-13, BR-14 của MD.CBTL) |
| 2 | 2026-11-15 | @senior-ba, @qa-reviewer, @tech-reviewer | Rà soát & cập nhật theo kết quả phản biện: chuẩn hóa bước nhảy điểm tiêu chí `0.1` (`decimal(3,1)`), khóa sửa cấu trúc barem khi đã có sinh viên nộp bài, thêm xác nhận trước khi AI gợi ý ghi đè tiêu chí đã nhập tay, bổ sung `TD.04`, `NL.06`, `NL.07` và chuẩn hóa tham chiếu `BR` của `MD.CBTL` |

---

## 2. Định nghĩa

Chức năng **Thiết lập đề bài tự luận và cấu hình barem điểm** (`FC.CBTL.TDB`) cho phép **Giảng viên phụ trách lớp học phần** tạo mới hoặc chỉnh sửa một bài tập tự luận, thiết lập mốc thời gian nộp bài (*Hạn nộp*, *Hạn đóng*, *Thời hạn nhận phúc khảo*), cấu hình chế độ nhận bài (văn bản/PDF số hóa chuẩn hoặc bật thêm chế độ mở rộng nhận ảnh quét bài viết tay OCR) và xây dựng bảng barem chấm điểm từ `1` đến `10` tiêu chí phân cấp có tổng điểm bằng đúng `10.0`.

Để tiết kiệm thời gian biên soạn, giảng viên có thể nhập đề bài cùng đáp án tóm tắt rồi nhấn nút **AI gợi ý tiêu chí barem** để hệ thống tự động phân rã thành `3` đến `5` tiêu chí gợi ý kèm thang điểm thành phần. Sau khi giảng viên rà soát, tinh chỉnh mô tả và điểm số từng tiêu chí (`C1.1`, `C1.2`...) rồi bấm **Xuất bản bài tập**, hệ thống kiểm tra tính hợp lệ của các mốc thời gian và tổng điểm barem bằng chính xác `10.0` trước khi mở cổng nhận bài cho sinh viên trong lớp học phần.

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| FC.CBTL.TDB.CB.01 | **Người dùng (Giảng viên):** Trong không gian lớp học phần được phân công phụ trách, chọn mục **Bài tập tự luận** và nhấn nút **+ Tạo bài tập tự luận mới**. | Thao tác |
| FC.CBTL.TDB.CB.02 | **Hệ thống:** Kiểm tra quyền giảng viên phụ trách lớp (`BR-12` của `MD.CBTL`) và hiển thị màn hình **Thiết lập đề bài & Cấu hình Barem điểm** (`SCR-EG-01`) với các giá trị mặc định (Thời hạn nhận phúc khảo mặc định `7` ngày, tổng điểm barem yêu cầu `10.0`). | Tự động |
| FC.CBTL.TDB.CB.03 | **Người dùng (Giảng viên):** Nhập **Tiêu đề bài tập**, **Nội dung đề bài**, **Đáp án mẫu / Hướng dẫn chấm tóm tắt** (tùy chọn, dùng làm căn cứ cho AI gợi ý barem và chấm bài), chọn **Hạn nộp (Deadline)**, **Hạn đóng (Close date)**, **Thời hạn nhận phúc khảo (ngày)** và cấu hình định dạng bài nộp cho phép. | Thao tác |
| FC.CBTL.TDB.CB.04 | **Người dùng (Giảng viên):** Nhấn nút **AI gợi ý tiêu chí barem** để yêu cầu hệ thống đề xuất nhanh bảng tiêu chí chấm điểm từ đề bài và đáp án mẫu vừa nhập. | Thao tác |
| FC.CBTL.TDB.CB.05 | **Hệ thống:** Kiểm tra trường *Nội dung đề bài* đã có dữ liệu (nếu trên bảng barem đã có tiêu chí do giảng viên nhập trước đó thì hiển thị hộp thoại xác nhận trước khi ghi đè), tạm khóa nút *AI gợi ý tiêu chí barem*, phân tích nội dung đề bài để sinh từ `3` đến `5` tiêu chí con gắn mã phân cấp (`C1.1`, `C1.2`...), mô tả yêu cầu cần đạt và điểm tối đa từng tiêu chí sao cho tổng bằng `10.0`, sau đó điền lên bảng cấu hình barem trên màn hình `SCR-EG-01`. | Tự động |
| FC.CBTL.TDB.CB.06 | **Người dùng (Giảng viên):** Xem xét, chỉnh sửa trực tiếp mã tiêu chí, tên/mô tả tiêu chí, điểm tối đa của từng tiêu chí (hoặc thêm/xóa dòng tiêu chí trong giới hạn `1–10` tiêu chí) và nhấn nút **Xuất bản bài tập**. | Thao tác |
| FC.CBTL.TDB.CB.07 | **Hệ thống:** Kiểm tra toàn bộ ràng buộc nghiệp vụ: (1) Các trường bắt buộc không để trống và mã tiêu chí không trùng lặp; (2) `Hạn nộp > Thời điểm hiện tại` và `Hạn đóng >= Hạn nộp`; (3) Thời hạn nhận phúc khảo từ `1` đến `30` ngày; (4) Số lượng tiêu chí barem từ `1` đến `10` tiêu chí; (5) Điểm tối đa mỗi tiêu chí `> 0.0` (bước nhảy `0.1`, làm tròn 1 chữ số thập phân) và tổng điểm tất cả các tiêu chí bằng chính xác `10.0`. | Tự động |
| FC.CBTL.TDB.CB.08 | **Hệ thống:** Dữ liệu hợp lệ → Lưu thông tin bài tập tự luận và bảng barem tiêu chí vào cơ sở dữ liệu ở trạng thái *Đã xuất bản* trong một giao dịch nguyên tử, mở cổng nhận bài cho sinh viên trong lớp và điều hướng giảng viên sang màn hình **Bảng điều khiển tiến độ chấm & Danh sách bài nộp** (`SCR-EG-03`). | Tự động |

---

## 4. Bước thay thế (Alternate Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.CBTL.TDB.TD.01 | **Giảng viên tự cấu hình bảng barem thủ công không dùng AI gợi ý:** Tại `CB.04`, **Giảng viên** không bấm nút *AI gợi ý tiêu chí barem* mà nhấn nút **+ Thêm tiêu chí** để tự nhập tay từng tiêu chí (`C1.1`, `C1.2`...), mô tả yêu cầu đạt điểm và điểm tối đa cho đến khi tổng điểm đạt `10.0`. | Thao tác | CB.03 | CB.06 |
| FC.CBTL.TDB.TD.02 | **Giảng viên lưu bài tập ở trạng thái Bản nháp (Chưa xuất bản):** Tại `CB.06`, **Giảng viên** nhấn nút **Lưu bản nháp** → **Hệ thống** lưu thông tin đề bài và các tiêu chí hiện có ở trạng thái *Bản nháp* (chưa mở cho sinh viên thấy và chưa bắt buộc tổng điểm barem phải đủ `10.0` ngay lúc lưu nháp). | Thao tác | CB.06 | Kết thúc |
| FC.CBTL.TDB.TD.03 | **Bật chế độ mở rộng cho phép nộp ảnh quét bài viết tay (OCR):** Tại `CB.03`, **Giảng viên** bật tùy chọn **Cho phép nộp ảnh/PDF quét bài viết tay (OCR tiếng Việt)** → **Hệ thống** mở thêm định dạng `.jpg`, `.jpeg`, `.png` và kích hoạt quy trình nhận diện chữ viết tay OCR cho bài tập này. | Thao tác | CB.03 | CB.04 |
| FC.CBTL.TDB.TD.04 | **Chỉnh sửa bài tập đã lưu nháp hoặc gia hạn thời gian trước khi có bài nộp:** Khi giảng viên mở lại một bài tập ở trạng thái *Bản nháp* (hoặc *Đã xuất bản* nhưng chưa có sinh viên nào nộp bài), giảng viên được chỉnh sửa toàn bộ đề bài và bảng barem. Khi đã có ít nhất `01` sinh viên nộp bài, hệ thống tự động khóa chỉnh sửa cấu trúc tiêu chí và điểm tối đa của bảng barem (chỉ cho phép gia hạn thêm *Hạn nộp* / *Hạn đóng* nếu chưa đóng cổng) để đảm bảo công bằng đồng nhất cho cả lớp. | Tương tác | CB.01 | CB.08 |

---

## 5. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.CBTL.TDB.NL.01 | **Tổng điểm các tiêu chí barem khác 10.0 hoặc điểm tiêu chí <= 0.0 (`E-EG-01`):** Tại `CB.07`, nếu tổng điểm các tiêu chí con khác `10.0` (ví dụ `8.5` hoặc `10.5`) hoặc có tiêu chí có điểm `<= 0.0` → **Hệ thống** chặn xuất bản, làm nổi bật thanh tổng điểm màu đỏ và hiển thị thông báo `E-EG-01`: *"Tổng điểm các tiêu chí phải bằng chính xác 10.0 (Hiện tại: {Tổng_hiện_tại} đ)."* | Tự động | CB.07 | CB.06 |
| FC.CBTL.TDB.NL.02 | **Số lượng tiêu chí barem vượt quá 10 tiêu chí hoặc rỗng (`E-EG-01`):** Tại `CB.06` – `CB.07`, khi bảng barem đã đạt `10` tiêu chí, hệ thống khóa nút **+ Thêm tiêu chí**; nếu giảng viên xóa hết tiêu chí (0 tiêu chí) hoặc gửi dữ liệu vượt 10 tiêu chí → **Hệ thống** chặn xuất bản và báo lỗi `E-EG-01`: *"Bảng barem phải có từ 1 đến tối đa 10 tiêu chí chấm điểm."* | Tự động | CB.07 | CB.06 |
| FC.CBTL.TDB.NL.03 | **Mốc thời gian Hạn nộp / Hạn đóng / Thời hạn phúc khảo không hợp lệ (`E-EG-01`):** Tại `CB.07`, nếu `Hạn nộp <= Thời điểm hiện tại`, `Hạn đóng < Hạn nộp` hoặc *Thời hạn nhận phúc khảo* nằm ngoài khoảng `[1, 30]` ngày → **Hệ thống** chặn xuất bản, viền đỏ ô thời gian và báo lỗi `E-EG-01`: *"Thời gian không hợp lệ: Hạn nộp phải lớn hơn thời điểm hiện tại, Hạn đóng phải lớn hơn hoặc bằng Hạn nộp và Thời hạn phúc khảo từ 1 đến 30 ngày."* | Tự động | CB.07 | CB.03 |
| FC.CBTL.TDB.NL.04 | **Bấm AI gợi ý tiêu chí barem khi chưa nhập Nội dung đề bài:** Tại `CB.04`, nếu giảng viên để trống trường *Nội dung đề bài* mà bấm *AI gợi ý tiêu chí barem* → **Hệ thống** nhắc nhập nội dung đề bài trước khi gọi gợi ý. | Tự động | CB.04 | CB.03 |
| FC.CBTL.TDB.NL.05 | **Dịch vụ AI gợi ý tiêu chí barem tạm thời không phản hồi:** Tại `CB.05`, nếu dịch vụ AI quá thời gian chờ (15 giây) hoặc lỗi kết nối → **Hệ thống** mở khóa lại nút *AI gợi ý tiêu chí barem*, hiển thị thông báo nhắc giảng viên có thể bấm thử lại hoặc tiếp tục nhập tay các tiêu chí trên bảng barem mà không làm gián đoạn việc tạo bài tập (`BR-01` của `MD.CBTL`). | Tự động | CB.05 | TD.01 |
| FC.CBTL.TDB.NL.06 | **Bỏ trống trường bắt buộc hoặc trùng lặp Mã tiêu chí phân cấp (`E-EG-01`):** Tại `CB.07`, nếu giảng viên bỏ trống *Tiêu đề bài tập*, *Nội dung đề bài*, *Mô tả tiêu chí* hoặc nhập 2 dòng tiêu chí có cùng mã (ví dụ cùng là `C1.1`) → **Hệ thống** viền đỏ trường lỗi và yêu cầu bổ sung / chỉnh sửa mã tiêu chí duy nhất trước khi xuất bản. | Tự động | CB.07 | CB.06 |
| FC.CBTL.TDB.NL.07 | **Giảng viên cố sửa cấu trúc barem khi đã có sinh viên nộp bài hoặc nhấn Hủy bỏ:** Tại `TD.04`, nếu bài tập đã có `>= 1` bài nộp của sinh viên → **Hệ thống** khóa chỉnh sửa các dòng tiêu chí barem kèm thông báo giải thích. Nếu giảng viên nhấn **Hủy bỏ** trên màn hình tạo mới → Hệ thống điều hướng về danh sách bài tập tự luận của lớp. | Tự động / Thao tác | CB.06 | Kết thúc |

---

## 6. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ---------------- | -------- |
| 1 | BR.TDB.01 | **Quy tắc chuẩn hóa bảng barem điểm 10 và khóa barem khi có bài nộp (Tham chiếu `BR-01` của `MD.CBTL`):** Bảng barem bắt buộc gồm từ `1` đến tối đa `10` tiêu chí con gắn mã phân cấp duy nhất (`C1.1`, `C1.2`...). Điểm tối đa của mỗi tiêu chí phải lớn hơn `0.0` (kiểu số thập phân `decimal(3,1)`, bước nhảy `0.1`, làm tròn 1 chữ số thập phân) và tổng điểm của toàn bộ các tiêu chí phải bằng chính xác `10.0`. Vi phạm bất kỳ điều kiện nào sẽ bị chặn xuất bản với mã lỗi `E-EG-01`. Ngay khi bài tập có từ `01` bài nộp của sinh viên trở lên, cấu trúc tiêu chí và thang điểm barem bị khóa cứng để bảo đảm công bằng. | Hệ thống |
| 2 | BR.TDB.02 | **Quy tắc hai mốc thời gian Hạn nộp và Hạn đóng (Tham chiếu `BR-01`, `BR-02` của `MD.CBTL`):** *Hạn nộp (Deadline)* là mốc tính nộp đúng hạn (nộp sau mốc này sẽ bị gắn nhãn *Nộp trễ*); *Hạn đóng (Close date)* là mốc khóa cứng cổng nhận bài và tự động đẩy các bài đã nộp vào hàng đợi chấm. Bắt buộc thỏa mãn: `Hạn đóng >= Hạn nộp > Thời điểm xuất bản`. | Hệ thống |
| 4 | BR.TDB.04 | **Gắn chuẩn đầu ra cho từng tiêu chí barem (Tham chiếu `BR-13`, `BR-14` của `MD.CBTL`):** Mỗi tiêu chí barem gắn đúng `01` chuẩn đầu ra chính của môn — gắn ở cấp tiêu chí chứ không gắn cho cả bài, vì một bài tự luận thường chạm nhiều chuẩn. Môn chưa khai chuẩn đầu ra thì ẩn cột gắn chuẩn và vẫn lập barem, xuất bản bình thường. | Người dùng / Hệ thống |
| 5 | BR.TDB.05 | **Cảnh báo gắn chuẩn và bảng độ phủ (Tham chiếu `BR-14` của `MD.CBTL`):** Hệ thống cảnh báo khi ma trận kiểm tra đánh giá của đề cương không đánh giá chuẩn được gắn bằng hình thức *Bài luận*, và hiển thị bảng độ phủ cho biết mỗi chuẩn chiếm bao nhiêu điểm trên thang `10.0` cùng tiêu chí nào chưa gắn chuẩn. Cảnh báo **không chặn** lưu hay xuất bản bài tập. | Hệ thống |
| 3 | BR.TDB.03 | **Cơ chế dự phòng khi dùng AI gợi ý barem (Tham chiếu `BR-01` của `MD.CBTL`):** Tính năng *AI gợi ý tiêu chí barem* chỉ là công cụ hỗ trợ khởi tạo nháp; nếu bảng barem đã có dữ liệu nhập tay thì hệ thống phải hỏi xác nhận trước khi ghi đè. Nếu dịch vụ AI gợi ý tạm thời gián đoạn, giảng viên vẫn tự nhập bảng barem thủ công và xuất bản bài tập bình thường. | Hệ thống / Giảng viên |

---

## 7. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `FC.CBTL.TDB.XX` với `XX` = STT (2 chữ số). Màn hình áp dụng: `SCR-EG-01` (*Thiết lập đề bài & Cấu hình Barem điểm*).

### 7.1. Khối Thông tin đề bài & Cấu hình thời gian (Assignment Metadata & Schedule)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 1 | FC.CBTL.TDB.01 | Tiêu đề bài tập tự luận | Textbox | nvarchar | 200 | Placeholder: *Nhập tiêu đề bài tập tự luận...* | Y | N | N | Không để trống, tối thiểu 5 ký tự | |
| 2 | FC.CBTL.TDB.02 | Nội dung đề bài | Rich Text / Markdown Editor | nvarchar | 5000 | Placeholder: *Nhập câu hỏi và yêu cầu chi tiết của đề bài...* | Y | N | N | Không để trống; dùng làm đề bài hiển thị cho sinh viên và ngữ cảnh cho AI chấm | |
| 3 | FC.CBTL.TDB.03 | Đáp án mẫu / Hướng dẫn chấm tóm tắt | Textarea | nvarchar | 5000 | Tùy chọn nhập | N | N | N | Cung cấp các ý chính cần có để AI gợi ý barem và chấm điểm chính xác hơn (ẩn với sinh viên) | |
| 4 | FC.CBTL.TDB.04 | Hạn nộp (Deadline) | DateTime Picker | datetime | N/A | Phải lớn hơn thời điểm hiện tại | Y | N | N | Mốc thời gian nộp bài đúng hạn (`DD/MM/YYYY HH:mm`) | |
| 5 | FC.CBTL.TDB.05 | Hạn đóng cổng nộp (Close Date) | DateTime Picker | datetime | N/A | Mặc định bằng *Hạn nộp*; bắt buộc `>= Hạn nộp` | Y | N | N | Mốc khóa cứng không nhận thêm bài nộp và tự động khóa các bài đã nộp để chấm (`E-EG-01` nếu `< Hạn nộp`) | |
| 6 | FC.CBTL.TDB.06 | Thời hạn nhận phúc khảo (ngày) | Number Input | int | 2 | Mặc định: `7` (ngày); Khoảng hợp lệ: `1 – 30` ngày | Y | N | N | Số ngày sinh viên được phép gửi đơn phúc khảo tính từ thời điểm giảng viên công bố điểm | |
| 7 | FC.CBTL.TDB.07 | Cho phép nộp ảnh/PDF quét bài viết tay (OCR) | Toggle Switch | boolean | 1 | Mặc định: `False` (Chỉ nhận văn bản & PDF số hóa) | Y | N | N | Khi bật (`True`), cho phép sinh viên tải lên ảnh/PDF bài viết tay để chạy OCR tiếng Việt | Phạm vi mở rộng |
| 8 | FC.CBTL.TDB.08 | Tệp PDF minh họa đề bài | File Upload | file | 20MB | Tùy chọn, chỉ nhận `.pdf` | N | N | N | Đính kèm thêm tệp PDF (đề thi mẫu, số liệu, hình minh họa...) hiển thị CÙNG `prompt` cho mọi thành viên lớp (giảng viên và sinh viên) — khác đáp án mẫu (`TDB.03`), tệp này KHÔNG ẩn với sinh viên. Thay tệp mới thì tệp cũ bị xóa khỏi kho. Sai định dạng hoặc quá 20 MB trả `E-EG-04` | Bổ sung 2026-12-05 |

### 7.2. Khối Cấu hình Bảng Barem tiêu chí chấm điểm (Rubric Criteria Builder)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 8 | FC.CBTL.TDB.08 | AI gợi ý tiêu chí barem | Button | N/A | N/A | Secondary Button có biểu tượng AI | N | N | N | Nhấn để AI tự động sinh 3–5 tiêu chí từ đề bài và đáp án mẫu; hỏi xác nhận nếu bảng đã có tiêu chí | Kích hoạt `CB.04` |
| 9 | FC.CBTL.TDB.09 | Mã tiêu chí phân cấp | Textbox | varchar | 10 | Tự đánh mã gợi ý: `C1.1`, `C1.2`, `C2.1`... | Y | N | Y (trong bài) | Định danh duy nhất của từng tiêu chí trong bảng barem của bài tập | |
| 10 | FC.CBTL.TDB.10 | Tên & Mô tả yêu cầu đạt điểm của tiêu chí | Textarea | nvarchar | 1000 | Không để trống | Y | N | N | Mô tả rõ ý kiến thức, lập luận hoặc điều kiện cần có trong bài làm để đạt điểm tiêu chí này | |
| 11 | FC.CBTL.TDB.11 | Điểm tối đa của tiêu chí | Number Input | decimal(3,1) | 4 | Lớn hơn `0.0`, tối đa `10.0`, bước nhảy `0.1` (1 chữ số thập phân) | Y | N | N | Điểm thành phần của tiêu chí; tự động cộng dồn vào Tổng điểm barem | |
| 12 | FC.CBTL.TDB.12 | Thêm tiêu chí / Xóa tiêu chí | Button / Icon Button | N/A | N/A | Khóa nút Thêm khi đã đủ `10` tiêu chí | N | N | N | Cho phép thêm mới (tối đa 10 dòng) hoặc xóa dòng tiêu chí (tối thiểu còn 1 dòng) | |
| 13 | FC.CBTL.TDB.13 | Bộ đếm Tổng điểm Barem & Cảnh báo lệch điểm | Summary Badge | varchar | 100 | Định dạng: `Tổng điểm: {Sum}/10.0 đ ({N}/10 tiêu chí)` | Y | Y | N | Hiển thị màu xanh khi `Sum = 10.0`; hiển thị màu đỏ kèm lỗi `E-EG-01` và số điểm còn thiếu/thừa khi `Sum != 10.0` | |
| 15 | FC.CBTL.TDB.15 | Hộp chọn Chuẩn đầu ra của tiêu chí | Dropdown | varchar | 10 | Mặc định trống | N | N | N | Mỗi dòng tiêu chí có một hộp chọn, liệt kê các chuẩn *Đang dùng* của môn kèm mã và phát biểu rút gọn. Ẩn cả cột khi môn chưa khai chuẩn đầu ra (`BR.TDB.04`) | |
| 16 | FC.CBTL.TDB.16 | Cảnh báo hình thức đánh giá của chuẩn | Inline Warning Badge | varchar | 150 | Ẩn mặc định | N | Y | N | Hiện trên dòng tiêu chí khi đề cương không đánh giá chuẩn đã gắn bằng *Bài luận*: *"Đề cương không đánh giá {CĐR} bằng bài luận"* (`BR.TDB.05`) | Không chặn lưu |
| 17 | FC.CBTL.TDB.17 | Bảng độ phủ chuẩn đầu ra của bài tập | Summary Table | N/A | N/A | Cập nhật theo barem đang nhập | N | Y | N | Cột: `Mã CĐR`, `Số tiêu chí`, `Tổng điểm / 10.0`. Chuẩn chưa có tiêu chí nào và tiêu chí chưa gắn chuẩn đều bôi vàng | Ẩn khi môn chưa khai chuẩn đầu ra |
| 14 | FC.CBTL.TDB.14 | Hủy bỏ / Lưu bản nháp / Xuất bản bài tập | Button Group | N/A | N/A | Nút chính: `Xuất bản bài tập` | N | N | N | Nhấn *Xuất bản bài tập* để kiểm tra `CB.07` và phát hành bài tập cho lớp học phần | |

---

## 8. Giao diện

- **Màn hình tương ứng trên User Flow:** `SCR-EG-01` (*Thiết lập đề bài & Cấu hình Barem điểm*) trong [docs/ai-essay-grading/srs/ai-essay-grading-userflow.md](../ai-essay-grading-userflow.md).
- **Thiết bị hỗ trợ:** Tối ưu cho màn hình máy tính để bàn (*Desktop* `>= 1024px`) của Giảng viên.

---

## 9. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | -------------- | --------------- | ----- |
| MD.CBTL | Bước 1 | Thao tác / Tự động | Giảng viên đã đăng nhập và được phân công phụ trách lớp học phần. | Bài tập tự luận cùng bảng barem từ 1–10 tiêu chí có tổng điểm bằng đúng `10.0` được lưu và mở cổng nhận bài cho sinh viên. | Giảng viên thiết lập đề bài, mốc thời gian và bảng barem điểm (có AI gợi ý) trên màn hình `SCR-EG-01`. |
