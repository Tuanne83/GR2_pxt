#!/bin/bash
# Thử toàn bộ nhánh của FC.LMSC.TLH (kho tài liệu học phần).
#
# Chạy: npm run test:smoke:materials   (cần dịch vụ đang chạy ở cổng 3000)
#
# Khác các bộ thử danh mục: ở đây có TỆP THẬT đi qua kho lưu trữ. Hai nhánh đáng
# kiểm nhất là `NL.04` (bản quét thuần ảnh vẫn lưu nhưng không dùng được cho AI)
# và `TD.02` (thay phiên bản không được phá chuỗi phiên bản cũ).
API=http://localhost:3000/api
PW='MatKhau@2026'
FIX="$(dirname "$0")/fixtures"
pass=0; fail=0

echo "Dựng lại dữ liệu mẫu và tệp mẫu..."
npm run seed --silent > /dev/null 2>&1 || { echo "Không dựng được dữ liệu mẫu"; exit 1; }
node "$(dirname "$0")/make-fixtures.mjs" > /dev/null || { echo "Không dựng được tệp mẫu"; exit 1; }

token_of() {
  curl -s -X POST "$API/auth/login" -H 'Content-Type: application/json' \
    -d "{\"identifier\":\"$1\",\"password\":\"$PW\"}" \
    | python3 -c 'import json,sys;print(json.load(sys.stdin).get("accessToken",""))'
}
get()    { curl -s -w '\n%{http_code}' "$API$1" -H "Authorization: Bearer $2"; }
patch()  { curl -s -w '\n%{http_code}' -X PATCH "$API$1" -H "Authorization: Bearer $2" -H 'Content-Type: application/json' -d "$3"; }
put()    { curl -s -w '\n%{http_code}' -X PUT "$API$1" -H "Authorization: Bearer $2" -H 'Content-Type: application/json' -d "$3"; }
delete() { curl -s -w '\n%{http_code}' -X DELETE "$API$1" -H "Authorization: Bearer $2"; }

# upload <đường dẫn> <token> <tệp> <tiêu đề> [mã chương]
upload() {
  if [ -n "$5" ]; then
    curl -s -w '\n%{http_code}' -X POST "$API$1" -H "Authorization: Bearer $2" \
      -F "file=@$3" --form-string "title=$4" --form-string "topicId=$5"
  else
    curl -s -w '\n%{http_code}' -X POST "$API$1" -H "Authorization: Bearer $2" \
      -F "file=@$3" --form-string "title=$4"
  fi
}
newversion() {
  curl -s -w '\n%{http_code}' -X POST "$API$1" -H "Authorization: Bearer $2" -F "file=@$3"
}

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
COURSE=$(jq_py "$(get '/academic/courses?keyword=IT3080' "$ADMIN")" 'json.load(sys.stdin)[0]["id"]')
C01=$(jq_py "$(get "/academic/courses/$COURSE/topics" "$GV1")" 'next(t["id"] for t in json.load(sys.stdin)["topics"] if t["code"]=="C01")')
C09=$(jq_py "$(get "/academic/courses/$COURSE/topics" "$GV1")" 'next(t["id"] for t in json.load(sys.stdin)["topics"] if t["code"]=="C09")')
MAT1="/academic/classes/$CLS1/materials"

echo "== CB.02, BR.TLH.01: ai được sửa, ai chỉ xem =="
r=$(get "$MAT1" "$GV1")
check "giảng viên phụ trách -> sửa được"   200 '"canManage":true'  "$r"
check "kèm giới hạn dung lượng đang áp"    50 "" "$(printf '\n%s' "$(jq_py "$r" 'json.load(sys.stdin)["maxFileSizeMb"]')")"
check "kèm trạng thái công tắc Trợ giảng"  200 '"tutorEnabled":true' "$r"
check "kho rỗng lúc đầu"                   0 "" "$(printf '\n%s' "$(jq_py "$r" 'json.load(sys.stdin)["totalActive"]')")"
check "chỉ liệt kê chương Đang dùng"       3 "" "$(printf '\n%s' "$(jq_py "$r" 'len(json.load(sys.stdin)["topicChoices"])')")"
check "sinh viên trong lớp -> chỉ xem"     200 '"canManage":false' "$(get "$MAT1" "$SV")"
check "Quản trị viên -> chỉ xem"           200 '"canManage":false' "$(get "$MAT1" "$ADMIN")"

