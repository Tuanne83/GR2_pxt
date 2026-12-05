-- SQL dump generated using DBML (dbml.dbdiagram.io)
-- Database: PostgreSQL
-- Generated at: 2026-11-17T14:28:58.980Z

CREATE TYPE "eg_assignment_status" AS ENUM (
  'draft',
  'published',
  'closed'
);

CREATE TYPE "eg_submission_file_type" AS ENUM (
  'pdf',
  'jpg',
  'jpeg',
  'png'
);

CREATE TYPE "eg_submission_status" AS ENUM (
  'not_submitted',
  'no_submission',
  'submitted',
  'grading',
  'pending_review',
  'approved',
  'grading_error',
  'published',
  'regrading',
  'republished'
);

CREATE TYPE "eg_regrade_status" AS ENUM (
  'pending',
  'resolved'
);

CREATE TYPE "eg_regrade_decision" AS ENUM (
  'accepted',
  'rejected'
);

CREATE TYPE "eg_score_change_source" AS ENUM (
  'regrade',
  'manual_adjust'
);

CREATE TABLE "essay_assignments" (
  "id" uuid PRIMARY KEY,
  "class_id" uuid NOT NULL,
  "created_by" uuid NOT NULL,
  "title" varchar(250) NOT NULL,
  "prompt" text NOT NULL,
  "model_answer" text,
  "prompt_attachment_key" text,
  "prompt_attachment_name" text,
  "prompt_attachment_size_bytes" int,
  "due_at" timestamp NOT NULL,
  "close_at" timestamp NOT NULL,
  "regrade_window_days" int NOT NULL DEFAULT 7,
  "allow_handwriting" boolean NOT NULL DEFAULT false,
  "status" eg_assignment_status NOT NULL DEFAULT 'draft',
  "published_at" timestamp,
  "scores_published_at" timestamp,
  CONSTRAINT "ck_essay_prompt_attachment_complete" CHECK (
    (prompt_attachment_key IS NULL AND prompt_attachment_name IS NULL AND prompt_attachment_size_bytes IS NULL)
    OR (prompt_attachment_key IS NOT NULL AND prompt_attachment_name IS NOT NULL AND prompt_attachment_size_bytes > 0 AND prompt_attachment_size_bytes <= 20971520)
  )
);

CREATE TABLE "rubric_criteria" (
  "id" uuid PRIMARY KEY,
  "assignment_id" uuid NOT NULL,
  "outcome_id" uuid,
  "warn_form_mismatch" boolean NOT NULL DEFAULT false,
  "code" varchar(20) NOT NULL,
  "description" text NOT NULL,
  "max_score" decimal(4,2) NOT NULL,
  "order_no" int NOT NULL,
  "ai_suggested" boolean NOT NULL DEFAULT false
);

CREATE TABLE "essay_submissions" (
  "id" uuid PRIMARY KEY,
  "assignment_id" uuid NOT NULL,
  "student_id" uuid NOT NULL,
  "draft_text" text,
  "draft_saved_at" timestamp,
  "content_text" text,
  "file_name" varchar(255),
  "storage_key" varchar(255),
  "file_checksum" varchar(64),
  "file_type" eg_submission_file_type,
  "is_handwritten" boolean NOT NULL DEFAULT false,
  "ocr_text" text,
  "ocr_confidence" decimal(5,2),
  "submitted_at" timestamp,
  "is_late" boolean NOT NULL DEFAULT false,
  "locked_at" timestamp,
  "version" int NOT NULL DEFAULT 1,
  "max_similarity" decimal(5,2),
  "grading_retry_count" int NOT NULL DEFAULT 0,
  "grading_started_at" timestamp,
  "grading_idempotency_key" varchar(100) UNIQUE,
  "grading_error" text,
  "ai_total_score" decimal(4,1),
  "final_total_score" decimal(4,1),
  "approved_by" uuid,
  "approved_at" timestamp,
  "changed_after_publish" boolean NOT NULL DEFAULT false,
  "status" eg_submission_status NOT NULL DEFAULT 'not_submitted',
  "published_at" timestamp
);

CREATE TABLE "criterion_scores" (
  "id" uuid PRIMARY KEY,
  "submission_id" uuid NOT NULL,
  "criterion_id" uuid NOT NULL,
  "ai_score" decimal(4,2),
  "evidence_text" text,
  "ai_feedback" text,
  "final_score" decimal(4,2),
  "lecturer_feedback" text,
  "is_manual" boolean NOT NULL DEFAULT false
);

CREATE TABLE "similarity_matches" (
  "id" uuid PRIMARY KEY,
  "submission_id" uuid NOT NULL,
  "matched_submission_id" uuid NOT NULL,
  "similarity_percent" decimal(5,2) NOT NULL,
  "overlap_excerpt" jsonb,
  "reviewed" boolean NOT NULL DEFAULT false,
  "reviewed_by" uuid,
  "reviewed_at" timestamp
);

