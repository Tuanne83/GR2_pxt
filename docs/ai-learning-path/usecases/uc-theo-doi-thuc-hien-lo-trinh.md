# Use Case: Theo dõi tiến độ lộ trình và thực hiện nhiệm vụ chặng tuần

> Scope: Phân hệ Lộ trình học tập cá nhân hóa (`ai-learning-path`) · Level: sea-level

## Primary Actor

Sinh viên (`Student`) đang theo học lớp học phần đã có lộ trình học tập.

## Stakeholders & Interests

| Stakeholder | Interest |
|---|---|
| Sinh viên | Theo dõi trực quan tiến độ ôn tập qua từng tuần, mở nhanh bài giảng tại đúng trang chỉ định và hỏi đáp Trợ giảng AI mà không cần rời màn hình học tập. |
| Giảng viên phụ trách | Sinh viên tự giác bám sát tiến độ học tập hàng tuần theo đúng khối lượng kiến thức của học phần. |

## Trigger

Sinh viên mở tab **Lộ trình học tập** trên màn hình Không gian lớp học (`SCR-03` / `SCR-LP-02`).

## Preconditions

1. Sinh viên đã đăng nhập và đang có một lộ trình học tập ở trạng thái `Đang thực hiện (active)`.

## Guarantees

- **Minimal Guarantee:** Nếu sinh viên chưa có lộ trình, hệ thống điều hướng sang màn hình thiết lập mục tiêu; việc mở tài liệu PDF hoặc ngăn kéo Trợ giảng không làm xáo trộn trạng thái của các chặng tuần.
- **Success Guarantee:** Hiển thị danh sách các tuần học kèm trạng thái từng chủ đề (*Đang học*, *Hoàn thành*, *Cần ôn tập lại*, *Khóa*), thanh tiến độ hoàn thành môn học (`%`), mở tệp bài giảng đúng trang chỉ định và hỗ trợ hỏi đáp Trợ giảng AI có ngữ cảnh chặng tuần.

## Main Success Scenario

1. Sinh viên truy cập màn hình Bảng điều khiển lộ trình theo tuần (`SCR-LP-02`).
2. Hệ thống tải lộ trình hiện hành `LEARNING_PATH` của sinh viên, tính toán tỷ lệ hoàn thành (`progress_percent`), hiển thị danh sách các thẻ tuần học (Tuần đang học được mở rộng, các tuần đã hoàn thành hoặc đang bị khóa được thu gọn).
3. Sinh viên xem thẻ Tuần 1 đang ở trạng thái **Đang học (`learning`)**, bao gồm: tên chủ đề/chương, hạn hoàn thành tuần, khoảng trang bài giảng cần đọc (ví dụ: *Đọc Slide_Chuong_2.pdf từ trang 15 đến 22*) và 2 câu hỏi gợi ý đào sâu.
4. Sinh viên nhấp vào liên kết **Đọc tài liệu bài giảng (Trang 15–22)**.
5. Hệ thống mở khung trình xem PDF tích hợp, tự động cuộn đến đúng trang `15` của tệp `Slide_Chuong_2.pdf`, đồng thời cập nhật cờ `reading_viewed = true` trên bản ghi `PATH_TOPIC`.
6. Sau khi đọc xong, sinh viên nhấp vào câu hỏi gợi ý *"Phân biệt giải thuật lập lịch Round Robin và SJF"* hiển thị trên thẻ tuần.
7. Ngăn kéo trượt Trợ giảng AI (`SCR-TG-01`) mở ra bên phải màn hình `SCR-LP-02` với câu hỏi gợi ý và ngữ cảnh trang 15–22 được điền sẵn; sinh viên nhận được câu trả lời giải thích chi tiết mà không phải chuyển trang.
8. Sinh viên nắm vững kiến thức và sẵn sàng chuyển sang bước làm bài kiểm chứng năng lực để mở khóa tuần kế tiếp.

## Extensions

- **2a. Phát hiện sinh viên bị trễ hạn tuần hoặc giảng viên vừa tải lên bài giảng mới:**
  - 2a1. Hệ thống kiểm tra thấy ngày hiện tại đã quá `due_at` của tuần đang học mà chưa hoàn thành bài kiểm chứng, hoặc có bài giảng mới được thêm vào kho tri thức của môn học.
  - 2a2. Hệ thống hiển thị thanh cảnh báo màu vàng ở đầu trang: *"Bạn đang chậm 3 ngày so với tiến độ dự kiến. Bạn có muốn điều chỉnh lại lịch học không?"* kèm nút **Tái cân bằng lộ trình**.
  - 2a3. Sinh viên có thể bấm nút để kích hoạt use case [Tái cân bằng lộ trình thích ứng](uc-tai-can-bang-lo-trinh.md).
- **4a. Tệp bài giảng chỉ định đã bị giảng viên xóa hoặc thay thế phiên bản:**
  - 4a1. Khi bấm mở tài liệu, hệ thống hiển thị thông báo: *"Tài liệu bài giảng đã được cập nhật phiên bản mới. Vui lòng tham khảo tài liệu mới nhất trong kho học liệu."*
  - 4a2. Hệ thống mở tài liệu phiên bản thay thế gần nhất.
- **7a. Sinh viên hỏi câu hỏi nhằm xin đáp án của bài kiểm chứng năng lực:**
  - 7a1. Trợ giảng ảo nhận diện câu hỏi kiểm tra năng lực, kích hoạt chế độ Socratic từ chối giải hộ theo quy tắc `BR-05` của `MD.TGAR`, chỉ hướng dẫn định lý nền tảng.
  - 7a2. Luồng tiếp tục tại bước 8.

## Related Requirements

- Phủ chức năng: `FC.LTHT.TDT`, `FC.LTHT.HTG` thuộc `MD.LTHT`.
- Quy tắc nghiệp vụ liên quan: `BR-05` (Mở khóa tuần tự), `BR-09` (Thanh gợi ý tái cân bằng), `BR-10` (Thông báo khi có bài giảng mới).
- Màn hình liên quan: `SCR-LP-02`, `SCR-TG-01`.
- Thực thể CSDL: `LEARNING_PATH`, `PATH_TOPIC`, `COURSE_MATERIAL`.
