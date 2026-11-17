# UC-EG-05: Công bố bảng điểm bài tập tự luận cả lớp

## 1. Thông tin chung
- **Tên Use Case:** Công bố bảng điểm bài tập tự luận cả lớp
- **Mã Use Case:** `UC-EG-05`
- **Mức độ (Level):** 🌊 Hải trình (Sea-level - Mục tiêu người dùng)
- **Tác nhân chính (Primary Actor):** Giảng viên phụ trách lớp học phần
- **Tác nhân phụ / Hệ thống (Supporting Actors):** Hệ thống AI Essay Grading
- **Bối cảnh & Mục đích:** Cho phép giảng viên xem xét phân phối phổ điểm tổng thể của toàn lớp trên hộp thoại trực quan (`SCR-EG-03-M1`), hệ thống tự động bóc tách và bảo vệ các bài đang bị chấm lỗi hoặc đang chấm để giữ lại xử lý sau, đồng thời phê duyệt và phát hành điểm chính thức một chạm cho toàn bộ các bài nộp hợp lệ, khởi tạo thời hạn nhận phúc khảo cho từng sinh viên.

## 2. Tiền điều kiện (Pre-conditions)
- Giảng viên đã đăng nhập và có quyền phụ trách lớp học phần (`BR-12`).
- Bài tập tự luận đã có ít nhất `01` bài nộp hợp lệ đang ở trạng thái *Chờ GV duyệt* hoặc *Đã duyệt* (`FC.CBTL.CBD.CB.02`).

## 3. Hậu điều kiện (Post-conditions)
- **Hậu điều kiện tối thiểu (Minimal Guarantees):** Trạng thái các bài nộp không bị thay đổi nếu giảng viên hủy bỏ thao tác; các bài thi đang ở trạng thái *Chấm lỗi* (`E-EG-06`) hoặc *Đang chấm* tuyệt đối không bị công bố điểm rỗng ra ngoài (`BR.CBD.02`).
- **Hậu điều kiện thành công (Success Guarantees):**
  - Toàn bộ `{N}` bài nộp hợp lệ được chuyển sang trạng thái **Đã công bố**.
  - Các bài đang ở trạng thái *Chờ GV duyệt* được chốt điểm chính thức bằng điểm AI đề xuất; các bài *Đã duyệt* giữ nguyên điểm giảng viên đã lưu.
  - Ghi nhận mốc thời gian công bố và mốc hết hạn nhận phúc khảo riêng trên từng bài nộp (`Thời điểm công bố bài + Số ngày nhận phúc khảo`, mặc định `7 ngày`, `BR-10`).
  - Gửi thông báo thông báo điểm mới tới từng sinh viên có bài vừa được công bố.

## 4. Luồng sự kiện chính (Main Success Scenario)
1. Giảng viên truy cập Bảng điều khiển tiến độ chấm bài `SCR-EG-03` của bài tập tự luận.
2. Giảng viên nhấn nút **Duyệt tất cả & Công bố điểm**.
3. Hệ thống kiểm tra điều kiện tiên quyết, tổng hợp và phân loại toàn bộ bài nộp trong lớp thành 3 nhóm (`FC.CBTL.CBD.CB.02`):
   - Nhóm `{N}` bài hợp lệ sẵn sàng công bố (trạng thái *Chờ GV duyệt* và *Đã duyệt*).
   - Nhóm `{K}` bài chưa sẵn sàng công bố (trạng thái *Chấm lỗi* và *Đang chấm*).
   - Nhóm bài đang mang cờ đỏ *Nghi vấn đạo văn (≥ 80%)* hoặc cờ vàng *OCR độ tin cậy thấp (< 80%)* chưa được giảng viên thẩm định.
4. Hệ thống mở hộp thoại **Phổ điểm & Xác nhận Công bố điểm** (`SCR-EG-03-M1`) hiển thị:
   - Các thẻ chỉ số thống kê lớp học: Điểm trung bình lớp (làm tròn nửa lên 1 chữ số thập phân), Điểm cao nhất, Điểm thấp nhất (tính trên tập bài nộp đã chấm, không tính sinh viên *Không nộp bài*).
   - Biểu đồ phân phối phổ điểm theo các khoảng: `< 4.0`, `4.0–5.4`, `5.5–6.9`, `7.0–8.4`, `8.5–10.0`.
   - Thông báo rõ số lượng `{N}` bài hợp lệ sẽ được phát hành điểm chính thức.
5. Giảng viên xem xét phổ điểm đánh giá độ phù hợp của đề thi và thang điểm, sau đó nhấn nút **Công bố các bài hợp lệ ({N} bài)**.
6. Hệ thống thực hiện giao dịch nguyên tử trong cơ sở dữ liệu:
   - Chốt điểm chính thức bằng điểm AI đề xuất cho các bài đang ở trạng thái *Chờ GV duyệt*.
   - Chuyển trạng thái `{N}` bài hợp lệ sang **Đã công bố**.
   - Lưu vết mốc thời gian công bố và hạn nhận phúc khảo riêng cho từng bài nộp (`Thời điểm công bố + 7 ngày`).
   - Giữ nguyên các bài *Chấm lỗi* và *Đang chấm* tại danh sách tồn đọng để giảng viên xử lý sau.
