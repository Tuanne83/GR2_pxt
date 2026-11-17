---
type: fc-function
module: LMSC
fc_code: FC.LMSC.CDR
feature: project-overview
status: draft
updated: 2026-11-17
links:
  - docs/project-overview/srs/MD.LMSC.md
  - docs/project-overview/srs/project-overview-erd.md
  - docs/project-overview/srs/fc/FC.LMSC.DMC.md
  - docs/ai-quiz-generation/srs/MD.QLTN.md
---

# FC.LMSC.CDR - Quản trị Học vụ, Lớp học phần và Cấu hình Hệ thống - Quản lý chuẩn đầu ra môn học

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------ | -------------- | -------- |
| 1 | 2026-11-17 | @pxt | Khởi tạo tài liệu đặc tả chức năng Quản lý chuẩn đầu ra môn học (tải đề cương, bóc tách bằng AI, duyệt và duy trì danh sách chuẩn) |
| 2 | 2026-11-17 | @pxt | Chuẩn hóa theo mẫu đề cương thật của Đại học Bách Khoa Hà Nội: chuẩn đầu ra mang mã `CLO`, phát biểu song ngữ, liên kết PLO và mức độ đóng góp I/R/M (không có mức Bloom); bổ sung bóc tách bảng ánh xạ chương sang chuẩn và ma trận kiểm tra đánh giá |

---

## 2. Định nghĩa

Chức năng **Quản lý chuẩn đầu ra môn học** (`FC.LMSC.CDR`) cho phép **Giảng viên** đang phụ trách ít nhất `01` lớp học phần *Đang hoạt động* của môn tải lên tệp đề cương học phần tại tab *Chuẩn đầu ra môn học* của màn hình `SCR-03`, để hệ thống bóc tách tự động bằng AI **ba bảng** của đề cương:

1. **Danh sách chuẩn đầu ra** — mã chuẩn (ví dụ `CLO1`), phát biểu tiếng Việt và tiếng Anh, các chuẩn đầu ra chương trình liên kết (`PLO 01`, `PLO 02`...) và **mức độ đóng góp** `I` (Giới thiệu) / `R` (Củng cố) / `M` (Thành thạo).
2. **Ánh xạ chương sang chuẩn đầu ra** — từ bảng *Nội dung giảng dạy*, cho biết mỗi chương phục vụ những chuẩn nào.
3. **Ma trận kiểm tra đánh giá** — từ bảng *Đánh giá học phần*, cho biết mỗi chuẩn được đánh giá ở thành phần nào (Tham dự trên lớp, Bài tập nhóm, Thi cuối kỳ) bằng hình thức nào (Trắc nghiệm, Bài luận, Bài tập nhóm, Tham gia buổi học, Khác) cùng tỉ trọng từng thành phần.

Kết quả bóc tách là **đề xuất**, hiển thị ở trạng thái *Chờ duyệt* và chưa có hiệu lực. Giảng viên đối chiếu với đề cương gốc, sửa nội dung, thêm tay phần còn thiếu, xóa phần bóc sai, rồi bấm **Duyệt danh sách**. Sau khi duyệt, kết quả trở thành nguồn gắn chuẩn dùng chung cho ba phân hệ đánh giá: câu hỏi trắc nghiệm (`MD.QLTN`), tiêu chí barem bài tự luận (`MD.CBTL`) và bài kiểm chứng năng lực của lộ trình (`MD.LTHT`).

Đề cương **không ghi mức Bloom** cho chuẩn đầu ra. Vì `MD.QLTN` cần mức Bloom để đối chiếu độ khó của câu hỏi sinh ra, hệ thống cho AI **suy một mức Bloom đề xuất từ động từ trong phát biểu chuẩn** và giảng viên chốt lại khi duyệt; giao diện ghi rõ đây là giá trị suy luận, không phải trích từ đề cương.