CREATE TABLE "regrade_requests" (
  "id" uuid PRIMARY KEY,
  "submission_id" uuid NOT NULL,
  "explanation" text NOT NULL,
  "submitted_at" timestamp NOT NULL DEFAULT (now()),
  "status" eg_regrade_status NOT NULL DEFAULT 'pending',
  "decision" eg_regrade_decision,
  "lecturer_response" text,
  "resolved_by" uuid,
  "resolved_at" timestamp
);

CREATE TABLE "regrade_criteria" (
  "id" uuid PRIMARY KEY,
  "request_id" uuid NOT NULL,
  "criterion_id" uuid NOT NULL
);

CREATE TABLE "score_change_logs" (
  "id" uuid PRIMARY KEY,
  "submission_id" uuid NOT NULL,
  "criterion_id" uuid NOT NULL,
  "old_score" decimal(4,2) NOT NULL,
  "new_score" decimal(4,2) NOT NULL,
  "reason" text NOT NULL,
  "source" eg_score_change_source NOT NULL,
  "changed_by" uuid NOT NULL,
  "changed_at" timestamp NOT NULL DEFAULT (now())
);

CREATE INDEX "idx_assignment_class_status" ON "essay_assignments" ("class_id", "status");

CREATE UNIQUE INDEX "uq_criterion_assignment_code" ON "rubric_criteria" ("assignment_id", "code");

CREATE UNIQUE INDEX "uq_submission_assignment_student" ON "essay_submissions" ("assignment_id", "student_id");

CREATE INDEX "idx_submission_progress" ON "essay_submissions" ("assignment_id", "status");

CREATE INDEX "idx_submission_reaper" ON "essay_submissions" ("status", "grading_started_at");

CREATE UNIQUE INDEX "uq_score_submission_criterion" ON "criterion_scores" ("submission_id", "criterion_id");

CREATE UNIQUE INDEX "uq_similarity_pair" ON "similarity_matches" ("submission_id", "matched_submission_id");

CREATE INDEX "idx_regrade_submission" ON "regrade_requests" ("submission_id", "status");

CREATE UNIQUE INDEX "uq_regrade_criterion" ON "regrade_criteria" ("request_id", "criterion_id");

CREATE INDEX "idx_score_log_submission" ON "score_change_logs" ("submission_id", "changed_at");

COMMENT ON COLUMN "essay_assignments"."class_id" IS 'lớp học phần — tham chiếu logic sang Core LMS';

COMMENT ON COLUMN "essay_assignments"."created_by" IS 'giảng viên ra đề — tham chiếu logic';

COMMENT ON COLUMN "essay_assignments"."title" IS 'tối thiểu 5 ký tự';

COMMENT ON COLUMN "essay_assignments"."prompt" IS 'nội dung đề bài';

COMMENT ON COLUMN "essay_assignments"."model_answer" IS 'đáp án mẫu tóm tắt, ẩn với sinh viên';

COMMENT ON COLUMN "essay_assignments"."due_at" IS 'hạn nộp';

COMMENT ON COLUMN "essay_assignments"."close_at" IS 'hạn đóng, lớn hơn hoặc bằng hạn nộp';

COMMENT ON COLUMN "essay_assignments"."regrade_window_days" IS 'số ngày nhận phúc khảo 1-30';

COMMENT ON COLUMN "essay_assignments"."allow_handwriting" IS 'cho nộp ảnh quét bài viết tay để OCR';

COMMENT ON COLUMN "essay_assignments"."scores_published_at" IS 'lần công bố điểm đầu tiên';

COMMENT ON TABLE "rubric_criteria" IS 'Chuẩn đầu ra gắn ở cấp tiêu chí để tính được mỗi chuẩn chiếm bao nhiêu điểm trên thang 10';

COMMENT ON COLUMN "rubric_criteria"."outcome_id" IS 'chuẩn đầu ra chính của tiêu chí — tham chiếu logic; rỗng nếu môn chưa khai chuẩn';

COMMENT ON COLUMN "rubric_criteria"."warn_form_mismatch" IS 'đề cương không đánh giá chuẩn này bằng bài luận';

COMMENT ON COLUMN "rubric_criteria"."code" IS 'mã phân cấp, ví dụ C1.1';

COMMENT ON COLUMN "rubric_criteria"."description" IS 'yêu cầu để đạt điểm tiêu chí';

COMMENT ON COLUMN "rubric_criteria"."max_score" IS 'lớn hơn 0, tổng các tiêu chí bằng 10.0';

COMMENT ON COLUMN "essay_submissions"."student_id" IS 'sinh viên nộp — tham chiếu logic sang Core LMS';

COMMENT ON COLUMN "essay_submissions"."draft_text" IS 'bản nháp tự lưu mỗi 30 giây';

COMMENT ON COLUMN "essay_submissions"."content_text" IS 'nội dung bài làm gõ trực tiếp';

COMMENT ON COLUMN "essay_submissions"."storage_key" IS 'khóa định vị object trên S3/MinIO, rỗng nếu gõ trực tiếp';

COMMENT ON COLUMN "essay_submissions"."ocr_text" IS 'văn bản nhận diện từ ảnh quét';

COMMENT ON COLUMN "essay_submissions"."ocr_confidence" IS 'cờ vàng khi dưới 80';

