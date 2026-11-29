-- SQL dump generated using DBML (dbml.dbdiagram.io)
-- Database: PostgreSQL
-- Generated at: 2026-11-28T17:35:34.819Z

CREATE TYPE "user_role" AS ENUM (
  'admin',
  'instructor',
  'student'
);

CREATE TYPE "user_status" AS ENUM (
  'pending_activation',
  'active',
  'locked'
);

CREATE TYPE "session_revoke_reason" AS ENUM (
  'logout',
  'account_locked',
  'password_reset',
  'password_changed_elsewhere'
);

CREATE TYPE "catalog_status" AS ENUM (
  'active',
  'hidden'
);

CREATE TYPE "syllabus_status" AS ENUM (
  'uploading',
  'queued',
  'processing',
  'pending_review',
  'approved',
  'failed',
  'cancelled',
  'replaced'
);

CREATE TYPE "contribution_level" AS ENUM (
  'I',
  'R',
  'M'
);

CREATE TYPE "bloom_level" AS ENUM (
  'recognize',
  'understand',
  'apply'
);

CREATE TYPE "assessment_form" AS ENUM (
  'quiz',
  'essay',
  'group_assignment',
  'participation',
  'other'
);

CREATE TYPE "class_status" AS ENUM (
  'active',
  'ended'
);

CREATE TYPE "enrollment_status" AS ENUM (
  'studying',
  'withdrawn'
);

CREATE TYPE "material_status" AS ENUM (
  'active',
  'replaced',
  'removed'
);

CREATE TYPE "material_file_type" AS ENUM (
  'pdf',
  'docx',
  'txt'
);

CREATE TYPE "config_scope_mode" AS ENUM (
  'ALL',
  'CUSTOM'
);

CREATE TYPE "actor_type" AS ENUM (
  'user',
  'system'
);

CREATE TABLE "departments" (
  "id" uuid PRIMARY KEY,
  "code" varchar(20) UNIQUE NOT NULL,
  "name" varchar(200) NOT NULL
);

CREATE TABLE "user_accounts" (
  "id" uuid PRIMARY KEY,
  "department_id" uuid NOT NULL,
  "login_code" varchar(50) UNIQUE NOT NULL,
  "email" varchar(150) UNIQUE NOT NULL,
  "password_hash" varchar(255) NOT NULL,
  "full_name" varchar(150) NOT NULL,
  "role" user_role NOT NULL,
  "status" user_status NOT NULL DEFAULT 'pending_activation',
  "must_change_password" boolean NOT NULL DEFAULT true,
  "temp_password_expires_at" timestamp,
  "password_changed_at" timestamp,
  "last_login_at" timestamp,
  "created_by" uuid,
  "created_at" timestamp NOT NULL DEFAULT (now())
);

CREATE TABLE "user_sessions" (
  "id" uuid PRIMARY KEY,
  "user_id" uuid NOT NULL,
  "token_hash" varchar(255) UNIQUE NOT NULL,
  "created_at" timestamp NOT NULL DEFAULT (now()),
  "expires_at" timestamp NOT NULL,
  "last_active_at" timestamp,
  "revoked_at" timestamp,
  "revoke_reason" session_revoke_reason
);

CREATE TABLE "semesters" (
  "id" uuid PRIMARY KEY,
  "code" varchar(20) UNIQUE NOT NULL,
  "name" varchar(100) NOT NULL,
  "start_date" date NOT NULL,
  "end_date" date NOT NULL,
  "is_current" boolean NOT NULL DEFAULT false
);

CREATE TABLE "courses" (
  "id" uuid PRIMARY KEY,
  "department_id" uuid NOT NULL,
  "code" varchar(20) UNIQUE NOT NULL,
  "name" varchar(200) NOT NULL,
  "credits" int NOT NULL,
  "description" text
);

