# UC-EG-07: Giải quyết khiếu nại phúc khảo bài tập tự luận

## 1. Thông tin chung
- **Tên Use Case:** Giải quyết khiếu nại phúc khảo bài tập tự luận
- **Mã Use Case:** `UC-EG-07`
- **Mức độ (Level):** 🌊 Hải trình (Sea-level - Mục tiêu người dùng)
- **Tác nhân chính (Primary Actor):** Giảng viên phụ trách lớp học phần
- **Tác nhân phụ / Hệ thống (Supporting Actors):** Hệ thống AI Essay Grading, Sinh viên
- **Bối cảnh & Mục đích:** Cung cấp cho giảng viên Không gian chấm bài 2 cột ở **Chế độ xét duyệt phúc khảo** (`SCR-EG-04`) để trực tiếp đối chiếu nội dung giải trình khiếu nại của sinh viên với bài làm gốc, đưa ra quyết định chấp nhận sửa điểm hoặc từ chối giữ nguyên điểm, nhập phản hồi giải thích bắt buộc và công bố lại kết quả có lưu vết kiểm toán minh bạch.

## 2. Tiền điều kiện (Pre-conditions)
- Giảng viên đã đăng nhập thành công vào hệ thống và có quyền phụ trách lớp học phần (`BR-12`).
- Bài tập tự luận có ít nhất một bài nộp đang ở trạng thái **Đang phúc khảo** do sinh viên gửi đơn hợp lệ trước đó (`FC.CBTL.XPK`).

## 3. Hậu điều kiện (Post-conditions)
- **Hậu điều kiện tối thiểu (Minimal Guarantees):** Trạng thái bài nộp vẫn giữ nguyên *Đang phúc khảo* và dữ liệu đơn khiếu nại được bảo toàn nếu giảng viên thoát ra giữa chừng mà chưa nhấn nút Hoàn tất.
- **Hậu điều kiện thành công (Success Guarantees):**
  - Quyết định phúc khảo và nội dung phản hồi giải thích của giảng viên (tối thiểu `10` ký tự) được lưu trữ đầy đủ.
  - Điểm mới của các tiêu chí (nếu có điều chỉnh) được cập nhật và đánh dấu cờ bôi đỏ trên giao diện cả hai phía giảng viên và sinh viên (`BR-11`).
  - Ghi nhận một bản ghi chi tiết vào nhật ký kiểm toán (*Audit Log*): người duyệt, mốc thời gian, điểm cũ, điểm mới, nội dung giải trình của sinh viên và phản hồi của giảng viên.
  - Trạng thái bài nộp chuyển từ *Đang phúc khảo* sang **Đã công bố lại**.
  - Gửi thông báo thông báo kết quả giải quyết phúc khảo tới tài khoản của sinh viên.

## 4. Luồng sự kiện chính (Main Success Scenario)
1. Giảng viên nhận thông báo có đơn phúc khảo mới hoặc lọc trạng thái bài nộp là **Đang phúc khảo** trên Bảng điều khiển tiến độ chấm bài `SCR-EG-03`.
2. Giảng viên nhấp chọn bài nộp đang có đơn khiếu nại để mở thẩm định.
3. Hệ thống kiểm tra quyền giảng viên phụ trách lớp (`BR-12`), truy xuất bài làm của sinh viên, bảng điểm đã công bố trước đó cùng dữ liệu đơn phúc khảo của sinh viên (`FC.CBTL.GPK.CB.02`).
4. Hệ thống mở màn hình **Không gian chấm bài 2 cột ở Chế độ xét duyệt phúc khảo** (`SCR-EG-04`):
   - **Cột trái:** Hiển thị bài làm của sinh viên với các câu trích dẫn bằng chứng được tô màu theo barem (hoặc ảnh quét bài thi viết tay gốc).
   - **Cột phải:** Ghim cố định **Thẻ đơn phúc khảo của sinh viên** ở đầu cột (hiển thị thời gian gửi, danh sách mã tiêu chí khiếu nại và toàn văn lời giải trình 20–1.000 ký tự); làm nổi bật các thẻ tiêu chí barem mà sinh viên khiếu nại; hiển thị ô nhập phản hồi của giảng viên.
