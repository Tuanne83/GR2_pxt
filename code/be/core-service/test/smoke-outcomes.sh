#!/bin/bash
# Thử FC.LMSC.CDR — chuẩn đầu ra môn học, PHẦN NHẬP TAY.
#
# Chạy: npm run test:smoke:outcomes   (cần dịch vụ đang chạy ở cổng 3000)
#
# Phạm vi: TD.06 (tự khai từng chuẩn), TD.01 (thêm), TD.02 (sửa), TD.03 (ẩn và
# hiện lại), NL.06 (chặn xóa khi đã có tham chiếu), NL.02 (dữ liệu không hợp lệ),
# NL.05 (quyền). Phần tải đề cương và bóc tách bằng AI thuộc nhịp sau nên KHÔNG
# có phép thử ở đây — đừng đọc bộ này thành "CDR đã xong".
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
jq_py() { printf '%s' "$1" | sed '$d' | python3 -c "import json,sys;print($2)"; }

ADMIN=$(token_of ADMIN01)
GV1=$(token_of GV001)   # đang phụ trách IT3080-01 (Đang hoạt động) -> ĐƯỢC sửa
GV2=$(token_of GV002)   # chỉ còn IT3080-02 (Đã kết thúc)           -> chỉ xem
SV=$(token_of 20236010)

COURSE=$(jq_py "$(get '/academic/courses?keyword=IT3080' "$ADMIN")" 'json.load(sys.stdin)[0]["id"]')
OUT="/academic/courses/$COURSE/outcomes"

echo "== CB.02: danh mục chuẩn đầu ra, trạng thái ban đầu =="
r=$(get "$OUT" "$GV1")
check "lấy được danh mục"          200 '"courseCode":"IT3080"' "$r"
check "kèm tên môn"                200 '"courseName":"Mạng máy tính"' "$r"
check "chưa có chuẩn nào"          0 "" "$(printf '\n%s' "$(jq_py "$r" 'len(json.load(sys.stdin)["outcomes"])')")"
check "chưa đạt trần 20 chuẩn"     200 '"atCapacity":false' "$r"
check "kèm ghi chú về phạm vi đếm tham chiếu" 200 'CSDL riêng của ba dịch vụ AI' "$r"

echo "== BR.CDR.01 / NL.05: ai được sửa, ai chỉ xem =="
check "giảng viên đang dạy môn -> sửa được"           200 '"canEdit":true'  "$(get "$OUT" "$GV1")"
check "giảng viên chỉ còn lớp đã kết thúc -> chỉ xem" 200 '"canEdit":false' "$(get "$OUT" "$GV2")"
check "Quản trị viên -> CHỈ XEM"                      200 '"canEdit":false' "$(get "$OUT" "$ADMIN")"
check "Sinh viên -> CHỈ XEM"                          200 '"canEdit":false' "$(get "$OUT" "$SV")"

echo "== NL.05 / E-LM-12: không có quyền mà vẫn gửi yêu cầu sửa =="
BODY1='{"code":"CLO1","statementVi":"Giải thích được nguyên lý hoạt động của các tầng trong mô hình OSI.","contributionLevel":"I","bloomLevel":"understand"}'
check "Quản trị viên thêm chuẩn" 403 '"code":"E-LM-12"' "$(post "$OUT" "$ADMIN" "$BODY1")"
check "Sinh viên thêm chuẩn"     403 '"code":"E-LM-12"' "$(post "$OUT" "$SV" "$BODY1")"
check "GV không dạy môn thêm"    403 '"code":"E-LM-12"' "$(post "$OUT" "$GV2" "$BODY1")"