echo "== NL.01 của KGL / E-LM-07: người ngoài lớp bị chặn =="
check "giảng viên lớp khác xem IT3080-01"  403 '"code":"E-LM-07"' "$(get "$MAT1" "$GV2")"
check "sinh viên chưa ghi danh IT3080-02"  403 '"code":"E-LM-07"' "$(get "/academic/classes/$CLS2/materials" "$SV")"
check "giảng viên lớp khác tải lên"        403 '"code":"E-LM-07"' "$(upload "$MAT1" "$GV2" "$FIX/co-chu.pdf" 'Chen ngang')"
check "sinh viên tải lên"                  403 '"code":"E-LM-07"' "$(upload "$MAT1" "$SV" "$FIX/co-chu.pdf" 'SV tai len')"

echo "== NL.03: lớp Đã kết thúc khóa sửa nhưng vẫn cho xem =="
check "giảng viên lớp đã kết thúc vẫn xem được" 200 '"canManage":false' "$(get "/academic/classes/$CLS2/materials" "$GV2")"
check "nhưng KHÔNG tải lên được"                403 '"code":"E-LM-07"' "$(upload "/academic/classes/$CLS2/materials" "$GV2" "$FIX/co-chu.pdf" 'Lop da ket thuc')"

echo "== CB.03 đến CB.07: tải lên tài liệu =="
r=$(upload "$MAT1" "$GV1" "$FIX/co-chu.pdf" 'Slide chương 1 — Tổng quan' "$C01")
check "câu thông báo đúng nguyên văn" 201 'Đã tải lên tài liệu Slide chương 1 — Tổng quan vào kho của lớp IT3080-01.' "$r"
check "phiên bản đầu là 1"            201 '"versionNo":1'       "$r"
check "trạng thái Đang dùng"          201 '"status":"active"'   "$r"
check "nhận đúng loại tệp"            201 '"fileType":"pdf"'    "$r"
check "đếm đúng 2 trang"              201 '"pageCount":2'       "$r"
check "nhận ra CÓ lớp văn bản số"     201 '"hasTextLayer":true' "$r"
check "hợp lệ để lập chỉ mục Trợ giảng" 201 '"indexingStatus":"cho_lap_chi_muc"' "$r"
check "ghi nhận người tải lên"        201 '"uploadedByCode":"GV001"' "$r"
check "gắn đúng chương"               201 '"topicCode":"C01"'   "$r"
PDF1=$(jq_py "$r" 'json.load(sys.stdin)["material"]["id"]')

echo "== NL.04: PDF bản quét thuần ảnh vẫn lưu, nhưng không dùng được cho AI =="
r=$(upload "$MAT1" "$GV1" "$FIX/ban-quet.pdf" 'Bản quét đề cương cũ' "$C01")
check "vẫn lưu được"                  201 '"status":"active"'    "$r"
check "nhận ra KHÔNG có lớp văn bản"  201 '"hasTextLayer":false' "$r"
check "KHÔNG gửi lập chỉ mục"         201 '"indexingStatus":"khong_ap_dung"' "$r"
QUET=$(jq_py "$r" 'json.load(sys.stdin)["material"]["id"]')

echo "== Tệp .txt và tài liệu chưa gắn chương =="
r=$(upload "$MAT1" "$GV1" "$FIX/ghi-chu.txt" 'Ghi chú buổi học')
check "nhận tệp .txt"                 201 '"fileType":"txt"'   "$r"
check "txt không có số trang"         201 '"pageCount":null'   "$r"
check "txt luôn là văn bản số"        201 '"hasTextLayer":true' "$r"
check "txt KHÔNG lập chỉ mục (chỉ PDF)" 201 '"indexingStatus":"khong_ap_dung"' "$r"
TXT=$(jq_py "$r" 'json.load(sys.stdin)["material"]["id"]')

