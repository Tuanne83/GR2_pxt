---
type: fc-function
module: LMSC
fc_code: FC.LMSC.KGL
feature: project-overview
status: draft
updated: 2026-11-15
links:
  - docs/project-overview/srs/MD.LMSC.md
  - docs/project-overview/srs/project-overview-userflow.md
  - docs/project-overview/usecases/uc-access-course-workspace.md
---

# FC.LMSC.KGL - Quản trị Học vụ, Lớp học phần và Cấu hình Hệ thống - Truy cập Dashboard và Không gian lớp học phần

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------ | -------------- | -------- |
| 1 | 2026-11-15 | @pxt | Khởi tạo tài liệu đặc tả chức năng Truy cập Dashboard và Không gian lớp học phần |
| 2 | 2026-11-15 | @pxt | Chuẩn hóa sau rà soát 3 chuyên gia độc lập: tách rõ mã lỗi `E-LM-07` (truy cập trái phép lớp) và `E-LM-09` (phân hệ AI đang tạm ngưng/bảo trì), bổ sung trường dữ liệu của `Notification`, `CourseTopic` và `CourseMaterial` trong Mục 7.2 |
| 3 | 2026-11-15 | @pxt | Làm rõ phạm vi KGL.15 theo ERD: danh mục chương gắn với Môn học gốc, tài liệu gắn với Lớp học phần |

---

## 2. Định nghĩa

Chức năng **Truy cập Dashboard và Không gian lớp học phần** (`FC.LMSC.KGL`) cung cấp giao diện làm việc trung tâm cho **Giảng viên** và **Sinh viên** sau khi đăng nhập, bao gồm: (1) **Trang chủ Dashboard** (`SCR-02`) hiển thị danh sách các lớp học phần của người dùng theo từng học kỳ cùng trung tâm **Thông báo nội bộ (*In-app Notification*)**; và (2) **Không gian lớp học chi tiết** (`SCR-03`) hiển thị thông tin lớp học phần, danh mục Chương/Chủ đề và kho Tài liệu học phần dùng chung, danh sách thành viên lớp và thanh điều hướng sang các phân hệ chức năng (*Tài liệu học phần*, *Đề trắc nghiệm*, *Bài tập tự luận*, *Lộ trình học tập*, *Trợ giảng AI* và *Báo cáo giám sát*).

