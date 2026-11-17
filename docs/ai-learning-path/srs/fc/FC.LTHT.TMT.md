---
type: fc-function
module: LTHT
fc_code: FC.LTHT.TMT
feature: ai-learning-path
status: draft
updated: 2026-11-15
links:
  - docs/ai-learning-path/srs/MD.LTHT.md
  - docs/ai-learning-path/srs/ai-learning-path-userflow.md
  - docs/ai-learning-path/ai-learning-path-brd.md
---

# FC.LTHT.TMT - Lộ trình học tập cá nhân hóa - Thiết lập mục tiêu và khởi tạo lộ trình

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------ | -------------- | -------- |
| 1 | 2026-11-15 | @pxt | Khởi tạo tài liệu đặc tả chức năng Thiết lập mục tiêu và khởi tạo lộ trình |
| 2 | 2026-11-15 | @pxt | Chuẩn hóa sau rà soát độc lập (`@senior-ba`, `@qa-reviewer`, `@tech-reviewer`): bổ sung nhánh ngoại lệ `NL.07` khi học phần chưa có tài liệu bài giảng, công thức tính số giờ khuyến nghị tối thiểu `{G}` (kể cả khi vượt 40h/tuần), khóa đồng thời cả tác vụ sinh mới và tái cân bằng, đồng bộ cờ *Cần trợ giúp* khi tạo bản mới và bổ sung đủ thành phần UI ở Mục 7 |

---

## 2. Định nghĩa

Chức năng **Thiết lập mục tiêu và khởi tạo lộ trình** (`FC.LTHT.TMT`) cho phép **Sinh viên** trong một lớp học phần thiết lập các tham số mục tiêu cá nhân gồm điểm số mong muốn (thang 10), thời hạn hoàn thành (theo tuần) và quỹ thời gian tự học mỗi tuần để yêu cầu hệ thống phân tích lỗ hổng kiến thức và tự động sinh lộ trình ôn tập cá nhân hóa theo tuần.