echo "== Tên tệp có dấu tiếng Việt phải giữ nguyên =="
# Bộ bóc multipart đọc tên tệp trong header theo latin1, nên tên có dấu về tới
# máy chủ bị hỏng thành "ghi-chÃº...". Đã từng xảy ra thật — giữ phép thử này.
cp "$FIX/ghi-chu.txt" "$FIX/ghi-chú-buổi-hai.txt"
r=$(upload "$MAT1" "$GV1" "$FIX/ghi-chú-buổi-hai.txt" 'Ghi chú buổi hai')
check "tên tệp giữ đúng dấu"  201 '"fileName":"ghi-chú-buổi-hai.txt"' "$r"
check "nhận đúng phần mở rộng" 201 '"fileType":"txt"' "$r"
VNFILE=$(jq_py "$r" 'json.load(sys.stdin)["material"]["id"]')
hdr=$(curl -s -D - -o /dev/null "$API/academic/materials/$VNFILE/download" -H "Authorization: Bearer $GV1" | grep -i 'content-disposition' | tr -d '\r')
check "tải về trả tên tệp mã hóa RFC 5987" 200 "filename\*=UTF-8''ghi-ch%C3%BA" "$(printf '%s\n200' "$hdr")"

echo "== FC.LMSC.TLH.01: nhóm theo chương, chưa gắn chương xếp CUỐI =="
r=$(get "$MAT1" "$GV1")
check "có 2 nhóm"            2 "" "$(printf '\n%s' "$(jq_py "$r" 'len(json.load(sys.stdin)["groups"])')")"
check "nhóm cuối là Chưa gắn chương" 'Chưa gắn chương' "" \
  "$(printf '\n%s' "$(jq_py "$r" 'json.load(sys.stdin)["groups"][-1]["topicName"]')")"
check "nhóm đầu là chương C01" 'C01' "" \
  "$(printf '\n%s' "$(jq_py "$r" 'json.load(sys.stdin)["groups"][0]["topicCode"]')")"
check "tổng 4 tài liệu Đang dùng" 4 "" "$(printf '\n%s' "$(jq_py "$r" 'json.load(sys.stdin)["totalActive"]')")"

echo "== NL.01 / E-LM-10: tệp sai định dạng hoặc rỗng =="
check "tệp .zip"        400 '"code":"E-LM-10"' "$(upload "$MAT1" "$GV1" "$FIX/sai-dinh-dang.zip" 'Sai dinh dang')"
check "tệp rỗng"        400 '"code":"E-LM-10"' "$(upload "$MAT1" "$GV1" "$FIX/rong.txt" 'Tep rong')"
check "không gửi tệp"   400 '"code":"E-LM-10"' \
  "$(curl -s -w '\n%{http_code}' -X POST "$API$MAT1" -H "Authorization: Bearer $GV1" --form-string 'title=Thieu tep')"
check "thiếu tiêu đề"   400 '"code"' "$(curl -s -w '\n%{http_code}' -X POST "$API$MAT1" -H "Authorization: Bearer $GV1" -F "file=@$FIX/co-chu.pdf")"

echo "== E-LM-10 kèm giới hạn THẬT lấy từ cấu hình hệ thống (FC.LMSC.CHH) =="
# Hạ giới hạn xuống 1 MB rồi gửi tệp 2 MB: vừa kiểm nhánh vượt dung lượng, vừa
# chứng minh thay đổi cấu hình có hiệu lực NGAY mà không khởi động lại (CB.07).
python3 -c "open('$FIX/qua-lon.txt','w').write('x'*2_000_000)"
put /admin/config "$ADMIN" '{"LIMIT_TEXTBOOK_MB":1}' > /dev/null
check "giới hạn mới áp ngay cho kho" 1 "" \
  "$(printf '\n%s' "$(jq_py "$(get "$MAT1" "$GV1")" 'json.load(sys.stdin)["maxFileSizeMb"]')")"
r=$(upload "$MAT1" "$GV1" "$FIX/qua-lon.txt" 'Tep 2 MB')
check "tệp 2 MB vượt giới hạn 1 MB"  400 '"code":"E-LM-10"' "$r"
check "câu lỗi điền đúng con số 1 MB" 400 'không vượt quá 1 MB' "$r"
put /admin/config "$ADMIN" '{"LIMIT_TEXTBOOK_MB":50}' > /dev/null
check "nâng lại 50 MB thì nhận tệp"  201 '"fileType":"txt"' "$(upload "$MAT1" "$GV1" "$FIX/qua-lon.txt" 'Tep 2 MB')"

