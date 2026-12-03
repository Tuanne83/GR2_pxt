# GR2 — Mã nguồn

Ba agent cùng viết trên repo này, mỗi bên sở hữu một vùng thư mục cố định — xem bảng và mục
*Phân vai ba bên* dưới đây trước khi sửa bất cứ gì.

| Thư mục | Nội dung | Ai làm |
|---|---|---|
| `be/core-service/` | Core LMS (NestJS + Prisma) — `AUTH`, `LMSC`, cổng vào `TGAR` | **Claude Code** |
| `be/ai-tutor-service/` | `TGAR` — Trợ giảng ảo (đã code xong S1–S4) | **Claude Code** |
| `be/ai-core/` | Thư viện Python dùng chung cho 4 dịch vụ AI (pdf, chunk, llm, embed, vector, queue, service, storage, config) | **Claude Code** viết/sửa — Codex chỉ *dùng*, không sửa (xem ghi chú dưới) |
| `be/ai-quiz-service/` | `QLTN` — Sinh đề trắc nghiệm, + phần bóc tách chuẩn đầu ra bằng AI của `FC.LMSC.CDR` | **Codex** |
| `be/ai-grading-service/` | `CBTL` — Chấm bài tự luận | **Codex** |
| `be/ai-path-service/` | `LTHT` — Lộ trình học tập | **Codex** |
| `fe/src/api/`, `fe/src/routes/*Route.tsx` | Tầng gọi API, container nối màn hình với backend | **Claude Code** |
| `fe/src/pages/`, `fe/src/components/`, `fe/src/styles/` | Dựng màn hình theo wireframe và bảng chi tiết thành phần (Mục 7 của từng FC) | **Antigravity** |
| `giaotiep/` | Bàn giao giữa ba bên — việc cần làm mỗi nhịp ghi ở đây | cả ba bên ghi, không ai độc quyền |
| `docs/` | Tài liệu nghiệp vụ — nguồn sự thật duy nhất | không ai sửa trong lúc viết code |

## Phân vai ba bên

### Claude Code — Tech Lead & kiến trúc sư

Chịu trách nhiệm toàn bộ **Core LMS** (`be/core-service/`) và **TGAR** (`be/ai-tutor-service/`),
cộng vai trò kiến trúc sư cho cả hệ thống:

- Phân tích yêu cầu nghiệp vụ từ `docs/`, thiết kế kiến trúc hệ thống, schema CSDL, hợp đồng API.
- Giữ nhất quán các pattern đã dựng ở `core-service`: danh mục mã lỗi tập trung (`common/errors.ts`
  sinh tự động từ `docs/`), `AppExceptionFilter` chung, ranh giới module (module nào sở hữu mã lỗi
  nào — xem chú thích trong từng service), `ClassAccessService`/`CourseAccessService` làm điểm
  kiểm quyền duy nhất.
- Viết tầng gọi API phía giao diện (`fe/src/api/`, `fe/src/routes/*Route.tsx`) — KHÔNG đụng
  `fe/src/pages/` hay `fe/src/components/`.
- Duy trì `be/ai-core/` (thư viện Python dùng chung) khi 4 dịch vụ AI cần thêm năng lực khung
  (thêm provider LLM, đổi cách chunk, thêm driver vector...).
- Chia việc cho Codex khi một dịch vụ AI tới nhịp triển khai (theo `sprint-roadmap2.md`), review
  kiến trúc khi Codex báo xong một dịch vụ (xem mục *Quy trình bàn giao* dưới).
- Xử lý các bài toán logic phức tạp, đa tầng (vd luồng SSE + hạn mức + cổng chặn ảo giác hai tầng
  của `FC.TGAR.HDS`) — đây vẫn là code trực tiếp của Claude Code, không giao qua brief cho Codex.

### Codex — Developer cho 4 dịch vụ AI mới

Chịu trách nhiệm triển khai **logic nghiệp vụ** của ba dịch vụ hiện mới là khung rỗng (`QLTN`,
`CBTL`, `LTHT` — xem ghi chú "Sprint 1 — bốn dịch vụ AI mới là khung" ở mục *Khởi động toàn hệ*):

