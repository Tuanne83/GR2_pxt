# Use Case: Làm bài và nộp bài tập tự luận

> Scope: Phân hệ Chấm bài tự luận theo barem điểm (`ai-essay-grading`) · Level: sea-level

## Primary Actor

Sinh viên (`Student`) đang theo học lớp học phần.

## Stakeholders & Interests

| Stakeholder | Interest |
|---|---|
| Sinh viên | Nộp bài làm an toàn (không bị mất bài nhờ tự lưu nháp 30s), được phép nộp đè hoàn thiện bài trước hạn đóng và biết rõ trạng thái bài nộp của mình. |
| Giảng viên phụ trách | Nhận đủ bài nộp của sinh viên đúng hạn, bài thi viết tay được quét ảnh rõ nét để đối chiếu trực quan. |

## Trigger

Sinh viên mở bài tập tự luận trên Không gian lớp học (`SCR-03` / `SCR-EG-02`) và bắt đầu soạn thảo nội dung hoặc tải lên tệp bài làm.

## Preconditions

1. Sinh viên có bản ghi `CLASS_ENROLLMENT` ở trạng thái `Đang học` trong lớp học phần.
2. Bài tập tự luận đang ở trạng thái `Đã xuất bản (published)` và thời điểm hiện tại chưa vượt quá *Hạn đóng nhận bài (Close date)*.
3. Bài nộp của sinh viên chưa bị khóa để chấm.

## Guarantees

- **Minimal Guarantee:** Nếu sinh viên gặp sự cố mất mạng hoặc vô tình đóng trình duyệt khi đang làm bài, nội dung tự gõ được lưu nháp tự động mỗi 30 giây và có thanh khôi phục khi mở lại trang; nếu tệp đính kèm $> 20$ MB hoặc quá hạn đóng (`E-EG-03`), hệ thống từ chối nhận bài và giữ nguyên trạng thái cũ; mỗi sinh viên chỉ có đúng 1 bản ghi bài nộp cho mỗi bài tập.
- **Success Guarantee:** Bản ghi `ESSAY_SUBMISSION` được lưu ở trạng thái `Đã nộp (submitted)` (gắn nhãn `Nộp trễ` nếu sau Hạn nộp nhưng trước Hạn đóng); khi sinh viên bấm *Xác nhận nộp để chấm* hoặc khi chạm mốc Hạn đóng, bài nộp lập tức bị khóa (`locked_at = NOW()`), chuyển sang trạng thái `Đang chấm (grading)` và đẩy vào hàng đợi chấm bài AI.

## Main Success Scenario

1. Sinh viên mở màn hình Làm bài tự luận (`SCR-EG-02`), xem kỹ đề bài, các mốc thời gian và bảng tiêu chí barem điểm của bài tập.
2. Sinh viên soạn thảo nội dung trực tiếp vào khung soạn thảo văn bản phong phú (hệ thống tự động lưu nháp vào `draft_text` mỗi 30 giây kèm nhãn xanh *"Đã lưu nháp lúc {HH:mm}"*).
3. Sinh viên nhấp vào khu vực đính kèm tệp để tải lên tệp bài làm định dạng `.pdf` (hoặc tệp ảnh quét viết tay `.jpg`, `.png`, `.pdf` dung lượng $\le 20$ MB nếu bài tập cho phép viết tay).
4. Hệ thống kiểm tra dung lượng $\le 20$ MB và đúng định dạng, lưu tệp đính kèm và hiển thị thanh xem trước tệp.
5. Sinh viên nhấn nút **Nộp bài làm**.
6. Hệ thống tạo mới (hoặc cập nhật) bản ghi `ESSAY_SUBMISSION` ở trạng thái `Đã nộp (submitted)` kèm mốc thời gian `submitted_at = NOW()`, hiển thị thông báo xanh: *"Đã nộp bài thành công! Bạn vẫn có thể nộp đè bản mới cho đến trước hạn đóng."*.
7. Sinh viên kiểm tra lại toàn bộ bài làm và nhấn nút **Xác nhận nộp để chấm**.
8. Hệ thống hiển thị hộp thoại xác nhận: *"Sau khi xác nhận nộp để chấm, bài làm của bạn sẽ được khóa lại và chuyển thẳng đến hệ thống chấm điểm tự động. Bạn sẽ không thể nộp lại. Bạn có chắc chắn muốn nộp ngay?"*.
9. Sinh viên nhấn **Xác nhận khóa bài nộp**.
10. Hệ thống khóa bài nộp: cập nhật `locked_at = NOW()`, chuyển trạng thái `status = grading` (Đang chấm), kích hoạt tác vụ ngầm kiểm tra tương đồng và chấm AI, đồng thời cập nhật giao diện bài nộp sang chế độ chỉ đọc.

