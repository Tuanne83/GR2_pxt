---
type: sprint-roadmap
project: GR2 — AI Learning Platform
status: approved
updated: 2026-11-15
author: Senior Business Analyst (@senior-ba)
links:
  - docs/_shared/project-profile.md
  - docs/project-overview/srs/project-overview-erd.md
  - docs/project-overview/usecases/project-overview-usecase-index.md
  - docs/ai-quiz-generation/usecases/ai-quiz-generation-usecase-index.md
  - docs/ai-tutor-rag/usecases/ai-tutor-rag-usecase-index.md
  - docs/ai-learning-path/usecases/ai-learning-path-usecase-index.md
  - docs/ai-essay-grading/usecases/ai-essay-grading-usecase-index.md
---

# Lộ trình Phát triển & Thứ tự Hoàn thành 100% Chức năng theo Sprint — Đồ án GR2

> **Đề tài:** Nghiên cứu & Xây dựng Nền tảng Học tập Trực tuyến tích hợp AI theo Kiến trúc Microservice.  
> **Sinh viên thực hiện:** Phạm Xuân Tuấn — MSSV: 20236010 — Lớp ICT K65 — ĐHBK Hà Nội.  
> **Giáo viên hướng dẫn:** ThS. Nguyễn Mạnh Tuấn — Khoa Khoa học Máy tính, Trường CNTT&TT (SoICT).  
> **Nguyên tắc lộ trình:** Giữ nguyên **100% (46/46 Chức năng chi tiết — FC)** trên cả 6 phân hệ (`AUTH`, `LMSC`, `TGAR`, `QLTN`, `CBTL`, `LTHT`), sắp xếp theo **thứ tự phụ thuộc kỹ thuật & nghiệp vụ từ `#01` đến `#45`** qua **7 Sprint (14 tuần)**.

---

## 1. Chiến lược Triển khai Tuần tự (Dependency-First Execution)

```mermaid
flowchart LR
    S0["Sprint 0 (T1-2): Hạ tầng & AUTH (#01-#04)"] --> S1["Sprint 1 (T3-4): Core LMSC (#05-#11, #08b)"]
    S1 --> S2["Sprint 2 (T5-6): Trợ giảng RAG (#12-#18)"]
    S2 --> S3["Sprint 3 (T7-8): Sinh Trắc nghiệm (#19-#28)"]
    S3 --> S4["Sprint 4 (T9-10): Chấm Tự luận (#29-#37)"]
    S4 --> S5["Sprint 5 (T11-12): Lộ trình Học tập (#38-#45)"]
    S5 --> S6["Sprint 6 (T13-14): Tích hợp E2E, Docker & Demo"]
```

1. **Làm xong dứt điểm từng tầng phụ thuộc:** Core (`AUTH` $\rightarrow$ `LMSC`) phải hoàn thành trước để cung cấp người dùng, phân quyền, lớp học, danh mục chương và kho tài liệu PDF cho 4 phân hệ AI.
2. **Mỗi Sprint hoàn thành trọn vẹn 1 phân hệ từ A đến Z:** Từ cấu hình/tạo dữ liệu $\rightarrow$ xử lý AI/worker $\rightarrow$ thao tác người dùng cuối $\rightarrow$ thống kê/phúc khảo/giám sát.
3. **Database-per-service chuẩn ngay từ Sprint 0:** Khởi tạo đủ schema cho cả Core và 4 AI services để không phải sửa cấu trúc CSDL giữa chừng.

---

## 2. Bảng Thứ tự Hoàn thành Toàn bộ 46/46 Chức năng (`#01` → `#45`, kèm `#08b`)

