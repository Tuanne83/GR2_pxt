#!/bin/bash
# Nghiệm thu Sprint 1: sáu đơn vị triển khai chạy được, và hàng đợi nối ĐÚNG dịch vụ.
#
# Chạy:  cd code && bash be/test-ai-services.sh      (cần `docker compose up -d` trước)
#
# Sáu đơn vị: frontend · core-service · ai-tutor · ai-quiz · ai-grading · ai-path.
# Năm container hạ tầng (Postgres, RabbitMQ, Redis, Qdrant, SeaweedFS) KHÔNG tính
# là đơn vị triển khai của hệ — chúng là nền, không mang mã nghiệp vụ.
#
# Phép thử quan trọng nhất ở đây KHÔNG phải "/health trả 200" — mà là việc đẩy
# vào hàng đợi `qltn.generate` thì CHỈ `ai-quiz` nhận, ba dịch vụ kia im lặng.
# Nối nhầm hàng đợi vẫn cho /health xanh, nên phải kiểm riêng.

set -u
pass=0; fail=0

check() { # $1 nhãn  $2 điều kiện đã lượng giá (0 = đúng)  $3 chi tiết khi sai
  if [ "$2" -eq 0 ]; then
    echo "  OK   $1"; pass=$((pass+1))
  else
    echo "  SAI  $1 — $3"; fail=$((fail+1))
  fi
}

# Tên dịch vụ, cổng, và hàng đợi mà nó PHẢI lắng nghe.
SERVICES="ai-tutor-service:3101:ai-tutor ai-quiz-service:3102:ai-quiz ai-grading-service:3103:ai-grading ai-path-service:3104:ai-path"
# hàng đợi:dịch vụ sở hữu
QUEUES="tgar.index:ai-tutor-service tgar.revoke:ai-tutor-service qltn.generate:ai-quiz-service lmsc.syllabus.extract:ai-quiz-service cbtl.grade:ai-grading-service ltht.plan:ai-path-service"

echo "== Hạ tầng đang chạy =="
for unit in postgres rabbitmq redis qdrant storage; do
  state=$(docker compose ps --format '{{.Service}} {{.State}}' | awk -v s="$unit" '$1==s {print $2}')
  check "hạ tầng $unit" "$([ "$state" = "running" ] && echo 0 || echo 1)" "trạng thái '$state'"
done

echo "== Sáu đơn vị triển khai ứng dụng =="
for unit in frontend core-service ai-tutor-service ai-quiz-service ai-grading-service ai-path-service; do
  state=$(docker compose ps --format '{{.Service}} {{.State}}' | awk -v s="$unit" '$1==s {print $2}')
  check "đơn vị $unit" "$([ "$state" = "running" ] && echo 0 || echo 1)" "trạng thái '$state'"
done

echo "== Core LMS và giao diện =="
core=$(curl -s --max-time 5 http://localhost:3000/api/health)
check "core-service trả /health" "$(printf '%s' "$core" | grep -q '"status":"ok"' && echo 0 || echo 1)" "nhận: $core"
check "core-service nối được CSDL" "$(printf '%s' "$core" | grep -q '"database":true' && echo 0 || echo 1)" "nhận: $core"
code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 "http://localhost:${FRONTEND_PORT:-5174}/")
check "giao diện trả trang chủ" "$([ "$code" = "200" ] && echo 0 || echo 1)" "HTTP $code"
# Ứng dụng một trang: nạp thẳng đường dẫn con vẫn phải ra index.html, không 404.
code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 "http://localhost:${FRONTEND_PORT:-5174}/admin/accounts")
check "giao diện nạp lại được trang con" "$([ "$code" = "200" ] && echo 0 || echo 1)" "HTTP $code"

echo "== Mỗi dịch vụ AI tự báo khỏe, nối được CSDL riêng và hàng đợi =="
for entry in $SERVICES; do
  svc=${entry%%:*}; rest=${entry#*:}; port=${rest%%:*}; name=${rest#*:}
  body=$(curl -s --max-time 5 "http://localhost:$port/health")
  check "$svc trả /health" "$(printf '%s' "$body" | grep -q '"status":"ok"' && echo 0 || echo 1)" "nhận: $body"
  check "$svc tự xưng đúng tên '$name'" "$(printf '%s' "$body" | grep -q "\"service\":\"$name\"" && echo 0 || echo 1)" "nhận: $body"
  check "$svc nối được CSDL riêng" "$(printf '%s' "$body" | grep -q '"database":true' && echo 0 || echo 1)" "nhận: $body"