CREATE TABLE "course_topics" (
  "id" uuid PRIMARY KEY,
  "course_id" uuid NOT NULL,
  "code" varchar(10) NOT NULL,
  "name" varchar(150) NOT NULL,
  "order_no" int NOT NULL,
  "created_by" uuid NOT NULL,
  "status" catalog_status NOT NULL DEFAULT 'active'
);

CREATE TABLE "course_syllabi" (
  "id" uuid PRIMARY KEY,
  "course_id" uuid NOT NULL,
  "uploaded_by" uuid NOT NULL,
  "file_name" varchar(255) NOT NULL,
  "storage_key" varchar(255) UNIQUE NOT NULL,
  "file_checksum" varchar(64),
  "file_size_mb" decimal(6,2),
  "version_no" int NOT NULL DEFAULT 1,
  "extracted_count" int DEFAULT 0,
  "retry_count" int NOT NULL DEFAULT 0,
  "idempotency_key" varchar(100) UNIQUE,
  "correlation_id" varchar(100),
  "failure_reason" text,
  "status" syllabus_status NOT NULL DEFAULT 'uploading',
  "created_at" timestamp NOT NULL DEFAULT (now()),
  "started_at" timestamp,
  "heartbeat_at" timestamp,
  "completed_at" timestamp,
  "approved_at" timestamp
);

CREATE TABLE "course_outcomes" (
  "id" uuid PRIMARY KEY,
  "course_id" uuid NOT NULL,
  "syllabus_id" uuid,
  "code" varchar(10) NOT NULL,
  "statement_vi" varchar(500) NOT NULL,
  "statement_en" varchar(500),
  "linked_plo" varchar(100),
  "contribution_level" contribution_level NOT NULL,
  "bloom_level" bloom_level,
  "order_no" int NOT NULL,
  "is_manual" boolean NOT NULL DEFAULT false,
  "created_by" uuid NOT NULL,
  "status" catalog_status NOT NULL DEFAULT 'active'
);

CREATE TABLE "syllabus_unmatched_topics" (
  "id" uuid PRIMARY KEY,
  "syllabus_id" uuid NOT NULL,
  "outcome_id" uuid NOT NULL,
  "topic_code_raw" varchar(50) NOT NULL,
  "resolved_topic_id" uuid,
  "created_at" timestamp NOT NULL DEFAULT (now())
);

CREATE TABLE "topic_outcomes" (
  "id" uuid PRIMARY KEY,
  "topic_id" uuid NOT NULL,
  "outcome_id" uuid NOT NULL,
  "syllabus_id" uuid,
  "is_manual" boolean NOT NULL DEFAULT false
);

CREATE TABLE "assessment_components" (
  "id" uuid PRIMARY KEY,
  "course_id" uuid NOT NULL,
  "syllabus_id" uuid,
  "name" varchar(150) NOT NULL,
  "weight_percent" decimal(5,2) NOT NULL,
  "timing" varchar(200),
  "order_no" int NOT NULL
);

CREATE TABLE "outcome_assessments" (
  "id" uuid PRIMARY KEY,
  "component_id" uuid NOT NULL,
  "outcome_id" uuid NOT NULL,
  "form" assessment_form NOT NULL,
  "is_manual" boolean NOT NULL DEFAULT false
);

CREATE TABLE "course_classes" (
  "id" uuid PRIMARY KEY,
  "semester_id" uuid NOT NULL,
  "course_id" uuid NOT NULL,
  "instructor_id" uuid NOT NULL,
  "class_code" varchar(30) NOT NULL,
  "name" varchar(200) NOT NULL,
  "schedule" varchar(100),
  "room" varchar(50),
  "current_enrollment" int NOT NULL DEFAULT 0,
  "max_students" int NOT NULL DEFAULT 60,
  "ai_tutor_enabled" boolean NOT NULL DEFAULT false,
  "ai_essay_enabled" boolean NOT NULL DEFAULT false,
  "ai_quiz_enabled" boolean NOT NULL DEFAULT false,
  "ai_path_enabled" boolean NOT NULL DEFAULT false,
  "status" class_status NOT NULL DEFAULT 'active',
  "created_at" timestamp NOT NULL DEFAULT (now())
);

