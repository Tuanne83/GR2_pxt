#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
container_name="${GR2_POSTGRES_CONTAINER:-gr2-postgres}"

docker exec -i "$container_name" psql -U gr2 -d gr2_core -v ON_ERROR_STOP=1 < code/scripts/dev-seed-quiz-material.sql
instructor_id="$(docker exec "$container_name" psql -U gr2 -d gr2_core -At -c "SELECT id FROM user_accounts WHERE login_code='GV001' AND role='instructor' LIMIT 1")"
if [[ ! "$instructor_id" =~ ^[0-9a-fA-F-]{36}$ ]]; then
  echo 'Không tìm thấy giảng viên mẫu GV001; cần chạy Core seed trước.' >&2
  exit 1
fi
docker exec -i "$container_name" psql -U gr2 -d gr2_qltn -v ON_ERROR_STOP=1 -v "instructor_id=$instructor_id" < code/scripts/dev-seed-quiz-review.sql
printf 'Bộ câu hỏi demo: %s\n' '00000000-0000-4000-8000-00000000a502'
