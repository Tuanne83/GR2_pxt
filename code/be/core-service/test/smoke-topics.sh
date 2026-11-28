#!/bin/bash
# Thử toàn bộ nhánh của FC.LMSC.DMC (danh mục chương môn học).
#
# Chạy: npm run test:smoke:topics   (cần dịch vụ đang chạy ở cổng 3000)
#
# Khác hai bộ thử danh mục kia: tác nhân chính là GIẢNG VIÊN, không phải Quản
# trị viên. Phần đáng kiểm nhất là quyền sửa — nó hẹp hơn mọi vai trò đơn lẻ.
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
TOPICS="/academic/courses/$COURSE/topics"

echo "== CB.02: danh mục chương, gồm cả chương đang ẩn =="
r=$(get "$TOPICS" "$GV1")
check "lấy được danh mục"            200 '"courseCode":"IT3080"' "$r"
check "có chương C01"                200 '"code":"C01"' "$r"
check "CÓ cả chương đang ẩn"         200 '"status":"hidden"' "$r"
check "kèm mã giảng viên đã tạo"     200 '"createdByCode":"GV001"' "$r"
check "chưa đạt trần 50 chương"      200 '"atCapacity":false' "$r"
n=$(jq_py "$r" 'len(json.load(sys.stdin)["topics"])')
check "đúng 4 chương mẫu"            4 "" "$(printf '\n%s' "$n")"
order=$(jq_py "$r" '",".join(t["code"] for t in json.load(sys.stdin)["topics"])')
check "đúng thứ tự C01,C02,C03,C09"  "C01,C02,C03,C09" "" "$(printf '\n%s' "$order")"

echo "== BR.DMC.01: ai được SỬA, ai chỉ XEM =="
check "giảng viên đang dạy môn -> sửa được" 200 '"canEdit":true'  "$(get "$TOPICS" "$GV1")"
check "Quản trị viên -> CHỈ XEM"            200 '"canEdit":false' "$(get "$TOPICS" "$ADMIN")"
check "Sinh viên -> CHỈ XEM"                200 '"canEdit":false' "$(get "$TOPICS" "$SV")"
# NL.05: chỉ còn lớp Đã kết thúc thì cũng chỉ xem.
check "giảng viên chỉ còn lớp đã kết thúc -> chỉ xem" 200 '"canEdit":false' "$(get "$TOPICS" "$GV2")"

echo "== NL.01 / E-LM-12: không có quyền mà vẫn gửi yêu cầu sửa =="
check "Quản trị viên thêm chương" 403 '"code":"E-LM-12"' "$(post "$TOPICS" "$ADMIN" '{"code":"CX1","name":"Admin thêm"}')"
check "Sinh viên thêm chương"     403 '"code":"E-LM-12"' "$(post "$TOPICS" "$SV" '{"code":"CX2","name":"SV thêm"}')"
check "GV không dạy môn thêm"     403 '"code":"E-LM-12"' "$(post "$TOPICS" "$GV2" '{"code":"CX3","name":"GV khác thêm"}')"
C01=$(jq_py "$(get "$TOPICS" "$GV1")" 'next(t["id"] for t in json.load(sys.stdin)["topics"] if t["code"]=="C01")')
check "Quản trị viên sửa chương"  403 '"code":"E-LM-12"' "$(patch "/academic/topics/$C01" "$ADMIN" '{"name":"Admin sửa"}')"
check "Quản trị viên xóa chương"  403 '"code":"E-LM-12"' "$(delete "/academic/topics/$C01" "$ADMIN")"

echo "== CB.03 đến CB.06: thêm chương =="
r=$(post "$TOPICS" "$GV1" '{"code":"C04","name":"Tầng giao vận TCP và UDP"}')
check "thêm được chương"        201 'Đã thêm chương C04 vào danh mục môn IT3080' "$r"
check "vào cuối danh mục"       201 '"orderNo":5' "$r"
check "trạng thái Đang dùng"    201 '"status":"active"' "$r"
check "chưa ai tham chiếu"      201 '"referenceCount":0' "$r"
C04=$(jq_py "$r" 'json.load(sys.stdin)["topic"]["id"]')

