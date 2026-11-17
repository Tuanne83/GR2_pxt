---
type: fc-function
module: LTHT
fc_code: FC.LTHT.KCN
feature: ai-learning-path
status: draft
updated: 2026-11-15
links:
  - docs/ai-learning-path/srs/MD.LTHT.md
  - docs/ai-learning-path/srs/ai-learning-path-userflow.md
  - docs/ai-learning-path/ai-learning-path-brd.md
  - docs/ai-quiz-generation/srs/MD.QLTN.md
---

# FC.LTHT.KCN - Lộ trình học tập cá nhân hóa - Làm bài kiểm tra kiểm chứng năng lực

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------ | -------------- | -------- |
| 1 | 2026-11-15 | @pxt | Khởi tạo tài liệu đặc tả chức năng Làm bài kiểm tra kiểm chứng năng lực |
| 2 | 2026-11-15 | @pxt | Chuẩn hóa sau rà soát độc lập (`@senior-ba`, `@qa-reviewer`, `@tech-reviewer`): bổ sung kiểm tra khôi phục phiên đang làm dở tại `CB.02` (chống mở tab mới đổi đề), bổ sung đầy đủ hệ quả nguyên tử khi tự xác nhận hoàn thành (`NL.01` - `E-LP-05`: xử lý tuần cuối, gỡ cờ *Cần trợ giúp*, loại trừ khỏi mẫu số điểm kiểm chứng TB), chuẩn hóa cột `Sau` của `TD.02`/`TD.03` và bổ sung Hộp thoại xác nhận nộp/thoát bài vào Mục 7 |

---

## 2. Định nghĩa

Chức năng **Làm bài kiểm tra kiểm chứng năng lực** (`FC.LTHT.KCN`) cho phép **Sinh viên** thực hiện bài kiểm tra trắc nghiệm ngắn tính giờ (*Mastery Test*) của chủ đề tuần đang học để chứng minh đã nắm vững kiến thức trước khi mở khóa tuần học tiếp theo.

