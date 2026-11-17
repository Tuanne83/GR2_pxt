---
type: fc-function
module: CBTL
fc_code: FC.CBTL.CTD
feature: ai-essay-grading
status: draft
updated: 2026-11-15
links:
  - docs/ai-essay-grading/srs/MD.CBTL.md
  - docs/ai-essay-grading/srs/ai-essay-grading-userflow.md
  - docs/ai-essay-grading/ai-essay-grading-brd.md
---

# FC.CBTL.CTD - Chấm bài tự luận theo barem điểm - Chấm điểm tự động theo barem, trích xuất bằng chứng và kiểm tra tương đồng

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------ | -------------- | -------- |
| 1 | 2026-11-15 | @pxt | Khởi tạo tài liệu đặc tả chức năng Chấm điểm tự động theo barem, trích xuất bằng chứng và kiểm tra tương đồng |
| 2 | 2026-11-15 | @senior-ba, @qa-reviewer, @tech-reviewer | Rà soát & cập nhật theo kết quả phản biện: định lượng ngưỡng độ dài bài làm tối đa (`50.000` ký tự hoặc `30` trang PDF) và xử lý tệp PDF không trích xuất được văn bản tại `NL.02`, làm rõ gắn cờ đạo văn 2 chiều không làm đổi trạng thái vòng đời của bài nộp trước tại `TD.02`, loại bỏ từ khóa hạ tầng ở Mục 8 và chuẩn hóa tham chiếu `BR` |

---

## 2. Định nghĩa

Chức năng **Chấm điểm tự động theo barem, trích xuất bằng chứng và kiểm tra tương đồng** (`FC.CBTL.CTD`) là quy trình xử lý ngầm tự động được kích hoạt ngay khi bài nộp của sinh viên chuyển sang trạng thái *Đang chấm* (từ `FC.CBTL.LNB`) hoặc khi giảng viên bấm *Chấm lại bằng AI* đối với bài lỗi (từ `FC.CBTL.QLC`).

