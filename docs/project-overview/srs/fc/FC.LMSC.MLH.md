---
type: fc-function
module: LMSC
fc_code: FC.LMSC.MLH
feature: project-overview
status: draft
updated: 2026-11-15
links:
  - docs/project-overview/srs/MD.LMSC.md
  - docs/project-overview/srs/project-overview-userflow.md
  - docs/project-overview/usecases/uc-setup-course-class.md
  - docs/project-overview/html-wireframe/scr-ad-02-modal.html
---

# FC.LMSC.MLH - Quản trị Học vụ, Lớp học phần và Cấu hình Hệ thống - Mở lớp học phần và phân công giảng viên

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------ | -------------- | -------- |
| 1 | 2026-11-15 | @pxt | Khởi tạo tài liệu đặc tả chức năng Mở lớp học phần và phân công giảng viên, đối chiếu Wireframe `SCR-AD-02-M1` |
| 2 | 2026-11-15 | @pxt | Chuẩn hóa sau rà soát 3 chuyên gia độc lập: bổ sung quy tắc bàn giao khi đổi Giảng viên phụ trách giữa kỳ, quy tắc đóng băng học vụ khi lớp chuyển sang *Đã kết thúc* và tách riêng toàn bộ 14 trường dữ liệu của `CourseClass` trong Mục 7.2 |

---

## 2. Định nghĩa

Chức năng **Mở lớp học phần và phân công giảng viên** (`FC.LMSC.MLH`) cho phép **Quản trị viên (`Admin`)** khởi tạo không gian lớp học phần mới theo từng học kỳ trên hộp thoại `SCR-AD-02-M1` (*Mở lớp học phần mới & Phân công giảng viên*), gắn lớp học với một Môn học gốc trong danh mục, phân công `01` Giảng viên phụ trách chính duy nhất (*Single Instructor Model*), thiết lập thông tin lịch học/phòng học/sĩ số tối đa và cấu hình bật/tắt 4 phân hệ AI áp dụng riêng cho lớp học đó.

Khi lớp học phần được mở thành công, hệ thống tạo không gian làm việc độc lập cho lớp (cô lập hoàn toàn tài liệu bài giảng, bài kiểm tra trắc nghiệm, bài tập tự luận, lộ trình học tập và kho tri thức Trợ giảng ảo với các lớp khác), cấp quyền phụ trách lớp cho Giảng viên được phân công, gửi thông báo nội bộ (*In-app Notification*) và ghi vết vào nhật ký kiểm toán hệ thống.

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| FC.LMSC.MLH.CB.01 | **Người dùng (Quản trị viên):** Truy cập màn hình **Quản trị Danh mục & Lớp học** (`SCR-AD-02`) và nhấn nút **+ Mở lớp học phần mới**. | Thao tác |
| FC.LMSC.MLH.CB.02 | **Hệ thống:** Kiểm tra quyền Quản trị viên và mở hộp thoại **Mở lớp học phần mới & Phân công giảng viên** (`SCR-AD-02-M1`), mặc định chọn *Học kỳ hiện hành*, tải danh sách *Môn học gốc* và danh bạ *Giảng viên* đang hoạt động, đặt *Sĩ số tối đa* mặc định là `60` và tích chọn sẵn cả 4 phân hệ AI. | Tự động |
| FC.LMSC.MLH.CB.03 | **Người dùng (Quản trị viên):** Chọn **Học kỳ đào tạo**, chọn **Môn học / Học phần trong Danh mục** (hệ thống tự động hiển thị *Khoa / Viện quản lý* tương ứng), nhập **Mã lớp học phần** (ví dụ: `IT4010-01` hoặc `148291`) và **Tên hiển thị lớp học** (ví dụ: *Lớp Mạng máy tính — Thứ 2 Kíp 2*). | Thao tác |
| FC.LMSC.MLH.CB.04 | **Người dùng (Quản trị viên):** Chọn **Giảng viên phụ trách chính** từ danh bạ giảng viên, nhập **Lịch học** (ví dụ: *Thứ 2 (Tiết 3-5)*), **Phòng học** (ví dụ: *D9-401*) và **Sĩ số tối đa** (`1` – `300`). | Thao tác |
| FC.LMSC.MLH.CB.05 | **Người dùng (Quản trị viên):** Chọn **Phương thức thêm danh sách sinh viên** (*Thêm sinh viên sau — Khởi tạo lớp trống* hoặc *Tải lên file danh sách sinh viên Excel `.xlsx`/`.csv`* kết nối với `FC.LMSC.GDS`), tích chọn/bỏ chọn các ô trong khối **Kích hoạt các Module AI cho lớp học này** (*Trợ giảng RAG Tri thức*, *Chấm Tự luận theo Rubric*, *Sinh đề thi Trắc nghiệm*, *Đánh giá Năng lực & Lộ trình*) và nhấn nút **Mở lớp học phần & Cấp phát không gian**. | Thao tác |
| FC.LMSC.MLH.CB.06 | **Hệ thống:** Kiểm tra tính hợp lệ của dữ liệu: (1) Đầy đủ các trường bắt buộc (*Học kỳ*, *Môn học*, *Mã lớp*, *Tên hiển thị*, *Giảng viên phụ trách*); (2) *Mã lớp học phần* chưa tồn tại trong cùng *Học kỳ đào tạo* (`E-LM-04`); (3) Tài khoản *Giảng viên phụ trách* mang đúng vai trò *Giảng viên* và không bị khóa, *Sĩ số tối đa* là số nguyên từ `1` đến `300` (`E-LM-05`). | Tự động |
| FC.LMSC.MLH.CB.07 | **Hệ thống:** Thực hiện trong một giao dịch nguyên tử: lưu bản ghi Lớp học phần mới ở trạng thái *Đang hoạt động* kèm cấu hình 4 cờ module AI của lớp, gắn quyền phụ trách chính cho Giảng viên (và thực hiện ghi danh sinh viên nếu Admin chọn tải tệp ngay theo `FC.LMSC.GDS`), tạo thông báo nội bộ gửi tới Giảng viên phụ trách và ghi 01 dòng vào nhật ký kiểm toán hệ thống. | Tự động |
| FC.LMSC.MLH.CB.08 | **Hệ thống:** Đóng hộp thoại `SCR-AD-02-M1`, cập nhật bảng danh sách lớp học phần trên `SCR-AD-02` và hiển thị thông báo *"Đã mở lớp học phần {Mã lớp} và phân công giảng viên thành công!"*. | Tự động |

