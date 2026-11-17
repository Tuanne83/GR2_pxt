# UC-EG-06: Xem điểm chi tiết và gửi đơn phúc khảo bài tập tự luận

## 1. Thông tin chung
- **Tên Use Case:** Xem điểm chi tiết và gửi đơn phúc khảo bài tập tự luận
- **Mã Use Case:** `UC-EG-06`
- **Mức độ (Level):** 🌊 Hải trình (Sea-level - Mục tiêu người dùng)
- **Tác nhân chính (Primary Actor):** Sinh viên
- **Tác nhân phụ / Hệ thống (Supporting Actors):** Hệ thống AI Essay Grading, Giảng viên phụ trách lớp học phần
- **Bối cảnh & Mục đích:** Cho phép sinh viên tra cứu bảng điểm phân rã theo từng tiêu chí barem của bài tập tự luận đã công bố, đối chiếu câu văn trích dẫn bằng chứng được tô sáng trực tiếp trên bài làm của mình, và thực hiện quyền gửi đơn khiếu nại phúc khảo trực tuyến (`SCR-EG-06`) trong thời hạn quy định khi nhận thấy kết quả đánh giá chưa thỏa đáng.

## 2. Tiền điều kiện (Pre-conditions)
- Sinh viên đã đăng nhập thành công vào hệ thống.
- Bài tập tự luận của chính sinh viên đang ở trạng thái **Đã công bố** hoặc **Đã công bố lại** (`FC.CBTL.XPK.CB.01`).
- Thời điểm hiện tại vẫn nằm trong thời hạn nhận phúc khảo của bài nộp (mặc định `7 ngày` kể từ lúc bài được công bố, `BR-10`).
- Sinh viên chưa từng gửi đơn phúc khảo nào trước đó cho bài tập này (`Số lần đã phúc khảo = 0`).

## 3. Hậu điều kiện (Post-conditions)
- **Hậu điều kiện tối thiểu (Minimal Guarantees):** Sinh viên xem được đầy đủ điểm số, nhận xét và bằng chứng trích dẫn của bài làm; quyền gửi phúc khảo không bị ảnh hưởng nếu sinh viên mở ngăn kéo nhưng hủy bỏ không gửi.
- **Hậu điều kiện thành công (Success Guarantees):**
  - Đơn phúc khảo (gồm danh sách tiêu chí khiếu nại và đoạn văn giải trình 20–1.000 ký tự) được lưu trữ an toàn trong hệ thống.
  - Trạng thái bài nộp chuyển từ *Đã công bố* (hoặc *Đã công bố lại*) sang **Đang phúc khảo**.
  - Quyền gửi phúc khảo cho bài tập này của sinh viên bị khóa vĩnh viễn (đạt giới hạn tối đa `01 lần/bài tập`).
  - Hệ thống gửi thông báo nội bộ tới Giảng viên phụ trách lớp học phần để tiếp nhận xử lý (`FC.CBTL.GPK`).

## 4. Luồng sự kiện chính (Main Success Scenario)
1. Sinh viên nhấp vào thông báo công bố điểm hoặc mở bài tập tự luận đã có kết quả trên giao diện học tập cá nhân.
2. Hệ thống kiểm tra quyền sở hữu bài làm (`BR-12`), tải điểm tổng kết, bảng phân rã điểm theo barem (`C1.1`, `C1.2`...), các câu văn trích dẫn bằng chứng (`evidence`) tương ứng, nhận xét của từng tiêu chí và tính toán thời gian nhận phúc khảo còn lại.
3. Hệ thống hiển thị màn hình **Xem kết quả điểm chi tiết & Bằng chứng trích dẫn** (`SCR-EG-05`):
   - Thẻ điểm tổng kết trên thang điểm `10.0`.
   - Khung hiển thị bài làm của sinh viên với các câu văn trích dẫn bằng chứng được tô màu theo từng tiêu chí barem (kèm tab xem ảnh quét gốc nếu là bài thi viết tay OCR).
   - Danh sách chi tiết từng tiêu chí barem kèm điểm số đạt được, bằng chứng và nhận xét.
   - Thẻ thông tin hạn phúc khảo hiển thị đồng hồ đếm ngược và nút **Gửi yêu cầu phúc khảo**.
