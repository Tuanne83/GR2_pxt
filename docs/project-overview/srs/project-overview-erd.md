---
type: srs-erd
feature: project-overview
updated: 2026-11-15
links:
  - docs/project-overview/srs/MD.AUTH.md
  - docs/project-overview/srs/MD.LMSC.md
---

# project-overview — Entity Relationship Diagram

> Scope: Toàn hệ thống Nền tảng Học tập Trực tuyến tích hợp AI (GR2) — 12 thực thể Core LMS (module `AUTH` và `LMSC`) ở mức chi tiết và 9 thực thể trung tâm của 4 module AI ở mức khóa và trạng thái, để thấy quan hệ xuyên service. Chi tiết từng module AI xem ERD riêng của module đó.

## Diagram

```mermaid
erDiagram
    DEPARTMENT ||--o{ USER_ACCOUNT : "trực thuộc"
    USER_ACCOUNT |o--o{ USER_ACCOUNT : "Admin cấp phát"
    USER_ACCOUNT ||--o{ USER_SESSION : "đăng nhập"
    DEPARTMENT ||--o{ COURSE : "quản lý môn"
    COURSE ||--o{ COURSE_TOPIC : "chia chương"
    USER_ACCOUNT ||--o{ COURSE_TOPIC : "giảng viên duy trì"
    COURSE ||--o{ COURSE_SYLLABUS : "có đề cương"
    COURSE ||--o{ COURSE_OUTCOME : "có chuẩn đầu ra"
    COURSE_SYLLABUS |o--o{ COURSE_OUTCOME : "bóc tách ra"
    COURSE_SYLLABUS |o--o{ ASSESSMENT_COMPONENT : "bóc tách ra"
    COURSE ||--o{ ASSESSMENT_COMPONENT : "có thành phần đánh giá"
    COURSE_TOPIC ||--o{ TOPIC_OUTCOME : "chương phục vụ chuẩn"
    COURSE_OUTCOME ||--o{ TOPIC_OUTCOME : "được chương phục vụ"
    COURSE_OUTCOME ||--o{ OUTCOME_ASSESSMENT : "đánh giá bằng"
    ASSESSMENT_COMPONENT ||--o{ OUTCOME_ASSESSMENT : "gồm hình thức"
    USER_ACCOUNT ||--o{ COURSE_SYLLABUS : "giảng viên tải lên"
    SEMESTER ||--o{ COURSE_CLASS : "mở trong"
    COURSE ||--o{ COURSE_CLASS : "mở lớp"
    USER_ACCOUNT ||--o{ COURSE_CLASS : "phụ trách chính"
    COURSE_CLASS ||--o{ CLASS_ENROLLMENT : "danh sách lớp"
    USER_ACCOUNT ||--o{ CLASS_ENROLLMENT : "ghi danh"
    COURSE_CLASS ||--o{ COURSE_MATERIAL : "kho tài liệu"
    USER_ACCOUNT ||--o{ COURSE_MATERIAL : "tải lên"
    COURSE_MATERIAL |o--o| COURSE_MATERIAL : "thay phiên bản"
    COURSE_TOPIC |o--o{ COURSE_MATERIAL : "có thể gắn chương"
    USER_ACCOUNT ||--o{ NOTIFICATION : "nhận"
    COURSE_CLASS |o--o{ NOTIFICATION : "có thể thuộc lớp"
    USER_ACCOUNT ||--o{ SYSTEM_CONFIG : "cập nhật"
    SYSTEM_CONFIG ||--o{ SYSTEM_CONFIG_CLASS_SCOPE : "giới hạn phạm vi lớp"
    COURSE_CLASS ||--o{ SYSTEM_CONFIG_CLASS_SCOPE : "áp dụng cấu hình"
    USER_ACCOUNT ||--o{ AUDIT_LOG : "ghi vết"

    COURSE ||--o{ QUESTION : "ngân hàng cấp môn"
    COURSE_TOPIC ||--o{ QUESTION : "phân loại"
    COURSE_CLASS ||--o{ QUIZ_EXAM : "tổ chức thi"
    QUIZ_EXAM ||--o{ QUIZ_ATTEMPT : "có lượt làm"
    USER_ACCOUNT ||--o{ QUIZ_ATTEMPT : "làm bài"
    COURSE_CLASS ||--o{ ESSAY_ASSIGNMENT : "giao bài tự luận"
    ESSAY_ASSIGNMENT ||--o{ ESSAY_SUBMISSION : "nhận bài nộp"
    USER_ACCOUNT ||--o{ ESSAY_SUBMISSION : "nộp bài"
    CLASS_ENROLLMENT ||--o{ LEARNING_PATH : "lộ trình của ghi danh"
    LEARNING_PATH ||--|{ PATH_TOPIC : "chia chặng"
    COURSE_TOPIC ||--o{ PATH_TOPIC : "ứng với chương"
    COURSE_MATERIAL ||--o| KNOWLEDGE_DOC : "được lập chỉ mục"
    COURSE_CLASS ||--o{ CHAT_SESSION : "trợ giảng của lớp"
    PATH_TOPIC |o--o{ CHAT_SESSION : "có thể mở từ lộ trình"

    DEPARTMENT {
        string id PK
        string code "mã Khoa/Viện viết hoa, duy nhất, ví dụ SOICT"
        string name "tên đầy đủ Khoa/Viện/Trường"
    }

    USER_ACCOUNT {
        string id PK
        string department_id FK "Khoa/Viện trực thuộc, bắt buộc"
        string login_code "MSSV, MSGV hoặc mã Admin, duy nhất"
        string email "email tổ chức, duy nhất"
        string password_hash "mật khẩu đã mã hóa một chiều Argon2id/bcrypt (VARCHAR 255), mật khẩu thô 9-64 ký tự"
        string full_name "họ và tên"
        string role "admin | instructor | student"
        string status "pending_activation | active | locked"
        boolean must_change_password "bắt buộc đổi mật khẩu lần đầu"
        datetime temp_password_expires_at "hạn mật khẩu khởi tạo hoặc tạm, cấp + 30 ngày"
        datetime password_changed_at "lần đổi mật khẩu gần nhất"
        datetime last_login_at "lần đăng nhập gần nhất"
        string created_by FK "Admin cấp phát"
        datetime created_at "thời điểm cấp phát"
    }

    USER_SESSION {
        string id PK
        string user_id FK "tài khoản đăng nhập"
        string token_hash "mã băm refresh token hoặc jti định danh phiên, duy nhất"
        datetime created_at "thời điểm đăng nhập thành công"
        datetime expires_at "thời hạn hết hiệu lực tự nhiên của phiên, bắt buộc"
        datetime last_active_at "lần thao tác gần nhất (debounce)"
        datetime revoked_at "thời điểm thu hồi, rỗng nếu còn hiệu lực"
        string revoke_reason "logout | account_locked | password_reset | password_changed_elsewhere"
    }

    SEMESTER {
        string id PK
        string code "mã học kỳ, duy nhất, ví dụ 2025.2"
        string name "tên hiển thị"
        date start_date "ngày bắt đầu"
        date end_date "ngày kết thúc, sau ngày bắt đầu"
        boolean is_current "học kỳ hiện hành, toàn hệ thống chỉ 1"
    }

    COURSE {
        string id PK
        string department_id FK "Khoa/Viện quản lý"
        string code "mã học phần, duy nhất, khóa sửa khi đã mở lớp"
        string name "tên môn học"
        int credits "số tín chỉ 1-10"
        string description "đề cương tóm tắt, tùy chọn"
    }

    COURSE_TOPIC {
        string id PK
        string course_id FK "môn học, dùng chung cho mọi lớp của môn"
        string code "mã chương, ví dụ C4"
        string name "tên chương hoặc chủ đề"
        int order_no "thứ tự trong môn"
        string created_by FK "giảng viên dạy môn tạo hoặc sửa"
        string status "active | hidden"
    }

    COURSE_SYLLABUS {
        string id PK
        string course_id FK "môn học, đề cương dùng chung mọi lớp"
        string uploaded_by FK "giảng viên dạy môn tải lên"
        string file_name "tên tệp hiển thị"
        string storage_key "khóa định vị object trên S3/MinIO, duy nhất"
        string file_checksum "mã băm SHA-256 kiểm tra toàn vẹn tệp"
        decimal file_size_mb "dung lượng MB"
        int version_no "số phiên bản đề cương"
        int extracted_count "số chuẩn đầu ra AI bóc tách được"
        int retry_count "số lần dịch vụ AI tự thử lại, tối đa 3"
        string idempotency_key "khóa chống gửi trùng"
        string correlation_id "mã truy vết xuyên service"
        string failure_reason "lý do lỗi khi bóc tách thất bại"
        string status "uploading | queued | processing | pending_review | approved | failed | cancelled | replaced"
        datetime created_at "thời điểm tải lên"
        datetime started_at "thời điểm worker bắt đầu bóc tách"
        datetime heartbeat_at "nhịp sống worker để phát hiện treo"
        datetime completed_at "thời điểm bóc tách xong"
        datetime approved_at "thời điểm giảng viên duyệt danh sách chuẩn"
    }

    COURSE_OUTCOME {
        string id PK
        string course_id FK "môn học, dùng chung cho mọi lớp của môn"
        string syllabus_id FK "đề cương bóc tách ra, rỗng nếu giảng viên thêm tay"
        string code "mã chuẩn đầu ra trong đề cương, ví dụ CLO1"
        string statement_vi "phát biểu tiếng Việt, 1-500 ký tự"
        string statement_en "phát biểu tiếng Anh, rỗng nếu đề cương chỉ có một ngôn ngữ"
        string linked_plo "mã chuẩn đầu ra chương trình liên kết, ví dụ PLO 01, PLO 02"
        string contribution_level "I | R | M (Giới thiệu | Củng cố | Thành thạo), trích nguyên văn đề cương"
        string bloom_level "recognize | understand | apply — AI suy từ động từ phát biểu, giảng viên chốt, KHÔNG có trong đề cương"
        int order_no "thứ tự trong đề cương"
        boolean is_manual "giảng viên thêm tay hoặc sửa sau khi AI bóc tách"
        string created_by FK "giảng viên dạy môn tạo hoặc sửa"
        string status "active | hidden"
    }

    TOPIC_OUTCOME {
        string id PK
        string topic_id FK "chương trong danh mục chương của môn"
        string outcome_id FK "chuẩn đầu ra mà chương phục vụ"
        string syllabus_id FK "đề cương bóc tách ra, rỗng nếu giảng viên nối tay"
        boolean is_manual "giảng viên tự nối sau khi bóc tách"
    }

    ASSESSMENT_COMPONENT {
        string id PK
        string course_id FK "môn học"
        string syllabus_id FK "đề cương bóc tách ra"
        string name "tên thành phần, ví dụ Tham dự trên lớp, Bài tập nhóm, Thi cuối kỳ"
        decimal weight_percent "tỉ trọng phần trăm, tổng các thành phần bằng 100"
        string timing "thời gian đánh giá theo đề cương, ví dụ Tuần 15"
        int order_no "thứ tự trong đề cương"
    }

    OUTCOME_ASSESSMENT {
        string id PK
        string component_id FK "thành phần đánh giá"
        string outcome_id FK "chuẩn đầu ra được đánh giá"
        string form "quiz | essay | group_assignment | participation | other"
        boolean is_manual "giảng viên tự thêm sau khi bóc tách"
    }

    COURSE_CLASS {
        string id PK
        string semester_id FK "học kỳ mở lớp"
        string course_id FK "môn học gốc"
        string instructor_id FK "giảng viên phụ trách chính duy nhất"
        string class_code "mã lớp, duy nhất trong học kỳ"
        string name "tên hiển thị"
        string schedule "lịch học, ví dụ Thứ 2 tiết 3-5"
        string room "phòng học"
        int current_enrollment "sĩ số hiện tại, đếm ghi danh Đang học"
        int max_students "sĩ số tối đa 1-300, mặc định 60"
        boolean ai_tutor_enabled "cờ cấp lớp Trợ giảng RAG"
        boolean ai_essay_enabled "cờ cấp lớp Chấm tự luận"
        boolean ai_quiz_enabled "cờ cấp lớp Sinh đề trắc nghiệm"
        boolean ai_path_enabled "cờ cấp lớp Lộ trình học tập"
        string status "active | ended"
        datetime created_at "thời điểm mở lớp"
    }

    CLASS_ENROLLMENT {
        string id PK
        string class_id FK "lớp học phần"
        string student_id FK "sinh viên, cặp lớp và sinh viên là duy nhất"
        string status "studying | withdrawn"
        datetime enrolled_at "thời điểm ghi danh"
        datetime withdrawn_at "thời điểm rút lớp, rỗng nếu đang học"
    }

    COURSE_MATERIAL {
        string id PK
        string class_id FK "kho tài liệu dùng chung của lớp"
        string uploaded_by FK "giảng viên phụ trách lớp tải lên"
        string topic_id FK "chương liên quan, tùy chọn"
        string previous_version_id FK "phiên bản bị thay thế, rỗng nếu là bản đầu"
        string title "tiêu đề tài liệu"
        string file_name "tên tệp hiển thị"
        string storage_key "khóa định vị object trên S3/MinIO, duy nhất"
        string file_checksum "mã băm SHA-256 kiểm tra toàn vẹn tệp"
        string file_type "pdf | docx | txt"
        decimal file_size_mb "dung lượng MB"
        int page_count "tổng số trang"
        boolean has_text_layer "có lớp văn bản số"
        int version_no "số phiên bản"
        string status "active | replaced | removed"
        datetime created_at "thời điểm tải lên"
    }

    NOTIFICATION {
        string id PK
        string recipient_id FK "người nhận"
        string class_id FK "lớp liên quan, rỗng nếu thông báo chung"
        string type "WELCOME | CLASS_ASSIGNED | AI_JOB_DONE | AI_JOB_FAILED | GRADE_PUBLISHED | GRADE_ADJUSTED | APPEAL_SUBMITTED | APPEAL_RESOLVED | HELP_NEEDED | LOW_QUESTION_BANK"
        string title "tiêu đề, tối đa 150 ký tự"
        string content "nội dung, tối đa 500 ký tự"
        string link_target "đường dẫn tới màn hình công việc"
        boolean is_read "đã đọc"
        datetime read_at "thời điểm đọc"
        datetime created_at "thời điểm phát sinh"
    }

    SYSTEM_CONFIG {
        string config_key PK "ví dụ FLAG_AI_TUTOR_RAG, QUOTA_RAG_DAILY"
        string display_name "tên nghiệp vụ trên SCR-AD-03"
        string config_value "BẬT/TẮT hoặc con số hạn mức"
        string scope_mode "ALL | CUSTOM — toàn hệ thống hoặc theo danh sách lớp"
        string updated_by FK "Admin cập nhật gần nhất"
        datetime updated_at "thời điểm cập nhật"
    }

    SYSTEM_CONFIG_CLASS_SCOPE {
        string config_key FK "khóa cấu hình AI"
        string class_id FK "ID lớp học phần áp dụng, cặp PK ghép"
    }

    AUDIT_LOG {
        string id PK
        string actor_id FK "người thực hiện, rỗng nếu hệ thống tự động"
        string actor_type "user | system"
        string action "provision_user | bulk_provision | reset_password | lock_user | unlock_user | activate_password | open_class | change_instructor | enroll | withdraw | update_config | edit_question | regrade_exam | manage_catalog | manage_topic | close_class | view_question | other"
        string target_entity "loại đối tượng bị tác động"
        string target_id "khóa đối tượng bị tác động"
        string correlation_id "mã truy vết xuyên service"
        string details "giá trị trước/sau và lý do (JSONB), không chứa mật khẩu"
        datetime created_at "thời điểm phát sinh, không sửa hoặc xóa được"
    }

    QUESTION {
        string id PK
        string course_id FK "QLTN - ngân hàng cấp môn"
        string topic_id FK "chương"
        string owner_id FK "giảng viên tạo"
        string purpose "formative_weekly | official_exam"
        string status "active | hidden"
    }

    QUIZ_EXAM {
        string id PK
        string class_id FK "QLTN - lớp được giao"
        string purpose "formative_weekly | official_exam"
        string status "unpublished | published"
    }

    QUIZ_ATTEMPT {
        string id PK
        string exam_id FK "QLTN - bài thi"
        string student_id FK "sinh viên"
        decimal score "điểm thang 10"
    }

    ESSAY_ASSIGNMENT {
        string id PK
        string class_id FK "CBTL - lớp được giao"
        string status "draft | published | closed"
    }

    ESSAY_SUBMISSION {
        string id PK
        string assignment_id FK "CBTL - bài tập"
        string student_id FK "sinh viên"
        decimal final_total_score "điểm chốt thang 10"
        string status "10 trạng thái, xem ERD CBTL"
    }

    LEARNING_PATH {
        string id PK
        string enrollment_id FK "LTHT - bản ghi ghi danh của sinh viên trong lớp"
        int version_no "1-3 mỗi kỳ"
        string status "active | completed | archived"
    }

    PATH_TOPIC {
        string id PK
        string path_id FK "LTHT - lộ trình"
        string topic_id FK "chương của môn"
        string status "locked | learning | needs_review | completed"
    }

    KNOWLEDGE_DOC {
        string id PK
        string material_id FK "TGAR - phiên bản tài liệu PDF"
        string index_status "uploading | queued | processing | ready | failed | cancelled | revoked"
    }

    CHAT_SESSION {
        string id PK
        string class_id FK "TGAR - lớp học phần"
        string student_id FK "rỗng khi xóa mềm ẩn danh"
        string path_topic_id FK "chặng lộ trình, nếu mở từ LTHT"
    }
```

