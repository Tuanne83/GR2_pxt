---
type: fc-function
module: LMSC
fc_code: FC.LMSC.DMH
feature: project-overview
status: draft
updated: 2026-11-15
links:
  - docs/project-overview/srs/MD.LMSC.md
  - docs/project-overview/srs/project-overview-userflow.md
  - docs/project-overview/usecases/uc-setup-course-class.md
  - docs/project-overview/html-wireframe/scr-ad-02-modal.html
---

# FC.LMSC.DMH - Quản trị Học vụ, Lớp học phần và Cấu hình Hệ thống - Quản lý danh mục Học kỳ, Khoa/Viện và Môn học

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------ | -------------- | -------- |
| 1 | 2026-11-15 | @pxt | Khởi tạo tài liệu đặc tả chức năng Quản lý danh mục Học kỳ, Khoa/Viện và Môn học |
| 2 | 2026-11-15 | @pxt | Chuẩn hóa sau rà soát 3 chuyên gia độc lập: bổ sung bước quản lý Khoa/Viện, tách riêng từng trường dữ liệu của `Department`, `Semester`, `Course` trong Mục 7.2 và chuẩn hóa thuật ngữ dữ liệu tiếng Việt |

---

## 2. Định nghĩa

Chức năng **Quản lý danh mục Học kỳ, Khoa/Viện và Môn học** (`FC.LMSC.DMH`) cho phép **Quản trị viên (`Admin`)** thiết lập và duy trì bộ dữ liệu danh mục học vụ nền tảng trên màn hình `SCR-AD-02`, bao gồm: (1) Danh mục **Khoa / Viện quản lý** (mã Khoa/Viện, tên Khoa/Viện); (2) Danh mục **Học kỳ đào tạo** (mã học kỳ `2025.1`, `2025.2`, tên học kỳ, ngày bắt đầu, ngày kết thúc, cờ học kỳ hiện hành); và (3) Danh mục **Môn học / Học phần gốc** (mã học phần `IT4010`, tên học phần, số tín chỉ, mô tả đề cương tóm tắt và Khoa/Viện quản lý).

Bộ danh mục này là điều kiện tiên quyết để Quản trị viên gán đơn vị công tác cho tài khoản (`FC.AUTH.CPT`) và mở các Lớp học phần (`FC.LMSC.MLH`) theo từng kỳ học. Hệ thống đảm bảo tính duy nhất của Mã Khoa/Viện, Mã học kỳ và Mã môn học gốc, đảm bảo tại mọi thời điểm chỉ có duy nhất `01` Học kỳ được đánh dấu là *Học kỳ hiện hành* và bảo vệ toàn vẹn tham chiếu bằng cách chặn xóa các danh mục đã có lớp học phần hoặc tài khoản liên kết.

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| FC.LMSC.DMH.CB.01 | **Người dùng (Quản trị viên):** Truy cập màn hình **Quản trị Danh mục & Lớp học** (`SCR-AD-02`) và chọn khu vực quản lý **Danh mục Học kỳ, Khoa/Viện & Môn học gốc**. | Thao tác |
| FC.LMSC.DMH.CB.02 | **Hệ thống:** Kiểm tra quyền Quản trị viên và hiển thị danh sách các **Học kỳ đào tạo** (đánh dấu nổi bật *Học kỳ hiện hành*), danh mục **Khoa / Viện** và bảng danh mục các **Môn học / Học phần gốc** hiện có trên hệ thống. | Tự động |
| FC.LMSC.DMH.CB.03 | **Người dùng (Quản trị viên):** Nhấn nút **+ Thêm Học kỳ mới**, nhập **Mã học kỳ** (ví dụ: `2025.2`), **Tên hiển thị học kỳ** (ví dụ: *Học kỳ 2 năm học 2025-2026*), chọn **Ngày bắt đầu**, **Ngày kết thúc**, tùy chọn tích **Đặt làm Học kỳ hiện hành** và nhấn **Lưu học kỳ**. | Thao tác |
| FC.LMSC.DMH.CB.04 | **Hệ thống:** Kiểm tra tính hợp lệ của dữ liệu học kỳ: (1) Mã học kỳ chưa từng tồn tại (`E-LM-01`); (2) Ngày kết thúc lớn hơn Ngày bắt đầu (`E-LM-02`). Nếu hợp lệ, hệ thống thực hiện trong một giao dịch nguyên tử: lưu bản ghi Học kỳ mới (nếu tích chọn *Đặt làm Học kỳ hiện hành* thì tự động gỡ cờ hiện hành của học kỳ trước đó) và ghi vết vào nhật ký kiểm toán. | Tự động |
| FC.LMSC.DMH.CB.05 | **Người dùng (Quản trị viên):** Nhấn nút **+ Thêm Môn học mới** vào danh mục đào tạo, nhập **Mã môn học / Mã học phần gốc** (ví dụ: `IT4010`), **Tên môn học** (ví dụ: *Mạng máy tính*), **Số tín chỉ** (`1` – `10`), chọn **Khoa / Viện quản lý**, nhập **Mô tả đề cương tóm tắt** (tùy chọn) và nhấn **Lưu môn học**. | Thao tác |
| FC.LMSC.DMH.CB.06 | **Hệ thống:** Kiểm tra Mã môn học chưa bị trùng (`E-LM-01`) và Số tín chỉ là số nguyên từ `1` đến `10` (`E-LM-02`), sau đó lưu bản ghi Môn học gốc mới, ghi nhật ký kiểm toán và làm mới danh sách trên `SCR-AD-02`. | Tự động |