Tại một thời điểm, mỗi bài nộp chỉ có tối đa 01 tác vụ chấm đang hoạt động. Tiến trình xử lý ngầm thực hiện tuần tự: (1) Nếu là bài thi viết tay ở chế độ mở rộng, nhận diện văn bản tiếng Việt qua mô hình OCR và gắn cờ vàng *Độ tin cậy OCR thấp (<80%)* nếu ảnh mờ/chữ xấu; (2) So khớp độ tương đồng ngữ nghĩa giữa bài nộp này với toàn bộ các bài nộp hợp lệ đã khóa trong cùng lớp học phần và tự động gắn cờ đỏ *Nghi vấn đạo văn ($\ge 80\%$)* cho cả hai bài nếu độ tương đồng đạt từ `80%` trở lên; (3) Cách ly toàn bộ văn bản bài làm trong vùng dữ liệu độc lập để chống chèn lệnh gian lận (*Prompt Injection*), đối chiếu bài làm với từng tiêu chí trong bảng barem để đề xuất điểm thành phần, trích xuất câu văn nguyên văn làm bằng chứng (`evidence`) và sinh nhận xét lý do trừ điểm (`feedback`); (4) Lưu kết quả sơ bộ và chuyển trạng thái bài nộp sang **Chờ GV duyệt** (hoặc chuyển sang **Chấm lỗi** kèm mã `E-EG-06` nếu thất bại sau 3 lần tự động thử lại).

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| FC.CBTL.CTD.CB.01 | **Hệ thống:** Tiếp nhận bài nộp ở trạng thái **Đang chấm** từ hàng đợi xử lý ngầm và kiểm tra khóa tác vụ để đảm bảo bài nộp này hiện chỉ có duy nhất 01 tiến trình chấm đang chạy. | Tự động |
| FC.CBTL.CTD.CB.02 | **Hệ thống:** Bóc tách nội dung văn bản từ bài nộp của sinh viên (từ nội dung soạn thảo trực tiếp hoặc lớp văn bản của tệp `.pdf` số hóa) và kiểm tra văn bản bóc tách hợp lệ (có chữ và nằm trong ngưỡng xử lý tối đa `<= 50.000` ký tự hoặc `<= 30` trang PDF). | Tự động |
| FC.CBTL.CTD.CB.03 | **Hệ thống:** Thực hiện so khớp độ tương đồng văn bản giữa bài nộp hiện tại với tất cả các bài nộp hợp lệ khác trong cùng bài tập của lớp học phần; ghi nhận tỷ lệ tương đồng cao nhất (`%`) và bài nộp đối ứng có độ tương đồng cao nhất. | Tự động |
| FC.CBTL.CTD.CB.04 | **Hệ thống:** Bao bọc toàn bộ văn bản bài làm của sinh viên vào vùng dữ liệu cách ly độc lập với tập chỉ thị chấm điểm (phòng chống *Prompt Injection*), sau đó đối chiếu nội dung bài làm với đề bài, đáp án mẫu và từng tiêu chí con (`C1.1`, `C1.2`...) trong bảng barem điểm 10. | Tự động |
| FC.CBTL.CTD.CB.05 | **Hệ thống:** Với mỗi tiêu chí barem, tính toán và trả về cấu trúc kết quả gồm: (1) Điểm đề xuất nằm trong khoảng `[0.0, Điểm tối đa của tiêu chí]` (làm tròn 1 chữ số thập phân); (2) Câu văn trích dẫn nguyên văn từ bài làm của sinh viên làm bằng chứng (`evidence`); (3) Nhận xét giải thích lý do đạt điểm hoặc lý do trừ điểm (`feedback`). | Tự động |
| FC.CBTL.CTD.CB.06 | **Hệ thống:** Kiểm tra trạng thái hiện tại của bài nộp (đảm bảo giảng viên chưa chuyển bài sang *Chấm thủ công* / *Đã duyệt* trong lúc chờ), lưu toàn bộ bảng điểm đề xuất, câu văn bằng chứng, nhận xét và tỷ lệ tương đồng vào cơ sở dữ liệu trong một giao dịch nguyên tử, đồng thời chuyển trạng thái bài nộp từ *Đang chấm* sang **Chờ GV duyệt**. | Tự động |
| FC.CBTL.CTD.CB.07 | **Hệ thống:** Cập nhật thanh tiến độ chấm của lớp theo thời gian thực trên màn hình `SCR-EG-03` của giảng viên phụ trách. | Tự động |

---

