---
type: fc-function
module: LMSC
fc_code: FC.LMSC.GDS
feature: project-overview
status: draft
updated: 2026-11-15
links:
  - docs/project-overview/srs/MD.LMSC.md
  - docs/project-overview/srs/project-overview-userflow.md
  - docs/project-overview/usecases/uc-setup-course-class.md
  - docs/project-overview/html-wireframe/scr-ad-02-modal.html
---

# FC.LMSC.GDS - Quản trị Học vụ, Lớp học phần và Cấu hình Hệ thống - Ghi danh và quản lý danh sách sinh viên lớp học phần

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------ | -------------- | -------- |
| 1 | 2026-11-15 | @pxt | Khởi tạo tài liệu đặc tả chức năng Ghi danh và quản lý danh sách sinh viên lớp học phần |
| 2 | 2026-11-15 | @pxt | Chuẩn hóa sau rà soát 3 chuyên gia độc lập: bổ sung quy tắc khóa bản ghi lớp chống vượt sĩ số khi ghi danh đồng thời, khôi phục trạng thái khi ghi danh lại sinh viên đã rút lớp, và tách riêng từng trường dữ liệu của `ClassEnrollment` trong Mục 7.2 |

---

## 2. Định nghĩa

Chức năng **Ghi danh và quản lý danh sách sinh viên lớp học phần** (`FC.LMSC.GDS`) cho phép **Quản trị viên (`Admin`)** phân bổ sinh viên vào một lớp học phần thông qua hai hình thức: (1) Tải lên tệp danh sách Mã số sinh viên hàng loạt (`.xlsx`, `.csv`) ngay khi mở lớp trên `SCR-AD-02-M1` hoặc bổ sung sau trên `SCR-AD-02`; và (2) Tìm kiếm, thêm lẻ từng sinh viên hoặc cập nhật trạng thái ghi danh của sinh viên trong lớp học phần.

