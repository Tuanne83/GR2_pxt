#!/bin/bash
# Thử toàn bộ nhánh của FC.AUTH.DNH và FC.AUTH.DMK trên dịch vụ đang chạy.
#
# Chạy: npm run test:smoke   (cần `npm run dev` hoặc `npm run start:prod` ở cửa sổ khác)
#
# Dựng lại dữ liệu mẫu trước mỗi lần chạy — các phép thử của FC.AUTH.DMK có đổi
# mật khẩu và trạng thái tài khoản, không đặt lại thì lần chạy thứ hai sẽ sai.
API=http://localhost:3000/api
PW='MatKhau@2026'
pass=0; fail=0

echo "Dựng lại dữ liệu mẫu..."
npm run seed --silent > /dev/null 2>&1 || { echo "Không dựng được dữ liệu mẫu"; exit 1; }

# kiem <tên nhánh> <mong đợi HTTP> <mong đợi chuỗi trong thân> <dữ liệu json>
login() { curl -s -w '\n%{http_code}' -X POST "$API/auth/login" -H 'Content-Type: application/json' -d "$1"; }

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

echo "== Luồng cơ bản: điều hướng theo vai trò (CB.05 / BR-11) =="
check "ADMIN01 -> SCR-AD-01"  200 '"nextScreen":"SCR-AD-01"' "$(login '{"identifier":"ADMIN01","password":"'"$PW"'"}')"
check "GV001 -> SCR-02"       200 '"nextScreen":"SCR-02"'    "$(login '{"identifier":"GV001","password":"'"$PW"'"}')"
check "20210001 -> SCR-02"    200 '"nextScreen":"SCR-02"'    "$(login '{"identifier":"20210001","password":"'"$PW"'"}')"

echo "== CB.03: nhận cả email, không phân biệt hoa/thường, cắt khoảng trắng =="
check "đăng nhập bằng email"            200 '"role":"student"' "$(login '{"identifier":"sv210001@sis.hust.edu.vn","password":"'"$PW"'"}')"
check "email CHỮ HOA + khoảng trắng"    200 '"role":"student"' "$(login '{"identifier":"  SV210001@SIS.HUST.EDU.VN  ","password":"'"$PW"'"}')"
check "mã định danh chữ thường"         200 '"role":"admin"'   "$(login '{"identifier":"admin01","password":"'"$PW"'"}')"

echo "== NL.02 / E-AU-01: sai thông tin, một thông báo chung =="
check "sai mật khẩu"        401 '"code":"E-AU-01"' "$(login '{"identifier":"20210001","password":"SaiMatKhau@1"}')"
check "không có tài khoản"  401 '"code":"E-AU-01"' "$(login '{"identifier":"khong-ton-tai","password":"'"$PW"'"}')"

echo "== NL.03 / E-AU-02: khóa và quá hạn mật khẩu tạm =="
check "tài khoản Đã khóa"        403 '"code":"E-AU-02"' "$(login '{"identifier":"20210004","password":"'"$PW"'"}')"
check "mật khẩu tạm quá 30 ngày" 403 '"code":"E-AU-02"' "$(login '{"identifier":"20210003","password":"'"$PW"'"}')"

echo "== TD.01: Chờ kích hoạt còn hạn -> phiên tạm =="
r=$(login '{"identifier":"20210002","password":"'"$PW"'"}')
check "cấp phiên tạm"           200 '"scope":"password_change_only"' "$r"
check "bắt buộc đổi mật khẩu"   200 '"mustChangePassword":true'      "$r"
check "quay về SCR-01"          200 '"nextScreen":"SCR-01"'          "$r"
TEMP_TOKEN=$(printf '%s' "$r" | sed '$d' | python3 -c 'import json,sys;print(json.load(sys.stdin)["accessToken"])')

echo "== NL.01 / xác thực đầu vào (bỏ trống) =="
check "bỏ trống mật khẩu" 400 '"code"' "$(login '{"identifier":"20210001","password":""}')"
check "thiếu hẳn trường" 400 '"code"' "$(login '{"identifier":"20210001"}')"

