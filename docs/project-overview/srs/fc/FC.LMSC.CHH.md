---
type: fc-function
module: LMSC
fc_code: FC.LMSC.CHH
feature: project-overview
status: draft
updated: 2026-11-15
links:
  - docs/project-overview/srs/MD.LMSC.md
  - docs/project-overview/srs/project-overview-userflow.md
  - docs/project-overview/usecases/uc-configure-system-flags.md
  - docs/project-overview/html-wireframe/scr-ad-03.html
---

# FC.LMSC.CHH - Quản trị Học vụ, Lớp học phần và Cấu hình Hệ thống - Cấu hình tính năng AI, hạn mức và giám sát hệ thống

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------ | -------------- | -------- |
| 1 | 2026-11-15 | @pxt | Khởi tạo tài liệu đặc tả chức năng Cấu hình tính năng AI, hạn mức và giám sát hệ thống, đối chiếu Wireframe `SCR-AD-03` |
| 2 | 2026-11-15 | @pxt | Chuẩn hóa sau rà soát 3 chuyên gia độc lập: đồng bộ đơn vị hạn ngạch RAG theo `câu/sinh viên/môn học/ngày`, chuẩn hóa số lượng 9 nút dịch vụ thành phần, bổ sung hành vi xử lý khi tác vụ AI vượt quá số lần thử lại tối đa và tách riêng từng trường dữ liệu của `SystemConfig` trong Mục 7.2 |

---

## 2. Định nghĩa

Chức năng **Cấu hình tính năng AI, hạn mức và giám sát hệ thống** (`FC.LMSC.CHH`) cung cấp bảng điều khiển vận hành tập trung trên màn hình `SCR-AD-03` (*Cấu hình Chức năng Hệ thống & Giám sát Microservices*) dành riêng cho **Quản trị viên (`Admin`)** để: (1) Bật hoặc tắt công tắc 4 phân hệ AI (*Feature Flags*: `FLAG_AI_TUTOR_RAG`, `FLAG_AI_ESSAY_GRADING`, `FLAG_AI_QUIZ_GEN`, `FLAG_AI_LEARNING_PATH`) ở phạm vi toàn trường hoặc giới hạn theo danh sách lớp học phần; (2) Thiết lập 4 thông số hạn mức vận hành (*Rate Limits & Quotas*); và (3) Theo dõi chỉ số sức khỏe của 9 nút dịch vụ thành phần cùng luồng Nhật ký kiểm toán hệ thống (`AuditLog`).

Mọi thay đổi về trạng thái công tắc tính năng AI hoặc thông số hạn mức sau khi Quản trị viên nhấn **Lưu thay đổi cấu hình** đều được kiểm tra biên hợp lệ (`E-LM-08`), áp dụng điều phối tức thì cho các yêu cầu tiếp theo trên toàn hệ thống mà không cần khởi động lại hệ thống, đồng thời ghi vết đầy đủ giá trị trước và sau khi sửa vào Nhật ký kiểm toán.

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| FC.LMSC.CHH.CB.01 | **Người dùng (Quản trị viên):** Truy cập màn hình **Cấu hình Chức năng Hệ thống & Giám sát Microservices** (`SCR-AD-03`). | Thao tác |
| FC.LMSC.CHH.CB.02 | **Hệ thống:** Kiểm tra quyền Quản trị viên và tải dữ liệu hiển thị lên 4 khối trên `SCR-AD-03`: (1) Thanh 4 thẻ chỉ số tổng quan (*Tình trạng Cụm Dịch vụ 9/9 Online*, *Độ trễ Trung bình P95*, *Hàng đợi xử lý tác vụ*, *Kho lưu trữ Vector*); (2) Khối **Bật / Tắt Module AI (Feature Flags)** gồm 4 công tắc kèm phạm vi lớp học áp dụng; (3) Khối **Hạn mức Hệ thống & Quy định Giới hạn Tải** gồm 4 ô thông số; (4) Khối **Sức khỏe 9 Nút Dịch vụ & Hạ tầng** và khung **Nhật ký kiểm toán gần nhất**. | Tự động |
| FC.LMSC.CHH.CB.03 | **Người dùng (Quản trị viên):** Trong khối *Bật / Tắt Module AI*, chuyển đổi trạng thái công tắc (`BẬT` / `TẮT`) của một hoặc nhiều phân hệ AI (*Trợ giảng RAG Tri thức Lớp học*, *Chấm điểm Tự luận OCR & Rubric*, *Sinh đề thi Trắc nghiệm chuẩn Bloom*, *Đánh giá Năng lực & Lộ trình Thích ứng*) và chọn phạm vi áp dụng (*Toàn trường — Tất cả môn học* hoặc nhấn **+ Thêm lớp thử nghiệm** / nút xóa `×` trên từng thẻ lớp học phần). | Thao tác |
| FC.LMSC.CHH.CB.04 | **Người dùng (Quản trị viên):** Trong khối *Hạn mức Hệ thống & Quy định Giới hạn Tải*, điều chỉnh giá trị của 4 thông số định mức: **Hạn ngạch RAG mỗi Sinh viên** (`câu/môn/ngày`), **Kích thước file Bài nộp Tự luận & Bài giảng Sinh đề** (`MB/file`), **Kích thước Giáo trình RAG** (`MB/file`) và **Số lần Thử lại tối đa khi tác vụ AI lỗi** (`lần thử`). | Thao tác |
| FC.LMSC.CHH.CB.05 | **Người dùng (Quản trị viên):** Nhấn nút **Lưu thay đổi cấu hình** ở góc trên bên phải màn hình `SCR-AD-03`. | Thao tác |
| FC.LMSC.CHH.CB.06 | **Hệ thống:** Kiểm tra tính hợp lệ của toàn bộ các thông số hạn mức nhập vào theo ngưỡng an toàn vận hành (`BR-10` của `MD.LMSC`): tất cả phải là số nguyên dương nằm trong biên cho phép (`E-LM-08`). | Tự động |
| FC.LMSC.CHH.CB.07 | **Hệ thống:** Thực hiện trong một giao dịch nguyên tử: lưu bảng cấu hình mới, đồng bộ hiệu lực điều phối ngay lập tức cho các yêu cầu tiếp theo trên toàn hệ thống, ghi 01 bản ghi vào **Nhật ký kiểm toán hệ thống (`AuditLog`)** (lưu rõ người thực hiện, thời điểm và giá trị trước/sau của các khóa cấu hình vừa thay đổi) và hiển thị thông báo *"Đã lưu và áp dụng thay đổi cấu hình hệ thống thành công!"*. | Tự động |