Chuẩn đầu ra gắn với **Môn học gốc**, dùng chung cho mọi lớp học phần của môn — giống danh mục chương (`FC.LMSC.DMC`). Chuẩn đã được dữ liệu khác tham chiếu chỉ được **ẩn**, không được xóa, để các câu hỏi và tiêu chí barem cũ giữ nguyên nhãn chuẩn.

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| FC.LMSC.CDR.CB.01 | **Giảng viên:** Mở Không gian lớp học `SCR-03` của một lớp học phần *Đang hoạt động* mình phụ trách và chọn tab **Chuẩn đầu ra môn học**. | Thao tác |
| FC.LMSC.CDR.CB.02 | **Hệ thống:** Kiểm tra giảng viên đang phụ trách ít nhất `01` lớp *Đang hoạt động* của môn (`BR.CDR.01`), hiển thị đề cương hiện hành (tên tệp, phiên bản, thời gian tải lên, trạng thái xử lý) cùng danh sách chuẩn đầu ra *Đang dùng* của môn gồm: `Mã chuẩn`, `Nội dung phát biểu`, `Mức Bloom yêu cầu`, `Số câu hỏi đang gắn`, `Trạng thái`. | Tự động |
| FC.LMSC.CDR.CB.03 | **Giảng viên:** Bấm nút **Tải đề cương** và chọn tệp `.pdf` hoặc `.docx` từ máy. | Thao tác |
| FC.LMSC.CDR.CB.04 | **Hệ thống:** Kiểm tra định dạng và dung lượng tệp theo giới hạn tệp sinh đề trong cấu hình hệ thống (mặc định `20 MB`), lưu tệp vào kho đối tượng, tạo bản ghi đề cương ở trạng thái **Đang xử lý** và đẩy tác vụ bóc tách vào hàng đợi kèm khóa chống gửi trùng. | Tự động |
| FC.LMSC.CDR.CB.05 | **Hệ thống (Dịch vụ AI chạy ngầm):** Đọc nội dung đề cương và bóc tách ba bảng: (1) *Chuẩn đầu ra của học phần* thành mã chuẩn, phát biểu tiếng Việt, phát biểu tiếng Anh, danh sách PLO liên kết và mức độ đóng góp `I`/`R`/`M`; (2) *Nội dung giảng dạy* thành các dòng ánh xạ chương sang chuẩn đầu ra; (3) *Đánh giá học phần* thành danh sách thành phần đánh giá kèm tỉ trọng và ma trận chuẩn đầu ra sang hình thức đánh giá. Với mỗi chuẩn, AI suy thêm **một mức Bloom đề xuất** từ động từ trong phát biểu. Sau đó chuyển đề cương sang trạng thái **Chờ duyệt**. | Tự động |
| FC.LMSC.CDR.CB.06 | **Hệ thống:** Hiển thị kết quả bóc tách trên ba thẻ *Chuẩn đầu ra*, *Ánh xạ chương* và *Ma trận đánh giá*, kèm dòng nhắc *"Kết quả do AI đề xuất, chưa có hiệu lực. Vui lòng đối chiếu với đề cương gốc trước khi duyệt."* và chú thích riêng ở cột mức Bloom *"Mức Bloom do hệ thống suy từ phát biểu chuẩn, không có trong đề cương."*. Cho phép giảng viên sửa trực tiếp từng dòng và mở tệp đề cương gốc để đối chiếu. | Tự động |
| FC.LMSC.CDR.CB.07 | **Giảng viên:** Đối chiếu với đề cương gốc, chỉnh sửa các dòng chưa chính xác trên cả ba thẻ, xử lý các chương chưa khớp danh mục chương của môn (`NL.07`), rồi bấm nút **Duyệt danh sách**. | Thao tác |
| FC.LMSC.CDR.CB.08 | **Hệ thống:** Kiểm tra tính hợp lệ của toàn bộ kết quả (mã chuẩn duy nhất trong môn, phát biểu tiếng Việt không rỗng, mức độ đóng góp thuộc `I`/`R`/`M`, không vượt `20` chuẩn, mọi dòng ánh xạ chương đã trỏ tới chương có thật, tổng tỉ trọng các thành phần đánh giá bằng `100%`), lưu kết quả ở trạng thái **Đang dùng**, chuyển đề cương sang **Đã duyệt**, ghi nhật ký kiểm toán và mở cho các phân hệ đánh giá sử dụng. | Tự động |

---

