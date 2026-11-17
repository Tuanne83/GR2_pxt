-- SQL dump generated using DBML (dbml.dbdiagram.io)
-- Database: PostgreSQL
-- Generated at: 2026-11-17T14:56:43.653Z

CREATE TYPE "tr_index_status" AS ENUM (
  'uploading',
  'queued',
  'processing',
  'ready',
  'failed',
  'cancelled',
  'revoked'
);

CREATE TYPE "tr_pedagogy_mode" AS ENUM (
  'theory',
  'socratic',
  'out_of_scope',
  'pinned_faq'
);

CREATE TYPE "tr_message_status" AS ENUM (
  'streaming',
  'completed',
  'stopped',
  'timeout'
);

CREATE TYPE "tr_feedback_rating" AS ENUM (
  'up',
  'down'
);

CREATE TYPE "tr_faq_status" AS ENUM (
  'pinned',
  'unpinned',
  'suspended'
);

CREATE TABLE "knowledge_docs" (
  "id" uuid PRIMARY KEY,
  "material_id" uuid UNIQUE NOT NULL,
  "class_id" uuid NOT NULL,
  "index_status" tr_index_status NOT NULL DEFAULT 'uploading',
  "chunk_count" int DEFAULT 0,
  "progress_percent" int DEFAULT 0,
  "error_message" text,
  "correlation_id" varchar(100),
  "indexed_at" timestamp,
  "revoked_at" timestamp
);

CREATE TABLE "doc_chunks" (
  "id" uuid PRIMARY KEY,
  "knowledge_doc_id" uuid NOT NULL,
  "qdrant_point_id" uuid UNIQUE NOT NULL,
  "page_no" int NOT NULL,
  "chunk_order" int NOT NULL,
  "content" text NOT NULL,
  "word_count" int
);

CREATE TABLE "chat_sessions" (
  "id" uuid PRIMARY KEY,
  "class_id" uuid NOT NULL,
  "student_id" uuid,
  "path_topic_id" uuid,
  "title" varchar(100) NOT NULL,
  "is_deleted" boolean NOT NULL DEFAULT false,
  "deleted_at" timestamp,
  "created_at" timestamp NOT NULL DEFAULT (now()),
  "last_message_at" timestamp
);

CREATE TABLE "chat_messages" (
  "id" uuid PRIMARY KEY,
  "session_id" uuid NOT NULL,
  "question_text" text NOT NULL,
  "answer_text" text,
  "pedagogy_mode" tr_pedagogy_mode,
  "pinned_faq_id" uuid,
  "topic_id" uuid,
  "top_similarity" decimal(4,3),
  "status" tr_message_status NOT NULL DEFAULT 'streaming',
  "counted_in_quota" boolean NOT NULL DEFAULT true,
  "suggested_followups" jsonb,
  "asked_at" timestamp NOT NULL DEFAULT (now()),
  "first_token_ms" int,
  "completed_at" timestamp
);

CREATE TABLE "message_citations" (
  "id" uuid PRIMARY KEY,
  "message_id" uuid NOT NULL,
  "chunk_id" uuid,
  "material_name" varchar(255) NOT NULL,
  "page_no" int NOT NULL,
  "quoted_text" text NOT NULL
);

CREATE TABLE "answer_feedbacks" (
  "id" uuid PRIMARY KEY,
  "message_id" uuid UNIQUE NOT NULL,
  "rating" tr_feedback_rating NOT NULL,
  "reasons" jsonb,
  "comment" varchar(200),
  "created_at" timestamp NOT NULL DEFAULT (now())
);

CREATE TABLE "pinned_faqs" (
  "id" uuid PRIMARY KEY,
  "class_id" uuid NOT NULL,
  "created_by" uuid NOT NULL,
  "question_text" varchar(500) NOT NULL,
  "qdrant_point_id" uuid UNIQUE,
  "answer_text" text NOT NULL,
  "material_id" uuid,
  "page_no" int,
  "quoted_text" text,
  "status" tr_faq_status NOT NULL DEFAULT 'pinned',
  "hit_count" int NOT NULL DEFAULT 0,
  "is_deleted" boolean NOT NULL DEFAULT false,
  "deleted_at" timestamp,
  "updated_at" timestamp NOT NULL DEFAULT (now())
);