echo "== TD.06, TD.01: tự khai chuẩn bằng tay =="
r=$(post "$OUT" "$GV1" "$BODY1")
check "thêm được chuẩn"             201 'Đã thêm chuẩn đầu ra CLO1 vào môn IT3080.' "$r"
check "vào cuối danh mục"           201 '"orderNo":1' "$r"
check "có hiệu lực NGAY (Đang dùng)" 201 '"status":"active"' "$r"
check "đánh dấu có sửa tay"         201 '"isManual":true' "$r"
check "chưa ai tham chiếu"          201 '"referenceCount":0' "$r"
check "ghi nhận người tạo"          201 '"createdByCode":"GV001"' "$r"
check "mức độ đóng góp I"           201 '"contributionLevel":"I"' "$r"
check "mức Bloom Thông hiểu"        201 '"bloomLevel":"understand"' "$r"
CLO1=$(jq_py "$r" 'json.load(sys.stdin)["outcome"]["id"]')

r=$(post "$OUT" "$GV1" '{"code":"CLO2","statementVi":"Phân tích được quá trình định tuyến của một gói tin IP qua nhiều mạng.","statementEn":"Analyse the routing process of an IP packet across multiple networks.","linkedPlo":"PLO 01, PLO 02","contributionLevel":"R","bloomLevel":"apply"}')
check "nhận phát biểu song ngữ"  201 '"statementEn":"Analyse the routing process' "$r"
check "nhận liên kết PLO"        201 '"linkedPlo":"PLO 01, PLO 02"' "$r"
check "mức độ đóng góp R"        201 '"contributionLevel":"R"' "$r"
check "thứ tự tiếp theo là 2"    201 '"orderNo":2' "$r"
CLO2=$(jq_py "$r" 'json.load(sys.stdin)["outcome"]["id"]')

echo "== NL.02 / E-LM-14: mã trùng và dữ liệu không hợp lệ =="
check "trùng mã trong cùng môn"   409 '"code":"E-LM-14"' "$(post "$OUT" "$GV1" "$BODY1")"
check "trùng dù khác hoa thường"  409 '"code":"E-LM-14"' \
  "$(post "$OUT" "$GV1" '{"code":"clo1","statementVi":"Trùng mã khác hoa thường.","contributionLevel":"I","bloomLevel":"understand"}')"
check "mã quá 10 ký tự"           400 '"code"' \
  "$(post "$OUT" "$GV1" '{"code":"CLO1234567890","statementVi":"Mã quá dài.","contributionLevel":"I","bloomLevel":"understand"}')"
check "mã trống"                  400 '"code"' \
  "$(post "$OUT" "$GV1" '{"code":"","statementVi":"Mã trống.","contributionLevel":"I","bloomLevel":"understand"}')"
check "phát biểu tiếng Việt trống" 400 '"code"' \
  "$(post "$OUT" "$GV1" '{"code":"CLO9","statementVi":"","contributionLevel":"I","bloomLevel":"understand"}')"
check "phát biểu quá 500 ký tự"   400 '"code"' \
  "$(post "$OUT" "$GV1" '{"code":"CLO9","statementVi":"'"$(printf 'x%.0s' {1..501})"'","contributionLevel":"I","bloomLevel":"understand"}')"
check "mức độ đóng góp ngoài I/R/M" 400 '"code"' \
  "$(post "$OUT" "$GV1" '{"code":"CLO9","statementVi":"Mức đóng góp sai.","contributionLevel":"X","bloomLevel":"understand"}')"
check "thiếu mức Bloom"           400 '"code"' \
  "$(post "$OUT" "$GV1" '{"code":"CLO9","statementVi":"Thiếu mức Bloom.","contributionLevel":"I"}')"
check "mức Bloom ngoài thang"     400 '"code"' \
  "$(post "$OUT" "$GV1" '{"code":"CLO9","statementVi":"Mức Bloom sai.","contributionLevel":"I","bloomLevel":"evaluate"}')"
check "mã 10 ký tự thì nhận"      201 '"code":"CLO1234567"' \
  "$(post "$OUT" "$GV1" '{"code":"CLO1234567","statementVi":"Mã vừa đủ dài.","contributionLevel":"M","bloomLevel":"recognize"}')"
CLO_LONG=$(jq_py "$(get "$OUT" "$GV1")" 'next(o["id"] for o in json.load(sys.stdin)["outcomes"] if o["code"]=="CLO1234567")')

