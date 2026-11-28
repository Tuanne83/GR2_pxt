#!/bin/bash
# Thử cổng vào Trợ giảng ảo của Core — FC.TGAR.HDS phần Core LMS đảm nhiệm.
#
# Chạy: npm run test:smoke:tutor   (cần core-service ở cổng 3000 VÀ
#       ai-tutor-service ở cổng 3101)
#
# Ba điều đáng kiểm nhất, vì cả ba đều là cửa chặn:
#   `BR-01` của MD.TGAR — người ngoài lớp KHÔNG được hỏi (E-LM-07).
#   `BR.CHH`            — lớp tắt Trợ giảng thì chặn (E-LM-09), tắt ở tầng nào
#                          cũng là tắt.
#   `BR.HDS.01`         — câu hỏi sai độ dài bị chặn TRƯỚC khi trừ lượt.
#
# Phần sinh câu trả lời KHÔNG kiểm ở đây (nó gọi mô hình thật, tốn tiền và phụ
# thuộc mạng) — đã kiểm riêng ở `ai-tutor-service/test_hds.py --live`.
API=http://localhost:3000/api
PW='MatKhau@2026'
pass=0; fail=0

echo "Dựng lại dữ liệu mẫu..."
npm run seed --silent > /dev/null 2>&1 || { echo "Không dựng được dữ liệu mẫu"; exit 1; }

