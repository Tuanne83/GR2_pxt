---
type: fc-function
module: CBTL
fc_code: FC.CBTL.XPK
feature: ai-essay-grading
status: draft
updated: 2026-11-15
links:
  - docs/ai-essay-grading/srs/MD.CBTL.md
  - docs/ai-essay-grading/srs/ai-essay-grading-userflow.md
  - docs/ai-essay-grading/ai-essay-grading-brd.md
---

# FC.CBTL.XPK - Chấm bài tự luận theo barem điểm - Xem điểm chi tiết kèm bằng chứng và gửi yêu cầu phúc khảo

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------ | -------------- | -------- |
| 1 | 2026-11-15 | @pxt | Khởi tạo tài liệu đặc tả chức năng Xem điểm chi tiết kèm bằng chứng và gửi yêu cầu phúc khảo |
| 2 | 2026-11-15 | @senior-ba, @qa-reviewer, @tech-reviewer | Rà soát & cập nhật theo kết quả phản biện: cho phép gửi phúc khảo từ cả trạng thái `Đã công bố` và `Đã công bố lại` (nếu giảng viên chủ động điều chỉnh điểm trước đó mà sinh viên chưa dùng lượt phúc khảo nào), tách thông điệp `E-EG-05` theo nguyên nhân hết hạn vs đã dùng hết 1 lượt, bổ sung xem lại ảnh quét gốc tại `FC.CBTL.XPK.02` và khóa nguyên tử chống gửi trùng |

---

## 2. Định nghĩa

Chức năng **Xem điểm chi tiết kèm bằng chứng và gửi yêu cầu phúc khảo** (`FC.CBTL.XPK`) cho phép **Sinh viên** sau khi nhận được thông báo công bố điểm của bài tập tự luận có thể mở màn hình kết quả (`SCR-EG-05`) để xem điểm tổng kết, bảng phân rã điểm số của từng tiêu chí barem (`C1.1`, `C1.2`...) kèm lời nhận xét và câu văn trích dẫn bằng chứng được tô sáng trực tiếp trên bài làm của mình, đồng thời hỗ trợ mở ngăn kéo gửi đơn phúc khảo trực tuyến (`SCR-EG-06`) nếu sinh viên thấy điểm chấm chưa thỏa đáng.