echo "== BR.CDR.03 / E-LM-14: trần 20 chuẩn mỗi môn =="
# Đang có 3 chuẩn; thêm tới 20 rồi thử chuẩn thứ 21.
for i in $(seq 4 20); do
  post "$OUT" "$GV1" '{"code":"CLOX'"$i"'","statementVi":"Chuẩn đầu ra thứ '"$i"' dùng để kiểm trần số lượng.","contributionLevel":"I","bloomLevel":"recognize"}' > /dev/null
done
r=$(get "$OUT" "$GV1")
check "đã đủ 20 chuẩn"       20 "" "$(printf '\n%s' "$(jq_py "$r" 'len(json.load(sys.stdin)["outcomes"])')")"
check "báo đã đạt trần"      200 '"atCapacity":true' "$r"
check "chuẩn thứ 21 bị chặn" 409 '"code":"E-LM-14"' \
  "$(post "$OUT" "$GV1" '{"code":"CLO21","statementVi":"Chuẩn vượt trần.","contributionLevel":"I","bloomLevel":"recognize"}')"

echo "== TD.02: sửa nội dung, mức độ đóng góp và mức Bloom =="
check "sửa phát biểu"         200 '"statementVi":"Trình bày được bảy tầng của mô hình OSI."' \
  "$(patch "/academic/outcomes/$CLO1" "$GV1" '{"statementVi":"Trình bày được bảy tầng của mô hình OSI."}')"
check "sửa mức độ đóng góp"   200 '"contributionLevel":"M"' "$(patch "/academic/outcomes/$CLO1" "$GV1" '{"contributionLevel":"M"}')"
check "sửa mức Bloom"         200 '"bloomLevel":"apply"' "$(patch "/academic/outcomes/$CLO1" "$GV1" '{"bloomLevel":"apply"}')"
check "sửa mã chuẩn"          200 '"code":"CLO1B"' "$(patch "/academic/outcomes/$CLO1" "$GV1" '{"code":"CLO1B"}')"
check "sửa mã thành trùng"    409 '"code":"E-LM-14"' "$(patch "/academic/outcomes/$CLO1" "$GV1" '{"code":"CLO2"}')"
check "bỏ liên kết PLO"       200 '"linkedPlo":null' "$(patch "/academic/outcomes/$CLO2" "$GV1" '{"linkedPlo":""}')"
check "bỏ phát biểu tiếng Anh" 200 '"statementEn":null' "$(patch "/academic/outcomes/$CLO2" "$GV1" '{"statementEn":""}')"
check "không gửi gì để sửa"   409 '"code":"E-SYS-409"' "$(patch "/academic/outcomes/$CLO1" "$GV1" '{}')"
check "sửa chuẩn không tồn tại" 404 '"code"' "$(patch '/academic/outcomes/00000000-0000-4000-8000-000000000000' "$GV1" '{"statementVi":"X"}')"
check "sinh viên không sửa được" 403 '"code":"E-LM-12"' "$(patch "/academic/outcomes/$CLO1" "$SV" '{"statementVi":"SV sửa."}')"

echo "== TD.03: ẩn và hiện lại chuẩn =="
check "ẩn được chuẩn"          200 '"status":"hidden"' "$(post "/academic/outcomes/$CLO_LONG/hide" "$GV1")"
check "câu thông báo nhắc giữ nhãn" 200 'vẫn giữ nguyên nhãn chuẩn' "$(post "/academic/outcomes/$CLO2/hide" "$GV1")"
check "ẩn lần hai bị chặn"     409 '"code":"E-SYS-409"' "$(post "/academic/outcomes/$CLO_LONG/hide" "$GV1")"
check "hiện lại được"          200 '"status":"active"' "$(post "/academic/outcomes/$CLO2/show" "$GV1")"
check "hiện lại lần hai bị chặn" 409 '"code":"E-SYS-409"' "$(post "/academic/outcomes/$CLO2/show" "$GV1")"
check "chuẩn ẩn VẪN hiện trong danh mục (giao diện làm mờ)" 200 '"status":"hidden"' "$(get "$OUT" "$GV1")"
check "chuẩn ẩn VẪN tính vào trần" 200 '"atCapacity":true' "$(get "$OUT" "$GV1")"
check "sinh viên không ẩn được" 403 '"code":"E-LM-12"' "$(post "/academic/outcomes/$CLO1/hide" "$SV")"

