---
type: fc-function
module: LTHT
fc_code: FC.LTHT.DGK
feature: ai-learning-path
status: draft
updated: 2026-11-15
links:
  - docs/ai-learning-path/srs/MD.LTHT.md
  - docs/ai-learning-path/srs/ai-learning-path-userflow.md
  - docs/ai-learning-path/ai-learning-path-brd.md
---

# FC.LTHT.DGK - Lộ trình học tập cá nhân hóa - Đánh giá kết quả kiểm chứng và hướng dẫn ôn tập

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------ | -------------- | -------- |
| 1 | 2026-11-15 | @pxt | Khởi tạo tài liệu đặc tả chức năng Đánh giá kết quả kiểm chứng và hướng dẫn ôn tập |
| 2 | 2026-11-15 | @senior-ba, @qa-reviewer, @tech-reviewer | Rà soát & cập nhật theo kết quả phản biện: bổ sung cơ chế chống chấm trùng lặp khi nộp bài đồng thời với hết giờ, quy tắc làm tròn `ROUND_HALF_UP`, giao dịch nguyên tử cho cả nhánh trượt kiểm chứng, thống nhất thông điệp `E-LP-02` và bổ sung nút Hỏi Trợ giảng AI trên hộp thoại kết quả |

---

## 2. Định nghĩa

Chức năng **Đánh giá kết quả kiểm chứng và hướng dẫn ôn tập** (`FC.LTHT.DGK`) thực hiện việc chấm điểm tự động ngay khi **Sinh viên** nộp bài kiểm chứng năng lực (`FC.LTHT.KCN`), hiển thị hộp thoại kết quả (`SCR-LP-03-M1`), quyết định mở khóa tuần học tiếp theo theo chuẩn làm chủ kiến thức (*Mastery Learning* $\ge 70\%$) hoặc cung cấp chỉ dẫn ôn tập lại chính xác trang tài liệu đối với các câu làm sai, đồng thời tự động đồng bộ cờ cảnh báo *Cần trợ giúp* với bảng điều khiển của Giảng viên phụ trách lớp.

