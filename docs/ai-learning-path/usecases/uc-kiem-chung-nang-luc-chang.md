# Use Case: Làm bài kiểm chứng năng lực mở khóa chặng tuần

> Scope: Phân hệ Lộ trình học tập cá nhân hóa (`ai-learning-path`) · Level: sea-level

## Primary Actor

Sinh viên (`Student`) đang theo học lớp học phần.

## Stakeholders & Interests

| Stakeholder | Interest |
|---|---|
| Sinh viên | Kiểm tra thực tế mức độ nắm vững kiến thức của chặng tuần, mở khóa nội dung tuần tiếp theo khi đạt yêu cầu hoặc được hướng dẫn ôn tập lại chính xác phần bị sai. |
| Giảng viên phụ trách | Bảo đảm sinh viên thực sự hiểu bài trước khi chuyển sang chương mới (*Mastery Learning*), phát hiện sớm sinh viên bị hổng kiến thức để can thiệp. |

## Trigger

Sinh viên nhấp vào nút **Làm bài kiểm tra kiểm chứng (15 phút)** trên thẻ chặng tuần đang mở (`SCR-LP-02`).

## Preconditions

1. Chặng tuần tương ứng đang ở trạng thái `Đang học (learning)` hoặc `Cần ôn tập lại (needs_review)`.
2. Lớp học phần đang ở trạng thái `Đang hoạt động`.

## Guarantees

- **Minimal Guarantee:** Nếu sinh viên bị rớt mạng khi làm bài, các đáp án đã chọn được lưu tự động liên tục và cho phép tiếp tục làm khi kết nối lại (nếu thời gian 15 phút chưa hết); nếu hết giờ hệ thống tự động nộp bài; không bao giờ lấy câu hỏi từ danh mục Đề thi chính thức để đảm bảo an toàn đề thi.
- **Success Guarantee:** Hệ thống chấm điểm ngay sau khi nộp:
  - Nếu đạt $\ge 70\%$ (`7.0/10`): Đánh dấu tích xanh `Hoàn thành (completed)`, đặt lại bộ đếm trượt liên tiếp về `0` (tự động gỡ cờ *Cần trợ giúp* nếu có) và mở khóa tuần kế tiếp.
  - Nếu chưa đạt $< 70\%$: Chuyển chặng sang `needs_review`, giữ khóa tuần sau, chỉ rõ câu sai và trang bài giảng cần đọc lại; nếu trượt liên tiếp $\ge 3$ lần thì tự động gắn cờ *Cần trợ giúp* gửi tới giảng viên.

## Main Success Scenario (Luồng Đạt bài kiểm chứng)

1. Sinh viên nhấn nút **Làm bài kiểm tra kiểm chứng** tại thẻ Tuần 1.
2. Hệ thống bốc ngẫu nhiên `10` câu hỏi trắc nghiệm đã duyệt mang nhãn *Đánh giá quá trình (Quiz tuần)* thuộc đúng `topic_id` của chủ đề từ ngân hàng câu hỏi `MD.QLTN` (tuyệt đối không lấy câu mang nhãn *Đề thi chính thức*).
3. Hệ thống tạo bản ghi `MASTERY_ATTEMPT`, mở giao diện làm bài tính giờ `15 phút` (`SCR-LP-03`) và bắt đầu đếm ngược.
4. Sinh viên lần lượt chọn đáp án cho 10 câu hỏi; hệ thống tự động lưu lựa chọn `ATTEMPT_ANSWER` sau mỗi lần nhấp chuột.
5. Sinh viên nhấn nút **Nộp bài** (hoặc đồng hồ 15 phút đếm về `00:00`).
6. Hệ thống thực hiện chấm điểm ngay lập tức theo luật đúng toàn bộ đáp án (câu nhiều đáp án chỉ tính đúng khi chọn đủ và chỉ đúng tập đáp án đúng, không chấm điểm từng phần theo `BR-06`).
7. Sinh viên đạt `8/10` câu đúng (điểm `8.0/10` $\ge 70\%$).
8. Hệ thống hiển thị hộp thoại chúc mừng: *"Chúc mừng! Bạn đã nắm vững chủ đề {Tên chủ đề}."* kèm phổ điểm.
9. Hệ thống cập nhật bản ghi `PATH_TOPIC`: đặt `status = completed`, đặt `best_score = 8.0`, đặt `consecutive_fail_count = 0` (gỡ cờ đỏ *Cần trợ giúp* nếu trước đó đang có cờ).
10. Hệ thống mở khóa chặng Tuần 2 (chuyển sang trạng thái `learning`), cập nhật tiến độ tổng thể của lộ trình và quay lại màn hình `SCR-LP-02`.