## 4. Bước thay thế (Alternate Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ---- | ---- | ----- | --- |
| FC.LMSC.CDR.TD.01 | **Giảng viên thêm tay một chuẩn đầu ra còn thiếu:** Tại `CB.06` hoặc `CB.02`, **Giảng viên** bấm **+ Thêm chuẩn**, nhập mã chuẩn, phát biểu tiếng Việt (tiếng Anh tùy chọn), chọn mức độ đóng góp `I`/`R`/`M` và các PLO liên kết → **Hệ thống** kiểm tra hợp lệ, thêm dòng mới vào danh sách và đánh dấu chuẩn này là *có sửa tay*. | Thao tác | CB.06 / CB.02 | CB.07 / CB.02 |
| FC.LMSC.CDR.TD.02 | **Giảng viên sửa nội dung hoặc mức Bloom của một chuẩn đang dùng:** Tại `CB.02`, **Giảng viên** bấm biểu tượng sửa trên một dòng chuẩn *Đang dùng*, chỉnh phát biểu, mức độ đóng góp, PLO liên kết hoặc mức Bloom rồi lưu → **Hệ thống** cập nhật chuẩn, đánh dấu *có sửa tay*, ghi nhật ký kiểm toán và giữ nguyên mọi nhãn chuẩn đã gắn trên câu hỏi và tiêu chí barem cũ. | Thao tác | CB.02 | CB.02 |
| FC.LMSC.CDR.TD.03 | **Giảng viên ẩn một chuẩn đầu ra không còn dùng:** Tại `CB.02`, **Giảng viên** bấm **Ẩn** trên một chuẩn → **Hệ thống** chuyển chuẩn sang trạng thái *Đã ẩn*; chuẩn không còn xuất hiện trong danh sách chọn khi sinh đề, lập barem hay tạo chặng lộ trình, nhưng các câu hỏi và tiêu chí đã gắn vẫn giữ nguyên nhãn chuẩn. | Thao tác | CB.02 | CB.02 |
| FC.LMSC.CDR.TD.04 | **Giảng viên tải lên đề cương phiên bản mới thay cho bản cũ:** Tại `CB.02`, **Giảng viên** bấm **Thay đề cương** và chọn tệp mới → **Hệ thống** đưa tệp mới qua `CB.04` đến `CB.06` **trong khi vẫn giữ nguyên hiệu lực của đề cương và danh sách chuẩn đang dùng**; chỉ khi giảng viên duyệt danh sách mới tại `CB.08`, hệ thống mới chuyển đề cương cũ sang *Đã thay thế* và hợp nhất danh sách: chuẩn trùng mã được cập nhật nội dung, chuẩn mới được thêm, chuẩn cũ không còn trong bản mới mà **đã có dữ liệu tham chiếu** thì tự chuyển *Đã ẩn* thay vì xóa. | Thao tác | CB.02 | CB.04 |
| FC.LMSC.CDR.TD.05 | **Giảng viên hủy danh sách AI đề xuất và giữ nguyên danh sách cũ:** Tại `CB.06`, **Giảng viên** bấm **Hủy kết quả bóc tách** → **Hệ thống** chuyển đề cương vừa tải sang trạng thái *Đã hủy*, xóa danh sách đề xuất chưa duyệt và giữ nguyên đề cương cùng danh sách chuẩn đang có hiệu lực. | Thao tác | CB.06 | CB.02 |
| FC.LMSC.CDR.TD.06 | **Giảng viên thiết lập danh sách chuẩn hoàn toàn bằng tay, không dùng đề cương:** Tại `CB.02`, khi môn chưa có đề cương nào, **Giảng viên** bấm **+ Thêm chuẩn** để nhập lần lượt từng chuẩn → **Hệ thống** lưu các chuẩn ở trạng thái *Đang dùng* ngay (không cần bước duyệt danh sách vì không có đề xuất của AI), mỗi chuẩn được đánh dấu *có sửa tay*. | Thao tác | CB.02 | CB.02 |

---