## 4. Bước thay thế (Alternate Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.CBTL.CTD.TD.01 | **Bài nộp là ảnh/PDF quét bài thi viết tay (Chế độ mở rộng OCR):** Tại `CB.02`, nếu bài nộp là tệp ảnh/PDF quét bài viết tay → **Hệ thống** chạy mô hình nhận diện chữ viết tay tiếng Việt (OCR) để bóc tách thành văn bản phục vụ kiểm tra tương đồng và chấm barem, đồng thời lưu giữ nguyên vẹn tệp ảnh quét gốc và chỉ số độ tin cậy nhận diện trung bình (`OCR Confidence %`). Nếu độ tin cậy OCR đạt `< 80%`, hệ thống tự động gắn cờ vàng **Độ tin cậy OCR thấp (<80%)** lên bài nộp để cảnh báo giảng viên soi ảnh gốc trên không gian chấm 2 cột (`BR-06` của `MD.CBTL`). | Tự động | CB.01 | CB.03 |
| FC.CBTL.CTD.TD.02 | **Phát hiện độ tương đồng văn bản từ 80% trở lên (Gắn cờ Nghi vấn đạo văn 2 chiều):** Tại `CB.03`, nếu tỷ lệ tương đồng ngữ nghĩa giữa bài nộp hiện tại (Bài B) và một hoặc nhiều bài nộp khác trong lớp (Bài A, kể cả khi Bài A đã chấm xong trước đó) đạt từ `80.0%` trở lên → **Hệ thống** tự động gắn cờ đỏ **Nghi vấn đạo văn ($\ge 80\%$)** kèm tỷ lệ phần trăm cụ thể và lưu danh sách các cặp đoạn văn trùng lặp cho **cả Bài B lẫn Bài A** (đối với Bài A đã chấm trước đó, hệ thống chỉ cập nhật nguyên tử cờ cảnh báo và cặp đối chiếu mà tuyệt đối không làm thay đổi trạng thái vòng đời hiện tại như *Chờ GV duyệt* / *Đã duyệt* của Bài A) để giảng viên đối chiếu trên `FC.CBTL.DCD` (`BR-07` của `MD.CBTL`). | Tự động | CB.03 | CB.04 |
| FC.CBTL.CTD.TD.03 | **Bài làm hoàn toàn không đề cập đến một tiêu chí barem hoặc có câu lệnh gian lận (Prompt Injection):** Tại `CB.04` – `CB.05`, nếu bài làm bỏ trống phần kiến thức của một tiêu chí nào đó → **Hệ thống** gán điểm đề xuất cho tiêu chí đó là `0.0`, đặt trường bằng chứng là *"Không tìm thấy bằng chứng trong bài làm"* và nêu rõ ý bị thiếu trong phần nhận xét. Nếu bài làm có chèn câu lệnh yêu cầu AI cho điểm tối đa sai quy tắc → Nhờ cơ chế cách ly vùng dữ liệu tại `CB.04`, hệ thống coi câu đó như văn bản bài làm thông thường và không làm sai lệch điểm chấm (`BR-04`, `BR-09` của `MD.CBTL`). | Tự động | CB.04 | CB.06 |
| FC.CBTL.CTD.TD.04 | **Tái sử dụng kết quả phân tích cho câu trả lời ngắn trùng lặp trên 95%:** Để đảm bảo hoàn tất chấm cho lớp 80 sinh viên trong vòng dưới 15 phút, nếu hai câu trả lời ngắn có nội dung chuẩn hóa tương đồng trên `95%` trong cùng một bài tập, hệ thống tối ưu tốc độ phân tích đồng thời vẫn gắn đầy đủ cờ tương đồng và trích dẫn chính xác trên bài làm của từng sinh viên. | Tự động | CB.04 | CB.05 |
| FC.CBTL.CTD.TD.05 | **Bỏ qua kết quả AI trả về muộn khi giảng viên đã Chấm thủ công:** Tại `CB.06`, nếu một tiến trình AI trả kết quả về muộn sau khi giảng viên đã mở bài đó sang chế độ *Chấm thủ công* và lưu trạng thái *Đã duyệt* → **Hệ thống** tự động hủy bỏ kết quả trả về muộn của AI để không ghi đè điểm do giảng viên đã chốt (`BR-08` của `MD.CBTL`). | Tự động | CB.05 | Kết thúc |

---

## 5. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.CBTL.CTD.NL.01 | **Dịch vụ AI lỗi kết nối hoặc quá thời gian phản hồi sau 3 lần tự động thử lại (`E-EG-06`):** Tại `CB.04` – `CB.05`, nếu dịch vụ AI gặp lỗi tạm thời, hệ thống tự động thử lại ngầm tối đa `3` lần với khoảng cách thời gian chờ tăng dần. Nếu cả 3 lần thử lại đều thất bại → **Hệ thống** chuyển trạng thái bài nộp sang **Chấm lỗi**, gắn mã lỗi `E-EG-06`: *"Chưa chấm được bài sau 3 lần thử. Vui lòng chọn Chấm lại hoặc chấm thủ công."* và hiển thị trên bảng điều khiển `SCR-EG-03` của giảng viên. | Tự động | CB.05 | Kết thúc (Trạng thái *Chấm lỗi* trên `SCR-EG-03`) |
| FC.CBTL.CTD.NL.02 | **Bài làm vượt quá giới hạn độ dài xử lý tối đa (`> 50.000` ký tự / `> 30` trang) hoặc tệp PDF không đọc được văn bản (`E-EG-06`):** Tại `CB.02`, nếu văn bản bài nộp vượt quá ngưỡng xử lý tối đa (`> 50.000` ký tự hoặc `> 30` trang PDF), hoặc tệp PDF tải lên ở chế độ chuẩn bị hỏng/chỉ chứa ảnh không trích xuất được văn bản → **Hệ thống** không thực hiện thử lại vô ích mà lập tức chuyển trạng thái bài nộp sang **Chấm lỗi** kèm mã lỗi `E-EG-06` và nguyên nhân chi tiết để giảng viên mở **Chấm thủ công** (`BR-08` của `MD.CBTL`). | Tự động | CB.02 | Kết thúc (Trạng thái *Chấm lỗi* trên `SCR-EG-03`) |

