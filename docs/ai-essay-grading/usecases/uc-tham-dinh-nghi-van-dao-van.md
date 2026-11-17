# UC-EG-04: Thẩm định nghi vấn đạo văn nội bộ lớp

## 1. Thông tin chung
- **Tên Use Case:** Thẩm định nghi vấn đạo văn nội bộ lớp
- **Mã Use Case:** `UC-EG-04`
- **Mức độ (Level):** 🌊 Hải trình (Sea-level - Mục tiêu người dùng)
- **Tác nhân chính (Primary Actor):** Giảng viên phụ trách lớp học phần
- **Tác nhân phụ / Hệ thống (Supporting Actors):** Hệ thống AI Essay Grading
- **Bối cảnh & Mục đích:** Cung cấp cho giảng viên không gian đối chiếu trực quan song song 2 cột (`SCR-EG-03-M2`) giữa các bài nộp trong cùng lớp học phần bị hệ thống gắn cờ đỏ `Nghi vấn đạo văn (≥ 80%)`, hiển thị dấu thời gian nộp bài của từng sinh viên và các đoạn văn trùng lặp được bôi đỏ đồng bộ. Giảng viên trực tiếp đưa ra quyết định học vụ: mở chấm điểm để xử lý vi phạm quy chế hoặc xác nhận đã thẩm định để giữ nguyên điểm.

## 2. Tiền điều kiện (Pre-conditions)
- Giảng viên đã đăng nhập thành công vào hệ thống và có quyền phụ trách lớp học phần tương ứng (`BR-12`).
- Bài tập tự luận đã có ít nhất một cặp bài nộp bị tiến trình AI phát hiện có độ tương đồng ngữ nghĩa đạt từ `80.0%` trở lên và được gắn cờ đỏ `🚩 Nghi vấn đạo văn (≥ 80%)` (`FC.CBTL.CTD`, `BR-07`).

## 3. Hậu điều kiện (Post-conditions)
- **Hậu điều kiện tối thiểu (Minimal Guarantees):** Cờ nghi vấn đạo văn và các đoạn văn trùng lặp được lưu giữ nguyên trạng để giảng viên có thể xem lại bất kỳ lúc nào; hệ thống tuyệt đối không tự ý trừ điểm hay hủy bài thi của sinh viên nếu không có thao tác của giảng viên (`BR.DCD.02`).
- **Hậu điều kiện thành công (Success Guarantees):**
  - Cặp bài nộp được cập nhật trạng thái cờ thành `Đã thẩm định đạo văn ({S}%)` và được gỡ khỏi danh sách cảnh báo tồn đọng khi công bố điểm cả lớp (`FC.CBTL.CBD.TD.02`).
  - Trường hợp giảng viên quyết định xử lý điểm vi phạm, bài nộp được điều hướng sang Không gian chấm 2 cột (`SCR-EG-04`) để lưu điểm mới và nhận xét kỷ luật.

## 4. Luồng sự kiện chính (Main Success Scenario)
1. Giảng viên truy cập Bảng điều khiển tiến độ chấm bài `SCR-EG-03` (hoặc đang mở Không gian chấm 2 cột `SCR-EG-04`).
2. Giảng viên nhấp vào huy hiệu cờ đỏ **🚩 Nghi vấn đạo văn ({S}%)** trên dòng bài nộp của Sinh viên A.
3. Hệ thống kiểm tra quyền giảng viên phụ trách lớp, truy xuất văn bản bài làm của Sinh viên A, danh sách các bài nộp đối ứng có độ tương đồng `>= 80.0%` trong lớp (mặc định chọn bài có độ tương đồng cao nhất là Sinh viên B) cùng danh sách các đoạn văn trùng khớp đã được đánh dấu (`FC.CBTL.DCD.CB.02`).
4. Hệ thống mở hộp thoại **Đối chiếu Nghi vấn Đạo văn** (`SCR-EG-03-M2`) hiển thị:
   - Thanh tổng quan: Tỷ lệ tương đồng ngữ nghĩa (`{S}%`), mốc thời gian nộp bài chính xác (`DD/MM/YYYY HH:mm:ss`) của Sinh viên A và Sinh viên B để phân biệt người nộp trước/sau (`BR.DCD.01`).
   - Khung so sánh văn bản song song 2 cột: Cột trái hiển thị bài làm của Sinh viên A; Cột phải hiển thị bài làm của Sinh viên B với các đoạn văn trùng lặp được bôi đỏ và đánh số thứ tự cặp trùng khớp.
