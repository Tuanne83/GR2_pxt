# Use Case: Thiết lập mục tiêu và học theo lộ trình cá nhân hóa AI

> Scope: Tổng quan Phân hệ Lộ trình Học tập Cá nhân hóa (`ai-learning-path` trong `project-overview`) · Level: sea

## Primary Actor

Sinh viên (`Student`)

## Stakeholders & Interests

| Stakeholder | Interest |
|---|---|
| Giảng viên (`Instructor`) | Theo dõi bức tranh tiến độ hoàn thành lộ trình của cả lớp và kịp thời phát hiện sinh viên gặp khó khăn (có cờ Cần trợ giúp) để phụ đạo. |

## Trigger

Sinh viên làm bài kiểm tra chẩn đoán đầu vào hoặc truy cập phân hệ Lộ trình học tập trong lớp học để thiết lập mục tiêu, thực hiện nhiệm vụ học từng tuần và làm bài kiểm chứng năng lực.

## Preconditions

- Sinh viên đã đăng nhập hợp lệ và thuộc danh sách lớp học phần.
- Tính năng Lộ trình học tập cá nhân hóa đang được bật cho lớp học phần đó.

## Guarantees

- __Minimal Guarantee:__ Khi tác vụ sinh lộ trình gặp sự cố hoặc sinh viên chưa vượt qua bài kiểm chứng năng lực, lịch sử các tuần đã hoàn thành trước đó được bảo toàn; sinh viên không bị mở khóa nhảy cóc khi chưa đạt ngưỡng kiến thức nền tảng.
- __Success Guarantee:__ Lộ trình học tập theo tuần được khởi tạo phù hợp với mục tiêu điểm, quỹ thời gian và kết quả chẩn đoán của sinh viên; trạng thái hoàn thành từng chặng được mở khóa dựa trên kết quả kiểm chứng thực tế (từ 70% trở lên), đồng thời trạng thái cần hỗ trợ được báo cáo cho Giảng viên khi phát sinh rủi ro học tập.

## Main Success Scenario

1. Sinh viên thực hiện bài kiểm tra trắc nghiệm chẩn đoán đầu vào của môn học để hệ thống đo lường mức độ nắm vững từng chủ đề kiến thức.
2. Sinh viên nhập mục tiêu điểm số mong muốn và thời gian (số tuần) học tập trên màn hình thiết lập lộ trình.
3. Hệ thống gửi dữ liệu sang dịch vụ AI xử lý bất đồng bộ và xây dựng lộ trình cá nhân hóa theo từng tuần gồm các nhiệm vụ đọc tài liệu, luyện tập với Trợ giảng ảo và kiểm chứng năng lực.
4. Sinh viên thực hiện các nhiệm vụ học tập của tuần đang mở và chọn làm bài kiểm chứng năng lực cuối tuần.
5. Hệ thống chấm bài kiểm chứng: khi đạt từ 70% trở lên, hệ thống đánh dấu hoàn thành tuần hiện tại và mở khóa tuần học tiếp theo.

## Extensions

__4a. Sinh viên yêu cầu điều chỉnh lại lộ trình do thay đổi quỹ thời gian hoặc chậm tiến độ:__
- 4a1. Sinh viên chọn chức năng Tái cân bằng lộ trình; dịch vụ AI sắp xếp lại khối lượng nhiệm vụ cho các tuần còn lại mà vẫn bảo toàn kết quả các tuần đã vượt qua.

__5a. Sinh viên làm bài kiểm chứng năng lực chưa đạt ngưỡng 70%:__
- 5a1. Hệ thống giữ khóa tuần tiếp theo, chỉ ra các trang bài giảng cần ôn tập lại và cho phép sinh viên làm lại bài kiểm chứng sau khi ôn tập.

__5b. Sinh viên trượt bài kiểm chứng năng lực của cùng một tuần từ 3 lần trở lên:__
- 5b1. Hệ thống tự động gắn cờ "Cần trợ giúp" lên hồ sơ tiến độ học tập của sinh viên đó trên Bảng điều khiển Giám sát Đào tạo của Giảng viên.

## Related Requirements

- `discovered — chưa có FR; sẽ liên kết khi chạy /srs`
- Tài liệu tổng quan: `docs/project-overview/srs/project-overview-userflow.md` (`SCR-07`, `SCR-08`, `SCR-14`, `flow-student-adaptive-learning`).
- Đặc tả chi tiết phân hệ: `docs/ai-learning-path/ai-learning-path-brd.md`, `docs/ai-learning-path/srs/ai-learning-path-userflow.md`.