- Đọc trực tiếp `docs/{feature}/srs/fc/FC.*.md` (Mục 7 — câu thông báo lỗi nguyên văn, ràng buộc
  từng ô nhập) và `docs/{feature}/srs/MD.*.md` (quy tắc nghiệp vụ, mã lỗi) làm đặc tả — **không
  cần Claude Code viết brief riêng**, vì đặc tả đã đủ chi tiết để code thẳng.
- Xây dựng handler xử lý việc lấy từ hàng đợi RabbitMQ (`qltn.generate`, `cbtl.grade`,
  `ltht.plan`, `lmsc.syllabus.extract`), nối CSDL riêng của dịch vụ (`gr2_qltn`, `gr2_cbtl`,
  `gr2_ltht`), gọi `be/ai-core/` để dùng năng lực khung (PDF, chunk, LLM, embed, vector).
- Viết migration/DDL khi schema đã chốt ở `docs/{feature}/dbdiagram/{feature}.sql`.
- Viết unit test + integration test cho dịch vụ mình phụ trách (mẫu: `be/ai-tutor-service/test_*.py`
  của Claude Code — hạn mức trên CSDL thật, không mock khi test tích hợp).
- Refactor, sửa bug trong phạm vi ba dịch vụ này.
- **Không sửa** `be/core-service/`, `be/ai-tutor-service/`, `be/ai-core/` — cần năng lực khung
  mới hoặc nghi ngờ có bug ở các vùng này thì báo qua `giaotiep/`, không tự sửa.
- Mã lỗi mới của ba dịch vụ phải đăng ký đúng chuẩn `E-{MODULE}-{NN}` (xem `CONVENTIONS.md`) và
  chạy lại `node code/scripts/gen-errors.mjs` sau khi `docs/` được cập nhật — không tự gõ tay câu
  lỗi vào code.

### Antigravity — Frontend Developer & QA

Chịu trách nhiệm toàn bộ **giao diện** và kiểm thử trải nghiệm người dùng:

- Dựng `fe/src/pages/`, `fe/src/components/`, `fe/src/styles/` theo wireframe
  (`docs/project-overview/html-wireframe/*.html`) và bảng chi tiết thành phần ở Mục 7 của từng FC.
- Tích hợp với tầng API đã có sẵn ở `fe/src/api/` (do Claude Code viết) — không tự thêm lời gọi
  API mới ngoài những gì tầng đó đã expose; thiếu hàm gọi nào thì báo qua `giaotiep/`.
- Kiểm thử giao diện trên trình duyệt: responsive (mobile/tablet/desktop theo breakpoint đã chốt),
  luồng thao tác người dùng (happy path + các nhánh lỗi mô tả ở Mục 7 của FC).
- Review chéo kiến trúc backend theo nhịp (đã làm một lần ở `giaotiep/anti/2026-11-23-be-review.md`,
  giữ làm thông lệ định kỳ — không bắt buộc mỗi sprint, nhưng khuyến khích khi có thời gian).

## Quy trình bàn giao (`giaotiep/`)

Mọi trao đổi giữa ba bên đi qua `code/giaotiep/`, chia theo **2 thư mục con** để không lẫn lộn
khi số lượng file tăng lên — mỗi thư mục chứa toàn bộ trao đổi với MỘT bên, cả 2 chiều:

```
giaotiep/
├── anti/     # mọi file trao đổi với Antigravity (cả 2 chiều)
└── codex/    # mọi file trao đổi với Codex (cả 2 chiều)
```

Tên file bên trong mỗi thư mục theo mẫu `YYYY-MM-DD-{stt}-{từ}-{đến}-{việc}.md` (thư mục đã nói
rõ "với ai", tên file nói rõ "chiều nào" + "việc gì"; `{stt}` là số thứ tự 2 chữ số, quy ước từ
2026-11-30):