CREATE TABLE "class_enrollments" (
  "id" uuid PRIMARY KEY,
  "class_id" uuid NOT NULL,
  "student_id" uuid NOT NULL,
  "status" enrollment_status NOT NULL DEFAULT 'studying',
  "enrolled_at" timestamp NOT NULL DEFAULT (now()),
  "withdrawn_at" timestamp
);

CREATE TABLE "course_materials" (
  "id" uuid PRIMARY KEY,
  "class_id" uuid NOT NULL,
  "uploaded_by" uuid NOT NULL,
  "topic_id" uuid,
  "previous_version_id" uuid,
  "title" varchar(250) NOT NULL,
  "file_name" varchar(255) NOT NULL,
  "storage_key" varchar(255) UNIQUE NOT NULL,
  "file_checksum" varchar(64),
  "file_type" material_file_type NOT NULL,
  "file_size_mb" decimal(6,2) NOT NULL,
  "page_count" int,
  "has_text_layer" boolean NOT NULL DEFAULT false,
  "version_no" int NOT NULL DEFAULT 1,
  "status" material_status NOT NULL DEFAULT 'active',
  "created_at" timestamp NOT NULL DEFAULT (now())
);

CREATE TABLE "notifications" (
  "id" uuid PRIMARY KEY,
  "recipient_id" uuid NOT NULL,
  "class_id" uuid,
  "type" varchar(50) NOT NULL,
  "title" varchar(150) NOT NULL,
  "content" varchar(500) NOT NULL,
  "link_target" varchar(500),
  "is_read" boolean NOT NULL DEFAULT false,
  "read_at" timestamp,
  "created_at" timestamp NOT NULL DEFAULT (now())
);

CREATE TABLE "system_configs" (
  "config_key" varchar(60) PRIMARY KEY,
  "display_name" varchar(200) NOT NULL,
  "config_value" varchar(100) NOT NULL,
  "scope_mode" config_scope_mode NOT NULL DEFAULT 'ALL',
  "updated_by" uuid,
  "updated_at" timestamp NOT NULL DEFAULT (now())
);

CREATE TABLE "system_config_class_scopes" (
  "config_key" varchar(60) NOT NULL,
  "class_id" uuid NOT NULL,
  PRIMARY KEY ("config_key", "class_id")
);

CREATE TABLE "audit_logs" (
  "id" uuid PRIMARY KEY,
  "actor_id" uuid,
  "actor_type" actor_type NOT NULL DEFAULT 'user',
  "action" varchar(50) NOT NULL,
  "target_entity" varchar(60) NOT NULL,
  "target_id" varchar(64),
  "correlation_id" varchar(100),
  "details" jsonb,
  "created_at" timestamp NOT NULL DEFAULT (now())
);

CREATE INDEX "idx_session_user_active" ON "user_sessions" ("user_id", "revoked_at");

CREATE INDEX "idx_session_expiry" ON "user_sessions" ("expires_at");

CREATE UNIQUE INDEX "uq_topic_course_code" ON "course_topics" ("course_id", "code");

CREATE INDEX "idx_syllabus_course_status" ON "course_syllabi" ("course_id", "status");

CREATE INDEX "idx_syllabus_reaper" ON "course_syllabi" ("status", "heartbeat_at");

CREATE UNIQUE INDEX "uq_outcome_course_code" ON "course_outcomes" ("course_id", "code");

CREATE UNIQUE INDEX "uq_topic_outcome" ON "topic_outcomes" ("topic_id", "outcome_id");

CREATE UNIQUE INDEX "uq_outcome_assessment" ON "outcome_assessments" ("component_id", "outcome_id", "form");

CREATE UNIQUE INDEX "uq_class_semester_code" ON "course_classes" ("semester_id", "class_code");

