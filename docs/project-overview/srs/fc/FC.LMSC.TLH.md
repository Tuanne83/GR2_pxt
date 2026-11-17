---
type: fc-function
module: LMSC
fc_code: FC.LMSC.TLH
feature: project-overview
status: draft
updated: 2026-11-15
links:
  - docs/project-overview/srs/MD.LMSC.md
  - docs/project-overview/srs/project-overview-erd.md
  - docs/project-overview/srs/fc/FC.LMSC.KGL.md
  - docs/project-overview/srs/fc/FC.LMSC.DMC.md
  - docs/ai-tutor-rag/srs/MD.TGAR.md
  - docs/ai-learning-path/srs/MD.LTHT.md
  - docs/ai-quiz-generation/srs/MD.QLTN.md
---

# FC.LMSC.TLH - Quản trị Học vụ, Lớp học phần và Cấu hình Hệ thống - Quản lý tài liệu học phần

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------ | -------------- | -------- |
| 1 | 2026-11-15 | @pxt | Khởi tạo tài liệu đặc tả chức năng Quản lý tài liệu học phần |

---

## 2. Định nghĩa

Chức năng **Quản lý tài liệu học phần** (`FC.LMSC.TLH`) cung cấp kho tài liệu bài giảng dùng chung của một lớp học phần. **Giảng viên phụ trách lớp** tải lên tài liệu (`.pdf`, `.docx`, `.txt`), gắn chương liên quan, thay phiên bản mới hoặc gỡ tài liệu; **Sinh viên** đang học trong lớp xem và tải tài liệu xuống tại tab **Tài liệu học phần** của `SCR-03`.

Đây là nguồn tài liệu duy nhất cho các phân hệ AI của lớp: phân hệ Quản lý trắc nghiệm (`MD.QLTN`) chọn tệp trong kho để sinh đề, phân hệ Lộ trình học tập (`MD.LTHT`) giao đọc theo khoảng trang của tệp trong kho, và phân hệ Trợ giảng ảo (`MD.TGAR`) lập chỉ mục các tệp PDF trong kho làm kho tri thức của lớp. Khi tải lên, hệ thống kiểm tra định dạng, dung lượng, lớp văn bản số và đếm số trang; nếu lớp đang bật Trợ giảng và tệp là PDF có lớp văn bản, hệ thống tự gửi tệp sang lập chỉ mục. Gỡ tài liệu là xóa mềm để không làm hỏng dữ liệu đang tham chiếu.

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| FC.LMSC.TLH.CB.01 | **Người dùng (Giảng viên phụ trách):** Tại Không gian lớp học `SCR-03`, mở tab **Tài liệu học phần** và nhấn **+ Tải lên tài liệu**. | Thao tác |
| FC.LMSC.TLH.CB.02 | **Hệ thống:** Kiểm tra người dùng là giảng viên phụ trách chính của lớp và lớp đang ở trạng thái *Đang hoạt động*; mở hộp thoại tải lên kèm danh sách chương đang dùng của môn để chọn. | Tự động |
| FC.LMSC.TLH.CB.03 | **Người dùng (Giảng viên phụ trách):** Kéo thả hoặc chọn tệp, nhập *Tiêu đề tài liệu*, tùy chọn gắn *Chương liên quan* rồi nhấn **Tải lên**. | Thao tác |
| FC.LMSC.TLH.CB.04 | **Hệ thống:** Kiểm tra định dạng `.pdf/.docx/.txt` và dung lượng không vượt giới hạn giáo trình trong cấu hình hệ thống (mặc định `50 MB`); đọc tệp để đếm số trang và xác định có lớp văn bản số hay không. | Tự động |
| FC.LMSC.TLH.CB.05 | **Hệ thống:** Lưu tài liệu vào kho của lớp ở trạng thái *Đang dùng*, phiên bản `1`, kèm người tải, dung lượng, số trang, cờ lớp văn bản và chương liên quan; ghi `01` dòng nhật ký kiểm toán. | Tự động |
| FC.LMSC.TLH.CB.06 | **Hệ thống:** Nếu tệp là PDF có lớp văn bản và phân hệ Trợ giảng đang khả dụng cho lớp (công tắc 2 cấp), tự gửi tệp sang lập chỉ mục kho tri thức (`MD.TGAR`); hiển thị trạng thái lập chỉ mục cạnh tài liệu. | Tự động |
| FC.LMSC.TLH.CB.07 | **Hệ thống:** Làm mới danh sách tài liệu (nhóm theo chương, tài liệu chưa gắn chương xếp cuối) và hiển thị thông báo *"Đã tải lên tài liệu {Tiêu đề} vào kho của lớp {Mã lớp}."* | Tự động |

---