7. Hệ thống đóng hộp thoại `SCR-EG-03-M1`, cập nhật bảng tiến độ trên `SCR-EG-03`, hiển thị thông báo *"Đã công bố điểm cho {N} sinh viên trong lớp"* và kích hoạt tiến trình gửi thông báo nội bộ cho `{N}` sinh viên.

## 5. Các luồng mở rộng (Extensions / Alternate Flows)
- **3a. Lớp học có các bài ở trạng thái Chấm lỗi (`E-EG-06`) hoặc Đang chấm:**
  - 3a1. Tại bước 4, hệ thống hiển thị thêm khung thông báo phân tách riêng: *"Có {K} bài đang ở trạng thái Chấm lỗi / Đang chấm sẽ được tự động giữ lại để xử lý sau; hệ thống chỉ công bố {N} bài hợp lệ."* (`FC.CBTL.CBD.TD.01`).
  - 3a2. Giảng viên nhận biết rõ danh sách ngoại lệ và tiếp tục luồng tại bước 5.
- **3b. Lớp học còn bài có cờ Nghi vấn đạo văn hoặc OCR thấp chưa được thẩm định:**
  - 3b1. Tại bước 4, hệ thống hiển thị khung cảnh báo màu vàng liệt kê số lượng bài còn cờ nghi vấn chưa thẩm định (`FC.CBTL.CBD.TD.02`).
  - 3b2. Nếu giảng viên muốn rà soát trước: Bấm nút Hủy để quay lại `SCR-EG-03` và thực hiện `UC-EG-04`.
  - 3b3. Nếu giảng viên xác nhận đã nắm thông tin và vẫn muốn công bố: Tiếp tục bấm nút Công bố tại bước 5.
- **3c. Chưa có bài nộp nào chấm xong hợp lệ trong lớp:**
  - 3c1. Hệ thống phát hiện số lượng bài ở trạng thái *Chờ GV duyệt* / *Đã duyệt* bằng `0` (`FC.CBTL.CBD.NL.01`).
  - 3c2. Hệ thống không mở hộp thoại công bố mà hiển thị thông báo nhắc giảng viên chờ tiến trình AI hoàn tất hoặc chấm thủ công các bài bị lỗi. Kết thúc Use Case.
- **4a. Giảng viên hủy bỏ thao tác công bố:**
  - 4a1. Giảng viên nhấn nút Hủy bỏ hoặc bấm nút Đóng (`×`) trên hộp thoại (`FC.CBTL.CBD.NL.02`).
  - 4a2. Hệ thống đóng hộp thoại, giữ nguyên toàn bộ trạng thái bài nộp; không phát hành điểm. Kết thúc Use Case.
- **7a. Công bố bổ sung cho các bài xử lý sau (đợt 2):**
  - 7a1. Sau khi đã công bố đợt 1, giảng viên hoàn thành chấm thủ công hoặc chấm lại các bài bị lỗi (chuyển sang *Đã duyệt*).
  - 7a2. Giảng viên bấm nút **Duyệt tất cả & Công bố điểm** lần nữa (hoặc bấm *Lưu & Công bố bổ sung* tại `FC.CBTL.KGC.TD.02`).
  - 7a3. Hệ thống công bố bổ sung riêng cho các bài mới này, gán mốc hạn nhận phúc khảo `7 ngày` tính từ thời điểm công bố bổ sung của chính bài đó, không làm thay đổi hạn phúc khảo của các bài đã công bố trước (`FC.CBTL.CBD.TD.03`).

## 6. Quy tắc nghiệp vụ liên quan (Business Rules)
- `BR.CBD.01` / `BR-05`: Điểm sau khi AI chấm xong bắt buộc phải ở trạng thái *Chờ GV duyệt* và ẩn hoàn toàn với sinh viên. Chỉ phát hành điểm khi có xác nhận chủ động của giảng viên.
- `BR.CBD.02` / `BR-08`: Tự động loại trừ các bài đang *Chấm lỗi* (`E-EG-06`) và *Đang chấm* ra khỏi danh sách công bố để bảo đảm an toàn dữ liệu học vụ.
- `BR-10`: Khởi tạo thời hạn nhận phúc khảo mặc định là `7 ngày` (hoặc từ `1–30 ngày` theo cấu hình đề bài) tính riêng cho từng bài nộp từ lúc được công bố.

## 7. Yêu cầu đặc biệt & Phi chức năng
- Tính nguyên tử (Atomicity): Thao tác công bố điểm hàng loạt cho `{N}` sinh viên phải được thực hiện trong một giao dịch cơ sở dữ liệu duy nhất để tránh tình trạng công bố dở dang khi xảy ra sự cố kỹ thuật.
- Hiệu năng thống kê: Tính toán và hiển thị biểu đồ phân phối phổ điểm của lớp `<= 80` sinh viên trong thời gian `<= 500ms`.

## 8. Ma trận truy vết (Traceability)
- **Chức năng chi tiết (FC):** `FC.CBTL.CBD` (Phê duyệt hàng loạt và công bố điểm cả lớp), `FC.CBTL.KGC` (Thẩm định và chấm điểm trên không gian 2 cột).
- **Màn hình giao diện:** `SCR-EG-03` (Bảng điều khiển tiến độ chấm bài), `SCR-EG-03-M1` (Modal Phổ điểm & Xác nhận Công bố điểm).
- **Mã lỗi liên quan:** `E-EG-06` (Bài tập bị lỗi chấm được bóc tách giữ lại an toàn).