Khi bài kiểm chứng được nộp, hệ thống chấm điểm theo nguyên tắc chọn đúng toàn bộ đáp án của từng câu mới được tính điểm câu đó và quy đổi ra thang điểm 10 (làm tròn 1 chữ số thập phân theo quy tắc làm tròn nửa lên) cùng tỷ lệ phần trăm. Nếu đạt từ `70%` (`7.0/10`) trở lên, hệ thống chuyển chủ đề sang trạng thái *Hoàn thành*, đặt lại số lần trượt liên tiếp của chủ đề về `0` (tự động gỡ cờ *Cần trợ giúp* nếu chủ đề đó đang bị gắn cờ), mở khóa tuần kế tiếp và cập nhật tỷ lệ hoàn thành lộ trình. Nếu đạt dưới `70%`, hệ thống giữ khóa tuần tiếp theo, chuyển chủ đề sang *Cần ôn tập lại*, liệt kê các câu trả lời sai kèm trang bài giảng cần đọc lại (`E-LP-02`); nếu sinh viên trượt liên tiếp từ lần thứ `3` trở lên tại cùng một chủ đề, hệ thống tự động gắn cờ đỏ *Cần trợ giúp* gửi Giảng viên phụ trách và hiển thị lời nhắn trấn an tinh thần cho sinh viên.

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| FC.LTHT.DGK.CB.01 | **Hệ thống:** Tiếp nhận bài nộp kiểm chứng năng lực của sinh viên từ chức năng `FC.LTHT.KCN` (do sinh viên bấm nộp bài hoặc hệ thống tự thu bài khi hết 15 phút) và kiểm tra tính duy nhất của phiên làm bài (bảo đảm mỗi phiên làm bài chỉ được chấm và ghi nhận kết quả đúng 01 lần duy nhất ngay cả khi thao tác bấm nộp trùng với thời điểm hết giờ tự thu bài). | Tự động |
| FC.LTHT.DGK.CB.02 | **Hệ thống:** Chấm điểm tự động từng câu hỏi theo nguyên tắc chọn đúng toàn bộ đáp án đúng mới được tính điểm câu đó; tính tỷ lệ phần trăm câu đúng (`(Số câu đúng / Tổng số câu N) × 100%`) và điểm quy đổi thang 10 làm tròn 1 chữ số thập phân theo quy tắc làm tròn nửa lên (`>= 0.05` làm tròn lên). | Tự động |
| FC.LTHT.DGK.CB.03 | **Hệ thống:** Kiểm tra điều kiện đạt chuẩn làm chủ kiến thức: Điểm quy đổi thang 10 đạt từ `7.0/10` (tương đương tỷ lệ câu đúng `>= 70%`) trở lên. | Tự động |
| FC.LTHT.DGK.CB.04 | **Hệ thống:** Thực hiện cập nhật dữ liệu trong một giao dịch nguyên tử: (1) Lưu lịch sử lần làm bài kiểm chứng kèm điểm số; (2) Cập nhật trạng thái chủ đề hiện tại thành *Hoàn thành* (tích xanh) và lưu điểm cao nhất; (3) Đặt lại bộ đếm số lần trượt liên tiếp của chủ đề về `0` (nếu sinh viên không còn chủ đề nào khác có số lần trượt liên tiếp $\ge 3$ thì tự động gỡ cờ *Cần trợ giúp* của sinh viên trên bảng giám sát giảng viên); (4) Mở khóa chủ đề của tuần kế tiếp sang trạng thái *Đang học* và tính lại tỷ lệ hoàn thành toàn lộ trình (`%`). | Tự động |
| FC.LTHT.DGK.CB.05 | **Hệ thống:** Hiển thị hộp thoại **Kết quả kiểm chứng & Hướng dẫn ôn tập** (`SCR-LP-03-M1`) ở trạng thái **Đạt chuẩn**: thông báo *"Chúc mừng! Bạn đã nắm vững chủ đề {Tên chủ đề}."*, hiển thị điểm số đạt được (`{Điểm}/10` - `{P}%`), lời giải thích chi tiết từng câu hỏi và nút **Tiếp tục sang tuần học mới**. | Tự động |
| FC.LTHT.DGK.CB.06 | **Người dùng (Sinh viên):** Xem kết quả, đọc lời giải thích và nhấn nút **Tiếp tục sang tuần học mới** (hoặc **Quay về Lộ trình**). | Thao tác |
| FC.LTHT.DGK.CB.07 | **Hệ thống:** Đóng hộp thoại `SCR-LP-03-M1` và điều hướng sinh viên về màn hình dòng thời gian `SCR-LP-02` với tuần vừa học mang nhãn tích xanh *Hoàn thành* và tuần kế tiếp đã được mở rộng ở trạng thái *Đang học*. | Tự động |

---

## 4. Bước thay thế (Alternate Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.LTHT.DGK.TD.01 | **Hoàn thành chủ đề cuối cùng của toàn bộ lộ trình:** Tại `CB.04`, nếu chủ đề vừa đạt chuẩn ($\ge 70\%$) là tuần/chủ đề cuối cùng của lộ trình → **Hệ thống** cập nhật tỷ lệ hoàn thành toàn lộ trình lên `100%`, chuyển trạng thái lộ trình từ *Đang thực hiện* sang *Hoàn thành*, và tại `CB.05` hiển thị thông điệp chúc mừng hoàn thành mục tiêu môn học cùng nút **Hoàn tất lộ trình** trên hộp thoại `SCR-LP-03-M1`. | Tự động | CB.04 | CB.05 |
| FC.LTHT.DGK.TD.02 | **Chấm bài làm lại để ôn tập tại chủ đề đã Hoàn thành từ trước:** Tại `CB.03`, nếu sinh viên làm lại bài kiểm chứng ở một tuần vốn đã đạt *Hoàn thành* trước đó → **Hệ thống** lưu lịch sử lần làm bài, chỉ cập nhật điểm hiển thị nếu điểm lần mới cao hơn điểm cao nhất trước đó, giữ nguyên trạng thái *Hoàn thành* của chủ đề (không tăng bộ đếm trượt liên tiếp) và tuyệt đối không khóa lại tuần sau kể cả khi lần làm ôn tập này dưới 70% (`BR-06` của `MD.LTHT`). | Tự động | CB.03 | CB.05 |