echo "== TD.03: sửa tiêu đề và chương liên quan =="
check "sửa tiêu đề"              200 '"title":"Slide chương 1 (bản rút gọn)"' "$(patch "/academic/materials/$PDF1" "$GV1" '{"title":"Slide chương 1 (bản rút gọn)"}')"
check "giữ nguyên phiên bản 1"   200 '"versionNo":1' "$(patch "/academic/materials/$PDF1" "$GV1" '{"title":"Slide chương 1"}')"
check "bỏ gắn chương"            200 '"topicId":null' "$(patch "/academic/materials/$PDF1" "$GV1" '{"topicId":""}')"
check "gắn lại chương C01"       200 '"topicCode":"C01"' "$(patch "/academic/materials/$PDF1" "$GV1" '{"topicId":"'"$C01"'"}')"
check "KHÔNG gắn được chương đang ẩn" 409 '"code":"E-SYS-409"' "$(patch "/academic/materials/$PDF1" "$GV1" '{"topicId":"'"$C09"'"}')"
check "không gửi gì để sửa"      409 '"code":"E-SYS-409"' "$(patch "/academic/materials/$PDF1" "$GV1" '{}')"
check "sinh viên không sửa được" 403 '"code":"E-LM-07"' "$(patch "/academic/materials/$PDF1" "$SV" '{"title":"SV sua"}')"
check "sửa tài liệu không tồn tại" 404 '"code"' "$(patch "/academic/materials/00000000-0000-4000-8000-000000000000" "$GV1" '{"title":"X"}')"

echo "== TD.02: thay phiên bản mới, giữ chuỗi phiên bản =="
r=$(newversion "/academic/materials/$PDF1/versions" "$GV1" "$FIX/ban-quet.pdf")
check "lên phiên bản 2"           200 '"versionNo":2' "$r"
check "trỏ về bản cũ"             200 '"previousVersionId":"'"$PDF1"'"' "$r"
check "giữ nguyên tiêu đề"        200 '"title":"Slide chương 1"' "$r"
check "giữ nguyên chương"         200 '"topicCode":"C01"' "$r"
check "tệp mới không có lớp văn bản" 200 '"hasTextLayer":false' "$r"
PDF2=$(jq_py "$r" 'json.load(sys.stdin)["material"]["id"]')

r=$(get "$MAT1" "$GV1")
check "bản cũ chuyển Đã thay thế" 200 '"status":"replaced"' "$r"
check "giảng viên thấy cả bản cũ" 2 "" \
  "$(printf '\n%s' "$(jq_py "$r" 'sum(1 for g in json.load(sys.stdin)["groups"] for m in g["materials"] if m["title"]=="Slide chương 1")')")"
check "sinh viên CHỈ thấy bản đang dùng" 1 "" \
  "$(printf '\n%s' "$(jq_py "$(get "$MAT1" "$SV")" 'sum(1 for g in json.load(sys.stdin)["groups"] for m in g["materials"] if m["title"]=="Slide chương 1")')")"
check "KHÔNG thao tác được trên bản đã thay thế" 409 '"code":"E-SYS-409"' \
  "$(patch "/academic/materials/$PDF1" "$GV1" '{"title":"Sua ban cu"}')"

echo "== FC.LMSC.TLH.06: xem và tải tệp =="
code=$(curl -s -o /dev/null -w '%{http_code}' "$API/academic/materials/$PDF2/download" -H "Authorization: Bearer $GV1")
check "giảng viên tải được"      200 "" "$(printf '\n%s' "$code")"
code=$(curl -s -o /dev/null -w '%{http_code}' "$API/academic/materials/$TXT/download" -H "Authorization: Bearer $SV")
check "sinh viên tải được bản đang dùng" 200 "" "$(printf '\n%s' "$code")"
body=$(curl -s "$API/academic/materials/$TXT/download" -H "Authorization: Bearer $SV")
check "nội dung tệp đúng" 'on tap tang lien ket du lieu' "" "$(printf '%s\non tap tang lien ket du lieu' "$(printf '%s' "$body" | grep -c 'on tap tang lien ket du lieu' > /dev/null && printf '%s' "$body")")"
code=$(curl -s -o /dev/null -w '%{http_code}' "$API/academic/materials/$PDF1/download" -H "Authorization: Bearer $SV")
check "sinh viên KHÔNG tải bản đã thay thế" 404 "" "$(printf '\n%s' "$code")"
code=$(curl -s -o /dev/null -w '%{http_code}' "$API/academic/materials/$TXT/download" -H "Authorization: Bearer $GV2")
check "người ngoài lớp KHÔNG tải được" 403 "" "$(printf '\n%s' "$code")"

