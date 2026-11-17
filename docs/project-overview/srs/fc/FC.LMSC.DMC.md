---
type: fc-function
module: LMSC
fc_code: FC.LMSC.DMC
feature: project-overview
status: draft
updated: 2026-11-15
links:
  - docs/project-overview/srs/MD.LMSC.md
  - docs/project-overview/srs/project-overview-erd.md
  - docs/project-overview/srs/fc/FC.LMSC.KGL.md
---

# FC.LMSC.DMC - Quản trị Học vụ, Lớp học phần và Cấu hình Hệ thống - Quản lý danh mục chương môn học

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------ | -------------- | -------- |
| 1 | 2026-11-15 | @pxt | Khởi tạo tài liệu đặc tả chức năng Quản lý danh mục chương môn học |

---

## 2. Định nghĩa

Chức năng **Quản lý danh mục chương môn học** (`FC.LMSC.DMC`) cho phép **Giảng viên** đang phụ trách ít nhất một lớp học phần đang hoạt động của một môn học thêm, sửa, sắp xếp thứ tự, ẩn hoặc xóa các chương/chủ đề của môn đó. Danh mục chương gắn với **Môn học gốc** (`Course`), không gắn với từng lớp, nên mọi lớp học phần của cùng một môn dùng chung một danh mục.

Danh mục chương là nguồn phân loại dùng chung cho các phân hệ AI: câu hỏi trong ngân hàng trắc nghiệm (`MD.QLTN`) được gắn nhãn chương, mỗi chặng tuần của lộ trình học tập (`MD.LTHT`) ứng với một chương, câu hỏi gửi Trợ giảng ảo (`MD.TGAR`) được phân loại theo chương để thống kê, và tài liệu học phần (`FC.LMSC.TLH`) có thể gắn chương liên quan. Chương đã được các dữ liệu này tham chiếu chỉ được ẩn, không được xóa, để không làm mất nhãn của dữ liệu cũ.

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| FC.LMSC.DMC.CB.01 | **Người dùng (Giảng viên):** Tại Không gian lớp học `SCR-03`, mở tab **Tài liệu học phần** và chọn khu vực **Danh mục chương của môn**. | Thao tác |
| FC.LMSC.DMC.CB.02 | **Hệ thống:** Kiểm tra giảng viên đang phụ trách ít nhất `01` lớp học phần ở trạng thái *Đang hoạt động* của môn học này; hiển thị danh sách chương hiện có theo thứ tự (gồm cả chương đang ẩn, được làm mờ) cùng các nút thao tác. | Tự động |
| FC.LMSC.DMC.CB.03 | **Người dùng (Giảng viên):** Nhấn **+ Thêm chương**, nhập *Mã chương* và *Tên chương*. | Thao tác |
| FC.LMSC.DMC.CB.04 | **Hệ thống:** Kiểm tra mã chương không trống, tối đa `10` ký tự, chưa trùng với chương khác của cùng môn; tên chương từ `1` đến `150` ký tự; môn học chưa đạt trần `50` chương. | Tự động |
| FC.LMSC.DMC.CB.05 | **Hệ thống:** Lưu chương mới vào cuối danh mục ở trạng thái *Đang dùng*, ghi nhận giảng viên thực hiện, ghi `01` dòng nhật ký kiểm toán và làm mới danh sách. | Tự động |
| FC.LMSC.DMC.CB.06 | **Hệ thống:** Hiển thị thông báo *"Đã thêm chương {Mã chương} vào danh mục môn {Mã môn}."*; chương mới lập tức chọn được trong ngân hàng câu hỏi, lộ trình học tập và tài liệu của mọi lớp thuộc môn. | Tự động |

---