---

## 5. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.LTHT.DGK.NL.01 | **Điểm kiểm chứng chưa đạt chuẩn (< 70%) ở lần trượt thứ 1 hoặc thứ 2 (`E-LP-02`):** Tại `CB.03`, nếu điểm bài làm dưới `7.0/10` (`< 70%`) và sau khi tăng thêm `1` thì số lần trượt liên tiếp của chủ đề này là `1` hoặc `2` → **Hệ thống** thực hiện trong một giao dịch nguyên tử: lưu lịch sử lần làm bài, tăng số lần trượt liên tiếp của chủ đề thêm `1`, chuyển chủ đề hiện tại sang trạng thái *Cần ôn tập lại*, giữ nguyên trạng thái *Khóa* của tuần tiếp theo, và hiển thị hộp thoại `SCR-LP-03-M1` với thông báo `E-LP-02`: *"Bạn đạt {Điểm}/10. Vui lòng đọc lại tài liệu tại các trang gợi ý và làm lại bài kiểm tra để mở khóa nội dung tiếp theo."*, liệt kê danh sách các câu làm sai kèm đúng tên tệp PDF và số trang bài giảng cần đọc lại, cùng các nút **Đọc lại tài liệu tại trang gợi ý**, **Hỏi Trợ giảng AI** và **Làm lại bài kiểm tra** (bốc đề ngẫu nhiên mới). | Tự động | CB.03 | Kết thúc (Về `SCR-LP-02`, mở `FC.LTHT.HTG` hoặc mở lại `FC.LTHT.KCN`) |
| FC.LTHT.DGK.NL.02 | **Trượt bài kiểm chứng liên tiếp từ lần thứ 3 trở lên — Tự động gắn cờ Cần trợ giúp:** Tại `CB.03`, nếu điểm bài làm dưới `7.0/10` (`< 70%`) và bộ đếm số lần trượt liên tiếp của cùng chủ đề này chạm mốc `>= 3` → Trong cùng giao dịch nguyên tử như `NL.01`, **Hệ thống** tự động gắn cờ đỏ **Cần trợ giúp** (*At-risk*) cho sinh viên kèm tên chủ đề bị kẹt lên bảng điều khiển giám sát của Giảng viên phụ trách lớp (`FC.LTHT.GSL`), đồng thời hiển thị khung thông báo trấn an trên hộp thoại `SCR-LP-03-M1`: *"Đừng nản lòng! Hệ thống đã gửi thông báo để Giảng viên phụ trách lớp hỗ trợ giải đáp thêm cho bạn ở chủ đề này. Bạn vẫn có thể đọc lại tài liệu hoặc hỏi Trợ giảng AI trước khi thử sức lại."* | Tự động | CB.03 | Kết thúc (Về `SCR-LP-02`, mở `FC.LTHT.HTG` hoặc mở lại `FC.LTHT.KCN`) |

---

