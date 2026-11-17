---
type: srs-userflow
feature: project-overview
status: draft
stage: flow-approved
updated: 2026-11-09
links:
  - "docs/project-overview/brainstorms/gr2-ai-edtech-tong-quan.md"
  - "docs/_shared/project-profile.md"
  - "docs/ai-learning-path/ai-learning-path-brd.md"
  - "docs/ai-quiz-generation/ai-quiz-generation-brd.md"
  - "docs/ai-essay-grading/ai-essay-grading-brd.md"
  - "docs/ai-tutor-rag/ai-tutor-rag-brd.md"
---

# Tổng Quan Hệ Thống — User Flow Kiến Trúc & Hành Trình Người Dùng Toàn Dự Án (GR2 AI-Powered EdTech)

## 1. User Flow (tổng) — Mermaid Diagram

```mermaid
flowchart TD
    %% Khởi tạo & Điều hướng chung
    START(["Bắt đầu truy cập"]) --> SCR_01["SCR-01: Màn hình Đăng nhập"]
    SCR_01 --> DEC_AUTH{"Đăng nhập thành công?"}
    DEC_AUTH -->|"Sai mật khẩu / Chưa có tài khoản"| SCR_01_ERR["Báo lỗi thông tin đăng nhập"]
    SCR_01_ERR --> SCR_01
    DEC_AUTH -->|"Đúng thông tin"| DEC_ROLE{"Phân quyền vai trò?"}

    %% ==========================================
    %% HÀNH TRÌNH GIẢNG VIÊN (INSTRUCTOR JOURNEY)
    %% ==========================================
    DEC_ROLE -->|"Vai trò: Giảng viên"| SCR_02_GV["SCR-02: Dashboard Lớp học (GV)"]
    SCR_02_GV --> SCR_03_GV["SCR-03: Không gian Lớp học chi tiết (GV)"]
    SCR_03_GV -->|"Tải lên giáo trình / Slide PDF"| ACT_UPLOAD_DOC["Lưu trữ MinIO & Ingestion Qdrant"]

    %% Nhánh 1: Sinh trắc nghiệm AI
    SCR_03_GV -->|"Chọn: Sinh trắc nghiệm AI"| SCR_04["SCR-04: Cấu hình Sinh đề AI"]
    SCR_04 -->|"Nhập số câu, tỷ lệ độ khó, khoảng trang"| ACT_QUEUE_QUIZ["Đẩy job vào quiz_generation_queue"]
    ACT_QUEUE_QUIZ --> SCR_05_LOAD["Trạng thái: Đang xử lý ngầm (RabbitMQ)"]
    SCR_05_LOAD -->|"Hoàn tất sinh đề"| SCR_05["SCR-05: Trình duyệt & Sửa câu hỏi (Review Editor)"]
    SCR_05 -->|"Chỉnh sửa nội dung, đáp án đúng, phân loại nhãn"| ACT_SAVE_BANK["Lưu vào Ngân hàng đề Bộ môn (Shared Pool)"]
    ACT_SAVE_BANK --> SCR_06["SCR-06: Xuất bản bài kiểm tra cho lớp"]
    SCR_06 -->|"Bốc đề, đặt deadline, xuất bản"| ACT_SNAPSHOT_QUIZ["Đóng băng đề thi (Snapshot độc lập)"]

    %% Nhánh 2: Tạo bài tập tự luận có Barem
    SCR_03_GV -->|"Chọn: Tạo bài tự luận"| SCR_10["SCR-10: Thiết lập Đề bài & Barem"]
    SCR_10 -->|"Bấm 'AI gợi ý barem'"| ACT_SUGGEST_RUBRIC["AI đề xuất 3-5 tiêu chí phân cấp"]
    ACT_SUGGEST_RUBRIC --> SCR_10
    SCR_10 -->|"Khóa barem tổng = 10.0đ & Xuất bản"| ACT_PUBLISH_ESSAY["Xuất bản bài tập tự luận cho lớp"]

    %% Nhánh 3: Chấm tự luận & Duyệt điểm
    ACT_PUBLISH_ESSAY -.->|"Sinh viên nộp bài làm"| ACT_QUEUE_GRADE["Đẩy bài nộp vào grading_queue"]
    ACT_QUEUE_GRADE --> SCR_12["SCR-12: Không gian chấm bài 2 cột (Grading Workspace)"]
    SCR_12 -->|"Xem highlight câu văn, đối chiếu ảnh scan viết tay"| DEC_GRADE_APPROVE{"Quyết định duyệt điểm?"}
    DEC_GRADE_APPROVE -->|"Sửa điểm tiêu chí"| ACT_EDIT_GRADE["Cập nhật điểm & Ghi nhận nhận xét"]
    ACT_EDIT_GRADE --> SCR_12
    DEC_GRADE_APPROVE -->|"Duyệt tất cả & Công bố"| ACT_PUBLISH_GRADE["Công bố điểm cho cả lớp"]

    %% Nhánh 4: Giám sát Đào tạo & Thống kê
    SCR_03_GV -->|"Chọn: Báo cáo & Thống kê"| SCR_14["SCR-14: Bảng điều khiển Giám sát Đào tạo"]
    SCR_14 -->|"Xem tiến độ lộ trình lớp"| ACT_VIEW_ATRISK["Phát hiện sinh viên có cờ 'Cần trợ giúp'"]
    SCR_14 -->|"Xem Top 5 chủ đề thắc mắc"| ACT_VIEW_TOPIC["Phát hiện lỗ hổng kiến thức tuần qua"]
    ACT_VIEW_TOPIC -->|"Ghim câu trả lời chuẩn (Pinned FAQ)"| ACT_PIN_FAQ["AI ưu tiên trả lời theo mẫu của GV"]
    SCR_14 -->|"Tiếp nhận đơn phúc khảo"| ACT_RESOLVE_REGRADE["Xử lý phúc khảo & Bôi đỏ điểm sửa"]

    %% ==========================================
    %% HÀNH TRÌNH SINH VIÊN (STUDENT JOURNEY)
    %% ==========================================
    DEC_ROLE -->|"Vai trò: Sinh viên"| SCR_02_SV["SCR-02: Dashboard Môn học (SV)"]
    SCR_02_SV --> SCR_03_SV["SCR-03: Không gian Môn học (SV)"]

    %% Nhánh 1: Làm bài kiểm tra chẩn đoán & Sinh lộ trình
    SCR_03_SV -->|"Làm bài kiểm tra đầu vào"| SCR_07_DIAG["SCR-07: Làm bài Quiz chẩn đoán"]
    SCR_07_DIAG -->|"Nộp bài"| ACT_DIAG_SCORE["Lưu điểm & Bóc tách ma trận câu sai"]
    ACT_DIAG_SCORE --> SCR_08_SETUP["SCR-08: Form Thiết lập Mục tiêu Lộ trình"]
    SCR_08_SETUP -->|"Nhập điểm mục tiêu 5.0-10.0, thời gian 1-16 tuần"| ACT_QUEUE_LP["AI phân tích sinh lộ trình qua RabbitMQ"]
    ACT_QUEUE_LP --> SCR_08["SCR-08: Giao diện Lộ trình học tập theo tuần"]

    %% Nhánh 2: Học tuần & Hỏi Trợ giảng RAG
    SCR_08 -->|"Nhiệm vụ 1: Đọc slide bài giảng"| ACT_READ_SLIDE["Đọc Slide theo số trang gợi ý"]
    SCR_08 -->|"Nhiệm vụ 2: Bấm câu hỏi mẫu cần giải thích"| SCR_09["SCR-09: Cửa sổ Trợ giảng ảo RAG 24/7"]
    SCR_09 --> DEC_QUESTION{"Loại câu hỏi sinh viên gửi?"}
    DEC_QUESTION -->|"Hỏi lý thuyết / khái niệm"| ACT_RAG_DIRECT["Stream đáp án trực tiếp + Thẻ trích dẫn"]
    DEC_QUESTION -->|"Hỏi giải hộ bài tập / code"| ACT_RAG_SOCRATIC["Kích hoạt Socratic hỏi gợi mở từng bước"]
    DEC_QUESTION -->|"Câu hỏi ngoài giáo trình"| ACT_RAG_FALLBACK["Từ chối lịch sự bằng mẫu câu chuẩn"]
    ACT_RAG_DIRECT -->|"Click vào thẻ [Slide X, trang Y]"| ACT_OPEN_PDF["Mở PDF Viewer bên cạnh, cuộn đúng trang"]

    %% Nhánh 3: Kiểm chứng năng lực (Mastery Learning)
    SCR_08 -->|"Nhiệm vụ 3: Bắt đầu bài kiểm chứng năng lực"| SCR_07_TEST["SCR-07: Làm bài Mastery Test 5 câu"]
    SCR_07_TEST -->|"Nộp bài test"| DEC_MASTERY{"Kết quả điểm test?"}
    DEC_MASTERY -->|"Điểm đạt >= 70%"| ACT_PASS_MASTERY["Tích xanh Hoàn thành & Mở khóa tuần tiếp theo"]
    ACT_PASS_MASTERY --> SCR_08
    DEC_MASTERY -->|"Điểm chưa đạt < 70%"| ACT_FAIL_MASTERY["Khóa bước sau, hiển thị slide cần đọc lại"]
    ACT_FAIL_MASTERY --> DEC_RETRY{"Số lần thi lại?"}
    DEC_RETRY -->|"Lần thi 1 hoặc 2"| SCR_08
    DEC_RETRY -->|"Trượt >= 3 lần"| ACT_FLAG_ATRISK["Tự động gắn cờ 'Cần trợ giúp' báo Giảng viên"]
    ACT_FLAG_ATRISK --> SCR_08

    %% Nhánh 4: Nộp bài tự luận & Phúc khảo
    SCR_03_SV -->|"Đến hạn: Nộp bài tập tự luận"| SCR_11["SCR-11: Màn hình Nộp bài tự luận"]
    SCR_11 --> DEC_SUBMIT_TYPE{"Phương thức nộp bài?"}
    DEC_SUBMIT_TYPE -->|"Gõ Text/Markdown hoặc PDF số"| ACT_SUBMIT_TEXT["Lưu nội dung bài làm số hóa"]
    DEC_SUBMIT_TYPE -->|"Scan ảnh chụp bài viết tay"| ACT_SUBMIT_SCAN["Lưu ảnh scan gốc & Chạy bóc tách OCR"]
    ACT_SUBMIT_TEXT --> ACT_CHECK_PLAGIARISM["So khớp kiểm tra đạo văn nội bộ >= 80%"]
    ACT_SUBMIT_SCAN --> ACT_CHECK_PLAGIARISM
    ACT_CHECK_PLAGIARISM --> ACT_QUEUE_GRADE

    %% Nhận điểm & Phúc khảo
    ACT_PUBLISH_GRADE -.->|"Nhận thông báo điểm in-app"| SCR_13["SCR-13: Xem bảng điểm chi tiết & Bằng chứng"]
    SCR_13 --> DEC_REGRADE{"Có khiếu nại điểm không?"}
    DEC_REGRADE -->|"Hài lòng với kết quả"| END_SUCCESS(["Hoàn tất môn học"])
    DEC_REGRADE -->|"Thấy trừ điểm chưa thỏa đáng"| SCR_13_FORM["Gửi đơn phúc khảo: Chọn tiêu chí & Giải trình"]
    SCR_13_FORM --> ACT_RESOLVE_REGRADE
```