| Thứ tự | Mã FC | Tên chức năng | Phân hệ | Sprint | Phụ thuộc trực tiếp |
|---|---|---|---|---|---|
| **#01** | [FC.AUTH.DNH](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/project-overview/srs/fc/FC.AUTH.DNH.md) | Đăng nhập, đăng xuất và điều hướng phân quyền | `AUTH` | Sprint 0 | Hạ tầng DB + Redis |
| **#02** | [FC.AUTH.DMK](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/project-overview/srs/fc/FC.AUTH.DMK.md) | Kích hoạt tài khoản lần đầu và đổi mật khẩu cá nhân | `AUTH` | Sprint 0 | `#01` |
| **#03** | [FC.AUTH.CPT](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/project-overview/srs/fc/FC.AUTH.CPT.md) | Cấp phát tài khoản người dùng đơn lẻ và hàng loạt | `AUTH` | Sprint 0 | `#01`, `#02` |
| **#04** | [FC.AUTH.QLT](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/project-overview/srs/fc/FC.AUTH.QLT.md) | Tra cứu, đặt lại mật khẩu và khóa/mở khóa tài khoản | `AUTH` | Sprint 0 | `#03` |
| **#05** | [FC.LMSC.DMH](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/project-overview/srs/fc/FC.LMSC.DMH.md) | Quản lý danh mục Học kỳ, Khoa/Viện và Môn học | `LMSC` | Sprint 1 | `#01` (Admin) |
| **#06** | [FC.LMSC.MLH](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/project-overview/srs/fc/FC.LMSC.MLH.md) | Mở lớp học phần và phân công giảng viên | `LMSC` | Sprint 1 | `#03`, `#05` |
| **#07** | [FC.LMSC.GDS](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/project-overview/srs/fc/FC.LMSC.GDS.md) | Ghi danh và quản lý danh sách sinh viên lớp học phần | `LMSC` | Sprint 1 | `#03`, `#06` |
| **#08** | [FC.LMSC.DMC](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/project-overview/srs/fc/FC.LMSC.DMC.md) | Quản lý danh mục chương môn học | `LMSC` | Sprint 1 | `#05`, `#06` |
| **#08b** | [FC.LMSC.CDR](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/project-overview/srs/fc/FC.LMSC.CDR.md) | Quản lý chuẩn đầu ra môn học (tải đề cương, bóc tách bằng AI, duyệt) | `LMSC` | Sprint 1 | `#05`, `#06` |
| **#09** | [FC.LMSC.TLH](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/project-overview/srs/fc/FC.LMSC.TLH.md) | Quản lý tài liệu học phần (kho chung của lớp) | `LMSC` | Sprint 1 | `#06`, `#08` |
| **#10** | [FC.LMSC.KGL](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/project-overview/srs/fc/FC.LMSC.KGL.md) | Truy cập Dashboard và Không gian lớp học phần | `LMSC` | Sprint 1 | `#06`, `#07`, `#09` |
| **#11** | [FC.LMSC.CHH](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/project-overview/srs/fc/FC.LMSC.CHH.md) | Cấu hình tính năng AI, hạn mức và giám sát hệ thống | `LMSC` | Sprint 1 | `#06`, `#10` |
| **#12** | [FC.TGAR.KTT](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/ai-tutor-rag/srs/fc/FC.TGAR.KTT.md) | Quản lý kho tri thức tài liệu lớp học (lập chỉ mục vector) | `TGAR` | Sprint 2 | `#09`, `#11` |
| **#13** | [FC.TGAR.HDS](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/ai-tutor-rag/srs/fc/FC.TGAR.HDS.md) | Hỏi đáp học liệu dạng luồng (SSE) và điều tiết phong cách sư phạm | `TGAR` | Sprint 2 | `#12` |
| **#14** | [FC.TGAR.TDP](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/ai-tutor-rag/srs/fc/FC.TGAR.TDP.md) | Đối chiếu trích dẫn tương tác trên trình xem PDF 2 cột | `TGAR` | Sprint 2 | `#13` |
| **#15** | [FC.TGAR.QLP](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/ai-tutor-rag/srs/fc/FC.TGAR.QLP.md) | Quản lý phiên trò chuyện đa chủ đề và xóa mềm ẩn danh | `TGAR` | Sprint 2 | `#13` |
| **#16** | [FC.TGAR.DGP](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/ai-tutor-rag/srs/fc/FC.TGAR.DGP.md) | Đánh giá chất lượng câu trả lời và gợi ý câu hỏi tiếp theo | `TGAR` | Sprint 2 | `#13` |
| **#17** | [FC.TGAR.GHM](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/ai-tutor-rag/srs/fc/FC.TGAR.GHM.md) | Quản lý và ghim câu trả lời chuẩn của giảng viên | `TGAR` | Sprint 2 | `#13`, `#16` |
| **#18** | [FC.TGAR.TKV](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/ai-tutor-rag/srs/fc/FC.TGAR.TKV.md) | Bảng điều khiển thống kê chủ đề thắc mắc ẩn danh | `TGAR` | Sprint 2 | `#15`, `#16` |
| **#19** | [FC.QLTN.TBG](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/ai-quiz-generation/srs/fc/FC.QLTN.TBG.md) | Tải bài giảng và cấu hình sinh đề (3 mức Bloom) | `QLTN` | Sprint 3 | `#08`, `#09`, `#11` |
| **#20** | [FC.QLTN.TTD](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/ai-quiz-generation/srs/fc/FC.QLTN.TTD.md) | Theo dõi tiến độ sinh đề (RabbitMQ Worker) | `QLTN` | Sprint 3 | `#19` |
| **#21** | [FC.QLTN.DUY](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/ai-quiz-generation/srs/fc/FC.QLTN.DUY.md) | Duyệt và chỉnh sửa bộ câu hỏi (`EditLock`) | `QLTN` | Sprint 3 | `#20` |
| **#22** | [FC.QLTN.LNH](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/ai-quiz-generation/srs/fc/FC.QLTN.LNH.md) | Lưu câu hỏi vào ngân hàng | `QLTN` | Sprint 3 | `#21` |
| **#23** | [FC.QLTN.TKN](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/ai-quiz-generation/srs/fc/FC.QLTN.TKN.md) | Tra cứu ngân hàng câu hỏi | `QLTN` | Sprint 3 | `#22` |
| **#24** | [FC.QLTN.SCH](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/ai-quiz-generation/srs/fc/FC.QLTN.SCH.md) | Sửa câu hỏi trong ngân hàng (sinh phiên bản mới) | `QLTN` | Sprint 3 | `#23` |
| **#25** | [FC.QLTN.TBK](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/ai-quiz-generation/srs/fc/FC.QLTN.TBK.md) | Thiết lập bài kiểm tra cho lớp | `QLTN` | Sprint 3 | `#23` |
| **#26** | [FC.QLTN.XBN](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/ai-quiz-generation/srs/fc/FC.QLTN.XBN.md) | Xuất bản bài kiểm tra (đóng băng bản chụp) | `QLTN` | Sprint 3 | `#25` |
| **#27** | [FC.QLTN.LAM](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/ai-quiz-generation/srs/fc/FC.QLTN.LAM.md) | Làm bài trắc nghiệm (tính giờ, auto-save, chấm tự động) | `QLTN` | Sprint 3 | `#26` |
| **#28** | [FC.QLTN.KQ](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/ai-quiz-generation/srs/fc/FC.QLTN.KQ.md) | Xem kết quả và lời giải thích | `QLTN` | Sprint 3 | `#27` |
| **#29** | [FC.CBTL.TDB](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/ai-essay-grading/srs/fc/FC.CBTL.TDB.md) | Thiết lập đề bài tự luận và cấu hình barem điểm | `CBTL` | Sprint 4 | `#10`, `#11` |
| **#30** | [FC.CBTL.LNB](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/ai-essay-grading/srs/fc/FC.CBTL.LNB.md) | Làm bài, tự động lưu nháp và nộp bài tự luận | `CBTL` | Sprint 4 | `#29` |
| **#31** | [FC.CBTL.CTD](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/ai-essay-grading/srs/fc/FC.CBTL.CTD.md) | Chấm điểm tự động theo barem, trích bằng chứng & kiểm tra tương đồng | `CBTL` | Sprint 4 | `#30` |
| **#32** | [FC.CBTL.QLC](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/ai-essay-grading/srs/fc/FC.CBTL.QLC.md) | Quản lý tiến độ chấm và danh sách bài nộp của lớp | `CBTL` | Sprint 4 | `#31` |
| **#33** | [FC.CBTL.KGC](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/ai-essay-grading/srs/fc/FC.CBTL.KGC.md) | Thẩm định và chấm điểm trên không gian 2 cột | `CBTL` | Sprint 4 | `#32` |
| **#34** | [FC.CBTL.DCD](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/ai-essay-grading/srs/fc/FC.CBTL.DCD.md) | Đối chiếu nghi vấn đạo văn nội bộ lớp | `CBTL` | Sprint 4 | `#32` |
| **#35** | [FC.CBTL.CBD](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/ai-essay-grading/srs/fc/FC.CBTL.CBD.md) | Phê duyệt hàng loạt và công bố điểm cả lớp | `CBTL` | Sprint 4 | `#33`, `#34` |
| **#36** | [FC.CBTL.XPK](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/ai-essay-grading/srs/fc/FC.CBTL.XPK.md) | Xem điểm chi tiết kèm bằng chứng và gửi yêu cầu phúc khảo | `CBTL` | Sprint 4 | `#35` |
| **#37** | [FC.CBTL.GPK](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/ai-essay-grading/srs/fc/FC.CBTL.GPK.md) | Giải quyết phúc khảo và cập nhật điểm bôi đỏ | `CBTL` | Sprint 4 | `#36` |
| **#38** | [FC.LTHT.TMT](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/ai-learning-path/srs/fc/FC.LTHT.TMT.md) | Thiết lập mục tiêu và khởi tạo lộ trình | `LTHT` | Sprint 5 | `#08`, `#10`, `#11` |
| **#39** | [FC.LTHT.TDT](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/ai-learning-path/srs/fc/FC.LTHT.TDT.md) | Theo dõi lộ trình học tập theo tuần | `LTHT` | Sprint 5 | `#38` |
| **#40** | [FC.LTHT.HTG](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/ai-learning-path/srs/fc/FC.LTHT.HTG.md) | Hỏi trợ giảng ảo từ nhiệm vụ lộ trình | `LTHT` | Sprint 5 | `#13`, `#39` |
| **#41** | [FC.LTHT.KCN](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/ai-learning-path/srs/fc/FC.LTHT.KCN.md) | Làm bài kiểm tra kiểm chứng năng lực | `LTHT` | Sprint 5 | `#27`, `#39` |
| **#42** | [FC.LTHT.DGK](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/ai-learning-path/srs/fc/FC.LTHT.DGK.md) | Đánh giá kết quả kiểm chứng và hướng dẫn ôn tập | `LTHT` | Sprint 5 | `#41` |
| **#43** | [FC.LTHT.TCB](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/ai-learning-path/srs/fc/FC.LTHT.TCB.md) | Tái cân bằng lộ trình thích ứng | `LTHT` | Sprint 5 | `#42` |
| **#44** | [FC.LTHT.TLL](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/ai-learning-path/srs/fc/FC.LTHT.TLL.md) | Tạo lại lộ trình mới và xem lịch sử lưu trữ | `LTHT` | Sprint 5 | `#39`, `#43` |
| **#45** | [FC.LTHT.GSL](file:///Users/tuanpham/Documents/HUST/2026.1/GR2/docs/ai-learning-path/srs/fc/FC.LTHT.GSL.md) | Giám sát lộ trình lớp học (cảnh báo cờ đỏ cho Giảng viên) | `LTHT` | Sprint 5 | `#39`, `#43` |