echo "== TD.04: phiên còn hiệu lực thì không bắt nhập lại =="
r=$(login '{"identifier":"GV001","password":"'"$PW"'"}')
TOKEN=$(printf '%s' "$r" | sed '$d' | python3 -c 'import json,sys;print(json.load(sys.stdin)["accessToken"])')
check "GET /auth/me trả mã màn" 200 '"nextScreen":"SCR-02"' "$(curl -s -w '\n%{http_code}' "$API/auth/me" -H "Authorization: Bearer $TOKEN")"
check "không có mã phiên"       401 '"code":"E-AU-02"'      "$(curl -s -w '\n%{http_code}' "$API/auth/me")"
check "mã phiên bịa"            401 '"code":"E-AU-02"'      "$(curl -s -w '\n%{http_code}' "$API/auth/me" -H 'Authorization: Bearer khong-phai-jwt')"

echo "== phiên tạm chỉ đi được vào luồng đổi mật khẩu =="
check "phiên tạm gọi /auth/me được" 200 '"scope":"password_change_only"' "$(curl -s -w '\n%{http_code}' "$API/auth/me" -H "Authorization: Bearer $TEMP_TOKEN")"

echo "== TD.02: đăng xuất thu hồi phiên NGAY =="
check "đăng xuất"                   204 '' "$(curl -s -w '\n%{http_code}' -X POST "$API/auth/logout" -H "Authorization: Bearer $TOKEN")"
check "phiên cũ mất hiệu lực ngay"  401 '"code":"E-AU-02"' "$(curl -s -w '\n%{http_code}' "$API/auth/me" -H "Authorization: Bearer $TOKEN")"

echo "== BR-05: sai nhiều lần KHÔNG khóa tài khoản =="
for i in 1 2 3 4 5 6; do login '{"identifier":"GV001","password":"Sai@12345678"}' > /dev/null; done
check "sai 6 lần rồi đúng vẫn vào được" 200 '"role":"instructor"' "$(login '{"identifier":"GV001","password":"'"$PW"'"}')"

echo
echo "########## FC.AUTH.DMK — Kích hoạt lần đầu và đổi mật khẩu cá nhân ##########"
NEWPW='MatKhauMoi@2026'

tok() { printf '%s' "$1" | sed '$d' | python3 -c 'import json,sys;print(json.load(sys.stdin).get("accessToken",""))'; }
post() { curl -s -w '\n%{http_code}' -X POST "$API/$1" -H 'Content-Type: application/json' -H "Authorization: Bearer $2" -d "$3"; }
patch() { curl -s -w '\n%{http_code}' -X PATCH "$API/$1" -H 'Content-Type: application/json' -H "Authorization: Bearer $2" -d "$3"; }

echo "== NL.01 / E-AU-03: mật khẩu mới không hợp lệ =="
T=$(tok "$(login '{"identifier":"20210002","password":"'"$PW"'"}')")
check "8 ký tự (dưới biên)"      400 '"code":"E-AU-03"' "$(post auth/activate "$T" '{"newPassword":"Ngan@123","confirmPassword":"Ngan@123"}')"
LONG=$(python3 -c "print('A'*65)")
check "65 ký tự (trên biên)"     400 '"code":"E-AU-03"' "$(post auth/activate "$T" '{"newPassword":"'"$LONG"'","confirmPassword":"'"$LONG"'"}')"
check "có khoảng trắng"          400 '"code":"E-AU-03"' "$(post auth/activate "$T" '{"newPassword":"Mat Khau@2026","confirmPassword":"Mat Khau@2026"}')"
check "xác nhận không khớp"      400 '"code":"E-AU-03"' "$(post auth/activate "$T" '{"newPassword":"'"$NEWPW"'","confirmPassword":"KhacHoanToan@9"}')"
check "trùng mật khẩu đang dùng" 400 '"code":"E-AU-03"' "$(post auth/activate "$T" '{"newPassword":"'"$PW"'","confirmPassword":"'"$PW"'"}')"
check "9 ký tự (đúng biên dưới) được chấp nhận" 200 '"scope":"full"' "$(post auth/activate "$T" '{"newPassword":"DuBien@12","confirmPassword":"DuBien@12"}')"