## 4. Bước thay thế (Alternate Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.LMSC.DMC.TD.01 | **Giảng viên sửa tên hoặc mã chương:** Tại `CB.02`, **Giảng viên** nhấn **Sửa** trên một chương, cập nhật mã hoặc tên và lưu → **Hệ thống** kiểm tra như `CB.04` (bỏ qua kiểm tra trần số chương), lưu thay đổi, ghi nhật ký kiểm toán. Mọi câu hỏi, chặng lộ trình và tài liệu đang gắn chương này tự hiển thị tên mới vì tham chiếu theo định danh chương. | Tương tác | CB.02 | Kết thúc (Làm mới danh sách) |
| FC.LMSC.DMC.TD.02 | **Giảng viên sắp xếp lại thứ tự chương:** Tại `CB.02`, **Giảng viên** kéo-thả một chương sang vị trí mới → **Hệ thống** cập nhật lại thứ tự của toàn bộ chương trong môn trong một giao dịch và ghi nhật ký kiểm toán. | Tương tác | CB.02 | Kết thúc (Làm mới danh sách) |
| FC.LMSC.DMC.TD.03 | **Giảng viên ẩn hoặc hiện lại một chương:** Tại `CB.02`, **Giảng viên** nhấn **Ẩn** (hoặc **Hiện lại**) → **Hệ thống** chuyển trạng thái chương sang *Đã ẩn* (hoặc *Đang dùng*). Chương *Đã ẩn* không còn xuất hiện trong danh sách chọn khi tạo câu hỏi, sinh lộ trình hay gắn tài liệu mới; dữ liệu cũ đã gắn chương vẫn giữ nguyên nhãn. | Tương tác | CB.02 | Kết thúc (Làm mới danh sách) |
| FC.LMSC.DMC.TD.04 | **Giảng viên xóa một chương chưa được sử dụng:** Tại `CB.02`, **Giảng viên** nhấn **Xóa** và xác nhận → **Hệ thống** kiểm tra chương chưa được câu hỏi, chặng lộ trình, tài liệu hoặc câu hỏi Trợ giảng nào tham chiếu, xóa chương, dồn lại thứ tự các chương sau và ghi nhật ký kiểm toán. | Tương tác | CB.02 | Kết thúc (Làm mới danh sách) |

---

## 5. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.LMSC.DMC.NL.01 | **Giảng viên không được phân công dạy môn (`E-LM-12`):** Tại `CB.02`, nếu giảng viên không phụ trách lớp học phần *Đang hoạt động* nào của môn (kể cả khi chỉ còn lớp *Đã kết thúc*) → **Hệ thống** hiển thị danh mục ở chế độ chỉ xem, ẩn mọi nút thao tác; nếu gửi yêu cầu sửa trực tiếp thì từ chối với thông báo `E-LM-12`: *"Bạn không được phân công giảng dạy lớp học phần đang hoạt động nào của môn học này nên không thể sửa danh mục chương."* | Tự động | CB.02 | Chế độ chỉ xem |
| FC.LMSC.DMC.NL.02 | **Mã chương trùng hoặc dữ liệu chương không hợp lệ (`E-LM-11`):** Tại `CB.04` hoặc `TD.01`, nếu mã chương trùng với chương khác của cùng môn, mã trống hoặc dài quá `10` ký tự, tên ngoài khoảng `1`–`150` ký tự → **Hệ thống** từ chối lưu, giữ hộp nhập và hiển thị `E-LM-11`: *"Mã chương đã tồn tại trong môn học hoặc thông tin chương không hợp lệ (mã tối đa 10 ký tự, tên từ 1 đến 150 ký tự)."* | Tự động | CB.04 / TD.01 | Giữ hộp nhập |
| FC.LMSC.DMC.NL.03 | **Môn học đã đạt trần 50 chương:** Tại `CB.04`, nếu môn đã có `50` chương (tính cả chương *Đã ẩn*) → **Hệ thống** vô hiệu hóa nút **+ Thêm chương** và hiển thị lời nhắc *"Môn học đã đạt tối đa 50 chương. Vui lòng gộp hoặc xóa chương không dùng."* | Tự động | CB.04 | Giữ màn hình |
| FC.LMSC.DMC.NL.04 | **Xóa chương đã được sử dụng (`E-LM-03`):** Tại `TD.04`, nếu chương đã có câu hỏi, chặng lộ trình, tài liệu hoặc câu hỏi Trợ giảng tham chiếu → **Hệ thống** chặn xóa, hiển thị `E-LM-03` *"Không thể xóa danh mục hoặc lớp học phần đã có dữ liệu phát sinh."* kèm gợi ý dùng thao tác **Ẩn** (`TD.03`). | Tự động | TD.04 | Giữ màn hình |
| FC.LMSC.DMC.NL.05 | **Lớp học phần của giảng viên đã kết thúc:** Nếu giảng viên mở `SCR-03` từ một lớp ở trạng thái *Đã kết thúc* và không còn lớp *Đang hoạt động* nào của môn → **Hệ thống** chỉ cho xem danh mục như `NL.01`. | Tự động | CB.02 | Chế độ chỉ xem |

