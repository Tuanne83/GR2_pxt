# Use Case: Tạo bài tập tự luận và thiết lập barem tiêu chí Rubric

> Scope: Phân hệ Chấm bài tự luận theo barem điểm (`ai-essay-grading`) · Level: sea-level

## Primary Actor

Giảng viên (`Instructor`) được phân công phụ trách chính của lớp học phần.

## Stakeholders & Interests

| Stakeholder | Interest |
|---|---|
| Giảng viên phụ trách | Thiết lập nhanh đề bài tự luận kèm barem tiêu chí chuẩn xác (tận dụng AI gợi ý barem) để làm cơ sở cho AI chấm tự động và làm chuẩn chấm minh bạch cho sinh viên. |
| Sinh viên | Biết trước tiêu chí đánh giá, thang điểm cụ thể của từng ý và các mốc thời hạn nộp bài để định hướng làm bài tốt nhất. |
| Ban Quản trị Đào tạo | Đảm bảo tính nhất quán của thang điểm (chuẩn 10.0) và tuân thủ quy chế kiểm tra đánh giá của nhà trường. |

## Trigger

Giảng viên truy cập tab **Bài tập tự luận** trên màn hình Không gian lớp học (`SCR-03` / `SCR-EG-01`), nhấn nút **+ Tạo bài tập tự luận mới**.

## Preconditions

1. Giảng viên đã đăng nhập và là Giảng viên phụ trách chính của lớp học phần.
2. Lớp học phần đang ở trạng thái `Đang hoạt động`.
3. Tính năng Chấm bài tự luận AI đang được kích hoạt cho lớp (`ai_essay_enabled = true`).

## Guarantees

- **Minimal Guarantee:** Nếu giảng viên hủy bỏ, tổng điểm tiêu chí khác `10.0` hoặc thời hạn nộp/đóng không hợp lệ (`E-EG-01`), hệ thống từ chối xuất bản bài tập và bảo toàn dữ liệu hiện tại của lớp; không mở cổng nhận bài khi barem chưa chuẩn.
- **Success Guarantee:** Bản ghi `ESSAY_ASSIGNMENT` được lưu trữ ở trạng thái `published` (hoặc `draft` nếu lưu nháp), bảng barem từ 1 đến 10 tiêu chí `RUBRIC_CRITERION` có tổng điểm bằng đúng `10.0` được liên kết thành công; cổng tiếp nhận bài làm được mở cho sinh viên trong lớp học phần.

## Main Success Scenario

1. Giảng viên mở màn hình Thiết lập Bài tập tự luận (`SCR-EG-01`), nhập Tiêu đề bài tập, Đề bài chi tiết và Đáp án mẫu / dàn ý tóm tắt (`model_answer`, ẩn với sinh viên).
2. Giảng viên thiết lập các mốc thời gian: *Hạn nộp bài (Deadline)*, *Hạn đóng nhận bài (Close date $\ge$ Deadline)*, *Thời hạn tiếp nhận phúc khảo* (mặc định 7 ngày, từ 1 đến 30 ngày) và tùy chọn cho phép nộp ảnh quét bài viết tay để OCR (`allow_handwriting`).
3. Giảng viên nhấp vào nút **AI gợi ý tiêu chí barem**.
4. Dịch vụ AI chạy ngầm phân tích nội dung đề bài và đáp án tóm tắt, tự động sinh đề xuất 3 đến 5 tiêu chí barem phân cấp (`C1.1`, `C1.2`...) kèm mô tả yêu cầu và điểm số tối đa có tổng bằng đúng `10.0`.
5. Bảng tiêu chí được điền vào biểu mẫu trên màn hình; giảng viên xem xét, tinh chỉnh lại nội dung mô tả hoặc điều chỉnh điểm số từng tiêu chí sao cho tổng điểm vẫn bằng `10.0`.
6. Giảng viên nhấn nút **Xuất bản bài tập cho lớp**.
7. Hệ thống kiểm tra hợp lệ:
   - Số lượng tiêu chí nằm trong khoảng từ 1 đến 10.
   - Điểm tối đa mỗi tiêu chí $> 0.0$.
   - Tổng điểm toàn bộ các tiêu chí bằng chính xác `10.0`.
   - `Hạn đóng >= Hạn nộp > Thời điểm hiện tại`.
