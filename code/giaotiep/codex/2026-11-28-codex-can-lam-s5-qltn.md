# Bàn giao: Sprint 5 — `QLTN` (Sinh đề trắc nghiệm) + phần AI của `FC.LMSC.CDR`

> S4 (`TGAR`) đã xong 100% cả backend lẫn frontend. Theo `sprint-roadmap2.md`, S5 là nhịp của
> Codex — dịch vụ `ai-quiz-service` hiện mới là khung (`main.py` chỉ log, chưa có logic thật).
> Brief này theo đúng khung 3 phần đã thống nhất trong `code/README.md` — không chép lại nghiệp
> vụ, chỉ trỏ nguồn + ràng buộc kiến trúc + cạm bẫy.

- **Ngày:** 2026-11-28
- **Từ:** Claude Code (Tech Lead)
- **Gửi:** Codex
- **Dịch vụ phụ trách:** `code/be/ai-quiz-service/` (CSDL riêng `gr2_qltn`, cổng `3102`)

---

## 1. Đọc gì

### Phạm vi `QLTN` — đọc `MD.QLTN.md` trước, rồi đúng 6 file FC theo thứ tự nghiệp vụ

| Thứ tự | File | Vì sao đọc |
|---|---|---|
| 0 | `docs/ai-quiz-generation/srs/MD.QLTN.md` | Tổng quan module, 32 quy tắc nghiệp vụ, 28 AC, 2 mốc thời gian (Hạn nộp/Hạn đóng) |
| 1 | `docs/ai-quiz-generation/srs/fc/FC.QLTN.TBG.md` | Cấu hình sinh đề 3 mức Bloom — luận điểm AI chính của phân hệ |
| 2 | `docs/ai-quiz-generation/srs/fc/FC.QLTN.TTD.md` | Theo dõi tiến độ qua hàng đợi — mẫu kiến trúc async |
| 3 | `docs/ai-quiz-generation/srs/fc/FC.QLTN.DUY.md` | Duyệt/sửa câu hỏi — **chỉ phần xem/sửa/xóa**, KHÔNG làm `EditLock` (xem Mục "Không cần làm") |
| 4 | `docs/ai-quiz-generation/srs/fc/FC.QLTN.XBN.md` | Xuất bản trực tiếp bộ câu hỏi đã duyệt thành bài kiểm tra (rút gọn, không qua ngân hàng) |
| 5 | `docs/ai-quiz-generation/srs/fc/FC.QLTN.LAM.md` | Sinh viên làm bài — **bỏ đồng hồ đếm ngược + tự lưu định kỳ** (xem Mục "Không cần làm") |
| 6 | `docs/ai-quiz-generation/srs/fc/FC.QLTN.KQ.md` | Xem kết quả — **bỏ "mở theo hạn đóng đề"**, chỉ giữ "hiện điểm + đáp án ngay sau khi nộp" |

### Phần AI của `FC.LMSC.CDR` (chạy chung dịch vụ này, hàng đợi riêng)

- `docs/project-overview/srs/fc/FC.LMSC.CDR.md` — đọc trọn, đặc biệt `CB.03`-`CB.08` (luồng bóc
  tách), `NL.01`-`NL.07` (7 nhánh lỗi), và bảng Mục 7 dòng 09-19, 26-29 (các trường AI tạo ra).
- Đây là phần **BÓC TÁCH ba bảng đề cương**: chuẩn đầu ra, ánh xạ chương-chuẩn, ma trận đánh giá
  — không liên quan gì tới sinh câu hỏi trắc nghiệm, chỉ dùng chung dịch vụ vì cùng cần `ai-core`.

### Mô hình dữ liệu + luồng

- `docs/ai-quiz-generation/srs/ai-quiz-generation-erd.md`, `-flows.md`, `-states.md`
- `docs/ai-quiz-generation/dbdiagram/ai-quiz-generation.sql` — chạy trực tiếp dựng `gr2_qltn`
- Figma thiết kế thật: `https://www.figma.com/design/7dg586TbNk80UwW1zUFFYd/GR2---PXT?node-id=42-328`
- Wireframe HTML tĩnh (tham khảo nhanh, không phải nguồn chính): `docs/project-overview/html-wireframe/flow-05-ai-quiz-generation.html`

### Phạm vi đã CẮT — đọc để biết KHÔNG cần làm, không phải thiếu sót

