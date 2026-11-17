# Use Case: Thiết lập mục tiêu và khởi tạo lộ trình học tập cá nhân hóa

> Scope: Phân hệ Lộ trình học tập cá nhân hóa (`ai-learning-path`) · Level: sea-level

## Primary Actor

Sinh viên (`Student`) đang theo học lớp học phần.

## Stakeholders & Interests

| Stakeholder | Interest |
|---|---|
| Sinh viên | Nhận được kế hoạch ôn tập chia theo từng tuần được cá nhân hóa dựa trên đúng những câu hỏi mình từng làm sai, phù hợp với quỹ thời gian thực tế. |
| Giảng viên phụ trách | Sinh viên có kế hoạch tự học chủ động, giảm tỷ lệ trượt môn mà không đòi hỏi giảng viên phải lên lịch ôn tập thủ công cho từng người. |
| Ban Quản trị Đào tạo | Kiểm soát hạn mức gọi dịch vụ AI (tối đa 3 lần sinh lộ trình/môn/kỳ) để tối ưu chi phí vận hành hạ tầng. |

## Trigger

Sinh viên mở tab **Lộ trình học tập** trên Không gian lớp học (`SCR-03` / `SCR-LP-01`) và nhấn nút **Bắt đầu thiết lập lộ trình**.

## Preconditions

1. Sinh viên đã đăng nhập và có bản ghi `CLASS_ENROLLMENT` ở trạng thái `Đang học` trong lớp học phần.
2. Lớp học phần đang hoạt động và tính năng Lộ trình học tập đang được bật (`ai_path_enabled = true`).
3. Sinh viên **đã hoàn thành và có điểm ít nhất 01 bài kiểm tra trắc nghiệm** (`QUIZ_ATTEMPT`) trong môn học này (`BR-01`).
4. Sinh viên còn lượt khởi tạo lộ trình trong học kỳ (`< 3` lần/môn/kỳ).

## Guarantees

- **Minimal Guarantee:** Nếu sinh viên chưa có bài kiểm tra chẩn đoán nào, thông số mục tiêu ngoài biên, dịch vụ AI bị gián đoạn hoặc sinh viên hủy bỏ, hệ thống giữ nguyên hiện trạng; số lượt khởi tạo lộ trình trong kỳ không bị trừ; không tạo ra lộ trình dở dang.
- **Success Guarantee:** Dịch vụ AI phân tích các câu làm sai đối chiếu với tài liệu bài giảng và sinh thành công bản ghi `LEARNING_PATH` phiên bản `v1` (trạng thái `active`) chia thành các chặng tuần `PATH_TOPIC`; mở khóa tuần 1, hiển thị khoảng trang cần đọc và câu hỏi gợi ý; trừ 01 lượt khởi tạo trong kỳ (`used_count = 1/3`).

## Main Success Scenario

1. Sinh viên truy cập trang Lộ trình học tập (`SCR-LP-01`) và nhấn nút **Bắt đầu thiết lập lộ trình**.
2. Hệ thống kiểm tra điều kiện: sinh viên đã có ít nhất 01 bài kiểm tra trắc nghiệm đã nộp có điểm trong môn và còn `3/3` lượt tạo trong kỳ học.
3. Hệ thống hiển thị biểu mẫu thiết lập mục tiêu cá nhân:
   - *Điểm số mục tiêu cuối kỳ*: từ `5.0` đến `10.0` (mặc định gợi ý `8.0`, bước nhảy `0.5`).
   - *Thời hạn hoàn thành*: từ `1` đến `16` tuần (mặc định gợi ý `4` tuần).
   - *Quỹ thời gian tự học mỗi tuần*: từ `1` đến `40` giờ/tuần (mặc định gợi ý `6` giờ/tuần).
4. Sinh viên nhập các thông số mục tiêu (ví dụ: điểm `8.5`, thời hạn `4` tuần, `6` giờ/tuần) và nhấn **Tạo lộ trình học tập thích ứng**.
5. Hệ thống kiểm tra tính khả thi của mục tiêu: tổng quỹ thời gian tự học (`4 × 6 = 24` giờ) đủ đáp ứng khối lượng kiến thức cần củng cố.
6. Hệ thống tạo bản ghi tác vụ ngầm `PATH_JOB` loại `create` ở trạng thái `processing`, hiển thị màn hình chờ kèm thanh tiến trình động.
7. Dịch vụ AI chạy ngầm phân tích các chủ đề có câu hỏi làm sai từ `ATTEMPT_ANSWER`, đối chiếu với danh mục chương `COURSE_TOPIC` và kho bài giảng `COURSE_MATERIAL` để phân bổ các chặng tuần nối tiếp nhau.
8. Trong vòng 15 giây, dịch vụ AI hoàn tất: hệ thống lưu bản ghi `LEARNING_PATH` (`version_no = 1`, `status = active`), tạo các bản ghi chặng tuần `PATH_TOPIC` (mở khóa Tuần 1 ở trạng thái `learning`, khóa các Tuần 2–4 ở trạng thái `locked`), trừ 1 lượt tạo trong kỳ (còn `2/3` lượt).
9. Hệ thống gửi thông báo nội bộ và chuyển sinh viên sang Bảng điều khiển lộ trình theo tuần (`SCR-LP-02`) kèm thông báo *"Lộ trình học tập cá nhân hóa của bạn đã được thiết lập thành công!"*.