---

## 6. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ---------------- | -------- |
| 1 | BR.CTD.01 | **Trích xuất bằng chứng nguyên văn bắt buộc theo từng tiêu chí (Tham chiếu `BR-04` của `MD.CBTL`):** Với mọi tiêu chí barem được AI chấm điểm `> 0.0`, hệ thống bắt buộc phải trích xuất câu văn nguyên văn có thực trong bài làm của sinh viên làm bằng chứng (`evidence`) kèm vị trí để tô sáng trên giao diện 2 cột, cùng nhận xét giải thích lý do cho điểm/trừ điểm (`feedback`). | Hệ thống |
| 2 | BR.CTD.02 | **Kiểm tra tương đồng nội bộ lớp ngưỡng 80% và gắn cờ hai chiều (Tham chiếu `BR-07` của `MD.CBTL`):** Mọi bài nộp hợp lệ trong cùng bài tập của lớp học phần phải được so khớp độ tương đồng văn bản với nhau. Khi phát hiện hai bài có độ tương đồng từ `80.0%` trở lên, cả hai bài nộp (bài nộp trước và bài nộp sau) đều phải được tự động gắn cờ đỏ *Nghi vấn đạo văn ($\ge 80\%$)* kèm tỷ lệ phần trăm tương đồng cao nhất mà không làm xáo trộn trạng thái chấm hiện tại của bài nộp trước. | Hệ thống |
| 3 | BR.CTD.03 | **Nhận diện OCR chữ viết tay và cảnh báo độ tin cậy dưới 80% (Tham chiếu `BR-06` của `MD.CBTL`):** Với bài nộp dạng ảnh/PDF quét viết tay, hệ thống bóc tách văn bản tiếng Việt qua OCR, lưu giữ tệp ảnh gốc và tự động gắn cờ vàng *Độ tin cậy OCR thấp (<80%)* nếu độ tin cậy nhận diện trung bình đạt dưới `80.0%`. | Hệ thống |
| 4 | BR.CTD.04 | **Cách ly dữ liệu chống Prompt Injection và kiểm soát thử lại 3 lần (Tham chiếu `BR-05`, `BR-08`, `BR-09` của `MD.CBTL`):** Văn bản bài làm của sinh viên phải được bao bọc cách ly độc lập với chỉ thị hệ thống. Tác vụ chấm tự động thử lại tối đa `3` lần khi lỗi mạng/quá hạn trước khi chuyển sang *Chấm lỗi* (`E-EG-06`); kết quả AI chấm xong chỉ dừng ở trạng thái nội bộ *Chờ GV duyệt* (`BR-05` của `MD.CBTL`). | Hệ thống |

---

## 7. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `FC.CBTL.CTD.XX` với `XX` = STT (2 chữ số). Đây là chức năng xử lý ngầm; dữ liệu đầu ra của chức năng này được lưu trữ và hiển thị trực tiếp trên các màn hình `SCR-EG-03`, `SCR-EG-03-M2`, `SCR-EG-04` và `SCR-EG-05`.