Khi sinh viên truy cập vào mục Lộ trình học tập của môn học (khi chưa có lộ trình đang thực hiện hoặc sau khi xác nhận tạo lại lộ trình mới từ `FC.LTHT.TLL`), hệ thống tự động kiểm tra điều kiện tiên quyết (đã hoàn thành và có điểm ít nhất 01 bài kiểm tra trắc nghiệm trong môn học, học phần đã có tài liệu bài giảng số hóa) và hạn mức số lần khởi tạo còn lại trong học kỳ (tối đa 3 lần/môn/kỳ). Khi sinh viên nhập thông số mục tiêu và bấm **Tạo lộ trình học**, hệ thống kiểm tra tính hợp lệ của biên dữ liệu, đánh giá tính khả thi giữa quỹ thời gian đăng ký với khối lượng kiến thức cần bù đắp, sau đó đẩy yêu cầu phân tích vào hàng đợi xử lý ngầm. Sau khi dịch vụ AI hoàn tất phân tích câu hỏi làm sai và đối chiếu với tài liệu bài giảng của học phần (mục tiêu trong vòng 15 giây cho 95% yêu cầu), hệ thống lưu lộ trình học tập mới ở trạng thái *Đang thực hiện*, mở khóa tuần học đầu tiên, khóa các tuần kế tiếp, trừ 01 lượt trong hạn mức học kỳ và điều hướng sinh viên sang màn hình theo dõi lộ trình (`SCR-LP-02`).

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| FC.LTHT.TMT.CB.01 | **Người dùng (Sinh viên):** Truy cập mục **Lộ trình học tập** trong không gian lớp học phần (khi chưa có lộ trình đang hoạt động hoặc chuyển sang từ thao tác xác nhận tạo lại lộ trình mới tại `FC.LTHT.TLL`). | Thao tác |
| FC.LTHT.TMT.CB.02 | **Hệ thống:** Kiểm tra điều kiện tiên quyết của sinh viên trong học phần: (1) Đã có ít nhất 01 bài kiểm tra trắc nghiệm đã nộp và có điểm; (2) Học phần đã có tài liệu bài giảng số hóa ở trạng thái sẵn sàng; (3) Số lượt khởi tạo lộ trình còn lại trong học kỳ lớn hơn `0` (`X/3` lượt); (4) Không có tác vụ sinh lộ trình mới hoặc tái cân bằng lộ trình nào của sinh viên này đang chạy ngầm trong cùng môn học. | Tự động |
| FC.LTHT.TMT.CB.03 | **Hệ thống:** Hiển thị màn hình **Thiết lập mục tiêu & Khởi tạo lộ trình** (`SCR-LP-01`) kèm thông tin tóm tắt năng lực đầu vào (số bài kiểm tra đã làm, điểm trung bình hiện tại), nhãn số lượt tạo còn lại trong kỳ (`X/3`) và biểu mẫu nhập 3 tham số mục tiêu với giá trị gợi ý mặc định. | Tự động |
| FC.LTHT.TMT.CB.04 | **Người dùng (Sinh viên):** Nhập hoặc điều chỉnh **Điểm mục tiêu** (`5.0` – `10.0`, bước nhảy `0.5`), **Thời hạn hoàn thành** (`1` – `16` tuần), **Quỹ thời gian tự học mỗi tuần** (`1` – `40` giờ/tuần) và nhấn nút **Tạo lộ trình học**. | Thao tác |
| FC.LTHT.TMT.CB.05 | **Hệ thống:** Kiểm tra ràng buộc biên dữ liệu đầu vào của 3 tham số mục tiêu và đối chiếu tổng quỹ thời gian tự học đăng ký (`Số tuần × Số giờ/tuần`) với tổng thời lượng ôn tập tối thiểu ước tính của các chủ đề sinh viên từng làm sai. | Tự động |
| FC.LTHT.TMT.CB.06 | **Hệ thống:** Dữ liệu hợp lệ và mục tiêu khả thi → Khóa nút gửi, chuyển giao diện sang trạng thái chờ xử lý ngầm (`SCR-LP-01 Generating State`) kèm đồng hồ/thanh tiến trình ước tính (`~15 giây`) và đẩy yêu cầu phân tích vào hàng đợi xử lý ngầm. | Tự động |
| FC.LTHT.TMT.CB.07 | **Hệ thống (Dịch vụ AI chạy ngầm):** Tổng hợp danh sách các câu hỏi sinh viên đã làm sai trong các bài kiểm tra trắc nghiệm trước đó của môn học, đối chiếu với nội dung và số trang tài liệu bài giảng của học phần để thiết kế cấu trúc lộ trình chia theo từng tuần (mỗi tuần gồm khoảng trang tài liệu cần đọc, câu hỏi gợi ý cho Trợ giảng ảo và bài kiểm chứng năng lực). | Tự động |
| FC.LTHT.TMT.CB.08 | **Hệ thống:** Ghi nhận lộ trình mới vào cơ sở dữ liệu trong một giao dịch nguyên tử: (1) Thiết lập trạng thái lộ trình mới là *Đang thực hiện*, mở khóa Tuần 1 (*Đang học*) và đặt trạng thái *Khóa* cho các tuần từ Tuần 2 trở đi; (2) Nếu là luồng tạo lại từ đầu (`v2`, `v3`), chuyển lộ trình cũ sang trạng thái *Đã lưu trữ*, hủy phiên làm bài kiểm chứng đang bỏ dở của bản cũ (nếu có) và đặt lại trạng thái cờ *Cần trợ giúp* trên bảng giám sát giảng viên theo lộ trình mới; (3) Giảm số lượt tạo lộ trình còn lại trong học kỳ đi `1`. | Tự động |
| FC.LTHT.TMT.CB.09 | **Hệ thống:** Gửi thông báo nội bộ *"Lộ trình học tập cá nhân hóa của bạn đã được thiết lập thành công!"* và tự động chuyển sinh viên sang màn hình **Bảng điều khiển Lộ trình học tập theo tuần** (`SCR-LP-02` - `FC.LTHT.TDT`). | Tự động |

---