---

## 4. Bước thay thế (Alternate Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.LMSC.CHH.TD.01 | **Quản trị viên chủ động bấm Kiểm tra kết nối / Làm mới tình trạng sức khỏe 9 nút dịch vụ:** Tại `CB.02`, **Quản trị viên** nhấn nút **Kiểm tra kết nối** (trên đầu trang) hoặc nút **Làm mới** (trên khối *Sức khỏe Microservices & Hạ tầng*) → **Hệ thống** gửi yêu cầu kiểm tra phản hồi tới từng nút trong 9 nút dịch vụ thành phần, cập nhật trạng thái đèn báo (*Xanh lá: Bình thường*, *Vàng cam: Độ trễ cao / Suy giảm*, *Đỏ: Mất kết nối*), độ trễ phản hồi (`ms`), số lượng công việc đang chờ trong hàng đợi và tổng số bản ghi trong kho tri thức. | Tương tác | CB.02 | CB.02 |
| FC.LMSC.CHH.TD.02 | **Một dịch vụ AI gặp sự cố hoặc quá tải và Quản trị viên tắt tạm thời công tắc tương ứng:** Tại `CB.02` hoặc `TD.01`, khi phát hiện một dịch vụ AI báo đèn vàng/đỏ cảnh báo quá tải → **Quản trị viên** gạt công tắc Feature Flag của phân hệ AI đó sang `TẮT` tại `CB.03` và bấm **Lưu thay đổi cấu hình** → **Hệ thống** tạm khóa nhận yêu cầu AI mới của phân hệ đó trên các lớp học (`E-LM-09`) để bảo vệ hệ thống trong khi giữ các dịch vụ cốt lõi khác hoạt động bình thường. | Tương tác | CB.02 / TD.01 | CB.07 |
| FC.LMSC.CHH.TD.03 | **Quản trị viên tra cứu luồng Nhật ký kiểm toán hệ thống (`AuditLog`):** Tại góc dưới bên phải màn hình `SCR-AD-03`, **Quản trị viên** cuộn xem hoặc lọc danh sách các dòng nhật ký kiểm toán gần nhất theo thời gian, tài khoản thực hiện và loại hành động (`CREATE_USER`, `OPEN_CLASS`, `UPDATE_FLAG`, `UPDATE_QUOTA`...). | Tương tác | CB.02 | Giữ nguyên `SCR-AD-03` |

---