Khi sinh viên muốn khiếu nại điểm số, hệ thống kiểm tra bài nộp của sinh viên đang còn trong thời hạn nhận phúc khảo (mặc định `7 ngày` kể từ thời điểm bài nộp được công bố hoặc điều chỉnh điểm gần nhất) và sinh viên chưa từng gửi đơn phúc khảo cho bài tập này (tối đa `01 lần/bài tập`). Trên ngăn kéo `SCR-EG-06`, sinh viên bắt buộc phải tích chọn ít nhất `01` tiêu chí barem muốn phúc khảo và nhập nội dung giải trình cụ thể từ `20` đến `1.000` ký tự. Sau khi gửi đơn thành công, bài nộp chuyển sang trạng thái **Đang phúc khảo** và gửi thông báo tới Giảng viên phụ trách lớp (`FC.CBTL.GPK`). Khi giảng viên giải quyết xong hoặc chủ động điều chỉnh điểm sau công bố, màn hình `SCR-EG-05` hiển thị rõ điểm mới được **bôi đỏ** kèm nội dung phản hồi chính thức của giảng viên.

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| FC.CBTL.XPK.CB.01 | **Người dùng (Sinh viên):** Nhấp vào thông báo công bố điểm hoặc mở bài tập tự luận đã có trạng thái *Đã công bố* (hoặc *Đã công bố lại*) để vào màn hình **Xem kết quả điểm chi tiết & Bằng chứng trích dẫn** (`SCR-EG-05`). | Thao tác |
| FC.CBTL.XPK.CB.02 | **Hệ thống:** Kiểm tra quyền sở hữu bài nộp (`BR-12` của `MD.CBTL` — sinh viên chỉ được xem bài của chính mình), tải điểm tổng kết, bảng điểm từng tiêu chí barem kèm câu văn trích dẫn bằng chứng (`evidence`), nhận xét (`feedback`), lịch sử chỉnh sửa điểm/phúc khảo (nếu có) và kiểm tra thời hạn nhận phúc khảo còn lại cùng số lần đã gửi phúc khảo của bài nộp. | Tự động |
| FC.CBTL.XPK.CB.03 | **Hệ thống:** Hiển thị màn hình `SCR-EG-05`: hiển thị tổng điểm (`/10.0`), bài làm của sinh viên với các câu văn bằng chứng được tô màu theo từng tiêu chí (kèm tab xem lại tệp ảnh quét gốc nếu là bài thi viết tay), bảng chi tiết điểm và nhận xét của từng tiêu chí barem, cùng nút **Gửi yêu cầu phúc khảo** (kèm đồng hồ đếm ngược số ngày/giờ còn lại trong hạn phúc khảo). | Tự động |
| FC.CBTL.XPK.CB.04 | **Người dùng (Sinh viên):** Đọc kỹ bằng chứng và nhận xét từng tiêu chí; nếu chưa đồng ý với kết quả của một hoặc nhiều tiêu chí, nhấn vào nút **Gửi yêu cầu phúc khảo**. | Thao tác |
| FC.CBTL.XPK.CB.05 | **Hệ thống:** Kiểm tra điều kiện: (1) Thời điểm máy chủ hiện tại vẫn nằm trong thời hạn nhận phúc khảo của bài nộp (`<= Thời điểm công bố/cập nhật điểm + Thời hạn phúc khảo`); (2) Sinh viên chưa từng gửi đơn phúc khảo nào trước đó cho bài tập này (`Số lần đã phúc khảo = 0`, kể cả khi bài đang ở trạng thái *Đã công bố* hay *Đã công bố lại* do giảng viên chủ động sửa điểm trước đó). Điều kiện hợp lệ → Mở ngăn kéo trượt **Gửi đơn phúc khảo trực tuyến** (`SCR-EG-06`). | Tự động |
| FC.CBTL.XPK.CB.06 | **Người dùng (Sinh viên):** Trên ngăn kéo `SCR-EG-06`, tích chọn ít nhất `01` tiêu chí barem (`C1.1`, `C1.2`...) muốn khiếu nại, nhập đoạn văn giải trình nêu rõ căn cứ trong bài làm (độ dài từ `20` đến `1.000` ký tự sau khi cắt khoảng trắng thừa) và nhấn nút **Gửi đơn phúc khảo**. | Thao tác |
| FC.CBTL.XPK.CB.07 | **Hệ thống:** Kiểm tra ràng buộc dữ liệu đầu vào: đã chọn `>= 1` tiêu chí barem, độ dài giải trình sau khi cắt khoảng trắng thừa nằm trong khoảng `[20, 1.000]` ký tự, và kiểm tra lại thời hạn phúc khảo theo giờ máy chủ. | Tự động |
| FC.CBTL.XPK.CB.08 | **Hệ thống:** Dữ liệu hợp lệ → Thực hiện trong một giao dịch nguyên tử: lưu đơn phúc khảo vào cơ sở dữ liệu, tăng số lần đã phúc khảo của bài nộp lên `1`, chuyển trạng thái bài nộp sang **Đang phúc khảo**, khóa vĩnh viễn quyền gửi thêm đơn phúc khảo mới, đóng ngăn kéo `SCR-EG-06`, hiển thị thông báo *"Đã gửi yêu cầu phúc khảo thành công. Giảng viên sẽ xem xét và phản hồi sớm."* và gửi thông báo có đơn phúc khảo mới cho Giảng viên phụ trách lớp. | Tự động |

---

## 4. Bước thay thế (Alternate Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.CBTL.XPK.TD.01 | **Sinh viên hài lòng với kết quả điểm và chỉ xem minh chứng:** Tại `CB.03`, **Sinh viên** nhấp vào từng tiêu chí barem để đối chiếu câu văn bằng chứng được tô sáng trên bài làm của mình, hoàn toàn đồng ý với kết quả và đóng màn hình mà không mở ngăn kéo phúc khảo. | Thao tác | CB.03 | Kết thúc |
| FC.CBTL.XPK.TD.02 | **Xem kết quả sau khi Giảng viên đã giải quyết phúc khảo hoặc điều chỉnh điểm sau công bố (*Đã công bố lại*):** Tại `CB.02` – `CB.03`, nếu bài nộp đang ở trạng thái **Đã công bố lại** → **Hệ thống** hiển thị khung kết quả phúc khảo/điều chỉnh điểm ở đầu màn hình `SCR-EG-05` gồm: quyết định của giảng viên (*Đã cập nhật điểm* hoặc *Giữ nguyên điểm*), nội dung phản hồi giải thích của giảng viên, đồng thời **bôi đỏ** các điểm số tiêu chí và tổng điểm mới đã được chỉnh sửa so với lần công bố đầu tiên (`BR-11` của `MD.CBTL`, `AC.12`). | Tự động | CB.02 | CB.03 |

---