## 4. Bước thay thế (Alternate Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.LTHT.TMT.TD.01 | **Cảnh báo mục tiêu phi thực tế nhưng sinh viên chọn điều chỉnh lại:** Tại `CB.05`, nếu tổng quỹ giờ tự học đăng ký (`Số tuần × Số giờ/tuần`) thấp hơn tổng thời lượng ôn tập tối thiểu ước tính cho các chủ đề bị hổng kiến thức → **Hệ thống** tính số giờ khuyến nghị tối thiểu mỗi tuần `G = CEIL(Tổng thời lượng ôn tập tối thiểu ước tính / Số tuần đăng ký)` và hiển thị hộp cảnh báo tính khả thi: *"Khối lượng kiến thức cần bù rất lớn so với thời gian bạn chọn. Bạn nên tăng số giờ học lên tối thiểu {G}h/tuần để đảm bảo tính khả thi"* (nếu `G > 40`, hệ thống khuyến nghị tăng đồng thời Thời hạn lên tối thiểu `W = CEIL(Tổng thời lượng ôn tập tối thiểu / 40)` tuần) → **Sinh viên** bấm nút **Điều chỉnh lại mục tiêu** để sửa lại số tuần hoặc số giờ/tuần trên biểu mẫu. | Tương tác | CB.05 | CB.04 |
| FC.LTHT.TMT.TD.02 | **Cảnh báo mục tiêu phi thực tế nhưng sinh viên xác nhận vẫn tiếp tục:** Tại hộp cảnh báo tính khả thi (`TD.01`), **Sinh viên** bấm chọn nút **Vẫn tiếp tục tạo lộ trình** → **Hệ thống** ghi nhận xác nhận của sinh viên và tiếp tục đẩy yêu cầu phân tích vào hàng đợi xử lý ngầm. | Thao tác | CB.05 | CB.06 |
| FC.LTHT.TMT.TD.03 | **Sinh viên rời màn hình trong lúc hệ thống đang xử lý ngầm:** Tại `CB.06`, trong khi lộ trình đang được xử lý ngầm (~15 giây), **Sinh viên** chuyển sang tab khác hoặc rời khỏi trang → Tiến trình xử lý ngầm vẫn tiếp tục chạy; khi hoàn tất (`CB.08`), hệ thống gửi thông báo nội bộ (*In-app Notification*) để sinh viên bấm vào mở thẳng màn hình `SCR-LP-02`. | Tự động | CB.06 | CB.09 |
| FC.LTHT.TMT.TD.04 | **Tự động thử lại thành công khi dịch vụ AI trễ hạn tạm thời:** Tại `CB.07`, nếu lần gọi phân tích đầu tiên hoặc lần thứ hai vượt quá ngưỡng thời gian chờ (15 giây) hoặc lỗi kết nối tạm thời → **Hệ thống** tự động thử lại ngầm (tối đa 3 lần với khoảng cách thời gian tăng dần) mà không yêu cầu sinh viên thao tác lại; khi thành công ở lần thử lại thì tiếp tục sang `CB.08`. | Tự động | CB.07 | CB.08 |

---

