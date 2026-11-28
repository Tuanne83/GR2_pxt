#!/bin/bash
# Thử toàn bộ nhánh của FC.LMSC.DMH (danh mục Học kỳ, Khoa/Viện, Môn học gốc).
#
# Chạy: npm run test:smoke:catalog   (cần dịch vụ đang chạy ở cổng 3000)
#
# Dựng lại dữ liệu mẫu trước mỗi lần chạy — bài thử có TẠO và XÓA danh mục,
# không đặt lại thì lần chạy thứ hai báo trùng mã.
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
post()   { curl -s -w '\n%{http_code}' -X POST "$API$1" -H "Authorization: Bearer $2" -H 'Content-Type: application/json' -d "$3"; }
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
id_from() { printf '%s' "$1" | sed '$d' | python3 -c 'import json,sys;print(json.load(sys.stdin)["id"])'; }
# jq_py <kết quả> <biểu thức python> — rút trường bất kỳ, dùng cho các phép thử
# cần đi sâu hơn một mức `id`.
jq_py() { printf '%s' "$1" | sed '$d' | python3 -c "import json,sys;print($2)"; }

ADMIN=$(token_of ADMIN01)
GV=$(token_of GV001)
SV=$(token_of 20236010)

echo "== BR-11 / E-AU-08: chỉ Quản trị viên sửa được danh mục =="
check "Sinh viên bị chặn"  403 '"code":"E-AU-08"' "$(get /academic/departments "$SV")"
check "Giảng viên bị chặn" 403 '"code":"E-AU-08"' "$(get /academic/courses "$GV")"
check "không có mã phiên"  401 '"code":"E-AU-02"' "$(get /academic/semesters '')"

echo "== CB.02: hiển thị ba danh mục hiện có =="
r=$(get /academic/departments "$ADMIN")
check "danh mục Khoa/Viện"        200 '"code":"SOICT"'  "$r"
check "kèm số bản ghi tham chiếu" 200 '"referenceCount"' "$r"
check "danh mục Học kỳ"           200 '"code":"2025.1"' "$(get /academic/semesters "$ADMIN")"
check "đánh dấu học kỳ hiện hành" 200 '"isCurrent":true' "$(get /academic/semesters "$ADMIN")"
check "danh mục Môn học"          200 '"code":"IT3080"'  "$(get /academic/courses "$ADMIN")"
check "môn học kèm số lớp đã mở"  200 '"classCount":2'   "$(get /academic/courses "$ADMIN")"

echo "== TD.01: thêm Khoa / Viện =="
r=$(post /academic/departments "$ADMIN" '{"code":"sem","name":"Trường Cơ khí"}')
check "thêm được Khoa/Viện"             201 '"name":"Trường Cơ khí"' "$r"
check "BR.DMH.01 mã tự viết HOA"        201 '"code":"SEM"'           "$r"
DEPT_NEW=$(id_from "$r")
check "chưa có gì tham chiếu"           201 '"referenceCount":0'     "$r"

echo "== NL.01 / E-LM-01: trùng mã danh mục, không phân biệt hoa thường =="
check "trùng mã Khoa/Viện"   409 '"code":"E-LM-01"' "$(post /academic/departments "$ADMIN" '{"code":"SOICT","name":"Trùng mã"}')"
check "trùng dù gõ thường"   409 '"code":"E-LM-01"' "$(post /academic/departments "$ADMIN" '{"code":"soict","name":"Trùng mã"}')"
check "trùng mã Học kỳ"      409 '"code":"E-LM-01"' "$(post /academic/semesters "$ADMIN" '{"code":"2025.1","name":"Trùng","startDate":"2026-02-01","endDate":"2026-06-30"}')"
check "trùng mã Môn học"     409 '"code":"E-LM-01"' "$(post /academic/courses "$ADMIN" '{"code":"it3080","name":"Trùng","credits":3,"departmentId":"'"$DEPT_NEW"'"}')"

echo "== CB.03 / CB.04: thêm Học kỳ và quy tắc hiện hành duy nhất =="
r=$(post /academic/semesters "$ADMIN" '{"code":"2025.2","name":"Học kỳ 2 năm học 2025-2026","startDate":"2026-02-01","endDate":"2026-06-30"}')
check "thêm được học kỳ"            201 '"code":"2025.2"'    "$r"
check "chưa bật cờ thì không hiện hành" 201 '"isCurrent":false' "$r"
SEM_NEW=$(id_from "$r")