---

## 6. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ---------------- | -------- |
| 1 | BR.DMC.01 | **Phạm vi và quyền sửa danh mục chương (Tham chiếu `BR-13` của `MD.LMSC`):** Danh mục chương thuộc Môn học gốc, dùng chung cho mọi lớp học phần của môn. Chỉ giảng viên đang phụ trách ít nhất `01` lớp học phần *Đang hoạt động* của môn mới được thêm, sửa, sắp xếp, ẩn hoặc xóa chương (`E-LM-12`); Quản trị viên, sinh viên và giảng viên khác chỉ xem. Nhiều giảng viên cùng dạy môn không bị khóa lẫn nhau: thay đổi lưu sau có hiệu lực và mọi thay đổi đều ghi nhật ký kiểm toán. | Hệ thống |
| 2 | BR.DMC.02 | **Ràng buộc dữ liệu chương:** Mã chương tối đa `10` ký tự, duy nhất trong phạm vi một môn (`E-LM-11`); tên chương từ `1` đến `150` ký tự; mỗi môn tối đa `50` chương (tính cả chương đã ẩn). | Hệ thống |
| 3 | BR.DMC.03 | **Ẩn thay vì xóa khi chương đã được dùng (Tham chiếu `BR-02`, `BR-06` của `MD.LMSC`):** Chương chỉ được xóa khi chưa có câu hỏi, chặng lộ trình, tài liệu hoặc câu hỏi Trợ giảng nào tham chiếu (`E-LM-03`). Chương đã được dùng chỉ được chuyển sang *Đã ẩn*: không chọn được cho dữ liệu mới, dữ liệu cũ giữ nguyên nhãn chương. | Hệ thống |

---

## 7. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `FC.LMSC.DMC.XX` với `XX` = STT (2 chữ số). Màn hình áp dụng: tab **Tài liệu học phần** trên `SCR-03` (*Không gian lớp học chi tiết*).

### 7.1. Danh sách thành phần giao diện (UI Controls)

| STT | Code | Tên trường / Thành phần | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ----------------------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 1 | FC.LMSC.DMC.01 | Danh sách chương của môn | Danh sách kéo-thả | Không áp dụng | Không áp dụng | Sắp xếp theo thứ tự chương; chương *Đã ẩn* hiển thị mờ kèm nhãn | Y | N | N | Mỗi dòng hiển thị: `Thứ tự`, `Mã chương`, `Tên chương`, `Số câu hỏi / chặng lộ trình / tài liệu đang gắn`, `Trạng thái`, `Thao tác` | Kéo-thả kích hoạt `TD.02` |
| 2 | FC.LMSC.DMC.02 | Nút + Thêm chương | Nút bấm | Không áp dụng | Không áp dụng | Vô hiệu hóa khi môn đã đủ `50` chương hoặc giảng viên không có quyền sửa | N | N | N | Mở hộp nhập chương mới (`CB.03`) | Kiểm tra `NL.01`, `NL.03` |
| 3 | FC.LMSC.DMC.03 | Ô nhập Mã chương | Ô nhập văn bản | Chuỗi ký tự | 10 | Gợi ý: *"VD: C4"* | Y | N | Y (trong môn) | Duy nhất trong phạm vi môn học | Kiểm tra `E-LM-11` |
| 4 | FC.LMSC.DMC.04 | Ô nhập Tên chương | Ô nhập văn bản | Chuỗi ký tự | 150 | Gợi ý: *"VD: Cây AVL và phép xoay"* | Y | N | N | Từ `1` đến `150` ký tự | Kiểm tra `E-LM-11` |
| 5 | FC.LMSC.DMC.05 | Nút Sửa / Ẩn – Hiện lại / Xóa trên từng chương | Nhóm nút thao tác | Không áp dụng | Không áp dụng | Nút *Xóa* chỉ khả dụng khi chương chưa được tham chiếu | N | N | N | Kích hoạt `TD.01`, `TD.03`, `TD.04` | Kiểm tra `E-LM-03` |
| 6 | FC.LMSC.DMC.06 | Nhãn chế độ chỉ xem | Nhãn thông tin | Chuỗi ký tự | 200 | Hiển thị khi giảng viên không có quyền sửa | N | Y | N | Nội dung: *"Bạn đang xem danh mục chương ở chế độ chỉ xem."* | Đáp ứng `NL.01` |