## 5. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.LTHT.TMT.NL.01 | **Chưa hoàn thành bài kiểm tra trắc nghiệm nào (`E-LP-01`):** Tại `CB.02`, nếu sinh viên chưa có bài kiểm tra trắc nghiệm nào đã nộp và có điểm trong môn học → **Hệ thống** chặn hiển thị biểu mẫu thiết lập mục tiêu, hiển thị màn hình cổng điều kiện (`SCR-LP-01 Prerequisite Gate`) với thông báo `E-LP-01`: *"Bạn cần hoàn thành ít nhất 1 bài kiểm tra trắc nghiệm trong môn học để AI có dữ liệu phân tích năng lực ban đầu."* kèm nút **Đi đến danh sách bài kiểm tra**. | Tự động | CB.02 | Kết thúc (Chuyển hướng khi bấm nút) |
| FC.LTHT.TMT.NL.02 | **Đã sử dụng hết hạn mức 3 lần khởi tạo trong học kỳ (`E-LP-03`):** Tại `CB.02`, nếu số lượt khởi tạo lộ trình còn lại của sinh viên trong môn học ở học kỳ hiện tại bằng `0/3` → **Hệ thống** vô hiệu hóa biểu mẫu tạo mới, hiển thị thông báo `E-LP-03`: *"Bạn đã sử dụng hết số lần tạo lại lộ trình cho môn học này (tối đa 3 lần/kỳ)."* và hiển thị nút quay lại lộ trình hiện hành (`SCR-LP-02`) để dùng chức năng **Tái cân bằng lộ trình**. | Tự động | CB.02 | Kết thúc |
| FC.LTHT.TMT.NL.03 | **Thông số mục tiêu nhập ngoài biên hợp lệ (`E-LP-02`):** Tại `CB.05`, nếu sinh viên bỏ trống hoặc nhập giá trị ngoài phạm vi cho phép (Điểm mục tiêu ngoài `[5.0, 10.0]` hoặc không theo bước nhảy `0.5`; Thời hạn ngoài `[1, 16]` tuần; Số giờ học ngoài `[1, 40]` giờ/tuần) → **Hệ thống** chặn gửi biểu mẫu, viền đỏ trường bị lỗi và hiển thị thông báo `E-LP-02`: *"Thông số mục tiêu không hợp lệ. Vui lòng nhập điểm từ 5.0–10.0, thời hạn 1–16 tuần và thời lượng 1–40 giờ/tuần."* | Tự động | CB.05 | CB.04 (Giữ nguyên màn hình `SCR-LP-01`) |
| FC.LTHT.TMT.NL.04 | **Dịch vụ AI gián đoạn sau 3 lần tự động thử lại (`E-LP-04`):** Tại `CB.07`, nếu tác vụ phân tích và sinh lộ trình thất bại hoặc quá thời gian phản hồi sau cả 3 lần hệ thống tự động thử lại → **Hệ thống** dừng trạng thái chờ, hiển thị thông báo lỗi `E-LP-04`: *"Hệ thống chưa thể thiết lập lộ trình lúc này do đường truyền AI gián đoạn. Vui lòng bấm Thử lại."* kèm nút **Thử lại** (giữ nguyên toàn bộ thông số mục tiêu sinh viên đã nhập, bảo toàn lộ trình đang chạy nếu có và **không trừ** lượt hạn mức `X/3`). | Tự động | CB.07 | CB.06 (Khi bấm nút Thử lại trên `SCR-LP-01`) |
| FC.LTHT.TMT.NL.05 | **Đang có tác vụ sinh mới hoặc tái cân bằng lộ trình khác chạy ngầm cho cùng môn học:** Tại `CB.02` hoặc `CB.04`, nếu sinh viên mở nhiều tab và gửi yêu cầu trùng lặp khi một tác vụ sinh mới hoặc tái cân bằng lộ trình của môn đó đang ở trạng thái *Đang xử lý* → **Hệ thống** chặn tạo tác vụ thứ hai và đồng bộ màn hình về trạng thái chờ của tác vụ đang chạy (`CB.06`). | Tự động | CB.02 / CB.04 | CB.06 |
| FC.LTHT.TMT.NL.06 | **Sinh viên hủy thao tác khi đang ở luồng Tạo lại lộ trình mới:** Nếu sinh viên vào `SCR-LP-01` từ thao tác *Tạo lại lộ trình mới* (`FC.LTHT.TLL`) nhưng nhấn nút **Hủy bỏ / Quay lại lộ trình hiện tại** trước khi bấm tạo → **Hệ thống** điều hướng về lại `SCR-LP-02`, giữ nguyên lộ trình hiện hành ở trạng thái *Đang thực hiện* và không trừ lượt hạn mức. | Thao tác | CB.03 | Kết thúc (Về `SCR-LP-02`) |
| FC.LTHT.TMT.NL.07 | **Học phần chưa có tài liệu bài giảng số hóa:** Tại `CB.02`, nếu sinh viên đã làm bài kiểm tra trắc nghiệm nhưng học phần hiện chưa có tài liệu bài giảng số hóa nào ở trạng thái sẵn sàng để AI đối chiếu trang đọc → **Hệ thống** chặn khởi tạo trên cổng điều kiện và hiển thị thông báo: *"Học phần hiện chưa có tài liệu bài giảng số hóa để thiết lập lộ trình đọc theo trang. Vui lòng chờ giảng viên cập nhật học liệu."* | Tự động | CB.02 | Kết thúc |

---

