-- SQL dump generated using DBML (dbml.dbdiagram.io)
-- Database: PostgreSQL
-- Generated at: 2026-11-29T03:25:36.583Z

CREATE TYPE "qg_set_status" AS ENUM (
  'uploading',
  'queued',
  'processing',
  'pending_review',
  'approved',
  'failed',
  'cancelled'
);

CREATE TYPE "qg_lock_release_reason" AS ENUM (
  'saved',
  'cancelled',
  'expired',
  'tab_closed',
  'extension_exhausted',
  'instructor_changed'
);

CREATE TYPE "qg_bloom_level" AS ENUM (
  'recognize',
  'understand',
  'apply'
);

CREATE TYPE "qg_outcome_source" AS ENUM (
  'topic_map',
  'ai_inferred',
  'manual'
);

CREATE TYPE "qg_draft_status" AS ENUM (
  'active',
  'deleted'
);

CREATE TYPE "qg_question_status" AS ENUM (
  'active',
  'hidden'
);

CREATE TYPE "qg_question_purpose" AS ENUM (
  'formative_weekly',
  'official_exam'
);

CREATE TYPE "qg_exam_status" AS ENUM (
  'unpublished',
  'published'
);

CREATE TYPE "qg_submit_mode" AS ENUM (
  'manual',
  'auto_timeout',
  'closed_by_lecturer'
);

CREATE TYPE "qg_attempt_status" AS ENUM (
  'in_progress',
  'submitted',
  'graded'
);

CREATE TABLE "question_sets" (
  "id" uuid PRIMARY KEY,
  "material_id" uuid NOT NULL,
  "created_by" uuid NOT NULL,
  "page_from" int NOT NULL,
  "page_to" int NOT NULL,
  "requested_count" int NOT NULL,
  "ratio_recognize" int NOT NULL,
  "ratio_understand" int NOT NULL,
  "ratio_apply" int NOT NULL,
  "language" varchar(5) NOT NULL DEFAULT 'vi',
  "ai_focus_note" text,
  "generated_count" int DEFAULT 0,
  "retry_count" int NOT NULL DEFAULT 0,
  "failure_reason" text,
  "idempotency_key" varchar(100) UNIQUE,
  "correlation_id" varchar(100),
  "status" qg_set_status NOT NULL DEFAULT 'uploading',
  "created_at" timestamp NOT NULL DEFAULT (now()),
  "started_at" timestamp,
  "heartbeat_at" timestamp,
  "completed_at" timestamp
);

CREATE TABLE "set_outcome_quotas" (
  "id" uuid PRIMARY KEY,
  "question_set_id" uuid NOT NULL,
  "outcome_id" uuid NOT NULL,
  "requested_count" int NOT NULL,
  "generated_count" int DEFAULT 0
);

CREATE TABLE "edit_locks" (
  "id" uuid PRIMARY KEY,
  "question_set_id" uuid NOT NULL,
  "holder_id" uuid NOT NULL,
  "acquired_at" timestamp NOT NULL DEFAULT (now()),
  "expires_at" timestamp NOT NULL,
  "extension_count" int NOT NULL DEFAULT 0,
  "released_at" timestamp,
  "release_reason" qg_lock_release_reason
);

CREATE TABLE "draft_questions" (
  "id" uuid PRIMARY KEY,
  "question_set_id" uuid NOT NULL,
  "order_no" int NOT NULL,
  "stem" text NOT NULL,
  "bloom_level" qg_bloom_level NOT NULL,
  "outcome_id" uuid,
  "outcome_source" qg_outcome_source,
  "warn_topic_mismatch" boolean NOT NULL DEFAULT false,
  "warn_form_mismatch" boolean NOT NULL DEFAULT false,
  "warn_bloom_mismatch" boolean NOT NULL DEFAULT false,
  "is_multi_answer" boolean NOT NULL DEFAULT false,
  "explanation" text NOT NULL,
  "source_material_id" uuid,
  "source_page" int,
  "source_section" varchar(200),
  "is_manual" boolean NOT NULL DEFAULT false,
  "duplicate_question_id" uuid,
  "similarity_score" decimal(4,3),
  "status" qg_draft_status NOT NULL DEFAULT 'active'
);