CREATE INDEX "idx_class_instructor" ON "course_classes" ("instructor_id", "status");

CREATE UNIQUE INDEX "uq_enrollment_class_student" ON "class_enrollments" ("class_id", "student_id");

CREATE INDEX "idx_material_class_status" ON "course_materials" ("class_id", "status");

CREATE INDEX "idx_notification_inbox" ON "notifications" ("recipient_id", "is_read", "created_at");

CREATE INDEX "idx_audit_target" ON "audit_logs" ("target_entity", "target_id");

CREATE INDEX "idx_audit_time" ON "audit_logs" ("created_at");

COMMENT ON TABLE "departments" IS 'Danh mục Khoa/Viện quản lý môn học và tài khoản';

COMMENT ON COLUMN "departments"."code" IS 'mã Khoa/Viện viết hoa, ví dụ SOICT';

COMMENT ON COLUMN "departments"."name" IS 'tên đầy đủ Khoa/Viện/Trường';

COMMENT ON COLUMN "user_accounts"."department_id" IS 'Khoa/Viện trực thuộc';

COMMENT ON COLUMN "user_accounts"."login_code" IS 'MSSV, MSGV hoặc mã Admin, dùng để đăng nhập';

COMMENT ON COLUMN "user_accounts"."email" IS 'email tổ chức, dùng để đăng nhập';

COMMENT ON COLUMN "user_accounts"."password_hash" IS 'mật khẩu đã mã hóa một chiều Argon2id/bcrypt';

COMMENT ON COLUMN "user_accounts"."must_change_password" IS 'bắt buộc đổi mật khẩu lần đầu';

COMMENT ON COLUMN "user_accounts"."temp_password_expires_at" IS 'hạn mật khẩu khởi tạo hoặc tạm, cấp cộng 30 ngày';

COMMENT ON COLUMN "user_accounts"."created_by" IS 'Admin cấp phát tài khoản này';

COMMENT ON TABLE "user_sessions" IS 'Phiên được kiểm tra nhanh trên Redis; bảng này giữ bản ghi lưu vết thu hồi';

COMMENT ON COLUMN "user_sessions"."token_hash" IS 'mã băm refresh token hoặc jti định danh phiên';

COMMENT ON COLUMN "user_sessions"."expires_at" IS 'thời hạn hết hiệu lực tự nhiên của phiên';

COMMENT ON COLUMN "user_sessions"."last_active_at" IS 'lần thao tác gần nhất, ghi theo chu kỳ 5-15 phút để tránh ghi dồn';

COMMENT ON COLUMN "user_sessions"."revoked_at" IS 'rỗng nếu phiên còn hiệu lực';

COMMENT ON TABLE "semesters" IS 'Ràng buộc 1 học kỳ hiện hành dùng partial unique index WHERE is_current = true, thêm sau khi tạo bảng';

COMMENT ON COLUMN "semesters"."code" IS 'mã học kỳ, ví dụ 2025.2';

COMMENT ON COLUMN "semesters"."end_date" IS 'phải sau ngày bắt đầu';

COMMENT ON COLUMN "semesters"."is_current" IS 'toàn hệ thống chỉ 1 học kỳ hiện hành';

COMMENT ON COLUMN "courses"."code" IS 'mã học phần, khóa sửa khi đã mở lớp';

COMMENT ON COLUMN "courses"."credits" IS 'số tín chỉ 1-10';

COMMENT ON COLUMN "courses"."description" IS 'đề cương tóm tắt, tùy chọn';

COMMENT ON TABLE "course_topics" IS 'Chương đã được tham chiếu chỉ chuyển hidden, không xóa';

COMMENT ON COLUMN "course_topics"."course_id" IS 'dùng chung cho mọi lớp của môn';

COMMENT ON COLUMN "course_topics"."code" IS 'mã chương, ví dụ C4';