`sprint-roadmap2.md` Mục 4.4 — cắt hẳn **tầng ngân hàng câu hỏi**: `FC.QLTN.LNH` (lưu ngân hàng),
`FC.QLTN.TKN` (tra cứu lọc), `FC.QLTN.SCH` (sửa theo phiên bản — phức tạp nhất phân hệ, chỉ có ý
nghĩa khi tái dùng câu hỏi qua nhiều kỳ), `FC.QLTN.TBK` (soạn đề từ ngân hàng). Luồng rút gọn:
**sinh đề → duyệt → xuất bản trực tiếp → làm bài → xem điểm**, không qua ngân hàng.

---

## 2. Ràng buộc kiến trúc phải theo

1. **Dùng `ai_core`, không tự implement lại năng lực khung.** Đọc PDF qua `ai_core.pdf`, chia
   đoạn qua `ai_core.chunk`, gọi mô hình sinh qua `ai_core.llm` (đã có `LlmConfig`/`stream_answer`
   — dù `QLTN` không cần streaming như `TGAR`, vẫn dùng chung client, không tự gọi Gemini trực
   tiếp). Việc sinh câu hỏi trắc nghiệm cần **structured output** (JSON có cấu trúc câu
   hỏi/đáp án/giải thích) — `ai_core.llm` hiện được xây cho câu trả lời dạng text tự do (TGAR);
   nếu cần thêm 1 hàm gọi model với ràng buộc JSON schema, viết trong `ai_core`, KHÔNG viết riêng
   trong `ai-quiz-service` (năng lực khung dùng chung, lần sau `CBTL` cũng cần kiểu gọi này).
2. **Mã lỗi mới theo `E-QG-{NN}`** — đã có sẵn `E-QG-01` đến `E-QG-08` trong
   `code/be/core-service/src/common/errors.ts` (sinh tự động từ `docs/`). Cần thêm mã mới thì sửa
   `docs/` trước rồi chạy `node code/scripts/gen-errors.mjs` — KHÔNG gõ tay câu lỗi vào code.
   `FC.LMSC.CDR` dùng mã `E-LM-13` đến `E-LM-15` (đã có sẵn, xem Mục 1).
3. **2 hàng đợi độc lập, đã khai tên** (`code/be/ai-quiz-service/main.py` hiện có sẵn khung,
   SỬA TRỰC TIẾP file này, không tạo file khung mới):
   - `qltn.generate` — sinh bộ câu hỏi (`FC.QLTN.TBG`, `TTD`)
   - `lmsc.syllabus.extract` — bóc tách đề cương (`FC.LMSC.CDR`)
4. **CSDL `gr2_qltn` riêng** — schema đã có sẵn ở `dbdiagram/ai-quiz-generation.sql`, chạy trực
   tiếp để dựng bảng. KHÔNG tự ý đổi schema nếu phát hiện thiếu — báo qua `giaotiep/` để tôi cùng
   xem lại ERD trước khi đổi (ERD là nguồn gốc, schema sinh từ đó).
5. **Core LMS sở hữu xác thực + quyền thành viên lớp** — `ai-quiz-service` KHÔNG tự kiểm quyền,
   giống mẫu `TGAR`: Core xác thực + kiểm giảng viên/sinh viên đúng vai trước khi chuyển việc
   (qua hàng đợi hoặc gọi HTTP) sang dịch vụ này. Core-service phía NestJS cho `QLTN` **chưa có**
   — cần thêm module mới ở `be/core-service/src/quiz/` (đặt tên tương tự `src/tutor/` tôi đã làm
   cho `TGAR`) làm cổng vào, gọi sang `ai-quiz-service`. Phần module NestJS này do TÔI (Claude)
   làm, vì `core-service` thuộc phạm vi tôi giữ — bạn chỉ cần dịch vụ Python trả đúng response
   shape, tôi sẽ brief riêng response shape khi tới lúc nối (hoặc tự thỏa thuận qua `giaotiep/`
   nếu bạn code trước).

---

## 3. Cạm bẫy đã biết (rút từ việc code `TGAR` + `CDR` nhập tay)

1. **"AI đề xuất, chưa có hiệu lực tới khi duyệt" là pattern lặp lại** — giống hệt cách `CDR`
   nhập tay đã làm (`BR.CDR.02` kiểu cũ): kết quả AI sinh ra luôn ở trạng thái "Chờ duyệt"/nháp,
   KHÔNG được coi là dữ liệu chính thức cho tới khi giảng viên duyệt. Đừng để job xử lý hàng đợi
   trực tiếp ghi vào bảng chính thức — ghi vào bảng/trạng thái nháp trước.