---

## 3. Kế hoạch Chi tiết 7 Sprint (14 Tuần — Phủ 100% Chức năng)

### Sprint 0 (Tuần 1 – 2): Hạ tầng Microservices & Toàn bộ `AUTH` (`#01` → `#04`)
> **Mục tiêu:** Dựng hạ tầng Docker Compose, xuất DDL CSDL cho toàn hệ thống và hoàn thành 100% phân hệ Xác thực & Quản trị Tài khoản.

* **Thứ tự thực hiện:**
  1. **Hạ tầng & CSDL:** Khởi tạo monorepo/multirepo (`frontend`, `core-service`, `ai-tutor-service`, `ai-quiz-service`, `ai-grading-service`, `ai-path-service`), `docker-compose.yml` (PostgreSQL, Redis, RabbitMQ, Qdrant) và chạy `/dbdiagram` xuất PostgreSQL DDL.
  2. **`#01` `FC.AUTH.DNH`:** API Đăng nhập JWT, đăng xuất, điều hướng đúng vai trò (`Admin`, `Giảng viên`, `Sinh viên`). **KHÔNG** tự động khóa tài khoản khi nhập sai nhiều lần — xem `BR-05` của `MD.AUTH`; sai thông tin chỉ trả thông báo chung `E-AU-01`.
  3. **`#02` `FC.AUTH.DMK`:** Bắt buộc đổi mật khẩu lần đầu cho tài khoản `pending_activation` (9–64 ký tự), đổi mật khẩu cá nhân và thu hồi các phiên cũ.
  4. **`#03` `FC.AUTH.CPT`:** Admin cấp phát tài khoản đơn lẻ và import hàng loạt qua file Excel (sinh mật khẩu tạm).
  5. **`#04` `FC.AUTH.QLT`:** Admin tra cứu danh sách tài khoản, đặt lại mật khẩu tạm, khóa/mở khóa tài khoản và thu hồi phiên.