## 5. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.LMSC.CHH.NL.01 | **Thông số hạn mức nhập vào không phải số nguyên dương hoặc nằm ngoài biên cho phép (`E-LM-08`):** Tại `CB.06`, nếu bất kỳ ô nào trong 4 thông số hạn mức bị bỏ trống, nhập chữ, số âm, bằng `0` hoặc vượt quá biên trần cho phép (Hạn ngạch RAG ngoài `1`–`500` câu/môn/ngày; Kích thước tệp bài nộp tự luận/bài giảng sinh đề ngoài `1`–`50` MB; Kích thước tệp giáo trình RAG ngoài `1`–`100` MB; Số lần thử lại ngoài `1`–`5` lần) → **Hệ thống** từ chối lưu toàn bộ đợt thay đổi, bảo toàn nguyên vẹn cấu hình đang chạy, viền đỏ ô nhập sai và hiển thị thông báo lỗi `E-LM-08`: *"Thông số hạn mức không hợp lệ. Vui lòng nhập số nguyên dương nằm trong ngưỡng an toàn vận hành của từng trường."* | Tự động | CB.06 | Giữ nguyên `SCR-AD-03` |
| FC.LMSC.CHH.NL.02 | **Một nút dịch vụ thành phần không phản hồi khi kiểm tra kết nối:** Tại `TD.01`, nếu một nút dịch vụ không phản hồi trong vòng `3` giây → **Hệ thống** chuyển đèn chỉ báo của dịch vụ đó sang màu đỏ/cam kèm nhãn *"Mất kết nối / Độ trễ cao"*, cập nhật thẻ tổng quan trên đầu trang (ví dụ: `8/9 Online`) nhưng vẫn đảm bảo giao diện `SCR-AD-03` hoạt động bình thường để Quản trị viên điều chỉnh công tắc cấu hình. | Tự động | TD.01 | Giữ nguyên `SCR-AD-03` |

---

## 6. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ---------------- | -------- |
| 1 | BR.CHH.01 | **Quy tắc điều phối 4 Công tắc tính năng AI (*Feature Flags* — Tham chiếu `BR-08`, `BR-09` của `MD.LMSC`):** Hệ thống duy trì 4 khóa công tắc chuẩn: `FLAG_AI_TUTOR_RAG`, `FLAG_AI_ESSAY_GRADING`, `FLAG_AI_QUIZ_GEN` và `FLAG_AI_LEARNING_PATH`. Mỗi công tắc có trạng thái `BẬT` / `TẮT` và phạm vi áp dụng (`Toàn trường` hoặc `Danh sách mã lớp học phần cụ thể`). Khi công tắc ở trạng thái `TẮT`, tính năng đó lập tức bị khóa phát sinh tác vụ mới kèm mã `E-LM-09` trên toàn hệ thống. | Hệ thống |
| 2 | BR.CHH.02 | **Biên hợp lệ của 4 Thông số hạn mức hệ thống và xử lý khi hết lượt thử lại (*System Quotas* — Tham chiếu `BR-10` của `MD.LMSC`):** Các thông số hạn mức bắt buộc là số nguyên dương trong miền giá trị: (1) *Hạn ngạch RAG mỗi Sinh viên*: từ `1` đến `500` câu/sinh viên/môn học/ngày (mặc định `50`, đồng bộ với `MD.TGAR`); (2) *Kích thước file Bài nộp Tự luận (`MD.CBTL`) & Bài giảng Sinh đề (`MD.QLTN`)*: từ `1` đến `50` MB/tệp (mặc định `20`); (3) *Kích thước Giáo trình RAG (`MD.TGAR`)*: từ `1` đến `100` MB/tệp (mặc định `50`); (4) *Số lần Thử lại tối đa khi tác vụ AI lỗi*: từ `1` đến `5` lần (mặc định `3`). Khi một tác vụ AI nền thất bại sau tất cả các lần thử lại tự động, hệ thống chuyển trạng thái tác vụ sang *Lỗi xử lý*, gửi thông báo nội bộ cho người dùng để chủ động bấm thử lại và hoàn trả hạn ngạch nếu có. | Hệ thống |
| 3 | BR.CHH.03 | **Giao dịch lưu cấu hình nguyên tử và lưu vết Nhật ký kiểm toán (Tham chiếu `BR-12` của `MD.LMSC`):** Nếu bất kỳ thông số nào trong biểu mẫu `SCR-AD-03` vi phạm `BR.CHH.02`, hệ thống không lưu một phần mà giữ nguyên cấu hình cũ (`Minimal Guarantee`). Khi lưu thành công, hệ thống bắt buộc ghi vết giá trị cũ và giá trị mới vào Nhật ký kiểm toán (`AuditLog`). | Hệ thống |

---

