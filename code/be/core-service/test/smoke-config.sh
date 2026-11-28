#!/bin/bash
# Thử toàn bộ nhánh của FC.LMSC.CHH (cấu hình công tắc AI, hạn mức, giám sát).
#
# Chạy: npm run test:smoke:config   (cần dịch vụ đang chạy ở cổng 3000)
#
# Phần đáng kiểm nhất là BR.CHH.03: một ô sai biên thì CẢ LƯỢT bị từ chối và
# cấu hình đang chạy phải còn nguyên — ghi một phần là lỗi tệ nhất ở đây.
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
put()  { curl -s -w '\n%{http_code}' -X PUT "$API$1" -H "Authorization: Bearer $2" -H 'Content-Type: application/json' -d "$3"; }

check() { # $1 nhãn  $2 http mong đợi  $3 chuỗi mong đợi  $4 kết quả (body\nhttp)
  local body http
  http=$(printf '%s' "$4" | tail -1)
  body=$(printf '%s' "$4" | sed '$d')
  if [ "$http" = "$2" ] && { [ -z "$3" ] || printf '%s' "$body" | grep -q "$3"; }; then
    echo "  OK   $1"; pass=$((pass+1))
  else
    echo "  SAI  $1 — nhận HTTP $http: $body"; fail=$((fail+1))
  fi
}
jq_py() { printf '%s' "$1" | sed '$d' | python3 -c "import json,sys;print($2)"; }

ADMIN=$(token_of ADMIN01)
GV1=$(token_of GV001)
SV=$(token_of 20236010)

echo "== CB.02: tải bảng điều khiển =="
r=$(get /admin/config "$ADMIN")
check "lấy được cấu hình"              200 '"flags"'                    "$r"
check "đủ 4 công tắc"                  4 "" "$(printf '\n%s' "$(jq_py "$r" 'len(json.load(sys.stdin)["flags"])')")"
check "đủ 4 hạn mức"                   4 "" "$(printf '\n%s' "$(jq_py "$r" 'len(json.load(sys.stdin)["quotas"])')")"
check "mặc định cả 4 công tắc BẬT"     4 "" "$(printf '\n%s' "$(jq_py "$r" 'sum(1 for f in json.load(sys.stdin)["flags"] if f["enabled"])')")"
check "phạm vi mặc định toàn trường"   200 '"scopeMode":"ALL"'          "$r"
check "hạn ngạch RAG mặc định 50"      50 "" "$(printf '\n%s' "$(jq_py "$r" 'next(q["value"] for q in json.load(sys.stdin)["quotas"] if q["key"]=="QUOTA_RAG_PER_STUDENT_DAY")')")"
check "giáo trình RAG mặc định 50 MB"  50 "" "$(printf '\n%s' "$(jq_py "$r" 'next(q["value"] for q in json.load(sys.stdin)["quotas"] if q["key"]=="LIMIT_TEXTBOOK_MB")')")"
check "kèm biên hợp lệ của từng ô"     200 '"max":500'                  "$r"
check "thăm dò đủ 9 nút dịch vụ"       9 "" "$(printf '\n%s' "$(jq_py "$r" 'json.load(sys.stdin)["health"]["totalNodes"]')")"
check "có khung nhật ký kiểm toán"     200 '"recentAudit"'              "$r"

echo "== BR-11: chỉ Quản trị viên vào được =="
check "Giảng viên bị chặn" 403 '"code":"E-AU-08"' "$(get /admin/config "$GV1")"
check "Sinh viên bị chặn"  403 '"code":"E-AU-08"' "$(get /admin/config "$SV")"
check "Sinh viên không lưu được" 403 '"code":"E-AU-08"' "$(put /admin/config "$SV" '{"MAX_AI_RETRY":2}')"

echo "== TD.01: thăm dò lại sức khỏe =="
r=$(post /admin/config/health-check "$ADMIN")
check "thăm dò lại được"           200 '"nodes"'   "$r"
check "Core luôn báo đang sống"    200 '"node":"core-service","displayName":"Core LMS (học vụ, xác thực)","status":"up"' "$r"
check "có đo độ trễ trung bình"    200 '"avgLatencyMs"' "$r"