---

## 4. Bước thay thế (Alternate Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.LMSC.MLH.TD.01 | **Quản trị viên chỉnh sửa thông tin lớp học phần, đổi giảng viên phụ trách hoặc bật/tắt cờ AI cấp lớp:** Tại `SCR-AD-02`, **Quản trị viên** nhấn nút **Chỉnh sửa lớp** trên một lớp học phần hiện có → **Hệ thống** mở hộp thoại cập nhật thông tin (*Tên hiển thị*, *Giảng viên phụ trách chính*, *Lịch học*, *Phòng học*, *Sĩ số tối đa* không nhỏ hơn số sinh viên đang học hiện tại, và *4 ô kích hoạt Module AI của lớp*) → **Quản trị viên** nhấn **Lưu thay đổi** → **Hệ thống** cập nhật trong giao dịch nguyên tử; nếu có thay đổi Giảng viên phụ trách chính thì chuyển giao toàn bộ quyền quản lý lớp và các bản nháp/hàng đợi chấm bài sang giảng viên mới, giải phóng ngay các khóa chỉnh sửa 15 phút đang giữ bởi giảng viên cũ, gửi thông báo nội bộ cho cả hai giảng viên và ghi nhật ký kiểm toán. | Tương tác | `SCR-AD-02` | Kết thúc (Làm mới `SCR-AD-02`) |
| FC.LMSC.MLH.TD.02 | **Quản trị viên đóng/lưu trữ lớp học phần khi kết thúc học kỳ:** Tại `SCR-AD-02`, **Quản trị viên** chọn thao tác **Kết thúc / Lưu trữ lớp học phần** → **Hệ thống** chuyển trạng thái lớp sang *Đã kết thúc* (cho phép các tác vụ AI đang xử lý dở dang chạy nốt, khóa mọi thao tác tạo đề mới, nộp bài mới, gửi phúc khảo mới hoặc làm bài kiểm chứng vượt cấp mới; giữ nguyên quyền xem học liệu, sổ điểm và hỏi đáp ôn tập RAG theo `BR.MLH.04`) và ghi nhật ký kiểm toán. | Tương tác | `SCR-AD-02` | Kết thúc (Làm mới `SCR-AD-02`) |
| FC.LMSC.MLH.TD.03 | **Quản trị viên hủy bỏ hộp thoại mở lớp học phần (`SCR-AD-02-M1`):** Tại `CB.03` – `CB.05`, nếu **Quản trị viên** nhấn nút **Hủy bỏ** (hoặc nút đóng `×`) → **Hệ thống** đóng hộp thoại và không tạo bản ghi lớp học phần nào. | Tương tác | CB.03 – CB.05 | Quay về `SCR-AD-02` |