## 5. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ---- | ---- | ----- | --- |
| FC.LMSC.CDR.NL.01 | **Tệp đề cương sai định dạng hoặc vượt giới hạn dung lượng (`E-LM-13`):** Tại `CB.04`, nếu tệp không phải `.pdf`/`.docx` hoặc dung lượng vượt giới hạn cấu hình (mặc định `20 MB`) → **Hệ thống** từ chối ngay khi tải lên, không tạo bản ghi đề cương và hiển thị `E-LM-13`: *"Tệp đề cương phải có định dạng .pdf hoặc .docx và không vượt quá {N} MB."* | Tự động | CB.04 | Giữ nguyên `SCR-03` |
| FC.LMSC.CDR.NL.02 | **Danh sách chuẩn không hợp lệ khi duyệt (`E-LM-14`):** Tại `CB.08`, nếu có hai chuẩn trùng mã trong cùng môn, mã chuẩn vượt `10` ký tự, phát biểu tiếng Việt rỗng hoặc vượt `500` ký tự, mức độ đóng góp không thuộc `I`/`R`/`M`, tổng tỉ trọng các thành phần đánh giá khác `100%`, hoặc tổng số chuẩn vượt `20` → **Hệ thống** từ chối lưu, bôi đỏ đúng dòng vi phạm và hiển thị `E-LM-14`: *"Danh sách chuẩn đầu ra chưa hợp lệ. Vui lòng kiểm tra lại các dòng được đánh dấu."* | Tự động | CB.08 | Giữ nguyên `CB.06` |
| FC.LMSC.CDR.NL.03 | **Dịch vụ bóc tách đề cương gián đoạn sau 3 lần tự thử lại (`E-LM-15`):** Tại `CB.05`, nếu dịch vụ AI lỗi hoặc quá thời gian chờ sau `3` lần hệ thống tự thử lại → **Hệ thống** chuyển đề cương sang trạng thái **Lỗi xử lý**, giữ nguyên đề cương và danh sách chuẩn đang có hiệu lực, hiển thị `E-LM-15`: *"Không thể bóc tách chuẩn đầu ra do dịch vụ xử lý đang bận. Vui lòng nhấn 'Thử lại' hoặc nhập danh sách bằng tay."* kèm nút **Thử lại** và gợi ý thêm chuẩn bằng tay (`TD.06`). | Tự động | CB.05 | Giữ nguyên `SCR-03` |
| FC.LMSC.CDR.NL.04 | **Không bóc tách được chuẩn đầu ra nào từ đề cương:** Tại `CB.05`, nếu AI đọc được tệp nhưng không nhận diện được mục chuẩn đầu ra nào → **Hệ thống** chuyển đề cương sang *Chờ duyệt* với danh sách rỗng và hiển thị thông báo: *"Không tìm thấy mục Chuẩn đầu ra trong đề cương. Vui lòng kiểm tra lại tệp hoặc thêm chuẩn bằng tay."*, đồng thời mở sẵn biểu mẫu thêm chuẩn tay. | Tự động | CB.05 | TD.06 |
| FC.LMSC.CDR.NL.05 | **Giảng viên không còn phụ trách lớp đang hoạt động nào của môn (`E-LM-12`):** Tại `CB.02`, nếu mọi lớp của môn mà giảng viên phụ trách đều ở trạng thái *Đã kết thúc* → **Hệ thống** hiển thị danh sách chuẩn đầu ra ở chế độ **chỉ xem**, ẩn mọi nút tải đề cương, thêm, sửa và ẩn chuẩn, kèm thông báo `E-LM-12`. | Tự động | CB.02 | Giữ nguyên `SCR-03` |
| FC.LMSC.CDR.NL.07 | **Chương trong đề cương chưa khớp danh mục chương của môn:** Tại `CB.06`, nếu một chương trong bảng *Nội dung giảng dạy* không khớp chương nào trong danh mục chương đã khai của môn (`FC.LMSC.DMC`) → **Hệ thống** tách riêng các dòng chưa khớp vào mục *Chương chưa khớp danh mục*, mỗi dòng kèm hai lựa chọn **Chọn chương có sẵn** hoặc **Tạo chương mới**, và **khóa nút *Duyệt danh sách*** cho tới khi mọi dòng chưa khớp đã được xử lý hoặc được giảng viên chủ động bỏ qua. | Tự động | CB.06 | CB.07 |
| FC.LMSC.CDR.NL.06 | **Xóa chuẩn đầu ra đã có dữ liệu tham chiếu (`E-LM-03`):** Tại `CB.02`, nếu giảng viên bấm **Xóa** một chuẩn đã được câu hỏi trắc nghiệm, tiêu chí barem hoặc chặng lộ trình gắn vào → **Hệ thống** chặn xóa, hiển thị `E-LM-03` kèm số lượng dữ liệu đang tham chiếu và gợi ý dùng thao tác **Ẩn** (`TD.03`). | Tự động | CB.02 | Giữ nguyên `SCR-03` |

---

