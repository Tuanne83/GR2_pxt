---
type: demo-script
status: draft
updated: 2026-11-29
links:
  - docs/_shared/sprint-roadmap2.md
---

# Kịch bản demo — hiện trạng tới S5 (AUTH · LMSC · TGAR hoàn chỉnh; QLTN hậu trường)

> Kịch bản này chạy được **ngay bây giờ** trên dữ liệu seed thật. Phạm vi demo được qua giao diện:
> `AUTH` (4 chức năng), `LMSC` (6 chức năng, gồm cả `CDR` nhập tay LẪN phần AI bóc tách đề cương
> qua API — chưa có nút bấm trên UI), `TGAR` (3 chức năng: `KTT`, `HDS`, `TDP`, đã xong cả 2
> phía). `QLTN` (Sprint 5) có backend chạy được (worker sinh đề + bóc tách đề cương) nhưng
> **chưa demo qua giao diện được** — xem Phần 4. Chưa có gì: `CBTL`, `LTHT` (S6–S7).

---

## 0. Chuẩn bị trước demo

```bash
cd code
docker compose up -d --build
cd be/core-service && npm run seed
```

Giao diện: `http://localhost:5174`. API docs: `http://localhost:3000/api/docs`.

**Quan trọng — seed KHÔNG có sẵn tài liệu PDF.** Phải chuẩn bị 1 file PDF giáo trình thật (có
chữ, không phải bản quét ảnh) trước khi demo phần `TGAR`, vì mọi câu trả lời của Trợ giảng ảo
dựa trên nội dung tài liệu đã tải lên. Gợi ý: 5–15 trang về một chủ đề mạng máy tính (môn seed là
`IT3080 — Mạng máy tính`), để câu hỏi demo liên quan tự nhiên tới nội dung chương.

### Tài khoản mẫu (`MatKhau@2026` cho mọi tài khoản)

| Login | Vai trò | Dùng để |
|---|---|---|
| `ADMIN01` | Quản trị viên | Tạo danh mục, mở lớp |
| `GV001` | Giảng viên | Phụ trách `IT3080-01` (đang hoạt động) — quản lý chương, tài liệu, chuẩn đầu ra |
| `GV002` | Giảng viên | Phụ trách `IT3080-02` (đã kết thúc) — đối chiếu khi cần cho thấy lớp kết thúc bị khóa sửa |
| `20236010` | Sinh viên (Phạm Xuân Tuấn) | Đang học `IT3080-01` — dùng cho phần `TGAR` |
| `20210001`–`20210004` | Sinh viên khác | Dự phòng, không cần dùng trong kịch bản chính |

### Dữ liệu đã seed sẵn

- Môn `IT3080 — Mạng máy tính` (3 tín chỉ)
- Lớp `IT3080-01` (đang hoạt động) và `IT3080-02` (đã kết thúc)
- 4 chương: `C01` Tổng quan mạng máy tính, `C02` Tầng liên kết dữ liệu, `C03` Tầng mạng và định
tuyến IP (đang hiện), `C09` Chương cũ không còn dạy (**đã ẩn** — dùng để demo khả năng lọc
chương ẩn khỏi danh sách chọn)

---

## Phần 1 — Xác thực & phân quyền (`AUTH`)

1. Mở `http://localhost:5174`, đăng nhập `GV001` / `MatKhau@2026`.
2. **Nếu tài khoản còn cờ đổi mật khẩu lần đầu** → hệ thống bắt đổi mật khẩu trước khi vào hệ

   thống. Nhập mật khẩu mới theo đúng ràng buộc (9–64 ký tự, không khoảng trắng).
3. Đăng xuất, đăng nhập lại bằng `20236010` — cho hội đồng thấy menu/giao diện khác hẳn giữa vai

   Giảng viên và Sinh viên (phân quyền theo vai, không chỉ ẩn nút).
4. (Tuỳ chọn, nếu muốn demo nhánh lỗi) Gõ sai mật khẩu `20236010` nhiều lần liên tiếp → tài

   khoản bị khóa tạm, hiện đúng câu thông báo đã chuẩn hóa theo mã lỗi `E-AU-*`.

---

## Phần 2 — Học vụ (`LMSC`)

### 2.1 Phía Quản trị viên (`ADMIN01`)

5. Vào danh mục Khoa/Viện — Học kỳ — Môn học (`FC.LMSC.DMH`), cho hội đồng thấy môn `IT3080`

   đã có sẵn, có thể tạo thêm môn mới tại chỗ.
6. Mở lớp mới hoặc xem lớp `IT3080-01` đã mở, phân công giảng viên phụ trách (`FC.LMSC.MLH`).

### 2.2 Phía Giảng viên (`GV001`, lớp `IT3080-01`)