---

## 5. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.LMSC.MLH.NL.01 | **Trùng Mã lớp học phần trong cùng Học kỳ đào tạo (`E-LM-04`):** Tại `CB.06`, nếu *Mã lớp học phần* nhập vào đã tồn tại trong cùng *Học kỳ đào tạo* đang chọn → **Hệ thống** từ chối lưu, đánh dấu viền đỏ tại ô *Mã lớp học phần* và hiển thị thông báo lỗi `E-LM-04`: *"Mã lớp học phần đã tồn tại trong học kỳ đang chọn. Vui lòng nhập mã lớp khác."* | Tự động | CB.06 | Giữ nguyên `SCR-AD-02-M1` |
| FC.LMSC.MLH.NL.02 | **Tài khoản giảng viên không hợp lệ/đang bị khóa hoặc Sĩ số tối đa ngoài biên (`E-LM-05`):** Tại `CB.06` (hoặc `TD.01`), nếu chưa chọn Giảng viên phụ trách, hoặc tài khoản giảng viên vừa bị khóa ở phiên khác, hoặc *Sĩ số tối đa* nhập ngoài khoảng `1` – `300` (hoặc nhỏ hơn số sinh viên hiện đang học trong lớp khi sửa tại `TD.01`) → **Hệ thống** chặn lưu và hiển thị thông báo lỗi `E-LM-05`: *"Thông tin phân công giảng viên không hợp lệ hoặc Sĩ số tối đa nằm ngoài phạm vi cho phép (1–300 và không nhỏ hơn sĩ số hiện tại)."* | Tự động | CB.06 / TD.01 | Giữ nguyên hộp thoại |
| FC.LMSC.MLH.NL.03 | **Xóa lớp học phần đã có sinh viên ghi danh hoặc đã có học liệu/bài kiểm tra (`E-LM-03`):** Nếu Quản trị viên thao tác xóa một lớp học phần đã có sinh viên hoặc dữ liệu học tập → **Hệ thống** chặn xóa theo `BR-06` của `MD.LMSC`, hiển thị lỗi `E-LM-03` và hướng dẫn chuyển sang trạng thái *Đã kết thúc*. | Tự động | `SCR-AD-02` | Giữ nguyên `SCR-AD-02` |

---

## 6. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ---------------- | -------- |
| 1 | BR.MLH.01 | **Tính duy nhất của Mã lớp theo Học kỳ và kế thừa Môn học gốc (Tham chiếu `BR-03` của `MD.LMSC`):** Mỗi lớp học phần bắt buộc liên kết với `01` Học kỳ đào tạo và `01` Môn học gốc. Tổ hợp *(Học kỳ, Mã lớp học phần)* là duy nhất trên toàn hệ thống (`E-LM-04`). Khoa/Viện quản lý trên hộp thoại mở lớp được tự động suy ra ở chế độ chỉ đọc từ Môn học gốc đã chọn. | Hệ thống |
| 2 | BR.MLH.02 | **Ràng buộc phân công Giảng viên phụ trách duy nhất và bàn giao giữa kỳ (Tham chiếu `BR-03`, `BR-04` của `MD.LMSC`):** Mỗi lớp học phần có đúng `01` Giảng viên phụ trách chính đang hoạt động. Sĩ số tối đa là số nguyên từ `1` đến `300` (mặc định `60`) và khi chỉnh sửa không được nhỏ hơn số lượng sinh viên đang học trong lớp (`E-LM-05`). Khi thay đổi Giảng viên phụ trách giữa kỳ, quyền quản lý lớp, các bản nháp đề thi và hàng đợi chấm bài tự động chuyển sang giảng viên mới; các khóa chỉnh sửa 15 phút của giảng viên cũ được giải phóng ngay, nhưng lịch sử người duyệt trên các bảng điểm đã công bố trước đó vẫn được giữ nguyên. | Hệ thống |
| 3 | BR.MLH.03 | **Cấu hình kích hoạt 4 Module AI cấp lớp học phần (Tham chiếu `BR-08`, `BR-12` của `MD.LMSC`):** Mỗi lớp học phần lưu trữ 4 cờ bật/tắt riêng cho 4 phân hệ AI (*Trợ giảng RAG*, *Chấm tự luận*, *Sinh đề trắc nghiệm*, *Lộ trình học tập*), đồng bộ với công tắc tổng trên `SCR-AD-03`. | Hệ thống |
| 4 | BR.MLH.04 | **Đóng băng học vụ khi lớp học phần chuyển sang trạng thái Đã kết thúc (Tham chiếu `BR-06` của `MD.LMSC`):** Khi lớp học phần ở trạng thái *Đã kết thúc*, hệ thống chặn phát sinh đề thi mới, bài nộp mới, yêu cầu phúc khảo mới và bài kiểm chứng lộ trình mới; các tác vụ AI đang xử lý dở dang được phép chạy hoàn tất; Giảng viên và Sinh viên vẫn được xem học liệu, sổ điểm và tra cứu hỏi đáp ôn tập trên Trợ giảng RAG. | Hệ thống |