- **`{stt}` dùng CHUNG cho cả 3 bên, tính theo NGÀY** — không tách riêng theo thư mục `anti/`
  hay `codex/`. Mở 1 thread mới trong ngày (brief/báo cáo đầu tiên của 1 việc, không phải trả
  lời) → lấy số kế tiếp trong ngày đó, tính bằng cách quét toàn bộ file (cả 2 thư mục) có cùng
  `YYYY-MM-DD` rồi +1 từ `stt` lớn nhất đã dùng. Ngày mới lại bắt đầu từ `01`.
- **Trả lời 1 thread đã mở → giữ ĐÚNG `{stt}` của file đang trả lời**, không lấy số mới. Nhờ vậy
  nhìn riêng con số là biết ngay cặp "gửi — phản hồi" nào đi với nhau, kể cả khi file nằm ở 2
  thư mục khác nhau (vd Claude gửi brief ở `codex/2026-12-01-03-codex-can-lam-x.md`, Codex trả
  lời giữ nguyên `03`: `codex/2026-12-01-03-codex-da-lam-x.md`).
- File không phải phản hồi ai (tự mở thread mới) luôn lấy số mới, dù nó nằm ở `anti/` hay
  `codex/`.

| Mẫu tên file | Thư mục | Chiều | Khi dùng |
|---|---|---|---|
| `YYYY-MM-DD-fe-can-lam-*.md` | `anti/` | Claude Code → Antigravity | Báo API/backend mới có, kèm hợp đồng (endpoint, mã lỗi, UI nên làm gì) |
| `YYYY-MM-DD-fe-da-tich-hop-*.md` / `YYYY-MM-DD-fe-da-lam-*.md` | `anti/` | Antigravity → Claude Code | Báo đã dựng xong màn hình, liệt kê việc còn thiếu backend |
| `YYYY-MM-DD-be-review.md` | `anti/` | Antigravity → Claude Code | Review kiến trúc/bảo mật backend (đã có 1 lần, 2026-11-23) |
| `YYYY-MM-DD-codex-can-lam-*.md` | `codex/` | Claude Code → Codex | Giao 1 dịch vụ AI tới nhịp triển khai, trỏ đúng FC/MD cần đọc, nêu rõ điểm cần khớp với `ai-core`/`errors.ts` chung |
| `YYYY-MM-DD-codex-da-lam-*.md` | `codex/` | Codex → Claude Code | Báo 1 dịch vụ AI chạy được lần đầu (health check + 1 luồng happy path qua hàng đợi thật), kèm danh sách mã lỗi mới đã đăng ký |
| `YYYY-MM-DD-codex-can-claude-ho-tro-*.md` | `codex/` | Codex → Claude Code | Codex dừng lại hỏi quyết định kiến trúc (vd hợp đồng CSDL giữa 2 dịch vụ) thay vì tự ý ghi chéo CSDL dịch vụ khác |
| `YYYY-MM-DD-claude-da-lam-*.md` | `codex/` | Claude Code → Codex | Xác nhận đã code xong phần hạ tầng/Core mà Codex đang chờ, kèm response shape đã verify thật |

### Cấu trúc brief `codex-can-lam-*.md`

Brief **không tóm tắt lại nghiệp vụ** đã có trong `docs/` (chép lại = tạo nguồn song song, dễ
lệch theo thời gian). Nó chỉ bù phần Claude Code biết từ việc đã tự tay code các dịch vụ liền
kề mà bản thân `docs/` không và không nên ghi (chi tiết triển khai, bài học từ code thật). Luôn
có đúng 3 phần:

1. **Đọc gì** — danh sách file `FC.*.md` + `MD.*.md` cần đọc cho dịch vụ này, và việc gì đang tới
   nhịp (vd "S5: `QLTN` phần sinh đề + bóc tách CDR, CHƯA làm phần duyệt câu hỏi"). Codex tự lấy
   ràng buộc/câu lỗi nguyên văn từ đó — brief không chép lại.