r=$(patch "/academic/semesters/$SEM_NEW" "$ADMIN" '{"isCurrent":true}')
check "bật cờ hiện hành"            200 '"isCurrent":true' "$r"
# BR.DMH.02 — đây là phép thử quan trọng nhất của học kỳ: bật cờ cho kỳ mới
# PHẢI tự gỡ cờ của kỳ cũ, nếu không hệ thống có hai học kỳ hiện hành.
count=$(get /academic/semesters "$ADMIN" | sed '$d' | python3 -c 'import json,sys;print(sum(1 for s in json.load(sys.stdin) if s["isCurrent"]))')
check "BR.DMH.02 chỉ còn ĐÚNG MỘT học kỳ hiện hành" 1 "" "$(printf '\n%s' "$count")"

echo "== NL.02 / E-LM-02: khoảng thời gian và số tín chỉ =="
check "ngày kết thúc TRƯỚC ngày bắt đầu" 400 '"code":"E-LM-02"' "$(post /academic/semesters "$ADMIN" '{"code":"2026.9","name":"Sai ngày","startDate":"2026-06-30","endDate":"2026-02-01"}')"
check "hai ngày TRÙNG nhau"              400 '"code":"E-LM-02"' "$(post /academic/semesters "$ADMIN" '{"code":"2026.8","name":"Trùng ngày","startDate":"2026-02-01","endDate":"2026-02-01"}')"
check "sửa ngày thành không hợp lệ"      400 '"code":"E-LM-02"' "$(patch "/academic/semesters/$SEM_NEW" "$ADMIN" '{"endDate":"2025-01-01"}')"
check "0 tín chỉ"                        400 '"code"'           "$(post /academic/courses "$ADMIN" '{"code":"ME1000","name":"Không tín chỉ","credits":0,"departmentId":"'"$DEPT_NEW"'"}')"
check "11 tín chỉ"                       400 '"code"'           "$(post /academic/courses "$ADMIN" '{"code":"ME1001","name":"Quá tín chỉ","credits":11,"departmentId":"'"$DEPT_NEW"'"}')"
check "tín chỉ không nguyên"             400 '"code"'           "$(post /academic/courses "$ADMIN" '{"code":"ME1002","name":"Lẻ tín chỉ","credits":2.5,"departmentId":"'"$DEPT_NEW"'"}')"

echo "== CB.05 / CB.06: thêm Môn học gốc =="
r=$(post /academic/courses "$ADMIN" '{"code":"me2010","name":"Nguyên lý máy","credits":4,"departmentId":"'"$DEPT_NEW"'","description":"Môn cơ sở ngành Cơ khí"}')
check "thêm được môn học"        201 '"code":"ME2010"'   "$r"
check "ghi đúng số tín chỉ"      201 '"credits":4'       "$r"
check "suy ra tên Khoa/Viện"     201 '"departmentName":"Trường Cơ khí"' "$r"
check "môn mới chưa có lớp nào"  201 '"classCount":0'    "$r"
COURSE_NEW=$(id_from "$r")
check "Khoa/Viện không tồn tại"  409 '"code":"E-SYS-409"' "$(post /academic/courses "$ADMIN" '{"code":"ME3000","name":"Khoa lạ","credits":3,"departmentId":"00000000-0000-4000-8000-000000000000"}')"

echo "== TD.03: tìm kiếm và lọc môn học =="
check "tìm theo mã môn"           200 '"code":"ME2010"'  "$(get '/academic/courses?keyword=me2010' "$ADMIN")"
check "tìm theo tên môn"          200 '"code":"ME2010"'  "$(get '/academic/courses?keyword=Nguy%C3%AAn%20l%C3%BD' "$ADMIN")"
check "lọc theo Khoa/Viện"        200 '"code":"ME2010"'  "$(get "/academic/courses?departmentId=$DEPT_NEW" "$ADMIN")"
check "lọc ra đúng 1 môn"         200 '' "$(get "/academic/courses?departmentId=$DEPT_NEW" "$ADMIN")"
n=$(get "/academic/courses?departmentId=$DEPT_NEW" "$ADMIN" | sed '$d' | python3 -c 'import json,sys;print(len(json.load(sys.stdin)))')
check "Khoa mới chỉ có 1 môn"     1 "" "$(printf '\n%s' "$n")"
check "không khớp -> rỗng"        200 '^\[\]$' "$(get '/academic/courses?keyword=khong-ton-tai' "$ADMIN")"

