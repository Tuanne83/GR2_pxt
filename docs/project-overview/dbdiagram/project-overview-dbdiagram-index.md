---
type: dbdiagram-index
feature: project-overview
status: draft
updated: 2026-11-17
links:
  - docs/project-overview/srs/project-overview-erd.md
  - docs/project-overview/srs/MD.AUTH.md
  - docs/project-overview/srs/MD.LMSC.md
---

# Core LMS — Schema CSDL (DBML)

| Tệp | Nội dung |
|---|---|
| [project-overview.dbml](project-overview.dbml) | Nguồn DBML — mở [dbdiagram.io](https://dbdiagram.io) rồi dán vào để xem sơ đồ |
| [project-overview.sql](project-overview.sql) | SQL PostgreSQL sinh tự động từ tệp DBML, dùng để tạo CSDL |

## Phạm vi

Schema này **chỉ chứa 18 bảng do Core LMS sở hữu** (`AUTH` + `LMSC`). Các thực thể của 4 phân hệ AI — câu hỏi, bài thi, bài nộp tự luận, lộ trình học tập, kho tri thức — nằm ở CSDL riêng của từng dịch vụ theo nguyên tắc mỗi dịch vụ một CSDL; chúng chỉ trỏ ngược về đây bằng khóa tham chiếu logic, không có ràng buộc khóa ngoại vật lý xuyên dịch vụ.

## Các bảng

| Bảng | Thực thể nghiệp vụ | Số cột | Khóa ngoại | Ghi chú |
|---|---|---|---|---|
| `departments` | Khoa/Viện | 3 | 0 | Mã viết hoa, duy nhất |
| `user_accounts` | Tài khoản người dùng | 14 | 2 | Mã đăng nhập và email đều duy nhất; tự trỏ về Admin cấp phát |
| `user_sessions` | Phiên đăng nhập | 8 | 1 | Phiên kiểm tra nhanh trên Redis, bảng này giữ lưu vết thu hồi |
| `semesters` | Học kỳ | 6 | 0 | Ràng buộc 1 học kỳ hiện hành cần chỉ mục duy nhất có điều kiện |
| `courses` | Môn học gốc | 6 | 1 | Mã học phần duy nhất |
| `course_topics` | Danh mục chương | 7 | 2 | Duy nhất theo cặp môn và mã chương |
| `course_syllabi` | Đề cương môn học | 19 | 2 | Mang trạng thái tác vụ bóc tách chạy ngầm |
| `course_outcomes` | Chuẩn đầu ra | 13 | 3 | Duy nhất theo cặp môn và mã chuẩn |
| `topic_outcomes` | Ánh xạ chương sang chuẩn | 5 | 3 | Bóc từ bảng Nội dung giảng dạy của đề cương |
| `assessment_components` | Thành phần đánh giá | 7 | 2 | Tổng tỉ trọng của môn bằng 100 |
| `outcome_assessments` | Ma trận kiểm tra đánh giá | 5 | 2 | Duy nhất theo bộ ba thành phần, chuẩn, hình thức |
| `course_classes` | Lớp học phần | 16 | 3 | 4 cờ bật/tắt phân hệ AI cấp lớp |
| `class_enrollments` | Ghi danh | 6 | 2 | Duy nhất theo cặp lớp và sinh viên |
| `course_materials` | Tài liệu học phần | 16 | 4 | Tự trỏ về phiên bản bị thay thế |
| `notifications` | Thông báo nội bộ | 10 | 2 | Có chỉ mục phục vụ hộp thông báo |
| `system_configs` | Cấu hình hệ thống | 6 | 1 | Khóa chính là mã cấu hình, không phải khóa sinh |
| `system_config_class_scopes` | Phạm vi lớp của cấu hình | 2 | 2 | Khóa chính ghép từ 2 cột |
| `audit_logs` | Nhật ký kiểm toán | 9 | 1 | Chỉ ghi thêm; cân nhắc phân vùng theo thời gian khi dữ liệu lớn |

## Kiểu liệt kê (Enum)

14 kiểu liệt kê được khai tường minh thay vì để chuỗi tự do: vai trò và trạng thái tài khoản, lý do thu hồi phiên, trạng thái danh mục, trạng thái xử lý đề cương, mức độ đóng góp `I`/`R`/`M`, mức Bloom, hình thức đánh giá, trạng thái lớp, trạng thái ghi danh, trạng thái và định dạng tài liệu, phạm vi cấu hình, loại chủ thể ghi nhật ký.

## Đối chiếu với ERD gốc

Đã đối chiếu tay 18/18 bảng với `srs/project-overview-erd.md`: tên bảng, số cột và số khóa ngoại khớp từng bảng, không có bảng thừa.
