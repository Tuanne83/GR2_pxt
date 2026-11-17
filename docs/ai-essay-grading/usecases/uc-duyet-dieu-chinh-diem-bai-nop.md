# Use Case: Duyệt và điều chỉnh điểm bài nộp tự luận trên không gian 2 cột

> Scope: Phân hệ Chấm bài tự luận theo barem điểm (`ai-essay-grading`) · Level: sea-level

## Primary Actor

Giảng viên (`Instructor`) được phân công phụ trách chính của lớp học phần.

## Stakeholders & Interests

| Stakeholder | Interest |
|---|---|
| Giảng viên phụ trách | Xem nhanh bằng chứng trích dẫn và điểm AI gợi ý, dễ dàng thẩm định và điều chỉnh điểm chính xác theo chuyên môn sư phạm của mình (*Teacher-in-the-loop*). |
| Sinh viên | Nhận được đánh giá công bằng, chính xác và có nhận xét giải thích cặn kẽ từ giảng viên thay vì bị chấm máy thuần túy. |

## Trigger

Giảng viên nhấp vào một dòng bài nộp trên Bảng danh sách bài tập của lớp (`SCR-EG-03`) để mở **Không gian chấm bài 2 cột** (`SCR-EG-04`).

## Preconditions

1. Giảng viên là Giảng viên phụ trách chính của lớp học phần.
2. Bài nộp của sinh viên đang ở trạng thái `Chờ GV duyệt (pending_review)`, `Chấm lỗi (grading_error)` hoặc giảng viên muốn xem lại bài `Đã duyệt (approved)`.

## Guarantees

- **Minimal Guarantee:** Nếu giảng viên bị mất kết nối mạng khi đang chấm bài, hệ thống giữ nguyên toàn bộ dữ liệu vừa nhập trên màn hình, cảnh báo mất kết nối và tạm khóa nút Lưu để không làm mất công sức chấm; điểm số do AI đề xuất chỉ là bản nháp nội bộ, chưa công bố cho sinh viên.
- **Success Guarantee:** Điểm từng tiêu chí `CRITERION_SCORE` (từ `0.0` đến điểm tối đa) và nhận xét của giảng viên được lưu thành công; tổng điểm bài nộp `final_total_score` được tính toán lại chính xác (thang 10); bản ghi `ESSAY_SUBMISSION` chuyển sang trạng thái `Đã duyệt (approved)` kèm định danh `approved_by` của giảng viên.

## Main Success Scenario

1. Giảng viên mở màn hình Quản lý bài nộp (`SCR-EG-03`), chọn một bài nộp đang ở trạng thái **Chờ GV duyệt (`pending_review`)** để mở Không gian chấm bài 2 cột (`SCR-EG-04`).
2. Hệ thống tải toàn bộ dữ liệu bài làm và điểm AI đề xuất lên 2 cột trực quan:
   - *Cột trái (Bài làm):* Hiển thị toàn bộ nội dung bài làm của sinh viên, các câu văn được trích dẫn làm bằng chứng (`evidence`) được tự động tô màu nền tương ứng với màu của từng tiêu chí barem.
   - *Cột phải (Barem & Đánh giá):* Hiển thị danh sách các tiêu chí barem; mỗi tiêu chí hiển thị điểm AI đề xuất, câu văn bằng chứng trích nguyên văn từ bài làm và nhận xét lý do cho/trừ điểm.
3. Giảng viên đọc lướt các đoạn tô màu ở cột trái đối chiếu với nhận xét ở cột phải.
4. Tại tiêu chí `C1.2` (Điểm tối đa `3.0`), AI đề xuất `2.0` điểm kèm nhận xét sinh viên phân tích chưa sâu; giảng viên nhận thấy lập luận của sinh viên khá sáng tạo nên nhấp vào ô điểm sửa thành `2.5` điểm và nhập thêm nhận xét động viên.
5. Hệ thống tự động tính lại tổng điểm chốt của bài làm (`final_total_score` cập nhật tức thì theo thời gian thực).
6. Giảng viên nhấn nút **Lưu đánh giá bài này & Tiếp tục**.
7. Hệ thống lưu bản ghi điểm các tiêu chí và nhận xét mới, cập nhật `ESSAY_SUBMISSION`: đặt `status = approved`, lưu `approved_by = ID_GiangVien`, `approved_at = NOW()`.
8. Hệ thống hiển thị thông báo nhẹ *"Đã duyệt bài nộp của sinh viên {Tên SV} thành công!"* và tự động chuyển sang bài nộp tiếp theo trong danh sách cần duyệt.