---

## 7. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `FC.LMSC.MLH.XX` với `XX` = STT (2 chữ số). Màn hình áp dụng: `SCR-AD-02` và Modal `SCR-AD-02-M1` (*Mở lớp học phần mới & Phân công giảng viên*).

### 7.1. Danh sách thành phần giao diện (UI Controls)

| STT | Code | Tên trường / Thành phần | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ----------------------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 1 | FC.LMSC.MLH.01 | Hộp chọn Học kỳ đào tạo | Hộp chọn | Chuỗi ký tự | 100 | Mặc định chọn *Học kỳ hiện hành* (VD: `Học kỳ 2025.2`) | Y | N | N | Chọn học kỳ mở lớp học phần | Khớp `SCR-AD-02-M1` |
| 2 | FC.LMSC.MLH.02 | Ô hiển thị Khoa / Viện quản lý | Hộp chọn (Chỉ đọc) | Chuỗi ký tự | 150 | Tự động hiển thị theo Môn học gốc đã chọn | Y | Y | N | Ví dụ: *Trường Công nghệ Thông tin & TT (SoICT)* | Khớp `SCR-AD-02-M1` |
| 3 | FC.LMSC.MLH.03 | Hộp chọn Môn học / Học phần trong Danh mục | Hộp chọn | Chuỗi ký tự | 200 | Hiển thị định dạng: `{Mã môn} — {Tên môn} ({Số tín chỉ} tín chỉ)` | Y | N | N | Ví dụ: `IT4010 — Mạng máy tính (3 tín chỉ • Mã gốc: IT4010)` | Khớp `SCR-AD-02-M1` |
| 4 | FC.LMSC.MLH.04 | Ô nhập Mã lớp học phần | Ô nhập văn bản | Chuỗi ký tự | 30 | Duy nhất trong cùng Học kỳ đào tạo | Y | N | Y (theo kỳ) | Gợi ý: *"VD: 148291 hoặc IT4010-01"* | Kiểm tra `E-LM-04` |
| 5 | FC.LMSC.MLH.05 | Ô nhập Tên hiển thị lớp học | Ô nhập văn bản | Chuỗi ký tự | 150 | Không để trống | Y | N | N | Gợi ý: *"VD: Lớp Mạng máy tính — Thứ 2 Kíp 2"* | Khớp `SCR-AD-02-M1` |
| 6 | FC.LMSC.MLH.06 | Hộp chọn Giảng viên phụ trách chính | Hộp chọn | Chuỗi ký tự | 200 | Lọc các tài khoản vai trò *Giảng viên* đang hoạt động | Y | N | N | Hiển thị: `{Học hàm/Học vị & Họ tên} • {Email} ({Khoa/Viện})` | Kiểm tra `E-LM-05` |
| 7 | FC.LMSC.MLH.07 | Ô nhập Lịch học, Phòng học & Sĩ số tối đa | 2 Ô nhập văn bản & 1 Ô nhập số | Chuỗi ký tự / Số nguyên | 100 / 50 | Sĩ số tối đa mặc định `60` (từ `1` đến `300`) | Y (Sĩ số) | N | N | Ví dụ: `Thứ 2 (Tiết 3-5)`, `D9-401`, `60` | Khớp `SCR-AD-02-M1` |
| 8 | FC.LMSC.MLH.08 | Tùy chọn Phương thức thêm danh sách sinh viên | Nhóm nút chọn một (2 lựa chọn) | Chuỗi ký tự | 50 | Mặc định chọn: *Thêm sinh viên sau (Khởi tạo lớp trống)* | Y | N | N | Lựa chọn 2: *Tải lên file danh sách sinh viên Excel (.xlsx / .csv)* (`FC.LMSC.GDS`) | Khớp `SCR-AD-02-M1` |
| 9 | FC.LMSC.MLH.09 | Lưới tích chọn Kích hoạt các Module AI cho lớp học này | Lưới hộp kiểm (4 ô) | Cờ luận lý (Đúng/Sai) | Không áp dụng | Mặc định tích chọn cả 4 module | N | N | N | 4 ô: *Trợ giảng RAG Tri thức*, *Chấm Tự luận theo Rubric*, *Sinh đề thi Trắc nghiệm*, *Đánh giá Năng lực & Lộ trình* | Khớp `SCR-AD-02-M1` |
| 10 | FC.LMSC.MLH.10 | Nút Mở lớp học phần & Cấp phát không gian / Nút Hủy bỏ | Nút bấm chính & Nút bấm phụ | Không áp dụng | Không áp dụng | Nút chính kích hoạt `CB.06`; nút phụ đóng modal (`TD.03`) | N | N | N | Khóa nút tạm thời khi đang xử lý tạo lớp | Khớp `SCR-AD-02-M1` |