## 4. Bước thay thế (Alternate Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.LMSC.TLH.TD.01 | **Sinh viên xem và tải tài liệu:** **Sinh viên** có ghi danh *Đang học* mở tab **Tài liệu học phần** → **Hệ thống** hiển thị danh sách tài liệu *Đang dùng* (không hiện bản *Đã thay thế* hay *Đã gỡ*) ở chế độ chỉ xem; sinh viên mở trình xem hoặc tải tệp xuống. | Tương tác | CB.01 | Kết thúc |
| FC.LMSC.TLH.TD.02 | **Giảng viên thay phiên bản mới:** Tại danh sách tài liệu, **Giảng viên phụ trách** nhấn **Thay phiên bản mới** trên một tài liệu và chọn tệp → **Hệ thống** kiểm tra như `CB.04`, lưu bản mới với số phiên bản tăng thêm `1` trỏ về bản cũ, chuyển bản cũ sang *Đã thay thế*, ghi nhật ký kiểm toán. Phân hệ Trợ giảng lập chỉ mục bản mới và chỉ thu hồi chỉ mục bản cũ khi bản mới đã sẵn sàng; phân hệ Lộ trình hiện thanh gợi ý tái cân bằng cho sinh viên (`BR-10` của `MD.LTHT`). | Tương tác | CB.01 | Kết thúc (Làm mới danh sách) |
| FC.LMSC.TLH.TD.03 | **Giảng viên sửa tiêu đề hoặc chương liên quan:** **Giảng viên phụ trách** nhấn **Sửa thông tin** → **Hệ thống** lưu tiêu đề và chương mới (chỉ chọn được chương *Đang dùng*), không tạo phiên bản mới. | Tương tác | CB.01 | Kết thúc (Làm mới danh sách) |
| FC.LMSC.TLH.TD.04 | **Giảng viên gỡ tài liệu:** **Giảng viên phụ trách** nhấn **Gỡ tài liệu** → **Hệ thống** mở hộp thoại liệt kê ảnh hưởng: số câu trả lời chuẩn của Trợ giảng sẽ bị tạm ngưng, số chặng lộ trình đang giao đọc tài liệu, số câu hỏi trong ngân hàng đang trích dẫn tài liệu. Khi giảng viên xác nhận, hệ thống chuyển tài liệu sang *Đã gỡ* (xóa mềm), thu hồi chỉ mục Trợ giảng, ghi nhật ký kiểm toán. Dữ liệu cũ vẫn giữ đoạn trích và số trang đã lưu. | Tương tác | CB.01 | Kết thúc (Làm mới danh sách) |

---

## 5. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.LMSC.TLH.NL.01 | **Tệp sai định dạng hoặc vượt giới hạn dung lượng (`E-LM-10`):** Tại `CB.04` hoặc `TD.02`, nếu tệp không phải `.pdf`, `.docx`, `.txt`, rỗng hoặc vượt giới hạn giáo trình trong cấu hình hệ thống → **Hệ thống** từ chối và hiển thị `E-LM-10`: *"Tệp tài liệu không hợp lệ. Vui lòng chọn tệp PDF, Word (.docx) hoặc Text (.txt) với dung lượng không vượt quá {Giới hạn} MB."* | Tự động | CB.04 / TD.02 | Giữ hộp thoại |
| FC.LMSC.TLH.NL.02 | **Người dùng không phải giảng viên phụ trách lớp:** Tại `CB.02`, nếu người dùng là sinh viên hoặc giảng viên không phụ trách lớp → **Hệ thống** ẩn mọi nút tải lên, sửa, thay phiên bản, gỡ; truy cập trực tiếp đường dẫn thao tác bị từ chối với `E-LM-07`. | Tự động | CB.02 | Chế độ chỉ xem |
| FC.LMSC.TLH.NL.03 | **Lớp học phần đã kết thúc:** Tại `CB.02`, nếu lớp ở trạng thái *Đã kết thúc* → **Hệ thống** khóa tải lên, sửa, thay phiên bản và gỡ tài liệu; giảng viên và sinh viên vẫn xem và tải được tài liệu (`BR-06` của `MD.LMSC`). | Tự động | CB.02 | Chế độ chỉ xem |
| FC.LMSC.TLH.NL.04 | **PDF không có lớp văn bản số:** Tại `CB.04`, nếu tệp PDF là bản quét thuần ảnh → **Hệ thống** vẫn lưu tài liệu để sinh viên đọc, gắn nhãn *Không dùng được cho AI* và không gửi lập chỉ mục Trợ giảng; phân hệ Quản lý trắc nghiệm cũng không liệt kê tệp này để sinh đề. | Tự động | CB.04 | Tiếp tục CB.05 |

---

