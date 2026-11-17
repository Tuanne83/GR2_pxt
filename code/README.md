# GR2 — Mã nguồn

| Thư mục | Nội dung | Ai làm |
|---|---|---|
| `be/` | Backend: Core LMS (NestJS + Prisma) và 4 dịch vụ AI (Python FastAPI) | Claude Code |
| `fe/` | Giao diện: React + Vite + TailwindCSS + shadcn/ui | Antigravity dựng màn hình; lớp gọi API do Claude Code sinh |

## Ranh giới giữa hai bên

- `be/` — chỉ Claude Code sửa.
- `fe/src/api/` — chỉ Claude Code sửa. Chứa kiểu dữ liệu sinh từ đặc tả OpenAPI của backend và các hook gọi API.
- `fe/src/pages/`, `fe/src/components/` — chỉ Antigravity sửa. Dựng màn hình theo wireframe và bảng chi tiết thành phần ở Mục 7 của từng file chức năng.
- `docs/` — tài liệu nghiệp vụ, không sửa trong lúc viết code.

## Khởi động hạ tầng

```bash
cd code
cp .env.example .env     # rồi điền JWT_SECRET
docker compose up -d
```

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