CREATE TABLE "draft_options" (
  "id" uuid PRIMARY KEY,
  "draft_question_id" uuid NOT NULL,
  "label" varchar(1) NOT NULL,
  "content" text NOT NULL,
  "is_correct" boolean NOT NULL DEFAULT false
);

CREATE TABLE "questions" (
  "id" uuid PRIMARY KEY,
  "course_id" uuid NOT NULL,
  "topic_id" uuid,
  "outcome_id" uuid,
  "owner_id" uuid NOT NULL,
  "origin_set_id" uuid,
  "purpose" qg_question_purpose NOT NULL,
  "explanation" text NOT NULL,
  "source_material_id" uuid,
  "source_page" int,
  "source_section" varchar(200),
  "current_version_no" int NOT NULL DEFAULT 1,
  "status" qg_question_status NOT NULL DEFAULT 'active',
  "created_at" timestamp NOT NULL DEFAULT (now())
);

CREATE TABLE "question_versions" (
  "id" uuid PRIMARY KEY,
  "question_id" uuid NOT NULL,
  "version_no" int NOT NULL,
  "stem" text NOT NULL,
  "bloom_level" qg_bloom_level NOT NULL,
  "is_multi_answer" boolean NOT NULL DEFAULT false,
  "created_by" uuid NOT NULL,
  "created_at" timestamp NOT NULL DEFAULT (now())
);

CREATE TABLE "question_options" (
  "id" uuid PRIMARY KEY,
  "question_version_id" uuid NOT NULL,
  "label" varchar(1) NOT NULL,
  "content" text NOT NULL,
  "is_correct" boolean NOT NULL DEFAULT false
);

CREATE TABLE "quiz_exams" (
  "id" uuid PRIMARY KEY,
  "class_id" uuid NOT NULL,
  "created_by" uuid NOT NULL,
  "title" varchar(250) NOT NULL,
  "purpose" qg_question_purpose NOT NULL,
  "duration_minutes" int NOT NULL,
  "due_at" timestamp,
  "close_at" timestamp NOT NULL,
  "closed_early_at" timestamp,
  "status" qg_exam_status NOT NULL DEFAULT 'unpublished',
  "published_at" timestamp
);

CREATE TABLE "exam_questions" (
  "id" uuid PRIMARY KEY,
  "exam_id" uuid NOT NULL,
  "question_version_id" uuid,
  "order_no" int NOT NULL,
  "stem" text NOT NULL,
  "bloom_level" qg_bloom_level NOT NULL,
  "outcome_id" uuid,
  "outcome_code" varchar(10),
  "is_multi_answer" boolean NOT NULL DEFAULT false,
  "explanation" text NOT NULL DEFAULT ''
);

CREATE TABLE "exam_options" (
  "id" uuid PRIMARY KEY,
  "exam_question_id" uuid NOT NULL,
  "label" varchar(1) NOT NULL,
  "content" text NOT NULL,
  "is_correct" boolean NOT NULL DEFAULT false
);

CREATE TABLE "quiz_attempts" (
  "id" uuid PRIMARY KEY,
  "exam_id" uuid NOT NULL,
  "student_id" uuid NOT NULL,
  "started_at" timestamp NOT NULL DEFAULT (now()),
  "submitted_at" timestamp,
  "submit_mode" qg_submit_mode,
  "score" decimal(4,1),
  "previous_score" decimal(4,1),
  "correct_count" int,
  "status" qg_attempt_status NOT NULL DEFAULT 'in_progress',
  "regraded_at" timestamp
);

