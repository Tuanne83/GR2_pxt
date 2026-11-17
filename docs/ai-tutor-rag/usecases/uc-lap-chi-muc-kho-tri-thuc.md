# Use Case: Lập chỉ mục tài liệu vào Kho tri thức lớp học

> Scope: Phân hệ Trợ giảng ảo hỏi đáp tài liệu môn học (`ai-tutor-rag`) · Level: sea-level

## Primary Actor

Giảng viên (`Instructor`) được phân công phụ trách chính của lớp học phần.

## Stakeholders & Interests

| Stakeholder | Interest |
|---|---|
| Giảng viên phụ trách | Dễ dàng tải lên bài giảng/giáo trình môn học, kiểm soát chính xác tài liệu nào đang được AI dùng để trả lời sinh viên trong lớp mình. |
| Sinh viên | Có tài liệu chuẩn để Trợ giảng AI trả lời và mở được các trang trích dẫn tương ứng. |
| Ban Quản trị Hệ thống | Đảm bảo tệp tải lên đúng định dạng, không làm tràn bộ nhớ (giới hạn 50 MB) và quy trình embedding vào Vector DB (Qdrant) diễn ra ổn định. |

## Trigger

Giảng viên truy cập tab **Tài liệu học phần & Kho tri thức RAG** trên màn hình Không gian lớp học (`SCR-03` / `SCR-TG-03`), nhấn nút **+ Tải lên tài liệu mới** (hoặc chọn tệp có sẵn trong kho lớp để bấm **Kích hoạt chỉ mục RAG**).

## Preconditions

1. Giảng viên đã đăng nhập và là Giảng viên phụ trách chính của lớp học phần (`Single Instructor Model`).
2. Lớp học phần đang ở trạng thái `Đang hoạt động`.
3. Tính năng Trợ giảng RAG cấp lớp đang được bật (`ai_tutor_enabled = true`).

## Guarantees

- **Minimal Guarantee:** Nếu tệp tải lên không hợp lệ, dung lượng $> 50$ MB, tệp PDF quét thuần ảnh không có lớp văn bản hoặc quá trình lập chỉ mục bị lỗi/hủy giữa chừng, hệ thống tự động dọn dẹp các đoạn dữ liệu dở dang, xóa bản ghi lỗi và trả về mã lỗi `E-TR-04`; kho tri thức hiện tại của lớp được bảo toàn nguyên vẹn.
- **Success Guarantee:** Tệp PDF được lưu vào kho tài liệu lớp `COURSE_MATERIAL`, văn bản được bóc tách và cắt đoạn (300–500 từ, gối đầu 50 từ) gắn số trang, vector embedding được nạp thành công vào Vector DB; bản ghi `KNOWLEDGE_DOC` chuyển sang trạng thái `Đã sẵn sàng (ready)` và kích hoạt ô hỏi đáp cho sinh viên của lớp học phần.

## Main Success Scenario

1. Giảng viên mở màn hình Quản lý Kho tri thức lớp học (`SCR-TG-03`), kéo thả tệp giáo trình/slide bài giảng định dạng `.pdf` (dung lượng $\le 50$ MB) vào khu vực tải lên.
2. Giảng viên nhập Tiêu đề hiển thị của tài liệu, chọn Chương/Chủ đề liên quan (`COURSE_TOPIC`, tùy chọn) và nhấn **Tải lên & Lập chỉ mục**.
3. Hệ thống tạo bản ghi `COURSE_MATERIAL` và khởi tạo bản ghi `KNOWLEDGE_DOC` ở trạng thái `Đang tải lên (uploading)`.
4. Hệ thống tải tệp lên kho lưu trữ và chuyển trạng thái sang `Đang xử lý (processing)`.
5. Hệ thống kiểm tra cấu trúc tệp PDF: xác nhận tệp có lớp văn bản số chuẩn UTF-8 hợp lệ (không phải ảnh quét thuần túy).
6. Dịch vụ AI chạy ngầm thực hiện bóc tách văn bản theo từng trang, cắt nhỏ thành các đoạn từ 300 đến 500 từ (gối đầu 50 từ) kèm số trang nguồn, tạo các bản ghi `DOC_CHUNK` và sinh vector nhúng vào Qdrant phân lập theo `class_id`.
7. Hệ thống cập nhật tiến độ bóc tách trên thanh tiến trình (`0%` $\rightarrow$ `100%`).
8. Khi hoàn tất, hệ thống chuyển `index_status` của `KNOWLEDGE_DOC` sang **Đã sẵn sàng (`ready`)**, cập nhật số lượng đoạn (`chunk_count`) và thời điểm hoàn tất `indexed_at`.
9. Hệ thống gửi thông báo nội bộ cho giảng viên: *"Tài liệu {Tên tài liệu} đã được lập chỉ mục thành công và sẵn sàng phục vụ sinh viên!"*, đồng thời tự động mở khóa khung hỏi đáp Trợ giảng AI cho toàn bộ sinh viên trong lớp.