---

## 2. Danh sách Màn hình Toàn hệ thống (Screen Inventory)

| Mã màn hình | Tên màn hình | Vai trò | Chức năng chính & Thành phần giao diện | Trạng thái màn hình (States) |
|---|---|---|---|---|
| **SCR-01** | **Màn hình Đăng nhập (Login)** | GV, SV, Admin | Form nhập Email/Mã số, Mật khẩu, nút Đăng nhập, liên kết Quên mật khẩu. | Default, Validating, Error (sai thông tin). |
| **SCR-02** | **Trang chủ Dashboard (Home)** | GV, SV | Danh sách các lớp học phần trong kỳ, thanh tìm kiếm môn học, thông báo in-app mới nhất. | Default, Empty (chưa phân lớp), Loading. |
| **SCR-03** | **Không gian Lớp học chi tiết (Course Workspace)** | GV, SV | Header môn học, menu tab điều hướng: *Tài liệu, Đề trắc nghiệm, Bài tự luận, Lộ trình học, Trợ giảng AI, Báo cáo*. | Active tab view, Sub-menu navigation. |
| **SCR-04** | **Sinh đề trắc nghiệm AI (Quiz Generator)** | Giảng viên | Khu vực kéo thả file (PDF/Word $\le 20$MB), ô nhập số câu (1–50), thanh trượt tỷ lệ độ khó (Dễ/TB/Khó), chọn khoảng trang. | Uploading, Parsing, Config Ready, In-queue. |
| **SCR-05** | **Trình duyệt & Chỉnh sửa câu hỏi (Review Editor)** | Giảng viên | Danh sách thẻ câu hỏi (cards), ô chỉnh sửa text, chọn đáp án đúng (đơn/đa đáp án), nút thêm câu thủ công, nút Lưu kho đề. Khóa độc quyền 15p. | Locked editing, Read-only (khi bị trùng), Success. |
| **SCR-06** | **Ngân hàng đề & Xuất bản bài thi (Quiz Publishing)** | Giảng viên | Bộ lọc câu hỏi theo chương/độ khó, chọn câu hỏi vào đề thi, cài đặt thời gian làm bài, deadline, hạn đóng, nút Xuất bản. | Draft, Published (Snapshot created). |
| **SCR-07** | **Làm bài kiểm tra trắc nghiệm (Take Quiz)** | Sinh viên | Đồng hồ đếm ngược, danh sách câu hỏi trắc nghiệm, bảng điều hướng câu hỏi, nút Nộp bài, modal xác nhận nộp. | In-progress, Warning (sắp hết giờ), Submitted. |
| **SCR-08** | **Thiết lập & Xem Lộ trình học tập (Learning Pathway)** | Sinh viên | Form đặt mục tiêu điểm & thời gian; giao diện lộ trình theo tuần (Checklist nhiệm vụ, nút mở Trợ giảng, nút làm bài test kiểm chứng, nút Tái cân bằng). | Analyzing (queue), Active path, At-risk flag, Completed. |
| **SCR-09** | **Cửa sổ Trợ giảng ảo RAG (AI Tutor Workspace)** | Sinh viên | Thanh bên quản lý danh sách phiên chat (đa phiên); khung chat tin nhắn streaming SSE; thẻ trích dẫn tài liệu; panel PDF Viewer 2 cột mở đúng trang. | Streaming, Idle, Out-of-scope refusal, PDF view open. |
| **SCR-10** | **Tạo bài tập tự luận & Barem (Essay Setup)** | Giảng viên | Form nhập đề bài, deadline, hạn đóng; nút *"AI gợi ý barem"*; bảng cấu hình 1–10 tiêu chí phân cấp (tổng 10.0đ). | Editing, AI Generating Rubric, Published. |
| **SCR-11** | **Nộp bài tập tự luận (Essay Submission)** | Sinh viên | Trình soạn thảo Text/Markdown trực tiếp, khu vực tải tệp PDF văn bản số, khu vực tải ảnh scan bài viết tay; nút Xác nhận nộp để chấm. | Draft saved, Uploaded, Locked for grading. |
| **SCR-12** | **Không gian chấm bài 2 cột (Grading Workspace)** | Giảng viên | *Cột trái:* Bài làm sinh viên (highlight câu văn) hoặc chế độ xem song song ảnh scan bài viết tay gốc cạnh text OCR; *Cột phải:* Barem điểm, nút sửa điểm, nút Duyệt tất cả. | Grading in-progress, Plagiarism flagged, Published. |
| **SCR-13** | **Xem kết quả & Phúc khảo tự luận (Review & Regrade)** | Sinh viên | Bảng điểm chi tiết từng tiêu chí kèm nhận xét và câu văn trích dẫn; nút Gửi phúc khảo; form chọn tiêu chí và nhập giải trình (20–1.000 ký tự). | Graded, Regrade pending, Regraded (bôi đỏ). |
| **SCR-14** | **Bảng điều khiển Giám sát Đào tạo (Instructor Dashboard)** | Giảng viên | Biểu đồ tiến độ lộ trình học của lớp (danh sách cờ "Cần trợ giúp"); biểu đồ Top 5 chủ đề thắc mắc; danh mục câu hỏi ghim (Pinned FAQ). | Aggregated view (100% anonymized), Interactive FAQ. |

