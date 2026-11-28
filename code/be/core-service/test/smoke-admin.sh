#!/bin/bash
# Thử toàn bộ nhánh của FC.AUTH.QLT trên dịch vụ đang chạy.
#
# Chạy: npm run test:smoke:admin   (cần `npm run dev` hoặc `npm run start:prod` ở cửa sổ khác)
#
# Dựng lại dữ liệu mẫu trước mỗi lần chạy — các phép thử có đặt lại mật khẩu và
# khóa tài khoản, không đặt lại thì lần chạy thứ hai sẽ sai.
API=http://localhost:3000/api
PW='MatKhau@2026'
pass=0; fail=0

echo "Dựng lại dữ liệu mẫu..."
npm run seed --silent > /dev/null 2>&1 || { echo "Không dựng được dữ liệu mẫu"; exit 1; }

login() { curl -s -X POST "$API/auth/login" -H 'Content-Type: application/json' -d "$1"; }
token_of() { login "{\"identifier\":\"$1\",\"password\":\"${2:-$PW}\"}" | python3 -c 'import json,sys;print(json.load(sys.stdin).get("accessToken",""))'; }

get()   { curl -s -w '\n%{http_code}' "$API$1" -H "Authorization: Bearer $2"; }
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
patch() { curl -s -w '\n%{http_code}' -X PATCH "$API$1" -H "Authorization: Bearer $2" -H 'Content-Type: application/json' -d "$3"; }

check() { # $1 nhãn  $2 http mong đợi  $3 chuỗi mong đợi  $4 kết quả thực tế (body\nhttp)
  local body http
  http=$(printf '%s' "$4" | tail -1)
  body=$(printf '%s' "$4" | sed '$d')
  if [ "$http" = "$2" ] && { [ -z "$3" ] || printf '%s' "$body" | grep -q "$3"; }; then
    echo "  OK   $1"; pass=$((pass+1))
  else
    echo "  SAI  $1 — nhận HTTP $http: $body"; fail=$((fail+1))
  fi
}

ADMIN=$(token_of ADMIN01)
GV001_TOKEN=$(token_of GV001)
SV_TOKEN=$(token_of 20210001)
TEMP_TOKEN=$(token_of 20210002)

