#!/bin/bash
# Thử toàn bộ nhánh của FC.LMSC.MLH (mở lớp học phần, phân công giảng viên).
#
# Chạy: npm run test:smoke:classes   (cần dịch vụ đang chạy ở cổng 3000)
#
# Dựng lại dữ liệu mẫu trước mỗi lần chạy — bài thử có mở, sửa, kết thúc và xóa
# lớp; không đặt lại thì lần chạy thứ hai báo trùng mã lớp.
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
get()    { curl -s -w '\n%{http_code}' "$API$1" -H "Authorization: Bearer $2"; }
# Thân mặc định là JSON rỗng hợp lệ. Viết tường minh thay vì dùng
# `${3:-{}}` — bash cắt dấu ngoặc ở đó không rõ ràng, từng làm body thành
# `\{\}` và mọi lời gọi không truyền thân đều trả 400.
post() {
  local body='{}'
  [ $# -ge 3 ] && body="$3"
  curl -s -w '
%{http_code}' -X POST "$API$1" -H "Authorization: Bearer $2" \
    -H 'Content-Type: application/json' -d "$body"
}
patch()  { curl -s -w '\n%{http_code}' -X PATCH "$API$1" -H "Authorization: Bearer $2" -H 'Content-Type: application/json' -d "$3"; }
delete() { curl -s -w '\n%{http_code}' -X DELETE "$API$1" -H "Authorization: Bearer $2"; }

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
pick() { printf '%s' "$1" | sed '$d' | python3 -c "import json,sys;print(json.load(sys.stdin)$2)"; }

ADMIN=$(token_of ADMIN01)
GV=$(token_of GV001)
SV=$(token_of 20236010)

SEM=$(pick "$(get /academic/semesters "$ADMIN")" '[0]["id"]')
COURSE=$(pick "$(get '/academic/courses?keyword=IT3080' "$ADMIN")" '[0]["id"]')
GV001_ID=$(get /academic/instructors "$ADMIN" | sed '$d' | python3 -c 'import json,sys;print(next(i["id"] for i in json.load(sys.stdin) if i["loginCode"]=="GV001"))')
GV002_ID=$(get /academic/instructors "$ADMIN" | sed '$d' | python3 -c 'import json,sys;print(next(i["id"] for i in json.load(sys.stdin) if i["loginCode"]=="GV002"))')
SV_ID=$(get '/admin/accounts?keyword=20236010' "$ADMIN" | sed '$d' | python3 -c 'import json,sys;print(json.load(sys.stdin)["items"][0]["id"])')

echo "== BR-11 / E-AU-08: chỉ Quản trị viên mở lớp =="
check "Sinh viên bị chặn"  403 '"code":"E-AU-08"' "$(get /academic/classes "$SV")"
check "Giảng viên bị chặn" 403 '"code":"E-AU-08"' "$(get /academic/instructors "$GV")"

echo "== CB.02: danh bạ giảng viên cho hộp thoại =="
r=$(get /academic/instructors "$ADMIN")
check "có GV001"                     200 '"loginCode":"GV001"' "$r"
check "kèm số lớp đang phụ trách"    200 '"activeClassCount":1' "$r"
check "KHÔNG có sinh viên trong danh bạ" 0 "" "$(printf '%s' "$r" | grep -q '20236010' && printf '\n1' || printf '\n0')"
# BR.MLH.02 — tài khoản Đã khóa phải bị loại khỏi danh bạ.
check "khóa GV002 trước đã" 200 '"statusAfter":"locked"' "$(post "/admin/accounts/$GV002_ID/lock" "$ADMIN" '{"reason":"thử danh bạ"}')"
check "giảng viên Đã khóa bị loại khỏi danh bạ" 0 "" "$(get /academic/instructors "$ADMIN" | grep -q 'GV002' && printf '\n1' || printf '\n0')"
check "mở khóa lại" 200 '"statusAfter":"active"' "$(post "/admin/accounts/$GV002_ID/unlock" "$ADMIN")"

echo "== CB.06 / CB.07 / CB.08: mở lớp học phần =="
body='{"semesterId":"'"$SEM"'","courseId":"'"$COURSE"'","classCode":"IT3080-09","name":"Lớp Mạng máy tính — Thứ 5 Kíp 1","instructorId":"'"$GV002_ID"'","schedule":"Thứ 5 (Tiết 1-3)","room":"D9-401"}'
r=$(post /academic/classes "$ADMIN" "$body")
check "mở được lớp"                 201 'Đã mở lớp học phần IT3080-09' "$r"
check "trạng thái Đang hoạt động"   201 '"status":"active"' "$r"
check "sĩ số mặc định 60"           201 '"maxStudents":60' "$r"
check "lớp khởi tạo TRỐNG"          201 '"currentEnrollment":0' "$r"
check "bật sẵn cả 4 phân hệ AI"     201 '"aiTutorEnabled":true' "$r"
check "suy Khoa/Viện từ môn học"    201 '"departmentName":"Trường Công nghệ Thông tin và Truyền thông"' "$r"
check "ghi đúng tên giảng viên"     201 '"instructorCode":"GV002"' "$r"
CLASS=$(printf '%s' "$r" | sed '$d' | python3 -c 'import json,sys;print(json.load(sys.stdin)["courseClass"]["id"])')

check "giảng viên nhận thêm 1 lớp" 200 '"activeClassCount":1' "$(get /academic/instructors "$ADMIN")"

echo "== NL.01 / E-LM-04: trùng mã lớp TRONG CÙNG học kỳ =="
check "trùng mã trong cùng kỳ"      409 '"code":"E-LM-04"' "$(post /academic/classes "$ADMIN" "$body")"
check "trùng dù khác hoa thường"    409 '"code":"E-LM-04"' "$(post /academic/classes "$ADMIN" "$(printf '%s' "$body" | sed 's/IT3080-09/it3080-09/')")"
# BR.MLH.01 — cùng mã lớp ở học kỳ KHÁC là hợp lệ: mở lại lớp mỗi kỳ là bình thường.
r=$(post /academic/semesters "$ADMIN" '{"code":"2026.1","name":"Học kỳ 1 năm học 2026-2027","startDate":"2026-09-01","endDate":"2027-01-31"}')
SEM2=$(pick "$r" '["id"]')
r=$(post /academic/classes "$ADMIN" "$(printf '%s' "$body" | sed "s|$SEM|$SEM2|")")
check "cùng mã lớp ở học kỳ KHÁC thì được" 201 '"semesterCode":"2026.1"' "$r"
CLASS2=$(printf '%s' "$r" | sed '$d' | python3 -c 'import json,sys;print(json.load(sys.stdin)["courseClass"]["id"])')

echo "== NL.02 / E-LM-05: giảng viên và sĩ số =="
mk() { printf '{"semesterId":"%s","courseId":"%s","classCode":"%s","name":"Lớp thử nghiệm","instructorId":"%s"%s}' "$SEM" "$COURSE" "$1" "$2" "$3"; }
check "gán Sinh viên làm giảng viên"      400 '"code":"E-LM-05"' "$(post /academic/classes "$ADMIN" "$(mk IT3080-91 "$SV_ID" '')")"
check "gán tài khoản không tồn tại"       400 '"code":"E-LM-05"' "$(post /academic/classes "$ADMIN" "$(mk IT3080-92 00000000-0000-4000-8000-000000000000 '')")"
check "sĩ số 0"                           400 '"code"'           "$(post /academic/classes "$ADMIN" "$(mk IT3080-93 "$GV001_ID" ',"maxStudents":0')")"
check "sĩ số 301"                         400 '"code"'           "$(post /academic/classes "$ADMIN" "$(mk IT3080-94 "$GV001_ID" ',"maxStudents":301')")"
check "sĩ số 300 thì nhận"                201 '"maxStudents":300' "$(post /academic/classes "$ADMIN" "$(mk IT3080-95 "$GV001_ID" ',"maxStudents":300')")"
check "thiếu tên lớp"                     400 '"code"'           "$(post /academic/classes "$ADMIN" '{"semesterId":"'"$SEM"'","courseId":"'"$COURSE"'","classCode":"IT3080-96","instructorId":"'"$GV001_ID"'"}')"
check "học kỳ không tồn tại"              409 '"code":"E-SYS-409"' "$(post /academic/classes "$ADMIN" '{"semesterId":"00000000-0000-4000-8000-000000000000","courseId":"'"$COURSE"'","classCode":"IT3080-97","name":"Kỳ lạ","instructorId":"'"$GV001_ID"'"}')"
check "môn học không tồn tại"             409 '"code":"E-SYS-409"' "$(post /academic/classes "$ADMIN" '{"semesterId":"'"$SEM"'","courseId":"00000000-0000-4000-8000-000000000000","classCode":"IT3080-98","name":"Môn lạ","instructorId":"'"$GV001_ID"'"}')"

echo "== TD.01: sửa lớp và đổi giảng viên giữa kỳ =="
check "sửa tên lớp"       200 '"name":"Lớp Mạng máy tính — Thứ 5 Kíp 2"' "$(patch "/academic/classes/$CLASS" "$ADMIN" '{"name":"Lớp Mạng máy tính — Thứ 5 Kíp 2"}')"
check "sửa phòng học"     200 '"room":"D9-502"' "$(patch "/academic/classes/$CLASS" "$ADMIN" '{"room":"D9-502"}')"
check "tắt một phân hệ AI" 200 '"aiQuizEnabled":false' "$(patch "/academic/classes/$CLASS" "$ADMIN" '{"aiQuizEnabled":false}')"
check "KHÔNG sửa được mã lớp"  400 '"code"' "$(patch "/academic/classes/$CLASS" "$ADMIN" '{"classCode":"IT3080-99"}')"
check "KHÔNG sửa được học kỳ"  400 '"code"' "$(patch "/academic/classes/$CLASS" "$ADMIN" '{"semesterId":"'"$SEM2"'"}')"
check "không gửi gì để sửa"    409 '"code":"E-SYS-409"' "$(patch "/academic/classes/$CLASS" "$ADMIN" '{}')"

r=$(patch "/academic/classes/$CLASS" "$ADMIN" '{"instructorId":"'"$GV001_ID"'"}')
check "đổi được giảng viên phụ trách" 200 '"instructorCode":"GV001"' "$r"
check "gán giảng viên không hợp lệ"   400 '"code":"E-LM-05"' "$(patch "/academic/classes/$CLASS" "$ADMIN" '{"instructorId":"'"$SV_ID"'"}')"

echo "== NL.02: sĩ số mới không được nhỏ hơn số sinh viên đang học =="
# Lớp IT3080-01 của dữ liệu mẫu có 5 sinh viên đã ghi danh.
CLASS_SEEDED=$(get '/academic/classes?keyword=IT3080-01' "$ADMIN" | sed '$d' | python3 -c 'import json,sys;print(json.load(sys.stdin)[0]["id"])')
check "lớp mẫu có 5 sinh viên"        200 '"currentEnrollment":5' "$(get '/academic/classes?keyword=IT3080-01' "$ADMIN")"
check "hạ sĩ số xuống 4 bị chặn"      400 '"code":"E-LM-05"' "$(patch "/academic/classes/$CLASS_SEEDED" "$ADMIN" '{"maxStudents":4}')"
check "hạ đúng bằng 5 thì được"       200 '"maxStudents":5'   "$(patch "/academic/classes/$CLASS_SEEDED" "$ADMIN" '{"maxStudents":5}')"

echo "== CB.02 / TD.03: lọc danh sách lớp =="
check "lọc theo học kỳ"      200 '"semesterCode":"2026.1"' "$(get "/academic/classes?semesterId=$SEM2" "$ADMIN")"
check "lọc theo giảng viên"  200 '"instructorCode":"GV001"' "$(get "/academic/classes?instructorId=$GV001_ID" "$ADMIN")"
check "lọc theo trạng thái"  200 '"status":"ended"' "$(get '/academic/classes?status=ended' "$ADMIN")"
check "tìm theo mã lớp"      200 '"classCode":"IT3080-09"' "$(get '/academic/classes?keyword=IT3080-09' "$ADMIN")"
check "không khớp -> rỗng"   200 '^\[\]$' "$(get '/academic/classes?keyword=khong-ton-tai' "$ADMIN")"

echo "== TD.02: kết thúc / lưu trữ lớp =="
# Điều cần chứng minh: lớp Đã kết thúc KHÔNG còn tính vào số lớp đang phụ trách
# của giảng viên. Đếm trước rồi đếm sau, so hiệu — bền hơn là gán cứng một con
# số, vì số lớp còn phụ thuộc các phép thử phía trên.
count_active() {
  get /academic/instructors "$ADMIN" | sed '$d' \
    | python3 -c "import json,sys;print(next(i['activeClassCount'] for i in json.load(sys.stdin) if i['loginCode']=='$1'))"
}
before=$(count_active GV001)
r=$(post "/academic/classes/$CLASS/end" "$ADMIN")
check "chuyển sang Đã kết thúc"   200 '"status":"ended"' "$r"
check "kết thúc lần hai bị chặn"  409 '"code":"E-SYS-409"' "$(post "/academic/classes/$CLASS/end" "$ADMIN")"
after=$(count_active GV001)
check "lớp Đã kết thúc không còn tính vào số lớp đang phụ trách" \
  "$((before - 1))" "" "$(printf '\n%s' "$after")"

echo "== NL.03 / E-LM-03: xóa lớp =="
check "xóa lớp chưa phát sinh gì"      204 '' "$(delete "/academic/classes/$CLASS2" "$ADMIN")"
check "xóa lớp ĐÃ có sinh viên"        409 '"code":"E-LM-03"' "$(delete "/academic/classes/$CLASS_SEEDED" "$ADMIN")"
check "xóa lớp không tồn tại"          404 '"code"' "$(delete "/academic/classes/00000000-0000-4000-8000-000000000000" "$ADMIN")"

echo "== E-LM-03: học kỳ và môn học đã có lớp thì không xóa được =="
check "xóa học kỳ vừa có lớp" 409 '"code":"E-LM-03"' "$(delete "/academic/semesters/$SEM" "$ADMIN")"

echo
echo "Kết quả: $pass đúng, $fail sai"
[ "$fail" -eq 0 ]