Hệ thống kiểm soát nghiêm ngặt quyền thành viên lớp học phần (`BR-07` của `MD.LMSC` — chặn truy cập trái phép với mã lỗi `E-LM-07`) và đồng bộ thời gian thực với cấu hình công tắc tính năng AI 2 cấp (`BR-08`, `BR-09` — nếu một phân hệ AI bị tắt cấu hình, hệ thống chỉ khóa/ẩn tab AI đó kèm thông báo `E-LM-09` trong khi toàn bộ không gian lớp học cốt lõi vẫn hoạt động bình thường).

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| FC.LMSC.KGL.CB.01 | **Người dùng (Giảng viên / Sinh viên):** Hoàn tất đăng nhập tại `FC.AUTH.DNH` (hoặc nhấn vào biểu tượng Trang chủ trên thanh điều hướng) để truy cập **Trang chủ Dashboard Lớp học phần** (`SCR-02`). | Thao tác / Tự động |
| FC.LMSC.KGL.CB.02 | **Hệ thống:** Mặc định chọn *Học kỳ hiện hành* (hoặc học kỳ mới nhất nếu chưa đặt cờ hiện hành), truy vấn danh sách các lớp học phần mà người dùng được phân công phụ trách (đối với Giảng viên) hoặc đang ghi danh ở trạng thái *Đang học* (đối với Sinh viên), đồng thời tải số lượng **Thông báo nội bộ chưa đọc** hiển thị trên biểu tượng chuông thông báo. | Tự động |
| FC.LMSC.KGL.CB.03 | **Hệ thống:** Hiển thị lưới các **Thẻ lớp học phần (Course Class Cards)** trên `SCR-02` kèm thông tin: Mã lớp, Tên lớp học phần, Mã môn học & Số tín chỉ, Họ tên Giảng viên phụ trách, Lịch học/Phòng học, Sĩ số lớp (hoặc tiến độ cơ bản của sinh viên) và các huy hiệu tính năng AI đang bật cho lớp. | Tự động |
| FC.LMSC.KGL.CB.04 | **Người dùng (Giảng viên / Sinh viên):** Nhấn chọn một **Thẻ lớp học phần** trong danh sách để mở không gian làm việc của lớp đó. | Thao tác |
| FC.LMSC.KGL.CB.05 | **Hệ thống:** Kiểm tra xác thực quyền truy cập lớp học phần của người dùng (`BR-07` của `MD.LMSC`) và kiểm tra trạng thái hiệu lực thực tế của 4 phân hệ AI đối với lớp học phần này (kết hợp giữa công tắc toàn trường trên `SCR-AD-03` và cấu hình cấp lớp trên `SCR-AD-02-M1`). | Tự động |
| FC.LMSC.KGL.CB.06 | **Hệ thống:** Hiển thị **Không gian lớp học chi tiết** (`SCR-03`) gồm phần tiêu đề lớp học và thanh tab điều hướng chức năng theo đúng vai trò: *Tổng quan & Thành viên lớp*, *Tài liệu học phần*, *Đề trắc nghiệm* (`MD.QLTN`), *Bài tập tự luận* (`MD.CBTL`), *Lộ trình học tập* (`MD.LTHT`), *Trợ giảng AI* (`MD.TGAR`) và *Báo cáo & Thống kê* (`SCR-14`, chỉ hiển thị cho Giảng viên phụ trách lớp). | Tự động |
| FC.LMSC.KGL.CB.07 | **Người dùng (Giảng viên / Sinh viên):** Chọn một tab phân hệ chức năng trên `SCR-03` để bắt đầu thực hiện các nghiệp vụ giảng dạy, làm bài hoặc học tập tương ứng. | Thao tác |

---

## 4. Bước thay thế (Alternate Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.LMSC.KGL.TD.01 | **Người dùng lọc lớp học phần theo Học kỳ trước đó hoặc tìm kiếm theo Mã/Tên lớp:** Tại `CB.03`, **Người dùng** đổi lựa chọn trong hộp **Học kỳ đào tạo** (ví dụ chuyển sang xem lớp ở học kỳ cũ đã kết thúc hoặc lớp đã rút ở chế độ chỉ đọc) hoặc nhập từ khóa vào ô **Tìm kiếm lớp học phần** → **Hệ thống** lọc và cập nhật ngay danh sách thẻ lớp học phần khớp điều kiện trên `SCR-02`. | Tương tác | CB.03 | CB.03 |
| FC.LMSC.KGL.TD.02 | **Người dùng mở Trung tâm Thông báo nội bộ (In-app Notification) và điều hướng nhanh:** Tại thanh điều hướng trên `SCR-02` hoặc `SCR-03`, **Người dùng** nhấn vào biểu tượng **Chuông thông báo** → **Hệ thống** mở danh sách các thông báo nội bộ mới nhất (phân lớp mới, AI đã sinh xong đề trắc nghiệm, giảng viên đã công bố điểm bài thi/tự luận, cập nhật điểm phúc khảo) kèm nút *Đánh dấu tất cả đã đọc* → Khi **Người dùng** nhấn vào một dòng thông báo, **Hệ thống** chuyển trạng thái thông báo đó sang *Đã đọc*, ghi nhận thời điểm đọc, giảm bộ đếm chưa đọc đi `1` và điều hướng thẳng tới lớp học phần / màn hình chức năng liên quan. | Tương tác | CB.03 / CB.06 | Điều hướng tới màn hình đích |
| FC.LMSC.KGL.TD.03 | **Giảng viên hoặc Sinh viên xem Danh sách thành viên và Kho tài liệu học phần chung của lớp trên `SCR-03`:** Tại `CB.06`, **Người dùng** chọn tab **Tổng quan & Thành viên lớp** hoặc tab **Tài liệu học phần** → **Hệ thống** hiển thị thông tin chi tiết của lớp học phần, bảng danh sách sinh viên đang theo học và danh mục Chương/Chủ đề (`CourseTopic`) kèm các tệp tài liệu học phần dùng chung (`CourseMaterial`) phục vụ cho 4 phân hệ AI. | Tương tác | CB.06 | Giữ nguyên `SCR-03` |
| FC.LMSC.KGL.TD.04 | **Người dùng chưa được phân vào lớp học phần nào trong học kỳ đang chọn:** Tại `CB.02`, nếu danh sách lớp học phần của người dùng trong học kỳ bằng `0` → **Hệ thống** hiển thị khung trạng thái trống (*Empty State*) trên `SCR-02` kèm thông báo: *"Bạn chưa được phân công hoặc ghi danh vào lớp học phần nào trong học kỳ này. Vui lòng chờ Quản trị viên phân lớp hoặc chọn học kỳ khác để tra cứu."* | Tự động | CB.02 | Giữ nguyên `SCR-02` |