Khi nhận danh sách Mã số sinh viên, hệ thống tự động khử trùng lặp trong tệp và đối chiếu từng mã số với danh bạ tài khoản hiện có (kiểm tra tài khoản tồn tại, mang đúng vai trò *Sinh viên*, không bị khóa và chưa có trạng thái *Đang học* trong lớp), đồng thời khóa bản ghi lớp học phần khi xác nhận để đảm bảo tổng sĩ số sau khi thêm không vượt quá *Sĩ số tối đa* của lớp học phần (`E-LM-06`). Ngay khi hoàn tất ghi danh trong một giao dịch nguyên tử, sinh viên được cấp quyền truy cập vào Không gian lớp học (`SCR-03`) và nhận thông báo nội bộ (*In-app Notification*).

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| FC.LMSC.GDS.CB.01 | **Người dùng (Quản trị viên):** Tại màn hình `SCR-AD-02`, chọn một lớp học phần đang hoạt động và nhấn nút **Quản lý danh sách sinh viên / Ghi danh hàng loạt** (hoặc chọn tùy chọn *Tải lên file danh sách sinh viên Excel `.xlsx`/`.csv`* ngay trên hộp thoại mở lớp `SCR-AD-02-M1`). | Thao tác |
| FC.LMSC.GDS.CB.02 | **Hệ thống:** Hiển thị thông tin lớp học phần, sĩ số hiện tại so với sĩ số tối đa (`{Đã ghi danh}/{Sĩ số tối đa}`), danh sách sinh viên đang có trong lớp và khu vực tải tệp danh sách ghi danh hàng loạt. | Tự động |
| FC.LMSC.GDS.CB.03 | **Người dùng (Quản trị viên):** Tải lên tệp danh sách sinh viên định dạng `.xlsx` hoặc `.csv` (dung lượng $\le 5$ MB, chứa cột *Mã định danh / MSSV*). | Thao tác |
| FC.LMSC.GDS.CB.04 | **Hệ thống:** Kiểm tra định dạng tệp, đọc danh sách Mã số sinh viên, khử các dòng trùng lặp MSSV ngay trong tệp và thực hiện đối chiếu từng dòng: (1) Tài khoản có tồn tại trên hệ thống và mang vai trò *Sinh viên* không; (2) Tài khoản có đang bị khóa không; (3) Sinh viên đã có trạng thái *Đang học* trong lớp này chưa; (4) Tổng số sinh viên hợp lệ mới cộng với sĩ số hiện tại của lớp có nằm trong trần *Sĩ số tối đa* không. | Tự động |
| FC.LMSC.GDS.CB.05 | **Hệ thống:** Hiển thị bảng đối chiếu kết quả kiểm tra gồm: danh sách các sinh viên hợp lệ sẵn sàng ghi danh (kèm Họ tên, MSSV, Email, Khoa/Viện) và danh sách các dòng bị lỗi/bỏ qua kèm lý do cụ thể (*Chưa có tài khoản*, *Không phải vai trò Sinh viên*, *Tài khoản đang bị khóa*, *Đã có trong lớp*, *Trùng dòng trong tệp*). | Tự động |
| FC.LMSC.GDS.CB.06 | **Người dùng (Quản trị viên):** Rà soát bảng đối chiếu và nhấn nút **Xác nhận ghi danh `{N}` sinh viên hợp lệ**. | Thao tác |
| FC.LMSC.GDS.CB.07 | **Hệ thống:** Thực hiện trong một giao dịch nguyên tử có khóa bản ghi lớp học phần: kiểm tra lại điều kiện `Sĩ số hiện tại + N <= Sĩ số tối đa`, tạo mới (hoặc khôi phục trạng thái *Đang học* nếu sinh viên từng rút lớp trước đó) cho `{N}` bản ghi ghi danh lớp học phần, tăng sĩ số hiện tại của lớp thêm `{N}`, tạo thông báo nội bộ gửi tới từng sinh viên vừa được phân lớp và ghi 01 dòng vào nhật ký kiểm toán hệ thống. | Tự động |
| FC.LMSC.GDS.CB.08 | **Hệ thống:** Làm mới danh sách sinh viên của lớp học phần và hiển thị thông báo *"Đã ghi danh thành công {N} sinh viên vào lớp học phần {Mã lớp}!"*. | Tự động |

---

## 4. Bước thay thế (Alternate Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.LMSC.GDS.TD.01 | **Quản trị viên tìm kiếm và thêm lẻ từng sinh viên vào lớp học phần:** Tại `CB.02`, **Quản trị viên** nhập *Mã số sinh viên (MSSV)* hoặc *Email tổ chức* vào ô **Thêm sinh viên đơn lẻ**, chọn đúng sinh viên từ kết quả gợi ý và nhấn **+ Thêm vào lớp** → **Hệ thống** khóa bản ghi lớp, kiểm tra lớp vẫn còn chỗ trống (`Sĩ số hiện tại < Sĩ số tối đa`) và sinh viên chưa ở trạng thái *Đang học*, sau đó lưu bản ghi ghi danh (hoặc khôi phục từ trạng thái *Đã rút lớp* sang *Đang học*), tăng sĩ số hiện tại thêm `1`, gửi thông báo nội bộ cho sinh viên và ghi nhật ký kiểm toán. | Tương tác | CB.02 | Kết thúc (Làm mới danh sách lớp) |
| FC.LMSC.GDS.TD.02 | **Quản trị viên gỡ sinh viên thêm nhầm hoặc chuyển trạng thái Ngừng theo học:** Tại `CB.02`, **Quản trị viên** chọn thao tác **Gỡ khỏi lớp / Ngừng theo học** trên một dòng sinh viên và xác nhận → **Hệ thống** kiểm tra: nếu sinh viên chưa phát sinh bất kỳ dữ liệu bài làm trắc nghiệm, bài nộp tự luận hay lộ trình học tập nào trong lớp thì xóa bản ghi ghi danh và giảm sĩ số hiện tại đi `1`; nếu đã phát sinh dữ liệu học tập thì chuyển trạng thái ghi danh sang **Đã rút lớp / Ngừng theo học**, ghi nhận thời điểm rút lớp (bảo toàn lịch sử điểm theo `BR-06` của `MD.LMSC`, dừng quyền làm bài mới của sinh viên đó và giảm sĩ số đang học đi `1`), đồng thời ghi nhật ký kiểm toán. | Tương tác | CB.02 | Kết thúc (Làm mới danh sách lớp) |
| FC.LMSC.GDS.TD.03 | **Quản trị viên hủy bỏ thao tác tải tệp để bổ sung tài khoản sinh viên trước:** Tại `CB.05`, khi thấy có các mã số sinh viên chưa được cấp tài khoản trên hệ thống, **Quản trị viên** nhấn nút **Hủy bỏ** để chuyển sang `FC.AUTH.CPT` tạo tài khoản trước rồi mới quay lại ghi danh. | Tương tác | CB.05 | Quay về `CB.02` |