### 7.2. Danh sách trường dữ liệu (Data Dictionary / Fields)

| STT | Code | Tên trường dữ liệu | Thực thể nghiệp vụ | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ------------------ | ------------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 7 | FC.LMSC.DMC.07 | Mã định danh chương | Chương môn học (`CourseTopic`) | Chuỗi định danh duy nhất | 36 | Sinh tự động khi tạo chương | Y | Y | Y | Khóa chính, được câu hỏi (`MD.QLTN`), chặng lộ trình (`MD.LTHT`), câu hỏi Trợ giảng (`MD.TGAR`) và tài liệu học phần tham chiếu | |
| 8 | FC.LMSC.DMC.08 | Mã môn học tham chiếu | Chương môn học (`CourseTopic`) | Chuỗi định danh duy nhất | 36 | Liên kết tới thực thể Môn học gốc (`Course`) | Y | Y | N | Xác định môn sở hữu danh mục | |
| 9 | FC.LMSC.DMC.09 | Mã chương | Chương môn học (`CourseTopic`) | Chuỗi ký tự | 10 | Do giảng viên nhập | Y | N | Y (trong môn) | Ví dụ: `C4` | Tuân thủ `BR.DMC.02` |
| 10 | FC.LMSC.DMC.10 | Tên chương | Chương môn học (`CourseTopic`) | Chuỗi ký tự | 150 | Do giảng viên nhập | Y | N | N | Ví dụ: *Cây AVL và phép xoay* | |
| 11 | FC.LMSC.DMC.11 | Thứ tự chương | Chương môn học (`CourseTopic`) | Số nguyên | Không áp dụng | Mặc định nối vào cuối danh mục | Y | N | N | Dùng để sắp xếp hiển thị và gợi ý thứ tự chặng lộ trình | |
| 12 | FC.LMSC.DMC.12 | Trạng thái chương | Chương môn học (`CourseTopic`) | Chuỗi ký tự | 20 | `Đang dùng`, `Đã ẩn`; mặc định `Đang dùng` | Y | N | N | Chương *Đã ẩn* không chọn được cho dữ liệu mới | Tuân thủ `BR.DMC.03` |
| 13 | FC.LMSC.DMC.13 | Mã giảng viên tạo hoặc sửa gần nhất | Chương môn học (`CourseTopic`) | Chuỗi định danh duy nhất | 36 | Liên kết tới tài khoản vai trò `Giảng viên` | Y | Y | N | Lưu vết người duy trì danh mục | |

---

## 8. Giao diện

- **Màn hình tương ứng trên User Flow & Wireframe:** tab **Tài liệu học phần** của `SCR-03` (*Không gian lớp học chi tiết*). Chưa có wireframe riêng cho khu vực danh mục chương.
- **Thiết bị hỗ trợ:** Máy tính để bàn (*Desktop*) và Máy tính bảng (*Tablet*) dành cho Giảng viên.

---

## 9. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | -------------- | --------------- | ----- |
| MD.LMSC | Bước 7 | Thao tác / Tự động | Môn học đã có trong danh mục; giảng viên đang phụ trách ít nhất 1 lớp học phần đang hoạt động của môn. | Danh mục chương của môn được cập nhật, dùng chung cho mọi lớp và cho các phân hệ AI. | Giảng viên duy trì danh mục chương của môn học. |