CREATE TABLE "daily_quotas" (
  "id" uuid PRIMARY KEY,
  "student_id" uuid NOT NULL,
  "class_id" uuid NOT NULL,
  "usage_date" date NOT NULL,
  "used_count" int NOT NULL DEFAULT 0
);

CREATE INDEX "idx_doc_class_status" ON "knowledge_docs" ("class_id", "index_status");

CREATE UNIQUE INDEX "uq_chunk_doc_order" ON "doc_chunks" ("knowledge_doc_id", "chunk_order");

CREATE INDEX "idx_session_student" ON "chat_sessions" ("class_id", "student_id", "is_deleted");

CREATE INDEX "idx_message_session" ON "chat_messages" ("session_id", "asked_at");

CREATE INDEX "idx_message_topic_stats" ON "chat_messages" ("topic_id", "asked_at");

CREATE INDEX "idx_citation_message" ON "message_citations" ("message_id");

CREATE INDEX "idx_faq_class_active" ON "pinned_faqs" ("class_id", "status", "is_deleted");

CREATE UNIQUE INDEX "uq_quota_student_class_date" ON "daily_quotas" ("student_id", "class_id", "usage_date");

COMMENT ON TABLE "knowledge_docs" IS 'Lớp có ít nhất 1 tài liệu ready thì mở khóa cổng hỏi đáp cho sinh viên';

COMMENT ON COLUMN "knowledge_docs"."material_id" IS 'phiên bản tài liệu PDF được lập chỉ mục — tham chiếu logic sang Core LMS';

COMMENT ON COLUMN "knowledge_docs"."class_id" IS 'kho tri thức phân lập theo lớp — tham chiếu logic';

COMMENT ON COLUMN "knowledge_docs"."chunk_count" IS 'số đoạn đã lập chỉ mục';

COMMENT ON COLUMN "knowledge_docs"."error_message" IS 'lý do lỗi, E-TR-04 hoặc dịch vụ bận';

COMMENT ON COLUMN "knowledge_docs"."correlation_id" IS 'mã truy vết tác vụ lập chỉ mục';

COMMENT ON COLUMN "knowledge_docs"."indexed_at" IS 'thời điểm đạt Đã sẵn sàng';

COMMENT ON COLUMN "knowledge_docs"."revoked_at" IS 'thu hồi chỉ mục khi xóa hoặc thay phiên bản tài liệu';

COMMENT ON TABLE "doc_chunks" IS 'Nội dung đoạn ở PostgreSQL; Qdrant giữ vector kèm payload lọc theo lớp';

COMMENT ON COLUMN "doc_chunks"."qdrant_point_id" IS 'dùng chung id với point trên Qdrant';

COMMENT ON COLUMN "doc_chunks"."page_no" IS 'trang nguồn, bắt buộc giữ để trích dẫn';

COMMENT ON COLUMN "doc_chunks"."content" IS 'đoạn 300-500 từ, gối đầu 50 từ';

COMMENT ON COLUMN "chat_sessions"."class_id" IS 'lớp học phần — tham chiếu logic sang Core LMS';

COMMENT ON COLUMN "chat_sessions"."student_id" IS 'sinh viên sở hữu, xóa trắng khi xóa mềm ẩn danh';

COMMENT ON COLUMN "chat_sessions"."path_topic_id" IS 'chặng lộ trình đã mở phiên — tham chiếu logic sang LTHT';

COMMENT ON COLUMN "chat_sessions"."title" IS '1-100 ký tự';

COMMENT ON COLUMN "chat_sessions"."is_deleted" IS 'xóa mềm khỏi giao diện sinh viên';

COMMENT ON COLUMN "chat_sessions"."last_message_at" IS 'lượt hỏi gần nhất';

COMMENT ON COLUMN "chat_messages"."question_text" IS '5-1000 ký tự';

COMMENT ON COLUMN "chat_messages"."answer_text" IS 'câu trả lời đã hiển thị';