CREATE TABLE "attempt_answers" (
  "id" uuid PRIMARY KEY,
  "attempt_id" uuid NOT NULL,
  "exam_question_id" uuid NOT NULL,
  "selected_labels" varchar(20),
  "is_correct" boolean,
  "saved_at" timestamp
);

CREATE INDEX "idx_set_reaper" ON "question_sets" ("status", "heartbeat_at");

CREATE INDEX "idx_set_material" ON "question_sets" ("material_id", "created_at");

CREATE UNIQUE INDEX "uq_quota_set_outcome" ON "set_outcome_quotas" ("question_set_id", "outcome_id");

CREATE INDEX "idx_lock_active" ON "edit_locks" ("question_set_id", "released_at");

CREATE INDEX "idx_draft_order" ON "draft_questions" ("question_set_id", "order_no");

CREATE UNIQUE INDEX "uq_draft_option_label" ON "draft_options" ("draft_question_id", "label");

CREATE INDEX "idx_question_course" ON "questions" ("course_id", "status");

CREATE INDEX "idx_question_outcome" ON "questions" ("course_id", "outcome_id");

CREATE INDEX "idx_question_topic" ON "questions" ("course_id", "topic_id");

CREATE UNIQUE INDEX "uq_version_question_no" ON "question_versions" ("question_id", "version_no");

CREATE UNIQUE INDEX "uq_question_option_label" ON "question_options" ("question_version_id", "label");

CREATE INDEX "idx_exam_class_status" ON "quiz_exams" ("class_id", "status");

CREATE UNIQUE INDEX "uq_exam_question_order" ON "exam_questions" ("exam_id", "order_no");

CREATE INDEX "idx_exam_outcome_coverage" ON "exam_questions" ("exam_id", "outcome_code");

CREATE UNIQUE INDEX "uq_exam_option_label" ON "exam_options" ("exam_question_id", "label");

CREATE UNIQUE INDEX "uq_attempt_exam_student" ON "quiz_attempts" ("exam_id", "student_id");

CREATE UNIQUE INDEX "uq_answer_attempt_question" ON "attempt_answers" ("attempt_id", "exam_question_id");

COMMENT ON TABLE "question_sets" IS 'Mỗi tài liệu chỉ được dùng sinh đề tối đa 20 lần';

COMMENT ON COLUMN "question_sets"."material_id" IS 'tài liệu nguồn trong kho lớp — tham chiếu logic sang Core LMS';

COMMENT ON COLUMN "question_sets"."created_by" IS 'giảng viên yêu cầu sinh — tham chiếu logic sang Core LMS';

COMMENT ON COLUMN "question_sets"."page_to" IS 'cách trang bắt đầu tối đa 100 trang';

COMMENT ON COLUMN "question_sets"."requested_count" IS 'số câu yêu cầu 1-50';

COMMENT ON COLUMN "question_sets"."ratio_recognize" IS 'tỷ lệ Nhận biết phần trăm';

COMMENT ON COLUMN "question_sets"."ratio_apply" IS 'tổng ba mức bằng 100';

COMMENT ON COLUMN "question_sets"."ai_focus_note" IS 'ghi chú trọng tâm cho AI, tùy chọn';

COMMENT ON COLUMN "question_sets"."retry_count" IS 'tối đa 3 lần tự thử lại';

COMMENT ON COLUMN "question_sets"."idempotency_key" IS 'khóa chống gửi trùng';

COMMENT ON COLUMN "question_sets"."correlation_id" IS 'mã truy vết xuyên service';

COMMENT ON COLUMN "question_sets"."heartbeat_at" IS 'nhịp sống worker để phát hiện treo';

COMMENT ON TABLE "set_outcome_quotas" IS 'Tổng requested_count các dòng bằng requested_count của bộ câu hỏi';

COMMENT ON COLUMN "set_outcome_quotas"."outcome_id" IS 'chuẩn đầu ra — tham chiếu logic sang Core LMS';