COMMENT ON COLUMN "course_topics"."created_by" IS 'giảng viên dạy môn';

COMMENT ON TABLE "course_syllabi" IS 'Tác vụ bóc tách chạy ngầm; reaper quét theo status và heartbeat_at';

COMMENT ON COLUMN "course_syllabi"."course_id" IS 'đề cương dùng chung mọi lớp của môn';

COMMENT ON COLUMN "course_syllabi"."uploaded_by" IS 'giảng viên dạy môn tải lên';

COMMENT ON COLUMN "course_syllabi"."storage_key" IS 'khóa định vị object trên S3/MinIO';

COMMENT ON COLUMN "course_syllabi"."file_checksum" IS 'mã băm SHA-256 kiểm tra toàn vẹn tệp';

COMMENT ON COLUMN "course_syllabi"."extracted_count" IS 'số chuẩn đầu ra AI bóc tách được';

COMMENT ON COLUMN "course_syllabi"."retry_count" IS 'tối đa 3 lần tự thử lại';

COMMENT ON COLUMN "course_syllabi"."idempotency_key" IS 'khóa chống gửi trùng tác vụ bóc tách';

COMMENT ON COLUMN "course_syllabi"."correlation_id" IS 'mã truy vết xuyên service';

COMMENT ON COLUMN "course_syllabi"."heartbeat_at" IS 'nhịp sống worker để phát hiện treo';

COMMENT ON COLUMN "course_syllabi"."approved_at" IS 'thời điểm giảng viên duyệt danh sách chuẩn';

COMMENT ON TABLE "course_outcomes" IS 'Nguồn gắn chuẩn chung cho QLTN, CBTL, LTHT; chuẩn đã tham chiếu chỉ chuyển hidden';

COMMENT ON COLUMN "course_outcomes"."course_id" IS 'dùng chung cho mọi lớp của môn';

COMMENT ON COLUMN "course_outcomes"."syllabus_id" IS 'rỗng nếu giảng viên thêm tay';

COMMENT ON COLUMN "course_outcomes"."code" IS 'mã chuẩn trong đề cương, ví dụ CLO1';

COMMENT ON COLUMN "course_outcomes"."statement_vi" IS 'phát biểu tiếng Việt';

COMMENT ON COLUMN "course_outcomes"."statement_en" IS 'phát biểu tiếng Anh, rỗng nếu đề cương một ngôn ngữ';

COMMENT ON COLUMN "course_outcomes"."linked_plo" IS 'mã PLO liên kết, ví dụ PLO 01, PLO 02';

COMMENT ON COLUMN "course_outcomes"."contribution_level" IS 'mức độ đóng góp trích nguyên văn đề cương';

COMMENT ON COLUMN "course_outcomes"."bloom_level" IS 'AI suy từ động từ phát biểu, giảng viên chốt, KHÔNG có trong đề cương';

COMMENT ON COLUMN "course_outcomes"."is_manual" IS 'giảng viên thêm tay hoặc sửa sau bóc tách';

COMMENT ON TABLE "syllabus_unmatched_topics" IS 'FC.LMSC.CDR.NL.07 — dòng ánh xạ chương AI bóc được nhưng chưa khớp danh mục chương của môn. Giảng viên chọn chương có sẵn (ghi resolved_topic_id rồi chuyển thành topic_outcomes thật) hoặc tạo chương mới, hoặc bỏ qua dòng này; khóa nút Duyệt danh sách của syllabus tới khi mọi dòng được xử lý';

COMMENT ON COLUMN "syllabus_unmatched_topics"."topic_code_raw" IS 'mã/tên chương đọc từ đề cương, không khớp chương nào trong danh mục môn';

COMMENT ON COLUMN "syllabus_unmatched_topics"."resolved_topic_id" IS 'giảng viên chọn chương có sẵn để gắn; rỗng tới khi xử lý';