## Extensions

- **2a. Ngân hàng câu hỏi của chủ đề có dưới 5 câu hỏi đánh giá quá trình (`E-LP-05`):**
  - 2a1. Hệ thống không bốc câu hỏi từ đề thi chính thức, hiển thị thông báo `E-LP-05`: *"Chủ đề này chưa có đủ số lượng câu hỏi kiểm chứng tối thiểu (5 câu). Hệ thống đã gửi nhắc nhở tới giảng viên."*
  - 2a2. Hệ thống mở nút **Tự xác nhận đã đọc và hiểu tài liệu** (`BR-07`).
  - 2a3. Sinh viên bấm nút xác nhận $\rightarrow$ Hệ thống cập nhật `completion_mode = self_confirmed`, đánh dấu hoàn thành chủ đề và mở khóa tuần sau. Use case kết thúc.
- **2b. Ngân hàng câu hỏi có từ 5 đến 9 câu:**
  - 2b1. Hệ thống bốc toàn bộ số câu hiện có (ví dụ 6 câu) để làm bài kiểm chứng và quy đổi điểm theo thang 10.
  - 2b2. Luồng tiếp tục tại bước 3.
- **7a. Sinh viên chưa đạt ngưỡng 70% (Lần trượt 1 hoặc 2) (`E-LP-02`):**
  - 7a1. Sinh viên chỉ đạt `5/10` câu đúng (điểm `5.0/10` $< 70\%$).
  - 7a2. Hệ thống tăng `consecutive_fail_count` thêm 1 (ví dụ lên `1` hoặc `2`), giữ nguyên trạng thái `locked` của Tuần 2.
  - 7a3. Hệ thống hiển thị hộp thoại kết quả `E-LP-02`: *"Bạn đạt 5.0/10. Vui lòng đọc lại tài liệu tại các trang gợi ý và làm lại bài kiểm tra để mở khóa nội dung tiếp theo."*
  - 7a4. Hệ thống liệt kê chi tiết các câu làm sai kèm trích dẫn số trang bài giảng cần đọc lại và hiển thị nút **Làm lại bài kiểm tra** (sẽ bốc đề mới). Use case kết thúc.
- **7b. Sinh viên trượt bài kiểm chứng lần thứ 3 liên tiếp — Kích hoạt cờ Cần trợ giúp (`BR-08`):**
  - 7b1. Sinh viên tiếp tục đạt dưới 70% ở lần thi thứ 3 liên tiếp (`consecutive_fail_count = 3`).
  - 7b2. Hệ thống tự động gắn cờ đỏ **Cần trợ giúp** cho sinh viên này trên Bảng điều khiển giám sát của Giảng viên phụ trách (`FC.LTHT.GSL`).
  - 7b3. Hộp thoại hiển thị lời nhắn trấn an: *"Đừng lo lắng! Chủ đề này khá thử thách. Bạn hãy xem lại kỹ bài giảng hoặc thảo luận với giảng viên/trợ giảng, sau đó bạn vẫn có thể làm lại bài kiểm chứng bất kỳ lúc nào."*
  - 7b4. Use case kết thúc.
- **Alternative Flow — Sinh viên làm lại kiểm chứng ở chủ đề đã Hoàn thành để ôn tập:**
  - AF1. Tại chủ đề đã có tích xanh `Hoàn thành`, sinh viên chọn nút **Ôn tập lại**.
  - AF2. Hệ thống cho phép làm bài kiểm chứng mới với `is_review = true`.
  - AF3. Kết quả thi chỉ cập nhật lại `best_score` nếu điểm mới cao hơn điểm cũ; tuyệt đối không khóa lại tuần sau dù điểm thi ôn tập $< 70\%$.

## Related Requirements

- Phủ chức năng: `FC.LTHT.KCN`, `FC.LTHT.DGK` thuộc `MD.LTHT`.
- Quy tắc nghiệp vụ liên quan: `BR-05` (Ngưỡng làm chủ 70%), `BR-06` (Bốc đề Quiz tuần, không lấy đề thi chính thức, luật All-or-Nothing), `BR-07` (Ngưỡng dưới 5 câu tự xác nhận), `BR-08` (Cờ đỏ Cần trợ giúp khi trượt 3 lần).
- Màn hình liên quan: `SCR-LP-02`, `SCR-LP-03`.
- Mã lỗi liên quan: `E-LP-02`, `E-LP-05`.
- Thực thể CSDL: `MASTERY_ATTEMPT`, `MASTERY_ANSWER`, `PATH_TOPIC`, `QUESTION_VERSION`.