Khi sinh viên nhấn nút **Bắt đầu kiểm chứng năng lực** tại thẻ tuần đang mở trên màn hình `SCR-LP-02`, hệ thống kiểm tra xem sinh viên có đang tồn tại phiên làm bài kiểm chứng chưa hết giờ của chủ đề đó không (nếu có thì khôi phục phiên đang chạy), đồng thời kiểm tra số lượng câu hỏi trắc nghiệm đã duyệt mang nhãn *Đánh giá quá trình (Quiz tuần)* thuộc chương/chủ đề đó trong ngân hàng câu hỏi của môn học (`MD.QLTN`). Nếu chủ đề có từ `5` câu hỏi trở lên, hệ thống bốc ngẫu nhiên mặc định `10` câu hỏi (hoặc lấy toàn bộ nếu kho câu hỏi của chủ đề có từ `5` đến `9` câu; tuyệt đối không lấy câu hỏi mang nhãn *Đề thi chính thức*), khởi tạo phiên làm bài tính giờ `15 phút` trên màn hình `SCR-LP-03`, tự động lưu liên tục lựa chọn của sinh viên và thu bài khi sinh viên bấm **Nộp bài kiểm chứng** hoặc tự động nộp khi đồng hồ đếm ngược về `00:00` để chuyển sang bước chấm điểm và đánh giá kết quả (`FC.LTHT.DGK`). Trường hợp chủ đề có dưới `5` câu hỏi đánh giá quá trình, hệ thống kích hoạt cơ chế dự phòng (`E-LP-05`) cho phép sinh viên tự xác nhận đã đọc và nắm vững tài liệu để không bị kẹt tiến độ học tập.

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| FC.LTHT.KCN.CB.01 | **Người dùng (Sinh viên):** Tại thẻ tuần đang ở trạng thái *Đang học* (hoặc *Cần ôn tập lại*) trên màn hình `SCR-LP-02`, nhấn nút **Bắt đầu kiểm chứng năng lực** tại khu vực *Nhiệm vụ 3*. | Thao tác |
| FC.LTHT.KCN.CB.02 | **Hệ thống:** Kiểm tra trạng thái mở khóa của tuần học, kiểm tra sinh viên hiện chưa có phiên làm bài kiểm chứng nào đang diễn ra dở dang (nếu đang có phiên còn thời gian đếm ngược thì khôi phục ngay theo `NL.02`), và truy vấn ngân hàng câu hỏi bộ môn (`MD.QLTN`) để đếm số lượng câu hỏi đã duyệt thuộc chương/chủ đề của tuần đó có gắn nhãn mục đích sử dụng là *Đánh giá quá trình (Quiz tuần)* (loại trừ hoàn toàn các câu hỏi mang nhãn *Đề thi chính thức*). | Tự động |
| FC.LTHT.KCN.CB.03 | **Hệ thống:** Chủ đề có đủ số lượng câu hỏi ($\ge 5$ câu; nếu $< 15$ câu thì đồng thời ghi nhận cảnh báo ngầm nhắc giảng viên bổ sung câu hỏi cho chương đó) → Bốc ngẫu nhiên `10` câu hỏi (hoặc toàn bộ số câu hiện có nếu từ `5` đến `9` câu), đảo thứ tự câu hỏi và khởi tạo phiên làm bài kiểm chứng năng lực với thời gian đếm ngược `15 phút` (`15:00`). | Tự động |
| FC.LTHT.KCN.CB.04 | **Hệ thống:** Hiển thị màn hình **Làm bài kiểm tra kiểm chứng năng lực** (`SCR-LP-03`) gồm: thanh tiêu đề tên chủ đề, đồng hồ đếm ngược thời gian còn lại, bảng điều hướng câu hỏi (`1..N`), nhãn điều kiện đạt chuẩn (`Chuẩn đạt: ≥ 70%`) và thẻ nội dung câu hỏi kèm các phương án lựa chọn. | Tự động |
| FC.LTHT.KCN.CB.05 | **Người dùng (Sinh viên):** Đọc từng câu hỏi, tích chọn đáp án cho câu hỏi một đáp án đúng hoặc nhiều đáp án đúng, sử dụng nút **Câu trước / Câu tiếp theo**, **Đánh dấu xem lại** hoặc nhấp vào ô số trên bảng điều hướng để chuyển nhanh giữa các câu hỏi. | Thao tác |
| FC.LTHT.KCN.CB.06 | **Hệ thống:** Tự động lưu liên tục (*Auto-save*) từng lựa chọn đáp án và trạng thái đánh dấu của sinh viên ngay khi có thao tác chọn, đồng thời cập nhật bộ đếm `Tiến độ: {K}/{N} câu đã chọn`. | Tự động |
| FC.LTHT.KCN.CB.07 | **Người dùng (Sinh viên):** Hoàn tất việc chọn đáp án và nhấn nút **Nộp bài kiểm chứng** (và xác nhận nộp bài). | Thao tác |
| FC.LTHT.KCN.CB.08 | **Hệ thống:** Khóa phiên làm bài, dừng đồng hồ đếm ngược, ghi nhận thời điểm nộp bài và chuyển toàn bộ danh sách câu trả lời của sinh viên sang chức năng **Đánh giá kết quả kiểm chứng và hướng dẫn ôn tập** (`FC.LTHT.DGK` - mở hộp thoại `SCR-LP-03-M1`). | Tự động |

---