## 5. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.CBTL.XPK.NL.01 | **Đã hết thời hạn nhận phúc khảo (quá 7 ngày) hoặc sinh viên đã gửi đủ 01 lần phúc khảo (`E-EG-05`):** Tại `CB.02`, `CB.05` hoặc `CB.07`, nếu thời điểm hiện tại đã vượt quá hạn nhận phúc khảo hoặc sinh viên đã từng gửi `01` đơn phúc khảo cho bài tập này → **Hệ thống** khóa nút mở đơn phúc khảo và hiển thị thông báo cụ thể theo nguyên nhân (`E-EG-05`): (a) Nếu quá hạn: *"Đã hết thời hạn gửi yêu cầu phúc khảo cho bài tập này."*; (b) Nếu đã dùng hết lượt: *"Bạn đã sử dụng hết quyền phúc khảo cho bài tập này (tối đa 1 lần/bài tập)."* | Tự động | CB.02 / CB.05 / CB.07 | Kết thúc (Giữ nguyên `SCR-EG-05`) |
| FC.CBTL.XPK.NL.02 | **Sinh viên chưa chọn tiêu chí barem nào hoặc giải trình ngoài khoảng 20 – 1.000 ký tự:** Tại `CB.07`, nếu sinh viên chưa tích chọn ít nhất 01 tiêu chí barem hoặc nội dung giải trình ngắn hơn `20` ký tự / dài hơn `1.000` ký tự → **Hệ thống** chặn gửi đơn, viền đỏ trường lỗi trên ngăn kéo `SCR-EG-06` và hiển thị thông báo: *"Vui lòng chọn ít nhất 1 tiêu chí cần phúc khảo và nhập nội dung giải trình từ 20 đến 1.000 ký tự."* (`AC.11`). | Tự động | CB.07 | CB.06 (Giữ nguyên `SCR-EG-06`) |
| FC.CBTL.XPK.NL.03 | **Sinh viên cố truy cập đường dẫn xem bài làm hoặc kết quả phúc khảo của sinh viên khác (`BR-12` của `MD.CBTL`):** Tại `CB.02`, nếu Sinh viên A truy cập vào bài nộp của Sinh viên B → **Hệ thống** từ chối truy cập ngay lập tức và ẩn toàn bộ thông tin bài làm, điểm số (`AC.15`). | Tự động | CB.02 | Kết thúc |
| FC.CBTL.XPK.NL.04 | **Sinh viên nhấn Hủy bỏ / Đóng ngăn kéo phúc khảo (`SCR-EG-06`):** Tại `CB.06`, nếu **Sinh viên** nhấn nút **Hủy bỏ** trước khi gửi đơn → **Hệ thống** đóng ngăn kéo `SCR-EG-06`, giữ nguyên trạng thái bài nộp và sinh viên vẫn còn nguyên lượt phúc khảo nếu còn trong thời hạn. | Thao tác | CB.06 | CB.03 (Về `SCR-EG-05`) |

---

## 6. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ---------------- | -------- |
| 1 | BR.XPK.01 | **Minh bạch hóa bằng chứng trích dẫn và điểm sửa bôi đỏ (Tham chiếu `BR-04`, `BR-11` của `MD.CBTL`):** Khi bài nộp ở trạng thái *Đã công bố* hoặc *Đã công bố lại*, sinh viên phải xem được đầy đủ điểm thành phần, câu văn trích dẫn bằng chứng (`evidence`) được tô sáng trên bài làm và nhận xét của từng tiêu chí barem. Nếu điểm của tiêu chí hoặc tổng điểm được giảng viên sửa sau khi đã công bố lần đầu, điểm mới phải được **bôi đỏ** kèm hiển thị điểm cũ và lời phản hồi của giảng viên. | Hệ thống |
| 2 | BR.XPK.02 | **Ràng buộc 01 lần phúc khảo, thời hạn 7 ngày và giải trình 20–1.000 ký tự (Tham chiếu `BR-10` của `MD.CBTL`):** Mỗi sinh viên chỉ được gửi tối đa `01` yêu cầu phúc khảo cho một bài tập tự luận trong thời hạn nhận phúc khảo (mặc định `7 ngày` kể từ thời điểm bài nộp của sinh viên đó được công bố; quá hạn hoặc hết lượt báo `E-EG-05`). Đơn phúc khảo bắt buộc phải chọn ít nhất `01` tiêu chí barem và nhập giải trình từ `20` đến `1.000` ký tự. | Hệ thống / Sinh viên |

---

## 7. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `FC.CBTL.XPK.XX` với `XX` = STT (2 chữ số). Màn hình áp dụng: `SCR-EG-05` (*Xem kết quả điểm chi tiết & Bằng chứng trích dẫn*) và `SCR-EG-06` (*Drawer Gửi đơn phúc khảo trực tuyến*).