* **DoD:** Cả 4 FC của `AUTH` chạy thông suốt với DB thật; có thể cấp phát hàng loạt tài khoản mẫu cho 3 vai trò để dùng cho các Sprint sau.

---

### Sprint 1 (Tuần 3 – 4): Toàn bộ Core LMS `LMSC` (`#05` → `#11`)
> **Mục tiêu:** Hoàn thành 100% xương sống Học vụ, Lớp học phần, Danh mục chương, Kho tài liệu chung và Bảng cấu hình AI.

* **Thứ tự thực hiện:**
  1. **`#05` `FC.LMSC.DMH`:** Quản lý danh mục Học kỳ, Khoa/Viện, Môn học.
  1. **`#08b` `FC.LMSC.CDR`:** Quản lý chuẩn đầu ra môn học — bổ sung 2026-11-17 theo yêu cầu đối chiếu đề thi với chuẩn đầu ra. Đánh số `#08b` ngay sau `#08 FC.LMSC.DMC` vì cùng là danh mục cấp môn do giảng viên duy trì, giữ nguyên số thứ tự của 37 chức năng phía sau để mọi tham chiếu cũ không bị lệch.
  2. **`#06` `FC.LMSC.MLH`:** Mở lớp học phần, phân công giảng viên phụ trách, đổi giảng viên và kết thúc lớp.
  3. **`#07` `FC.LMSC.GDS`:** Ghi danh sinh viên vào lớp (đơn lẻ / import Excel) và rút sinh viên (`studying` / `withdrawn`).
  4. **`#08` `FC.LMSC.DMC`:** Quản lý danh mục chương môn học (tối đa 50 chương/môn, ẩn khi đã được sử dụng).
  5. **`#09` `FC.LMSC.TLH`:** Kho tài liệu học phần dùng chung của lớp (upload PDF $\le 50\text{ MB}$, kiểm tra `has_text_layer`, gán chương, thay phiên bản, xóa mềm).
  6. **`#10` `FC.LMSC.KGL`:** Dashboard và Không gian lớp học phần cho Giảng viên & Sinh viên.
  7. **`#11` `FC.LMSC.CHH`:** Màn hình Admin cấu hình công tắc AI 2 cấp (Toàn trường $\leftrightarrow$ Cấp lớp), hạn mức sử dụng và giám sát sức khỏe Microservices.