COMMENT ON COLUMN "essay_submissions"."submitted_at" IS 'bản nộp sau ghi đè bản trước';

COMMENT ON COLUMN "essay_submissions"."is_late" IS 'nộp sau hạn nộp nhưng trước hạn đóng';

COMMENT ON COLUMN "essay_submissions"."locked_at" IS 'thời điểm khóa bài để chấm';

COMMENT ON COLUMN "essay_submissions"."version" IS 'chống tự lưu ghi đè khi bài đã khóa';

COMMENT ON COLUMN "essay_submissions"."max_similarity" IS 'cờ đỏ khi từ 80';

COMMENT ON COLUMN "essay_submissions"."grading_retry_count" IS 'tối đa 3 lần tự thử lại';

COMMENT ON COLUMN "essay_submissions"."grading_started_at" IS 'để phát hiện worker treo';

COMMENT ON COLUMN "essay_submissions"."grading_idempotency_key" IS 'khóa chống chấm trùng lặp';

COMMENT ON COLUMN "essay_submissions"."ai_total_score" IS 'tổng điểm AI đề xuất';

COMMENT ON COLUMN "essay_submissions"."final_total_score" IS 'tổng điểm chốt thang 10';

COMMENT ON COLUMN "essay_submissions"."approved_by" IS 'giảng viên duyệt điểm, giữ nguyên khi đổi giảng viên phụ trách';

COMMENT ON COLUMN "essay_submissions"."changed_after_publish" IS 'điểm sửa sau công bố, hiển thị bôi đỏ';

COMMENT ON COLUMN "criterion_scores"."ai_score" IS 'điểm AI đề xuất, từ 0 đến điểm tối đa của tiêu chí';

COMMENT ON COLUMN "criterion_scores"."evidence_text" IS 'câu trích nguyên văn hoặc Không tìm thấy bằng chứng';

COMMENT ON COLUMN "criterion_scores"."ai_feedback" IS 'nhận xét lý do cho hoặc trừ điểm';

COMMENT ON COLUMN "criterion_scores"."final_score" IS 'điểm giảng viên chốt, bước 0.1';

COMMENT ON COLUMN "criterion_scores"."is_manual" IS 'giảng viên chấm thủ công bài Chấm lỗi';

COMMENT ON COLUMN "similarity_matches"."submission_id" IS 'bài đang xét';

COMMENT ON COLUMN "similarity_matches"."matched_submission_id" IS 'bài đối ứng cùng bài tập';

COMMENT ON COLUMN "similarity_matches"."similarity_percent" IS 'ghi nhận khi từ 80';

COMMENT ON COLUMN "similarity_matches"."overlap_excerpt" IS 'mảng các đoạn trùng để bôi đỏ khi đối chiếu';

COMMENT ON COLUMN "similarity_matches"."reviewed_by" IS 'giảng viên thẩm định — tham chiếu logic';

COMMENT ON COLUMN "regrade_requests"."explanation" IS 'giải trình 20-1000 ký tự';

COMMENT ON COLUMN "regrade_requests"."submitted_at" IS 'phải trong thời hạn phúc khảo';

COMMENT ON COLUMN "regrade_requests"."lecturer_response" IS 'tối thiểu 10 ký tự';

COMMENT ON COLUMN "regrade_requests"."resolved_by" IS 'giảng viên xử lý — tham chiếu logic';

COMMENT ON TABLE "regrade_criteria" IS 'Các tiêu chí sinh viên khiếu nại trong một đơn phúc khảo';

COMMENT ON TABLE "score_change_logs" IS 'Chỉ ghi thêm — bằng chứng kiểm toán khi sửa điểm sau công bố';

COMMENT ON COLUMN "score_change_logs"."reason" IS 'lý do hoặc phản hồi, tối thiểu 10 ký tự';

COMMENT ON COLUMN "score_change_logs"."changed_by" IS 'giảng viên sửa — tham chiếu logic';

ALTER TABLE "rubric_criteria" ADD FOREIGN KEY ("assignment_id") REFERENCES "essay_assignments" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "essay_submissions" ADD FOREIGN KEY ("assignment_id") REFERENCES "essay_assignments" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "criterion_scores" ADD FOREIGN KEY ("submission_id") REFERENCES "essay_submissions" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "criterion_scores" ADD FOREIGN KEY ("criterion_id") REFERENCES "rubric_criteria" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "similarity_matches" ADD FOREIGN KEY ("submission_id") REFERENCES "essay_submissions" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "similarity_matches" ADD FOREIGN KEY ("matched_submission_id") REFERENCES "essay_submissions" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "regrade_requests" ADD FOREIGN KEY ("submission_id") REFERENCES "essay_submissions" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "regrade_criteria" ADD FOREIGN KEY ("request_id") REFERENCES "regrade_requests" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "regrade_criteria" ADD FOREIGN KEY ("criterion_id") REFERENCES "rubric_criteria" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "score_change_logs" ADD FOREIGN KEY ("submission_id") REFERENCES "essay_submissions" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "score_change_logs" ADD FOREIGN KEY ("criterion_id") REFERENCES "rubric_criteria" ("id") DEFERRABLE INITIALLY IMMEDIATE;