## 4. Bước thay thế (Alternate Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.LTHT.KCN.TD.01 | **Hết thời gian làm bài 15 phút (Tự động thu bài):** Tại `CB.05`, khi đồng hồ đếm ngược chạm mốc `00:00` mà sinh viên chưa bấm nộp bài → **Hệ thống** hiển thị thông báo *"Đã hết thời gian làm bài. Hệ thống tự động nộp bài của bạn"*, khóa quyền chọn đáp án và tự động thu toàn bộ các đáp án đã lưu tới thời điểm đó để chuyển sang `CB.08`. | Tự động | CB.05 | CB.08 |
| FC.LTHT.KCN.TD.02 | **Sinh viên bấm nộp bài khi vẫn còn câu hỏi chưa chọn đáp án:** Tại `CB.07`, nếu số câu đã chọn `< N` → **Hệ thống** hiển thị hộp thoại cảnh báo: *"Bạn còn {M} câu hỏi chưa chọn đáp án. Bạn có chắc chắn muốn nộp bài ngay không?"* → **Sinh viên** chọn **Quay lại làm tiếp** (về `CB.05`) hoặc chọn **Vẫn nộp bài** (sang `CB.08`). | Tương tác | CB.07 | CB.05 hoặc CB.08 |
| FC.LTHT.KCN.TD.03 | **Sinh viên làm lại bài kiểm chứng ở chủ đề đã Hoàn thành để ôn tập:** Nếu sinh viên mở một tuần đã ở trạng thái *Hoàn thành* và bấm **Làm lại bài kiểm chứng để ôn tập** → **Hệ thống** thực hiện kiểm tra và bốc ngẫu nhiên một bộ đề mới cho sinh viên làm bài từ `CB.02` đến `CB.08`; kết quả sau khi nộp chỉ cập nhật điểm cao nhất của chủ đề và tuyệt đối không khóa lại các tuần kế tiếp nếu lần ôn tập này đạt dưới 70% (`BR-06` của `MD.LTHT`). | Tương tác | CB.01 | CB.02 |
| FC.LTHT.KCN.TD.04 | **Chủ đề chỉ có từ 5 đến 9 câu hỏi Đánh giá quá trình:** Tại `CB.03`, nếu ngân hàng câu hỏi của chủ đề đó có từ `5` đến `9` câu hỏi mang nhãn *Đánh giá quá trình* → **Hệ thống** lấy toàn bộ `N` câu hỏi đó (`5 <= N <= 9`) làm đề kiểm chứng và tính ngưỡng đạt `>= 70%` theo thang điểm 10 quy đổi (`ROUND((Số câu đúng / N) × 10, 1) >= 7.0`). | Tự động | CB.02 | CB.04 |

---

## 5. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.LTHT.KCN.NL.01 | **Ngân hàng câu hỏi của chủ đề có dưới 5 câu Đánh giá quá trình (`E-LP-05`):** Tại `CB.02`, nếu số câu hỏi đã duyệt mang nhãn *Đánh giá quá trình (Quiz tuần)* của chủ đề đó nhỏ hơn `5` câu → **Hệ thống** không mở màn hình thi `SCR-LP-03`, hiển thị thông báo `E-LP-05`: *"Ngân hàng câu hỏi ôn tập của chủ đề này hiện chưa đủ số lượng tối thiểu (dưới 5 câu). Bạn có thể tự xác nhận sau khi đã đọc kỹ tài liệu."* kèm nút dự phòng **Tôi xác nhận đã đọc và nắm vững tài liệu** (đồng thời gửi cảnh báo khẩn nhắc giảng viên bổ sung câu hỏi cho chương này). Khi sinh viên bấm nút tự xác nhận, hệ thống thực hiện trong một giao dịch nguyên tử: (1) Đánh dấu chủ đề *Hoàn thành* với nhãn `Tự xác nhận` (không tính chủ đề này vào mẫu số *Điểm kiểm chứng TB* trên `SCR-LP-04`); (2) Đặt lại bộ đếm số lần trượt liên tiếp của chủ đề về `0` và tự động gỡ cờ *Cần trợ giúp* nếu có; (3) Mở khóa tuần kế tiếp (hoặc chuyển toàn bộ lộ trình sang trạng thái *Hoàn thành 100%* nếu đây là chủ đề cuối cùng) và cập nhật thanh tiến độ toàn lộ trình. | Tự động / Thao tác | CB.02 | Kết thúc (Cập nhật tiến độ trên `SCR-LP-02`) |
| FC.LTHT.KCN.NL.02 | **Sinh viên mất kết nối mạng, tải lại trang hoặc mở tab mới giữa lúc đang làm bài:** Tại `CB.02` hoặc `CB.05`, nếu sinh viên bị rớt mạng tạm thời, tải lại trình duyệt hoặc bấm mở lại khi thời gian 15 phút của phiên làm bài hiện tại vẫn chưa hết → **Hệ thống** khôi phục ngay phiên làm bài đang diễn ra (không bốc đề mới) với đầy đủ các đáp án đã lưu tự động tại `CB.06` và tiếp tục đếm ngược phần thời gian thực tế còn lại. (Nếu truy cập lại khi thời gian 15 phút đã hết thì hệ thống đã tự nộp bài theo `TD.01` và hiển thị kết quả). | Tự động | CB.02 / CB.05 | CB.05 (hoặc CB.08 nếu đã hết giờ) |
| FC.LTHT.KCN.NL.03 | **Sinh viên nhấn nút Thoát về Lộ trình khi đang làm bài dở:** Tại `SCR-LP-03`, nếu **Sinh viên** nhấn nút **← Thoát về Lộ trình** khi đồng hồ vẫn còn giờ → **Hệ thống** hiển thị hộp thoại cảnh báo: *"Thời gian làm bài vẫn đang tính. Bạn muốn tiếp tục làm bài hay nộp bài ngay để thoát?"* để sinh viên chọn **Tiếp tục làm bài** (về `CB.05`) hoặc **Nộp bài và thoát** (sang `CB.08`). | Tương tác | CB.05 | CB.05 hoặc CB.08 |