2. **Ràng buộc kiến trúc phải theo** — những quy ước triển khai dùng chung mà vi phạm sẽ làm
   dịch vụ lệch khỏi 5 dịch vụ khác đang chạy cùng hệ:
   - Gọi năng lực khung qua `ai_core` (`llm.stream_answer()`, `chunk`, `embed`, `vector`,
     `queue`, `storage`) — không tự implement lại hay gọi trực tiếp SDK ngoài.
   - Mã lỗi mới theo `E-{MODULE}-{NN}`, sinh qua `node code/scripts/gen-errors.mjs` sau khi sửa
     `docs/` — không gõ tay câu lỗi vào code.
   - Dùng đúng enum/status đã định nghĩa ở schema chung (vd `material_status`,
     `catalog_status`) khi đọc dữ liệu từ `gr2_core` — không tự suy diễn giá trị mới.
3. **Cạm bẫy đã biết** — điều Claude Code phát hiện khi code phần nghiệp vụ liền kề mà không
   hiển nhiên nếu chỉ đọc FC đơn lẻ (vd ranh giới sở hữu mã lỗi giữa hai module, lý do một
   nhánh lỗi bị gộp chung thay vì tách riêng, bẫy race-condition đã gặp ở dịch vụ khác dùng
   cùng hàng đợi).

**Nhịp review của Claude Code với Codex:** không review từng dòng code. Review khi dịch vụ "chạy
được lần đầu" — tập trung vào ranh giới: có đụng `be/ai-core/`/`common/errors.ts` không, có dùng
đúng enum/status đã định ở schema chung không, câu thông báo lỗi có lấy nguyên văn từ `docs/`
không.

## Báo cáo đồ án & kịch bản demo

Hai việc này **không nằm trong `docs/`** (đặc tả nghiệp vụ) hay `giaotiep/` (bàn giao tạm giữa ba
bên) — chúng sống ở `docs/_report/`, folder project-level mới ngang hàng `_shared/`/`_product/`.
Lý do tách riêng: `giaotiep/` là nơi trao đổi có tính tạm thời (brief, phản hồi), còn báo cáo là
tài liệu tích lũy lâu dài, cần giữ nguyên qua nhiều sprint.

> **Báo cáo đồ án tốt nghiệp là tài liệu học thuật cá nhân — không AI nào là người chịu trách
> nhiệm cuối.** Mọi phần dưới đây là *draft hỗ trợ*; người chốt nội dung, văn phong, và chịu
> trách nhiệm trước hội đồng luôn là chủ đồ án.

### Phân vai viết draft

| Việc | Ai viết draft | Lưu ở đâu | Ai chốt |
|---|---|---|---|
| Chương kiến trúc, BE, luồng xử lý (sprint Claude Code phụ trách) | **Claude Code** — viết ngay sau khi sprint đó xong, lúc chi tiết còn mới | `docs/_report/{sprint-slug}-kien-truc.md` | Chủ đồ án |
| Chương dịch vụ AI mới (QLTN/CBTL/LTHT, sprint Codex phụ trách) | **Claude Code tổng hợp lại** từ `giaotiep/codex/codex-da-lam-*.md` + đọc code thật — không để Codex tự viết, tránh báo cáo bị 3 giọng văn khác nhau | `docs/_report/{sprint-slug}-kien-truc.md` | Chủ đồ án |
| Chương UI/UX, trải nghiệm, ảnh chụp màn hình | **Antigravity** — có quyền truy cập trình duyệt để chụp ảnh thật | `docs/_report/{sprint-slug}-ui.md` | Chủ đồ án |
| Kịch bản demo (S8) | **Claude Code tổng hợp** luồng end-to-end xuyên toàn bộ 6 dịch vụ, Antigravity xác nhận lại đúng bước click/giao diện thật | `docs/_report/demo-script.md` | Chủ đồ án, trước khi lên lịch demo thật |
| Ghép thành quyển báo cáo hoàn chỉnh | — | — | **Chủ đồ án** — viết mở đầu/kết luận, chỉnh văn phong thống nhất, chịu trách nhiệm toàn bộ |