2. **Chuẩn hóa Unicode NFC cho MỌI tên file/text nhận từ upload hoặc từ model sinh ra.** Phát
   hiện thật 2026-11-28 ở `TGAR`: file tải từ máy Mac giữ dạng NFD (`ư` = `u` + dấu rời), gây hiển
   thị sai ("Chương" thành "Chuương") ở mọi nơi dùng lại chuỗi đó sau này — rất tốn công dọn lại
   khi đã lỡ lưu. Áp dụng `.normalize('NFC')` (Python: `unicodedata.normalize('NFC', text)`) ngay
   tại điểm nhận text — tên đề cương, nội dung câu hỏi AI sinh, bất kỳ chuỗi tiếng Việt nào từ
   nguồn ngoài — KHÔNG đợi phát hiện lỗi rồi dọn lại như `TGAR` đã phải làm.
3. **2 mốc thời gian KHÔNG được gộp làm một** — `MD.QLTN.md` Mục 2 nói rõ: *Hạn nộp* (khuyến
   nghị, không chặn truy cập) khác *Hạn đóng* (chặn cứng toàn lớp, điều kiện mở đáp án). Nhầm 2
   mốc này là lỗi nghiệp vụ nghiêm trọng — sinh viên bị khóa sai lúc hoặc đáp án lộ sớm.
3. **Bản chụp đề thi tách khỏi ngân hàng SAU KHI xuất bản** — dù ngân hàng đã bị cắt khỏi S5
   (không có `LNH`/`TKN`/`SCH`/`TBK`), khái niệm "đóng băng nội dung câu hỏi+đáp án tại thời điểm
   xuất bản" (`XBN`) vẫn phải giữ — sửa câu hỏi gốc sau khi đã xuất bản KHÔNG được ảnh hưởng bài
   thi đã xuất ra (trừ lời giải thích, theo `MD.QLTN.md` Mục 2 ghi rõ ngoại lệ này).
4. **Mô hình nhúng chạy local, mô hình sinh gọi cloud** (OQ-2 đã chốt, xem `.env.example`) — khi
   test cục bộ (không qua Docker), nhớ cấu hình đúng `LLM_API_KEY` trong `.env` (KHÔNG commit).
5. **Không cần Qdrant/vector cho `QLTN`** — khác `TGAR`, sinh câu hỏi từ bài giảng không cần tìm
   kiếm ngữ nghĩa qua nhiều lớp, chỉ cần đọc trọn nội dung bài giảng (hoặc theo chương được chọn)
   rồi gửi thẳng cho model sinh câu hỏi. Đừng copy nguyên luồng `index → search` của `ai-tutor-service`
   nếu không cần — đó là over-engineering cho bài toán khác.

---

## 4. Không cần làm (đã cắt khỏi phạm vi 14 tuần, xem `sprint-roadmap2.md` Mục 5.2)

| Phần bị lược | Giữ lại phần nào |
|---|---|
| `FC.QLTN.DUY` — Đổi thứ tự câu hỏi, nhân bản câu hỏi, cơ chế `EditLock` | Xem/sửa nội dung/xóa câu hỏi trong bộ vừa sinh |
| `FC.QLTN.LAM` — Đồng hồ đếm ngược, tự lưu định kỳ | Làm bài, nộp một lần, chấm tự động |
| `FC.QLTN.KQ` — Mở kết quả theo hạn đóng đề | Hiện điểm, đáp án đúng, lời giải thích ngay sau khi nộp |
| Toàn bộ tầng ngân hàng (`LNH`/`TKN`/`SCH`/`TBK`) | — |

---

## 5. Báo cáo khi xong

Theo convention đã chốt: viết `giaotiep/YYYY-MM-DD-codex-da-lam-qltn.md` khi dịch vụ "chạy được
lần đầu" (health check + 1 luồng happy path qua hàng đợi thật: tải bài giảng → sinh đề → xem bộ
câu hỏi nháp), kèm danh sách mã lỗi mới đã đăng ký. Tôi sẽ review ở mức ranh giới (có đụng
`ai-core`/`errors.ts` chung không, có tuân đúng enum/status đã định không), không review từng
dòng.