---

## 6. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ---------------- | -------- |
| 1 | BR.KCN.01 | **Cách ly tuyệt đối đề thi chính thức và bốc đề ngẫu nhiên (Tham chiếu `BR-06` của `MD.LTHT`):** Bài kiểm chứng năng lực chỉ được phép lấy các câu hỏi đã duyệt mang nhãn *Đánh giá quá trình (Quiz tuần)* thuộc đúng chương/chủ đề đó trong ngân hàng câu hỏi (`MD.QLTN`). Tuyệt đối không lấy các câu hỏi mang nhãn *Đề thi chính thức (Giữa kỳ, Cuối kỳ)*. Khi chưa có phiên làm bài đang mở, mỗi lần sinh viên bấm bắt đầu hoặc làm lại bài kiểm chứng, hệ thống bốc ngẫu nhiên một bộ câu hỏi mới (mặc định `10` câu, tối thiểu `5` câu) với thời gian làm bài `15 phút`. | Hệ thống |
| 2 | BR.KCN.02 | **Hai ngưỡng kiểm soát độ phủ ngân hàng câu hỏi và xử lý hoàn thành dự phòng (Tham chiếu `BR-07` của `MD.LTHT`):** (1) Ngưỡng cảnh báo sớm (`< 15 câu`): Nếu chủ đề có dưới 15 câu hỏi *Đánh giá quá trình*, hệ thống gửi thông báo nhắc giảng viên bổ sung câu hỏi. (2) Ngưỡng dự phòng (`< 5 câu`): Nếu chủ đề có dưới 5 câu hỏi *Đánh giá quá trình*, hệ thống báo mã `E-LP-05`, gửi cảnh báo khẩn cho giảng viên và bật nút **Tôi xác nhận đã đọc và nắm vững tài liệu**; khi sinh viên xác nhận, hệ thống ghi nhận trạng thái *Hoàn thành (Tự xác nhận)*, không tính vào mẫu số điểm kiểm chứng trung bình, đặt lại số lần trượt liên tiếp về `0` (gỡ cờ *Cần trợ giúp* nếu có) và mở khóa tuần kế tiếp (hoặc hoàn thành lộ trình nếu là tuần cuối). | Hệ thống / Sinh viên |
| 3 | BR.KCN.03 | **Lưu lựa chọn liên tục, chống đổi đề giữa giờ và tự động nộp khi hết giờ (Tham chiếu `BR-06` của `MD.LTHT`):** Mọi thao tác chọn hoặc đổi đáp án của sinh viên phải được lưu tự động ngay lập tức. Trong suốt 15 phút phiên thi đang mở, nếu sinh viên tải lại trang hoặc vào lại từ tab khác, hệ thống bắt buộc khôi phục lại đúng phiên thi đang chạy chứ không sinh đề mới; khi đồng hồ về `00:00`, hệ thống tự động thu bài và chấm điểm. | Hệ thống |