token_of() {
  curl -s -X POST "$API/auth/login" -H 'Content-Type: application/json' \
    -d "{\"identifier\":\"$1\",\"password\":\"$PW\"}" \
    | python3 -c 'import json,sys;print(json.load(sys.stdin).get("accessToken",""))'
}
get()  { curl -s -w '\n%{http_code}' "$API$1" -H "Authorization: Bearer $2"; }
post() {
  local body='{}'
  [ $# -ge 3 ] && body="$3"
  curl -s -w '\n%{http_code}' -X POST "$API$1" -H "Authorization: Bearer $2" \
    -H 'Content-Type: application/json' -d "$body"
}
jq_py() { printf '%s' "$1" | sed '$d' | python3 -c "import json,sys;$2" 2>/dev/null; }
# Số lượt còn lại, dạng số trần — để so sánh TƯƠNG ĐỐI.
#
# KHÔNG khẳng định tuyệt đối "còn 50": `npm run seed` chỉ đặt lại `gr2_core`,
# còn `daily_quotas` nằm trong `gr2_tgar` của ai-tutor-service nên lượt đã dùng
# cộng dồn giữa các lần chạy trong cùng một ngày. Seed của Core cố ý KHÔNG
# vươn sang CSDL của dịch vụ khác (mỗi dịch vụ một CSDL), nên phép thử phải
# chịu được việc hạn mức đã bị tiêu một phần.
con_lai() { jq_py "$(get "/tutor/classes/$1/quota" "$2")" 'print(json.load(sys.stdin)["remaining"])'; }

check() { # $1 nhãn  $2 http mong đợi  $3 chuỗi mong đợi  $4 kết quả (body\nhttp)
  local body http
  http=$(printf '%s' "$4" | tail -1)
  body=$(printf '%s' "$4" | sed '$d')
  if [ -n "$2" ] && [ "$http" != "$2" ]; then
    echo "  SAI  $1 — mong $2, nhận $http: $(printf '%s' "$body" | head -c 160)"
    fail=$((fail+1)); return
  fi
  if [ -n "$3" ] && ! printf '%s' "$body" | grep -q -- "$3"; then
    echo "  SAI  $1 — không thấy \"$3\": $(printf '%s' "$body" | head -c 160)"
    fail=$((fail+1)); return
  fi
  echo "  OK   $1"; pass=$((pass+1))
}

SV=$(token_of 20236010)
GV=$(token_of GV001)
ADMIN=$(token_of ADMIN01)
[ -n "$SV" ] && [ -n "$GV" ] || { echo "Không đăng nhập được"; exit 1; }

# Lớp mà sinh viên 20210001 đang học.
LOP=$(jq_py "$(get /workspace/dashboard "$SV")" \
  'print(json.load(sys.stdin)["classes"][0]["id"])')
[ -n "$LOP" ] || { echo "Không tìm được lớp của sinh viên"; exit 1; }
echo "Lớp dùng để thử: $LOP"

echo "== Hạn mức lượt hỏi (BR-03: 50 lượt/môn/ngày) =="
r=$(get "/tutor/classes/$LOP/quota" "$SV")
check "sinh viên trong lớp xem được hạn mức" 200 '"limit":50' "$r"
BAN_DAU=$(con_lai "$LOP" "$SV")
if [ "${BAN_DAU:-0}" -ge 0 ] && [ "${BAN_DAU:-51}" -le 50 ]; then
  echo "  OK   số lượt còn lại nằm trong 0..50 (hiện $BAN_DAU)"; pass=$((pass+1))
else
  echo "  SAI  số lượt còn lại ngoài khoảng hợp lệ: $BAN_DAU"; fail=$((fail+1))
fi

echo "== BR-01: người ngoài lớp bị chặn (E-LM-07) =="
# Dữ liệu mẫu cho cả năm sinh viên vào CÙNG một lớp, nên không thử bằng
# "sinh viên khác" được — phải thử bằng một LỚP khác mà sinh viên này không học.
LOP_KHAC=$(jq_py "$(get /academic/classes "$ADMIN")" \
  'd=json.load(sys.stdin); items=d["items"] if isinstance(d,dict) else d; \
   print(next((c["id"] for c in items if c["id"]!="'"$LOP"'"), ""))')
if [ -n "$LOP_KHAC" ]; then
  r=$(get "/tutor/classes/$LOP_KHAC/quota" "$SV")
  check "lớp mình không học bị chặn E-LM-07" 403 'E-LM-07' "$r"
else
  echo "  BỎ QUA  dữ liệu mẫu chỉ có 1 lớp, không kiểm được E-LM-07"
fi
# Mã lớp không tồn tại cũng không được lọt.
r=$(get "/tutor/classes/00000000-0000-4000-8000-000000000000/quota" "$SV")
check "lớp không tồn tại bị chặn" "" 'E-' "$r"

echo "== Giảng viên và Quản trị viên KHÔNG đi cửa này =="
r=$(get "/tutor/classes/$LOP/quota" "$GV")
# `AppExceptionFilter` thay thông điệp chưa-gắn-mã bằng câu chung `E-SYS-403`
# (có chủ đích — xem `system-errors.ts`), nên kiểm đúng mã đó, đừng kiểm câu
# hướng dẫn: câu đó chỉ vào log.
check "giảng viên bị chặn (E-SYS-403)" 403 'E-SYS-403' "$r"
r=$(get "/tutor/classes/$LOP/quota" "$ADMIN")
check "quản trị viên cũng bị chặn" 403 '' "$r"

echo "== BR.HDS.01: độ dài câu hỏi chặn TRƯỚC khi trừ lượt (NL.01) =="
r=$(post "/tutor/classes/$LOP/ask" "$SV" '{"question":"abc"}')
check "câu hỏi 3 ký tự bị chặn" 400 'E-SYS-400' "$r"
dai=$(python3 -c 'print("a"*1001)')
r=$(post "/tutor/classes/$LOP/ask" "$SV" "{\"question\":\"$dai\"}")
check "câu hỏi 1001 ký tự bị chặn" 400 'E-SYS-400' "$r"
SAU=$(con_lai "$LOP" "$SV")
if [ "$SAU" = "$BAN_DAU" ]; then
  echo "  OK   KHÔNG trừ lượt cho câu hỏi sai độ dài (vẫn $SAU)"; pass=$((pass+1))
else
  echo "  SAI  câu hỏi sai độ dài vẫn bị trừ lượt: $BAN_DAU -> $SAU"; fail=$((fail+1))
fi

echo "== BR.CHH: lớp tắt Trợ giảng thì chặn (E-LM-09) =="
# Tắt công tắc toàn hệ thống rồi bật lại — tầng nào tắt cũng là tắt.
tat=$(curl -s -w '\n%{http_code}' -X PUT "$API/admin/config" -H "Authorization: Bearer $ADMIN" \
  -H 'Content-Type: application/json' \
  -d '{"flags":[{"key":"FLAG_AI_TUTOR_RAG","enabled":false,"scopeMode":"ALL"}]}')
check "lệnh tắt công tắc được nhận" 200 '' "$tat"
r=$(get "/tutor/classes/$LOP/quota" "$SV")
check "tắt toàn hệ thống thì chặn E-LM-09" 409 'E-LM-09' "$r"
r=$(post "/tutor/classes/$LOP/ask" "$SV" '{"question":"Mô hình OSI gồm mấy tầng?"}')
check "đặt câu hỏi cũng bị chặn" 409 'E-LM-09' "$r"

bat=$(curl -s -w '\n%{http_code}' -X PUT "$API/admin/config" -H "Authorization: Bearer $ADMIN" \
  -H 'Content-Type: application/json' \
  -d '{"flags":[{"key":"FLAG_AI_TUTOR_RAG","enabled":true,"scopeMode":"ALL"}]}')
check "lệnh bật lại được nhận" 200 '' "$bat"
r=$(get "/tutor/classes/$LOP/quota" "$SV")
check "bật lại thì dùng được ngay (CB.07)" 200 '"limit":50' "$r"

echo "== Chưa đăng nhập thì không vào được =="
r=$(curl -s -w '\n%{http_code}' "$API/tutor/classes/$LOP/quota")
check "thiếu thẻ xác thực bị chặn" 401 '' "$r"

echo
echo "Kết quả: $pass đạt, $fail sai"
[ "$fail" -eq 0 ]