5. Giảng viên đọc kỹ nội dung giải trình của sinh viên đối chiếu với bài làm ở cột trái; nhận thấy khiếu nại là xác đáng hoặc phát hiện chấm sót khi rà soát lại:
   - Giảng viên chọn tùy chọn **Chấp nhận sửa điểm**.
   - Giảng viên nhập điểm mới cho tiêu chí khiếu nại (trong khoảng `[0.0, Điểm tối đa tiêu chí]`, bước nhảy `0.1`).
   - Giảng viên nhập nội dung **Phản hồi giải thích của Giảng viên** (độ dài tối thiểu `10` ký tự, `FC.CBTL.GPK.CB.04`).
6. Hệ thống kiểm tra hợp lệ: có ít nhất `01` tiêu chí có điểm thay đổi so với điểm ban đầu, tự động tính lại tổng điểm toàn bài, hiển thị **bôi đỏ** điểm mới (kèm nhãn điểm cũ) và kiểm tra độ dài phản hồi `>= 10` ký tự.
7. Giảng viên nhấn nút **Hoàn tất phúc khảo**.
8. Hệ thống khóa nút bấm chống gửi trùng và thực hiện giao dịch nguyên tử trong cơ sở dữ liệu:
   - Cập nhật điểm mới cho các tiêu chí và tổng điểm bài làm, bật cờ sửa điểm sau công bố (`changed_after_publish = true`).
   - Lưu nội dung phản hồi giải thích của giảng viên.
   - Ghi bản ghi vào nhật ký kiểm toán học vụ (*Score Change Log*).
   - Chuyển trạng thái bài nộp từ *Đang phúc khảo* sang **Đã công bố lại**.
9. Hệ thống gửi thông báo nội bộ báo kết quả phúc khảo tới tài khoản của sinh viên và điều hướng giảng viên quay lại màn hình Bảng điều khiển tiến độ `SCR-EG-03`.

## 5. Các luồng mở rộng (Extensions / Alternate Flows)
- **5a. Giảng viên từ chối yêu cầu phúc khảo và giữ nguyên điểm số ban đầu:**
  - 5a1. Sau khi đối chiếu lại bài làm và barem, giảng viên nhận định đánh giá ban đầu đã hoàn toàn chính xác (`FC.CBTL.GPK.TD.01`).
  - 5a2. Giảng viên chọn tùy chọn **Từ chối phúc khảo (Giữ nguyên điểm cũ)**.
  - 5a3. Hệ thống khóa các ô nhập điểm và khôi phục về điểm số ban đầu (không gắn cờ bôi đỏ).
  - 5a4. Giảng viên bắt buộc nhập nội dung **Phản hồi giải thích lý do giữ nguyên điểm** (tối thiểu `10` ký tự).
  - 5a5. Giảng viên nhấn nút **Hoàn tất phúc khảo**.
  - 5a6. Hệ thống lưu phản hồi, ghi nhật ký kiểm toán, chuyển trạng thái bài nộp sang **Đã công bố lại** và gửi thông báo kết quả cho sinh viên. Kết thúc Use Case.
- **6a. Phản hồi giải thích bị để trống hoặc dưới 10 ký tự:**
  - 6a1. Giảng viên nhấn Hoàn tất phúc khảo nhưng nội dung phản hồi có độ dài dưới `10` ký tự (`FC.CBTL.GPK.NL.01`).
  - 6a2. Hệ thống chặn lưu, viền đỏ ô phản hồi và thông báo: *"Bắt buộc nhập nội dung phản hồi giải thích kết quả phúc khảo cho sinh viên (tối thiểu 10 ký tự)."*
  - 6a3. Giảng viên bổ sung nội dung phản hồi và quay lại bước 7.