### 7.2. Danh sách trường dữ liệu (Data Dictionary / Fields)

| STT | Code | Tên trường dữ liệu | Thực thể nghiệp vụ | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ------------------ | ------------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 11 | FC.LMSC.MLH.11 | Mã định danh lớp học phần | Lớp học phần (`CourseClass`) | Chuỗi định danh duy nhất | 36 | Sinh tự động khi mở lớp thành công | Y | Y | Y | Khóa chính phân lập dữ liệu cho toàn bộ 4 phân hệ AI | |
| 12 | FC.LMSC.MLH.12 | Mã lớp học phần | Lớp học phần (`CourseClass`) | Chuỗi ký tự | 30 | Duy nhất trong phạm vi cùng một Học kỳ đào tạo (VD: `IT4010-01`) | Y | N | Y (theo kỳ) | Mã nghiệp vụ hiển thị trên thẻ lớp và bảng quản trị | Kiểm tra `E-LM-04` |
| 13 | FC.LMSC.MLH.13 | Tên hiển thị lớp học | Lớp học phần (`CourseClass`) | Chuỗi ký tự | 150 | Ví dụ: *Lớp Mạng máy tính — Thứ 2 Kíp 2* | Y | N | N | Tên hiển thị trên `SCR-02` và `SCR-03` | |
| 14 | FC.LMSC.MLH.14 | Mã học kỳ tham chiếu | Lớp học phần (`CourseClass`) | Chuỗi định danh duy nhất | 36 | Liên kết tới thực thể Học kỳ đào tạo (`Semester`) | Y | Y | N | Xác định kỳ học mở lớp | |
| 15 | FC.LMSC.MLH.15 | Mã môn học gốc tham chiếu | Lớp học phần (`CourseClass`) | Chuỗi định danh duy nhất | 36 | Liên kết tới thực thể Môn học gốc (`Course`) | Y | Y | N | Kế thừa số tín chỉ và Khoa/Viện quản lý | |
| 16 | FC.LMSC.MLH.16 | Mã tài khoản Giảng viên phụ trách chính | Lớp học phần (`CourseClass`) | Chuỗi định danh duy nhất | 36 | Liên kết tới tài khoản vai trò `Giảng viên` | Y | N | N | Quyết định quyền truy cập quản lý lớp trên `SCR-03` và `SCR-14` | Tuân thủ `BR.MLH.02` |
| 17 | FC.LMSC.MLH.17 | Lịch học | Lớp học phần (`CourseClass`) | Chuỗi ký tự | 100 | Ví dụ: *Thứ 2 (Tiết 3-5)* | N | N | N | Hiển thị trên thẻ lớp học phần | |
| 18 | FC.LMSC.MLH.18 | Phòng học | Lớp học phần (`CourseClass`) | Chuỗi ký tự | 50 | Ví dụ: *D9-401* | N | N | N | Hiển thị trên thẻ lớp học phần | |
| 19 | FC.LMSC.MLH.19 | Sĩ số hiện tại | Lớp học phần (`CourseClass`) | Số nguyên | Không áp dụng | Mặc định `0` khi khởi tạo lớp trống; `0 <= Sĩ số hiện tại <= Sĩ số tối đa` | Y | Y | N | Tự động tăng/giảm theo số lượng sinh viên có trạng thái *Đang học* | |
| 20 | FC.LMSC.MLH.20 | Sĩ số tối đa | Lớp học phần (`CourseClass`) | Số nguyên | Không áp dụng | Mặc định `60`; nằm trong khoảng từ `1` đến `300` | Y | N | N | Dùng để kiểm soát trần ghi danh sinh viên tại `FC.LMSC.GDS` | Kiểm tra `E-LM-05` |
| 21 | FC.LMSC.MLH.21 | Cờ bật Trợ giảng RAG cấp lớp | Lớp học phần (`CourseClass`) | Cờ luận lý (Đúng/Sai) | Không áp dụng | Mặc định `Đúng` khi mở lớp | Y | N | N | Kết hợp với công tắc `FLAG_AI_TUTOR_RAG` toàn trường | Tuân thủ `BR.MLH.03` |
| 22 | FC.LMSC.MLH.22 | Cờ bật Chấm tự luận AI cấp lớp | Lớp học phần (`CourseClass`) | Cờ luận lý (Đúng/Sai) | Không áp dụng | Mặc định `Đúng` khi mở lớp | Y | N | N | Kết hợp với công tắc `FLAG_AI_ESSAY_GRADING` toàn trường | Tuân thủ `BR.MLH.03` |
| 23 | FC.LMSC.MLH.23 | Cờ bật Sinh đề trắc nghiệm AI cấp lớp | Lớp học phần (`CourseClass`) | Cờ luận lý (Đúng/Sai) | Không áp dụng | Mặc định `Đúng` khi mở lớp | Y | N | N | Kết hợp với công tắc `FLAG_AI_QUIZ_GEN` toàn trường | Tuân thủ `BR.MLH.03` |
| 24 | FC.LMSC.MLH.24 | Cờ bật Lộ trình học tập AI cấp lớp | Lớp học phần (`CourseClass`) | Cờ luận lý (Đúng/Sai) | Không áp dụng | Mặc định `Đúng` khi mở lớp | Y | N | N | Kết hợp với công tắc `FLAG_AI_LEARNING_PATH` toàn trường | Tuân thủ `BR.MLH.03` |
| 25 | FC.LMSC.MLH.25 | Trạng thái lớp học phần | Lớp học phần (`CourseClass`) | Chuỗi ký tự | 30 | `Đang hoạt động`, `Đã kết thúc` | Y | N | N | Mặc định `Đang hoạt động` khi mở mới | Tuân thủ `BR.MLH.04` |

---

## 8. Giao diện

- **Màn hình tương ứng trên User Flow & Wireframe:** `SCR-AD-02` (*Quản trị Danh mục & Lớp học*) và Modal `SCR-AD-02-M1` tại [scr-ad-02-modal.html](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/project-overview/html-wireframe/scr-ad-02-modal.html).
- **Thiết bị hỗ trợ:** Máy tính để bàn (*Desktop*) và Máy tính bảng (*Tablet*) dành cho Quản trị viên.

---

## 9. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | -------------- | --------------- | ----- |
| MD.LMSC | Bước 2 | Thao tác / Tự động | Danh mục Học kỳ, Môn học gốc và tài khoản Giảng viên đã tồn tại trên hệ thống. | Lớp học phần mới được khởi tạo kèm cấu hình 4 module AI, gán quyền cho Giảng viên phụ trách, gửi thông báo nội bộ và ghi nhật ký kiểm toán. | Quản trị viên mở lớp học phần mới và phân công giảng viên phụ trách trên `SCR-AD-02-M1`. |