echo "== TD.01: sửa danh mục =="
check "sửa tên Khoa/Viện"    200 '"name":"Trường Cơ khí và Tự động hóa"' "$(patch "/academic/departments/$DEPT_NEW" "$ADMIN" '{"name":"Trường Cơ khí và Tự động hóa"}')"
check "sửa tên môn học"      200 '"name":"Nguyên lý máy và chi tiết máy"' "$(patch "/academic/courses/$COURSE_NEW" "$ADMIN" '{"name":"Nguyên lý máy và chi tiết máy"}')"
check "sửa số tín chỉ"       200 '"credits":3' "$(patch "/academic/courses/$COURSE_NEW" "$ADMIN" '{"credits":3}')"
check "không gửi gì để sửa"  409 '"code":"E-SYS-409"' "$(patch "/academic/courses/$COURSE_NEW" "$ADMIN" '{}')"

echo "== BR.DMH.03: mã môn khóa lại khi đã có lớp kế thừa =="
IT3080=$(get '/academic/courses?keyword=IT3080' "$ADMIN" | sed '$d' | python3 -c 'import json,sys;print(json.load(sys.stdin)[0]["id"])')
check "môn CHƯA có lớp thì đổi mã được" 200 '"code":"ME2011"' "$(patch "/academic/courses/$COURSE_NEW" "$ADMIN" '{"code":"me2011"}')"
check "môn ĐÃ có lớp thì chặn đổi mã"   409 '"code":"E-SYS-409"' "$(patch "/academic/courses/$IT3080" "$ADMIN" '{"code":"IT9999"}')"
check "nhưng vẫn sửa được tên"          200 '"name":"Mạng máy tính nâng cao"' "$(patch "/academic/courses/$IT3080" "$ADMIN" '{"name":"Mạng máy tính nâng cao"}')"

echo "== TD.02 và NL.03 / E-LM-03: xóa danh mục =="
check "xóa môn chưa có lớp"           204 '' "$(delete "/academic/courses/$COURSE_NEW" "$ADMIN")"
check "xóa Khoa/Viện vừa trống môn"   204 '' "$(delete "/academic/departments/$DEPT_NEW" "$ADMIN")"
check "xóa học kỳ chưa có lớp"        204 '' "$(delete "/academic/semesters/$SEM_NEW" "$ADMIN")"

SOICT=$(get /academic/departments "$ADMIN" | sed '$d' | python3 -c 'import json,sys;print(next(d["id"] for d in json.load(sys.stdin) if d["code"]=="SOICT"))')
SEM_2025_1=$(get /academic/semesters "$ADMIN" | sed '$d' | python3 -c 'import json,sys;print(next(s["id"] for s in json.load(sys.stdin) if s["code"]=="2025.1"))')
check "Khoa/Viện ĐÃ có tài khoản + môn" 409 '"code":"E-LM-03"' "$(delete "/academic/departments/$SOICT" "$ADMIN")"
check "Học kỳ ĐÃ có lớp học phần"       409 '"code":"E-LM-03"' "$(delete "/academic/semesters/$SEM_2025_1" "$ADMIN")"
check "Môn học ĐÃ có lớp học phần"      409 '"code":"E-LM-03"' "$(delete "/academic/courses/$IT3080" "$ADMIN")"
check "xóa thứ không tồn tại"           404 '"code"' "$(delete "/academic/courses/00000000-0000-4000-8000-000000000000" "$ADMIN")"
check "mã định danh sai dạng"           400 '"code"' "$(delete "/academic/courses/khong-phai-uuid" "$ADMIN")"

