---
type: d2-architect-index
status: draft
updated: 2026-11-17
links:
  - docs/_shared/project-profile.md
  - docs/_shared/sprint-roadmap.md
  - docs/project-overview/brainstorms/gr2-ai-edtech-tong-quan.md
  - docs/project-overview/srs/project-overview-erd.md
  - docs/ai-tutor-rag/srs/ai-tutor-rag-erd.md
---

# Kiến trúc hệ thống GR2 — Index sơ đồ D2

## Sơ đồ

| Slug | Phạm vi | Khối | Dịch vụ ngoài | Updated |
|---|---|---|---|---|
| [gr2-system-architecture](gr2-system-architecture.svg) | Toàn hệ thống: Core LMS + 4 phân hệ AI + kho dữ liệu | 5 | 1 (LLM API) | 2026-11-17 |

<img src="gr2-system-architecture.svg" alt="Kiến trúc hệ thống GR2">

## Các khối

| Khối | Thành phần | Ghi chú |
|---|---|---|
| Người dùng | Quản trị viên, Giảng viên, Sinh viên | 3 vai trò theo `project-profile.md` Mục 2 |
| Core LMS Service (`AUTH` + `LMSC`) | API Gateway · Xác thực & Phiên đăng nhập · Học vụ, Lớp học phần & Cấu hình AI · Tài liệu học phần & Thông báo · PostgreSQL riêng | Dịch vụ quản lý học tập cốt lõi, phản hồi người dùng tức thì |
| Phân hệ AI | QLTN (sinh đề) · CBTL (chấm tự luận) · LTHT (lộ trình) · TGAR (trợ giảng RAG) — mỗi phân hệ 1 worker và 1 PostgreSQL riêng | Database-per-service theo `sprint-roadmap.md` nguyên tắc 3 |
| RabbitMQ | Hàng đợi tác vụ AI và sự kiện nghiệp vụ | Tách tác vụ AI độ trễ cao (10–30 giây) khỏi luồng người dùng |
| Kho dữ liệu dùng chung | Redis · Qdrant (Vector DB) · MinIO/S3 | Dùng chéo giữa Core LMS và các phân hệ AI |
| Dịch vụ ngoài | LLM API (Gemini / OpenAI / Ollama) | Nhà cung cấp chính thức chưa chốt — OQ-2 của brainstorm tổng quan |

## Service dùng kho dữ liệu nào

| Service | PostgreSQL riêng | Redis | Qdrant | MinIO/S3 | RabbitMQ | LLM API |
|---|---|---|---|---|---|---|
| Core LMS (`AUTH` + `LMSC`) | ✅ | ✅ kiểm tra & thu hồi phiên | — | ✅ giáo trình, slide | ✅ đẩy tác vụ, nhận kết quả | — |
| QLTN — Sinh đề trắc nghiệm | ✅ | — | — | ✅ đọc giáo trình nguồn | ✅ | ✅ sinh câu hỏi theo mức Bloom |
| CBTL — Chấm bài tự luận | ✅ | — | — | ✅ đọc tệp bài nộp | ✅ | ✅ chấm theo barem, trích bằng chứng |
| LTHT — Lộ trình học tập | ✅ | — | — | — | ✅ | ✅ soạn chặng lộ trình |
| TGAR — Trợ giảng RAG | ✅ | ✅ đếm hạn mức hỏi theo ngày | ✅ lập chỉ mục & tìm theo ngữ nghĩa | ✅ mở PDF đối chiếu trích dẫn | ✅ | ✅ sinh câu trả lời kèm trích dẫn |

## Luồng chính

| Luồng | Mô tả |
|---|---|
| Truy cập hệ thống | Cả 3 vai trò vào qua API Gateway của Core LMS; Xác thực kiểm tra phiên trên Redis, lưu vết phiên trên PostgreSQL của Core |
| Giao tác vụ AI | Core LMS đẩy yêu cầu vào RabbitMQ và phản hồi người dùng ngay; worker của phân hệ AI nhận và xử lý ngầm |
| Trả kết quả AI | Worker báo xong hoặc lỗi qua RabbitMQ; Core LMS sinh thông báo trong ứng dụng cho người dùng |
| Sự kiện nghiệp vụ | Core LMS phát `CourseMaterialRemoved`, `CourseMaterialReplaced`, `ClassInstructorChanged` sang các phân hệ AI để đồng bộ |
| Hỏi đáp có dẫn nguồn | TGAR tìm đoạn tài liệu trên Qdrant, gọi LLM sinh câu trả lời, mở PDF gốc trên MinIO/S3 để đối chiếu trích dẫn |

## Nguồn dữ liệu

- Hạ tầng công nghệ: [project-profile.md](../project-profile.md) Mục 1
- Phân rã service và nguyên tắc database-per-service: [sprint-roadmap.md](../sprint-roadmap.md)
- Luồng bất đồng bộ và vai trò RabbitMQ: [gr2-ai-edtech-tong-quan.md](../../project-overview/brainstorms/gr2-ai-edtech-tong-quan.md)
- Phiên đăng nhập trên Redis: [project-overview-erd.md](../../project-overview/srs/project-overview-erd.md) mục Ghi chú
- Vector trên Qdrant và cơ chế đồng bộ: [ai-tutor-rag-erd.md](../../ai-tutor-rag/srs/ai-tutor-rag-erd.md) mục Ghi chú