echo "== NL.01 / E-LM-08: hạn mức ngoài biên, TỪ CHỐI CẢ LƯỢT =="
check "hạn ngạch RAG = 0"        400 '"code":"E-LM-08"' "$(put /admin/config "$ADMIN" '{"QUOTA_RAG_PER_STUDENT_DAY":0}')"
check "hạn ngạch RAG = 501"      400 '"code":"E-LM-08"' "$(put /admin/config "$ADMIN" '{"QUOTA_RAG_PER_STUDENT_DAY":501}')"
check "hạn ngạch RAG âm"         400 '"code":"E-LM-08"' "$(put /admin/config "$ADMIN" '{"QUOTA_RAG_PER_STUDENT_DAY":-5}')"
check "giáo trình RAG = 101 MB"  400 '"code":"E-LM-08"' "$(put /admin/config "$ADMIN" '{"LIMIT_TEXTBOOK_MB":101}')"
check "bài nộp = 51 MB"          400 '"code":"E-LM-08"' "$(put /admin/config "$ADMIN" '{"LIMIT_SUBMISSION_MB":51}')"
check "số lần thử lại = 6"       400 '"code":"E-LM-08"' "$(put /admin/config "$ADMIN" '{"MAX_AI_RETRY":6}')"
check "nhập chữ thay vì số"      400 '"code"'           "$(put /admin/config "$ADMIN" '{"MAX_AI_RETRY":"ba"}')"
check "không gửi gì để lưu"      409 '"code":"E-SYS-409"' "$(put /admin/config "$ADMIN" '{}')"

# BR.CHH.03 (Minimal Guarantee): một ô sai thì ô ĐÚNG đi kèm cũng KHÔNG được lưu.
check "1 ô đúng + 1 ô sai -> từ chối cả lượt" 400 '"code":"E-LM-08"' \
  "$(put /admin/config "$ADMIN" '{"MAX_AI_RETRY":2,"LIMIT_TEXTBOOK_MB":999}')"
check "ô đúng KHÔNG bị lưu lẻ" 3 "" \
  "$(printf '\n%s' "$(jq_py "$(get /admin/config "$ADMIN")" 'next(q["value"] for q in json.load(sys.stdin)["quotas"] if q["key"]=="MAX_AI_RETRY")')")"

echo "== CB.06, CB.07: lưu hạn mức hợp lệ =="
r=$(put /admin/config "$ADMIN" '{"QUOTA_RAG_PER_STUDENT_DAY":120,"LIMIT_TEXTBOOK_MB":30,"MAX_AI_RETRY":5}')
check "câu thông báo đúng nguyên văn" 200 'Đã lưu và áp dụng thay đổi cấu hình hệ thống thành công!' "$r"
check "báo đúng 3 khóa đã đổi"        3 "" "$(printf '\n%s' "$(jq_py "$r" 'len(json.load(sys.stdin)["changedKeys"])')")"
check "giá trị mới có hiệu lực ngay"  120 "" \
  "$(printf '\n%s' "$(jq_py "$(get /admin/config "$ADMIN")" 'next(q["value"] for q in json.load(sys.stdin)["quotas"] if q["key"]=="QUOTA_RAG_PER_STUDENT_DAY")')")"
check "biên đúng được nhận (1)"       200 '"changedKeys"' "$(put /admin/config "$ADMIN" '{"MAX_AI_RETRY":1}')"
check "biên đúng được nhận (500)"     200 '"changedKeys"' "$(put /admin/config "$ADMIN" '{"QUOTA_RAG_PER_STUDENT_DAY":500}')"
check "gửi lại giá trị y cũ -> 0 khóa đổi" 0 "" \
  "$(printf '\n%s' "$(jq_py "$(put /admin/config "$ADMIN" '{"QUOTA_RAG_PER_STUDENT_DAY":500}')" 'len(json.load(sys.stdin)["changedKeys"])')")"