COMMENT ON TABLE "topic_outcomes" IS 'Bóc từ bảng Nội dung giảng dạy; căn cứ để AI gán chuẩn cho câu hỏi sinh theo chương';

COMMENT ON COLUMN "topic_outcomes"."syllabus_id" IS 'rỗng nếu giảng viên nối tay';

COMMENT ON COLUMN "assessment_components"."name" IS 'ví dụ Tham dự trên lớp, Bài tập nhóm, Thi cuối kỳ';

COMMENT ON COLUMN "assessment_components"."weight_percent" IS 'tổng các thành phần của môn bằng 100';

COMMENT ON COLUMN "assessment_components"."timing" IS 'thời gian đánh giá theo đề cương, ví dụ Tuần 15';

COMMENT ON TABLE "outcome_assessments" IS 'Ma trận kiểm tra đánh giá; căn cứ cảnh báo khi dùng sai hình thức cho một chuẩn';

COMMENT ON COLUMN "course_classes"."instructor_id" IS 'giảng viên phụ trách chính duy nhất';

COMMENT ON COLUMN "course_classes"."class_code" IS 'duy nhất trong học kỳ';

COMMENT ON COLUMN "course_classes"."schedule" IS 'ví dụ Thứ 2 tiết 3-5';

COMMENT ON COLUMN "course_classes"."current_enrollment" IS 'đếm ghi danh Đang học, giữ để khóa chống vượt sĩ số';

COMMENT ON COLUMN "course_classes"."max_students" IS 'sĩ số tối đa 1-300';

COMMENT ON COLUMN "class_enrollments"."withdrawn_at" IS 'rỗng nếu đang học';

COMMENT ON COLUMN "course_materials"."class_id" IS 'kho tài liệu dùng chung của lớp';

COMMENT ON COLUMN "course_materials"."topic_id" IS 'chương liên quan, tùy chọn';

COMMENT ON COLUMN "course_materials"."previous_version_id" IS 'phiên bản bị thay thế';

COMMENT ON COLUMN "course_materials"."has_text_layer" IS 'tệp không có lớp văn bản vẫn lưu nhưng không dùng cho AI';

COMMENT ON COLUMN "notifications"."class_id" IS 'rỗng nếu thông báo chung';

COMMENT ON COLUMN "notifications"."type" IS 'WELCOME, CLASS_ASSIGNED, AI_JOB_DONE, AI_JOB_FAILED, GRADE_PUBLISHED, GRADE_ADJUSTED, APPEAL_SUBMITTED, APPEAL_RESOLVED, HELP_NEEDED, LOW_QUESTION_BANK';

COMMENT ON COLUMN "notifications"."link_target" IS 'đường dẫn tới màn hình công việc';

COMMENT ON COLUMN "system_configs"."config_key" IS 'ví dụ FLAG_AI_TUTOR_RAG, QUOTA_RAG_DAILY';

COMMENT ON COLUMN "system_configs"."display_name" IS 'tên nghiệp vụ hiển thị trên màn hình cấu hình';

COMMENT ON COLUMN "system_configs"."config_value" IS 'BẬT/TẮT hoặc con số hạn mức';

COMMENT ON TABLE "system_config_class_scopes" IS 'Danh sách lớp áp dụng khi cấu hình ở chế độ CUSTOM';

COMMENT ON TABLE "audit_logs" IS 'Chỉ ghi thêm, không sửa không xóa; cân nhắc phân vùng theo thời gian khi dữ liệu lớn';

COMMENT ON COLUMN "audit_logs"."actor_id" IS 'rỗng nếu hệ thống tự động';

COMMENT ON COLUMN "audit_logs"."action" IS 'provision_user, reset_password, lock_user, open_class, enroll, update_config, manage_topic...';

COMMENT ON COLUMN "audit_logs"."target_entity" IS 'loại đối tượng bị tác động';

COMMENT ON COLUMN "audit_logs"."target_id" IS 'khóa đối tượng bị tác động';