7. Vào Không gian lớp học (`FC.LMSC.KGL`) — dashboard danh sách lớp theo vai.
8. Tab **Danh mục chương** (`FC.LMSC.DMC`): cho thấy 3 chương đang hiện + 1 chương `C09` đã ẩn

   (làm mờ trong danh sách).
9. Tab **Tài liệu học phần** (`FC.LMSC.TLH`): tải file PDF đã chuẩn bị ở Mục 0 lên, gắn vào một

   chương (vd `C01`). Đây là bước **bắt buộc** để Phần 3 (`TGAR`) có nội dung trả lời.
10. Tab **Chuẩn đầu ra** (`FC.LMSC.CDR`, phần nhập tay): thêm 1–2 chuẩn đầu ra bằng tay (mã, phát

    biểu, mức Bloom). Nói rõ với hội đồng: *phần tải đề cương lên và để AI tự bóc tách chuẩn đầu
      ra là việc của Sprint 5, hiện đang ở phần nhập tay — đường lùi khi AI bóc tách sai.*

---

## Phần 3 — Trợ giảng ảo (`TGAR`)

### 3.1 Lập chỉ mục tài liệu (`FC.TGAR.KTT`)

11. Ngay sau khi tải PDF ở bước 9, trạng thái tài liệu chuyển từ *Đang xử lý* sang **Đã sẵn

    sàng**. Đây là `FC.TGAR.KTT` chạy ngầm qua RabbitMQ — PDF được đọc, chia đoạn, nhúng vào kho
      vector Qdrant. Có thể mở RabbitMQ Management (`http://localhost:15672`, đăng nhập `gr2`/`gr2`)
      để cho hội đồng thấy hàng đợi `tgar.index` xử lý việc.
12. **Chờ tới khi thấy "Đã sẵn sàng" mới sang bước tiếp** — nếu hỏi khi còn "Đang xử lý", trợ

    giảng sẽ từ chối với mã `E-TR-03` (đúng hành vi, không phải lỗi).

### 3.2 Hỏi đáp (`FC.TGAR.HDS`)