---

## 5. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.LMSC.KGL.NL.01 | **Người dùng cố tình truy cập đường dẫn URL của lớp học phần mà mình không phải thành viên (`E-LM-07`):** Tại `CB.05`, nếu Giảng viên không phải người phụ trách lớp hoặc Sinh viên không có bản ghi ghi danh hợp lệ tại lớp đó → **Hệ thống** chặn truy cập ngay lập tức, hiển thị thông báo lỗi `E-LM-07`: *"Bạn không có quyền truy cập vào không gian lớp học phần này."* và điều hướng quay về Trang chủ `SCR-02`. | Tự động | CB.05 | Quay về `SCR-02` |
| FC.LMSC.KGL.NL.02 | **Một hoặc nhiều phân hệ AI đang bị Quản trị viên tắt cấu hình ở cấp toàn trường hoặc cấp lớp (`E-LM-09`):** Tại `CB.05` – `CB.07`, nếu một phân hệ AI bị tắt qua công tắc Feature Flag trên `SCR-AD-03` hoặc không được tích kích hoạt cho lớp này → **Hệ thống** vẫn mở `SCR-03` bình thường cho các phân hệ còn lại, đồng thời hiển thị nhãn *Tạm ngưng / Bảo trì* trên tab AI bị tắt; nếu người dùng bấm vào tạo tác vụ AI mới của phân hệ đó thì hiển thị thông báo `E-LM-09`: *"Phân hệ AI này hiện đang tạm ngưng bảo trì hoặc chưa được kích hoạt cho lớp học phần của bạn. Các chức năng học tập cốt lõi và tra cứu kết quả đã công bố vẫn hoạt động bình thường."* | Tự động | CB.05 / CB.07 | Giữ nguyên `SCR-03` |

---

## 6. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ---------------- | -------- |
| 1 | BR.KGL.01 | **Kiểm soát quyền truy cập Không gian lớp học phần (Tham chiếu `BR-07` của `MD.LMSC`):** Mọi yêu cầu truy cập vào `SCR-03` và các phân hệ con bên trong lớp học phần đều phải kiểm tra tư cách thành viên hợp lệ: Giảng viên phải là Giảng viên phụ trách chính của lớp; Sinh viên phải có bản ghi ghi danh tại lớp (`E-LM-07`). | Hệ thống |
| 2 | BR.KGL.02 | **Đồng bộ công tắc Feature Flags 2 cấp và cô lập lỗi dịch vụ AI (Tham chiếu `BR-08`, `BR-09` của `MD.LMSC`):** Trạng thái khả dụng của mỗi phân hệ AI trong lớp bằng phép giao (`AND`) giữa *Cờ toàn trường*, *Phạm vi lớp áp dụng trên `SCR-AD-03`* và *Cờ cấp lớp trên `SCR-AD-02-M1`*. Việc tắt hoặc gián đoạn một phân hệ AI (`E-LM-09`) tuyệt đối không được làm lỗi trang `SCR-02` hay `SCR-03`. | Hệ thống |
| 3 | BR.KGL.03 | **Cơ chế Thông báo nội bộ In-app Notification (Tham chiếu `BR-11` của `MD.LMSC`):** Toàn bộ thông báo nghiệp vụ trong phạm vi dự án được gửi qua kênh thông báo nội bộ trên thanh điều hướng, lưu trữ trạng thái *Chưa đọc* / *Đã đọc* theo từng tài khoản người dùng và gắn đường dẫn điều hướng trực tiếp tới màn hình sự kiện. | Hệ thống |