* **DoD:** Hoàn thành 7/7 FC của `LMSC`; dữ liệu lớp, chương và PDF bài giảng sẵn sàng cấp cho 4 AI services.

---

### Sprint 2 (Tuần 5 – 6): Toàn bộ `ai-tutor-rag` (`TGAR`: `#12` → `#18`)
> **Mục tiêu:** Hoàn thành 100% phân hệ Trợ giảng ảo RAG (từ lập chỉ mục, chat streaming 2 cột, ghim FAQ đến thống kê câu hỏi ẩn danh).

* **Thứ tự thực hiện:**
  1. **`#12` `FC.TGAR.KTT`:** Pipeline tự động trích xuất text PDF, chunking, embedding và lập chỉ mục vào Qdrant/pgvector kèm metadata (`class_id`, `topic_id`, `page_number`) khi tải tài liệu từ `#09`.
  2. **`#13` `FC.TGAR.HDS`:** Pipeline hỏi đáp RAG streaming (SSE), kiểm soát hạn mức ngày, điều tiết phong cách sư phạm (trực tiếp / gợi mở).
  3. **`#14` `FC.TGAR.TDP`:** Giao diện 2 cột đối chiếu trích dẫn tương tác (bấm vào trích dẫn tự nhảy tới đúng trang trên trình xem PDF).
  4. **`#15` `FC.TGAR.QLP`:** Quản lý phiên trò chuyện đa chủ đề, đổi tên, xóa mềm ẩn danh.
  5. **`#16` `FC.TGAR.DGP`:** Đánh giá Thích / Không thích câu trả lời và hiển thị gợi ý câu hỏi tiếp theo.
  6. **`#17` `FC.TGAR.GHM`:** Giảng viên quản lý và ghim câu trả lời chuẩn (FAQ) cho lớp.
  7. **`#18` `FC.TGAR.TKV`:** Bảng điều khiển thống kê chủ đề/chương có nhiều thắc mắc ẩn danh nhất cho Giảng viên.
* **DoD:** Hoàn thành 7/7 FC của `TGAR`; thời gian phản hồi token đầu tiên $\le 2\text{s}$, trích dẫn chuẩn số trang PDF.

---

### Sprint 3 (Tuần 7 – 8): Toàn bộ `ai-quiz-generation` (`QLTN`: `#19` → `#28`)
> **Mục tiêu:** Hoàn thành 100% phân hệ Sinh trắc nghiệm AI, Ngân hàng câu hỏi có phiên bản, Xuất bản đóng băng đề và Thi trực tuyến.