---

## 5. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.LMSC.GDS.NL.01 | **Tệp danh sách tải lên sai định dạng, vượt quá 5 MB hoặc thiếu cột Mã số sinh viên (`E-LM-06`):** Tại `CB.04`, nếu tệp không phải `.xlsx` hoặc `.csv`, dung lượng `> 5 MB` hoặc không có cột *Mã định danh / MSSV* → **Hệ thống** dừng xử lý ngay lập tức và hiển thị thông báo lỗi `E-LM-06`: *"Tệp danh sách sinh viên không đúng định dạng (.xlsx, .csv), vượt quá 5MB hoặc thiếu cột Mã số sinh viên."* | Tự động | CB.04 | Giữ nguyên hộp thoại |
| FC.LMSC.GDS.NL.02 | **Tổng số sinh viên sau khi thêm vượt quá Sĩ số tối đa của lớp học phần (`E-LM-06`):** Tại `CB.04`, `CB.07` (hoặc khi bấm thêm lẻ tại `TD.01`), nếu `Sĩ số hiện tại + Số sinh viên hợp lệ cần thêm > Sĩ số tối đa của lớp` → **Hệ thống** chặn xác nhận ghi danh và hiển thị thông báo lỗi `E-LM-06`: *"Số lượng sinh viên sau khi thêm ({Tổng}) vượt quá sĩ số tối đa của lớp học phần ({Sĩ số tối đa} sinh viên). Vui lòng kiểm tra lại danh sách hoặc điều chỉnh sĩ số tối đa của lớp."* | Tự động | CB.04 / CB.07 / TD.01 | Giữ nguyên hộp thoại |
| FC.LMSC.GDS.NL.03 | **Tất cả các dòng trong tệp tải lên đều không hợp lệ hoặc đã có trong lớp:** Tại `CB.05`, nếu số lượng sinh viên hợp lệ mới bằng `0` → **Hệ thống** hiển thị bảng lý do chi tiết của từng dòng và vô hiệu hóa nút *Xác nhận ghi danh*. | Tự động | CB.05 | Giữ nguyên hộp thoại |

---

