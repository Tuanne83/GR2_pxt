-- SQL dump generated using DBML (dbml.dbdiagram.io)
-- Database: PostgreSQL
-- Generated at: 2026-11-17T14:29:58.944Z

CREATE TYPE "lp_job_type" AS ENUM (
  'create',
  'recreate',
  'rebalance'
);

CREATE TYPE "lp_job_status" AS ENUM (
  'queued',
  'processing',
  'succeeded',
  'failed'
);

CREATE TYPE "lp_path_status" AS ENUM (
  'active',
  'completed',
  'archived'
);

CREATE TYPE "lp_topic_status" AS ENUM (
  'locked',
  'learning',
  'needs_review',
  'completed'
);

CREATE TYPE "lp_completion_mode" AS ENUM (
  'passed',
  'self_confirmed'
);

CREATE TYPE "lp_attempt_status" AS ENUM (
  'in_progress',
  'submitted'
);

CREATE TYPE "lp_submit_mode" AS ENUM (
  'manual',
  'auto_timeout'
);

CREATE TABLE "learning_paths" (
  "id" uuid PRIMARY KEY,
  "enrollment_id" uuid NOT NULL,
  "student_id" uuid NOT NULL,
  "class_id" uuid NOT NULL,
  "semester_id" uuid NOT NULL,
  "version_no" int NOT NULL DEFAULT 1,
  "target_score" decimal(3,1) NOT NULL,
  "duration_weeks" int NOT NULL,
  "hours_per_week" int NOT NULL,
  "progress_percent" decimal(5,2) NOT NULL DEFAULT 0,
  "status" lp_path_status NOT NULL DEFAULT 'active',
  "created_at" timestamp NOT NULL DEFAULT (now()),
  "completed_at" timestamp,
  "archived_at" timestamp
);

CREATE TABLE "path_jobs" (
  "id" uuid PRIMARY KEY,
  "enrollment_id" uuid NOT NULL,
  "student_id" uuid NOT NULL,
  "class_id" uuid NOT NULL,
  "path_id" uuid,
  "job_type" lp_job_type NOT NULL,
  "idempotency_key" varchar(100) UNIQUE,
  "correlation_id" varchar(100),
  "target_score" decimal(3,1),
  "duration_weeks" int,
  "hours_per_week" int,
  "extend_weeks" int,
  "retry_count" int NOT NULL DEFAULT 0,
  "status" lp_job_status NOT NULL DEFAULT 'queued',
  "error_code" varchar(20),
  "created_at" timestamp NOT NULL DEFAULT (now()),
  "started_at" timestamp,
  "heartbeat_at" timestamp,
  "finished_at" timestamp
);

CREATE TABLE "path_topics" (
  "id" uuid PRIMARY KEY,
  "path_id" uuid NOT NULL,
  "topic_id" uuid NOT NULL,
  "week_no" int NOT NULL,
  "order_no" int NOT NULL,
  "due_at" timestamp,
  "material_id" uuid,
  "page_from" int,
  "page_to" int,
  "reading_viewed" boolean NOT NULL DEFAULT false,
  "suggested_questions" jsonb,
  "status" lp_topic_status NOT NULL DEFAULT 'locked',
  "consecutive_fail_count" int NOT NULL DEFAULT 0,
  "best_score" decimal(4,1),
  "completion_mode" lp_completion_mode,
  "completed_at" timestamp
);

CREATE TABLE "mastery_attempts" (
  "id" uuid PRIMARY KEY,
  "path_topic_id" uuid NOT NULL,
  "question_count" int NOT NULL,
  "status" lp_attempt_status NOT NULL DEFAULT 'in_progress',
  "started_at" timestamp NOT NULL DEFAULT (now()),
  "submitted_at" timestamp,
  "submit_mode" lp_submit_mode,
  "correct_count" int,
  "score" decimal(4,1),
  "passed" boolean,
  "is_review" boolean NOT NULL DEFAULT false
);

CREATE TABLE "mastery_answers" (
  "id" uuid PRIMARY KEY,
  "attempt_id" uuid NOT NULL,
  "question_version_id" uuid NOT NULL,
  "order_no" int NOT NULL,
  "selected_labels" varchar(20),
  "is_correct" boolean,
  "saved_at" timestamp
);

CREATE INDEX "idx_path_enrollment" ON "learning_paths" ("enrollment_id", "status");

CREATE INDEX "idx_path_class_monitor" ON "learning_paths" ("class_id", "status");

CREATE INDEX "idx_job_reaper" ON "path_jobs" ("status", "heartbeat_at");

CREATE INDEX "idx_job_enrollment" ON "path_jobs" ("enrollment_id", "status");

CREATE UNIQUE INDEX "uq_path_job_active" ON "path_jobs" ("enrollment_id")
  WHERE status IN ('queued', 'processing');

CREATE UNIQUE INDEX "uq_path_active" ON "learning_paths" ("enrollment_id")
  WHERE status = 'active';

CREATE UNIQUE INDEX "uq_topic_path_order" ON "path_topics" ("path_id", "order_no");

CREATE INDEX "idx_attempt_topic" ON "mastery_attempts" ("path_topic_id", "started_at");

CREATE UNIQUE INDEX "uq_answer_attempt_order" ON "mastery_answers" ("attempt_id", "order_no");