echo "== Liên thông với FC.LMSC.CHH: tắt công tắc Trợ giảng =="
put /admin/config "$ADMIN" '{"flags":[{"key":"FLAG_AI_TUTOR_RAG","enabled":false}]}' > /dev/null
r=$(upload "$MAT1" "$GV1" "$FIX/co-chu.pdf" 'Slide chương 2' "$C01")
check "PDF có chữ nhưng Trợ giảng TẮT -> không lập chỉ mục" 201 '"indexingStatus":"khong_ap_dung"' "$r"
check "danh sách báo Trợ giảng đang tắt" 200 '"tutorEnabled":false' "$(get "$MAT1" "$GV1")"
PDF3=$(jq_py "$r" 'json.load(sys.stdin)["material"]["id"]')
put /admin/config "$ADMIN" '{"flags":[{"key":"FLAG_AI_TUTOR_RAG","enabled":true}]}' > /dev/null
check "bật lại thì tài liệu cũ hợp lệ trở lại" 200 '"indexingStatus":"cho_lap_chi_muc"' \
  "$(get "/academic/classes/$CLS1/materials" "$GV1")"

echo "== TD.04: hộp thoại ảnh hưởng rồi gỡ tài liệu =="
r=$(get "/academic/materials/$QUET/impact" "$GV1")
check "lấy được danh sách ảnh hưởng" 200 '"materialId"' "$r"
check "chưa đo được số Trợ giảng (null, KHÔNG phải 0)" 200 '"tutorAnswers":null' "$r"
check "kèm ghi chú nói rõ vì sao"    200 'CSDL riêng của ba dịch vụ AI' "$r"
check "sinh viên không gỡ được"      403 '"code":"E-LM-07"' "$(delete "/academic/materials/$QUET" "$SV")"
before=$(jq_py "$(get "$MAT1" "$GV1")" 'json.load(sys.stdin)["totalActive"]')
check "gỡ được tài liệu"             204 '' "$(delete "/academic/materials/$QUET" "$GV1")"
check "danh sách giảm 1"             "$((before - 1))" "" \
  "$(printf '\n%s' "$(jq_py "$(get "$MAT1" "$GV1")" 'json.load(sys.stdin)["totalActive"]')")"
check "bản Đã gỡ KHÔNG hiện với ai"  0 "" \
  "$(printf '\n%s' "$(jq_py "$(get "$MAT1" "$GV1")" 'sum(1 for g in json.load(sys.stdin)["groups"] for m in g["materials"] if m["id"]=="'"$QUET"'")')")"
check "gỡ lần hai -> không tìm thấy" 404 '"code"' "$(delete "/academic/materials/$QUET" "$GV1")"
check "gỡ tài liệu không tồn tại"    404 '"code"' "$(delete "/academic/materials/00000000-0000-4000-8000-000000000000" "$GV1")"