---

## 7. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `FC.LTHT.KCN.XX` với `XX` = STT (2 chữ số). Màn hình áp dụng: `SCR-LP-03` (*Làm bài kiểm tra kiểm chứng năng lực - Mastery Test*) và khối Fallback trên `SCR-LP-02`.

### 7.1. Khối Thanh trạng thái thi & Bảng điều hướng câu hỏi (Test Header & Question Palette)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 1 | FC.LTHT.KCN.01 | Thoát về Lộ trình | Button | N/A | N/A | Nút góc trái thanh tiêu đề (`← Thoát về Lộ trình`) | N | N | N | Nhấn để mở hộp thoại xác nhận nộp bài sớm hoặc tiếp tục làm bài (`FC.LTHT.KCN.10`) | Kích hoạt `NL.03` |
| 2 | FC.LTHT.KCN.02 | Tiêu đề bài kiểm chứng | Text Header | nvarchar | 200 | Định dạng: `Mastery Test Tuần {W}: {Tên chủ đề}` | Y | Y | N | Hiển thị rõ tuần học và tên chương/chủ đề đang kiểm chứng năng lực | |
| 3 | FC.LTHT.KCN.03 | Đồng hồ đếm ngược thời gian làm bài | Timer Badge | varchar | 10 | Mặc định bắt đầu từ `15:00` (`MM:SS`) | Y | Y | N | Đếm ngược từng giây theo thời gian máy chủ; đổi màu cảnh báo vàng/đỏ khi còn dưới `02:00`; tự động nộp bài khi về `00:00` | |
| 4 | FC.LTHT.KCN.04 | Nộp bài kiểm chứng | Button | N/A | N/A | Primary Button góc phải thanh tiêu đề | N | N | N | Nhấn để nộp bài kiểm chứng năng lực (mở hộp thoại `FC.LTHT.KCN.10` nếu còn câu trống) và chuyển sang `SCR-LP-03-M1` | Kích hoạt `CB.07` |
| 5 | FC.LTHT.KCN.05 | Bộ đếm tiến độ & Bảng số thứ tự câu hỏi | Question Palette | N/A | N/A | Hiển thị các nút tròn từ `1` đến `N` (`5 <= N <= 10`) | Y | N | N | Hiển thị `Tiến độ: {K}/{N} câu đã chọn`, trạng thái từng câu (Đã chọn, Đang xem, Chưa chọn, Đánh dấu xem lại) và nhãn `Chuẩn đạt: ≥ 70%` | Nhấp vào số để nhảy đến câu đó |