## 6. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ---------------- | -------- |
| 1 | BR.CDR.01 | **Phạm vi cấp môn và quyền chỉnh sửa (Tham chiếu `BR-15`, `BR-16` của `MD.LMSC`):** Chuẩn đầu ra và đề cương gắn với **Môn học gốc**, dùng chung cho mọi lớp học phần của môn. Chỉ giảng viên đang phụ trách ít nhất `01` lớp *Đang hoạt động* của môn được tải đề cương, thêm, sửa hoặc ẩn chuẩn (`E-LM-12`); nhiều giảng viên cùng dạy một môn không khóa lẫn nhau, thay đổi lưu sau có hiệu lực. Mọi thay đổi đều ghi nhật ký kiểm toán. | Hệ thống |
| 2 | BR.CDR.02 | **AI đề xuất - Giảng viên quyết (Tham chiếu `BR-15` của `MD.LMSC`):** Danh sách chuẩn đầu ra do AI bóc tách luôn ở trạng thái *Chờ duyệt* và **không có hiệu lực** cho tới khi giảng viên bấm *Duyệt danh sách*. Trong lúc bản mới đang xử lý, chờ duyệt, bị lỗi hoặc bị hủy, đề cương và danh sách chuẩn của bản trước vẫn giữ nguyên hiệu lực để `MD.QLTN`, `MD.CBTL`, `MD.LTHT` không bị gián đoạn. | Hệ thống |
| 3 | BR.CDR.03 | **Ràng buộc dữ liệu của chuẩn đầu ra (Tham chiếu `BR-16` của `MD.LMSC`):** Mã chuẩn tối đa `10` ký tự và duy nhất trong môn, nội dung phát biểu từ `1` đến `500` ký tự, mỗi chuẩn mang đúng `01` mức Bloom trong ba giá trị *Nhận biết* / *Thông hiểu* / *Vận dụng*, mỗi môn tối đa `20` chuẩn (`E-LM-14`). Mức Bloom dùng chung thang với `MD.QLTN` để đối chiếu được mức của câu hỏi với mức mà chuẩn yêu cầu. | Hệ thống |
| 4 | BR.CDR.04 | **Bảo toàn nhãn chuẩn đã gắn (Tham chiếu `BR-16` của `MD.LMSC`):** Chuẩn đã được câu hỏi, tiêu chí barem hoặc chặng lộ trình tham chiếu chỉ được chuyển *Đã ẩn*, không được xóa (`E-LM-03`). Sửa nội dung phát biểu hoặc mức Bloom của chuẩn không làm mất nhãn chuẩn trên dữ liệu cũ; thay đề cương phiên bản mới cũng hợp nhất theo mã chuẩn thay vì xóa và tạo lại. | Hệ thống |

---

## 7. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `FC.LMSC.CDR.XX` với `XX` = STT (2 chữ số). Màn hình áp dụng: `SCR-03` (*Không gian lớp học phần*), tab **Chuẩn đầu ra môn học**.

### 7.1. Danh sách thành phần giao diện (UI Controls)