echo "== NL.02 / E-LM-11: mã trùng và dữ liệu không hợp lệ =="
check "trùng mã trong cùng môn"      409 '"code":"E-LM-11"' "$(post "$TOPICS" "$GV1" '{"code":"C01","name":"Trùng mã"}')"
check "trùng dù khác hoa thường"     409 '"code":"E-LM-11"' "$(post "$TOPICS" "$GV1" '{"code":"c01","name":"Trùng mã"}')"
check "mã trống"                     400 '"code"' "$(post "$TOPICS" "$GV1" '{"code":"","name":"Mã trống"}')"
check "mã quá 10 ký tự"              400 '"code"' "$(post "$TOPICS" "$GV1" '{"code":"CHUONG12345","name":"Mã dài"}')"
check "tên trống"                    400 '"code"' "$(post "$TOPICS" "$GV1" '{"code":"C05","name":""}')"
check "tên quá 150 ký tự"            400 '"code"' "$(post "$TOPICS" "$GV1" '{"code":"C06","name":"'"$(printf 'x%.0s' {1..151})"'"}')"
check "mã 10 ký tự thì nhận"         201 '"code":"CHUONG1234"' "$(post "$TOPICS" "$GV1" '{"code":"CHUONG1234","name":"Mã vừa đủ dài"}')"
C10=$(jq_py "$(get "$TOPICS" "$GV1")" 'next(t["id"] for t in json.load(sys.stdin)["topics"] if t["code"]=="CHUONG1234")')

echo "== TD.01: sửa mã và tên chương =="
check "sửa tên"             200 '"name":"Tầng giao vận"' "$(patch "/academic/topics/$C04" "$GV1" '{"name":"Tầng giao vận"}')"
check "sửa mã"              200 '"code":"C04B"' "$(patch "/academic/topics/$C04" "$GV1" '{"code":"C04B"}')"
check "sửa mã thành trùng"  409 '"code":"E-LM-11"' "$(patch "/academic/topics/$C04" "$GV1" '{"code":"C02"}')"
check "không gửi gì để sửa" 409 '"code":"E-SYS-409"' "$(patch "/academic/topics/$C04" "$GV1" '{}')"
check "sửa chương không tồn tại" 404 '"code"' "$(patch "/academic/topics/00000000-0000-4000-8000-000000000000" "$GV1" '{"name":"X"}')"

echo "== TD.03: ẩn và hiện lại chương =="
check "ẩn được chương"        200 '"status":"hidden"' "$(post "/academic/topics/$C04/hide" "$GV1")"
check "ẩn lần hai bị chặn"    409 '"code":"E-SYS-409"' "$(post "/academic/topics/$C04/hide" "$GV1")"
check "hiện lại được"         200 '"status":"active"' "$(post "/academic/topics/$C04/show" "$GV1")"
check "hiện lại lần hai bị chặn" 409 '"code":"E-SYS-409"' "$(post "/academic/topics/$C04/show" "$GV1")"
check "Sinh viên không ẩn được"  403 '"code":"E-LM-12"' "$(post "/academic/topics/$C04/hide" "$SV")"

echo "== TD.02: sắp xếp lại thứ tự =="
ids=$(jq_py "$(get "$TOPICS" "$GV1")" 'json.dumps([t["id"] for t in json.load(sys.stdin)["topics"]])')
reversed_ids=$(printf '%s' "$ids" | python3 -c 'import json,sys;print(json.dumps(list(reversed(json.load(sys.stdin)))))')
r=$(post "$TOPICS/reorder" "$GV1" '{"topicIds":'"$reversed_ids"'}')
check "đảo được thứ tự"  200 '"orderNo":1' "$r"
new_order=$(jq_py "$r" '",".join(t["code"] for t in json.load(sys.stdin)["topics"])')
check "thứ tự đầu tiên giờ là CHUONG1234" "CHUONG1234,C04B,C09,C03,C02,C01" "" "$(printf '\n%s' "$new_order")"
check "thứ tự đánh liên tục từ 1" "$(printf '1,2,3,4,5,6')" "" "$(printf '\n%s' "$(jq_py "$r" '",".join(str(t["orderNo"]) for t in json.load(sys.stdin)["topics"])')")"