5. Giảng viên cuộn đọc và nhấp vào các đoạn văn bôi đỏ ở cột trái; hệ thống tự động cuộn mượt cột phải đến đúng đoạn trùng khớp tương ứng để giảng viên đối chiếu ngữ cảnh và đánh giá mức độ sao chép.
6. Giảng viên xác định điểm số hiện tại đã phản ánh đúng mức độ làm bài hoặc nội dung trùng khớp là phần trích dẫn hợp lệ, nên nhấn nút **Đánh dấu đã thẩm định (Giữ nguyên điểm)**.
7. Hệ thống cập nhật trạng thái cờ của cặp bài nộp thành **Đã thẩm định đạo văn ({S}%)**, gỡ cặp bài này khỏi danh sách cảnh báo đạo văn chưa xem xét khi công bố điểm cả lớp (`FC.CBTL.CBD.TD.02`), đóng hộp thoại `SCR-EG-03-M2` và thông báo thẩm định thành công.

## 5. Các luồng mở rộng (Extensions / Alternate Flows)
- **4a. Bài nộp trùng lặp từ 80% trở lên với nhiều hơn 1 bài khác trong lớp:**
  - 4a1. Hệ thống hiển thị hộp chọn danh sách bài đối ứng (*Combobox / Dropdown*) ở đầu cột phải.
  - 4a2. Giảng viên chuyển đổi lần lượt giữa các bài đối ứng (`Bài A ↔ Bài B: 88%`, `Bài A ↔ Bài C: 82%`) để kiểm tra toàn diện hiện tượng chia sẻ bài chéo trong lớp.
  - 4a3. Luồng tiếp tục tại bước 5.
- **6a. Giảng viên xác định có hành vi sao chép vi phạm và cần điều chỉnh điểm:**
  - 6a1. Giảng viên nhấn nút **Mở chấm & Điều chỉnh điểm bài này** (chọn xử lý bài của Sinh viên A hoặc Sinh viên B).
  - 6a2. Hệ thống đóng hộp thoại đối chiếu và mở thẳng Không gian chấm 2 cột `SCR-EG-04` của sinh viên đó (`FC.CBTL.KGC`).
  - 6a3. Giảng viên thực hiện ghi đè điểm số tiêu chí (hoặc cho điểm 0 toàn bài nếu vi phạm quy chế), bổ sung nhận xét xử phạt kỷ luật và nhấn Lưu đánh giá.
  - 6a4. Hệ thống cập nhật cờ thẩm định và lưu điểm mới; kết thúc Use Case.
- **6b. Giảng viên đóng hộp thoại mà chưa ra quyết định xử lý:**
  - 6b1. Giảng viên nhấn nút Đóng (`×`) hoặc nhấp ra ngoài hộp thoại (`FC.CBTL.DCD.NL.01`).
  - 6b2. Hệ thống đóng hộp thoại `SCR-EG-03-M2` nhưng vẫn giữ nguyên cờ đỏ `Nghi vấn đạo văn (≥ 80%)` ở trạng thái chưa thẩm định.
  - 6b3. Cặp bài này vẫn được đưa vào danh sách cảnh báo nhắc nhở khi giảng viên bấm công bố điểm toàn lớp (`FC.CBTL.CBD.TD.02`).

## 6. Quy tắc nghiệp vụ liên quan (Business Rules)
- `BR.DCD.01` / `BR-07`: Kích hoạt cờ đỏ nghi vấn khi độ tương đồng $\ge 80.0\%$. Đánh dấu cờ 2 chiều (cả bài nộp trước và bài nộp sau đều bị gắn cờ), lưu dấu thời gian nộp bài chính xác để giảng viên nhận diện nguồn sao chép.
- `BR.DCD.02` / `BR-05`: Giảng viên giữ quyền quyết định xử lý học vụ cuối cùng. Hệ thống chỉ hỗ trợ phát hiện và bôi đỏ đoạn văn; không tự động xử phạt điểm số.

## 7. Yêu cầu đặc biệt & Phi chức năng
- Đồng bộ cuộn (*Synchronized Scroll*): Khi giảng viên nhấp vào một đoạn văn trùng lặp ở cột này, cột đối ứng phải tự động cuộn đến đoạn trùng khớp trong vòng `<= 200ms`.
- Tối ưu màn hình: Giao diện so sánh 2 cột được thiết kế tối ưu trên màn hình máy tính để bàn (`Desktop >= 1024px`) với độ rộng modal linh hoạt.

## 8. Ma trận truy vết (Traceability)
- **Chức năng chi tiết (FC):** `FC.CBTL.DCD` (Đối chiếu nghi vấn đạo văn nội bộ lớp), `FC.CBTL.KGC` (Thẩm định và chấm điểm trên không gian 2 cột).
- **Màn hình giao diện:** `SCR-EG-03-M2` (Modal Đối chiếu Nghi vấn Đạo văn), `SCR-EG-04` (Không gian chấm bài 2 cột).
- **Mã lỗi liên quan:** Không phát sinh mã lỗi chặn; xử lý cờ cảnh báo rủi ro học vụ.