## 7. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `FC.LMSC.CHH.XX` với `XX` = STT (2 chữ số). Màn hình áp dụng: `SCR-AD-03` (*Cấu hình Chức năng Hệ thống & Giám sát Microservices*).

### 7.1. Danh sách thành phần giao diện (UI Controls)

| STT | Code | Tên trường / Thành phần | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ----------------------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 1 | FC.LMSC.CHH.01 | Thanh 4 thẻ chỉ số giám sát tổng quan (Telemetry Summary) | Thẻ chỉ số tổng quan (4 thẻ) | Chuỗi ký tự | 100 | Tự động cập nhật khi mở trang hoặc bấm *Kiểm tra kết nối* | Y | Y | N | Hiển thị: `Tình trạng Cụm Dịch vụ (9/9 Online)`, `Độ trễ Trung bình (P95)`, `Hàng đợi xử lý tác vụ`, `Kho lưu trữ Vector` | Khớp `SCR-AD-03` |
| 2 | FC.LMSC.CHH.02 | Danh sách 4 Công tắc Bật / Tắt Module AI (Feature Flags) | Danh sách công tắc bật/tắt (4 dòng) | Cờ luận lý (Đúng/Sai) | Không áp dụng | Mặc định `BẬT (Đúng)` cho cả 4 phân hệ AI | Y | N | N | Gồm: `FLAG_AI_TUTOR_RAG`, `FLAG_AI_ESSAY_GRADING`, `FLAG_AI_QUIZ_GEN`, `FLAG_AI_LEARNING_PATH` | Khớp `SCR-AD-03` |
| 3 | FC.LMSC.CHH.03 | Thẻ phạm vi áp dụng lớp học phần & Nút + Thêm lớp thử nghiệm | Danh sách nhãn & Nút thêm | Chuỗi ký tự | 50 | Mặc định `Toàn trường (Tất cả môn học)` hoặc chọn danh sách lớp cụ thể | Y | N | N | Cho phép thêm thẻ lớp học phần (VD: `IT4010`, `IT3080`) hoặc bấm `×` để gỡ lớp khỏi phạm vi thử nghiệm | Khớp `SCR-AD-03` |
| 4 | FC.LMSC.CHH.04 | Ô nhập Hạn ngạch RAG mỗi Sinh viên (`câu/môn/ngày`) | Ô nhập số | Số nguyên | Không áp dụng | Mặc định `50`; biên cho phép: `1` – `500` câu/sinh viên/môn học/ngày | Y | N | N | Đặt lại tự động lúc `00:00` hàng ngày theo từng môn học (Giảng viên không bị giới hạn) | Kiểm tra `E-LM-08` |
| 5 | FC.LMSC.CHH.05 | Ô nhập Kích thước file Bài nộp Tự luận & Bài giảng Sinh đề (`MB/file`) | Ô nhập số | Số nguyên | Không áp dụng | Mặc định `20`; biên cho phép: `1` – `50` MB | Y | N | N | Giới hạn dung lượng tệp bài làm tự luận (`MD.CBTL`) và tệp bài giảng sinh đề trắc nghiệm (`MD.QLTN`) | Kiểm tra `E-LM-08` |
| 6 | FC.LMSC.CHH.06 | Ô nhập Kích thước Giáo trình RAG (`MB/file`) | Ô nhập số | Số nguyên | Không áp dụng | Mặc định `50`; biên cho phép: `1` – `100` MB | Y | N | N | Giới hạn dung lượng tệp PDF giáo trình nạp vào kho tri thức lớp học (`MD.TGAR`) | Kiểm tra `E-LM-08` |
| 7 | FC.LMSC.CHH.07 | Ô nhập Số lần Thử lại tối đa khi tác vụ AI lỗi (`lần thử`) | Ô nhập số | Số nguyên | Không áp dụng | Mặc định `3`; biên cho phép: `1` – `5` lần | Y | N | N | Số lần hệ thống tự động thử lại trước khi chuyển sang *Lỗi xử lý* và thông báo cho người dùng | Kiểm tra `E-LM-08` |
| 8 | FC.LMSC.CHH.08 | Bảng Sức khỏe 9 Nút Dịch vụ & Nút Kiểm tra kết nối / Làm mới | Danh sách trạng thái dịch vụ & Nút bấm | Không áp dụng | Không áp dụng | Hiển thị đèn trạng thái (Xanh / Vàng / Đỏ) và độ trễ từng nút trong 9 nút dịch vụ | Y | Y | N | Cho phép Quản trị viên theo dõi tình trạng vận hành theo thời gian thực (`TD.01`) | Khớp `SCR-AD-03` |
| 9 | FC.LMSC.CHH.09 | Khung Nhật ký kiểm toán hệ thống (Audit Log Feed) | Khung xem nhật ký | Chuỗi ký tự | 500 | Hiển thị các bản ghi nhật ký mới nhất theo thời gian thực | Y | Y | N | Hiển thị: `[Thời gian]`, `Người thực hiện`, `Hành động` và `Chi tiết thay đổi` (`TD.03`) | Khớp `SCR-AD-03` |
| 10 | FC.LMSC.CHH.10 | Nút Lưu thay đổi cấu hình | Nút bấm chính | Không áp dụng | Không áp dụng | Kích hoạt kiểm tra `CB.06` và lưu nguyên tử tại `CB.07` | N | N | N | Đặt ở góc trên bên phải màn hình `SCR-AD-03` | Khớp `SCR-AD-03` |