---

## 4. Bước thay thế (Alternate Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.LMSC.DMH.TD.01 | **Quản trị viên thêm mới hoặc chỉnh sửa thông tin Khoa/Viện, Học kỳ hoặc Môn học gốc:** Tại `CB.02`, **Quản trị viên** nhấn nút **+ Thêm Khoa/Viện** (nhập *Mã Khoa/Viện* như `SOICT`, *Tên Khoa/Viện* như *Trường Công nghệ Thông tin và Truyền thông*) hoặc nhấn **Chỉnh sửa** trên một dòng Học kỳ / Khoa-Viện / Môn học, cập nhật thông tin rồi bấm **Lưu thay đổi** → **Hệ thống** kiểm tra điều kiện hợp lệ tương ứng tại `CB.04` / `CB.06`, cập nhật dữ liệu trong giao dịch nguyên tử và ghi nhật ký kiểm toán. | Tương tác | CB.02 | Kết thúc (Làm mới `SCR-AD-02`) |
| FC.LMSC.DMH.TD.02 | **Quản trị viên xóa một Học kỳ, Khoa/Viện hoặc Môn học gốc vừa tạo nhầm (chưa có dữ liệu tham chiếu):** Tại `CB.02`, **Quản trị viên** nhấn nút **Xóa** trên một danh mục chưa từng phát sinh lớp học phần hay tài khoản trực thuộc và xác nhận trên hộp thoại → **Hệ thống** kiểm tra số lượng bản ghi tham chiếu bằng `0`, xóa bản ghi danh mục và ghi nhật ký kiểm toán. | Tương tác | CB.02 | Kết thúc (Làm mới `SCR-AD-02`) |
| FC.LMSC.DMH.TD.03 | **Quản trị viên tìm kiếm và lọc danh mục Môn học theo Khoa/Viện:** Tại `CB.02`, **Quản trị viên** nhập từ khóa mã môn/tên môn hoặc chọn lọc theo *Khoa / Viện quản lý* → **Hệ thống** lọc và hiển thị ngay các môn học tương ứng. | Tương tác | CB.02 | CB.02 |

---