## Extensions

- **5a. Tệp tải lên là file PDF quét thuần ảnh không có lớp văn bản số (`E-TR-04`):**
  - 5a1. Hệ thống phát hiện mật độ ký tự số bằng `0`, lập tức dừng tiến trình bóc tách.
  - 5a2. Hệ thống xóa tệp rác, đánh dấu `index_status = failed`, viền đỏ khung tải và hiển thị thông báo lỗi `E-TR-04`: *"File tài liệu không hợp lệ. Vui lòng tải lên file PDF có chứa văn bản số (dung lượng dưới 50MB)."*
  - 5a3. Use case kết thúc (Minimal Guarantee).
- **5b. Tệp tải lên vượt quá dung lượng tối đa 50 MB hoặc sai định dạng (`E-TR-04`):**
  - 5b1. Hệ thống kiểm tra dung lượng `file_size_mb > 50` hoặc đuôi tệp khác `.pdf`.
  - 5b2. Hệ thống chặn tải lên ngay từ giao diện và hiển thị thông báo lỗi `E-TR-04`.
  - 5b3. Use case kết thúc.
- **7a. Quá trình xử lý embedding gặp sự cố hạ tầng hoặc dịch vụ AI bận:**
  - 7a1. Sau khi thử lại tối đa theo cấu hình hệ thống (mặc định 3 lần) mà vẫn thất bại, hệ thống chuyển trạng thái sang `Lỗi xử lý (failed)` kèm nút **Thử lại lập chỉ mục**.
  - 7a2. Giảng viên có thể bấm thử lại hoặc xóa bản ghi lỗi để tải lại.
- **Sub-flow Xóa hoặc Thay thế tài liệu bằng phiên bản mới:**
  - X1. Tại danh sách tài liệu kho tri thức, giảng viên nhấn nút **Xóa tài liệu** hoặc **Cập nhật phiên bản mới**.
  - X2. Nếu Xóa: hệ thống chuyển trạng thái `KNOWLEDGE_DOC` sang `revoked` (thu hồi chỉ mục), gỡ các vector khỏi Qdrant của lớp. Nếu lớp không còn tài liệu nào `ready`, hệ thống tự động khóa lại ô chat của sinh viên theo `BR-01`.
  - X3. Nếu Cập nhật bản mới: hệ thống tạo bản ghi mới qua `previous_version_id`, tiến hành lập chỉ mục bản mới cho tới khi đạt `ready` rồi mới thu hồi bản cũ (đảm bảo kho hỏi đáp không bị ngắt quãng).
  - X4. Use case kết thúc.

## Related Requirements

- Phủ chức năng: `FC.TGAR.KTT` thuộc `MD.TGAR`.
- Quy tắc nghiệp vụ liên quan: `BR-01` (Cô lập kho tri thức cấp lớp), `BR-02` (Ràng buộc định dạng PDF $\le 50$ MB & UTF-8), `BR-12` (Chỉ Giảng viên phụ trách lớp được quản lý).
- Màn hình liên quan: `SCR-03`, `SCR-TG-03`.
- Mã lỗi liên quan: `E-TR-04`.
- Thực thể CSDL: `COURSE_MATERIAL`, `KNOWLEDGE_DOC`, `DOC_CHUNK`.