* **Thứ tự thực hiện:**
  1. **`#19` `FC.QLTN.TBG`:** Chọn bài giảng (tải mới hoặc lấy từ kho `#09`) và cấu hình sinh đề theo 3 mức Bloom (Nhận biết / Thông hiểu / Vận dụng).
  2. **`#20` `FC.QLTN.TTD`:** Hàng đợi sinh đề bất đồng bộ qua RabbitMQ và màn hình theo dõi tiến độ job.
  3. **`#21` `FC.QLTN.DUY`:** Trình duyệt và chỉnh sửa bộ câu hỏi (`EditLock` độc quyền, đổi thứ tự, nhân bản, lưu bản nháp).
  4. **`#22` `FC.QLTN.LNH`:** Kiểm tra hợp lệ đáp án và lưu câu hỏi vào ngân hàng câu hỏi.
  5. **`#23` `FC.QLTN.TKN`:** Tra cứu, lọc ngân hàng câu hỏi theo môn, chương, mức Bloom.
  6. **`#24` `FC.QLTN.SCH`:** Sửa câu hỏi trong ngân hàng theo cơ chế sinh phiên bản mới (không làm hỏng đề đã thi).
  7. **`#25` `FC.QLTN.TBK`:** Thiết lập bài kiểm tra cho lớp (chọn câu hỏi từ ngân hàng, thời lượng, hạn mở/đóng).
  8. **`#26` `FC.QLTN.XBN`:** Xuất bản bài kiểm tra và đóng băng bản chụp đề thi (`ExamQuestion` snapshot).
  9. **`#27` `FC.QLTN.LAM`:** Sinh viên làm bài thi có đồng hồ đếm ngược, tự động lưu lựa chọn và chấm điểm tự động (all-or-nothing).
  10. **`#28` `FC.QLTN.KQ`:** Xem kết quả, đáp án đúng và lời giải thích chi tiết (mở theo hạn đóng đề hoặc khi giảng viên đóng sớm).
* **DoD:** Hoàn thành 10/10 FC của `QLTN`; luồng sinh đề $\le 60\text{s}$ không đơ UI; bản chụp đề thi cô lập hoàn toàn với chỉnh sửa ngân hàng.

---

### Sprint 4 (Tuần 9 – 10): Toàn bộ `ai-essay-grading` (`CBTL`: `#29` → `#37`)
> **Mục tiêu:** Hoàn thành 100% phân hệ Chấm tự luận theo Barem 10 điểm, Đối chiếu đạo văn, Công bố điểm và Phúc khảo bôi đỏ.

* **Thứ tự thực hiện:**
  1. **`#29` `FC.CBTL.TDB`:** Thiết lập đề bài tự luận, hạn nộp/hạn phúc khảo (mặc định 7 ngày) và cấu hình 1–10 tiêu chí barem (tổng đúng `10.0`).
  2. **`#30` `FC.CBTL.LNB`:** Sinh viên làm bài trực tiếp hoặc nộp PDF, tự động lưu nháp mỗi 30 giây.
  3. **`#31` `FC.CBTL.CTD`:** AI chấm đề xuất từng tiêu chí kèm trích dẫn câu văn bằng chứng (`evidence`) và tính tương đồng ngữ nghĩa nội bộ lớp.
  4. **`#32` `FC.CBTL.QLC`:** Giảng viên theo dõi tiến độ chấm của AI và danh sách bài nộp của lớp (lọc bài lỗi / nghi vấn đạo văn).
  5. **`#33` `FC.CBTL.KGC`:** Không gian chấm bài 2 cột (Teacher-in-the-loop): tô màu bằng chứng bên trái, ghi đè điểm & nhận xét bên phải.
  6. **`#34` `FC.CBTL.DCD`:** Hộp thoại đối chiếu song song 2 bài nộp nghi vấn đạo văn ($\ge 80\%$), bôi đỏ đoạn trùng lặp.
  7. **`#35` `FC.CBTL.CBD`:** Phê duyệt hàng loạt, xem phổ điểm và công bố bảng điểm cả lớp.
  8. **`#36` `FC.CBTL.XPK`:** Sinh viên xem điểm chi tiết kèm bằng chứng và gửi đơn phúc khảo theo tiêu chí ($\ge 20$ ký tự).
  9. **`#37` `FC.CBTL.GPK`:** Giảng viên giải quyết đơn phúc khảo trên không gian 2 cột, lưu `SCORE_CHANGE_LOG` và bôi đỏ điểm mới.
* **DoD:** Hoàn thành 9/9 FC của `CBTL`; điểm AI luôn ở trạng thái chờ duyệt trước khi công bố, lịch sử phúc khảo được ghi vết đầy đủ.

---