## 5. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.LMSC.DMH.NL.01 | **Trùng Mã học kỳ, Mã Khoa/Viện hoặc trùng Mã môn học gốc (`E-LM-01`):** Tại `CB.04`, `CB.06` hoặc `TD.01`, nếu Mã học kỳ, Mã Khoa/Viện hoặc Mã môn học nhập vào đã tồn tại trên hệ thống (không phân biệt chữ hoa/thường) → **Hệ thống** chặn lưu, viền đỏ ô mã và hiển thị thông báo lỗi `E-LM-01`: *"Mã danh mục (Học kỳ / Khoa-Viện / Môn học) đã tồn tại trong hệ thống. Vui lòng nhập mã khác."* | Tự động | CB.04 / CB.06 / TD.01 | Giữ nguyên hộp thoại |
| FC.LMSC.DMH.NL.02 | **Ngày kết thúc học kỳ không lớn hơn ngày bắt đầu hoặc Số tín chỉ ngoài biên 1–10 (`E-LM-02`):** Tại `CB.04` hoặc `CB.06`, nếu *Ngày kết thúc* $\le$ *Ngày bắt đầu* hoặc *Số tín chỉ* không phải số nguyên trong khoảng từ `1` đến `10` → **Hệ thống** từ chối lưu và hiển thị thông báo lỗi `E-LM-02`: *"Thông tin không hợp lệ: Ngày kết thúc học kỳ phải sau ngày bắt đầu và Số tín chỉ môn học phải là số nguyên từ 1 đến 10."* | Tự động | CB.04 / CB.06 | Giữ nguyên hộp thoại |
| FC.LMSC.DMH.NL.03 | **Xóa Học kỳ, Khoa/Viện hoặc Môn học gốc đã có lớp học phần hoặc dữ liệu tham chiếu (`E-LM-03`):** Tại `TD.02`, nếu Học kỳ, Khoa/Viện hoặc Môn học được chọn xóa đã có lớp học phần hoặc tài khoản liên kết → **Hệ thống** chặn thao tác xóa và hiển thị thông báo lỗi `E-LM-03`: *"Không thể xóa danh mục đã có lớp học phần hoặc dữ liệu tham chiếu trên hệ thống."* | Tự động | TD.02 | Giữ nguyên `SCR-AD-02` |

---

## 6. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ---------------- | -------- |
| 1 | BR.DMH.01 | **Tính duy nhất và chuẩn hóa mã danh mục học vụ (Tham chiếu `BR-01` của `MD.LMSC`):** Mã học kỳ, Mã Khoa/Viện và Mã môn học gốc được chuẩn hóa viết hoa, cắt khoảng trắng hai đầu và bắt buộc duy nhất trên toàn hệ thống (`E-LM-01`). Khoảng thời gian học kỳ phải thỏa mãn `Ngày kết thúc > Ngày bắt đầu` và số tín chỉ môn học nằm trong đoạn `[1, 10]` (`E-LM-02`). | Hệ thống |
| 2 | BR.DMH.02 | **Quy tắc Học kỳ hiện hành duy nhất (Tham chiếu `BR-02` của `MD.LMSC`):** Tại mọi thời điểm chỉ có tối đa `01` Học kỳ mang cờ *Học kỳ hiện hành*. Việc bật cờ hiện hành cho một học kỳ mới sẽ tự động tắt cờ hiện hành của học kỳ cũ trong cùng một giao dịch nguyên tử. | Hệ thống |
| 3 | BR.DMH.03 | **Bảo toàn tham chiếu danh mục khi đã mở lớp học phần (Tham chiếu `BR-02`, `BR-12` của `MD.LMSC`):** Hệ thống tuyệt đối không cho phép xóa cứng Học kỳ, Khoa/Viện hoặc Môn học gốc đã phát sinh dữ liệu tham chiếu (`E-LM-03`), đồng thời không cho phép sửa đổi Mã môn học gốc sau khi đã có lớp học phần kế thừa. | Hệ thống |

---

## 7. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `FC.LMSC.DMH.XX` với `XX` = STT (2 chữ số). Màn hình áp dụng: `SCR-AD-02` (*Quản trị Danh mục & Lớp học*).

### 7.1. Danh sách thành phần giao diện (UI Controls)