echo "== BR.CHH.01: công tắc và phạm vi lớp áp dụng =="
CLASS=$(jq_py "$(get '/academic/classes?keyword=IT3080-01' "$ADMIN")" 'json.load(sys.stdin)[0]["id"]')
check "tắt một công tắc" 200 '"changedKeys":\["FLAG_AI_TUTOR_RAG"\]' \
  "$(put /admin/config "$ADMIN" '{"flags":[{"key":"FLAG_AI_TUTOR_RAG","enabled":false}]}')"
r=$(get /admin/config "$ADMIN")
check "công tắc đã TẮT"  200 '"key":"FLAG_AI_TUTOR_RAG","displayName":"Trợ giảng RAG Tri thức Lớp học","enabled":false' "$r"
check "3 công tắc còn lại vẫn BẬT" 3 "" "$(printf '\n%s' "$(jq_py "$r" 'sum(1 for f in json.load(sys.stdin)["flags"] if f["enabled"])')")"

r=$(put /admin/config "$ADMIN" '{"flags":[{"key":"FLAG_AI_QUIZ_GEN","enabled":true,"scopeMode":"CUSTOM","scopeClassIds":["'"$CLASS"'"]}]}')
check "giới hạn phạm vi theo lớp" 200 '"changedKeys"' "$r"
r=$(get /admin/config "$ADMIN")
check "phạm vi là CUSTOM"     200 '"scopeMode":"CUSTOM"' "$r"
check "kèm mã lớp thử nghiệm" 200 '"classCode":"IT3080-01"' "$r"
check "đúng 1 lớp trong phạm vi" 1 "" \
  "$(printf '\n%s' "$(jq_py "$r" 'next(len(f["scopeClasses"]) for f in json.load(sys.stdin)["flags"] if f["key"]=="FLAG_AI_QUIZ_GEN")')")"

check "chuyển về toàn trường thì danh sách lớp bị xóa" 0 "" \
  "$(printf '\n%s' "$(jq_py "$(put /admin/config "$ADMIN" '{"flags":[{"key":"FLAG_AI_QUIZ_GEN","enabled":true,"scopeMode":"ALL"}]}')" 'next(len(f["scopeClasses"]) for f in json.load(sys.stdin)["config"]["flags"] if f["key"]=="FLAG_AI_QUIZ_GEN")')")"

echo "== Phạm vi lớp không hợp lệ =="
check "mã lớp không tồn tại" 404 '"code"' \
  "$(put /admin/config "$ADMIN" '{"flags":[{"key":"FLAG_AI_TUTOR_RAG","enabled":true,"scopeMode":"CUSTOM","scopeClassIds":["00000000-0000-4000-8000-000000000000"]}]}')"
check "khóa công tắc lạ"     400 '"code"' \
  "$(put /admin/config "$ADMIN" '{"flags":[{"key":"FLAG_KHONG_CO_THAT","enabled":true}]}')"
check "gửi 1 công tắc hai lần" 409 '"code":"E-SYS-409"' \
  "$(put /admin/config "$ADMIN" '{"flags":[{"key":"FLAG_AI_TUTOR_RAG","enabled":true},{"key":"FLAG_AI_TUTOR_RAG","enabled":false}]}')"

echo "== BR.CHH.03: mỗi lượt lưu ghi ĐÚNG 1 dòng kiểm toán =="
before=$(jq_py "$(get /admin/config "$ADMIN")" 'sum(1 for a in json.load(sys.stdin)["recentAudit"] if a["action"]=="config.update")')
put /admin/config "$ADMIN" '{"MAX_AI_RETRY":4,"LIMIT_SUBMISSION_MB":25}' > /dev/null
after=$(jq_py "$(get /admin/config "$ADMIN")" 'sum(1 for a in json.load(sys.stdin)["recentAudit"] if a["action"]=="config.update")')
check "2 khóa đổi -> chỉ thêm 1 dòng" "$((before + 1))" "" "$(printf '\n%s' "$after")"
check "dòng kiểm toán ghi người thực hiện" 200 '"actorCode":"ADMIN01"' "$(get /admin/config "$ADMIN")"

echo
echo "Kết quả: $pass đúng, $fail sai"
[ "$fail" -eq 0 ]