# Gửi danh sách thiếu/thừa thì phải từ chối CẢ LƯỢT — ghi một phần sẽ để lại
# thứ tự lẫn lộn mà không ai phát hiện.
partial=$(printf '%s' "$ids" | python3 -c 'import json,sys;print(json.dumps(json.load(sys.stdin)[:2]))')
check "gửi thiếu chương -> từ chối" 409 '"code":"E-SYS-409"' "$(post "$TOPICS/reorder" "$GV1" '{"topicIds":'"$partial"'}')"
dup=$(printf '%s' "$ids" | python3 -c 'import json,sys;a=json.load(sys.stdin);print(json.dumps([a[0]]*len(a)))')
check "gửi trùng mã -> từ chối"     409 '"code":"E-SYS-409"' "$(post "$TOPICS/reorder" "$GV1" '{"topicIds":'"$dup"'}')"
check "Sinh viên không sắp xếp được" 403 '"code":"E-LM-12"' "$(post "$TOPICS/reorder" "$SV" '{"topicIds":'"$ids"'}')"

echo "== TD.04 và NL.04: xóa chương, dồn lại thứ tự =="
before=$(jq_py "$(get "$TOPICS" "$GV1")" 'len(json.load(sys.stdin)["topics"])')
check "xóa được chương chưa dùng" 204 '' "$(delete "/academic/topics/$C10" "$GV1")"
r=$(get "$TOPICS" "$GV1")
after=$(jq_py "$r" 'len(json.load(sys.stdin)["topics"])')
check "danh mục giảm 1 chương" "$((before - 1))" "" "$(printf '\n%s' "$after")"
orders=$(jq_py "$r" '",".join(str(t["orderNo"]) for t in json.load(sys.stdin)["topics"])')
check "thứ tự dồn lại liên tục, không hở số" "1,2,3,4,5" "" "$(printf '\n%s' "$orders")"
check "xóa chương không tồn tại" 404 '"code"' "$(delete "/academic/topics/00000000-0000-4000-8000-000000000000" "$GV1")"

echo "== E-LM-03: chương đã được dùng thì chỉ ẩn, không xóa =="
# Gắn một tài liệu học phần vào chương C01 để nó có tham chiếu thật.
CLASS=$(jq_py "$(get '/academic/classes?keyword=IT3080-01' "$ADMIN")" 'json.load(sys.stdin)[0]["id"]')
GV1_ID=$(jq_py "$(get /academic/instructors "$ADMIN")" 'next(i["id"] for i in json.load(sys.stdin) if i["loginCode"]=="GV001")')
# Chèn thẳng bằng SQL vì `FC.LMSC.TLH` (kho tài liệu) chưa làm — chưa có điểm
# cuối nào tạo học liệu. Đây là cách duy nhất hiện có để dựng một tham chiếu
# THẬT tới chương, và không có tham chiếu thật thì nhánh E-LM-03 không kiểm được.
psql "${CORE_DATABASE_URL:-postgresql://gr2:gr2@localhost:5433/gr2_core}" -q -c \
  "insert into course_materials
     (id, class_id, topic_id, uploaded_by, title, file_name, storage_key, file_type,
      file_size_mb, has_text_layer, version_no, status)
   values
     (gen_random_uuid(), '$CLASS', '$C01', '$GV1_ID', 'Slide chương 1', 'slide-c01.pdf',
      'smoke/topics/slide-c01.pdf', 'pdf', 1.25, true, 1, 'active')
   on conflict (storage_key) do nothing" >/dev/null 2>&1
r=$(get "$TOPICS" "$GV1")
check "chương C01 giờ có tham chiếu" 200 '"referenceCount":1' "$r"
check "xóa chương đã dùng bị chặn"   409 '"code":"E-LM-03"' "$(delete "/academic/topics/$C01" "$GV1")"
check "nhưng ẩn được"                200 '"status":"hidden"' "$(post "/academic/topics/$C01/hide" "$GV1")"

echo
echo "Kết quả: $pass đúng, $fail sai"
[ "$fail" -eq 0 ]