## 6. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ---------------- | -------- |
| 1 | BR.GDS.01 | **Ràng buộc đối tượng ghi danh, khử trùng lặp tệp và khóa kiểm soát trần sĩ số (Tham chiếu `BR-05` của `MD.LMSC`):** Hệ thống tự động loại bỏ các dòng trùng MSSV trong cùng tệp tải lên. Chỉ tài khoản đã tồn tại, mang vai trò *Sinh viên*, đang hoạt động và chưa có trạng thái *Đang học* trong lớp học phần đó mới được ghi danh. Khi thực thi `CB.07` hoặc `TD.01`, hệ thống khóa bản ghi lớp học phần để đảm bảo tổng số sinh viên *Đang học* tại mọi thời điểm không vượt quá *Sĩ số tối đa* (`E-LM-06`). | Hệ thống |
| 2 | BR.GDS.02 | **Bảo toàn dữ liệu lịch sử học tập khi rút lớp và khôi phục khi ghi danh lại (Tham chiếu `BR-05`, `BR-06` của `MD.LMSC`):** Đối với sinh viên đã có bài làm trắc nghiệm, bài nộp tự luận hoặc lộ trình học tập trong lớp, hệ thống không xóa cứng bản ghi ghi danh mà chuyển trạng thái sang *Đã rút lớp / Ngừng theo học*. Nếu sinh viên đó được Quản trị viên ghi danh lại vào cùng lớp học phần, hệ thống cập nhật lại bản ghi hiện có về trạng thái *Đang học* để nối tiếp toàn bộ dữ liệu học tập cũ. | Hệ thống |
| 3 | BR.GDS.03 | **Thông báo nội bộ tự động khi phân lớp và lưu vết kiểm toán (Tham chiếu `BR-11`, `BR-12` của `MD.LMSC`):** Ngay khi giao dịch ghi danh hoàn tất, hệ thống tự động gửi thông báo nội bộ đến từng sinh viên vừa được thêm vào lớp và ghi nhận sự kiện vào nhật ký kiểm toán. | Hệ thống |

---

## 7. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `FC.LMSC.GDS.XX` với `XX` = STT (2 chữ số). Màn hình áp dụng: `SCR-AD-02` và Modal `SCR-AD-02-M1`.

### 7.1. Danh sách thành phần giao diện (UI Controls)

| STT | Code | Tên trường / Thành phần | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ----------------------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 1 | FC.LMSC.GDS.01 | Chỉ báo Sĩ số lớp học phần | Nhãn tiến độ & Bộ đếm | Chuỗi ký tự | 50 | Hiển thị `{Sĩ số hiện tại} / {Sĩ số tối đa} sinh viên` | Y | Y | N | Đổi màu cảnh báo cam/đỏ khi lớp đã đầy sĩ số | |
| 2 | FC.LMSC.GDS.02 | Khu vực kéo thả tệp danh sách sinh viên (`.xlsx` / `.csv`) & Nút tải tệp mẫu | Khu vực tải tệp & Liên kết | Tệp bảng tính (`.xlsx`, `.csv`) | 5MB | Tối đa `300` dòng theo trần sĩ số lớp | N | N | N | Dùng trong cả lúc mở lớp mới (`SCR-AD-02-M1`) và lúc bổ sung sinh viên (`SCR-AD-02`) | Kiểm tra `E-LM-06` |
| 3 | FC.LMSC.GDS.03 | Ô tìm kiếm và thêm lẻ sinh viên theo MSSV / Email | Ô tìm kiếm gợi ý & Nút bấm | Chuỗi ký tự | 150 | Gợi ý các tài khoản vai trò *Sinh viên* chưa ở trạng thái *Đang học* trong lớp | N | N | N | Hỗ trợ thêm nhanh bổ sung từng sinh viên (`TD.01`) | |
| 4 | FC.LMSC.GDS.04 | Bảng đối chiếu kết quả kiểm tra tệp ghi danh | Bảng xem trước dữ liệu | Không áp dụng | Không áp dụng | Phân tách nhóm *Hợp lệ* và nhóm *Lỗi / Bỏ qua* | Y (khi Import) | Y | N | Hiển thị cột: `Dòng`, `MSSV`, `Họ và tên`, `Email`, `Kết quả kiểm tra / Lý do lỗi` | |
| 5 | FC.LMSC.GDS.05 | Bảng danh sách sinh viên đã ghi danh trong lớp & Nút Gỡ/Ngừng học | Bảng dữ liệu & Nút thao tác | Không áp dụng | Không áp dụng | Sắp xếp theo MSSV hoặc tên sinh viên | Y | Y | N | Hiển thị: `STT`, `MSSV`, `Họ và tên`, `Email`, `Khoa/Viện`, `Ngày ghi danh`, `Trạng thái`, `Thao tác` | Kích hoạt `TD.02` |