## Extensions

- **2a. Sinh viên bị mất kết nối mạng hoặc tắt trình duyệt khi đang gõ bài:**
  - 2a1. Khi mở lại màn hình `SCR-EG-02`, hệ thống phát hiện có `draft_text` được lưu tự động trong vòng 24 giờ qua.
  - 2a2. Hệ thống hiển thị thanh thông báo màu vàng ở đầu trang: *"Phát hiện bản nháp chưa nộp từ phiên trước (lưu lúc {HH:mm}). Bạn có muốn khôi phục không?"* kèm nút **Khôi phục bản nháp** và nút **Bỏ qua**.
  - 2a3. Sinh viên bấm Khôi phục $\rightarrow$ Nội dung nháp được điền lại vào khung soạn thảo. Luồng tiếp tục tại bước 2.
- **3a. Tệp đính kèm vượt quá dung lượng 20 MB hoặc sai định dạng (`E-EG-04`):**
  - 3a1. Hệ thống chặn tải lên và hiển thị thông báo lỗi `E-EG-04`: *"Tệp vượt quá 20 MB hoặc không đúng định dạng (.pdf, .jpg, .png). Vui lòng chọn tệp nhỏ hơn."*
  - 3a2. Sinh viên chọn lại tệp hợp lệ $\rightarrow$ Luồng tiếp tục tại bước 3.
- **5a. Sinh viên nộp bài sau Hạn nộp (Deadline) nhưng trước Hạn đóng (Close date):**
  - 5a1. Hệ thống tiếp nhận bài nộp bình thường nhưng tự động bật cờ `is_late = true`.
  - 5a2. Màn hình hiển thị nhãn màu cam **Nộp trễ** kèm cảnh báo thời gian trễ.
  - 5a3. Luồng tiếp tục tại bước 6.
- **6a. Sinh viên nộp đè bản mới khi bài vẫn ở trạng thái Đã nộp:**
  - 6a1. Sinh viên tải lên tệp mới hoặc sửa nội dung rồi nhấn Nộp bài.
  - 6a2. Hệ thống hiển thị hộp thoại cảnh báo ghi đè: *"Bạn đã có 1 bản nộp trước đó. Việc nộp bản mới sẽ ghi đè và thay thế hoàn toàn bản cũ. Bạn có đồng ý không?"*.
  - 6a3. Sinh viên xác nhận $\rightarrow$ Hệ thống cập nhật nội dung mới lên chính bản ghi `ESSAY_SUBMISSION` cũ và cập nhật lại `submitted_at = NOW()`. Luồng quay lại bước 6.
- **7a. Sinh viên không bấm Xác nhận khóa bài mà để đến khi chạm mốc Hạn đóng (Close date):**
  - 7a1. Đúng thời điểm chạm mốc Hạn đóng, tác vụ kiểm tra lịch trình của hệ thống tự động khóa toàn bộ các bài nộp đang ở trạng thái `submitted` của lớp (`locked_at = Close date`).
  - 7a2. Trạng thái bài nộp tự động chuyển sang `grading` (Đang chấm) và đẩy vào hàng đợi chấm AI.
- **10a. Sinh viên cố gắng nộp bài sau khi đã qua Hạn đóng nhận bài (`E-EG-03`):**
  - 10a1. Nút nộp bài bị khóa, hệ thống hiển thị thông báo lỗi `E-EG-03`: *"Bài tập đã đóng nhận bài lúc {gio_dong}. Bạn không thể nộp thêm."*
  - 10a2. Nếu sinh viên chưa từng nộp bài nào, hệ thống gán trạng thái `no_submission` (Không nộp bài). Use case kết thúc.
- **10b. Sinh viên cố gắng nộp lại khi bài đã khóa để chấm (`E-EG-02`):**
  - 10b1. Hệ thống chặn nộp và báo lỗi `E-EG-02`: *"Bài của bạn đang được chấm hoặc đã được chấm nên không thể nộp lại."*
  - 10b2. Use case kết thúc.

## Related Requirements

- Phủ chức năng: `FC.CBTL.LNB`, `FC.CBTL.CTD` thuộc `MD.CBTL`.
- Quy tắc nghiệp vụ liên quan: `BR-02` (Nộp đè trước hạn đóng, khóa khi chạm hạn đóng hoặc xác nhận), `BR-03` (Tự lưu nháp 30s, dung lượng $\le 20$ MB), `BR-09` (Chống Prompt Injection).
- Màn hình liên quan: `SCR-EG-02`.
- Mã lỗi liên quan: `E-EG-02`, `E-EG-03`, `E-EG-04`.
- Thực thể CSDL: `ESSAY_SUBMISSION`, `CRITERION_SCORE`.