| STT | Code | Tên trường / Thành phần | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ----------------------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 1 | FC.LMSC.CDR.01 | Khung thông tin đề cương hiện hành | Khung thông tin | Không áp dụng | Không áp dụng | Hiển thị tên tệp, phiên bản, người tải, thời gian và trạng thái xử lý | N | Y | N | Trạng thái: *Đang xử lý*, *Chờ duyệt*, *Đã duyệt*, *Lỗi xử lý*, *Đã hủy*, *Đã thay thế*; có liên kết mở tệp gốc để đối chiếu | Ẩn khi môn chưa có đề cương |
| 2 | FC.LMSC.CDR.02 | Nút Tải đề cương / Thay đề cương | Nút hành động chính & Hộp chọn tệp | Tệp tin | 20 MB | Nhận `.pdf`, `.docx`; chuyển trạng thái *Đang tải lên* khi gửi | N | N | N | Giới hạn dung lượng lấy từ cấu hình hệ thống, mặc định `20 MB` (`E-LM-13`) | Ẩn với giảng viên chỉ-xem (`NL.05`) |
| 3 | FC.LMSC.CDR.03 | Thẻ Chuẩn đầu ra — bảng danh sách | Data Table | Không áp dụng | Không áp dụng | Sắp xếp theo thứ tự trong đề cương | Y | N | N | Các cột: `STT`, `Mã CĐR`, `Phát biểu (VI)`, `Phát biểu (EN)`, `Liên kết PLO`, `Mức độ đóng góp`, `Mức Bloom (suy luận)`, `Số câu hỏi đang gắn`, `Trạng thái`, `Thao tác` | Dòng *Đã ẩn* hiển thị mờ |
| 4 | FC.LMSC.CDR.04 | Thẻ Ánh xạ chương — bảng chương sang chuẩn | Data Table | Không áp dụng | Không áp dụng | Nhóm theo chương, sắp xếp theo thứ tự chương | Y | N | N | Các cột: `Chương (theo đề cương)`, `Chương trong danh mục môn`, `Chuẩn đầu ra phục vụ`, `Nguồn`; dòng chưa khớp danh mục tách riêng (`NL.07`) | Nguồn: *Đề cương* hoặc *Giảng viên nối* |
| 5 | FC.LMSC.CDR.05 | Thẻ Ma trận đánh giá — thành phần và hình thức | Data Table | Không áp dụng | Không áp dụng | Hiển thị dạng ma trận chuẩn đầu ra nhân thành phần đánh giá | Y | N | N | Hàng là chuẩn đầu ra, cột là thành phần đánh giá kèm tỉ trọng; mỗi ô liệt kê các hình thức áp dụng | Tổng tỉ trọng phải bằng `100%` |
| 6 | FC.LMSC.CDR.06 | Ô nhập Mã chuẩn đầu ra | Ô nhập văn bản | Chuỗi ký tự | 10 | Mặc định rỗng; tự cắt khoảng trắng hai đầu | Y | N | Y | Duy nhất trong môn, trích nguyên văn đề cương, ví dụ `CLO1` (`E-LM-14`) | |
| 7 | FC.LMSC.CDR.07 | Ô nhập Phát biểu tiếng Việt và tiếng Anh | Hai ô nhập văn bản nhiều dòng | Chuỗi ký tự | 500 | Tiếng Việt bắt buộc, tiếng Anh tùy chọn | Y | N | N | Chép nguyên văn phát biểu trong đề cương (`E-LM-14`) | Môn dạy tiếng Anh vẫn giữ đủ hai bản |
| 8 | FC.LMSC.CDR.08 | Hộp chọn Mức độ đóng góp | Hộp chọn một giá trị | Chuỗi ký tự | 1 | Mặc định rỗng, bắt buộc chọn trước khi lưu | Y | N | N | 3 giá trị `I` (Giới thiệu) / `R` (Củng cố) / `M` (Thành thạo), trích từ đề cương | Theo `BR.CDR.03` |
| 9 | FC.LMSC.CDR.09 | Hộp chọn Mức Bloom (suy luận) | Hộp chọn một giá trị | Chuỗi ký tự | 30 | AI điền sẵn giá trị đề xuất, giảng viên sửa được | N | N | N | 3 giá trị *Nhận biết* / *Thông hiểu* / *Vận dụng*; hiển thị chú thích *"do hệ thống suy từ phát biểu chuẩn, không có trong đề cương"* | Dùng cho `MD.QLTN` đối chiếu mức câu hỏi |
| 10 | FC.LMSC.CDR.10 | Ô nhập Liên kết PLO | Ô nhập văn bản | Chuỗi ký tự | 100 | Mặc định rỗng | N | N | N | Danh sách mã chuẩn đầu ra chương trình, ví dụ `PLO 01, PLO 02, PLO 03` | Trích từ đề cương |
| 11 | FC.LMSC.CDR.11 | Nút Duyệt danh sách | Nút hành động chính | Không áp dụng | Không áp dụng | Chỉ hiện khi đề cương ở trạng thái *Chờ duyệt*; khóa khi còn dòng chương chưa khớp | N | N | N | Kích hoạt kiểm tra hợp lệ toàn bộ ba thẻ (`CB.08`) | Theo `NL.07` |
| 12 | FC.LMSC.CDR.12 | Nút Hủy kết quả bóc tách | Nút hành động phụ | Không áp dụng | Không áp dụng | Chỉ hiện khi đề cương ở trạng thái *Chờ duyệt* | N | N | N | Giữ nguyên kết quả đang có hiệu lực (`TD.05`) | |
| 13 | FC.LMSC.CDR.13 | Nhóm nút + Thêm chuẩn, Sửa, Ẩn, Xóa trên từng dòng | Nhóm nút thao tác | Không áp dụng | Không áp dụng | Nút *Xóa* chỉ bật khi chuẩn chưa có dữ liệu tham chiếu | N | N | N | Xóa chuẩn đã dùng bị chặn kèm gợi ý *Ẩn* (`E-LM-03`, `NL.06`) | |
| 14 | FC.LMSC.CDR.14 | Khung thông báo lỗi và trạng thái xử lý | Khung cảnh báo | Chuỗi ký tự | 350 | Ẩn mặc định | N | Y | N | Hiển thị nguyên văn `E-LM-03`, `E-LM-12`, `E-LM-13`, `E-LM-14`, `E-LM-15` | Đáp ứng `AC.17`..`AC.20` |

