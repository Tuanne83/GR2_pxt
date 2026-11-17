---
type: fc-function
module: LTHT
fc_code: FC.LTHT.TDT
feature: ai-learning-path
status: draft
updated: 2026-11-15
links:
  - docs/ai-learning-path/srs/MD.LTHT.md
  - docs/ai-learning-path/srs/ai-learning-path-userflow.md
  - docs/ai-learning-path/ai-learning-path-brd.md
---

# FC.LTHT.TDT - Lộ trình học tập cá nhân hóa - Theo dõi lộ trình học tập theo tuần

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------ | -------------- | -------- |
| 1 | 2026-11-15 | @pxt | Khởi tạo tài liệu đặc tả chức năng Theo dõi lộ trình học tập theo tuần |
| 2 | 2026-11-15 | @pxt | Chuẩn hóa sau rà soát độc lập (`@senior-ba`, `@qa-reviewer`, `@tech-reviewer`): làm rõ quy tắc tự động đánh dấu đã xem PDF, tính độc lập giữa Nhiệm vụ 1/2 với quyền làm bài kiểm chứng Nhiệm vụ 3, khóa các nút xung đột khi có tác vụ AI chạy ngầm, đồng bộ hành vi nút *Tạo lại lộ trình mới* khi hết lượt `0/3` (`E-LP-03`) và bổ sung chi tiết hiển thị ở trạng thái *Cần ôn tập lại* / *Hoàn thành* |

---

## 2. Định nghĩa

Chức năng **Theo dõi lộ trình học tập theo tuần** (`FC.LTHT.TDT`) cung cấp cho **Sinh viên** bảng điều khiển dòng thời gian (*Timeline View*) hiển thị toàn bộ các tuần học và chủ đề trong lộ trình cá nhân hóa đang thực hiện của học phần.

Khi sinh viên đã có lộ trình ở trạng thái *Đang thực hiện* (hoặc *Hoàn thành*) và truy cập vào mục Lộ trình học tập, hệ thống hiển thị thẻ tổng quan mục tiêu (điểm mục tiêu, thời lượng, thanh tiến độ hoàn thành toàn môn, số lượt tạo lại lộ trình còn lại trong học kỳ) và danh sách các tuần học theo cấu trúc thu gọn/mở rộng (*Accordion*) với 4 trạng thái chủ đề rõ ràng: *Hoàn thành*, *Đang học*, *Cần ôn tập lại* và *Khóa*. Tại tuần học đang mở (*Đang học* hoặc *Cần ôn tập lại*), sinh viên xem được hạn hoàn thành tuần, bấm trực tiếp vào nhiệm vụ đọc tài liệu để mở trình xem tệp bài giảng `.pdf` nhảy thẳng đến đúng trang bắt đầu được chỉ định, hoặc kích hoạt các hành động liên kết (hỏi Trợ giảng ảo `FC.LTHT.HTG`, làm bài kiểm chứng năng lực `FC.LTHT.KCN`, tái cân bằng lộ trình `FC.LTHT.TCB`, tạo lại lộ trình mới / xem lịch sử lưu trữ `FC.LTHT.TLL`).

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| FC.LTHT.TDT.CB.01 | **Người dùng (Sinh viên):** Truy cập mục **Lộ trình học tập** trong môn học khi đã có lộ trình đang hoạt động (hoặc được điều hướng tự động sang sau khi khởi tạo lộ trình thành công từ `FC.LTHT.TMT`). | Thao tác |
| FC.LTHT.TDT.CB.02 | **Hệ thống:** Tải dữ liệu lộ trình hiện hành của sinh viên trong học phần: thông số mục tiêu (điểm mục tiêu, tổng số tuần, số giờ/tuần), tỷ lệ phần trăm hoàn thành toàn lộ trình, số lượt tạo lại còn lại trong kỳ (`X/3`), danh sách các tuần/chủ đề kèm trạng thái từng tuần và kiểm tra điều kiện hiển thị thanh nhắc tái cân bằng (có tuần quá hạn chưa hoàn thành hoặc học phần vừa có bài giảng mới cập nhật). | Tự động |
| FC.LTHT.TDT.CB.03 | **Hệ thống:** Hiển thị màn hình **Bảng điều khiển Lộ trình học tập theo tuần** (`SCR-LP-02`): tự động mở rộng (*Expand*) thẻ của tuần đang ở trạng thái *Đang học* (hoặc *Cần ôn tập lại*), thu gọn (*Collapse*) các tuần đã *Hoàn thành* và hiển thị biểu tượng ổ khóa trên các tuần đang ở trạng thái *Khóa*. (Nếu đang có tác vụ tái cân bằng hoặc tạo mới chạy ngầm, hệ thống tạm khóa các nút thao tác biến đổi lộ trình cho đến khi tác vụ ngầm hoàn tất). | Tự động |
| FC.LTHT.TDT.CB.04 | **Người dùng (Sinh viên):** Xem danh sách nhiệm vụ bên trong thẻ tuần đang mở (gồm Nhiệm vụ 1: Đọc tài liệu bài giảng từ trang `X` đến trang `Y`; Nhiệm vụ 2: Câu hỏi gợi ý hỏi Trợ giảng ảo; Nhiệm vụ 3: Bài kiểm tra kiểm chứng năng lực) và nhấp vào thẻ **Nhiệm vụ 1: Đọc tài liệu bài giảng**. | Thao tác |
| FC.LTHT.TDT.CB.05 | **Hệ thống:** Mở trình xem tài liệu PDF của học phần, tự động định vị và cuộn trực tiếp đến đúng trang bắt đầu `X` của khoảng trang được chỉ định (`Trang X – Y`) trên tệp bài giảng nguồn, đồng thời tự động ghi nhận trạng thái `Đã xem` cho Nhiệm vụ 1 của tuần hiện tại. | Tự động |
| FC.LTHT.TDT.CB.06 | **Người dùng (Sinh viên):** Đọc nội dung tài liệu trong khoảng trang `X – Y` và đóng trình xem PDF để quay lại dòng thời gian lộ trình `SCR-LP-02`. | Thao tác |
| FC.LTHT.TDT.CB.07 | **Hệ thống:** Hiển thị dấu tích đã xem trên thẻ Nhiệm vụ 1 của tuần hiện tại trên giao diện `SCR-LP-02` để sinh viên tiếp tục thực hiện Nhiệm vụ 2 (hỏi Trợ giảng ảo) hoặc Nhiệm vụ 3 (làm bài kiểm chứng năng lực). | Tự động |