| STT | Code | Tên trường / Thành phần | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ----------------------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 1 | FC.LMSC.DMH.01 | Bảng danh mục Học kỳ & Nút + Thêm Học kỳ mới | Bảng dữ liệu & Nút bấm | Không áp dụng | Không áp dụng | Sắp xếp theo ngày bắt đầu giảm dần | Y | Y | N | Hiển thị: `Mã học kỳ`, `Tên hiển thị`, `Ngày bắt đầu`, `Ngày kết thúc`, `Trạng thái (Hiện hành / Sắp tới / Đã kết thúc)`, `Thao tác` | |
| 2 | FC.LMSC.DMH.02 | Ô nhập Mã học kỳ & Tên hiển thị học kỳ | Ô nhập văn bản (2 ô) | Chuỗi ký tự | 20 / 100 | Mã học kỳ duy nhất (VD: `2025.2`) | Y | N | Y (Mã) | Nằm trên hộp thoại Thêm/Sửa Học kỳ (`CB.03`) | Kiểm tra `E-LM-01` |
| 3 | FC.LMSC.DMH.03 | Ô chọn Ngày bắt đầu & Ngày kết thúc học kỳ | Ô chọn ngày (2 ô) | Ngày | Không áp dụng | `Ngày kết thúc > Ngày bắt đầu` | Y | N | N | Định dạng hiển thị `DD/MM/YYYY` | Kiểm tra `E-LM-02` |
| 4 | FC.LMSC.DMH.04 | Công tắc Đặt làm Học kỳ hiện hành | Công tắc bật/tắt | Cờ luận lý (Đúng/Sai) | Không áp dụng | Mặc định `Sai` khi tạo mới | N | N | N | Nếu bật, học kỳ này trở thành bộ lọc mặc định trên `SCR-02` | Tuân thủ `BR.DMH.02` |
| 5 | FC.LMSC.DMH.05 | Bảng danh mục Khoa/Viện & Môn học gốc kèm Nút + Thêm mới | Bảng dữ liệu & Nút bấm | Không áp dụng | Không áp dụng | Hỗ trợ tìm kiếm theo mã/tên môn và lọc theo Khoa/Viện | Y | Y | N | Hiển thị: `Mã học phần`, `Tên môn học`, `Số tín chỉ`, `Khoa / Viện quản lý`, `Mô tả tóm tắt`, `Thao tác` | |
| 6 | FC.LMSC.DMH.06 | Các ô nhập thông tin Môn học gốc & Khoa/Viện quản lý | Ô nhập văn bản, Ô nhập số & Hộp chọn | Chuỗi ký tự / Số nguyên | 20 / 150 / 500 | Số tín chỉ nguyên từ `1` đến `10` | Y | N | Y (Mã) | Nằm trên hộp thoại Thêm/Sửa Môn học gốc (`CB.05`) và Khoa/Viện (`TD.01`) | Kiểm tra `E-LM-01`, `E-LM-02` |

### 7.2. Danh sách trường dữ liệu (Data Dictionary / Fields)