COMMENT ON COLUMN "set_outcome_quotas"."requested_count" IS 'số câu yêu cầu cho chuẩn này';

COMMENT ON TABLE "edit_locks" IS 'Chống kẹt khóa bằng chỉ mục duy nhất có điều kiện WHERE released_at IS NULL';

COMMENT ON COLUMN "edit_locks"."holder_id" IS 'giảng viên đang giữ khóa — tham chiếu logic';

COMMENT ON COLUMN "edit_locks"."expires_at" IS 'hết hạn sau 15 phút không thao tác';

COMMENT ON COLUMN "edit_locks"."extension_count" IS 'tối đa 3 lần gia hạn';

COMMENT ON COLUMN "edit_locks"."released_at" IS 'rỗng nếu đang giữ khóa';

COMMENT ON COLUMN "draft_questions"."order_no" IS 'đổi được khi kéo-thả';

COMMENT ON COLUMN "draft_questions"."stem" IS 'tối thiểu 10 ký tự';

COMMENT ON COLUMN "draft_questions"."outcome_id" IS 'chuẩn đầu ra chính — tham chiếu logic; rỗng nếu môn chưa khai chuẩn';

COMMENT ON COLUMN "draft_questions"."outcome_source" IS 'căn cứ gán chuẩn';

COMMENT ON COLUMN "draft_questions"."warn_topic_mismatch" IS 'chuẩn không thuộc ánh xạ chương của tài liệu nguồn';

COMMENT ON COLUMN "draft_questions"."warn_form_mismatch" IS 'đề cương không đánh giá chuẩn này bằng trắc nghiệm';

COMMENT ON COLUMN "draft_questions"."warn_bloom_mismatch" IS 'mức Bloom của câu lệch mức đã chốt cho chuẩn';

COMMENT ON COLUMN "draft_questions"."explanation" IS 'tối thiểu 10 ký tự';

COMMENT ON COLUMN "draft_questions"."source_material_id" IS 'tài liệu trích dẫn — tham chiếu logic; rỗng với câu thêm tay';

COMMENT ON COLUMN "draft_questions"."duplicate_question_id" IS 'câu trong ngân hàng nghi trùng';

COMMENT ON COLUMN "draft_questions"."similarity_score" IS 'cảnh báo khi trên 0.90';

COMMENT ON COLUMN "draft_options"."label" IS 'A đến F';

COMMENT ON COLUMN "questions"."course_id" IS 'ngân hàng cấp môn — tham chiếu logic sang Core LMS';

COMMENT ON COLUMN "questions"."topic_id" IS 'chương — tham chiếu logic sang Core LMS';

COMMENT ON COLUMN "questions"."outcome_id" IS 'chuẩn đầu ra chính — bắt buộc khi môn đã khai chuẩn';

COMMENT ON COLUMN "questions"."owner_id" IS 'giảng viên tạo, chỉ người này được sửa';

COMMENT ON COLUMN "questions"."origin_set_id" IS 'bộ câu hỏi sinh ra, rỗng nếu thêm thẳng';

COMMENT ON COLUMN "questions"."explanation" IS 'bản mới nhất, không tách theo phiên bản';

COMMENT ON TABLE "question_versions" IS 'Sửa câu hỏi sinh phiên bản mới để đề đã xuất bản không bị đổi theo';

COMMENT ON COLUMN "question_versions"."created_by" IS 'người tạo phiên bản — tham chiếu logic';

COMMENT ON COLUMN "question_options"."label" IS 'A đến F';

COMMENT ON COLUMN "quiz_exams"."class_id" IS 'lớp học phần — tham chiếu logic sang Core LMS';

COMMENT ON COLUMN "quiz_exams"."created_by" IS 'giảng viên tạo đề — tham chiếu logic';

COMMENT ON COLUMN "quiz_exams"."due_at" IS 'hạn nộp, mốc khuyến nghị';