---

## 4. Bước thay thế (Alternate Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.LTHT.TDT.TD.01 | **Mở rộng xem lại chi tiết các tuần đã Hoàn thành:** Tại `CB.03`, **Sinh viên** nhấp vào tiêu đề của một tuần đã ở trạng thái *Hoàn thành* (tích xanh) → **Hệ thống** mở rộng thẻ tuần đó để sinh viên xem lại ngày hoàn thành, điểm bài kiểm chứng cao nhất đã đạt (`%` hoặc nhãn `Tự xác nhận`), tài liệu đã đọc và cho phép bấm mở lại PDF hoặc nhấn nút **Làm lại bài kiểm chứng để ôn tập** (không làm ảnh hưởng trạng thái đã mở khóa của các tuần sau theo `BR-06`). | Tương tác | CB.03 | CB.04 |
| FC.LTHT.TDT.TD.02 | **Hiển thị thanh gợi ý Tái cân bằng khi phát hiện trễ hạn hoặc có bài giảng mới:** Tại `CB.02`, nếu hệ thống phát hiện tuần học hiện tại đã quá hạn hoàn thành mà chưa vượt qua bài kiểm chứng năng lực, hoặc giảng viên vừa tải thêm tài liệu bài giảng mới vào học phần sau thời điểm lộ trình được tạo → **Hệ thống** hiển thị thanh thông báo gợi ý (**Khung thông báo gợi ý Tái cân bằng lộ trình**) ngay phía trên dòng thời gian để sinh viên bấm kích hoạt `FC.LTHT.TCB`. | Tự động | CB.02 | CB.03 |
| FC.LTHT.TDT.TD.03 | **Hiển thị trạng thái chủ đề Cần ôn tập lại kèm trang tài liệu cần đọc kỹ:** Tại `CB.03`, nếu tuần hiện tại đang ở trạng thái *Cần ôn tập lại* (do lần làm bài kiểm chứng gần nhất đạt `< 70%`) → **Hệ thống** hiển thị nhãn cảnh báo cam *Cần ôn tập lại (Đã trượt {F} lần)* và làm nổi bật danh sách các trang bài giảng gắn với những câu hỏi sinh viên vừa làm sai trên thẻ Nhiệm vụ 1 để sinh viên bấm đọc lại ngay. | Tự động | CB.03 | CB.04 |
| FC.LTHT.TDT.TD.04 | **Lộ trình đã hoàn thành 100% toàn bộ các tuần:** Nếu sinh viên đã vượt qua bài kiểm chứng của chủ đề cuối cùng trong lộ trình → **Hệ thống** hiển thị trạng thái lộ trình là *Hoàn thành (100%)* kèm thông điệp chúc mừng đạt mục tiêu môn học và cho phép sinh viên mở xem lại toàn bộ các tuần. | Tự động | CB.02 | CB.03 |

