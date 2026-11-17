#!/bin/bash
# Khởi tạo 5 cơ sở dữ liệu rồi nạp schema tương ứng.
#
# Postgres chỉ chạy script này MỘT LẦN, lúc ổ đĩa còn trống. Muốn dựng lại:
#   docker compose down -v && docker compose up -d
#
# File .sql chỉ chứa CREATE TYPE / CREATE TABLE — không có CREATE DATABASE,
# nên phải tạo CSDL ở đây rồi nạp từng file vào đúng chỗ.
# Nguồn .sql là tệp sinh từ ERD trong docs/, mount sẵn tại $SCHEMA_DIR.

set -euo pipefail

SCHEMA_DIR="${SCHEMA_DIR:-/schemas}"

# Cặp: tên CSDL | đường dẫn file schema (tương đối SCHEMA_DIR)
# gr2_core do biến POSTGRES_DB tạo sẵn nên chỉ cần nạp schema.
MAP=(
  "gr2_core|project-overview/dbdiagram/project-overview.sql"
  "gr2_qltn|ai-quiz-generation/dbdiagram/ai-quiz-generation.sql"
  "gr2_cbtl|ai-essay-grading/dbdiagram/ai-essay-grading.sql"
  "gr2_ltht|ai-learning-path/dbdiagram/ai-learning-path.sql"
  "gr2_tgar|ai-tutor-rag/dbdiagram/ai-tutor-rag.sql"
)

for row in "${MAP[@]}"; do
  db="${row%%|*}"
  rel="${row##*|}"
  sql="$SCHEMA_DIR/$rel"

  if [ "$db" != "$POSTGRES_DB" ]; then
    echo "==> Tạo cơ sở dữ liệu $db"
    psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
      -c "CREATE DATABASE $db"
  fi

  if [ -f "$sql" ]; then
    echo "==> Nạp schema $rel vào $db"
    psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$db" -f "$sql"
  else
    echo "!!! Không thấy $sql — $db được tạo nhưng chưa có bảng nào." >&2
  fi
done

echo "==> Xong. Đã dựng ${#MAP[@]} cơ sở dữ liệu."