---

## 7. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `FC.LMSC.KGL.XX` với `XX` = STT (2 chữ số). Màn hình áp dụng: `SCR-02` (*Trang chủ Dashboard*) và `SCR-03` (*Không gian Lớp học chi tiết*).

### 7.1. Danh sách thành phần giao diện (UI Controls)

| STT | Code | Tên trường / Thành phần | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ----------------------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 1 | FC.LMSC.KGL.01 | Hộp lọc Học kỳ đào tạo & Ô tìm kiếm lớp học phần | Hộp chọn & Ô tìm kiếm | Chuỗi ký tự | 100 | Mặc định chọn *Học kỳ hiện hành* | Y | N | N | Đặt trên đầu màn hình `SCR-02` (`TD.01`) | |
| 2 | FC.LMSC.KGL.02 | Lưới Thẻ lớp học phần (Course Class Cards) | Lưới thẻ thông tin | Không áp dụng | Không áp dụng | Hiển thị danh sách lớp của người dùng trong kỳ | Y | Y | N | Mỗi thẻ hiển thị: Mã lớp, Tên lớp, Mã môn & Số tín chỉ, Giảng viên phụ trách, Lịch học/Phòng học, Sĩ số và nhãn các module AI | Khớp `SCR-02` |
| 3 | FC.LMSC.KGL.03 | Biểu tượng Chuông thông báo & Ngăn danh sách Thông báo nội bộ | Biểu tượng đếm số & Khung thả xuống | Số nguyên / Chuỗi ký tự | 300 | Hiển thị số lượng thông báo *Chưa đọc* màu đỏ | Y | N | N | Bấm vào để xem danh sách thông báo nội bộ, bấm từng dòng để đọc và chuyển trang (`TD.02`) | Khớp `SCR-02`, `SCR-03` |
| 4 | FC.LMSC.KGL.04 | Tiêu đề Không gian lớp học & Thanh Tab điều hướng phân hệ | Tiêu đề trang & Thanh tab điều hướng | Không áp dụng | Không áp dụng | Hiển thị trên `SCR-03` theo vai trò và trạng thái Feature Flags | Y | N | N | Các tab: `Tổng quan & Thành viên`, `Tài liệu học phần`, `Đề trắc nghiệm`, `Bài tự luận`, `Lộ trình học`, `Trợ giảng AI`, `Báo cáo` (chỉ GV) | Khớp `SCR-03` |
| 5 | FC.LMSC.KGL.05 | Bảng Danh sách thành viên & Danh mục Tài liệu học phần của lớp | Bảng dữ liệu | Không áp dụng | Không áp dụng | Hiển thị tại tab *Tổng quan & Thành viên* và tab *Tài liệu học phần* (`TD.03`) | Y | Y | N | Hiển thị thông tin Giảng viên, danh sách Sinh viên và danh sách Chương/Tài liệu học phần dùng chung | |

### 7.2. Danh sách trường dữ liệu (Data Dictionary / Fields)

