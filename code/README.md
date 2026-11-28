# GR2 — Mã nguồn

| Thư mục | Nội dung | Ai làm |
|---|---|---|
| `be/` | Backend: Core LMS (NestJS + Prisma) và 4 dịch vụ AI (Python FastAPI) | Claude Code |
| `fe/` | Giao diện: React + Vite + TailwindCSS + shadcn/ui | Antigravity dựng màn hình; lớp gọi API do Claude Code sinh |

## Ranh giới giữa hai bên

- `be/` — chỉ Claude Code sửa.
- `fe/src/api/`, `fe/src/routes/*Route.tsx` — chỉ Claude Code sửa. Tầng gọi API và các container nối màn hình với backend.
- `fe/src/pages/`, `fe/src/components/` — chỉ Antigravity sửa. Dựng màn hình theo wireframe và bảng chi tiết thành phần ở Mục 7 của từng file chức năng.
- `giaotiep/` — bàn giao giữa hai bên. Việc cần làm cho mỗi nhịp ghi ở đây.
- `docs/` — tài liệu nghiệp vụ, không sửa trong lúc viết code.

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