## Entity Reference

| Entity | Purpose | Key attributes |
|--------|---------|----------------|
| `DEPARTMENT` | Danh mục Khoa/Viện quản lý người dùng và môn học (`MD.LMSC`). | `code`, `name` |
| `USER_ACCOUNT` | Tài khoản dùng chung cho 3 vai trò, do Admin cấp phát tập trung; vòng đời Chờ kích hoạt → Đang hoạt động → Đã khóa (`MD.AUTH`). | `department_id`, `login_code`, `email`, `role`, `status`, `temp_password_expires_at` |
| `USER_SESSION` | Phiên đăng nhập; là đơn vị bị thu hồi khi khóa tài khoản, đặt lại mật khẩu hoặc đổi mật khẩu trên thiết bị khác. | `user_id` (FK), `revoked_at`, `revoke_reason` |
| `SEMESTER` | Học kỳ đào tạo; một học kỳ hiện hành làm bộ lọc mặc định. | `code`, `start_date`, `end_date`, `is_current` |
| `COURSE` | Môn học gốc; ngân hàng câu hỏi trắc nghiệm và danh mục chương gắn ở cấp này. | `department_id` (FK), `code`, `credits` |
| `COURSE_TOPIC` | Danh mục chương/chủ đề của môn, dùng chung cho mọi lớp và cho QLTN, LTHT, TGAR; do giảng viên dạy môn duy trì. | `course_id`, `created_by` (FK), `order_no` |
| `COURSE_SYLLABUS` | Tệp đề cương của môn do giảng viên dạy môn tải lên; mang trạng thái tác vụ bóc tách chuẩn đầu ra bằng AI. | `course_id`, `uploaded_by` (FK), `storage_key`, `status` |
| `COURSE_OUTCOME` | Chuẩn đầu ra của môn (mã, phát biểu song ngữ, liên kết PLO, mức độ đóng góp I/R/M), dùng chung cho mọi lớp và cho QLTN, CBTL, LTHT; có hiệu lực sau khi giảng viên duyệt. | `course_id`, `syllabus_id`, `created_by` (FK), `code`, `contribution_level` |
| `TOPIC_OUTCOME` | Ánh xạ chương phục vụ chuẩn đầu ra nào, bóc từ bảng Nội dung giảng dạy của đề cương; là căn cứ để AI gán chuẩn cho câu hỏi sinh từ tài liệu của chương. | `topic_id`, `outcome_id`, `syllabus_id` (FK) |
| `ASSESSMENT_COMPONENT` | Thành phần đánh giá của môn kèm tỉ trọng và thời gian, bóc từ bảng Các nội dung đánh giá của đề cương. | `course_id`, `syllabus_id` (FK), `weight_percent` |
| `OUTCOME_ASSESSMENT` | Ma trận kiểm tra đánh giá: mỗi chuẩn đầu ra được đánh giá ở thành phần nào bằng hình thức nào; là căn cứ cảnh báo khi dùng sai hình thức cho một chuẩn. | `component_id`, `outcome_id` (FK), `form` |
| `COURSE_CLASS` | Lớp học phần trong một học kỳ, một giảng viên phụ trách chính, kèm 4 cờ AI cấp lớp. | `semester_id`, `course_id`, `instructor_id` (FK), `class_code`, `status` |
| `CLASS_ENROLLMENT` | Ghi danh sinh viên vào lớp; được lộ trình học tập (LTHT) tham chiếu. | `class_id`, `student_id` (FK), `status` |
| `COURSE_MATERIAL` | Kho tài liệu bài giảng dùng chung của lớp, có chuỗi phiên bản; QLTN, LTHT, TGAR cùng dùng. | `class_id`, `uploaded_by`, `previous_version_id` (FK), `file_type`, `status` |
| `NOTIFICATION` | Thông báo nội bộ in-app, có trạng thái đọc và đường dẫn điều hướng. | `recipient_id`, `class_id` (FK), `type`, `is_read` |
| `SYSTEM_CONFIG` | 4 công tắc AI toàn trường (kèm chế độ phạm vi lớp) và 4 thông số hạn mức. | `config_key` (PK), `config_value`, `scope_mode` |
| `SYSTEM_CONFIG_CLASS_SCOPE` | Bảng nối chuẩn 1NF gán cấu hình AI cho từng `class_id` cụ thể khi `scope_mode = CUSTOM`. | `config_key` (FK), `class_id` (FK) |
| `AUDIT_LOG` | Nhật ký kiểm toán chỉ ghi thêm, dùng chung cho Core và các module AI. | `actor_id` (FK), `actor_type`, `action`, `target_entity`, `target_id` |
| `QUESTION`, `QUIZ_EXAM`, `QUIZ_ATTEMPT` | Thực thể trung tâm của QLTN. | xem `docs/ai-quiz-generation/srs/ai-quiz-generation-erd.md` |
| `ESSAY_ASSIGNMENT`, `ESSAY_SUBMISSION` | Thực thể trung tâm của CBTL. | xem `docs/ai-essay-grading/srs/ai-essay-grading-erd.md` |
| `LEARNING_PATH`, `PATH_TOPIC` | Thực thể trung tâm của LTHT. | xem `docs/ai-learning-path/srs/ai-learning-path-erd.md` |
| `KNOWLEDGE_DOC`, `CHAT_SESSION` | Thực thể trung tâm của TGAR. | xem `docs/ai-tutor-rag/srs/ai-tutor-rag-erd.md` |