---

## 5. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.LTHT.TDT.NL.01 | **Sinh viên bấm vào tuần học đang ở trạng thái Khóa:** Tại `CB.03`, nếu **Sinh viên** nhấp vào một tuần/chủ đề đang có trạng thái *Khóa* (`🔒`) → **Hệ thống** không mở nội dung bài kiểm chứng của tuần đó và hiển thị thông báo nhắc: *"Chủ đề này đang khóa. Vui lòng hoàn thành bài kiểm chứng năng lực của {Tên tuần hiện tại} (đạt từ 70% trở lên) để mở khóa."* | Tự động | CB.03 | CB.04 (Giữ nguyên `SCR-LP-02`) |
| FC.LTHT.TDT.NL.02 | **Tài liệu bài giảng gốc đã bị giảng viên thay thế hoặc gỡ bỏ:** Tại `CB.05`, nếu tệp PDF bài giảng gắn với nhiệm vụ đọc của tuần đó đã bị giảng viên cập nhật phiên bản mới hoặc gỡ khỏi học phần → **Hệ thống** hiển thị thông báo nhắc tài liệu của chương này vừa được giảng viên cập nhật và gợi ý sinh viên bấm **Tái cân bằng lộ trình** (`FC.LTHT.TCB`) để đồng bộ lại số trang tài liệu mới nhất. | Tự động | CB.05 | CB.03 (Giữ nguyên `SCR-LP-02`) |

---

## 6. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ---------------- | -------- |
| 1 | BR.TDT.01 | **Mở khóa tuần tự theo chuẩn làm chủ kiến thức và tính độc lập của nhiệm vụ trong tuần (Tham chiếu `BR-05` của `MD.LTHT`):** Các tuần học được mở khóa tuần tự từ Tuần 1 đến tuần cuối; sinh viên bắt buộc phải đạt từ `70%` (`7.0/10`) trở lên ở bài kiểm chứng năng lực của tuần hiện tại mới mở khóa được tuần kế tiếp. Trong phạm vi một tuần đang mở (*Đang học* hoặc *Cần ôn tập lại*), Nhiệm vụ 1 (Đọc PDF) và Nhiệm vụ 2 (Hỏi Trợ giảng ảo) là các hoạt động học tập bổ trợ, không khóa cứng nút bắt đầu Nhiệm vụ 3 (Làm bài kiểm chứng năng lực `FC.LTHT.KCN`). | Hệ thống |
| 2 | BR.TDT.02 | **Chỉ định chính xác tài liệu và khoảng trang cần đọc:** Mỗi nhiệm vụ đọc tài liệu trong tuần học phải hiển thị rõ tên tệp bài giảng và khoảng trang cụ thể (`Từ trang X đến trang Y`); khi sinh viên nhấp vào thẻ nhiệm vụ, trình xem PDF phải mở trực tiếp tại trang `X` thay vì mở từ trang bìa đầu tiên. | Hệ thống |
| 3 | BR.TDT.03 | **Điều kiện hiển thị thanh nhắc Tái cân bằng và khóa thao tác khi đang xử lý ngầm (Tham chiếu `BR-04`, `BR-09`, `BR-10` của `MD.LTHT`):** Thanh nhắc *Tái cân bằng lộ trình* chỉ hiển thị trên `SCR-LP-02` khi tuần đang mở đã quá hạn hoàn thành hoặc học phần có tài liệu bài giảng mới tải lên sau thời điểm lộ trình được sinh/cập nhật lần cuối. Khi đang có một tác vụ sinh mới hoặc tái cân bằng lộ trình chạy ngầm, hệ thống tạm khóa các nút *Tạo lại lộ trình mới*, *Tái cân bằng lộ trình* và *Bắt đầu kiểm chứng năng lực* để tránh xung đột dữ liệu. | Hệ thống |

