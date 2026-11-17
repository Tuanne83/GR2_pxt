---
type: project-profile
status: draft
updated: 2026-11-09
links:
  - "GR2 - PXT - 20236010.md"
  - "t_ng_quan_d_n_gr2.md"
  - "docs/_shared/sprint-roadmap.md"
---

# Project Profile — Đồ án GR2 (AI-Powered EdTech)

> Kho thông tin ngữ cảnh cấp dự án dùng chung cho toàn bộ workspace BA. Các skill sau khi chạy sẽ đọc tài liệu này để hiểu bối cảnh và quy chuẩn thuật ngữ, không hỏi lại người dùng.

## 1. Domain & Bối cảnh dự án

- **Tên đề tài:** Nghiên cứu và Xây dựng Nền tảng Học tập Trực tuyến tích hợp AI (GenAI/LLM) theo Kiến trúc Microservice.
- **Lĩnh vực:** Công nghệ Giáo dục (EdTech), Quản lý Học tập (LMS), Tích hợp Mô hình Ngôn ngữ Lớn (LLM/GenAI) và Hệ thống Phân tán (Microservice).
- **Môi trường & Bậc học:** Bậc Đại học, Khối ngành Kỹ thuật / Công nghệ Thông tin (tập trung vào tài liệu chuyên sâu slide/giáo trình và bài tập tự luận có barem điểm rõ ràng).
- **Hạ tầng công nghệ chính:** Microservices, Docker, RabbitMQ (Message Queue), PostgreSQL, Redis, Qdrant (Vector DB), LLM APIs / Ollama.
- **Ngôn ngữ và khung ứng dụng (chốt 2026-11-17):** Core LMS dùng **NestJS** (TypeScript) với Prisma ORM; 4 dịch vụ AI dùng **Python 3.10+ với FastAPI**; giao diện dùng **ReactJS + Vite + TailwindCSS + shadcn/ui**. Chọn NestJS để Core và giao diện chung TypeScript, và vì cấu trúc module cùng cơ chế phân quyền của nó khớp với yêu cầu phân quyền theo vai trò của `MD.AUTH`.

## 2. Người dùng & Thuật ngữ quy ước

| Nhóm người dùng | Thuật ngữ trong tài liệu | Ghi chú vai trò | Ngày cập nhật |
|---|---|---|---|
| Quản trị viên | **Admin** | Quản lý toàn hệ thống, tạo tài khoản, quản lý danh mục, phân lớp theo kỳ. | 2026-11-09 |
| Giảng viên | **Giảng viên (Instructor)** | Tải bài giảng, duyệt sinh trắc nghiệm, tạo barem, duyệt điểm AI đề xuất, công bố điểm. | 2026-11-09 |
| Sinh viên | **Sinh viên (Student)** | Vào lớp học, làm bài trắc nghiệm, nộp bài tự luận, xem điểm/bằng chứng, hỏi Trợ giảng AI. | 2026-11-09 |

## 3. Quy chuẩn nghiệp vụ cốt lõi

- **Ngôn ngữ hệ thống:** Tiếng Việt (giao diện, thông báo lỗi, câu chữ nghiệp vụ).
- **Phương thức nộp bài:** Nhập Text/Markdown trực tiếp hoặc PDF văn bản (digital text). Chữ viết tay đưa vào P2.
- **Cơ chế nộp & nộp lại:** Sinh viên được nộp lại đến khi hết Hạn đóng; bản nộp sau ghi đè và xóa bản trước; bài đã chuyển sang trạng thái Đang chấm hoặc Đã chấm thì bị khóa, không được nộp lại.
- **Nguyên tắc chấm điểm:** Tuân thủ mô hình Teacher-in-the-loop (AI chấm đề xuất, Giảng viên duyệt); điểm thi chỉ hiển thị cho sinh viên sau khi Giảng viên bấm Công bố điểm; điểm sửa sau công bố được bôi đỏ trên màn hình giảng viên.
- **Thang điểm:** Thang điểm 10.0, làm tròn đến số thập phân thứ nhất.

## 4. Ghi chú khác

| Câu hỏi | Trả lời chốt | Ngày | Skill ghi nhận |
|---|---|---|---|
| Kênh thông báo? | Tạm thời chỉ thông báo nội bộ (In-app), chưa gửi email/SMS ngoài. | 2026-11-09 | `/brainstorm` |
| Xử lý khi tắt trình duyệt? | Xử lý tài liệu bị hủy, hiển thị Đã hủy/Lỗi, yêu cầu tải lại. | 2026-11-09 | `/brainstorm` |
| Xung đột sửa bộ câu hỏi? | Khóa tài nguyên, chỉ cho phép 1 giảng viên sửa 1 bộ câu hỏi tại 1 thời điểm. | 2026-11-09 | `/brainstorm` |