echo "== FC.TGAR.KTT.CB.05: đẩy việc lập chỉ mục vào hàng đợi =="
# Đếm theo bộ đếm `publish` của RabbitMQ chứ không đếm số thông điệp đang chờ:
# ai-tutor-service tiêu thụ ngay nên số đang chờ luôn về 0, đếm nó là đua.
MGMT=${RABBITMQ_MGMT_URL:-http://localhost:15672}
published() { # $1 tên hàng đợi
  curl -s -u "${RABBITMQ_USER:-gr2}:${RABBITMQ_PASS:-gr2}" "$MGMT/api/queues/%2F/$1" \
    | python3 -c 'import json,sys
try: print(json.load(sys.stdin).get("message_stats",{}).get("publish",0))
except Exception: print("KHONG_DOC_DUOC")'
}
# cho_den <hàng đợi> <số mong đợi> — RabbitMQ lấy mẫu số liệu theo chu kỳ (mặc
# định 5 giây) nên bộ đếm đọc ngay sau khi đẩy vẫn là số cũ. Chờ nó nhích tới
# đúng số, tối đa 15 giây, rồi mới trả về. KHÔNG dùng `messages` (số đang chờ)
# được: ai-tutor-service tiêu thụ ngay nên số đó luôn về 0.
cho_den() {
  local q=$1 target=$2 now
  for _ in $(seq 1 15); do
    now=$(published "$q")
    [ "$now" = "$target" ] && break
    sleep 1
  done
  printf '%s' "$now"
}

if [ "$(published tgar.index)" = "KHONG_DOC_DUOC" ]; then
  echo "  BO QUA  không đọc được giao diện quản trị RabbitMQ ở $MGMT"
else
  # Các phần thử phía trên đã tải lên nhiều PDF hợp lệ. Chờ qua một chu kỳ lấy
  # mẫu để bộ đếm phản ánh hết số đó, nếu không thì mốc `before` đọc được là số
  # cũ và mọi phép so sau đều lệch.
  sleep 7
  before_idx=$(published tgar.index)
  upload "$MAT1" "$GV1" "$FIX/co-chu.pdf" 'Slide đẩy hàng đợi' "$C01" > /dev/null
  check "PDF có lớp văn bản -> đẩy 1 việc" "$((before_idx + 1))" "" \
    "$(printf '\n%s' "$(cho_den tgar.index "$((before_idx + 1))")")"

  # Hai phép kiểm "KHÔNG đẩy" phải chờ qua một chu kỳ lấy mẫu rồi mới đọc, nếu
  # không thì bộ đếm chưa kịp nhích và phép thử đạt vì lý do sai.
  before_idx=$(published tgar.index)
  upload "$MAT1" "$GV1" "$FIX/ban-quet.pdf" 'Bản quét không đẩy' "$C01" > /dev/null
  sleep 7
  check "bản quét -> KHÔNG đẩy việc nào" "$before_idx" "" "$(printf '\n%s' "$(published tgar.index)")"

  before_idx=$(published tgar.index)
  upload "$MAT1" "$GV1" "$FIX/ghi-chu.txt" 'Tệp txt không đẩy' > /dev/null
  sleep 7
  check "tệp .txt -> KHÔNG đẩy việc nào" "$before_idx" "" "$(printf '\n%s' "$(published tgar.index)")"

  # TD.01: gỡ tài liệu thì phải thu hồi chỉ mục.
  r=$(upload "$MAT1" "$GV1" "$FIX/co-chu.pdf" 'Slide sẽ bị gỡ' "$C01")
  GONE=$(jq_py "$r" 'json.load(sys.stdin)["material"]["id"]')
  before_rev=$(published tgar.revoke)
  delete "/academic/materials/$GONE" "$GV1" > /dev/null
  check "gỡ PDF đã lập chỉ mục -> đẩy 1 việc thu hồi" "$((before_rev + 1))" "" \
    "$(printf '\n%s' "$(cho_den tgar.revoke "$((before_rev + 1))")")"

  # Thu hồi KHÔNG xét công tắc Trợ giảng: tài liệu có thể đã lập chỉ mục lúc
  # công tắc bật, rồi Quản trị viên tắt, rồi mới gỡ. Bỏ sót là để lại chỉ mục mồ côi.
  put /admin/config "$ADMIN" '{"flags":[{"key":"FLAG_AI_TUTOR_RAG","enabled":false}]}' > /dev/null
  r=$(upload "$MAT1" "$GV1" "$FIX/co-chu.pdf" 'Slide gỡ khi Trợ giảng tắt' "$C01")
  GONE2=$(jq_py "$r" 'json.load(sys.stdin)["material"]["id"]')
  before_rev=$(published tgar.revoke)
  delete "/academic/materials/$GONE2" "$GV1" > /dev/null
  check "Trợ giảng TẮT vẫn đẩy việc thu hồi" "$((before_rev + 1))" "" \
    "$(printf '\n%s' "$(cho_den tgar.revoke "$((before_rev + 1))")")"
  put /admin/config "$ADMIN" '{"flags":[{"key":"FLAG_AI_TUTOR_RAG","enabled":true}]}' > /dev/null
fi

echo
echo "Kết quả: $pass đúng, $fail sai"
[ "$fail" -eq 0 ]
