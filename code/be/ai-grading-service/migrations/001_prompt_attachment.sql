BEGIN;
ALTER TABLE essay_assignments
  ADD COLUMN IF NOT EXISTS prompt_attachment_key text,
  ADD COLUMN IF NOT EXISTS prompt_attachment_name text,
  ADD COLUMN IF NOT EXISTS prompt_attachment_size_bytes int;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ck_essay_prompt_attachment_complete') THEN
    ALTER TABLE essay_assignments
      ADD CONSTRAINT ck_essay_prompt_attachment_complete CHECK (
        (prompt_attachment_key IS NULL AND prompt_attachment_name IS NULL AND prompt_attachment_size_bytes IS NULL)
        OR (prompt_attachment_key IS NOT NULL AND prompt_attachment_name IS NOT NULL
            AND prompt_attachment_size_bytes > 0 AND prompt_attachment_size_bytes <= 20971520)
      );
  END IF;
END $$;
COMMIT;