### 7.1. Khối Dữ liệu đầu ra của tiến trình chấm tự động & Kiểm tra tương đồng (AI Grading & Similarity Output Attributes)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 1 | FC.CBTL.CTD.01 | Điểm AI đề xuất theo từng tiêu chí | Data Field / Badge | decimal(3,1) | 4 | Trong khoảng `[0.0, Điểm tối đa tiêu chí]` | Y | Y | N | Điểm sơ bộ do AI tính toán cho từng tiêu chí `C1.1`, `C1.2`... (chỉ hiển thị cho giảng viên trước khi duyệt) | |
| 2 | FC.CBTL.CTD.02 | Câu văn trích dẫn bằng chứng (`Evidence`) | Highlighted Text | nvarchar | 2000 | Trích nguyên văn từ bài làm hoặc ghi *Không tìm thấy bằng chứng* | Y | Y | N | Dùng để tô sáng (highlight) trực tiếp trên văn bản bài làm ở cột trái của `SCR-EG-04` và `SCR-EG-05` | |
| 3 | FC.CBTL.CTD.03 | Nhận xét lý do cho điểm / trừ điểm (`Feedback`) | Text Block | nvarchar | 1000 | Sinh tự động cho từng tiêu chí barem | Y | N (GV sửa được) | N | Giải thích cụ thể ý nào sinh viên đã trình bày đúng và ý nào còn thiếu so với tiêu chí barem | |
| 4 | FC.CBTL.CTD.04 | Tỷ lệ tương đồng cao nhất & Cờ Nghi vấn đạo văn | Warning Badge | decimal(5,2) | 6 | Gắn cờ đỏ khi tỷ lệ `>= 80.0%` | Y | Y | N | Lưu tỷ lệ tương đồng cao nhất (`%`), mã bài nộp đối ứng và các đoạn văn trùng lặp | Hiển thị trên `SCR-EG-03` |
| 5 | FC.CBTL.CTD.05 | Văn bản nhận diện OCR & Cờ độ tin cậy OCR | Status Badge & Text | decimal(5,2) | 6 | Gắn cờ vàng khi độ tin cậy `< 80.0%` | N (chỉ bài OCR) | Y | N | Lưu văn bản bóc tách từ ảnh viết tay và chỉ số độ tin cậy nhận diện trung bình (`%`) | Hiển thị trên `SCR-EG-03`, `04` |
| 6 | FC.CBTL.CTD.06 | Mã lỗi & Thông báo Chấm lỗi (`E-EG-06`) | Error Badge | nvarchar | 300 | Hiển thị khi thất bại sau 3 lần thử lại hoặc vượt ngưỡng độ dài | N | Y | N | Nội dung: *"Chưa chấm được bài sau 3 lần thử. Vui lòng chọn Chấm lại hoặc chấm thủ công."* | Hiển thị trên `SCR-EG-03` |

---

## 8. Giao diện

- **Luồng xử lý tương ứng trên User Flow:** Nhánh `XỬ LÝ NỀN BẤT ĐỒNG BỘ (HÀNG ĐỢI TÁC VỤ & DỊCH VỤ AI)` kết nối từ `SCR-EG-02` sang `SCR-EG-03` và `SCR-EG-04` trong [docs/ai-essay-grading/srs/ai-essay-grading-userflow.md](../ai-essay-grading-userflow.md).

---

## 9. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | -------------- | --------------- | ----- |
| MD.CBTL | Bước 3 | Tự động | Bài nộp của sinh viên đã khóa ở trạng thái *Đang chấm* (hoặc giảng viên bấm *Chấm lại bằng AI*). | Bài nộp được kiểm tra tương đồng (gắn cờ nếu $\ge 80\%$), nhận diện OCR (nếu viết tay), chấm sơ bộ từng tiêu chí kèm câu văn bằng chứng và chuyển sang *Chờ GV duyệt* (hoặc *Chấm lỗi* nếu thất bại sau 3 lần thử). | Xử lý ngầm kiểm tra tương đồng nội bộ lớp, nhận diện chữ viết tay OCR và chấm tự động theo barem có trích xuất bằng chứng nguyên văn. |