- **6b. Điểm sửa ngoài khoảng hợp lệ hoặc chọn sửa điểm nhưng không thay đổi điểm số:**
  - 6b1. Giảng viên nhập điểm `< 0.0` hoặc `> Điểm tối đa tiêu chí`, hoặc chọn *Chấp nhận sửa điểm* nhưng điểm tất cả các tiêu chí vẫn giữ nguyên điểm cũ (`FC.CBTL.GPK.NL.02`, `NL.03`).
  - 6b2. Hệ thống chặn hoàn tất và hiển thị cảnh báo tương ứng: yêu cầu nhập điểm trong khoảng hợp lệ hoặc yêu cầu chuyển sang tùy chọn *Từ chối (Giữ nguyên điểm)*.
  - 6b3. Giảng viên điều chỉnh lại điểm số và tiếp tục luồng.
- **6c. Trình duyệt bị mất kết nối mạng tạm thời trong lúc xét duyệt:**
  - 6c1. Mạng internet của giảng viên bị ngắt quãng giữa chừng (`FC.CBTL.GPK.NL.04`).
  - 6c2. Hệ thống bảo toàn nguyên vẹn điểm số và nội dung phản hồi đang gõ trên màn hình, hiển thị thanh cảnh báo mất kết nối mạng và tạm khóa nút Hoàn tất.
  - 6c3. Khi có mạng trở lại, thanh cảnh báo biến mất và giảng viên tiếp tục nhấn Hoàn tất.
- **7a. Giảng viên muốn hủy bỏ thao tác hoặc quay lại sau:**
  - 7a1. Giảng viên nhấn nút Quay lại danh sách trên thanh điều hướng (`FC.CBTL.GPK.NL.05`).
  - 7a2. Hệ thống hiển thị hộp thoại xác nhận hủy bỏ thay đổi chưa lưu.
  - 7a3. Giảng viên xác nhận; hệ thống điều hướng về `SCR-EG-03` và giữ nguyên trạng thái bài nộp là *Đang phúc khảo*.

## 6. Quy tắc nghiệp vụ liên quan (Business Rules)
- `BR.GPK.01` / `BR-11`: Bắt buộc Giảng viên trực tiếp xét duyệt và phản hồi tối thiểu `10` ký tự. Hệ thống tuyệt đối không áp dụng cơ chế tự động duyệt hay tự động sửa điểm phúc khảo bằng AI.
- `BR.GPK.02` / `BR-11`: Bất kỳ điểm số nào được thay đổi qua giải quyết phúc khảo bắt buộc phải được lưu vết kiểm toán đầy đủ (`old_score`, `new_score`, `changed_by`, `changed_at`, `reason`) và hiển thị **bôi đỏ** trên cả giao diện giảng viên và sinh viên (`changed_after_publish = true`).
- `BR-12`: Kiểm soát phân quyền học phần — chỉ giảng viên được phân công phụ trách lớp học phần mới có quyền giải quyết đơn phúc khảo của sinh viên lớp đó.

## 7. Yêu cầu đặc biệt & Phi chức năng
- Minh bạch học vụ: Bản ghi giải quyết phúc khảo (bao gồm đơn khiếu nại của sinh viên, điểm cũ, điểm mới và phản hồi của giảng viên) là tài liệu lưu trữ vĩnh viễn, không thể bị xóa bỏ khỏi hệ thống.
- Chống thao tác trùng lặp: Khóa nút bấm Hoàn tất phúc khảo ngay khi người dùng nhấp chuột lần đầu để ngăn chặn việc gửi nhiều yêu cầu đồng thời lên máy chủ.

## 8. Ma trận truy vết (Traceability)
- **Chức năng chi tiết (FC):** `FC.CBTL.GPK` (Giải quyết phúc khảo và cập nhật điểm bôi đỏ), `FC.CBTL.KGC` (Thẩm định và chấm điểm trên không gian 2 cột).
- **Màn hình giao diện:** `SCR-EG-04` (Không gian chấm bài 2 cột - Chế độ Xét duyệt phúc khảo), `SCR-EG-03` (Bảng điều khiển tiến độ chấm bài).
- **Mã lỗi liên quan:** Không có mã lỗi hệ thống; kiểm soát ràng buộc hợp lệ dữ liệu trực tiếp tại giao diện.