## 6. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ---------------- | -------- |
| 1 | BR.TMT.01 | **Điều kiện tiên quyết bắt buộc (Tham chiếu `BR-01` của `MD.LTHT`):** Sinh viên bắt buộc phải có ít nhất 01 bài kiểm tra trắc nghiệm đã nộp và có điểm trong môn học (và môn học đã có tài liệu bài giảng số hóa) mới được mở biểu mẫu khởi tạo lộ trình. Nếu chưa làm bài kiểm tra nào, hệ thống chặn truy cập bằng mã lỗi `E-LP-01`. | Hệ thống |
| 2 | BR.TMT.02 | **Ràng buộc biên tham số mục tiêu và công thức kiểm tra tính khả thi (Tham chiếu `BR-02` của `MD.LTHT`):** Điểm mục tiêu là số thập phân từ `5.0` đến `10.0` (bước nhảy `0.5`); Thời hạn hoàn thành là số nguyên từ `1` đến `16` tuần; Quỹ thời gian tự học là số nguyên từ `1` đến `40` giờ/tuần (`E-LP-02`). Nếu tổng số giờ đăng ký (`Số tuần × Số giờ/tuần`) nhỏ hơn tổng thời lượng ôn tập tối thiểu ước tính của các chủ đề bị hổng kiến thức, hệ thống tính số giờ khuyến nghị mỗi tuần `G = CEIL(Tổng thời lượng ôn tập tối thiểu / Số tuần đăng ký)` và hiển thị hộp cảnh báo tính khả thi (nếu `G > 40`, khuyến nghị tăng đồng thời số tuần học) trước khi cho phép gửi yêu cầu. | Hệ thống / Sinh viên |
| 3 | BR.TMT.03 | **Kiểm soát hạn mức 3 lần khởi tạo mỗi học kỳ (Tham chiếu `BR-03`, `BR-11` của `MD.LTHT`):** Mỗi sinh viên có tối đa `3` lần khởi tạo lộ trình thành công cho một môn học trong một học kỳ (gồm 1 lần tạo ban đầu `v1` và tối đa 2 lần tạo lại `v2`, `v3`). Hạn mức chỉ bị trừ `1` lượt khi lộ trình mới được sinh thành công. Nếu tác vụ bị lỗi (`E-LP-04`) hoặc sinh viên hủy giữa chừng, hệ thống tuyệt đối không trừ lượt hạn mức và bảo toàn nguyên trạng lộ trình đang chạy (nếu có). | Hệ thống |
| 4 | BR.TMT.04 | **Xử lý bất đồng bộ, giới hạn tác vụ đồng thời và tự động thử lại (Tham chiếu `BR-04` của `MD.LTHT`):** Tại một thời điểm, mỗi sinh viên chỉ có tối đa 01 tác vụ sinh hoặc tái cân bằng lộ trình đang chạy cho một môn học. Thời gian xử lý mục tiêu đạt trong vòng `15 giây` cho tối đa 95% yêu cầu; nếu dịch vụ AI lỗi kết nối hoặc quá hạn, hệ thống tự động thử lại tối đa `3` lần với khoảng cách tăng dần trước khi trả về mã lỗi `E-LP-04`. | Hệ thống |

---

## 7. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `FC.LTHT.TMT.XX` với `XX` = STT (2 chữ số). Màn hình áp dụng: `SCR-LP-01` (gồm 3 trạng thái hiển thị: Cổng kiểm tra điều kiện, Biểu mẫu thiết lập mục tiêu, và Trạng thái chờ xử lý ngầm).