8. Hệ thống lưu bản ghi `ESSAY_ASSIGNMENT` ở trạng thái `published`, lưu các bản ghi `RUBRIC_CRITERION`, gửi thông báo nội bộ cho toàn bộ sinh viên trong lớp học phần và kích hoạt cổng nhận bài.

## Extensions

- **3a. Dịch vụ AI gợi ý barem tạm thời gián đoạn hoặc quá tải:**
  - 3a1. Hệ thống hiển thị thông báo nhẹ: *"Dịch vụ AI gợi ý tạm thời bận. Bạn có thể tự thiết lập bảng tiêu chí thủ công."*
  - 3a2. Giảng viên bấm nút **+ Thêm tiêu chí thủ công** để tự nhập mã, mô tả và điểm $\rightarrow$ Luồng tiếp tục tại bước 5.
- **7a. Tổng điểm các tiêu chí barem khác 10.0 điểm (`E-EG-01`):**
  - 7a1. Tổng điểm hiện tại ví dụ chỉ đạt `8.5` hoặc `10.5` điểm.
  - 7a2. Hệ thống chặn xuất bản, viền đỏ ô tổng điểm và báo lỗi `E-EG-01`: *"Tổng điểm các tiêu chí phải bằng chính xác 10.0 (Hiện tại: {Tong} đ). Vui lòng điều chỉnh lại điểm các tiêu chí."*
  - 7a3. Giảng viên cân đối lại điểm số $\rightarrow$ Luồng tiếp tục tại bước 6.
- **7b. Vượt quá 10 tiêu chí barem (`E-EG-01`):**
  - 7b1. Giảng viên cố gắng thêm tiêu chí thứ 11.
  - 7b2. Hệ thống vô hiệu hóa nút thêm tiêu chí và hiển thị cảnh báo: *"Một bài tập chỉ được phép có tối đa 10 tiêu chí barem để đảm bảo tính tập trung khi đánh giá."*
- **7c. Hạn đóng sớm hơn Hạn nộp hoặc Hạn nộp ở quá khứ (`E-EG-01`):**
  - 7c1. Hệ thống báo đỏ trường ngày giờ và hiển thị lỗi `E-EG-01`: *"Thời gian không hợp lệ: Hạn đóng nhận bài phải sau hoặc trùng với Hạn nộp và phải lớn hơn thời điểm hiện tại."*
  - 7c2. Giảng viên điều chỉnh lại mốc thời gian $\rightarrow$ Luồng tiếp tục tại bước 6.
- **Alternative Flow — Giảng viên Lưu bản nháp (Draft):**
  - AF1. Thay vì bấm Xuất bản, giảng viên bấm nút **Lưu bản nháp**.
  - AF2. Hệ thống lưu bài tập ở trạng thái `draft` mà không kiểm tra ngặt nghèo tổng điểm bằng 10.0. Bài tập chưa xuất hiện trên giao diện của sinh viên cho đến khi giảng viên hoàn tất và bấm Xuất bản sau này.

## Related Requirements

- Phủ chức năng: `FC.CBTL.TDB` thuộc `MD.CBTL`.
- Quy tắc nghiệp vụ liên quan: `BR-01` (Barem 1-10 tiêu chí, tổng 10.0, ràng buộc thời gian), `BR-12` (Quyền Giảng viên phụ trách).
- Màn hình liên quan: `SCR-EG-01`.
- Mã lỗi liên quan: `E-EG-01`.
- Thực thể CSDL: `ESSAY_ASSIGNMENT`, `RUBRIC_CRITERION`.
