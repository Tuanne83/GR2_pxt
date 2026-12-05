CREATE UNIQUE INDEX IF NOT EXISTS uq_path_job_active
  ON path_jobs (enrollment_id) WHERE status IN ('queued', 'processing');
CREATE UNIQUE INDEX IF NOT EXISTS uq_path_active
  ON learning_paths (enrollment_id) WHERE status = 'active';