COMMENT ON TABLE "learning_paths" IS 'Mỗi ghi danh chỉ có 1 lộ trình active; ràng buộc dùng chỉ mục duy nhất có điều kiện';

COMMENT ON COLUMN "learning_paths"."enrollment_id" IS 'ghi danh của sinh viên — tham chiếu logic sang Core LMS';

COMMENT ON COLUMN "learning_paths"."student_id" IS 'bản sao đọc từ ghi danh để tự chủ truy vấn, không join chéo CSDL';

COMMENT ON COLUMN "learning_paths"."class_id" IS 'bản sao đọc';

COMMENT ON COLUMN "learning_paths"."semester_id" IS 'bản sao đọc, dùng kiểm hạn mức 3 lần mỗi kỳ';

COMMENT ON COLUMN "learning_paths"."version_no" IS 'mỗi kỳ tối đa 3 bản';

COMMENT ON COLUMN "learning_paths"."target_score" IS 'điểm mục tiêu 5.0-10.0, bước 0.5';

COMMENT ON COLUMN "learning_paths"."duration_weeks" IS 'thời hạn 1-16 tuần, gồm cả số tuần gia hạn';

COMMENT ON COLUMN "learning_paths"."hours_per_week" IS 'quỹ giờ tự học 1-40 giờ mỗi tuần';

COMMENT ON COLUMN "learning_paths"."archived_at" IS 'chuyển lưu trữ khi bản mới sinh thành công';

COMMENT ON TABLE "path_jobs" IS 'Tối đa 1 job queued hoặc processing cho mỗi ghi danh';

COMMENT ON COLUMN "path_jobs"."enrollment_id" IS 'tham chiếu logic sang Core LMS';

COMMENT ON COLUMN "path_jobs"."student_id" IS 'bản sao đọc';

COMMENT ON COLUMN "path_jobs"."class_id" IS 'bản sao đọc';

COMMENT ON COLUMN "path_jobs"."path_id" IS 'lộ trình được tạo hoặc tái cân bằng';

COMMENT ON COLUMN "path_jobs"."idempotency_key" IS 'khóa chống gửi trùng';

COMMENT ON COLUMN "path_jobs"."correlation_id" IS 'mã truy vết xuyên service';

COMMENT ON COLUMN "path_jobs"."target_score" IS 'giữ tham số để Thử lại không phải nhập lại';

COMMENT ON COLUMN "path_jobs"."extend_weeks" IS 'số tuần gia hạn khi tái cân bằng';

COMMENT ON COLUMN "path_jobs"."retry_count" IS 'tối đa 3, lấy từ cấu hình hệ thống';

COMMENT ON COLUMN "path_jobs"."error_code" IS 'E-LP-04 khi thất bại';

COMMENT ON COLUMN "path_jobs"."heartbeat_at" IS 'nhịp sống worker để phát hiện treo';

COMMENT ON COLUMN "path_topics"."topic_id" IS 'chương của môn — tham chiếu logic sang Core LMS';

COMMENT ON COLUMN "path_topics"."order_no" IS 'thứ tự mở khóa';

COMMENT ON COLUMN "path_topics"."due_at" IS 'hạn hoàn thành tuần';

COMMENT ON COLUMN "path_topics"."material_id" IS 'tài liệu giao đọc — tham chiếu logic';

COMMENT ON COLUMN "path_topics"."suggested_questions" IS '1-3 câu gợi ý hỏi Trợ giảng';

COMMENT ON COLUMN "path_topics"."consecutive_fail_count" IS 'về 0 khi đạt';

COMMENT ON COLUMN "path_topics"."best_score" IS 'điểm kiểm chứng cao nhất';

COMMENT ON COLUMN "mastery_attempts"."question_count" IS 'số câu bốc được 5-10';

COMMENT ON COLUMN "mastery_attempts"."started_at" IS 'làm trong 15 phút';

COMMENT ON COLUMN "mastery_attempts"."score" IS 'thang 10, làm tròn 1 chữ số';

COMMENT ON COLUMN "mastery_attempts"."passed" IS 'đạt khi từ 7.0';

COMMENT ON COLUMN "mastery_attempts"."is_review" IS 'làm lại để ôn chủ đề đã hoàn thành';

COMMENT ON TABLE "mastery_answers" IS 'Chuẩn đầu ra của câu suy từ question_version_id bên QLTN, không lưu lại ở đây';

COMMENT ON COLUMN "mastery_answers"."question_version_id" IS 'câu nhãn Quiz tuần — tham chiếu logic sang CSDL QLTN';

COMMENT ON COLUMN "mastery_answers"."selected_labels" IS 'mảng lựa chọn đã chọn, sắp xếp chuẩn';

COMMENT ON COLUMN "mastery_answers"."is_correct" IS 'đúng khi chọn đủ và chỉ đúng tập đáp án đúng';

ALTER TABLE "path_jobs" ADD FOREIGN KEY ("path_id") REFERENCES "learning_paths" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "path_topics" ADD FOREIGN KEY ("path_id") REFERENCES "learning_paths" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "mastery_attempts" ADD FOREIGN KEY ("path_topic_id") REFERENCES "path_topics" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "mastery_answers" ADD FOREIGN KEY ("attempt_id") REFERENCES "mastery_attempts" ("id") DEFERRABLE INITIALLY IMMEDIATE;