### 7.1. Khối Cổng kiểm tra điều kiện & Hạn mức (Prerequisite Gate & Quota Banner)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 1 | FC.LTHT.TMT.01 | Thông báo chặn điều kiện tiên quyết | Alert Box | nvarchar | 500 | Hiển thị khi số bài quiz đã nộp = `0` hoặc chưa có học liệu | N | Y | N | Hiển thị mã lỗi `E-LP-01`: *"Bạn cần hoàn thành ít nhất 1 bài kiểm tra trắc nghiệm trong môn học để AI có dữ liệu phân tích năng lực ban đầu."* (hoặc thông báo thiếu học liệu tại `NL.07`) | Chỉ hiện khi vi phạm `BR.TMT.01` |
| 2 | FC.LTHT.TMT.02 | Đi đến danh sách bài kiểm tra | Button | N/A | N/A | Nút hành động chính trên cổng chặn `E-LP-01` | N | N | N | Nhấn để chuyển hướng trực tiếp sang danh sách bài kiểm tra trắc nghiệm của lớp học phần | Đi kèm `FC.LTHT.TMT.01` |
| 3 | FC.LTHT.TMT.03 | Nhãn số lượt tạo lộ trình còn lại | Badge | varchar | 30 | Mặc định hiển thị dạng: `Còn {X}/3 lượt tạo trong kỳ` | Y | Y | N | Lấy từ bộ đếm hạn mức của sinh viên trong môn học ở học kỳ hiện tại (`X` từ `0` đến `3`) | Đổi màu cảnh báo đỏ khi `X = 0` |
| 4 | FC.LTHT.TMT.04 | Thông báo chặn hết hạn mức 3 lần/kỳ (`E-LP-03`) & Nút quay lại | Alert Box & Button | nvarchar | 500 | Hiển thị khi số lượt tạo còn lại `X = 0` | N | Y | N | Hiển thị mã lỗi `E-LP-03`: *"Bạn đã sử dụng hết số lần tạo lại lộ trình cho môn học này (tối đa 3 lần/kỳ)."* kèm nút **Quay lại lộ trình hiện tại** | Kích hoạt tại `NL.02` |
| 5 | FC.LTHT.TMT.05 | Tóm tắt dữ liệu chẩn đoán đầu vào | Text / Card | nvarchar | 300 | Tự động tổng hợp từ lịch sử làm bài | Y | Y | N | Hiển thị số bài kiểm tra trắc nghiệm sinh viên đã hoàn thành, điểm trung bình hiện tại và số chủ đề phát hiện có câu trả lời sai | Giúp sinh viên có căn cứ đặt mục tiêu |

### 7.2. Khối Biểu mẫu Thiết lập mục tiêu học tập (Goal Configuration Form)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 6 | FC.LTHT.TMT.06 | Điểm mục tiêu (thang 10) | Number Stepper / Slider | decimal(3,1) | 4 | Mặc định: `8.0`; Bước nhảy: `0.5` | Y | N | N | Cho phép nhập hoặc kéo chọn từ `5.0` đến `10.0`. Ngoài khoảng này báo lỗi `E-LP-02` ngay dưới trường | Đơn vị: Điểm (thang 10) |
| 7 | FC.LTHT.TMT.07 | Thời hạn hoàn thành | Number Input / Combobox | int | 2 | Mặc định: `4` (tuần); Bước nhảy: `1` | Y | N | N | Số nguyên dương từ `1` đến `16` tuần. Ngoài khoảng `[1, 16]` báo lỗi `E-LP-02` | Đơn vị: Tuần |
| 8 | FC.LTHT.TMT.08 | Quỹ thời gian tự học mỗi tuần | Number Input | int | 2 | Mặc định: `6` (giờ/tuần); Bước nhảy: `1` | Y | N | N | Số nguyên dương từ `1` đến `40` giờ/tuần. Ngoài khoảng `[1, 40]` báo lỗi `E-LP-02` | Đơn vị: Giờ/tuần |
| 9 | FC.LTHT.TMT.09 | Hộp cảnh báo tính khả thi của mục tiêu | Warning Modal / Banner | nvarchar | 500 | Ẩn mặc định; hiện khi quỹ giờ < thời lượng ôn tối thiểu | N | Y | N | Nội dung: *"Khối lượng kiến thức cần bù rất lớn so với thời gian bạn chọn. Bạn nên tăng số giờ học lên tối thiểu {G}h/tuần để đảm bảo tính khả thi."* | Kích hoạt tại `TD.01` |
| 10 | FC.LTHT.TMT.10 | Điều chỉnh lại mục tiêu / Vẫn tiếp tục tạo lộ trình | Button Group | N/A | N/A | 2 nút hành động trong hộp cảnh báo `FC.LTHT.TMT.09` | N | N | N | Nút **Điều chỉnh lại mục tiêu** đóng cảnh báo để sửa form (`TD.01`); nút **Vẫn tiếp tục tạo lộ trình** xác nhận gửi yêu cầu (`TD.02`) | Đi kèm `FC.LTHT.TMT.09` |
| 11 | FC.LTHT.TMT.11 | Tạo lộ trình học | Button | N/A | N/A | Primary Button; khóa khi số lượt tạo còn lại = `0` hoặc đang xử lý | N | N | N | Nhấn để kiểm tra dữ liệu và gửi yêu cầu phân tích, khởi tạo lộ trình học tập cá nhân hóa | Kích hoạt `CB.05` → `CB.06` |
| 12 | FC.LTHT.TMT.12 | Hủy bỏ / Quay lại lộ trình hiện tại | Button | N/A | N/A | Secondary Button | N | N | N | Hiển thị khi sinh viên vào từ luồng *Tạo lại lộ trình mới*; nhấn để hủy và quay về lộ trình đang chạy mà không mất lượt | Kích hoạt `NL.06` |

