# Use Case: Tái cân bằng tiến độ lộ trình học tập khi chậm hạn

> Scope: Phân hệ Lộ trình học tập cá nhân hóa (`ai-learning-path`) · Level: sea-level

## Primary Actor

Sinh viên (`Student`) đang theo học lớp học phần.

## Stakeholders & Interests

| Stakeholder | Interest |
|---|---|
| Sinh viên | Điều chỉnh lại kế hoạch học tập thực tế khi bị chậm tiến độ hoặc bận việc đột xuất mà không bị mất lượt tạo mới trong kỳ. |
| Giảng viên phụ trách | Sinh viên không bị bỏ cuộc khi trễ hạn một vài tuần, có lịch học mới khả thi để tiếp tục hoàn thành môn học. |

## Trigger

Sinh viên nhấp vào nút **Tái cân bằng lộ trình** trên thanh cảnh báo màu vàng ở đầu màn hình `SCR-LP-02` (xuất hiện khi hệ thống phát hiện sinh viên bị chậm tiến độ tuần hoặc môn học có bài giảng mới được cập nhật).

## Preconditions

1. Sinh viên đang có lộ trình học tập ở trạng thái `Đang thực hiện (active)`.
2. Có ít nhất một chủ đề bị trễ hạn hoặc lớp học có bài giảng mới được giảng viên bổ sung giữa kỳ.

## Guarantees

- **Minimal Guarantee:** Nếu thao tác tái cân bằng bị hủy hoặc dịch vụ AI gặp sự cố (`E-LP-04`), lộ trình hiện tại được bảo toàn nguyên vẹn; **không trừ vào hạn mức 3 lần khởi tạo lộ trình trong học kỳ** (`BR-09`).
- **Success Guarantee:** Các chủ đề đã `Hoàn thành (completed)` được giữ nguyên kết quả; chủ đề đang dở dang giữ nguyên trạng thái và số lần trượt; các chủ đề còn lại chưa học được phân bổ lại vào quỹ thời gian còn lại; thanh cảnh báo màu vàng tự động ẩn đi và cập nhật giao diện `SCR-LP-02`.

## Main Success Scenario

1. Khi sinh viên bị trễ hạn Tuần 2 quá 3 ngày, hệ thống hiển thị thanh gợi ý màu vàng: *"Bạn đang chậm 3 ngày so với tiến độ dự kiến. Bạn có muốn điều chỉnh lại lịch học không?"* kèm nút **Tái cân bằng lộ trình**.
2. Sinh viên nhấp vào nút **Tái cân bằng lộ trình**.
3. Hệ thống mở hộp thoại tóm tắt tình trạng:
   - Các tuần đã hoàn thành: Tuần 1 (khóa cứng kết quả).
   - Chủ đề đang học dở: Tuần 2 (giữ nguyên trạng thái `needs_review` và bộ đếm 1 lần trượt).
   - Số tuần còn lại và số chủ đề còn lại cần phân bổ.
4. Sinh viên xác nhận quỹ thời gian học mỗi tuần hiện tại (hoặc điều chỉnh nhẹ số giờ) và nhấn **Xác nhận tái cân bằng**.
5. Hệ thống tạo tác vụ ngầm `PATH_JOB` loại `rebalance`, dịch vụ AI thực hiện tính toán phân bổ lại lịch học cho các tuần còn lại.
6. Sau khi hoàn tất (dưới 10 giây), hệ thống cập nhật lại các mốc thời hạn `due_at` và phân bổ chặng tuần cho các chủ đề chưa xong.
7. Hệ thống ẩn thanh cảnh báo trễ hạn, hiển thị thông báo thành công: *"Lộ trình đã được điều chỉnh thành công theo tiến độ thực tế của bạn."* và giữ nguyên số lượt tạo lộ trình còn lại trong kỳ (ví dụ giữ nguyên `2/3` lượt).

## Extensions

- **4a. Tổng số tuần mục tiêu ban đầu đã hết mà vẫn còn nhiều chủ đề chưa học:**
  - 4a1. Hệ thống phát hiện quỹ thời gian còn lại bằng `0` hoặc không đủ, hiển thị ô yêu cầu: *"Thời hạn ban đầu đã hết. Vui lòng chọn số tuần gia hạn thêm (tối đa {X} tuần để không vượt quá trần 16 tuần)."*
  - 4a2. Sinh viên chọn số tuần gia hạn (ví dụ thêm 2 tuần) và nhấn tiếp tục $\rightarrow$ Luồng tiếp tục tại bước 5.
- **5a. Dịch vụ AI gián đoạn trong lúc tính toán tái cân bằng (`E-LP-04`):**
  - 5a1. Hệ thống báo lỗi `E-LP-04` và giữ nguyên lịch học cũ của sinh viên.
  - 5a2. Hệ thống hiển thị nút thử lại, không trừ bất kỳ lượt hạn mức nào của sinh viên.
  - 5a3. Use case kết thúc.

## Related Requirements

- Phủ chức năng: `FC.LTHT.TCB` thuộc `MD.LTHT`.
- Quy tắc nghiệp vụ liên quan: `BR-09` (Tái cân bằng không trừ lượt hạn mức), `BR-10` (Bảo toàn lộ trình khi có bài giảng mới).
- Màn hình liên quan: `SCR-LP-02`.
- Mã lỗi liên quan: `E-LP-04`.
- Thực thể CSDL: `LEARNING_PATH`, `PATH_JOB`, `PATH_TOPIC`.