echo "== NL.03: phiên tạm không được dùng điểm cuối khác (E-AU-08) =="
T2=$(tok "$(login '{"identifier":"20210002","password":"DuBien@12"}')")
check "tài khoản đã kích hoạt nhận phiên đầy đủ" 200 '"scope":"full"' "$(login '{"identifier":"20210002","password":"DuBien@12"}')"
npm run seed --silent > /dev/null 2>&1
TMP=$(tok "$(login '{"identifier":"20210002","password":"'"$PW"'"}')")
check "phiên tạm gọi PATCH /auth/password bị chặn" 403 '"code":"E-AU-08"' "$(patch auth/password "$TMP" '{"currentPassword":"'"$PW"'","newPassword":"'"$NEWPW"'","confirmPassword":"'"$NEWPW"'"}')"

echo "== CB.03..CB.05: kích hoạt thành công =="
r=$(post auth/activate "$TMP" '{"newPassword":"'"$NEWPW"'","confirmPassword":"'"$NEWPW"'"}')
check "câu thông báo đúng nguyên văn" 200 'Kích hoạt tài khoản và đổi mật khẩu thành công!' "$r"
check "nâng thành phiên đầy đủ"       200 '"scope":"full"'          "$r"
check "điều hướng SCR-02"             200 '"nextScreen":"SCR-02"'   "$r"
NEWTOK=$(tok "$r")
check "mã phiên MỚI dùng được"        200 '"scope":"full"'          "$(curl -s -w '\n%{http_code}' "$API/auth/me" -H "Authorization: Bearer $NEWTOK")"
check "mã phiên TẠM cũ mất hiệu lực"  401 '"code":"E-AU-02"'        "$(curl -s -w '\n%{http_code}' "$API/auth/me" -H "Authorization: Bearer $TMP")"
check "đăng nhập bằng mật khẩu MỚI"   200 '"nextScreen":"SCR-02"'   "$(login '{"identifier":"20210002","password":"'"$NEWPW"'"}')"
check "mật khẩu khởi tạo đã hết dùng" 401 '"code":"E-AU-01"'        "$(login '{"identifier":"20210002","password":"'"$PW"'"}')"

echo "== TD.01: tự đổi mật khẩu định kỳ (BR-10) =="
npm run seed --silent > /dev/null 2>&1
TOK_A=$(tok "$(login '{"identifier":"GV001","password":"'"$PW"'"}')")   # thiết bị A
TOK_B=$(tok "$(login '{"identifier":"GV001","password":"'"$PW"'"}')")   # thiết bị B
check "sai mật khẩu hiện tại (E-AU-04)" 400 '"code":"E-AU-04"' "$(patch auth/password "$TOK_B" '{"currentPassword":"SaiHoanToan@1","newPassword":"'"$NEWPW"'","confirmPassword":"'"$NEWPW"'"}')"
r=$(patch auth/password "$TOK_B" '{"currentPassword":"'"$PW"'","newPassword":"'"$NEWPW"'","confirmPassword":"'"$NEWPW"'"}')
check "đổi thành công"                  200 'Đổi mật khẩu cá nhân thành công!' "$r"
check "có thu hồi phiên thiết bị khác"  200 '"revokedOtherSessions":1'         "$r"
check "thiết bị vừa đổi GIỮ phiên"      200 '"role":"instructor"' "$(curl -s -w '\n%{http_code}' "$API/auth/me" -H "Authorization: Bearer $TOK_B")"
check "thiết bị khác bị ngắt NGAY"      401 '"code":"E-AU-02"'   "$(curl -s -w '\n%{http_code}' "$API/auth/me" -H "Authorization: Bearer $TOK_A")"

echo "== TD.02: hủy kích hoạt, giữ nguyên trạng thái Chờ kích hoạt =="
npm run seed --silent > /dev/null 2>&1
TMP=$(tok "$(login '{"identifier":"20210002","password":"'"$PW"'"}')")
check "đăng xuất khỏi phiên tạm" 204 '' "$(curl -s -w '\n%{http_code}' -X POST "$API/auth/logout" -H "Authorization: Bearer $TMP")"
check "vẫn là Chờ kích hoạt, mật khẩu khởi tạo còn dùng được" 200 '"mustChangePassword":true' "$(login '{"identifier":"20210002","password":"'"$PW"'"}')"

echo
echo "Đạt: $pass | Không đạt: $fail"
[ "$fail" -eq 0 ]