**Nhịp viết:** theo `sprint-roadmap2.md` Mục 5.1 điều 1 — viết song song, xong sprint nào viết
ngay chương đó, không dồn vào cuối (S8 chỉ còn nửa tuần, không đủ để vừa tích hợp vừa viết quyển
từ đầu).

## Khởi động toàn hệ

```bash
cd code
cp .env.example .env     # rồi điền JWT_SECRET
docker compose up -d     # dựng 5 container hạ tầng + 6 đơn vị triển khai
bash be/test-ai-services.sh   # nghiệm thu hạ tầng: 47 phép thử

cd be/core-service && npm run seed   # dựng dữ liệu mẫu (tài khoản, lớp, chương, thông báo)
```

Giao diện: `http://localhost:5174` (bản dựng trong Docker) hoặc `http://localhost:5173`
(`cd fe && npm run dev`, có nạp lại nóng). Tài liệu API: `http://localhost:3000/api/docs`.

### Kiểm chứng toàn hệ

| Lệnh | Số phép thử | Phủ |
|---|---|---|
| `cd be/core-service && npm run test:smoke*` (10 bộ) | 574 | Mọi nhánh của 4 chức năng `AUTH`, 7 chức năng `LMSC`, và cổng vào `TGAR` qua HTTP |
| `cd fe && npm run test:api` | 135 | Hợp đồng giữa `fe/src/api` và backend — chạy **chính mã trình duyệt sẽ chạy** trên Node |
| `cd fe && npm run test:ui` | 27 | Kết xuất khung Trợ giảng ảo bằng `react-dom/server`, kiểm các chuỗi nghiệp vụ thật ra màn (không cần backend) |
| `cd be/core-service && npm test` | 18 | Kiểm thử đơn vị (guard, bất biến của mật khẩu tạm, bồi hoàn tệp mồ côi) |
| `bash be/test-ai-services.sh` | 57 | Sáu đơn vị triển khai chạy được, sáu hàng đợi nối đúng dịch vụ (đo bằng chính RabbitMQ) |
| `cd be/ai-tutor-service && python test_*.py` | 106 | Dịch vụ AI: hạn mức lượt hỏi trên CSDL thật, cổng chặn ảo giác hai tầng, luồng SSE |

Danh sách từng bộ và phạm vi phủ: `be/core-service/README.md`, mục *Kiểm chứng*.

### Sáu đơn vị triển khai

Thầy hướng dẫn yêu cầu đủ sáu dịch vụ riêng (xem `docs/_shared/sprint-roadmap2.md` Mục 3.1).
Bốn dịch vụ AI **dùng chung một `Dockerfile`** (`be/ai-service.Dockerfile`, chọn thư mục mã
bằng tham số `SERVICE_DIR`) và **chung một thư viện khung** (`be/ai-core`), nên tách sáu dịch
vụ không kéo theo bốn bản sao phần khung. Dịch vụ AI thứ hai trở đi dựng gần như tức thì nhờ
Docker dùng lại lớp ảnh.

| Đơn vị | Cổng | Phân hệ | Hàng đợi lắng nghe |
|---|---|---|---|
| `frontend` | 5174 | giao diện React, phục vụ qua nginx | — |
| `core-service` | 3000 | `AUTH` · `LMSC` · cổng vào `TGAR` | — |
| `ai-tutor-service` | 3101 | `TGAR` | `tgar.index` · `tgar.revoke` |
| `ai-quiz-service` | 3102 | `QLTN` + phần bóc tách đề cương của `FC.LMSC.CDR` | `qltn.generate` · `lmsc.syllabus.extract` |
| `ai-grading-service` | 3103 | `CBTL` | `cbtl.grade` |
| `ai-path-service` | 3104 | `LTHT` | `ltht.plan` |

Cả sáu đều mở `/health` trả **cùng một hình dạng** phản hồi (`core-service` ở `/api/health`),
để sau này gom về một màn giám sát chỉ cần gọi sáu địa chỉ giống nhau.