---

## 7. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `FC.LTHT.TDT.XX` với `XX` = STT (2 chữ số). Màn hình áp dụng: `SCR-LP-02` (*Bảng điều khiển Lộ trình học tập theo tuần - Timeline View*).

### 7.1. Khối Tổng quan mục tiêu & Thanh điều khiển lộ trình (Goal Summary & Action Bar)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 1 | FC.LTHT.TDT.01 | Thông tin mục tiêu lộ trình | Text / Header | nvarchar | 200 | Hiển thị dữ liệu của lộ trình hiện hành | Y | Y | N | Hiển thị: *"Lộ trình mục tiêu: Điểm số {Điểm}/10.0 • Thời lượng: {N} tuần • {H}h học/tuần"* và số hiệu phiên bản (`v1`, `v2`, `v3`) | |
| 2 | FC.LTHT.TDT.02 | Thanh tiến độ hoàn thành toàn môn | Progress Bar | decimal(5,2) | 6 | Mặc định: `0%` khi mới khởi tạo | Y | Y | N | Tính theo công thức: `(Số chủ đề đã Hoàn thành / Tổng số chủ đề của lộ trình) × 100%` (hiển thị làm tròn đến số nguyên `%` gần nhất), kèm nhãn `Đã hoàn thành {K}/{N} tuần ({P}%)` | |
| 3 | FC.LTHT.TDT.03 | Nhãn hạn mức tạo lại còn lại | Badge | varchar | 30 | Định dạng: `Còn {X}/3 lượt tạo mới` | Y | Y | N | Hiển thị số lượt khởi tạo lộ trình còn lại của sinh viên trong học kỳ hiện tại (`X` từ `0` đến `3`) | |
| 4 | FC.LTHT.TDT.04 | Khung thông báo gợi ý Tái cân bằng lộ trình | Alert Banner | nvarchar | 400 | Ẩn mặc định; chỉ hiện khi trễ hạn hoặc có giáo trình mới | N | Y | N | Tham chiếu trực tiếp đến `FC.LTHT.TCB.01` và nút `FC.LTHT.TCB.02`: hiển thị lý do chậm tiến độ hoặc giáo trình mới kèm nút **Tái cân bằng lộ trình** | Tuân thủ `BR.TDT.03` |
| 5 | FC.LTHT.TDT.05 | Tạo lại lộ trình mới | Button | N/A | N/A | Secondary Button; tạm khóa khi đang có tác vụ AI chạy ngầm | N | N | N | Nhấn để mở hộp thoại `SCR-LP-02-M1` (`FC.LTHT.TLL`). Nếu số lượt tạo còn lại = `0/3`, khi nhấn vào hệ thống hiển thị thông báo lỗi `E-LP-03` và khóa thao tác xác nhận tạo mới (đáp ứng `AC.04`) | Liên kết `FC.LTHT.TLL` |
| 6 | FC.LTHT.TDT.06 | Xem lịch sử lộ trình cũ | Button | N/A | N/A | Text / Outline Button | N | N | N | Nhấn để mở ngăn kéo trượt bên phải (`SCR-LP-05`) hiển thị danh sách các bản lộ trình đã lưu trữ (`v1`, `v2`) | Liên kết `FC.LTHT.TLL` |