## Extensions

- **2a. Bài nộp là ảnh quét bài viết tay tiếng Việt (Phạm vi mở rộng):**
  - 2a1. Cột trái cung cấp 2 tab: tab *Văn bản OCR nhận diện* và tab *Ảnh quét bài thi gốc*.
  - 2a2. Giảng viên có thể bật tab ảnh gốc, sử dụng các công cụ phóng to, thu nhỏ, xoay ảnh để đọc trực tiếp chữ viết tay của sinh viên và đối chiếu với bảng barem ở cột phải.
  - 2a3. Luồng tiếp tục tại bước 3.
- **2b. Bài thi viết tay có độ tin cậy nhận diện OCR thấp dưới 80%:**
  - 2b1. Hệ thống tự động gắn cờ vàng cảnh báo **Độ tin cậy OCR thấp (<80%)** ở đầu bài nộp.
  - 2b2. Hệ thống tự động mở sẵn tab ảnh quét bài thi gốc để giảng viên thẩm định trực quan.
  - 2b3. Luồng tiếp tục tại bước 3.
- **2c. Bài nộp đang ở trạng thái Chấm lỗi (`grading_error` do AI quá tải hoặc quá 3 lần retry):**
  - 2c1. Trên bảng danh sách bài nộp, giảng viên có 2 lựa chọn: nhấn nút **Chấm lại bằng AI** (hệ thống đẩy lại bài vào hàng đợi chấm ngầm) hoặc nhấn nút **Chấm thủ công**.
  - 2c2. Nếu chọn Chấm thủ công: hệ thống mở Không gian 2 cột với bảng barem trống (chưa có điểm); giảng viên đọc toàn văn bài làm ở cột trái và tự nhập điểm từng tiêu chí cùng nhận xét ở cột phải.
  - 2c3. Sau khi nhập đủ điểm, giảng viên bấm Lưu $\rightarrow$ Hệ thống chuyển trạng thái sang `Đã duyệt (approved)` và đánh dấu `is_manual = true`. Luồng tiếp tục tại bước 7.
- **4a. Giảng viên nhập điểm tiêu chí vượt quá điểm tối đa hoặc số âm:**
  - 4a1. Hệ thống chặn nhập, viền đỏ ô điểm và hiển thị cảnh báo: *"Điểm tiêu chí phải nằm trong khoảng từ 0.0 đến {Diem_Toi_Da}."*
  - 4a2. Giảng viên điều chỉnh lại điểm hợp lệ $\rightarrow$ Luồng tiếp tục tại bước 5.
- **6a. Giảng viên bị mất kết nối mạng khi đang chấm dở dang:**
  - 6a1. Hệ thống hiển thị thanh thông báo màu đỏ cảnh báo mất mạng và tạm khóa nút Lưu.
  - 6a2. Toàn bộ các giá trị điểm và nhận xét giảng viên vừa nhập trên giao diện được giữ nguyên trạng thái.
  - 6a3. Khi mạng được kết nối lại, hệ thống mở khóa nút Lưu để giảng viên lưu bình thường.

## Related Requirements

- Phủ chức năng: `FC.CBTL.QLC`, `FC.CBTL.KGC` thuộc `MD.CBTL`.
- Quy tắc nghiệp vụ liên quan: `BR-04` (Trích xuất bằng chứng & Chấm thủ công), `BR-05` (Teacher-in-the-loop, lưu trạng thái khi mất mạng), `BR-06` (Hỗ trợ OCR bài viết tay), `BR-08` (Xử lý bài Chấm lỗi).
- Màn hình liên quan: `SCR-EG-03`, `SCR-EG-04`.
- Thực thể CSDL: `ESSAY_SUBMISSION`, `CRITERION_SCORE`.