---

## 3. Phân chia Flow chi tiết (Flow Grouping)

Toàn bộ hệ thống GR2 được bóc tách thành **6 Flow nghiệp vụ con** phục vụ việc thiết kế giao diện và đặc tả chi tiết:

1. **`flow-auth-navigation` (Xác thực & Điều hướng lớp học):**
   - *Phạm vi:* `SCR-01` $\rightarrow$ `SCR-02` $\rightarrow$ `SCR-03`.
   - *Mục tiêu:* Đăng nhập tài khoản trường cấp, phân quyền chuyển hướng GV/SV, quản lý lớp học phần trong kỳ.
2. **`flow-instructor-quiz-gen` (Sinh trắc nghiệm AI & Quản lý Ngân hàng đề):**
   - *Phạm vi:* `SCR-04` $\rightarrow$ `SCR-05` $\rightarrow$ `SCR-06`.
   - *Mục tiêu:* Upload bài giảng, AI sinh câu hỏi ngầm, duyệt trên Review Editor có khóa 15p, lưu kho Shared Pool bộ môn, xuất bản bài thi snapshot.
3. **`flow-student-adaptive-learning` (Lộ trình học tập thích ứng cá nhân hóa):**
   - *Phạm vi:* `SCR-07` (Quiz chẩn đoán) $\rightarrow$ `SCR-08` (Thiết lập mục tiêu & Lộ trình tuần) $\rightarrow$ `SCR-07` (Mastery Test $\ge 70\%$).
   - *Mục tiêu:* Chẩn đoán ma trận câu sai, phân bổ nhiệm vụ học theo tuần, kiểm chứng mở khóa Mastery Learning, cảnh báo trượt $\ge 3$ lần.