echo "== TD.04 của DMC và NL.06: xóa chuẩn, dồn lại thứ tự =="
before=$(jq_py "$(get "$OUT" "$GV1")" 'len(json.load(sys.stdin)["outcomes"])')
check "xóa được chuẩn chưa ai dùng" 204 '' "$(delete "/academic/outcomes/$CLO_LONG" "$GV1")"
r=$(get "$OUT" "$GV1")
check "danh mục giảm 1 chuẩn" "$((before - 1))" "" "$(printf '\n%s' "$(jq_py "$r" 'len(json.load(sys.stdin)["outcomes"])')")"
orders=$(jq_py "$r" '",".join(str(o["orderNo"]) for o in json.load(sys.stdin)["outcomes"])')
# `seq -s,` của BSD (macOS) để lại dấu phẩy ở cuối nên không dùng được làm giá
# trị mong đợi — dựng bằng python cho giống hệt chuỗi mà máy chủ trả về.
expected_orders=$(python3 -c "print(','.join(str(i) for i in range(1, $before)))")
check "thứ tự dồn lại liên tục từ 1" "$expected_orders" "" "$(printf '\n%s' "$orders")"
check "xóa chuẩn không tồn tại" 404 '"code"' "$(delete '/academic/outcomes/00000000-0000-4000-8000-000000000000' "$GV1")"
check "sinh viên không xóa được" 403 '"code":"E-LM-12"' "$(delete "/academic/outcomes/$CLO1" "$SV")"

echo "== NL.06 / E-LM-03: chuẩn đã được tham chiếu thì chỉ ẩn, không xóa =="
# Gắn chuẩn CLO2 vào một chương để nó có tham chiếu THẬT. Chèn bằng SQL vì bảng
# ánh xạ chương-sang-chuẩn do luồng bóc tách đề cương ghi (nhịp sau), chưa có
# điểm cuối nào tạo được dòng này — và không có tham chiếu thật thì nhánh
# E-LM-03 không kiểm được.
TOPIC=$(jq_py "$(get "/academic/courses/$COURSE/topics" "$GV1")" 'next(t["id"] for t in json.load(sys.stdin)["topics"] if t["code"]=="C01")')
psql "${CORE_DATABASE_URL:-postgresql://gr2:gr2@localhost:5433/gr2_core}" -q -c \
  "insert into topic_outcomes (id, topic_id, outcome_id, is_manual)
   values (gen_random_uuid(), '$TOPIC', '$CLO2', true)" >/dev/null 2>&1

r=$(get "$OUT" "$GV1")
check "CLO2 giờ có 1 tham chiếu" 200 '"referenceCount":1' "$r"
check "xóa chuẩn đã dùng bị chặn" 409 '"code":"E-LM-03"' "$(delete "/academic/outcomes/$CLO2" "$GV1")"
check "nhưng ẩn được"             200 '"status":"hidden"' "$(post "/academic/outcomes/$CLO2/hide" "$GV1")"
check "sửa phát biểu vẫn được (BR.CDR.04 giữ nhãn)" 200 '"statementVi":"Phát biểu đã sửa, nhãn chuẩn không mất."' \
  "$(patch "/academic/outcomes/$CLO2" "$GV1" '{"statementVi":"Phát biểu đã sửa, nhãn chuẩn không mất."}')"
check "tham chiếu còn nguyên sau khi sửa" 200 '"referenceCount":1' "$(get "$OUT" "$GV1")"

echo
echo "Kết quả: $pass đúng, $fail sai"
[ "$fail" -eq 0 ]