4. Sinh viên đọc kỹ bằng chứng trích dẫn và lời nhận xét; nhận thấy có một hoặc nhiều tiêu chí được đánh giá chưa đúng với nội dung bài làm của mình, sinh viên nhấn nút **Gửi yêu cầu phúc khảo**.
5. Hệ thống kiểm tra hợp lệ: giờ máy chủ còn trong thời hạn nhận phúc khảo (`<= 7 ngày`) và số lần đã gửi phúc khảo bằng `0`. Hệ thống mở ngăn kéo trượt **Gửi đơn phúc khảo trực tuyến** (`SCR-EG-06`).
6. Trên ngăn kéo `SCR-EG-06`, sinh viên thực hiện:
   - Tích chọn ít nhất `01` tiêu chí barem muốn khiếu nại điểm (`FC.CBTL.XPK.06`).
   - Nhập nội dung giải trình lý do phúc khảo (độ dài từ `20` đến `1.000` ký tự sau khi cắt khoảng trắng thừa, `FC.CBTL.XPK.07`).
   - Nhấn nút **Gửi đơn phúc khảo**.
7. Hệ thống kiểm tra toàn vẹn dữ liệu: tiêu chí được chọn `>= 1`, độ dài giải trình nằm trong khoảng `[20, 1.000]` ký tự, và kiểm tra lại thời hạn theo giờ máy chủ thực tế.
8. Hệ thống thực hiện giao dịch nguyên tử trong cơ sở dữ liệu:
   - Ghi nhận bản ghi đơn phúc khảo kèm các tiêu chí khiếu nại và lời giải trình.
   - Cập nhật số lần phúc khảo của bài nộp lên `1`.
   - Chuyển trạng thái bài nộp sang **Đang phúc khảo**.
   - Khóa quyền gửi thêm đơn phúc khảo mới của sinh viên đối với bài tập này.
9. Hệ thống đóng ngăn kéo `SCR-EG-06`, hiển thị thông báo *"Đã gửi yêu cầu phúc khảo thành công. Giảng viên sẽ xem xét và phản hồi sớm"*, cập nhật giao diện `SCR-EG-05` sang trạng thái đang chờ xét duyệt và gửi thông báo tới Giảng viên phụ trách lớp.

## 5. Các luồng mở rộng (Extensions / Alternate Flows)
- **4a. Sinh viên hài lòng với điểm số và chỉ vào xem minh chứng:**
  - 4a1. Sinh viên nhấp đối chiếu các câu trích dẫn bằng chứng trên bài làm và đồng thuận với đánh giá của giảng viên/AI (`FC.CBTL.XPK.TD.01`).
  - 4a2. Sinh viên đóng màn hình mà không mở ngăn kéo phúc khảo. Kết thúc Use Case.
- **4b. Xem kết quả bài làm đã được Giảng viên giải quyết phúc khảo hoặc sửa điểm sau công bố:**
  - 4b1. Tại bước 3, nếu bài nộp đang ở trạng thái **Đã công bố lại** (`FC.CBTL.XPK.TD.02`), hệ thống hiển thị khung thông báo kết quả phúc khảo ở đầu màn hình: Quyết định của giảng viên (*Cập nhật điểm* hoặc *Giữ nguyên điểm*), nội dung phản hồi giải thích của giảng viên.
  - 4b2. Các điểm số tiêu chí và tổng điểm mới được **bôi đỏ** nổi bật trên giao diện kèm chú thích điểm cũ trước khi điều chỉnh (`BR.XPK.01`, `BR-11`).
  - 4b3. Nếu sinh viên đã dùng hết lượt phúc khảo, nút gửi đơn phúc khảo bị khóa và hiển thị thông báo hết lượt.
- **5a. Đã hết thời hạn nhận phúc khảo hoặc sinh viên đã từng gửi phúc khảo trước đó:**
  - 5a1. Hệ thống phát hiện thời điểm hiện tại đã quá thời hạn (mặc định quá 7 ngày) hoặc sinh viên đã gửi đủ 01 đơn phúc khảo (`FC.CBTL.XPK.NL.01`, `E-EG-05`).
  - 5a2. Nút mở đơn phúc khảo bị khóa; hệ thống hiển thị thông báo tương ứng:
    - Nếu quá hạn: *"Đã hết thời hạn gửi yêu cầu phúc khảo cho bài tập này."*
    - Nếu đã dùng hết lượt: *"Bạn đã sử dụng hết quyền phúc khảo cho bài tập này (tối đa 1 lần/bài tập)."*
  - 5a3. Kết thúc Use Case.