### 7.2. Danh sách trường dữ liệu (Data Dictionary / Fields)

| STT | Code | Tên trường dữ liệu | Thực thể nghiệp vụ | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ------------------ | ------------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 15 | FC.LMSC.CDR.15 | Mã định danh đề cương | Đề cương môn học (`CourseSyllabus`) | Chuỗi định danh duy nhất | 36 | Sinh tự động khi tải lên | Y | Y | Y | Khóa chính của bản ghi đề cương | |
| 16 | FC.LMSC.CDR.16 | Khóa định vị tệp đề cương | Đề cương môn học (`CourseSyllabus`) | Chuỗi ký tự | 255 | Sinh khi lưu tệp vào kho đối tượng | Y | Y | Y | Trỏ tới tệp gốc để giảng viên mở đối chiếu khi duyệt | |
| 17 | FC.LMSC.CDR.17 | Trạng thái xử lý đề cương | Đề cương môn học (`CourseSyllabus`) | Chuỗi ký tự | 30 | Mặc định *Đang tải lên* | Y | Y | N | Vòng đời: *Đang tải lên* → *Chờ xử lý* → *Đang xử lý* → *Chờ duyệt* → *Đã duyệt*; nhánh lỗi *Lỗi xử lý*, *Đã hủy*; bản cũ chuyển *Đã thay thế* | Theo `BR.CDR.02` |
| 18 | FC.LMSC.CDR.18 | Số chuẩn đầu ra AI bóc tách được | Đề cương môn học (`CourseSyllabus`) | Số nguyên | Không áp dụng | Cập nhật khi AI trả kết quả | N | Y | N | Bằng `0` ứng với trường hợp `NL.04` | |
| 19 | FC.LMSC.CDR.19 | Số lần dịch vụ AI tự thử lại | Đề cương môn học (`CourseSyllabus`) | Số nguyên | Không áp dụng | Mặc định `0`, tối đa `3` theo cấu hình hệ thống | N | Y | N | Vượt ngưỡng chuyển *Lỗi xử lý* (`E-LM-15`) | |
| 20 | FC.LMSC.CDR.20 | Mã định danh chuẩn đầu ra | Chuẩn đầu ra (`CourseOutcome`) | Chuỗi định danh duy nhất | 36 | Sinh tự động khi tạo chuẩn | Y | Y | Y | Khóa chính; các phân hệ đánh giá trỏ về khóa này khi gắn chuẩn cho câu hỏi | |
| 21 | FC.LMSC.CDR.21 | Mã chuẩn đầu ra theo đề cương | Chuẩn đầu ra (`CourseOutcome`) | Chuỗi ký tự | 10 | Bắt buộc nhập | Y | N | Y | Duy nhất trong phạm vi một môn học, ví dụ `CLO1` (`E-LM-14`) | Hiển thị trên nhãn câu hỏi |
| 22 | FC.LMSC.CDR.22 | Phát biểu chuẩn đầu ra tiếng Việt | Chuẩn đầu ra (`CourseOutcome`) | Chuỗi ký tự | 500 | Bắt buộc nhập | Y | N | N | Chép nguyên văn từ đề cương; sửa nội dung không làm mất nhãn chuẩn đã gắn | |
| 23 | FC.LMSC.CDR.23 | Phát biểu chuẩn đầu ra tiếng Anh | Chuẩn đầu ra (`CourseOutcome`) | Chuỗi ký tự | 500 | Tùy chọn, rỗng nếu đề cương chỉ có một ngôn ngữ | N | N | N | Giữ nguyên văn cho môn giảng dạy bằng tiếng Anh | |
| 24 | FC.LMSC.CDR.24 | Chuẩn đầu ra chương trình liên kết | Chuẩn đầu ra (`CourseOutcome`) | Chuỗi ký tự | 100 | Tùy chọn | N | N | N | Danh sách mã PLO trong đề cương, ví dụ `PLO 01, PLO 02, PLO 03` | Phục vụ báo cáo đối sánh chương trình |
| 25 | FC.LMSC.CDR.25 | Mức độ đóng góp vào PLO | Chuẩn đầu ra (`CourseOutcome`) | Chuỗi ký tự | 1 | Bắt buộc chọn | Y | N | N | `I` Giới thiệu / `R` Củng cố / `M` Thành thạo, trích nguyên văn đề cương | Theo `BR.CDR.03` |
| 26 | FC.LMSC.CDR.26 | Mức Bloom suy luận của chuẩn | Chuẩn đầu ra (`CourseOutcome`) | Chuỗi ký tự | 30 | AI đề xuất, giảng viên chốt | N | N | N | 3 giá trị *Nhận biết* / *Thông hiểu* / *Vận dụng*; **không có trong đề cương**, chỉ dùng để `MD.QLTN` đối chiếu mức của câu hỏi | Theo `BR.CDR.03` |
| 27 | FC.LMSC.CDR.27 | Cờ chuẩn có sửa tay | Chuẩn đầu ra (`CourseOutcome`) | Luận lý | Không áp dụng | Mặc định *Không*; bật khi giảng viên thêm tay hoặc sửa sau bóc tách | N | Y | N | Phục vụ theo dõi mức độ chính xác của bước bóc tách tự động | |
| 28 | FC.LMSC.CDR.28 | Trạng thái chuẩn đầu ra | Chuẩn đầu ra (`CourseOutcome`) | Chuỗi ký tự | 30 | Mặc định *Đang dùng* khi được duyệt | Y | Y | N | 2 trạng thái: *Đang dùng*, *Đã ẩn*; chuẩn *Đã ẩn* không xuất hiện trong danh sách chọn của dữ liệu mới | Theo `BR.CDR.04` |
| 29 | FC.LMSC.CDR.29 | Dòng ánh xạ chương sang chuẩn | Ánh xạ chương - chuẩn (`TopicOutcome`) | Chuỗi định danh duy nhất | 36 | Sinh khi bóc tách hoặc khi giảng viên nối tay | Y | Y | Y | Mỗi dòng nối `01` chương với `01` chuẩn đầu ra; một chương phục vụ được nhiều chuẩn | Căn cứ để AI gán chuẩn khi sinh đề theo chương |
| 30 | FC.LMSC.CDR.30 | Tên thành phần đánh giá | Thành phần đánh giá (`AssessmentComponent`) | Chuỗi ký tự | 150 | Bắt buộc | Y | N | N | Ví dụ *Tham dự trên lớp*, *Bài tập nhóm*, *Thi cuối kỳ* | Trích từ đề cương |
| 31 | FC.LMSC.CDR.31 | Tỉ trọng thành phần đánh giá | Thành phần đánh giá (`AssessmentComponent`) | Số thập phân | Không áp dụng | Bắt buộc, từ `0` đến `100` | Y | N | N | Tổng tỉ trọng các thành phần của môn phải bằng `100%` (`E-LM-14`) | |
| 32 | FC.LMSC.CDR.32 | Hình thức đánh giá của chuẩn | Ma trận đánh giá (`OutcomeAssessment`) | Chuỗi ký tự | 30 | Bắt buộc | Y | N | N | *Trắc nghiệm* / *Bài luận* / *Bài tập nhóm* / *Tham gia buổi học* / *Khác*; mỗi bộ ba chuẩn - thành phần - hình thức là `01` dòng | Căn cứ cảnh báo khi gắn câu trắc nghiệm vào chuẩn không đánh giá bằng trắc nghiệm |

---

## 8. Giao diện

- **Màn hình tương ứng trên User Flow:** `SCR-03` (*Không gian lớp học phần*), tab **Chuẩn đầu ra môn học** — đặt cạnh tab *Tài liệu học phần* vì cả hai đều quản lý dữ liệu cấp môn.
- **Thiết bị hỗ trợ:** Máy tính để bàn (*Desktop*) và Máy tính bảng (*Tablet*).

---

## 9. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | -------------- | --------------- | ----- |
| MD.LMSC | Bước 8 | Thao tác / Tự động | Giảng viên đã đăng nhập và đang phụ trách ít nhất `01` lớp học phần *Đang hoạt động* của môn. | Môn học có danh sách chuẩn đầu ra *Đang dùng* kèm mức độ đóng góp I/R/M, ánh xạ chương sang chuẩn và ma trận kiểm tra đánh giá, sẵn sàng cho `MD.QLTN`, `MD.CBTL` và `MD.LTHT` gắn chuẩn cho câu hỏi, tiêu chí barem và chặng lộ trình. | Giảng viên tải đề cương, hệ thống bóc tách ba bảng bằng AI, giảng viên đối chiếu với đề cương gốc, sửa và duyệt. |