### 7.3. Khối Trạng thái chờ xử lý ngầm & Xử lý lỗi kết nối (Generating & Retry State)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 13 | FC.LTHT.TMT.13 | Tiến trình phân tích và sinh lộ trình | Progress Indicator | nvarchar | 250 | Hiển thị khi tác vụ đang ở trạng thái *Đang xử lý* | N | Y | N | Hiển thị trạng thái xử lý ngầm (ước tính `~15 giây`) kèm thông điệp hướng dẫn sinh viên có thể chờ hoặc nhận thông báo khi hoàn tất | Tự chuyển sang `SCR-LP-02` khi xong |
| 14 | FC.LTHT.TMT.14 | Thông báo lỗi gián đoạn dịch vụ AI (`E-LP-04`) | Error Banner | nvarchar | 500 | Hiển thị khi thất bại sau 3 lần tự thử lại | N | Y | N | Hiển thị mã lỗi `E-LP-04`: *"Hệ thống chưa thể thiết lập lộ trình lúc này do đường truyền AI gián đoạn. Vui lòng bấm Thử lại."* | Không trừ lượt tạo khi lỗi |
| 15 | FC.LTHT.TMT.15 | Thử lại | Button | N/A | N/A | Hiển thị cùng `FC.LTHT.TMT.14` | N | N | N | Nhấn để gửi lại yêu cầu sinh lộ trình với nguyên bộ tham số mục tiêu đã nhập mà không phải gõ lại | Kích hoạt lại `CB.06` |

---

## 8. Giao diện

- **Màn hình tương ứng trên User Flow:** `SCR-LP-01` (*Thiết lập mục tiêu & Khởi tạo lộ trình học tập*) trong [docs/ai-learning-path/srs/ai-learning-path-userflow.md](../ai-learning-path-userflow.md).
- **Thiết bị hỗ trợ:** Giao diện đáp ứng (*Responsive*) trên Desktop (`>= 1024px`), Tablet (`768px`) và Mobile (`375px`).

---

## 9. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | -------------- | --------------- | ----- |
| MD.LTHT | Bước 1 | Thao tác | Sinh viên đã đăng nhập, thuộc lớp học phần đang mở, đã có ít nhất 01 bài kiểm tra trắc nghiệm có điểm, môn học đã có tài liệu số hóa và còn lượt tạo lộ trình trong kỳ (`X/3 > 0`). | Các tham số mục tiêu hợp lệ được tiếp nhận và yêu cầu sinh lộ trình được đẩy vào hàng đợi xử lý ngầm. | Kiểm tra điều kiện tiên quyết, kiểm tra hạn mức, nhận thông số mục tiêu và kiểm tra tính khả thi trên màn hình `SCR-LP-01`. |
| MD.LTHT | Bước 2 | Tự động | Yêu cầu sinh lộ trình đã được tiếp nhận vào hàng đợi xử lý ngầm từ Bước 1. | Lộ trình học tập mới được lưu ở trạng thái *Đang thực hiện*, mở khóa Tuần 1, khóa các tuần sau, lưu trữ bản cũ (nếu có), trừ 01 lượt hạn mức và thông báo cho sinh viên. | Phân tích lịch sử câu hỏi làm sai đối chiếu với tài liệu bài giảng để sinh lộ trình theo tuần và điều hướng sang `SCR-LP-02`. |