| STT | Code | Tên trường dữ liệu | Thực thể nghiệp vụ | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ------------------ | ------------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 7 | FC.LMSC.DMH.07 | Mã định danh Khoa/Viện | Khoa / Viện (`Department`) | Chuỗi định danh duy nhất | 36 | Sinh tự động khi tạo mới | Y | Y | Y | Khóa chính của thực thể Khoa / Viện đào tạo | |
| 8 | FC.LMSC.DMH.08 | Mã Khoa/Viện | Khoa / Viện (`Department`) | Chuỗi ký tự | 20 | Mã viết tắt duy nhất (VD: `SOICT`, `SEEE`, `FAMI`) | Y | N | Y | Chuẩn hóa in hoa không dấu cách | Kiểm tra `E-LM-01` |
| 9 | FC.LMSC.DMH.09 | Tên Khoa/Viện | Khoa / Viện (`Department`) | Chuỗi ký tự | 150 | Tên đầy đủ của Khoa/Viện/Trường trực thuộc | Y | N | N | Ví dụ: *Trường Công nghệ Thông tin và Truyền thông* | |
| 10 | FC.LMSC.DMH.10 | Mã định danh học kỳ | Học kỳ đào tạo (`Semester`) | Chuỗi định danh duy nhất | 36 | Sinh tự động khi tạo mới | Y | Y | Y | Khóa chính của thực thể Học kỳ | |
| 11 | FC.LMSC.DMH.11 | Mã học kỳ | Học kỳ đào tạo (`Semester`) | Chuỗi ký tự | 20 | Mã duy nhất (VD: `2025.1`, `2025.2`) | Y | N | Y | Dùng để phân loại lớp học phần theo kỳ | Kiểm tra `E-LM-01` |
| 12 | FC.LMSC.DMH.12 | Tên học kỳ | Học kỳ đào tạo (`Semester`) | Chuỗi ký tự | 100 | Ví dụ: *Học kỳ 2 năm học 2025-2026* | Y | N | N | Hiển thị trên bộ lọc học kỳ toàn hệ thống | |
| 13 | FC.LMSC.DMH.13 | Ngày bắt đầu học kỳ | Học kỳ đào tạo (`Semester`) | Ngày | Không áp dụng | Nhỏ hơn Ngày kết thúc học kỳ | Y | N | N | Mốc bắt đầu kỳ học | Kiểm tra `E-LM-02` |
| 14 | FC.LMSC.DMH.14 | Ngày kết thúc học kỳ | Học kỳ đào tạo (`Semester`) | Ngày | Không áp dụng | Lớn hơn Ngày bắt đầu học kỳ | Y | N | N | Mốc kết thúc kỳ học | Kiểm tra `E-LM-02` |
| 15 | FC.LMSC.DMH.15 | Cờ học kỳ hiện hành | Học kỳ đào tạo (`Semester`) | Cờ luận lý (Đúng/Sai) | Không áp dụng | Toàn hệ thống chỉ 01 bản ghi mang giá trị `Đúng` | Y | N | N | Xác định học kỳ mặc định trên Dashboard `SCR-02` | Tuân thủ `BR.DMH.02` |
| 16 | FC.LMSC.DMH.16 | Mã định danh môn học gốc | Môn học gốc (`Course`) | Chuỗi định danh duy nhất | 36 | Sinh tự động khi tạo mới | Y | Y | Y | Khóa chính của thực thể Môn học trong danh mục | |
| 17 | FC.LMSC.DMH.17 | Mã học phần gốc | Môn học gốc (`Course`) | Chuỗi ký tự | 20 | Mã học phần duy nhất (VD: `IT4010`, `IT3080`, `IT4440`) | Y | N | Y | Không cho phép sửa sau khi đã mở lớp học phần | Kiểm tra `E-LM-01` |
| 18 | FC.LMSC.DMH.18 | Tên môn học | Môn học gốc (`Course`) | Chuỗi ký tự | 150 | Ví dụ: *Mạng máy tính*, *Cơ sở dữ liệu* | Y | N | N | Kế thừa xuống các lớp học phần mở trong kỳ | |
| 19 | FC.LMSC.DMH.19 | Số tín chỉ | Môn học gốc (`Course`) | Số nguyên | Không áp dụng | Số nguyên từ `1` đến `10` | Y | N | N | Thời lượng tín chỉ học thuật của môn học | Kiểm tra `E-LM-02` |
| 20 | FC.LMSC.DMH.20 | Mô tả đề cương tóm tắt | Môn học gốc (`Course`) | Chuỗi ký tự | 1000 | Tùy chọn nhập tóm tắt mục tiêu và nội dung môn học | N | N | N | Hiển thị trong phần giới thiệu môn học | |
| 21 | FC.LMSC.DMH.21 | Mã Khoa/Viện quản lý | Môn học gốc (`Course`) | Chuỗi định danh duy nhất | 36 | Liên kết tới thực thể Khoa / Viện (`Department`) | Y | N | N | Xác định đơn vị chuyên môn quản lý học phần | Khớp `SCR-AD-02-M1` |

---

## 8. Giao diện

- **Màn hình tương ứng trên User Flow & Wireframe:** `SCR-AD-02` (*Quản trị Danh mục & Lớp học*) và dữ liệu tham chiếu trên `SCR-AD-02-M1` ([scr-ad-02-modal.html](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/project-overview/html-wireframe/scr-ad-02-modal.html)).
- **Thiết bị hỗ trợ:** Máy tính để bàn (*Desktop*) và Máy tính bảng (*Tablet*) dành cho Quản trị viên.

---

## 9. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | -------------- | --------------- | ----- |
| MD.LMSC | Bước 1 | Thao tác / Tự động | Quản trị viên đã đăng nhập hợp lệ vào hệ thống. | Danh mục Học kỳ đào tạo, Khoa/Viện và Môn học gốc được lưu trữ hợp lệ, sẵn sàng để mở lớp học phần. | Quản trị viên thiết lập và quản lý danh mục Học kỳ, Khoa/Viện và Môn học gốc trên `SCR-AD-02`. |