### 7.2. Danh sách trường dữ liệu (Data Dictionary / Fields)

| STT | Code | Tên trường dữ liệu | Thực thể nghiệp vụ | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ------------------ | ------------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 11 | FC.LMSC.CHH.11 | Mã khóa cấu hình hệ thống | Cấu hình hệ thống (`SystemConfig`) | Chuỗi ký tự | 100 | Khóa định danh duy nhất (VD: `FLAG_AI_TUTOR_RAG`, `QUOTA_RAG_DAILY`...) | Y | Y | Y | Khóa chính định danh từng công tắc tính năng và thông số hạn mức | |
| 12 | FC.LMSC.CHH.12 | Tên hiển thị cấu hình | Cấu hình hệ thống (`SystemConfig`) | Chuỗi ký tự | 150 | Tên nghiệp vụ của công tắc hoặc hạn mức trên `SCR-AD-03` | Y | N | N | Ví dụ: *Trợ giảng RAG Tri thức Lớp học*, *Hạn ngạch RAG mỗi Sinh viên* | |
| 13 | FC.LMSC.CHH.13 | Giá trị cấu hình | Cấu hình hệ thống (`SystemConfig`) | Chuỗi ký tự | 255 | Lưu trạng thái `BẬT`/`TẮT` hoặc con số định mức (`50`, `20`, `50`, `3`) | Y | N | N | Đọc bởi các phân hệ nghiệp vụ khi kiểm tra điều kiện thực thi | Tuân thủ `BR.CHH.01`, `BR.CHH.02` |
| 14 | FC.LMSC.CHH.14 | Phạm vi lớp học phần áp dụng | Cấu hình hệ thống (`SystemConfig`) | Chuỗi ký tự | 1000 | Lưu `ALL` (*Toàn trường*) hoặc danh sách mã lớp học phần được áp dụng | Y | N | N | Phục vụ kiểm tra công tắc Feature Flags 2 cấp | Tuân thủ `BR.CHH.01` |
| 15 | FC.LMSC.CHH.15 | Mã người cập nhật gần nhất | Cấu hình hệ thống (`SystemConfig`) | Chuỗi định danh duy nhất | 36 | Liên kết tới tài khoản Quản trị viên vừa bấm lưu tại `CB.07` | Y | Y | N | Đồng bộ với bản ghi trong Nhật ký kiểm toán (`AuditLog`) | |
| 16 | FC.LMSC.CHH.16 | Thời điểm cập nhật | Cấu hình hệ thống (`SystemConfig`) | Ngày giờ | Không áp dụng | Giờ máy chủ tại thời điểm lưu cấu hình thành công | Y | Y | N | Phục vụ tra cứu lịch sử vận hành | |

---

## 8. Giao diện

- **Màn hình tương ứng trên User Flow & Wireframe:** `SCR-AD-03` (*Cấu hình Chức năng Hệ thống & Giám sát Microservices*) tại [scr-ad-03.html](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/project-overview/html-wireframe/scr-ad-03.html).
- **Thiết bị hỗ trợ:** Máy tính để bàn (*Desktop*) và Máy tính bảng (*Tablet*) dành cho Quản trị viên.

---

## 9. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | -------------- | --------------- | ----- |
| MD.LMSC | Bước 6 | Thao tác / Tự động | Quản trị viên đã đăng nhập hợp lệ vào hệ thống quản trị. | Trạng thái 4 công tắc tính năng AI và 4 thông số hạn mức vận hành được lưu nguyên tử, có hiệu lực điều phối ngay và được ghi vết vào nhật ký kiểm toán. | Quản trị viên cấu hình bật/tắt tính năng AI, điều chỉnh hạn mức hệ thống, giám sát sức khỏe 9 nút dịch vụ và xem nhật ký kiểm toán trên `SCR-AD-03`. |
