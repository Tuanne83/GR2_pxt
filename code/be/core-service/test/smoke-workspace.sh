#!/bin/bash
# Thử toàn bộ nhánh của FC.LMSC.KGL (Dashboard SCR-02, Không gian lớp SCR-03,
# trung tâm thông báo nội bộ).
#
# Chạy: npm run test:smoke:workspace   (cần dịch vụ đang chạy ở cổng 3000)
#
# Hai điều đáng kiểm nhất: `BR.KGL.01` (người ngoài lớp bị chặn bằng E-LM-07) và
# `BR.KGL.02` (tắt một phân hệ AI tuyệt đối KHÔNG được làm lỗi cả màn hình).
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
# search <đường dẫn> <token> <từ khóa> — để curl tự mã hóa, vì từ khóa có dấu
# tiếng Việt mà gõ %XX bằng tay thì sai ngay.
search() {
  curl -s -w '\n%{http_code}' --get "$API$1" -H "Authorization: Bearer $2" \
    --data-urlencode "keyword=$3"
}
post() {
  local body='{}'
  [ $# -ge 3 ] && body="$3"
  curl -s -w '\n%{http_code}' -X POST "$API$1" -H "Authorization: Bearer $2" \
    -H 'Content-Type: application/json' -d "$body"
}
put()   { curl -s -w '\n%{http_code}' -X PUT "$API$1" -H "Authorization: Bearer $2" -H 'Content-Type: application/json' -d "$3"; }
patch() { curl -s -w '\n%{http_code}' -X PATCH "$API$1" -H "Authorization: Bearer $2" -H 'Content-Type: application/json' -d "$3"; }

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
GV1=$(token_of GV001)    # phụ trách IT3080-01 (Đang hoạt động)
GV2=$(token_of GV002)    # phụ trách IT3080-02 (Đã kết thúc)
SV=$(token_of 20236010)  # ghi danh IT3080-01

CLS1=$(jq_py "$(get '/academic/classes?keyword=IT3080-01' "$ADMIN")" 'json.load(sys.stdin)[0]["id"]')
CLS2=$(jq_py "$(get '/academic/classes?keyword=IT3080-02' "$ADMIN")" 'json.load(sys.stdin)[0]["id"]')

echo "== CB.02, CB.03: Dashboard theo vai trò =="
r=$(get /workspace/dashboard "$GV1")
check "giảng viên lấy được Dashboard"  200 '"role":"instructor"' "$r"
check "mặc định chọn học kỳ hiện hành" 200 '"isCurrent":true'    "$r"
check "GV001 thấy đúng 1 lớp"          1 "" "$(printf '\n%s' "$(jq_py "$r" 'len(json.load(sys.stdin)["classes"])')")"
check "thẻ lớp là IT3080-01"           200 '"classCode":"IT3080-01"' "$r"
check "thẻ kèm mã môn và số tín chỉ"   200 '"courseCode":"IT3080","courseName":"Mạng máy tính","credits":3' "$r"
check "thẻ kèm tên giảng viên"         200 '"instructorName":"Nguyễn Văn Giảng"' "$r"
check "thẻ kèm sĩ số"                  5 "" "$(printf '\n%s' "$(jq_py "$r" 'json.load(sys.stdin)["classes"][0]["enrolledCount"]')")"
check "thẻ kèm huy hiệu 4 phân hệ AI"  4 "" "$(printf '\n%s' "$(jq_py "$r" 'len(json.load(sys.stdin)["classes"][0]["activeAiModules"])')")"
check "kèm bộ đếm thông báo chưa đọc"  200 '"unreadCount"' "$r"
check "không có câu trạng thái trống"  'None' "" "$(printf '\n%s' "$(jq_py "$r" 'json.load(sys.stdin)["emptyMessage"]')")"

r=$(get /workspace/dashboard "$SV")
check "sinh viên thấy lớp đang ghi danh" 200 '"classCode":"IT3080-01"' "$r"
check "sinh viên chỉ thấy 1 lớp"         1 "" "$(printf '\n%s' "$(jq_py "$r" 'len(json.load(sys.stdin)["classes"])')")"
check "GV002 thấy lớp đã kết thúc"       200 '"status":"ended"' "$(get /workspace/dashboard "$GV2")"
check "Quản trị viên thấy cả 2 lớp"      2 "" \
  "$(printf '\n%s' "$(jq_py "$(get /workspace/dashboard "$ADMIN")" 'len(json.load(sys.stdin)["classes"])')")"

echo "== TD.01: lọc theo học kỳ và tìm theo mã lớp =="
SEM=$(jq_py "$(get /workspace/dashboard "$ADMIN")" 'json.load(sys.stdin)["selectedSemesterId"]')
check "lọc đúng học kỳ"             2 "" \
  "$(printf '\n%s' "$(jq_py "$(get "/workspace/dashboard?semesterId=$SEM" "$ADMIN")" 'len(json.load(sys.stdin)["classes"])')")"
check "tìm theo mã lớp"             1 "" \
  "$(printf '\n%s' "$(jq_py "$(search /workspace/dashboard "$ADMIN" 'IT3080-02')" 'len(json.load(sys.stdin)["classes"])')")"
check "tìm theo tên lớp (có dấu)"   1 "" \
  "$(printf '\n%s' "$(jq_py "$(search /workspace/dashboard "$ADMIN" 'Mạng máy tính 02')" 'len(json.load(sys.stdin)["classes"])')")"
r=$(search /workspace/dashboard "$ADMIN" 'KHONGTONTAI')
check "từ khóa không khớp -> rỗng"  0 "" "$(printf '\n%s' "$(jq_py "$r" 'len(json.load(sys.stdin)["classes"])')")"
check "kèm câu nói rõ do từ khóa"   200 'khớp từ khóa' "$r"

echo "== TD.04: trạng thái trống khi chưa có lớp nào trong kỳ =="
# Dựng một học kỳ mới chưa có lớp nào rồi xem Dashboard của kỳ đó.
NEWSEM=$(jq_py "$(post /academic/semesters "$ADMIN" '{"code":"2026.2","name":"Học kỳ 2 năm học 2026-2027","startDate":"2027-01-10","endDate":"2027-05-30"}')" 'json.load(sys.stdin)["id"]')
r=$(get "/workspace/dashboard?semesterId=$NEWSEM" "$SV")
check "danh sách rỗng"              0 "" "$(printf '\n%s' "$(jq_py "$r" 'len(json.load(sys.stdin)["classes"])')")"
check "câu trạng thái trống nguyên văn" 200 'Bạn chưa được phân công hoặc ghi danh vào lớp học phần nào trong học kỳ này.' "$r"
check "Quản trị viên nhận câu khác"     200 'Học kỳ này chưa có lớp học phần nào được mở.' "$(get "/workspace/dashboard?semesterId=$NEWSEM" "$ADMIN")"
check "học kỳ lạ -> rơi về kỳ mặc định" 200 '"classCode":"IT3080-01"' "$(get '/workspace/dashboard?semesterId=00000000-0000-4000-8000-000000000000' "$GV1")"

echo "== CB.05, CB.06: Không gian lớp học chi tiết =="
r=$(get "/workspace/classes/$CLS1" "$GV1")
check "giảng viên phụ trách vào được" 200 '"membership":"instructor"' "$r"
check "được quyền sửa"                200 '"canManage":true' "$r"
check "kèm thông tin học kỳ"          200 '"semesterCode":"2025.1"' "$r"
check "kèm giảng viên phụ trách"      200 '"loginCode":"GV001"' "$r"
check "kèm danh sách 5 sinh viên"     5 "" "$(printf '\n%s' "$(jq_py "$r" 'len(json.load(sys.stdin)["students"])')")"
check "sinh viên sắp theo mã"         '20210001' "" "$(printf '\n%s' "$(jq_py "$r" 'json.load(sys.stdin)["students"][0]["loginCode"]')")"
check "kèm trạng thái 4 phân hệ AI"   4 "" "$(printf '\n%s' "$(jq_py "$r" 'len(json.load(sys.stdin)["aiFlags"])')")"

echo "== CB.06: thanh tab theo vai trò =="
check "giảng viên có tab Báo cáo"       200 '"key":"bao-cao"' "$(get "/workspace/classes/$CLS1" "$GV1")"
check "giảng viên có tab Chuẩn đầu ra"  200 '"key":"chuan-dau-ra"' "$(get "/workspace/classes/$CLS1" "$GV1")"
r=$(get "/workspace/classes/$CLS1" "$SV")
check "sinh viên vào được"              200 '"membership":"student"' "$r"
check "sinh viên chỉ xem"               200 '"canManage":false' "$r"
check "sinh viên KHÔNG có tab Báo cáo"  0 "" \
  "$(printf '\n%s' "$(jq_py "$r" 'sum(1 for t in json.load(sys.stdin)["tabs"] if t["key"]=="bao-cao")')")"
check "sinh viên KHÔNG có tab Chuẩn đầu ra" 0 "" \
  "$(printf '\n%s' "$(jq_py "$r" 'sum(1 for t in json.load(sys.stdin)["tabs"] if t["key"]=="chuan-dau-ra")')")"
check "sinh viên vẫn có 6 tab"          6 "" "$(printf '\n%s' "$(jq_py "$r" 'len(json.load(sys.stdin)["tabs"])')")"
check "mọi tab đều khả dụng lúc đầu"    0 "" \
  "$(printf '\n%s' "$(jq_py "$r" 'sum(1 for t in json.load(sys.stdin)["tabs"] if not t["available"])')")"

echo "== NL.01 / E-LM-07: chặn truy cập trái phép =="
check "giảng viên không phụ trách lớp"   403 '"code":"E-LM-07"' "$(get "/workspace/classes/$CLS1" "$GV2")"
check "sinh viên chưa ghi danh lớp đó"   403 '"code":"E-LM-07"' "$(get "/workspace/classes/$CLS2" "$SV")"
check "câu thông báo đúng nguyên văn"    403 'Bạn không có quyền truy cập vào không gian lớp học phần này.' "$(get "/workspace/classes/$CLS2" "$SV")"
check "Quản trị viên xem được (không phải thành viên)" 200 '"membership":"admin"' "$(get "/workspace/classes/$CLS1" "$ADMIN")"
check "Quản trị viên KHÔNG được sửa"     200 '"canManage":false' "$(get "/workspace/classes/$CLS1" "$ADMIN")"
check "lớp không tồn tại"                404 '"code"' "$(get '/workspace/classes/00000000-0000-4000-8000-000000000000' "$GV1")"

echo "== NL.03 của TLH: lớp Đã kết thúc vẫn mở được, chỉ khóa sửa =="
r=$(get "/workspace/classes/$CLS2" "$GV2")
check "mở được không gian lớp đã kết thúc" 200 '"status":"ended"' "$r"
check "nhưng không được sửa"               200 '"canManage":false' "$r"

echo "== NL.02 / BR.KGL.02: tắt phân hệ AI KHÔNG làm lỗi màn hình =="
put /admin/config "$ADMIN" '{"flags":[{"key":"FLAG_AI_TUTOR_RAG","enabled":false},{"key":"FLAG_AI_QUIZ_GEN","enabled":false}]}' > /dev/null
r=$(get "/workspace/classes/$CLS1" "$GV1")
check "màn hình vẫn mở bình thường"    200 '"classCode":"IT3080-01"' "$r"
check "2 tab AI bị tạm ngưng"          2 "" \
  "$(printf '\n%s' "$(jq_py "$r" 'sum(1 for t in json.load(sys.stdin)["tabs"] if not t["available"])')")"
check "tab Trợ giảng kèm câu E-LM-09"  200 'Phân hệ AI này hiện đang tạm ngưng bảo trì' "$r"
check "tab Tài liệu KHÔNG bị ảnh hưởng" 'True' "" \
  "$(printf '\n%s' "$(jq_py "$r" 'next(t["available"] for t in json.load(sys.stdin)["tabs"] if t["key"]=="tai-lieu")')")"
check "2 phân hệ còn lại vẫn bật"      2 "" \
  "$(printf '\n%s' "$(jq_py "$r" 'sum(1 for v in json.load(sys.stdin)["aiFlags"].values() if v)')")"
check "huy hiệu trên thẻ lớp giảm còn 2" 2 "" \
  "$(printf '\n%s' "$(jq_py "$(get /workspace/dashboard "$GV1")" 'len(json.load(sys.stdin)["classes"][0]["activeAiModules"])')")"

# BR.KGL.02: cờ cấp lớp cũng phải chặn được, độc lập với công tắc toàn trường.
put /admin/config "$ADMIN" '{"flags":[{"key":"FLAG_AI_TUTOR_RAG","enabled":true},{"key":"FLAG_AI_QUIZ_GEN","enabled":true}]}' > /dev/null
patch "/academic/classes/$CLS1" "$ADMIN" '{"aiTutorEnabled":false}' > /dev/null
r=$(get "/workspace/classes/$CLS1" "$GV1")
check "công tắc toàn trường BẬT nhưng cờ cấp lớp TẮT -> vẫn tắt" 'False' "" \
  "$(printf '\n%s' "$(jq_py "$r" 'json.load(sys.stdin)["aiFlags"]["FLAG_AI_TUTOR_RAG"]')")"
check "phân hệ khác không bị kéo theo" 'True' "" \
  "$(printf '\n%s' "$(jq_py "$r" 'json.load(sys.stdin)["aiFlags"]["FLAG_AI_QUIZ_GEN"]')")"
patch "/academic/classes/$CLS1" "$ADMIN" '{"aiTutorEnabled":true}' > /dev/null

# Phạm vi lớp áp dụng: bật toàn trường nhưng chỉ cho lớp IT3080-02.
put /admin/config "$ADMIN" '{"flags":[{"key":"FLAG_AI_QUIZ_GEN","enabled":true,"scopeMode":"CUSTOM","scopeClassIds":["'"$CLS2"'"]}]}' > /dev/null
check "lớp ngoài phạm vi thử nghiệm -> tắt" 'False' "" \
  "$(printf '\n%s' "$(jq_py "$(get "/workspace/classes/$CLS1" "$GV1")" 'json.load(sys.stdin)["aiFlags"]["FLAG_AI_QUIZ_GEN"]')")"
check "lớp TRONG phạm vi thử nghiệm -> bật" 'True' "" \
  "$(printf '\n%s' "$(jq_py "$(get "/workspace/classes/$CLS2" "$GV2")" 'json.load(sys.stdin)["aiFlags"]["FLAG_AI_QUIZ_GEN"]')")"
put /admin/config "$ADMIN" '{"flags":[{"key":"FLAG_AI_QUIZ_GEN","enabled":true,"scopeMode":"ALL"}]}' > /dev/null

echo "== TD.02, BR.KGL.03: trung tâm thông báo nội bộ =="
r=$(get /notifications "$GV1")
check "lấy được hộp thư"               200 '"items"' "$r"
check "GV001 có thông báo phân lớp"    200 '"type":"CLASS_ASSIGNED"' "$r"
check "đường dẫn điều hướng là đường dẫn thật" 200 '"linkTarget":"/classes/'"$CLS1"'"' "$r"
check "kèm mã lớp liên quan"           200 '"classCode":"IT3080-01"' "$r"
UNREAD=$(jq_py "$r" 'json.load(sys.stdin)["unreadCount"]')
check "có thông báo chưa đọc"          200 '"isRead":false' "$r"
NOTI=$(jq_py "$r" 'json.load(sys.stdin)["items"][0]["id"]')

check "lọc chỉ chưa đọc"   "$UNREAD" "" \
  "$(printf '\n%s' "$(jq_py "$(get '/notifications?unreadOnly=true' "$GV1")" 'len(json.load(sys.stdin)["items"])')")"
check "giới hạn số dòng"   1 "" \
  "$(printf '\n%s' "$(jq_py "$(get '/notifications?limit=1' "$GV1")" 'len(json.load(sys.stdin)["items"])')")"
check "bộ đếm chưa đọc KHÔNG đổi theo giới hạn dòng" "$UNREAD" "" \
  "$(printf '\n%s' "$(jq_py "$(get '/notifications?limit=1' "$GV1")" 'json.load(sys.stdin)["unreadCount"]')")"

r=$(post "/notifications/$NOTI/read" "$GV1")
check "đánh dấu đã đọc"              200 '"markedCount":1' "$r"
check "bộ đếm giảm đi 1"             "$((UNREAD - 1))" "" "$(printf '\n%s' "$(jq_py "$r" 'json.load(sys.stdin)["unreadCount"]')")"
r=$(post "/notifications/$NOTI/read" "$GV1")
check "đọc lại lần hai không đổi bộ đếm" 0 "" "$(printf '\n%s' "$(jq_py "$r" 'json.load(sys.stdin)["markedCount"]')")"
check "và nói rõ đã đọc trước đó"    200 'Thông báo này đã đọc trước đó.' "$r"

echo "== Hộp thư là RIÊNG của mỗi người =="
check "không đọc được thông báo người khác" 404 '"code"' "$(post "/notifications/$NOTI/read" "$GV2")"
check "GV002 có 1 chưa đọc dù hộp thư 2 dòng" 1 "" \
  "$(printf '\n%s' "$(jq_py "$(get /notifications "$GV2")" 'json.load(sys.stdin)["unreadCount"]')")"
check "dòng đã đọc có mốc thời điểm đọc" 200 '"isRead":true' "$(get /notifications "$GV2")"
check "sinh viên không thấy thông báo của GV" 0 "" \
  "$(printf '\n%s' "$(jq_py "$(get /notifications "$SV")" 'sum(1 for n in json.load(sys.stdin)["items"] if n["type"]=="CLASS_ASSIGNED")')")"
check "thông báo không tồn tại"       404 '"code"' "$(post '/notifications/00000000-0000-4000-8000-000000000000/read' "$GV1")"

r=$(post /notifications/read-all "$GV1")
check "đánh dấu tất cả đã đọc"        200 '"unreadCount":0' "$r"
check "lần hai không còn gì để đánh dấu" 200 'Không còn thông báo nào chưa đọc.' "$(post /notifications/read-all "$GV1")"
check "Dashboard phản ánh bộ đếm 0"   200 '"unreadCount":0' "$(get /workspace/dashboard "$GV1")"

echo
echo "Kết quả: $pass đúng, $fail sai"
[ "$fail" -eq 0 ]