COMMENT ON COLUMN "chat_messages"."pinned_faq_id" IS 'câu trả lời chuẩn được dùng';

COMMENT ON COLUMN "chat_messages"."topic_id" IS 'chủ đề phân loại cho thống kê Top 5 — tham chiếu logic';

COMMENT ON COLUMN "chat_messages"."top_similarity" IS 'từ chối khi dưới 0.65';

COMMENT ON COLUMN "chat_messages"."counted_in_quota" IS 'hoàn trả khi ngoài phạm vi hoặc quá 30 giây';

COMMENT ON COLUMN "chat_messages"."suggested_followups" IS '2-3 câu hỏi gợi ý tiếp theo';

COMMENT ON COLUMN "chat_messages"."first_token_ms" IS 'thời gian ra chữ đầu tiên';

COMMENT ON TABLE "message_citations" IS 'Đóng băng trích dẫn để câu trả lời cũ đọc lại vẫn đúng';

COMMENT ON COLUMN "message_citations"."chunk_id" IS 'rỗng khi tài liệu đã bị xóa';

COMMENT ON COLUMN "message_citations"."material_name" IS 'tên tài liệu tại thời điểm trả lời';

COMMENT ON COLUMN "message_citations"."quoted_text" IS 'bản lưu đoạn trích, hiển thị được cả khi tài liệu gốc đã thay đổi';

COMMENT ON COLUMN "answer_feedbacks"."message_id" IS 'mỗi câu trả lời 1 đánh giá';

COMMENT ON COLUMN "answer_feedbacks"."reasons" IS 'wrong_page, hard_to_understand, insufficient';

COMMENT ON COLUMN "pinned_faqs"."class_id" IS 'lớp áp dụng — tham chiếu logic sang Core LMS';

COMMENT ON COLUMN "pinned_faqs"."created_by" IS 'giảng viên biên soạn — tham chiếu logic';

COMMENT ON COLUMN "pinned_faqs"."question_text" IS '5-500 ký tự, so khớp từ 0.80';

COMMENT ON COLUMN "pinned_faqs"."qdrant_point_id" IS 'vector embedding của question_text trên Qdrant';

COMMENT ON COLUMN "pinned_faqs"."answer_text" IS '10-5000 ký tự';

COMMENT ON COLUMN "pinned_faqs"."material_id" IS 'tài liệu tham chiếu — tham chiếu logic';

COMMENT ON COLUMN "pinned_faqs"."quoted_text" IS 'bản lưu văn bản trang tham chiếu';

COMMENT ON COLUMN "pinned_faqs"."hit_count" IS 'số lượt đã trả lời sinh viên';

COMMENT ON COLUMN "pinned_faqs"."is_deleted" IS 'xóa mềm, ngừng khớp câu hỏi';

COMMENT ON TABLE "daily_quotas" IS 'Tăng giảm bằng câu lệnh nguyên tử có điều kiện, hoặc qua bộ đếm nguyên tử trên Redis';

COMMENT ON COLUMN "daily_quotas"."student_id" IS 'tham chiếu logic sang Core LMS';

COMMENT ON COLUMN "daily_quotas"."class_id" IS 'tham chiếu logic sang Core LMS';

COMMENT ON COLUMN "daily_quotas"."usage_date" IS 'ngày theo giờ UTC+7';

COMMENT ON COLUMN "daily_quotas"."used_count" IS 'mặc định tối đa 50 lượt mỗi ngày';

ALTER TABLE "doc_chunks" ADD FOREIGN KEY ("knowledge_doc_id") REFERENCES "knowledge_docs" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "chat_messages" ADD FOREIGN KEY ("session_id") REFERENCES "chat_sessions" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "chat_messages" ADD FOREIGN KEY ("pinned_faq_id") REFERENCES "pinned_faqs" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "message_citations" ADD FOREIGN KEY ("message_id") REFERENCES "chat_messages" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "message_citations" ADD FOREIGN KEY ("chunk_id") REFERENCES "doc_chunks" ("id") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "answer_feedbacks" ADD FOREIGN KEY ("message_id") REFERENCES "chat_messages" ("id") DEFERRABLE INITIALLY IMMEDIATE;