## 6. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ---------------- | -------- |
| 1 | BR.TLH.01 | **Kho tài liệu dùng chung của lớp và quyền thao tác (Tham chiếu `BR-14` của `MD.LMSC`):** Mỗi lớp học phần có một kho tài liệu dùng chung cho mọi phân hệ. Chỉ giảng viên phụ trách chính của lớp được tải lên, sửa thông tin, thay phiên bản và gỡ tài liệu; sinh viên *Đang học* chỉ xem và tải xuống tài liệu *Đang dùng*. Lớp *Đã kết thúc* khóa mọi thao tác sửa nhưng vẫn cho xem. | Hệ thống |
| 2 | BR.TLH.02 | **Định dạng và dung lượng tệp:** Kho nhận `.pdf`, `.docx`, `.txt`, dung lượng không vượt giới hạn giáo trình RAG trong `SystemConfig` (mặc định `50 MB`, Admin chỉnh `1`–`100 MB`) (`E-LM-10`). Từng phân hệ tự áp giới hạn riêng khi dùng tệp: Quản lý trắc nghiệm chỉ dùng tệp không vượt giới hạn tệp sinh đề (mặc định `20 MB`) và có lớp văn bản; Trợ giảng chỉ lập chỉ mục tệp PDF có lớp văn bản. | Hệ thống |
| 3 | BR.TLH.03 | **Thay phiên bản và gỡ tài liệu không phá dữ liệu đang tham chiếu:** Thay phiên bản tạo bản ghi mới trỏ về bản cũ, bản cũ chuyển *Đã thay thế*. Gỡ tài liệu là xóa mềm sang *Đã gỡ* sau khi giảng viên xác nhận hộp thoại liệt kê ảnh hưởng; câu hỏi, chặng lộ trình và trích dẫn Trợ giảng đã lưu đoạn trích và số trang vẫn hiển thị được. Không có thao tác xóa cứng tài liệu. | Hệ thống |
| 4 | BR.TLH.04 | **Không gửi thông báo khi có tài liệu mới:** Việc tải lên hoặc thay phiên bản tài liệu không tạo thông báo nội bộ cho sinh viên (không thuộc danh sách sự kiện tại `BR-11` của `MD.LMSC`); sinh viên có lộ trình học tập nhận thanh gợi ý tái cân bằng ngay trên màn hình lộ trình. | Hệ thống |

---

## 7. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `FC.LMSC.TLH.XX` với `XX` = STT (2 chữ số). Màn hình áp dụng: tab **Tài liệu học phần** trên `SCR-03` và hộp thoại *Tải lên / Thay phiên bản tài liệu*.

### 7.1. Danh sách thành phần giao diện (UI Controls)

| STT | Code | Tên trường / Thành phần | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ----------------------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 1 | FC.LMSC.TLH.01 | Danh sách tài liệu nhóm theo chương | Danh sách nhóm | Không áp dụng | Không áp dụng | Nhóm theo thứ tự chương; tài liệu chưa gắn chương xếp cuối | Y | Y | N | Mỗi dòng: `Tiêu đề`, `Tên tệp`, `Phiên bản`, `Số trang`, `Dung lượng`, `Nhãn Không dùng được cho AI` (nếu có), `Trạng thái lập chỉ mục Trợ giảng`, `Thời điểm tải`, `Thao tác` | |
| 2 | FC.LMSC.TLH.02 | Nút + Tải lên tài liệu | Nút bấm | Không áp dụng | Không áp dụng | Chỉ hiện với giảng viên phụ trách khi lớp *Đang hoạt động* | N | N | N | Mở hộp thoại tải lên (`CB.03`) | Kiểm tra `NL.02`, `NL.03` |
| 3 | FC.LMSC.TLH.03 | Khu vực kéo thả tệp | Khu vực tải tệp | Tệp (`.pdf`, `.docx`, `.txt`) | Theo cấu hình | Mặc định tối đa `50 MB` | Y | N | N | Kiểm tra định dạng và dung lượng ngay khi chọn tệp | Kiểm tra `E-LM-10` |
| 4 | FC.LMSC.TLH.04 | Ô nhập Tiêu đề tài liệu | Ô nhập văn bản | Chuỗi ký tự | 200 | Mặc định điền tên tệp | Y | N | N | Tên hiển thị cho sinh viên | |
| 5 | FC.LMSC.TLH.05 | Hộp chọn Chương liên quan | Hộp chọn | Chuỗi ký tự | 150 | Mặc định *Chưa gắn chương* | N | N | N | Chỉ liệt kê chương *Đang dùng* của môn (`FC.LMSC.DMC`) | |
| 6 | FC.LMSC.TLH.06 | Nút Xem / Tải xuống | Nhóm nút | Không áp dụng | Không áp dụng | Hiện với mọi thành viên lớp | N | N | N | Mở trình xem hoặc tải tệp gốc | Đáp ứng `TD.01` |
| 7 | FC.LMSC.TLH.07 | Nút Sửa thông tin / Thay phiên bản mới / Gỡ tài liệu | Nhóm nút thao tác | Không áp dụng | Không áp dụng | Chỉ hiện với giảng viên phụ trách khi lớp *Đang hoạt động* | N | N | N | Kích hoạt `TD.03`, `TD.02`, `TD.04` | |
| 8 | FC.LMSC.TLH.08 | Hộp thoại xác nhận gỡ tài liệu kèm danh sách ảnh hưởng | Hộp thoại xác nhận | Chuỗi ký tự | 500 | Hiển thị khi nhấn *Gỡ tài liệu* | N | Y | N | Nội dung: *"Gỡ tài liệu này sẽ tạm ngưng {A} câu trả lời chuẩn của Trợ giảng, ảnh hưởng {B} chặng lộ trình đang giao đọc và {C} câu hỏi đang trích dẫn tài liệu. Bạn có chắc chắn muốn gỡ?"* | Đáp ứng `TD.04` |