| STT | Code | Tên trường dữ liệu | Thực thể nghiệp vụ | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ------------------ | ------------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 6 | FC.LMSC.KGL.06 | Mã định danh thông báo nội bộ | Thông báo nội bộ (`Notification`) | Chuỗi định danh duy nhất | 36 | Sinh tự động khi phát sinh sự kiện thông báo | Y | Y | Y | Khóa chính của bản ghi thông báo in-app | |
| 7 | FC.LMSC.KGL.07 | Mã tài khoản người nhận | Thông báo nội bộ (`Notification`) | Chuỗi định danh duy nhất | 36 | Liên kết tới thực thể Tài khoản (`UserAccount`) | Y | Y | N | Đảm bảo thông báo gửi đúng cá nhân liên quan | |
| 8 | FC.LMSC.KGL.08 | Mã lớp học phần liên quan | Thông báo nội bộ (`Notification`) | Chuỗi định danh duy nhất | 36 | Liên kết tới thực thể Lớp học phần (`CourseClass`) nếu có | N | Y | N | Phục vụ lọc và điều hướng theo lớp học phần | |
| 9 | FC.LMSC.KGL.09 | Loại thông báo nghiệp vụ | Thông báo nội bộ (`Notification`) | Chuỗi ký tự | 50 | Ví dụ: `CLASS_ASSIGNED`, `AI_JOB_DONE`, `GRADE_PUBLISHED`, `APPEAL_RESOLVED` | Y | Y | N | Phân loại biểu tượng và nhóm sự kiện thông báo | |
| 10 | FC.LMSC.KGL.10 | Tiêu đề thông báo | Thông báo nội bộ (`Notification`) | Chuỗi ký tự | 150 | Tóm tắt ngắn gọn sự kiện | Y | Y | N | Hiển thị in đậm trên danh sách chuông thông báo | |
| 11 | FC.LMSC.KGL.11 | Nội dung thông báo | Thông báo nội bộ (`Notification`) | Chuỗi ký tự | 500 | Mô tả chi tiết sự kiện nghiệp vụ | Y | Y | N | Hiển thị bên dưới tiêu đề thông báo | |
| 12 | FC.LMSC.KGL.12 | Đường dẫn điều hướng đích | Thông báo nội bộ (`Notification`) | Chuỗi ký tự | 255 | Đường dẫn nội bộ tới màn hình công việc tương ứng | Y | Y | N | Điều hướng nhanh khi người dùng bấm vào thông báo (`TD.02`) | |
| 13 | FC.LMSC.KGL.13 | Trạng thái đã đọc | Thông báo nội bộ (`Notification`) | Cờ luận lý (Đúng/Sai) | Không áp dụng | Mặc định `Sai` (*Chưa đọc*) khi mới tạo | Y | N | N | Chuyển thành `Đúng` (*Đã đọc*) khi người dùng bấm xem | Tuân thủ `BR.KGL.03` |
| 14 | FC.LMSC.KGL.14 | Thời điểm tạo thông báo | Thông báo nội bộ (`Notification`) | Ngày giờ | Không áp dụng | Giờ máy chủ khi phát sinh thông báo | Y | Y | N | Dùng để sắp xếp thông báo mới nhất lên đầu | |
| 15 | FC.LMSC.KGL.15 | Mã định danh chủ đề / chương học & Tài liệu học phần dùng chung | Chủ đề (`CourseTopic`) & Tài liệu lớp (`CourseMaterial`) | Chuỗi định danh duy nhất | 36 | Chương gắn với Môn học gốc (`Course`), dùng chung cho mọi lớp của môn, lưu tên chương và thứ tự chương; tài liệu gắn với `CourseClass`, lưu tệp tài liệu gốc | Y | Y | Y | Làm nguồn học liệu dùng chung cho `MD.QLTN`, `MD.LTHT` và `MD.TGAR` | Khớp `project-overview-erd.md` |

---

## 8. Giao diện

- **Màn hình tương ứng trên User Flow:** `SCR-02` (*Trang chủ Dashboard*) và `SCR-03` (*Không gian Lớp học chi tiết*) trong [project-overview-userflow.md](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/project-overview/srs/project-overview-userflow.md).
- **Thiết bị hỗ trợ:** Máy tính để bàn (*Desktop*), Máy tính bảng (*Tablet*) và Điện thoại di động (*Mobile*).

---

## 9. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | -------------- | --------------- | ----- |
| MD.LMSC | Bước 4, Bước 5 | Thao tác / Tự động | Giảng viên hoặc Sinh viên đã đăng nhập hợp lệ với tài khoản *Đang hoạt động*. | Người dùng xem đúng danh sách lớp học phần theo kỳ, đọc thông báo nội bộ và truy cập vào Không gian lớp học `SCR-03` với các phân hệ được phép sử dụng. | Truy cập Dashboard lớp học phần, quản lý thông báo nội bộ và điều hướng vào các phân hệ trong Không gian lớp học. |