4. **`flow-student-rag-tutor` (Trợ giảng ảo RAG & Trích dẫn tương tác):**
   - *Phạm vi:* `SCR-09` (Không gian chat đa phiên, PDF Viewer 2 cột, Socratic Prompting).
   - *Mục tiêu:* Trả lời lý thuyết kèm trích dẫn mở trang PDF, hỏi ngược gợi mở khi gặp bài tập, từ chối câu hỏi ngoài giáo trình.
5. **`flow-instructor-essay-grading` (Chấm tự luận theo Barem & Phúc khảo):**
   - *Phạm vi:* `SCR-10` $\rightarrow$ `SCR-11` $\rightarrow$ `SCR-12` $\rightarrow$ `SCR-13`.
   - *Mục tiêu:* Tạo barem có AI gợi ý, nộp bài số/scan viết tay, kiểm tra đạo văn $\ge 80\%$, chấm ngầm trích xuất bằng chứng, duyệt 2 cột đối chiếu ảnh gốc, phúc khảo trực tuyến.
6. **`flow-instructor-analytics-dashboard` (Giám sát đào tạo & Ghim câu trả lời chuẩn):**
   - *Phạm vi:* `SCR-14`.
   - *Mục tiêu:* Báo cáo tiến độ lộ trình (cờ At-risk), báo cáo Top 5 chủ đề thắc mắc ẩn danh, ghim câu trả lời FAQ.