## Extensions

- **2a. Sinh viên chưa từng nộp bài kiểm tra trắc nghiệm nào trong môn (`E-LP-01`):**
  - 2a1. Hệ thống chặn tại cổng điều kiện, hiển thị thông báo `E-LP-01`: *"Bạn cần hoàn thành ít nhất 1 bài kiểm tra trắc nghiệm trong môn học để AI có dữ liệu phân tích năng lực ban đầu."*
  - 2a2. Hệ thống hiển thị nút **Chuyển đến danh sách bài kiểm tra** để sinh viên làm bài trắc nghiệm trước.
  - 2a3. Use case kết thúc.
- **2b. Sinh viên đã sử dụng hết hạn mức 3 lần tạo trong kỳ (`E-LP-03`):**
  - 2b1. Hệ thống vô hiệu hóa nút tạo mới và hiển thị thông báo `E-LP-03`: *"Bạn đã sử dụng hết số lần tạo lại lộ trình cho môn học này (tối đa 3 lần/kỳ)."* kèm hướng dẫn sử dụng tính năng *Tái cân bằng lộ trình*.
  - 2b2. Use case kết thúc.
- **4a. Thông số mục tiêu nhập vào ngoài biên hợp lệ (`E-LP-02`):**
  - 4a1. Hệ thống chặn gửi biểu mẫu, đánh dấu viền đỏ ô nhập sai và báo lỗi `E-LP-02`: điểm mục tiêu phải từ `5.0`–`10.0`, số tuần từ `1`–`16`, số giờ từ `1`–`40`.
  - 4a2. Sinh viên điều chỉnh giá trị hợp lệ $\rightarrow$ Luồng tiếp tục tại bước 4.
- **5a. Tổng quỹ giờ quá thấp so với khối lượng lỗ hổng kiến thức cần bù đắp (Cảnh báo tính khả thi):**
  - 5a1. Hệ thống hiển thị hộp thoại cảnh báo: *"Khối lượng kiến thức cần bù rất lớn so với thời gian bạn chọn. Bạn nên tăng số giờ học lên tối thiểu {X}h/tuần để đảm bảo tính khả thi."*
  - 5a2. Sinh viên có 2 lựa chọn: nhấn *Điều chỉnh lại thời gian* (quay lại bước 4) hoặc nhấn *Vẫn tiếp tục với mục tiêu này* (hệ thống chấp nhận và tiếp tục bước 6).
- **8a. Dịch vụ AI gián đoạn hoặc quá thời gian xử lý sau 3 lần thử lại (`E-LP-04`):**
  - 8a1. Hệ thống chuyển `PATH_JOB.status = failed`, hiển thị thông báo `E-LP-04`: *"Hệ thống chưa thể thiết lập lộ trình lúc này do đường truyền AI gián đoạn. Vui lòng bấm Thử lại."* kèm nút **Thử lại**.
  - 8a2. Hệ thống giữ nguyên các thông số sinh viên đã nhập, không trừ lượt hạn mức trong kỳ.
  - 8a3. Sinh viên bấm thử lại $\rightarrow$ Luồng quay lại bước 6.

## Related Requirements

- Phủ chức năng: `FC.LTHT.TMT` thuộc `MD.LTHT`.
- Quy tắc nghiệp vụ liên quan: `BR-01` (Bắt buộc có bài thi chẩn đoán), `BR-02` (Biên thông số mục tiêu), `BR-03` (Hạn mức 3 lần/kỳ), `BR-04` (Xử lý ngầm & Retry 3 lần).
- Màn hình liên quan: `SCR-03`, `SCR-LP-01`.
- Mã lỗi liên quan: `E-LP-01`, `E-LP-02`, `E-LP-03`, `E-LP-04`.
- Thực thể CSDL: `CLASS_ENROLLMENT`, `LEARNING_PATH`, `PATH_JOB`, `PATH_TOPIC`.