### 7.2. Khối Dòng thời gian Tuần học & Thẻ nhiệm vụ (Weekly Timeline & Task Cards)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 7 | FC.LTHT.TDT.07 | Thẻ Tuần / Chủ đề học tập | Accordion Card | nvarchar | 250 | Mở rộng mặc định cho tuần đang học | Y | Y | N | Hiển thị số thứ tự tuần, tên chương/chủ đề, hạn hoàn thành (`23:59 Chủ Nhật tuần tương ứng`) hoặc ngày đã hoàn thành | |
| 8 | FC.LTHT.TDT.08 | Huy hiệu trạng thái chủ đề | Status Badge | varchar | 50 | 1 trong 4 giá trị trạng thái chuẩn | Y | Y | N | Các trạng thái: `Hoàn thành` (Tích xanh + Điểm kiểm chứng cao nhất `%` hoặc `Tự xác nhận`), `Đang học` (Đen/Xanh đậm), `Cần ôn tập lại (Trượt {F} lần)` (Cam cảnh báo), `Khóa` (`🔒` Xám) | |
| 9 | FC.LTHT.TDT.09 | Thẻ Nhiệm vụ 1: Đọc tài liệu bài giảng | Action Card / Link | nvarchar | 400 | Hiển thị trong tuần đang mở / đã hoàn thành | Y | Y | N | Hiển thị tên tệp PDF, khoảng trang chỉ định (ví dụ: `Slide_Chuong4_BST.pdf (Trang 12–28)`), trạng thái `☑ Đã xem` (sau khi mở PDF) và làm nổi bật các trang cần đọc lại nếu chủ đề đang ở trạng thái *Cần ôn tập lại* (`TD.03`) | Kích hoạt `CB.05` |
| 10 | FC.LTHT.TDT.10 | Khung Trình xem PDF tại trang chỉ định | Modal / Split Viewer | N/A | N/A | Mở tại trang `X` khi bấm `FC.LTHT.TDT.09` | N | Y | N | Hiển thị nội dung tệp PDF bài giảng của môn học, tự động nhảy đến trang `X`, hỗ trợ chuyển trang, phóng to/thu nhỏ và nút đóng quay về lộ trình | |
| 11 | FC.LTHT.TDT.11 | Thẻ Nhiệm vụ 2: Câu hỏi gợi ý hỏi Trợ giảng ảo | Action Card / Chip | nvarchar | 500 | Hiển thị 1–3 câu hỏi gợi ý theo chủ đề tuần | Y | Y | N | Nhấp vào câu hỏi gợi ý để mở ngăn kéo trượt Trợ giảng ảo (`SCR-LP-02-D1`) với câu hỏi và ngữ cảnh trang tài liệu được điền sẵn | Liên kết `FC.LTHT.HTG` |
| 12 | FC.LTHT.TDT.12 | Hộp Nhiệm vụ 3: Bài kiểm chứng năng lực | Gateway Card & Button | N/A | N/A | Nhãn nút: `Bắt đầu kiểm chứng năng lực →` (hoặc `Làm lại bài kiểm chứng để ôn tập` khi tuần đã Hoàn thành) | Y | N | N | Hiển thị thông tin: `10 câu trắc nghiệm • 15 phút • Điều kiện: Đạt ≥ 70% (7/10 câu)` (kèm điểm cao nhất đã đạt nếu có). Nhấn nút để chuyển sang `FC.LTHT.KCN` | Liên kết `FC.LTHT.KCN` |

---

## 8. Giao diện

- **Màn hình tương ứng trên User Flow:** `SCR-LP-02` (*Bảng điều khiển Lộ trình học tập theo tuần - Timeline View*) trong [docs/ai-learning-path/srs/ai-learning-path-userflow.md](../ai-learning-path-userflow.md).
- **Bản mẫu giao diện (HTML Preview):** Tab `3. SCR-LP-02: Roadmap Tuần` trong tài liệu preview giao diện.
- **Thiết bị hỗ trợ:** Giao diện đáp ứng (*Responsive*) trên Desktop (`>= 1024px`), Tablet (`768px`) và Mobile (`375px`).

---

## 9. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | -------------- | --------------- | ----- |
| MD.LTHT | Bước 3 | Thao tác | Sinh viên đã có lộ trình học tập ở trạng thái *Đang thực hiện* (hoặc *Hoàn thành*) trong môn học. | Sinh viên xem được cấu trúc lộ trình theo tuần, mở đọc tài liệu PDF tại đúng khoảng trang được chỉ định hoặc chuyển tiếp sang hỏi Trợ giảng ảo / làm bài kiểm chứng. | Hiển thị dòng thời gian lộ trình tuần trên màn hình `SCR-LP-02` và mở tài liệu bài giảng PDF tại đúng trang chỉ định. |