## 6. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ---------------- | -------- |
| 1 | BR.DGK.01 | **Ngưỡng đạt kiểm chứng năng lực 70% và quy tắc làm tròn (Tham chiếu `BR-05` của `MD.LTHT`):** Điểm bài kiểm chứng quy đổi thang 10 được tính bằng `ROUND_HALF_UP((Số câu đúng / Tổng số câu N) × 10, 1)` (làm tròn 1 chữ số thập phân theo quy tắc nửa lên) và phải đạt tối thiểu `7.0/10` (tương đương tỷ lệ đúng `>= 70%`) mới được xác nhận *Hoàn thành* chủ đề và mở khóa tuần học tiếp theo. Dưới `7.0/10`, chủ đề chuyển sang *Cần ôn tập lại* và tuần kế tiếp giữ nguyên trạng thái *Khóa*. | Hệ thống |
| 2 | BR.DGK.02 | **Chỉ dẫn ôn tập chính xác trang tài liệu cho từng câu sai (Tham chiếu `BR-05` của `MD.LTHT`):** Khi sinh viên chưa đạt (`< 7.0/10`), hộp thoại kết quả bắt buộc phải liệt kê danh sách các câu sinh viên trả lời sai và ánh xạ từng câu sai về đúng tên tài liệu bài giảng cùng khoảng trang cần đọc lại (lấy từ thông tin trích dẫn trang nguồn của câu hỏi đó trong ngân hàng câu hỏi). | Hệ thống |
| 3 | BR.DGK.03 | **Cơ chế tự động gắn và tự động gỡ cờ Cần trợ giúp (Tham chiếu `BR-08` của `MD.LTHT`):** Mỗi chủ đề trong lộ trình có bộ đếm số lần trượt liên tiếp. Mỗi lần nộp bài kiểm chứng của chủ đề đang học mà đạt `< 7.0/10`, bộ đếm tăng thêm `1`; khi bộ đếm `>= 3`, sinh viên tự động được gắn cờ đỏ *Cần trợ giúp* trên bảng điều khiển giảng viên (`SCR-LP-04`) nhưng không bị khóa quyền học hay quyền làm lại bài kiểm chứng. Ngay khi sinh viên làm lại và đạt `>= 7.0/10` tại chủ đề đó, bộ đếm của chủ đề đặt lại về `0` và cờ *Cần trợ giúp* tự động được gỡ bỏ (nếu sinh viên không còn chủ đề nào khác đang trượt `>= 3` lần). | Hệ thống |

---

## 7. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `FC.LTHT.DGK.XX` với `XX` = STT (2 chữ số). Màn hình áp dụng: `SCR-LP-03-M1` (*Modal Kết quả kiểm chứng & Hướng dẫn ôn tập - Remediation*).

### 7.1. Khối Tổng kết điểm số & Trạng thái đạt chuẩn (Score Summary & Mastery Verdict)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 1 | FC.LTHT.DGK.01 | Huy hiệu & Thông điệp kết quả kiểm chứng | Status Header | nvarchar | 300 | Đổi màu Xanh lá (Đạt $\ge 7.0/10$) / Đỏ cam (Chưa đạt $< 7.0/10$) | Y | Y | N | Nếu Đạt: *"Chúc mừng! Bạn đã nắm vững chủ đề {Tên chủ đề}."*; Nếu Chưa đạt (`E-LP-02`): *"Bạn đạt {Điểm}/10. Vui lòng đọc lại tài liệu tại các trang gợi ý và làm lại bài kiểm tra để mở khóa nội dung tiếp theo."* | Đáp ứng `AC.07` |
| 2 | FC.LTHT.DGK.02 | Điểm số và Tỷ lệ câu đúng | Metric Card | varchar | 50 | Định dạng: `{Điểm}/10 ({K}/{N} câu đúng - {P}%)` | Y | Y | N | Hiển thị điểm quy đổi thang 10 (1 chữ số thập phân) đối chiếu với ngưỡng yêu cầu `7.0/10 (70%)` | |
| 3 | FC.LTHT.DGK.03 | Khung thông báo trấn an khi trượt từ lần thứ 3 | Reassurance Banner | nvarchar | 500 | Ẩn mặc định; chỉ hiện khi trượt liên tiếp $\ge 3$ lần | N | Y | N | Nội dung: *"Đừng nản lòng! Hệ thống đã gửi thông báo để Giảng viên phụ trách lớp hỗ trợ giải đáp thêm cho bạn ở chủ đề này. Bạn vẫn có thể đọc lại tài liệu hoặc hỏi Trợ giảng AI trước khi thử sức lại."* | Tuân thủ `BR.DGK.03` |