### Sprint 5 (Tuần 11 – 12): Toàn bộ `ai-learning-path` (`LTHT`: `#38` → `#45`)
> **Mục tiêu:** Hoàn thành 100% phân hệ Lộ trình học tập cá nhân hóa và liên kết chéo với Trợ giảng RAG + Trắc nghiệm kiểm chứng.

* **Thứ tự thực hiện:**
  1. **`#38` `FC.LTHT.TMT`:** Sinh viên khảo sát mục tiêu điểm số, quỹ giờ/tuần và AI sinh lộ trình các chặng tuần theo danh mục chương (`#08`).
  2. **`#39` `FC.LTHT.TDT`:** Bảng điều khiển lộ trình theo tuần, hiển thị nhiệm vụ đọc tài liệu và đánh dấu hoàn thành.
  3. **`#40` `FC.LTHT.HTG`:** Nút hỏi nhanh Trợ giảng ảo ngay từ nhiệm vụ lộ trình (truyền ngữ cảnh chương sang `#13`).
  4. **`#41` `FC.LTHT.KCN`:** Làm bài kiểm tra kiểm chứng năng lực cuối chặng (ngưỡng đạt $\ge 70\%$, chấm all-or-nothing).
  5. **`#42` `FC.LTHT.DGK`:** Đánh giá kết quả kiểm chứng, mở khóa chặng tiếp theo hoặc gợi ý nội dung cần ôn tập.
  6. **`#43` `FC.LTHT.TCB`:** Tự động tái cân bằng lộ trình thích ứng khi sinh viên trễ hạn tuần hoặc chưa đạt kiểm chứng.
  7. **`#44` `FC.LTHT.TLL`:** Tạo lại lộ trình mới khi đổi mục tiêu và xem lịch sử các lộ trình đã lưu trữ.
  8. **`#45` `FC.LTHT.GSL`:** Giảng viên giám sát tiến độ lộ trình cả lớp và lọc sinh viên có cờ đỏ Cần trợ giúp.
* **DoD:** Hoàn thành 8/8 FC của `LTHT`; tổng cộng **46/46 FC** trên toàn hệ thống đã hoàn tất về mặt tính năng.

---

### Sprint 6 (Tuần 13 – 14): Tích hợp E2E, Đóng gói Docker, Báo cáo GR2 & Golden Demo
> **Mục tiêu:** Kiểm thử tích hợp toàn diện giữa 6 phân hệ, đóng gói 1-click run bằng Docker Compose, hoàn thiện quyển báo cáo GR2 và diễn tập bảo vệ.

* **Nội dung công việc:**
  * **Kiểm thử tích hợp E2E liên phân hệ:** Xác minh các luồng nối chéo (`TLH` $\rightarrow$ `KTT`, `HTG` $\rightarrow$ `HDS`, `CHH` bật/tắt AI 2 cấp, `DMK` thu hồi phiên, mã lỗi chuẩn `E-*`).
  * **Đóng gói Triển khai (DevOps):** `Dockerfile` tối ưu cho từng service, `docker-compose.prod.yml` và script Seed Data mẫu (1 Admin, 2 Giảng viên, 10 Sinh viên, 2 Môn học kèm slide PDF + đề mẫu).
  * **Hoàn thiện Quyển Báo cáo Đồ án GR2:** Bám sát bộ tài liệu BA đã chốt (ERD, Use Case, SRS MD/FC, User Flow, Roadmap).
  * **Diễn tập Golden Demo Script (10 phút):** Chuẩn bị dữ liệu chạy thật và video dự phòng offline.

---

## 4. Ma trận Phân bổ Khối lượng theo Tech Stack