echo "== NL.03 / E-LM-03: xóa môn phải đếm ĐỦ mọi bảng con =="
# Đã từng lọt: `deleteCourse` chỉ đếm lớp học phần và chương, bỏ sót chuẩn đầu
# ra. Môn có chuẩn đầu ra nhưng không còn lớp và chương thì CSDL chặn ở khóa
# ngoại, lỗi thoát ra thành E-SYS-500 thay vì E-LM-03. Dựng lại đúng đường đó.
DEPT1=$(jq_py "$(get /academic/departments "$ADMIN")" 'json.load(sys.stdin)[0]["id"]')
SEM1=$(jq_py "$(get /academic/semesters "$ADMIN")" 'next(s["id"] for s in json.load(sys.stdin) if s["code"]=="2025.1")')
GVID1=$(jq_py "$(get /academic/instructors "$ADMIN")" 'next(i["id"] for i in json.load(sys.stdin) if i["loginCode"]=="GV001")')
ZC=$(jq_py "$(post /academic/courses "$ADMIN" '{"code":"ZZ9001","name":"Môn thử ràng buộc khóa ngoại","credits":3,"departmentId":"'"$DEPT1"'"}')" 'json.load(sys.stdin)["id"]')
ZCLS=$(jq_py "$(post /academic/classes "$ADMIN" '{"semesterId":"'"$SEM1"'","courseId":"'"$ZC"'","classCode":"ZZ9001-01","name":"Lớp thử","instructorId":"'"$GVID1"'"}')" 'json.load(sys.stdin)["courseClass"]["id"]')

check "giảng viên khai được chuẩn đầu ra" 201 '"code":"CLO1"' \
  "$(post "/academic/courses/$ZC/outcomes" "$GV" '{"code":"CLO1","statementVi":"Chuẩn đầu ra dùng để thử ràng buộc khóa ngoại.","contributionLevel":"I","bloomLevel":"understand"}')"
CLO1Z=$(jq_py "$(get "/academic/courses/$ZC/outcomes" "$GV")" 'json.load(sys.stdin)["outcomes"][0]["id"]')

# Ẩn chuẩn KHÔNG phải xóa chuẩn — bản ghi vẫn còn, nên môn vẫn không xóa được.
post "/academic/outcomes/$CLO1Z/hide" "$GV" '{}' > /dev/null
check "môn còn chuẩn (dù đã ẩn) -> E-LM-03" 409 '"code":"E-LM-03"' "$(delete "/academic/courses/$ZC" "$ADMIN")"

check "xóa lớp để môn chỉ còn chuẩn đầu ra" 204 '' "$(delete "/academic/classes/$ZCLS" "$ADMIN")"
check "0 lớp, 0 chương, còn chuẩn -> E-LM-03 chứ KHÔNG phải 500" 409 '"code":"E-LM-03"' \
  "$(delete "/academic/courses/$ZC" "$ADMIN")"

# Hệ quả của `BR.CDR.01`: quyền sửa chuẩn đầu ra đòi giảng viên đang phụ trách
# lớp ĐANG HOẠT ĐỘNG của môn. Xóa lớp cuối cùng đi thì không ai còn quyền dọn
# chuẩn, nên môn cũng không xóa được nữa. Thứ tự dọn đúng là: chuẩn trước, rồi
# lớp, rồi môn.
check "mất lớp thì giảng viên KHÔNG dọn được chuẩn nữa" 403 '"code":"E-LM-12"' \
  "$(delete "/academic/outcomes/$CLO1Z" "$GV")"
ZCLS2=$(jq_py "$(post /academic/classes "$ADMIN" '{"semesterId":"'"$SEM1"'","courseId":"'"$ZC"'","classCode":"ZZ9001-02","name":"Lớp mở lại để dọn","instructorId":"'"$GVID1"'"}')" 'json.load(sys.stdin)["courseClass"]["id"]')
check "mở lại lớp thì dọn được chuẩn" 204 '' "$(delete "/academic/outcomes/$CLO1Z" "$GV")"
check "xóa lớp"                       204 '' "$(delete "/academic/classes/$ZCLS2" "$ADMIN")"
check "hết bảng con thì xóa được môn" 204 '' "$(delete "/academic/courses/$ZC" "$ADMIN")"

echo
echo "Kết quả: $pass đúng, $fail sai"
[ "$fail" -eq 0 ]