### 7.2. Khối Chỉ dẫn ôn tập theo câu sai & Điều hướng hành động (Remediation List & Actions)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 4 | FC.LTHT.DGK.04 | Danh sách câu hỏi làm sai & Chỉ dẫn trang đọc lại (hoặc Lời giải thích chi tiết) | Remediation / Review List | nvarchar | 2000 | Hiển thị các câu làm sai kèm trang gợi ý; cho phép mở rộng xem giải thích các câu làm đúng | N | Y | N | Khi có câu sai: liệt kê nội dung câu sai, lời giải thích khái niệm và liên kết trang tài liệu cần đọc lại (ví dụ: `Đọc lại: Slide_Chuong4_BST.pdf - Trang 18`). Khi đạt tuyệt đối `10/10`: hiển thị danh sách lời giải thích các câu đã làm để củng cố kiến thức | Nhấp vào trang để mở PDF ngay |
| 5 | FC.LTHT.DGK.05 | Nút điều hướng khi Đạt chuẩn | Button | N/A | N/A | Primary Button; chỉ hiện khi Điểm $\ge 7.0/10$ | N | N | N | Nhãn hiển thị động: **Tiếp tục sang tuần học mới** (mặc định), **Hoàn tất lộ trình** (khi xong tuần cuối `TD.01`), hoặc **Quay về Lộ trình** (khi ôn tập lại tuần đã xong `TD.02`) | Kích hoạt `CB.06` |
| 6 | FC.LTHT.DGK.06 | Đọc lại tài liệu tại trang gợi ý | Button | N/A | N/A | Primary Button khi Điểm $< 7.0/10$ | N | N | N | Nhấn để đóng hộp thoại kết quả và mở ngay trình xem PDF tại trang bài giảng cần ôn tập trên `SCR-LP-02` | Đi kèm `NL.01` |
| 7 | FC.LTHT.DGK.07 | Làm lại bài kiểm tra | Button | N/A | N/A | Secondary Button khi Điểm $< 7.0/10$ | N | N | N | Nhấn để khởi tạo ngay một lượt làm bài kiểm chứng mới với bộ câu hỏi bốc ngẫu nhiên mới (`FC.LTHT.KCN`) | Đi kèm `NL.01` |
| 8 | FC.LTHT.DGK.08 | Hỏi Trợ giảng AI về câu sai | Button | N/A | N/A | Outline Button trên hộp thoại `SCR-LP-03-M1` | N | N | N | Nhấn để mở ngăn kéo Trợ giảng AI (`FC.LTHT.HTG`) kèm ngữ cảnh chủ đề và trang tài liệu của câu vừa làm sai | Đi kèm `NL.01`, `NL.02` |
| 9 | FC.LTHT.DGK.09 | Đóng hộp thoại (`×`) / Quay về Lộ trình | Icon / Link Button | N/A | N/A | Góc trên bên phải hoặc chân hộp thoại | N | N | N | Nhấn để đóng hộp thoại `SCR-LP-03-M1` và quay về màn hình dòng thời gian `SCR-LP-02` | |

---

## 8. Giao diện

- **Màn hình tương ứng trên User Flow:** `SCR-LP-03-M1` (*Modal Kết quả kiểm chứng & Hướng dẫn ôn tập - Remediation*) trong [docs/ai-learning-path/srs/ai-learning-path-userflow.md](../ai-learning-path-userflow.md).
- **Thiết bị hỗ trợ:** Hộp thoại (*Modal*) đáp ứng trên Desktop, Tablet và Mobile.

---

## 9. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | -------------- | --------------- | ----- |
| MD.LTHT | Bước 5 | Tự động / Thao tác | Sinh viên đã nộp bài kiểm tra kiểm chứng năng lực (hoặc hết giờ tự nộp) từ Bước 4. | Nếu đạt $\ge 70\%$: chủ đề chuyển sang *Hoàn thành*, đặt lại số lần trượt về `0`, gỡ cờ *Cần trợ giúp* (nếu có) và mở khóa tuần kế tiếp. Nếu $< 70\%$: giữ khóa tuần sau, hiện trang cần ôn lại và gắn cờ *Cần trợ giúp* nếu trượt liên tiếp $\ge 3$ lần. | Chấm điểm bài kiểm chứng, hiển thị hộp thoại kết quả `SCR-LP-03-M1`, mở khóa tuần tiếp theo hoặc hướng dẫn ôn tập và đồng bộ cờ cảnh báo giảng viên. |