- **6a. Sinh viên hủy bỏ việc gửi đơn phúc khảo:**
  - 6a1. Sinh viên nhấn nút Hủy bỏ hoặc bấm nút Đóng trên ngăn kéo `SCR-EG-06` (`FC.CBTL.XPK.NL.04`).
  - 6a2. Hệ thống đóng ngăn kéo, giữ nguyên trạng thái bài nộp; số lượt phúc khảo của sinh viên vẫn được bảo toàn nguyên vẹn nếu còn hạn.
- **7a. Dữ liệu giải trình hoặc chọn tiêu chí không hợp lệ:**
  - 7a1. Sinh viên chưa tích chọn tiêu chí nào hoặc nội dung giải trình `< 20` ký tự hoặc `> 1.000` ký tự (`FC.CBTL.XPK.NL.02`).
  - 7a2. Hệ thống chặn gửi đơn, viền đỏ trường nhập liệu và hiển thị cảnh báo: *"Vui lòng chọn ít nhất 1 tiêu chí cần phúc khảo và nhập nội dung giải trình từ 20 đến 1.000 ký tự."*
  - 7a3. Sinh viên chỉnh sửa lại thông tin và quay lại bước 6.
- **8a. Xâm phạm phân quyền truy cập bài nộp của người khác:**
  - 8a1. Sinh viên cố tình sửa đường dẫn URL để xem bài nộp hoặc đơn phúc khảo của sinh viên khác trong lớp (`FC.CBTL.XPK.NL.03`, `BR-12`).
  - 8a2. Hệ thống phát hiện vi phạm quyền sở hữu bài làm, lập tức chặn truy cập và ghi nhận cảnh báo an ninh.

## 6. Quy tắc nghiệp vụ liên quan (Business Rules)
- `BR.XPK.01` / `BR-04`, `BR-11`: Minh bạch hóa kết quả chấm điểm. Sinh viên luôn được xem bằng chứng trích dẫn tô sáng và nhận xét chi tiết. Mọi điểm sửa sau công bố đều bắt buộc phải hiển thị **bôi đỏ** và kèm lời phản hồi của giảng viên.
- `BR.XPK.02` / `BR-10`: Mỗi sinh viên chỉ được gửi tối đa `01` yêu cầu phúc khảo cho một bài tập tự luận trong thời hạn quy định (`7 ngày` kể từ lúc công bố điểm của bài đó; quá hạn hoặc hết lượt trả về `E-EG-05`). Bắt buộc chọn ít nhất `01` tiêu chí và giải trình `20–1.000` ký tự.
- `BR-12`: Kiểm soát phân quyền dữ liệu nghiêm ngặt — sinh viên chỉ được phép xem bài làm, điểm số và gửi đơn phúc khảo cho bài nộp của chính mình.

## 7. Yêu cầu đặc biệt & Phi chức năng
- Đồng hồ đếm ngược (Countdown Timer): Hiển thị trực quan thời gian còn lại đến từng giờ/phút theo giờ đồng bộ từ máy chủ (tránh sai lệch múi giờ trên thiết bị cá nhân của sinh viên).
- Trải nghiệm Drawer: Ngăn kéo trượt `SCR-EG-06` hiển thị mượt mà trên cả thiết bị di động (`Mobile`) và máy tính để bàn (`Desktop`), tích hợp bộ đếm ký tự trực tiếp theo thời gian thực.

## 8. Ma trận truy vết (Traceability)
- **Chức năng chi tiết (FC):** `FC.CBTL.XPK` (Xem điểm chi tiết kèm bằng chứng và gửi yêu cầu phúc khảo).
- **Màn hình giao diện:** `SCR-EG-05` (Xem kết quả điểm chi tiết & Bằng chứng trích dẫn), `SCR-EG-06` (Drawer Gửi đơn phúc khảo trực tuyến).
- **Mã lỗi liên quan:** `E-EG-05` (Hết thời hạn nhận phúc khảo hoặc đã sử dụng hết lượt phúc khảo).