## Notes & Assumptions

* **Kiến trúc microservice (database-per-service):** 12 thực thể Core LMS do CSDL Core quản lý; thực thể của mỗi module AI nằm trong CSDL của service đó và trỏ sang Core (cũng như trỏ chéo giữa module, ví dụ `CHAT_SESSION.path_topic_id` sang LTHT) bằng khóa tham chiếu logic, không phải khóa ngoại vật lý.
* **Công tắc AI 2 cấp (MD.LMSC BR-08):** một phân hệ AI chỉ dùng được trong lớp khi đồng thời (1) `SYSTEM_CONFIG` của cờ toàn trường đang BẬT, (2) `scope_mode = ALL` hoặc `class_id` (UUID) có mặt trong `SYSTEM_CONFIG_CLASS_SCOPE`, và (3) cờ cấp lớp tương ứng trên `COURSE_CLASS` đang BẬT. Tắt cờ toàn trường không xóa cờ cấp lớp.
* **Hạn mức vận hành cấu hình được:** 4 khóa trong `SYSTEM_CONFIG` — hạn ngạch hỏi Trợ giảng (mặc định 50 câu/sinh viên/môn/ngày, 1-500), dung lượng tệp bài nộp tự luận và tệp sinh đề (mặc định 20 MB, 1-50), dung lượng giáo trình RAG (mặc định 50 MB, 1-100), số lần thử lại tác vụ AI (mặc định 3, 1-5). Các con số này trong ERD module là giá trị mặc định.
* **Thu hồi phiên & Hiệu năng (MD.AUTH BR-06, BR-10):** khóa tài khoản hoặc Admin đặt lại mật khẩu tạm thì thu hồi mọi `USER_SESSION` còn hiệu lực; người dùng tự đổi mật khẩu thì giữ phiên hiện tại, thu hồi các phiên còn lại qua `token_hash`/`jti` và kiểm tra trên Redis. `last_active_at` được debounce (cập nhật định kỳ 5–15 phút) để tránh write amplification.
* **Đồng bộ Event-driven qua RabbitMQ:** Thay đổi cấu hình AI, thay thế/gỡ tài liệu (`CourseMaterialRemoved`, `CourseMaterialReplaced`), đổi giảng viên (`ClassInstructorChanged`) phát domain event bất đồng bộ sang các AI service để cập nhật eventual consistency.
* **Ràng buộc duy nhất ở tầng vật lý (DBML/SQL):** `SEMESTER(is_current)` có partial unique index `WHERE is_current = true`; `COURSE_CLASS(semester_id, class_code)`; `CLASS_ENROLLMENT(class_id, student_id)`; `COURSE_TOPIC(course_id, code)`; `COURSE_OUTCOME(course_id, code)`; `TOPIC_OUTCOME(topic_id, outcome_id)`; `OUTCOME_ASSESSMENT(component_id, outcome_id, form)`.
* **Sĩ số hiện tại** lưu trên `COURSE_CLASS.current_enrollment` để khóa bản ghi lớp khi ghi danh (MD.LMSC BR-05), luôn bằng số `CLASS_ENROLLMENT` ở trạng thái `studying`. Thêm lại sinh viên đã rút lớp thì khôi phục bản ghi cũ, không tạo bản mới.
* **Đổi giảng viên phụ trách giữa kỳ (MD.LMSC BR-04):** chỉ đổi `COURSE_CLASS.instructor_id`; người chấm trên các điểm đã công bố giữ nguyên ở module CBTL (`ESSAY_SUBMISSION.approved_by`). Khóa chỉnh sửa của giảng viên cũ ở QLTN được giải phóng.
* **Ba vai trò:** Admin, Giảng viên, Sinh viên. Trưởng bộ môn và khái niệm bộ môn không thuộc phạm vi GR2.
* **Danh mục chương ở cấp môn (FC.LMSC.DMC):** `COURSE_TOPIC` thuộc `COURSE`, dùng chung cho mọi lớp; chỉ giảng viên đang phụ trách lớp *Đang hoạt động* của môn được sửa; chương đã được tham chiếu chỉ chuyển `hidden`, không xóa.
* **Chuẩn đầu ra ở cấp môn (FC.LMSC.CDR):** `COURSE_OUTCOME` thuộc `COURSE`, dùng chung cho mọi lớp. Mã chuẩn, phát biểu song ngữ, `linked_plo` và `contribution_level` (I/R/M) đều **trích nguyên văn từ đề cương**. Chuẩn đã được câu hỏi, tiêu chí barem hoặc chặng lộ trình tham chiếu chỉ chuyển `hidden`, không xóa. Mỗi câu hỏi trắc nghiệm và mỗi tiêu chí barem gắn đúng `01` chuẩn chính.
* **`bloom_level` là giá trị SUY LUẬN, không có trong đề cương:** đề cương Bách Khoa chỉ ghi mức độ đóng góp I/R/M, không ghi mức Bloom. `bloom_level` do AI suy từ động từ trong phát biểu chuẩn (ví dụ "Nắm vững các khái niệm" nghiêng `understand`, "Có khả năng thiết kế, đánh giá" nghiêng `apply`) và **chỉ có hiệu lực sau khi giảng viên chốt**. Dùng để đối chiếu mức của câu hỏi `MD.QLTN` sinh ra; không được trình bày như dữ kiện trích từ đề cương.
* **Hai căn cứ kiểm chứng lấy thẳng từ đề cương:** `TOPIC_OUTCOME` cho biết chương nào phục vụ chuẩn nào (bảng Nội dung giảng dạy) — khi sinh đề từ tài liệu đã gắn chương, AI có căn cứ gán chuẩn thay vì đoán; `OUTCOME_ASSESSMENT` cho biết chuẩn nào được đánh giá bằng hình thức nào (Ma trận kiểm tra đánh giá) — cảnh báo khi gắn câu trắc nghiệm vào chuẩn mà đề cương không đánh giá bằng trắc nghiệm.
* **Bóc tách đề cương bằng AI (FC.LMSC.CDR):** `COURSE_SYLLABUS` dùng cùng mẫu tác vụ ngầm với `QUESTION_SET` của QLTN (`idempotency_key`, `correlation_id`, `retry_count`, `started_at`, `heartbeat_at` và timeout reaper). Danh sách chuẩn AI đề xuất chỉ có hiệu lực sau khi giảng viên duyệt (`approved_at`); bóc tách thất bại hoặc đang chờ duyệt thì đề cương và chuẩn đầu ra của bản trước giữ nguyên hiệu lực.
* **Kho tài liệu của lớp (FC.LMSC.TLH):** `COURSE_MATERIAL` thuộc `COURSE_CLASS`, có thể gắn một `COURSE_TOPIC`; gỡ tài liệu là xóa mềm (`removed`), thay tài liệu tạo bản ghi mới qua `previous_version_id` và chuyển bản cũ sang `replaced`. Tệp PDF không có lớp văn bản vẫn lưu được (`has_text_layer = false`) nhưng không dùng cho AI.
* **Không lưu trên ERD:** tình trạng sức khỏe 9 nút dịch vụ (đọc thời gian thực trên `SCR-AD-03`); trạng thái học kỳ Hiện hành/Sắp tới/Đã kết thúc (suy ra từ `is_current` và ngày); tệp kết quả cấp phát kèm mật khẩu (chỉ tải một lần trong phiên thao tác, không lưu).
* **Kiểm tra FK của linter:** nhiều cột FK đặt tên theo vai trò (`instructor_id`, `student_id`, `uploaded_by`, `recipient_id`, `actor_id`, `owner_id`, `created_by`, `previous_version_id`...) nên linter không tự khớp với thực thể cha; đã kiểm tay, mọi quan hệ trên sơ đồ đều có cột FK tương ứng.