### 7.2. Danh sách trường dữ liệu (Data Dictionary / Fields)

| STT | Code | Tên trường dữ liệu | Thực thể nghiệp vụ | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ------------------ | ------------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 9 | FC.LMSC.TLH.09 | Mã định danh tài liệu | Tài liệu lớp (`CourseMaterial`) | Chuỗi định danh duy nhất | 36 | Sinh tự động khi tải lên hoặc thay phiên bản | Y | Y | Y | Mỗi phiên bản là một bản ghi riêng | |
| 10 | FC.LMSC.TLH.10 | Mã lớp học phần tham chiếu | Tài liệu lớp (`CourseMaterial`) | Chuỗi định danh duy nhất | 36 | Liên kết tới `CourseClass` | Y | Y | N | Kho tài liệu thuộc lớp | |
| 11 | FC.LMSC.TLH.11 | Mã chương liên quan | Tài liệu lớp (`CourseMaterial`) | Chuỗi định danh duy nhất | 36 | Liên kết tới `CourseTopic`, có thể để trống | N | N | N | Dùng để nhóm tài liệu theo chương | |
| 12 | FC.LMSC.TLH.12 | Mã phiên bản trước | Tài liệu lớp (`CourseMaterial`) | Chuỗi định danh duy nhất | 36 | Để trống với phiên bản đầu | N | Y | N | Tạo chuỗi phiên bản khi thay tài liệu | |
| 13 | FC.LMSC.TLH.13 | Tiêu đề, tên tệp, loại tệp | Tài liệu lớp (`CourseMaterial`) | Chuỗi ký tự | 200 / 255 / 10 | Loại tệp: `pdf`, `docx`, `txt` | Y | N | N | | |
| 14 | FC.LMSC.TLH.14 | Dung lượng (MB), số trang, cờ lớp văn bản số | Tài liệu lớp (`CourseMaterial`) | Số thực / Số nguyên / Cờ luận lý | Không áp dụng | Hệ thống tự xác định khi tải lên | Y | Y | N | Cờ lớp văn bản quyết định tệp có dùng được cho AI không | |
| 15 | FC.LMSC.TLH.15 | Số phiên bản | Tài liệu lớp (`CourseMaterial`) | Số nguyên | Không áp dụng | Bắt đầu từ `1` | Y | Y | N | | |
| 16 | FC.LMSC.TLH.16 | Trạng thái tài liệu | Tài liệu lớp (`CourseMaterial`) | Chuỗi ký tự | 20 | `Đang dùng`, `Đã thay thế`, `Đã gỡ` | Y | Y | N | Sinh viên chỉ thấy tài liệu *Đang dùng* | Tuân thủ `BR.TLH.03` |
| 17 | FC.LMSC.TLH.17 | Mã giảng viên tải lên và thời điểm tải | Tài liệu lớp (`CourseMaterial`) | Chuỗi định danh duy nhất / Ngày giờ | 36 | Ghi nhận tự động | Y | Y | N | | |

---

## 8. Giao diện

- **Màn hình tương ứng trên User Flow & Wireframe:** tab **Tài liệu học phần** của `SCR-03` (*Không gian lớp học chi tiết*). Chưa có wireframe riêng cho tab này và hộp thoại tải lên.
- **Thiết bị hỗ trợ:** Giảng viên dùng Máy tính để bàn (*Desktop*) và Máy tính bảng (*Tablet*); Sinh viên xem và tải tài liệu trên cả điện thoại.

---

## 9. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | -------------- | --------------- | ----- |
| MD.LMSC | Bước 7 | Thao tác / Tự động | Lớp học phần đang hoạt động; người thao tác là giảng viên phụ trách chính của lớp. | Tài liệu được lưu vào kho dùng chung của lớp, sẵn sàng cho sinh viên xem và cho các phân hệ AI sử dụng. | Giảng viên quản lý kho tài liệu học phần của lớp. |