### 7.2. Danh sách trường dữ liệu (Data Dictionary / Fields)

| STT | Code | Tên trường dữ liệu | Thực thể nghiệp vụ | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ------------------ | ------------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 6 | FC.LMSC.GDS.06 | Mã định danh bản ghi ghi danh | Ghi danh lớp học (`ClassEnrollment`) | Chuỗi định danh duy nhất | 36 | Sinh tự động khi ghi danh thành công | Y | Y | Y | Khóa chính của bản ghi ghi danh (được tham chiếu bởi Lộ trình học tập `MD.LTHT`) | |
| 7 | FC.LMSC.GDS.07 | Mã lớp học phần tham chiếu | Ghi danh lớp học (`ClassEnrollment`) | Chuỗi định danh duy nhất | 36 | Liên kết tới thực thể Lớp học phần (`CourseClass`) | Y | Y | N | Kết hợp với Mã tài khoản sinh viên tạo thành cặp duy nhất | |
| 8 | FC.LMSC.GDS.08 | Mã tài khoản sinh viên tham chiếu | Ghi danh lớp học (`ClassEnrollment`) | Chuỗi định danh duy nhất | 36 | Liên kết tới thực thể Tài khoản (`UserAccount`) vai trò *Sinh viên* | Y | Y | N | Tổ hợp *(Mã lớp học phần, Mã tài khoản sinh viên)* là duy nhất | |
| 9 | FC.LMSC.GDS.09 | Trạng thái ghi danh | Ghi danh lớp học (`ClassEnrollment`) | Chuỗi ký tự | 30 | `Đang học`, `Đã rút lớp / Ngừng theo học` | Y | N | N | Chỉ trạng thái `Đang học` mới được làm bài mới và tính vào sĩ số hiện tại | Tuân thủ `BR.GDS.02` |
| 10 | FC.LMSC.GDS.10 | Thời điểm ghi danh | Ghi danh lớp học (`ClassEnrollment`) | Ngày giờ | Không áp dụng | Giờ máy chủ tại thời điểm thêm vào lớp | Y | Y | N | Lưu vết mốc thời gian sinh viên tham gia lớp | |
| 11 | FC.LMSC.GDS.11 | Thời điểm rút lớp / ngừng theo học | Ghi danh lớp học (`ClassEnrollment`) | Ngày giờ | Không áp dụng | Để trống khi đang học; cập nhật giờ máy chủ khi chuyển sang *Đã rút lớp* | N | Y | N | Phục vụ đối soát lịch sử học vụ | |

---

## 8. Giao diện

- **Màn hình tương ứng trên User Flow & Wireframe:** `SCR-AD-02` (*Quản trị Danh mục & Lớp học*) và Modal `SCR-AD-02-M1` tại [scr-ad-02-modal.html](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/project-overview/html-wireframe/scr-ad-02-modal.html).
- **Thiết bị hỗ trợ:** Máy tính để bàn (*Desktop*) và Máy tính bảng (*Tablet*) dành cho Quản trị viên.

---

## 9. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | -------------- | --------------- | ----- |
| MD.LMSC | Bước 3 | Thao tác / Tự động | Lớp học phần và các tài khoản sinh viên đã được khởi tạo trên hệ thống. | Sinh viên hợp lệ được ghi danh vào lớp học phần (trong trần sĩ số tối đa), nhận thông báo nội bộ và được cấp quyền truy cập `SCR-03`. | Quản trị viên ghi danh sinh viên hàng loạt qua tệp `.xlsx`/`.csv` hoặc thêm/gỡ từng sinh viên trong lớp học phần. |