> **Giao diện ở cổng 5174, không phải 5173.** Cổng 5173 để dành cho `npm run dev` của Vite chạy
> thẳng trên máy khi sửa giao diện. Hai bản cùng tồn tại: bản Docker để demo và kiểm tích hợp,
> bản dev để nạp lại nóng. Đổi bằng biến `FRONTEND_PORT`.

> **Sprint 1 — bốn dịch vụ AI mới là khung:** có `/health`, nối được CSDL riêng và nhận được
> việc từ hàng đợi, nhưng hàm xử lý mới chỉ ghi log. Phần ruột vào dần theo
> `docs/_shared/sprint-roadmap2.md` Mục 5.

Lần chạy đầu, Postgres tự tạo 5 cơ sở dữ liệu rồi nạp schema từ `docs/*/dbdiagram/*.sql`
(script `infra/init-db/01-init-databases.sh`). Kết quả mong đợi: **52 bảng**.

| Dịch vụ | Cổng | Dùng để |
|---|---|---|
| PostgreSQL 16 | 5432 | 5 CSDL: `gr2_core` 18 bảng, `gr2_qltn` 13, `gr2_cbtl` 8, `gr2_ltht` 5, `gr2_tgar` 8 |
| Redis 7 | 6379 | Phiên đăng nhập, hạn mức hỏi theo ngày, khóa chỉnh sửa bộ câu hỏi |
| RabbitMQ 3 | 5672 · 15672 | Hàng đợi tác vụ AI. Quản trị: http://localhost:15672 (gr2/gr2) |
| Qdrant | 6333 | Kho vector cho Trợ giảng ảo |
| SeaweedFS | 8333 · 9333 | Kho tệp tương thích S3. Dùng thay MinIO vì image MinIO không còn công khai |

Kiểm nhanh số bảng:

```bash
docker compose exec postgres psql -U gr2 -d gr2_core \
  -c "select count(*) from information_schema.tables where table_schema='public'"
```

Tạo lại bucket tệp sau khi xóa sạch dữ liệu:

```bash
echo "s3.bucket.create -name gr2-files" | docker compose exec -T storage weed shell -master=localhost:9333
```

Dựng lại CSDL từ đầu: `docker compose down -v && docker compose up -d` — script khởi tạo chỉ
chạy khi ổ đĩa còn trống, nên `down` thường (không `-v`) sẽ giữ nguyên dữ liệu cũ.

## Đọc trước khi viết mã

**[CONVENTIONS.md](CONVENTIONS.md)** — quy ước bắt buộc: tra đặc tả ở đâu, mã lỗi dùng thế nào, cấu trúc thư mục, cách đặt tên, thông điệp commit, và danh sách những điều không được làm.

## Danh mục mã lỗi sinh tự động

46 mã lỗi kèm câu thông báo tiếng Việt nguyên văn được sinh thẳng từ tài liệu, không ai gõ tay:

```bash
node code/scripts/gen-errors.mjs
```

Sinh ra `be/src/common/errors.ts` và `fe/src/api/errors.ts` giống hệt nhau. Sửa câu chữ thì sửa trong `docs/` rồi chạy lại.

## Nguồn đặc tả

Mọi quyết định nghiệp vụ nằm ở `docs/`, không nằm trong mã nguồn:

- Chức năng chi tiết: `docs/{feature}/srs/fc/FC.*.md` — Mục 7 có bảng từng ô nhập, kiểu điều khiển, ràng buộc và **câu thông báo lỗi nguyên văn**.
- Quy tắc nghiệp vụ và mã lỗi: `docs/{feature}/srs/MD.*.md`.
- Mô hình dữ liệu: `docs/{feature}/dbdiagram/{feature}.sql` — chạy trực tiếp để dựng CSDL.
- Wireframe: `docs/project-overview/html-wireframe/*.html`.
- Thứ tự thực hiện: `docs/_shared/sprint-roadmap.md`.

Câu thông báo lỗi phải lấy nguyên văn từ tài liệu, không tự viết lại.