COMMENT ON COLUMN "quiz_exams"."close_at" IS 'hạn đóng, mốc cứng cho cả lớp';

COMMENT ON COLUMN "quiz_exams"."closed_early_at" IS 'giảng viên đóng đề sớm';

COMMENT ON COLUMN "quiz_exams"."published_at" IS 'thời điểm xuất bản và đóng băng đề';

COMMENT ON TABLE "exam_questions" IS 'Đóng băng cả mã chuẩn để bảng độ phủ của đề đã xuất bản không sai lệch về sau';

COMMENT ON COLUMN "exam_questions"."question_version_id" IS 'phiên bản được chụp lại';

COMMENT ON COLUMN "exam_questions"."stem" IS 'nội dung đã đóng băng';

COMMENT ON COLUMN "exam_questions"."outcome_id" IS 'chuẩn đầu ra đã đóng băng — tham chiếu logic';

COMMENT ON COLUMN "exam_questions"."outcome_code" IS 'mã chuẩn đã đóng băng, giữ nguyên khi chuẩn bị ẩn hoặc đổi mã';

COMMENT ON COLUMN "exam_questions"."explanation" IS 'Lời giải thích đóng băng khi xuất bản trực tiếp từ câu nháp';

COMMENT ON COLUMN "exam_options"."label" IS 'A đến F';

COMMENT ON COLUMN "exam_options"."content" IS 'đã đóng băng';

COMMENT ON COLUMN "exam_options"."is_correct" IS 'chỉ sửa khi chấm lại do lỗi đáp án';

COMMENT ON COLUMN "quiz_attempts"."student_id" IS 'sinh viên làm bài — tham chiếu logic sang Core LMS';

COMMENT ON COLUMN "quiz_attempts"."score" IS 'thang 10, làm tròn 1 chữ số';

COMMENT ON COLUMN "quiz_attempts"."previous_score" IS 'điểm trước khi chấm lại';

COMMENT ON COLUMN "attempt_answers"."selected_labels" IS 'mảng lựa chọn đã chọn, sắp xếp chuẩn';

COMMENT ON COLUMN "attempt_answers"."is_correct" IS 'đúng khi chọn đủ và chỉ đúng tập đáp án đúng';

COMMENT ON COLUMN "attempt_answers"."saved_at" IS 'lần lưu tự động gần nhất';

ALTER TABLE "set_outcome_quotas" ADD FOREIGN KEY ("question_set_id") REFERENCES "question_sets" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "edit_locks" ADD FOREIGN KEY ("question_set_id") REFERENCES "question_sets" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "draft_questions" ADD FOREIGN KEY ("question_set_id") REFERENCES "question_sets" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "draft_questions" ADD FOREIGN KEY ("duplicate_question_id") REFERENCES "questions" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "draft_options" ADD FOREIGN KEY ("draft_question_id") REFERENCES "draft_questions" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "questions" ADD FOREIGN KEY ("origin_set_id") REFERENCES "question_sets" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "question_versions" ADD FOREIGN KEY ("question_id") REFERENCES "questions" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "question_options" ADD FOREIGN KEY ("question_version_id") REFERENCES "question_versions" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "exam_questions" ADD FOREIGN KEY ("exam_id") REFERENCES "quiz_exams" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "exam_questions" ADD FOREIGN KEY ("question_version_id") REFERENCES "question_versions" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "exam_options" ADD FOREIGN KEY ("exam_question_id") REFERENCES "exam_questions" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "quiz_attempts" ADD FOREIGN KEY ("exam_id") REFERENCES "quiz_exams" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "attempt_answers" ADD FOREIGN KEY ("attempt_id") REFERENCES "quiz_attempts" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "attempt_answers" ADD FOREIGN KEY ("exam_question_id") REFERENCES "exam_questions" ("id") DEFERRABLE INITIALLY IMMEDIATE;
