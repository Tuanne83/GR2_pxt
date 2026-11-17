# GR2 — Nền tảng Học tập Trực tuyến tích hợp AI

Đồ án tốt nghiệp kỹ sư, Trường Công nghệ Thông tin và Truyền thông, Đại học Bách Khoa Hà Nội.

**Đề tài:** Nghiên cứu và xây dựng nền tảng học tập trực tuyến tích hợp AI (GenAI/LLM) theo kiến trúc Microservice.

Hệ thống gồm một dịch vụ quản lý học tập cốt lõi và bốn phân hệ AI chuyên biệt, tách rời nhau để các tác vụ AI độ trễ cao không làm nghẽn luồng người dùng.

---

## Bốn phân hệ AI

| Mã | Tên | Làm gì |
|---|---|---|
| `QLTN` | Sinh đề trắc nghiệm | Đọc bài giảng PDF, sinh câu hỏi theo ba mức Bloom, giảng viên duyệt rồi lưu ngân hàng |
| `CBTL` | Chấm bài tự luận | Chấm theo barem từng tiêu chí, trích câu văn làm bằng chứng, phát hiện tương đồng trong lớp |
| `TGAR` | Trợ giảng ảo | Hỏi đáp trên đúng học liệu của lớp, trả lời kèm trích dẫn số trang, từ chối khi ngoài phạm vi |
| `LTHT` | Lộ trình học tập | Sinh lộ trình theo tuần từ kết quả làm bài, kiểm chứng năng lực từng chặng, tái cân bằng khi chậm |

Hai phân hệ nền: `AUTH` (xác thực, phân quyền) và `LMSC` (học vụ, lớp học phần, kho tài liệu, cấu hình).

Mọi hoạt động đánh giá đều **gắn với chuẩn đầu ra của môn học**, bóc tách từ đề cương học phần. Hệ thống cảnh báo khi câu hỏi không khớp chương đã ánh xạ, hoặc khi hình thức đánh giá không đúng ma trận trong đề cương.

---

## Công nghệ

| Tầng | Công nghệ |
|---|---|
| Giao diện | ReactJS, Vite, TailwindCSS, shadcn/ui |
| Core LMS | NestJS (TypeScript), Prisma ORM |
| Bốn dịch vụ AI | Python 3.10+, FastAPI |
| Dữ liệu | PostgreSQL 16 (mỗi dịch vụ một CSDL riêng), Redis, Qdrant, kho tệp tương thích S3 |
| Trao đổi | RabbitMQ |
| Vận hành | Docker, Docker Compose |

Mô hình AI chưa chốt nhà cung cấp — xem câu hỏi mở trong `docs/project-overview/brainstorms/gr2-ai-edtech-tong-quan.md`.

---

## Cấu trúc kho

```
GR2/
├── docs/        Tài liệu nghiệp vụ — nguồn sự thật cho mọi quyết định
├── code/        Mã nguồn (xem code/README.md để biết ranh giới làm việc)
│   ├── be/      Backend
│   └── fe/      Giao diện
└── .claude/     Bộ công cụ hỗ trợ AI: skill, quy tắc, agent rà soát
```

---

## Trạng thái

**Tài liệu: xong.** 6 phân hệ, 46 chức năng chi tiết, 45 use case, 5 mô hình dữ liệu kèm 52 bảng và file SQL chạy được, 4 sơ đồ tuần tự, 4 sơ đồ vòng đời thực thể, sơ đồ kiến trúc hệ thống.

**Mã nguồn: đang bắt đầu.** Sprint 0 — dựng hạ tầng và phân hệ xác thực.

Chưa có: wireframe cho 4 phân hệ AI, user story, kịch bản kiểm thử.

---

## Tài liệu nên đọc trước

| Mục đích | Đường dẫn |
|---|---|
| Bối cảnh dự án, thuật ngữ, công nghệ | [docs/_shared/project-profile.md](docs/_shared/project-profile.md) |
| Thứ tự thực hiện 46 chức năng qua 7 sprint | [docs/_shared/sprint-roadmap.md](docs/_shared/sprint-roadmap.md) |
| Sơ đồ kiến trúc, dịch vụ nào dùng kho dữ liệu nào | [docs/_shared/d2-architect/](docs/_shared/d2-architect/) |
| Lịch sử thay đổi tài liệu | [docs/_shared/changelog.md](docs/_shared/changelog.md) |

Mỗi phân hệ có cấu trúc giống nhau trong `docs/{phân-hệ}/`:

- `srs/MD.*.md` — mô tả phân hệ: các bước, quy tắc nghiệp vụ, điều kiện nghiệm thu, bảng mã lỗi
- `srs/fc/FC.*.md` — chức năng chi tiết: luồng cơ bản, luồng thay thế, luồng ngoại lệ, và **Mục 7** mô tả từng ô nhập kèm câu thông báo lỗi nguyên văn
- `srs/*-erd.md` · `srs/*-flows.md` · `srs/*-states.md` — mô hình dữ liệu, luồng tương tác, vòng đời thực thể
- `dbdiagram/*.sql` — chạy trực tiếp để dựng CSDL
- `usecases/` — use case chuẩn Cockburn

---

## Quy ước khi viết mã

Quyết định nghiệp vụ sống trong `docs/`, không sống trong mã nguồn. Khi cần biết một ràng buộc, một con số hay một câu thông báo, đọc tài liệu thay vì tự đặt ra.

**Câu thông báo lỗi lấy nguyên văn** từ Mục 7 của file chức năng. Chúng đã được chuẩn hóa tiếng Việt và gắn với mã lỗi cụ thể (`E-AU-01`, `E-QG-03`...), hiển thị sai chữ là sai đặc tả.

Mã nguồn do hai agent cùng viết trên hai vùng tách biệt — ranh giới ghi trong [code/README.md](code/README.md).