| Tầng Công nghệ | Thành phần & Nhiệm vụ chính | Các công nghệ khuyến nghị |
|---|---|---|
| **Web Frontend (UI)** | • Giao diện Admin quản trị tài khoản, học vụ, cấu hình AI (`SCR-AD-01`..`03`)<br>• Giao diện Giảng viên: Không gian lớp, duyệt câu hỏi, chấm 2 cột, giám sát lộ trình (`SCR-QG-02`, `SCR-EG-04`)<br>• Giao diện Sinh viên: Chatbot RAG 2 cột, làm bài thi, nộp tự luận, lộ trình tuần (`SCR-09`, `SCR-12`, `SCR-QG-05`, `SCR-LP-02`) | • **ReactJS** + **Vite**<br>• **TailwindCSS** + **shadcn/ui**<br>• **Lucide React** (icons)<br>• **react-pdf** (xem file PDF) |
| **Core LMS Backend** | • Xác thực JWT, phân quyền RBAC (`AUTH`)<br>• Quản trị học vụ, lớp học phần, chương, kho tài liệu, cấu hình AI (`LMSC`)<br>• Phát tín hiệu qua Message Queue khi tải PDF / yêu cầu sinh đề / chấm bài | • **NestJS** (TypeScript) — chốt 2026-11-17<br>• **Prisma ORM** (PostgreSQL) |
| **AI Services (Python)** | • `ai-tutor-service`: Lập chỉ mục RAG, Streaming chat SSE (`TGAR`)<br>• `ai-quiz-service`: Đọc PDF, prompt LLM sinh trắc nghiệm Bloom, RabbitMQ consumer (`QLTN`)<br>• `ai-grading-service`: Chấm tự luận theo rubric, tính tương đồng ngữ nghĩa đạo văn (`CBTL`)<br>• `ai-path-service`: Sinh lộ trình, tái cân bằng thích ứng, kiểm chứng (`LTHT`) | • **Python 3.10+** + **FastAPI**<br>• **LangChain** / **LlamaIndex**<br>• **PyMuPDF** (đọc PDF)<br>• **Google Gemini API** / **OpenAI API** / **Ollama** |
| **Database & Infrastructure** | • PostgreSQL 16 (Core + AI schemas)<br>• Vector DB: Qdrant hoặc pgvector<br>• RabbitMQ 3 (hàng đợi bất đồng bộ)<br>• Redis (session, `EditLock`)<br>• Docker & Docker Compose | • **Docker** & **Docker Compose**<br>• **PostgreSQL 16**, **RabbitMQ 3**, **Redis**, **Qdrant** |

---

## 5. Kịch bản Demo Hội đồng Đồ án (Golden Demo Script — 10 Phút)

1. **Cảnh 1 — Khởi động & Quản trị Lớp học (2 phút):** Admin mở `SCR-AD-03` (`FC.LMSC.CHH`) cho thấy trạng thái các Microservices và công tắc AI 2 cấp $\rightarrow$ Giảng viên vào lớp, tải slide PDF lên kho tài liệu (`FC.LMSC.TLH`) và hệ thống tự động lập chỉ mục cho Trợ giảng AI (`FC.TGAR.KTT`).
2. **Cảnh 2 — Sinh trắc nghiệm Tự động bằng AI (3 phút):** Giảng viên cấu hình sinh đề theo 3 mức Bloom (`FC.QLTN.TBG`) $\rightarrow$ theo dõi tiến độ RabbitMQ (`FC.QLTN.TTD`) $\rightarrow$ duyệt/sửa câu hỏi (`FC.QLTN.DUY`) $\rightarrow$ lưu ngân hàng và xuất bản đề đóng băng (`FC.QLTN.XBN`).
3. **Cảnh 3 — Trải nghiệm Sinh viên: Thi, Hỏi Trợ giảng RAG & Lộ trình (3 phút):** Sinh viên làm bài thi tính giờ và nhận điểm (`FC.QLTN.LAM`) $\rightarrow$ mở Trợ giảng AI hỏi đáp streaming và bấm vào trích dẫn để PDF nhảy đúng trang (`FC.TGAR.HDS`, `FC.TGAR.TDP`) $\rightarrow$ xem chặng tuần trong Lộ trình cá nhân (`FC.LTHT.TDT`).
4. **Cảnh 4 — Chấm Tự luận theo Barem & Đối chiếu Đạo văn (2 phút):** Giảng viên mở hộp thoại Đối chiếu đạo văn song song $\ge 80\%$ (`FC.CBTL.DCD`) $\rightarrow$ vào Không gian chấm 2 cột xem bằng chứng trích dẫn, điều chỉnh điểm và công bố (`FC.CBTL.KGC`, `FC.CBTL.CBD`).

---

## 6. Chiến lược Quản trị Rủi ro Kỹ thuật (Fallback Plan)

1. **Hết hạn ngạch hoặc API LLM chậm khi demo:** Cài sẵn **Ollama** (`llama3:8b` hoặc `qwen2.5:7b`) chạy local để fallback offline 100%.
2. **Tối ưu tiến độ khi triển khai đủ 45 FC:** Giữ nguyên phạm vi dữ liệu đầu vào ở dạng Text/PDF có text layer (không mở rộng OCR chữ viết tay ảnh chụp) và dùng thư viện UI có sẵn (`shadcn/ui`) để rút ngắn thời gian dựng màn hình cho các FC phụ trợ.