13. Đăng xuất, đăng nhập lại `20236010`, vào lớp `IT3080-01`, mở tab **Trợ giảng AI**.
14. Hỏi 1 câu liên quan trực tiếp nội dung PDF đã tải (vd nếu PDF nói về mô hình OSI: *"Mô hình

    OSI gồm những tầng nào?"*). Cho hội đồng thấy:
    - Nhãn hạn mức "Còn X/50 lượt".
    - Chữ trả lời hiện dần (streaming qua SSE), không phải chờ xong mới hiện.
    - Thẻ trích dẫn `[Tên_tài_liệu.pdf, trang X]` xuất hiện dưới câu trả lời.
15. (Tuỳ chọn) Hỏi 1 câu **ngoài phạm vi tài liệu** (vd hỏi về nấu ăn) → trợ giảng từ chối trả

    lời, không bịa đáp án — minh chứng cổng chặn ảo giác hai tầng (`BR-04`).

### 3.3 Đối chiếu trích dẫn PDF (`FC.TGAR.TDP`)

16. Bấm vào thẻ trích dẫn vừa nhận ở bước 14 → khung xem PDF đối chiếu 2 cột mở bên phải, tự

    nhảy đúng trang, tô sáng nguyên văn đoạn trích dẫn màu hổ phách. **Đây là bằng chứng AI
      không bịa** — điểm thuyết phục nhất khi bảo vệ, phân biệt hệ RAG thật với chatbot gắn nhãn AI.
17. Bấm nút **"Hỏi thêm về trang này"** — ô nhập chat tự điền câu hỏi theo đúng trang đang xem.
18. Thu nhỏ trình duyệt xuống bề rộng mobile (< 1024px) — khung PDF chuyển thành ngăn kéo trượt

    toàn màn hình, có nút quay lại hội thoại.

---

## Phần 4 — Sinh đề trắc nghiệm (`QLTN`, Sprint 5) — hậu trường, KHÔNG qua giao diện

> **Nói rõ với hội đồng trước khi vào phần này:** đây là demo kỹ thuật ở tầng API nội bộ, KHÔNG
> phải trải nghiệm người dùng cuối — chưa có cổng NestJS công khai, chưa có nút bấm trên giao
> diện để kích hoạt. Mục đích: chứng minh cơ chế lưu trữ + trạng thái + chống ghi trùng đã đúng,
> KHÔNG phải chứng minh AI đọc đúng nội dung PDF (phần đó chưa gọi mô hình thật).

### 4.1 Khung giao diện đã dựng (Antigravity)

19. Giao diện cho 6 màn hình QLTN (cấu hình sinh đề, theo dõi tiến độ, duyệt câu hỏi, xuất bản,
    làm bài, xem kết quả) đã dựng xong theo Figma, nhưng đang chạy **dữ liệu giả lập**
    (`quiz.mock.ts`) — chưa nối API thật. Có thể cho hội đồng xem qua để thấy thiết kế UI, nói rõ
    đây là khung chưa có dữ liệu thật đứng sau.

### 4.2 Backend đã chạy được — demo qua `curl`, không qua UI

20. Worker `ai-quiz-service` đã nhận việc từ hàng đợi `qltn.generate` (sinh đề) và
    `lmsc.syllabus.extract` (bóc tách đề cương AI), nhưng **chưa gửi job thật qua model AI** —
    chưa có sự xác nhận rõ ràng về việc gửi nội dung tài liệu ra dịch vụ AI ngoài hệ thống cho
    đúng tệp cụ thể nào, nên chưa test đầu-cuối bằng dữ liệu thật.
21. Phần đã verify thật (bằng dữ liệu tổng hợp, không qua model): gọi trực tiếp API nội bộ nhận
    kết quả bóc tách đề cương, xem Core tự ghi đúng 3 bảng (chuẩn đầu ra, ánh xạ chương, ma trận
    đánh giá), tự nhận diện chương chưa khớp danh mục (`NL.07`), và từ chối ghi trùng khi gọi lại
    cùng 1 đề cương (`409 ALREADY_PROCESSED`) — các lệnh mẫu nằm trong
    `code/giaotiep/codex/2026-11-29-claude-da-xu-ly-gap-cdr.md`.

---

## Nhánh lỗi nên demo nếu còn thời gian (chứng minh độ hoàn thiện)

| Thao tác | Kết quả mong đợi |
|---|---|
| Sinh viên hỏi khi lớp chưa có tài liệu nào | Từ chối với `E-TR-03` |
| Sinh viên hỏi quá 50 lượt/ngày | Khóa ô nhập, hiện hạn mức "Còn 0/50 lượt" |
| Giảng viên gỡ/thay tài liệu đã được trích dẫn trong hội thoại cũ, rồi sinh viên bấm lại thẻ trích dẫn cũ | `410 E-TR-06` — khung dự phòng "Tài liệu gốc đã thay đổi", vẫn hiện nguyên văn đoạn trích đã lưu |
| Tắt mạng giữa lúc đang tải trang PDF trong khung đối chiếu | Thông báo lỗi mạng kèm nút "Tải lại trang PDF" |

---

## Giới hạn hiện tại — nói rõ với hội đồng, không che

- `FC.LMSC.CDR` phần **tải đề cương lên qua giao diện** chưa có nút trên UI — cơ chế bóc tách AI
  đã chạy được ở tầng API nội bộ (xem Phần 4.2), nhưng giảng viên chưa tự tải file lên được.
- `QLTN` (Sprint 5, sinh đề trắc nghiệm) — backend worker đã chạy (nhận hàng đợi, gọi AI sinh câu
  hỏi có cấu trúc, lưu nháp), giao diện đã dựng khung theo Figma — nhưng **2 phần chưa nối nhau**:
  thiếu cổng NestJS công khai để tạo việc/xem tiến độ/duyệt câu hỏi, và chưa chạy qua mô hình AI
  thật bằng tài liệu thật (xem Phần 4 để biết chính xác đã verify gì, chưa verify gì).
- `CBTL` (chấm bài tự luận), `LTHT` (lộ trình học tập) — 2 phân hệ AI còn lại (S6–S7) chưa code,
  hiện mới là khung dịch vụ có `/health` và nghe được hàng đợi.
- Trang demo cũ `/courses/cs101/tutor` đã bị **xóa hẳn** (trước đây còn dữ liệu giả, nay không còn
  tồn tại) — chỉ dùng tab "Trợ giảng AI" thật trong `/classes/:classId`.
- `FC.TGAR.QLP` (đa phiên hội thoại — chỉ khôi phục đúng 1 phiên sau F5, KHÔNG có danh sách nhiều
  phiên), `GHM` (ghim câu trả lời), `TKV` (thống kê cho giảng viên), `DGP` (câu hỏi gợi ý tiếp
  theo, nút Thích/Không thích) đã bị cắt khỏi phạm vi 14 tuần.

---

## Checklist kỹ thuật trước khi demo thật

```bash
cd code/be/core-service && npm run test:smoke* && npm test
cd code/fe && npm run test:api && npm run test:ui
bash code/be/test-ai-services.sh
```

Kiểm 6 dịch vụ còn sống:

```bash
curl -s localhost:3000/api/health | jq
curl -s localhost:3101/health | jq   # ai-tutor-service (TGAR)
curl -s localhost:3102/health | jq   # ai-quiz-service (QLTN) — phải thấy cả 2 hàng đợi
                                      # qltn.generate và lmsc.syllabus.extract trong "queues"
```

Nếu tất cả pass và tài liệu PDF đã lập chỉ mục xong (bước 11–12), kịch bản trên chạy được nguyên
vẹn từ đầu tới cuối không cần can thiệp thủ công giữa chừng.