---

## 4. Scenario Coverage Matrix (Ma trận Kịch bản Nghiệp vụ)

| Tình huống / Ngã rẽ | Phân loại kịch bản | Hành vi hệ thống & Điều hướng màn hình |
|---|---|---|
| **Giảng viên tải file bài giảng scan ảnh thuần (không có chữ)** | Negative | `SCR-04` chặn tải lên, hiển thị thông báo `E-QG-02`: *"File không có dữ liệu văn bản đọc được"*, giữ nguyên màn hình cấu hình. |
| **Hai giảng viên cùng mở 1 bộ câu hỏi trắc nghiệm vừa sinh** | Boundary | Giảng viên thứ nhất mở `SCR-05` được cấp khóa chỉnh sửa độc quyền; Giảng viên thứ hai mở cùng lúc chuyển sang chế độ **Read-only** kèm thông báo `E-QG-05`. |
| **Sinh viên làm bài kiểm chứng năng lực đạt 8.0/10 ($\ge 70\%$)** | Happy Path | Hệ thống tự động đánh dấu tích xanh hoàn thành chủ đề trên `SCR-08`, cập nhật thanh tiến độ và mở khóa nhiệm vụ của tuần tiếp theo. |
| **Sinh viên làm bài kiểm chứng năng lực trượt lần thứ 3 ($< 70\%$)** | Edge Case | Hệ thống khóa bước tiếp theo, hiển thị slide cần đọc lại; đồng thời tự động kích hoạt gắn cờ *"Cần trợ giúp"* trên `SCR-14` của Giảng viên. |
| **Sinh viên hỏi giải bài tập về nhà trên Trợ giảng ảo** | Edge Case | `SCR-09` phát hiện intent bài tập, kích hoạt chế độ **Socratic**: AI từ chối cho code/đáp án, gợi ý công thức và hỏi ngược từng bước tư duy. |
| **Sinh viên click vào thẻ trích dẫn `[Slide Chương 2, trang 14]`** | Happy Path | `SCR-09` mở thanh panel PDF Viewer bên phải màn hình, tải file slide và tự động cuộn đến chính xác trang 14 kèm highlight từ khóa. |
| **Phát hiện 2 bài làm tự luận trong lớp có độ tương đồng $\ge 80\%$** | Negative | Hệ thống tự động gắn cờ *"Nghi vấn đạo văn"* màu đỏ trên danh sách bài nộp của `SCR-12` để Giảng viên thẩm định trước khi duyệt điểm. |
| **Sinh viên nộp bài viết tay dạng ảnh chụp scan mờ chữ** | Degraded | `SCR-12` hiển thị cảnh báo độ tin cậy OCR $< 80\%$, cho phép Giảng viên đọc ảnh chụp gốc bên cột trái để chấm và ghi đè điểm thủ công vào barem cột phải. |
| **Giảng viên bấm "Duyệt tất cả & Công bố điểm" khi có bài bị lỗi AI** | Edge Case | `SCR-12` hiển thị modal cảnh báo: chỉ duyệt và công bố các bài đã chấm thành công; các bài bị `Chấm lỗi` được giữ lại danh sách chờ để xử lý riêng. |