done

echo "== Hàng đợi nối ĐÚNG dịch vụ (việc không đi lạc) =="
# Đo bằng CHÍNH RabbitMQ, không bằng cách tìm dấu hiệu trong log.
#
# Cách cũ (đẩy một thông điệp mang dấu rồi `grep` log dịch vụ) chỉ đúng khi bộ
# xử lý còn là khung rỗng in nguyên payload ra log. Từ nhịp 4, `tgar.index` làm
# việc thật (bóc PDF, nhúng vector) nên nó KHÔNG in payload nữa — phép thử cũ
# báo sai dù nối hàng đợi vẫn đúng. Đây là lớp lỗi tệ nhất: phép thử đo một
# thứ không còn là điều nó tưởng mình đang đo.
#
# Cách mới kiểm hai điều độc lập:
#   1. Mỗi hàng đợi do ĐÚNG MỘT dịch vụ tự khai (đọc `queues` trong /health).
#   2. Hàng đợi có người tiêu thụ thật: đẩy một thông điệp rồi xem số
#      `deliver_get` của chính hàng đợi đó có tăng không.
MGMT="http://localhost:15672/api/queues/%2F"
MQ_USER=${RABBITMQ_USER:-gr2}; MQ_PASS=${RABBITMQ_PASS:-gr2}

so_lay() { # $1 tên hàng đợi -> số thông điệp đã được tiêu thụ
  curl -s -u "$MQ_USER:$MQ_PASS" --max-time 5 "$MGMT/$1" | python3 -c 'import json,sys
try: d = json.load(sys.stdin)
except Exception:
    print(-1); raise SystemExit
print((d.get("message_stats") or {}).get("deliver_get", 0))' 2>/dev/null
}

echo "-- mỗi hàng đợi do đúng một dịch vụ khai nhận --"
for entry in $QUEUES; do
  queue=${entry%%:*}; owner=${entry#*:}
  for e2 in $SERVICES; do
    svc=${e2%%:*}; rest=${e2#*:}; port=${rest%%:*}
    khai=$(curl -s --max-time 5 "http://localhost:$port/health" | python3 -c "import json,sys;print('co' if '$queue' in (json.load(sys.stdin).get('queues') or []) else 'khong')" 2>/dev/null)
    if [ "$svc" = "$owner" ]; then
      check "$queue được $owner khai nhận" "$([ "$khai" = "co" ] && echo 0 || echo 1)" "/health không liệt kê hàng đợi này"
    else
      check "$queue KHONG bị $svc khai nhận" "$([ "$khai" = "khong" ] && echo 0 || echo 1)" "dịch vụ sai lại khai nhận hàng đợi"
    fi
  done
done

echo "-- hàng đợi có người tiêu thụ thật (đẩy việc rồi đo) --"
for entry in $QUEUES; do
  queue=${entry%%:*}; owner=${entry#*:}
  truoc=$(so_lay "$queue")
  # Thông điệp rỗng có chủ đích: chỉ cần chứng minh có người LẤY nó khỏi hàng
  # đợi. Bộ xử lý sẽ báo lỗi vì thiếu trường — đúng như mong đợi, và không làm
  # bẩn dữ liệu nghiệp vụ.
  docker compose exec -T ai-tutor-service python -c "
import asyncio, os
from ai_core import connect, publish
async def main():
    conn = await connect(os.environ['RABBITMQ_URL'])
    await publish(conn, '$queue', {'smoke': True, 'queue': '$queue'})
    await conn.close()
asyncio.run(main())
" >/dev/null 2>&1
  sau=$truoc
  for _ in $(seq 1 15); do
    sau=$(so_lay "$queue")
    [ "${sau:-0}" -gt "${truoc:-0}" ] && break
    sleep 1
  done
  check "$queue có người tiêu thụ lấy việc" "$([ "${sau:-0}" -gt "${truoc:-0}" ] && echo 0 || echo 1)" "deliver_get không tăng ($truoc -> $sau); $owner có đang chạy không?"
done

echo
echo "Kết quả: $pass đúng, $fail sai"
[ "$fail" -eq 0 ]
