# Use Case: Tạo lại lộ trình học tập mới và xem lịch sử lưu trữ

> Scope: Phân hệ Lộ trình học tập cá nhân hóa (`ai-learning-path`) · Level: sea-level

## Primary Actor

Sinh viên (`Student`) đang theo học lớp học phần đã có lộ trình nhưng muốn thiết lập lại mục tiêu từ đầu.

## Stakeholders & Interests

| Stakeholder | Interest |
|---|---|
| Sinh viên | Thiết lập lại mục tiêu điểm số hoặc chiến lược ôn tập mới khi kế hoạch cũ không còn phù hợp, đồng thời vẫn xem lại được lịch sử các lộ trình trước đó. |
| Ban Quản trị Hệ thống | Kiểm soát nghiêm ngặt trần 3 lần tạo lộ trình mỗi kỳ để tránh lạm dụng tài nguyên tính toán của mô hình AI. |

## Trigger

Sinh viên nhấp vào nút **Tạo lại lộ trình mới** trên thanh công cụ của màn hình Lộ trình học tập (`SCR-LP-02`).

## Preconditions

1. Sinh viên đang có lộ trình học tập (`v1` hoặc `v2`).
2. Sinh viên còn lượt khởi tạo trong học kỳ (`used_count < 3`, tức còn ít nhất 1 lượt).

## Guarantees

- **Minimal Guarantee:** Nếu sinh viên hủy bỏ hoặc quá trình sinh lộ trình mới gặp sự cố (`E-LP-04`), lộ trình hiện tại tiếp tục hoạt động bình thường ở trạng thái `active`; **lượt tạo trong kỳ không bị trừ**.
- **Success Guarantee:** Chỉ khi lộ trình mới (`v2` hoặc `v3`) được sinh thành công, bản lộ trình cũ mới chuyển sang trạng thái `Đã lưu trữ (archived)`, trừ 01 lượt trong kỳ; sinh viên có thể mở ngăn kéo Lịch sử để xem lại toàn bộ các bản lộ trình cũ ở chế độ chỉ xem.

## Main Success Scenario

1. Sinh viên nhấn nút **Tạo lại lộ trình mới** trên màn hình `SCR-LP-02`.
2. Hệ thống kiểm tra số lượt còn lại (ví dụ còn `2/3` lượt) và hiển thị hộp thoại xác nhận:
   - Cảnh báo: *"Bạn đang còn 2/3 lượt tạo lại lộ trình trong học kỳ này. Khi lộ trình mới được tạo thành công, lộ trình hiện tại (v1) sẽ được chuyển vào mục lưu trữ."*
   - Hai lựa chọn: *Hủy bỏ* và *Tiếp tục thiết lập mục tiêu mới*.
3. Sinh viên nhấn **Tiếp tục thiết lập mục tiêu mới**.
4. Hệ thống mở biểu mẫu thiết lập mục tiêu (điểm mục tiêu, số tuần, số giờ/tuần).
5. Sinh viên nhập mục tiêu mới (ví dụ nâng điểm mục tiêu lên `9.0`, thời hạn `6` tuần, `8` giờ/tuần) và nhấn **Tạo lộ trình mới**.
6. Hệ thống tạo tác vụ ngầm `PATH_JOB` loại `recreate`, dịch vụ AI thực hiện chẩn đoán lại và sinh cấu trúc lộ trình mới.
7. Khi AI sinh thành công (dưới 15 giây):
   - Hệ thống chuyển lộ trình cũ (`v1`) sang trạng thái **Đã lưu trữ (`archived`)** và ghi nhận `archived_at = NOW()`.
   - Hệ thống kích hoạt lộ trình mới (`v2`) ở trạng thái **Đang thực hiện (`active`)**.
   - Hệ thống trừ 1 lượt hạn mức (số lượt còn lại giảm từ `2/3` xuống `1/3`).
8. Hệ thống chuyển sinh viên sang Bảng điều khiển lộ trình mới `v2` kèm thông báo *"Lộ trình học tập mới (v2) đã được kích hoạt thành công!"*.
9. Khi cần, sinh viên có thể nhấp vào biểu tượng **Ngăn kéo Lịch sử lộ trình** để xem lại toàn bộ cấu hình và các chặng tuần của bản `v1` ở chế độ chỉ đọc.

## Extensions

- **2a. Sinh viên đã hết hạn mức 3 lần tạo trong kỳ (`E-LP-03`):**
  - 2a1. Nút *Tạo lại lộ trình mới* bị vô hiệu hóa kèm nhãn cảnh báo đỏ (`0/3 lượt còn lại`).
  - 2a2. Nếu cố bấm, hệ thống hiển thị thông báo `E-LP-03`: *"Bạn đã sử dụng hết số lần tạo lại lộ trình cho môn học này (tối đa 3 lần/kỳ)."* và hướng dẫn sử dụng tính năng *Tái cân bằng lộ trình*.
  - 2a3. Use case kết thúc.
- **3a. Sinh viên hủy thao tác tại hộp thoại xác nhận:**
  - 3a1. Sinh viên bấm nút *Hủy bỏ* (hoặc đóng hộp thoại).
  - 3a2. Hệ thống giữ nguyên lộ trình đang chạy, không trừ lượt.
  - 3a3. Use case kết thúc.
- **7a. Dịch vụ AI báo lỗi hoặc mất kết nối sau 3 lần thử lại (`E-LP-04`):**
  - 7a1. Hệ thống hiển thị thông báo lỗi `E-LP-04` kèm nút **Thử lại**.
  - 7a2. Lộ trình hiện tại (`v1`) vẫn giữ nguyên trạng thái `active`, không bị lưu trữ, và lượt tạo vẫn được bảo toàn nguyên vẹn (`2/3`).
  - 7a3. Use case kết thúc.

## Related Requirements

- Phủ chức năng: `FC.LTHT.TLL` thuộc `MD.LTHT`.
- Quy tắc nghiệp vụ liên quan: `BR-03` (Hạn mức 3 lần/kỳ), `BR-04` (Xử lý ngầm), `BR-11` (Bảo toàn nguyên tử bản cũ khi lỗi).
- Màn hình liên quan: `SCR-LP-02`.
- Mã lỗi liên quan: `E-LP-03`, `E-LP-04`.
- Thực thể CSDL: `LEARNING_PATH`, `PATH_JOB`, `PATH_TOPIC`.