### 7.2. Khối Nội dung câu hỏi, Điều khiển chuyển câu & Hộp thoại xác nhận (Question Card & Confirm Modals)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 6 | FC.LTHT.KCN.06 | Nội dung câu hỏi trắc nghiệm | Text Block | nvarchar | 2000 | Hiển thị nhãn `CÂU HỎI {i} / {N}` kèm nội dung | Y | Y | N | Hiển thị văn bản câu hỏi và chỉ dẫn loại câu hỏi (Chọn 1 đáp án đúng hoặc Chọn tất cả các đáp án đúng) | |
| 7 | FC.LTHT.KCN.07 | Danh sách phương án lựa chọn (`A, B, C, D...`) | Radio Group / Checkbox Group | nvarchar | 1000 | Hiển thị từ 4 đến 6 phương án lựa chọn | N | N | N | Dùng Radio Button cho câu 1 đáp án đúng; dùng Checkbox cho câu nhiều đáp án đúng. Tự động lưu ngay khi sinh viên chọn | |
| 8 | FC.LTHT.KCN.08 | Đánh dấu xem lại | Toggle Button | boolean | 1 | Mặc định: `False` | N | N | N | Nhấn để gắn/gỡ dấu nhắc trên bảng điều hướng câu hỏi (`FC.LTHT.KCN.05`) để sinh viên kiểm tra lại trước khi nộp | |
| 9 | FC.LTHT.KCN.09 | Câu trước / Câu tiếp theo | Button Group | N/A | N/A | Khóa nút *Câu trước* ở câu 1; khóa *Câu tiếp* ở câu `N` | N | N | N | Nhấn để di chuyển tuần tự qua từng câu hỏi trong đề kiểm chứng | |
| 10 | FC.LTHT.KCN.10 | Hộp thoại xác nhận nộp bài sớm / thoát bài làm | Confirm Dialog & Buttons | nvarchar | 400 | Hiển thị khi nộp bài còn câu trống (`TD.02`) hoặc bấm Thoát (`NL.03`) | N | Y | N | Gồm thông báo cảnh báo kèm 2 nút: **Quay lại làm tiếp / Tiếp tục làm bài** (về `CB.05`) và **Vẫn nộp bài / Nộp bài và thoát** (sang `CB.08`) | Phủ `TD.02` & `NL.03` |

### 7.3. Khối Dự phòng khi kho đề thiếu câu hỏi (Fallback Self-Confirmation Box)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 11 | FC.LTHT.KCN.11 | Thông báo thiếu câu hỏi kiểm chứng (`E-LP-05`) | Alert Box | nvarchar | 400 | Chỉ hiển thị khi kho câu hỏi của chủ đề `< 5` câu | N | Y | N | Hiển thị mã `E-LP-05` giải thích chủ đề hiện chưa đủ 5 câu hỏi đánh giá quá trình và đã thông báo cho giảng viên bổ sung | Tuân thủ `BR.KCN.02` |
| 12 | FC.LTHT.KCN.12 | Tôi xác nhận đã đọc và nắm vững tài liệu | Button | N/A | N/A | Hiển thị cùng `FC.LTHT.KCN.11` | N | N | N | Nhấn để tự xác nhận hoàn thành chủ đề hiện tại, đặt lại số lần trượt về `0` và mở khóa tuần học tiếp theo (hoặc hoàn thành lộ trình nếu là tuần cuối) | Kích hoạt `NL.01` |

---

## 8. Giao diện

- **Màn hình tương ứng trên User Flow:** `SCR-LP-03` (*Làm bài kiểm tra kiểm chứng năng lực - Mastery Test*) trong [docs/ai-learning-path/srs/ai-learning-path-userflow.md](../ai-learning-path-userflow.md).
- **Bản mẫu giao diện (HTML Preview):** Tab `4. SCR-LP-03: Mastery Test ≥70%` trong tài liệu preview giao diện.
- **Thiết bị hỗ trợ:** Giao diện đáp ứng (*Responsive*) trên Desktop (`>= 1024px`), Tablet (`768px`) và Mobile (`375px`).

---

## 9. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | -------------- | --------------- | ----- |
| MD.LTHT | Bước 4 | Thao tác | Chủ đề tuần hiện tại đang ở trạng thái *Đang học* hoặc *Cần ôn tập lại* (hoặc *Hoàn thành* khi ôn tập lại). | Bài làm kiểm chứng của sinh viên được thu nhận (hoặc chủ đề được tự xác nhận hoàn thành nếu kho đề có dưới 5 câu) để chuyển sang Bước 5 chấm điểm. | Hệ thống bốc ngẫu nhiên 5–10 câu hỏi *Đánh giá quá trình* của chủ đề để sinh viên làm bài tính giờ 15 phút trên `SCR-LP-03`, hoặc bật nút tự xác nhận nếu kho đề có dưới 5 câu. |