### 7.1. Khối Màn hình Xem kết quả điểm chi tiết & Bằng chứng trích dẫn (`SCR-EG-05`)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 1 | FC.CBTL.XPK.01 | Thẻ Tổng điểm chính thức & Trạng thái bài nộp | Score Summary Card | decimal(3,1) | 4 | Định dạng: `{Điểm}/10.0 đ` | Y | Y | N | Hiển thị tổng điểm chính thức; nếu điểm đã được sửa sau công bố thì hiển thị **bôi đỏ** kèm chú thích `(Điểm trước điều chỉnh: X.X đ)` | |
| 2 | FC.CBTL.XPK.02 | Khung bài làm của sinh viên có tô sáng bằng chứng & Xem ảnh gốc | Highlighted Viewer | nvarchar | 50000 | Tô màu các câu bằng chứng theo từng tiêu chí | Y | Y | N | Cho phép sinh viên xem lại toàn văn bài đã nộp (và chuyển tab xem ảnh quét bài viết tay gốc nếu nộp bằng ảnh OCR) cùng vị trí các câu bằng chứng | |
| 3 | FC.CBTL.XPK.03 | Bảng chi tiết điểm, Bằng chứng & Nhận xét từng tiêu chí | Rubric Result List | nvarchar | 2000 | Liệt kê toàn bộ tiêu chí `C1.1`, `C1.2`... | Y | Y | N | Mỗi tiêu chí hiển thị: Mã & tên tiêu chí, Điểm đạt được / Điểm tối đa (bôi đỏ nếu sửa sau công bố), Câu văn trích dẫn bằng chứng và Nhận xét chi tiết | |
| 4 | FC.CBTL.XPK.04 | Khung Kết quả & Phản hồi phúc khảo của Giảng viên | Regrade Feedback Card | nvarchar | 1000 | Hiển thị khi bài ở trạng thái `Đang phúc khảo` hoặc `Đã công bố lại` | N | Y | N | Hiển thị nội dung đơn phúc khảo của sinh viên và lời phản hồi chính thức của giảng viên sau khi xét duyệt | |
| 5 | FC.CBTL.XPK.05 | Gửi yêu cầu phúc khảo & Bộ đếm thời hạn | Button & Countdown Badge | nvarchar | 200 | Hiển thị hạn còn lại: `Còn {D} ngày {H} giờ để phúc khảo` | N | N | N | Nhấn để mở ngăn kéo `SCR-EG-06`; nếu quá hạn hoặc đã gửi 1 lần thì khóa nút và hiện thông báo `E-EG-05` tương ứng (`NL.01`) | Kích hoạt `CB.04` |

### 7.2. Khối Ngăn kéo Gửi đơn phúc khảo trực tuyến (`SCR-EG-06`)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 6 | FC.CBTL.XPK.06 | Danh sách tích chọn Tiêu chí Barem cần phúc khảo | Checkbox Group | varchar | 100 | Bắt buộc tích chọn ít nhất `01` tiêu chí | Y | N | N | Liệt kê các tiêu chí `C1.1`, `C1.2`... kèm điểm hiện tại để sinh viên tích chọn tiêu chí muốn khiếu nại | |
| 7 | FC.CBTL.XPK.07 | Nội dung giải trình lý do phúc khảo | Textarea | nvarchar | 1000 | Độ dài bắt buộc: từ `20` đến `1.000` ký tự | Y | N | N | Kèm bộ đếm ký tự trực tiếp (`{Len}/1000 ký tự - Tối thiểu 20 ký tự`). Ngoài khoảng `[20, 1000]` chặn gửi (`NL.02`) | |
| 8 | FC.CBTL.XPK.08 | Gửi đơn phúc khảo / Hủy bỏ | Button Group | N/A | N/A | Primary Button: `Gửi đơn phúc khảo` | N | N | N | Nhấn để kiểm tra `CB.07` và gửi yêu cầu phúc khảo tới giảng viên phụ trách | Kích hoạt `CB.08` |

---

## 8. Giao diện

- **Màn hình tương ứng trên User Flow:** `SCR-EG-05` (*Xem kết quả điểm chi tiết & Bằng chứng trích dẫn*) và `SCR-EG-06` (*Drawer Gửi đơn phúc khảo trực tuyến*) trong [docs/ai-essay-grading/srs/ai-essay-grading-userflow.md](../ai-essay-grading-userflow.md).
- **Thiết bị hỗ trợ:** Giao diện đáp ứng (*Responsive*) trên Desktop, Tablet và Mobile (Ngăn kéo trượt bên phải trên Desktop và Bottom Sheet trên Mobile).

---

## 9. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | -------------- | --------------- | ----- |
| MD.CBTL | Bước 7 | Thao tác | Bài nộp của sinh viên đã được giảng viên công bố điểm (*Đã công bố* hoặc *Đã công bố lại*). | Sinh viên xem được điểm chi tiết kèm bằng chứng trích dẫn; nếu gửi phúc khảo hợp lệ, bài nộp chuyển sang *Đang phúc khảo* và thông báo cho giảng viên. | Sinh viên xem điểm, bằng chứng trích dẫn trên `SCR-EG-05` và gửi đơn phúc khảo trực tuyến qua ngăn kéo `SCR-EG-06`. |
