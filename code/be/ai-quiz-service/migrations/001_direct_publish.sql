BEGIN;
ALTER TABLE exam_questions ADD COLUMN IF NOT EXISTS explanation text NOT NULL DEFAULT '';
ALTER TABLE exam_questions ALTER COLUMN question_version_id DROP NOT NULL;
COMMIT;