COMMENT ON COLUMN "audit_logs"."details" IS 'giá trị trước và sau cùng lý do, KHÔNG chứa mật khẩu';

ALTER TABLE "user_accounts" ADD FOREIGN KEY ("department_id") REFERENCES "departments" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "user_accounts" ADD FOREIGN KEY ("created_by") REFERENCES "user_accounts" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "user_sessions" ADD FOREIGN KEY ("user_id") REFERENCES "user_accounts" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "courses" ADD FOREIGN KEY ("department_id") REFERENCES "departments" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "course_topics" ADD FOREIGN KEY ("course_id") REFERENCES "courses" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "course_topics" ADD FOREIGN KEY ("created_by") REFERENCES "user_accounts" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "course_syllabi" ADD FOREIGN KEY ("course_id") REFERENCES "courses" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "course_syllabi" ADD FOREIGN KEY ("uploaded_by") REFERENCES "user_accounts" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "course_outcomes" ADD FOREIGN KEY ("course_id") REFERENCES "courses" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "course_outcomes" ADD FOREIGN KEY ("syllabus_id") REFERENCES "course_syllabi" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "course_outcomes" ADD FOREIGN KEY ("created_by") REFERENCES "user_accounts" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "syllabus_unmatched_topics" ADD FOREIGN KEY ("syllabus_id") REFERENCES "course_syllabi" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "syllabus_unmatched_topics" ADD FOREIGN KEY ("outcome_id") REFERENCES "course_outcomes" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "syllabus_unmatched_topics" ADD FOREIGN KEY ("resolved_topic_id") REFERENCES "course_topics" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "topic_outcomes" ADD FOREIGN KEY ("topic_id") REFERENCES "course_topics" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "topic_outcomes" ADD FOREIGN KEY ("outcome_id") REFERENCES "course_outcomes" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "topic_outcomes" ADD FOREIGN KEY ("syllabus_id") REFERENCES "course_syllabi" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "assessment_components" ADD FOREIGN KEY ("course_id") REFERENCES "courses" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "assessment_components" ADD FOREIGN KEY ("syllabus_id") REFERENCES "course_syllabi" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "outcome_assessments" ADD FOREIGN KEY ("component_id") REFERENCES "assessment_components" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "outcome_assessments" ADD FOREIGN KEY ("outcome_id") REFERENCES "course_outcomes" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "course_classes" ADD FOREIGN KEY ("semester_id") REFERENCES "semesters" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "course_classes" ADD FOREIGN KEY ("course_id") REFERENCES "courses" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "course_classes" ADD FOREIGN KEY ("instructor_id") REFERENCES "user_accounts" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "class_enrollments" ADD FOREIGN KEY ("class_id") REFERENCES "course_classes" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "class_enrollments" ADD FOREIGN KEY ("student_id") REFERENCES "user_accounts" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "course_materials" ADD FOREIGN KEY ("class_id") REFERENCES "course_classes" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "course_materials" ADD FOREIGN KEY ("uploaded_by") REFERENCES "user_accounts" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "course_materials" ADD FOREIGN KEY ("topic_id") REFERENCES "course_topics" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "course_materials" ADD FOREIGN KEY ("previous_version_id") REFERENCES "course_materials" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "notifications" ADD FOREIGN KEY ("recipient_id") REFERENCES "user_accounts" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "notifications" ADD FOREIGN KEY ("class_id") REFERENCES "course_classes" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "system_configs" ADD FOREIGN KEY ("updated_by") REFERENCES "user_accounts" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "system_config_class_scopes" ADD FOREIGN KEY ("config_key") REFERENCES "system_configs" ("config_key") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "system_config_class_scopes" ADD FOREIGN KEY ("class_id") REFERENCES "course_classes" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "audit_logs" ADD FOREIGN KEY ("actor_id") REFERENCES "user_accounts" ("id") DEFERRABLE INITIALLY IMMEDIATE;