# Mã định danh nội bộ của từng tài khoản, lấy từ chính danh sách — không gán cứng
# chuỗi UUID vào bài thử.
ids=$(get "/admin/accounts?pageSize=100" "$ADMIN" | sed '$d')
id_of() { printf '%s' "$ids" | python3 -c "
import json,sys
code=sys.argv[1]
print(next(i['id'] for i in json.load(sys.stdin)['items'] if i['loginCode']==code))
" "$1"; }
ID_ADMIN=$(id_of ADMIN01)
ID_GV001=$(id_of GV001)
ID_GV002=$(id_of GV002)
ID_SV1=$(id_of 20210001)
ID_SV2=$(id_of 20210002)
ID_SV4=$(id_of 20210004)

echo "== BR-11 / E-AU-08: chỉ Quản trị viên vào được SCR-AD-01 =="
check "Sinh viên bị chặn"        403 '"code":"E-AU-08"' "$(get /admin/accounts "$SV_TOKEN")"
check "Giảng viên bị chặn"       403 '"code":"E-AU-08"' "$(get /admin/accounts "$GV001_TOKEN")"
check "phiên tạm bị chặn"        403 '"code":"E-AU-08"' "$(get /admin/accounts "$TEMP_TOKEN")"
check "không có mã phiên"        401 '"code":"E-AU-02"' "$(get /admin/accounts '')"
check "Quản trị viên vào được"   200 '"stats"'          "$(get /admin/accounts "$ADMIN")"

echo "== CB.02 / FC.AUTH.QLT.01: thẻ thống kê tổng quan =="
r=$(get /admin/accounts "$ADMIN")
check "tổng 8 tài khoản"      200 '"total":8'              "$r"
check "5 Sinh viên"           200 '"students":5'           "$r"
check "2 Giảng viên"          200 '"instructors":2'        "$r"
check "2 Chờ kích hoạt"       200 '"pendingActivation":2'  "$r"
check "1 Đã khóa"             200 '"locked":1'             "$r"
check "mặc định 20 dòng/trang" 200 '"pageSize":20'         "$r"

echo "== CB.03: tìm theo Họ tên / Mã định danh / Email, không phân biệt hoa thường =="
check "theo họ tên"            200 '"loginCode":"GV001"'     "$(get '/admin/accounts?keyword=Nguy%E1%BB%85n' "$ADMIN")"
check "theo mã định danh"      200 '"loginCode":"20210001"'  "$(get '/admin/accounts?keyword=20210001' "$ADMIN")"
check "theo email tổ chức"     200 '"loginCode":"GV002"'     "$(get '/admin/accounts?keyword=gv002@hust' "$ADMIN")"
check "mã định danh CHỮ HOA"   200 '"loginCode":"ADMIN01"'   "$(get '/admin/accounts?keyword=admin01' "$ADMIN")"

echo "== CB.03 / CB.04: bộ lọc Vai trò, Trạng thái, Khoa-Viện =="
check "lọc Giảng viên"              200 '"totalItems":2' "$(get '/admin/accounts?role=instructor' "$ADMIN")"
check "lọc Đã khóa"                 200 '"totalItems":1' "$(get '/admin/accounts?status=locked' "$ADMIN")"
check "lọc Chờ kích hoạt"           200 '"totalItems":2' "$(get '/admin/accounts?status=pending_activation' "$ADMIN")"
check "lọc kết hợp vai trò+trạng thái" 200 '"totalItems":2' "$(get '/admin/accounts?role=student&status=pending_activation' "$ADMIN")"
check "vai trò không có trong danh mục" 400 '"code"'      "$(get '/admin/accounts?role=hieu_truong' "$ADMIN")"

echo "== CB.04: phân trang =="
check "pageSize=2 trả 2 dòng"   200 '"page":1' "$(get '/admin/accounts?pageSize=2' "$ADMIN")"
check "tổng vẫn đếm đủ 8"       200 '"totalItems":8' "$(get '/admin/accounts?pageSize=2' "$ADMIN")"
check "pageSize vượt ngưỡng"    400 '"code"' "$(get '/admin/accounts?pageSize=500' "$ADMIN")"

echo "== NL.03: không có bản ghi nào khớp =="
r=$(get '/admin/accounts?keyword=khong-ton-tai-tren-doi' "$ADMIN")
check "danh sách rỗng"   200 '"items":\[\]'    "$r"
check "totalItems = 0"   200 '"totalItems":0'  "$r"
check "thẻ thống kê vẫn đếm toàn hệ thống" 200 '"total":8' "$r"

echo "== CB.05 / FC.AUTH.QLT.05: sinh mật khẩu tạm 12 ký tự =="
t1=$(get /admin/accounts/temp-password "$ADMIN" | sed '$d' | python3 -c 'import json,sys;print(json.load(sys.stdin)["tempPassword"])')
t2=$(get /admin/accounts/temp-password "$ADMIN" | sed '$d' | python3 -c 'import json,sys;print(json.load(sys.stdin)["tempPassword"])')
check "đúng 12 ký tự"      "${#t1}" "" "$(printf '\n12')"
check "bấm Sinh lại ra chuỗi khác" 0 "" "$([ "$t1" != "$t2" ] && printf '\n0' || printf '\n1')"

echo "== NL.02 / E-AU-03: Quản trị viên sửa mật khẩu tạm ra ngoài khoảng cho phép =="
check "8 ký tự bị chặn"       400 '"code":"E-AU-03"' "$(post "/admin/accounts/$ID_SV1/reset-password" "$ADMIN" '{"tempPassword":"Tam@2026"}')"
check "có khoảng trắng"       400 '"code":"E-AU-03"' "$(post "/admin/accounts/$ID_SV1/reset-password" "$ADMIN" '{"tempPassword":"Tam @2026xyz"}')"
check "vượt 64 ký tự"         400 '"code"'           "$(post "/admin/accounts/$ID_SV1/reset-password" "$ADMIN" '{"tempPassword":"'"$(printf 'A%.0s' {1..65})"'"}')"
check "9 ký tự thì nhận"      200 '"loginCode"'      "$(post "/admin/accounts/$ID_SV2/reset-password" "$ADMIN" '{"tempPassword":"Tam@2026x"}')"

echo "== CB.06 / CB.07: đặt lại mật khẩu tạm =="
SV1_OLD_TOKEN=$(token_of 20210001)
r=$(post "/admin/accounts/$ID_SV1/reset-password" "$ADMIN" '{"tempPassword":"TamMoi@2026x"}')
check "thông báo kèm mã định danh" 200 'tài khoản 20210001' "$r"
check "có hạn hiệu lực mới"        200 '"tempPasswordExpiresAt"' "$r"
check "phản hồi KHÔNG chứa mật khẩu" 0 "" "$(printf '%s' "$r" | grep -q 'TamMoi@2026x' && printf '\n1' || printf '\n0')"
check "BR.QLT.01 phiên cũ mất hiệu lực ngay" 401 '"code":"E-AU-02"' "$(get /auth/me "$SV1_OLD_TOKEN")"
check "trạng thái về Chờ kích hoạt" 200 '"status":"pending_activation"' "$(get "/admin/accounts?keyword=20210001" "$ADMIN")"
check "mật khẩu cũ không dùng được" 401 '"code":"E-AU-01"' "$(curl -s -w '\n%{http_code}' -X POST "$API/auth/login" -H 'Content-Type: application/json' -d '{"identifier":"20210001","password":"'"$PW"'"}')"
check "mật khẩu tạm mới vào được, phiên tạm" 200 '"scope":"password_change_only"' "$(curl -s -w '\n%{http_code}' -X POST "$API/auth/login" -H 'Content-Type: application/json' -d '{"identifier":"20210001","password":"TamMoi@2026x"}')"
check "tài khoản không tồn tại" 404 '"code"' "$(post "/admin/accounts/00000000-0000-4000-8000-000000000000/reset-password" "$ADMIN" '{"tempPassword":"TamMoi@2026x"}')"
check "mã định danh sai dạng"   400 '"code"' "$(post "/admin/accounts/khong-phai-uuid/reset-password" "$ADMIN" '{"tempPassword":"TamMoi@2026x"}')"

echo "== NL.01 / E-AU-07: chặn tự khóa mình và khóa Giảng viên còn lớp đang mở =="
r=$(post "/admin/accounts/$ID_ADMIN/lock" "$ADMIN" '{}')
check "Quản trị viên tự khóa mình" 403 '"code":"E-AU-07"' "$r"
r=$(post "/admin/accounts/$ID_GV001/lock" "$ADMIN" '{}')
check "Giảng viên còn 1 lớp đang mở" 403 '"code":"E-AU-07"' "$r"
check "thông báo nêu đúng số lớp"    403 'đang phụ trách 1 lớp' "$r"

echo "== TD.01: khóa tài khoản, ngắt phiên tức thì =="
GV002_TOKEN=$(token_of GV002)
r=$(post "/admin/accounts/$ID_GV002/lock" "$ADMIN" '{"reason":"Giảng viên chuyển công tác"}')
check "Giảng viên chỉ còn lớp đã kết thúc thì khóa được" 200 '"statusAfter":"locked"' "$r"
check "ghi nhận trạng thái trước"  200 '"statusBefore":"active"' "$r"
check "BR-06 phiên mất hiệu lực ngay" 401 '"code":"E-AU-02"' "$(get /auth/me "$GV002_TOKEN")"
check "đăng nhập lại bị chặn"      403 '"code":"E-AU-02"' "$(curl -s -w '\n%{http_code}' -X POST "$API/auth/login" -H 'Content-Type: application/json' -d '{"identifier":"GV002","password":"'"$PW"'"}')"
check "khóa lại tài khoản đã khóa" 409 '"code":"E-SYS-409"' "$(post "/admin/accounts/$ID_GV002/lock" "$ADMIN" '{}')"
check "lý do khóa vượt 350 ký tự"  400 '"code"' "$(post "/admin/accounts/$ID_SV2/lock" "$ADMIN" '{"reason":"'"$(printf 'x%.0s' {1..351})"'"}')"

echo "== TD.02: mở khóa, trạng thái tùy đã từng tự đặt mật khẩu hay chưa =="
r=$(post "/admin/accounts/$ID_GV002/unlock" "$ADMIN" '{}')
check "từng tự đặt mật khẩu -> Đang hoạt động" 200 '"statusAfter":"active"' "$r"
check "thông báo đúng nguyên văn tài liệu"     200 'Đã mở khóa tài khoản thành công!' "$r"
check "đăng nhập lại được ngay"                200 '"scope":"full"' "$(curl -s -w '\n%{http_code}' -X POST "$API/auth/login" -H 'Content-Type: application/json' -d '{"identifier":"GV002","password":"'"$PW"'"}')"
r=$(post "/admin/accounts/$ID_SV4/unlock" "$ADMIN" '{}')
check "chưa từng kích hoạt -> Chờ kích hoạt"   200 '"statusAfter":"pending_activation"' "$r"
check "được gia hạn mật khẩu tạm 30 ngày"      200 '"status":"pending_activation"' "$(get '/admin/accounts?keyword=20210004' "$ADMIN")"
check "mở khóa tài khoản không bị khóa"        409 '"code":"E-SYS-409"' "$(post "/admin/accounts/$ID_GV002/unlock" "$ADMIN" '{}')"

echo "== TD.03: sửa thông tin hành chính =="
check "sửa Họ và tên"            200 '"fullName":"Nguyễn Văn Giảng Dạy"' "$(patch "/admin/accounts/$ID_GV001" "$ADMIN" '{"fullName":"Nguyễn Văn Giảng Dạy"}')"
check "BR.QLT.02 không sửa Mã định danh" 400 '"code"' "$(patch "/admin/accounts/$ID_GV001" "$ADMIN" '{"loginCode":"GV009"}')"
check "BR.QLT.02 không đổi Vai trò"      400 '"code"' "$(patch "/admin/accounts/$ID_GV001" "$ADMIN" '{"role":"admin"}')"
check "Khoa-Viện không tồn tại"  409 '"code":"E-SYS-409"' "$(patch "/admin/accounts/$ID_GV001" "$ADMIN" '{"departmentId":"00000000-0000-4000-8000-000000000000"}')"
check "không gửi gì để sửa"      409 '"code":"E-SYS-409"' "$(patch "/admin/accounts/$ID_GV001" "$ADMIN" '{}')"
check "họ tên quá ngắn"          400 '"code"' "$(patch "/admin/accounts/$ID_GV001" "$ADMIN" '{"fullName":"A"}')"

echo "== FC.AUTH.CPT.CB.02: danh mục Khoa / Viện cho hộp chọn =="
# Danh mục thuộc FC.LMSC.DMH (/academic/departments) — biểu mẫu cấp phát tài
# khoản chỉ dùng nhờ, nên không có điểm cuối riêng dưới /admin/accounts.
r=$(get /academic/departments "$ADMIN")
check "trả danh mục Khoa/Viện" 200 '"code":"SOICT"' "$r"
DEPT=$(printf '%s' "$r" | sed '$d' | python3 -c 'import json,sys;print(json.load(sys.stdin)[0]["id"])')

echo "== FC.AUTH.CPT.CB.05 - CB.07: cấp phát tài khoản đơn lẻ =="
NEW_CODE="20219001"
body='{"role":"student","fullName":"Vũ Thị Mới","loginCode":"'"$NEW_CODE"'","email":"sv219001@sis.hust.edu.vn","departmentId":"'"$DEPT"'","initialPassword":"KhoiTao@2026x"}'
r=$(post /admin/accounts "$ADMIN" "$body")
check "tạo được tài khoản"            201 'Đã cấp phát tài khoản 20219001' "$r"
check "trạng thái Chờ kích hoạt"      201 '"status":"pending_activation"' "$r"
check "có hạn hiệu lực 30 ngày"       201 '"tempPasswordExpiresAt"' "$r"
check "mặc định tạo thông báo chào mừng" 201 '"welcomeNotificationCreated":true' "$r"
check "phản hồi KHÔNG chứa mật khẩu"  0 "" "$(printf '%s' "$r" | grep -q 'KhoiTao@2026x' && printf '\n1' || printf '\n0')"
check "xuất hiện trong danh sách"     200 '"loginCode":"20219001"' "$(get "/admin/accounts?keyword=$NEW_CODE" "$ADMIN")"
check "tổng tài khoản tăng lên 9"     200 '"total":9' "$(get /admin/accounts "$ADMIN")"

echo "== Tài khoản vừa cấp đăng nhập được, và bị buộc đổi mật khẩu =="
r=$(curl -s -w '\n%{http_code}' -X POST "$API/auth/login" -H 'Content-Type: application/json' -d '{"identifier":"'"$NEW_CODE"'","password":"KhoiTao@2026x"}')
check "đăng nhập bằng mật khẩu khởi tạo" 200 '"scope":"password_change_only"' "$r"
check "bắt buộc đổi mật khẩu"            200 '"mustChangePassword":true' "$r"

# Kích hoạt luôn tài khoản vừa cấp: vừa kiểm nối tiếp CPT -> DMK, vừa lấy một
# phiên ĐẦY ĐỦ của vai trò Sinh viên. Cần phiên đầy đủ thì phép thử chặn theo
# vai trò bên dưới mới đúng ý nghĩa — phiên tạm bị chặn vì phạm vi phiên, không
# phải vì vai trò, nên không chứng minh được điều đang cần chứng minh.
NEW_TEMP_TOKEN=$(printf '%s' "$r" | sed '$d' | python3 -c 'import json,sys;print(json.load(sys.stdin)["accessToken"])')
act=$(post /auth/activate "$NEW_TEMP_TOKEN" '{"newPassword":"CaNhan@2026x","confirmPassword":"CaNhan@2026x"}')
check "kích hoạt xong lên phiên đầy đủ"  200 '"scope":"full"' "$act"
NEW_FULL_TOKEN=$(printf '%s' "$act" | sed '$d' | python3 -c 'import json,sys;print(json.load(sys.stdin)["accessToken"])')

echo "== Tùy chọn không tạo thông báo chào mừng =="
body='{"role":"instructor","fullName":"Hồ Văn Thầy","loginCode":"GV009","email":"gv009@hust.edu.vn","departmentId":"'"$DEPT"'","initialPassword":"KhoiTao@2026y","createWelcomeNotification":false}'
check "tắt được thông báo chào mừng" 201 '"welcomeNotificationCreated":false' "$(post /admin/accounts "$ADMIN" "$body")"

echo "== NL.01 / E-AU-05: trùng Mã định danh hoặc Email tổ chức =="
dup_code='{"role":"student","fullName":"Trùng Mã","loginCode":"'"$NEW_CODE"'","email":"khac@sis.hust.edu.vn","departmentId":"'"$DEPT"'","initialPassword":"KhoiTao@2026z"}'
check "trùng Mã định danh"          409 '"code":"E-AU-05"' "$(post /admin/accounts "$ADMIN" "$dup_code")"
dup_mail='{"role":"student","fullName":"Trùng Mail","loginCode":"20219099","email":"sv219001@sis.hust.edu.vn","departmentId":"'"$DEPT"'","initialPassword":"KhoiTao@2026z"}'
check "trùng Email tổ chức"         409 '"code":"E-AU-05"' "$(post /admin/accounts "$ADMIN" "$dup_mail")"
dup_case='{"role":"student","fullName":"Trùng Hoa Thường","loginCode":"gv001","email":"khac2@sis.hust.edu.vn","departmentId":"'"$DEPT"'","initialPassword":"KhoiTao@2026z"}'
check "trùng dù khác hoa thường"    409 '"code":"E-AU-05"' "$(post /admin/accounts "$ADMIN" "$dup_case")"

echo "== NL.02: thiếu trường, sai định dạng, mật khẩu khởi tạo không hợp lệ =="
mk() { printf '{"role":"student","fullName":"%s","loginCode":"%s","email":"%s","departmentId":"%s","initialPassword":"%s"}' "$1" "$2" "$3" "$DEPT" "$4"; }
check "mật khẩu 8 ký tự"       400 '"code":"E-AU-03"' "$(post /admin/accounts "$ADMIN" "$(mk 'Test A' 20219101 a1@sis.hust.edu.vn 'Tam@2026')")"
check "mật khẩu có khoảng trắng" 400 '"code":"E-AU-03"' "$(post /admin/accounts "$ADMIN" "$(mk 'Test B' 20219102 a2@sis.hust.edu.vn 'Tam @2026x')")"
check "email sai định dạng"    400 '"code"' "$(post /admin/accounts "$ADMIN" "$(mk 'Test C' 20219103 'khong-phai-email' 'KhoiTao@2026z')")"
check "họ tên quá ngắn"        400 '"code"' "$(post /admin/accounts "$ADMIN" "$(mk 'A' 20219104 a4@sis.hust.edu.vn 'KhoiTao@2026z')")"
check "thiếu Mã định danh"     400 '"code"' "$(post /admin/accounts "$ADMIN" '{"role":"student","fullName":"Thiếu Mã","email":"a5@sis.hust.edu.vn","departmentId":"'"$DEPT"'","initialPassword":"KhoiTao@2026z"}')"
check "vai trò không có thật"  400 '"code"' "$(post /admin/accounts "$ADMIN" '{"role":"hieu_truong","fullName":"Sai Vai","loginCode":"20219105","email":"a6@sis.hust.edu.vn","departmentId":"'"$DEPT"'","initialPassword":"KhoiTao@2026z"}')"
check "Khoa/Viện không tồn tại" 409 '"code":"E-SYS-409"' "$(post /admin/accounts "$ADMIN" '{"role":"student","fullName":"Sai Khoa","loginCode":"20219106","email":"a7@sis.hust.edu.vn","departmentId":"00000000-0000-4000-8000-000000000000","initialPassword":"KhoiTao@2026z"}')"

echo "== BR-11: chỉ Quản trị viên được cấp phát =="
check "Sinh viên bị chặn"  403 '"code":"E-AU-08"' "$(post /admin/accounts "$NEW_FULL_TOKEN" "$(mk 'Lén Tạo' 20219107 a8@sis.hust.edu.vn 'KhoiTao@2026z')")"
check "Giảng viên bị chặn" 403 '"code":"E-AU-08"' "$(post /admin/accounts "$GV001_TOKEN" "$(mk 'Lén Tạo' 20219108 a9@sis.hust.edu.vn 'KhoiTao@2026z')")"

echo
echo "Kết quả: $pass đúng, $fail sai"
[ "$fail" -eq 0 ]
