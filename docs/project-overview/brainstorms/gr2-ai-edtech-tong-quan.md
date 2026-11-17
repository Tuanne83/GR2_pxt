---
type: brainstorm
feature: project-overview
status: draft
updated: 2026-11-09
links:
  - "GR2 - PXT - 20236010.md"
  - "t_ng_quan_d_n_gr2.md"
---

# Hệ thống Hỗ trợ Học tập & Đánh giá Tích hợp AI (AI-Powered EdTech) theo Kiến trúc Microservice

## 1. Idea Seed

Đồ án tốt nghiệp / Đồ án GR2 của sinh viên Phạm Xuân Tuấn (Đại học Bách Khoa Hà Nội): Nghiên cứu và xây dựng ứng dụng Web hỗ trợ học tập trực tuyến tích hợp AI (GenAI/LLM) theo kiến trúc Microservice. Hệ thống đảm bảo phân tách độc lập giữa các dịch vụ quản lý học tập cốt lõi (Core LMS Service) và các dịch vụ AI chuyên biệt (AI Content Generator, AI Grading & Tutor Service), giao tiếp đồng bộ qua RESTful API và bất đồng bộ qua Message Queue (RabbitMQ).

## 2. Context

- **Bối cảnh thực tế:** Giảng viên đại học tốn rất nhiều thời gian soạn câu hỏi trắc nghiệm, chấm bài tự luận và giải đáp thắc mắc lặp đi lặp lại. Sinh viên gặp vướng mắc khi tự học ngoài giờ không có người hỗ trợ ngay lập tức.
- **Pain point khi dùng ChatGPT/AI bên ngoài:**
  - Quy trình đứt gãy (manual workflow): Phải copy-paste qua lại thủ công giữa tài liệu, ChatGPT, Word, Form và sổ điểm.
  - Ảo giác kiến thức (hallucination): AI ngoài trả lời bằng tri thức internet chung, không bám sát giáo trình slide của môn học.
  - Điểm số trôi dạt (grading inconsistency): Cùng một bài làm nhưng hỏi 2 lần có thể ra 2 mức điểm khác nhau do prompt tự do.
  - Quá tải xử lý hàng loạt: Không thể copy 60–100 bài luận của cả lớp vào chatbox mà không bị timeout hay nghẽn hệ thống.
- **Tại sao chọn bậc Đại học (Khối CNTT/Kỹ thuật):**
  - Tài liệu bài giảng có cấu trúc học thuật rõ ràng (slide, giáo trình PDF 20–50 trang), chứa nhiều thuật ngữ kỹ thuật chuyên sâu — môi trường lý tưởng để thử nghiệm kỹ thuật RAG.
  - Bài tập tự luận dạng phân tích khái niệm, so sánh kiến trúc/giải thuật có tiêu chí đúng/sai rõ ràng theo barem (Rubric Decomposition), giúp AI chấm định lượng minh bạch.
- **Kiến trúc giải quyết bài toán:** Tách các tác vụ AI ngốn CPU/RAM và có độ trễ cao (10–30s) sang AI worker độc lập xử lý ngầm qua RabbitMQ; Core LMS vẫn hoạt động trơn tru.

## 3. User Types (preliminary)

| User Type | Pain Point | Primary Need |
|---|---|---|
| **Giảng viên (Instructor)** | Tốn hàng chục giờ soạn đề trắc nghiệm và đọc bài tự luận; chấm bài dễ mệt mỏi dẫn tới thiếu nhất quán; sinh viên hỏi câu hỏi trùng lặp liên tục. | Tự động sinh ngân hàng câu hỏi từ slide bài giảng; trợ lý AI chấm tự luận sơ bộ theo barem kèm bằng chứng trích dẫn để duyệt nhanh; giảm thời gian giải đáp thắc mắc cơ bản. |
| **Sinh viên (Student)** | Tự học gặp chỗ khó không có ai giải đáp ngay; nộp bài tự luận lâu có điểm; nhận điểm số nhưng không biết cụ thể sai ở đâu và cách sửa; lo lắng AI chấm sai/bất công. | Trợ giảng ảo 24/7 trả lời bám sát giáo trình (có dẫn số trang); biết rõ điểm chi tiết từng tiêu chí kèm lý do trừ điểm; có quyền gửi yêu cầu phúc khảo nếu thấy điểm chưa thỏa đáng. |
| **Quản trị viên (Admin)** | Khó khăn khi khởi tạo và đồng bộ tài khoản, lớp học đầu mỗi học kỳ; cần quyền kiểm soát tổng thể và giải quyết sự cố kỹ thuật. | Quản lý danh mục, tạo và cấp phát tài khoản tập trung, phân lớp theo kỳ học, có toàn quyền can thiệp hệ thống khi cần. |

## 4. Capabilities Breakdown

### P0 — Must Have (Phạm vi cốt lõi GR2)
- **Quản lý tài khoản & phân lớp:** Admin tạo tài khoản tập trung, hệ thống tự sinh mật khẩu; gán sinh viên vào các lớp học theo từng học kỳ.
- **Sinh trắc nghiệm tự động từ tài liệu:** Giảng viên upload tài liệu (PDF, Word, Text); AI trích xuất nội dung và sinh tối đa 50 câu hỏi trắc nghiệm (mỗi câu 4–6 đáp án, hỗ trợ câu đơn/đa đáp án đúng, có lời giải thích).
- **Ngân hàng câu hỏi & Tạo bài thi:** Giảng viên duyệt/sửa/xóa từng câu hỏi trước khi lưu vào ngân hàng câu hỏi; tạo bài kiểm tra cho lớp kèm hạn nộp (Deadline) và hạn đóng (Close date).
- **Chấm tự luận theo Barem (Rubric):** Giảng viên cấu hình barem tiêu chí chi tiết; sinh viên nộp bài (Text/Markdown hoặc PDF văn bản); AI bóc tách bài làm, chấm theo từng tiêu chí, trích dẫn bằng chứng và đề xuất nhận xét.
- **Cơ chế Teacher-in-the-loop & Công bố điểm:** Giảng viên duyệt bảng điểm do AI đề xuất; chỉ khi giảng viên bấm "Công bố điểm" thì sinh viên mới thấy điểm; giảng viên sửa điểm sau công bố được bôi đỏ trên giao diện giảng viên và gửi thông báo cho sinh viên.
- **Trợ giảng ảo RAG (AI Tutor):** Chatbot trả lời câu hỏi của sinh viên dựa sát vào tài liệu giáo trình của lớp, trích dẫn số trang tài liệu; từ chối trả lời nếu nội dung nằm ngoài tài liệu.
- **Xử lý bất đồng bộ qua RabbitMQ:** Đẩy bài nộp và tác vụ sinh đề vào hàng đợi tin nhắn; hệ thống Core LMS phản hồi tức thì cho người dùng trong khi AI worker xử lý ngầm.

### P1 — Should Have (Hoàn thiện trải nghiệm & Nghiệp vụ sâu)
- **Cơ chế nộp lại bài:** Sinh viên được phép nộp lại bài tập cho đến khi hết hạn đóng (bản nộp sau ghi đè và xóa bản trước); không cho nộp lại nếu bài đã ở trạng thái Đang chấm hoặc Đã chấm.
- **Cơ chế kích hoạt chấm:** Sinh viên bấm "Xác nhận nộp để chấm" thì bài được đẩy vào hàng đợi chấm ngay; nếu sinh viên không bấm thì khi đến hạn đóng hệ thống tự động đẩy bài vào chấm.
- **Quy trình phúc khảo (Regrade Request):** Sinh viên gửi yêu cầu phúc khảo bài tự luận trong thời hạn giảng viên cấu hình; giảng viên xem xét, điều chỉnh điểm/barem và công bố lại.
- **Khóa chỉnh sửa đồng thời:** Tại một thời điểm chỉ cho phép 1 giảng viên chỉnh sửa 1 bộ câu hỏi trắc nghiệm để tránh xung đột dữ liệu.
- **Semantic Caching (Redis):** Cache ngữ nghĩa kết quả chấm cho các câu trả lời tương đồng >95% (tạm giữ để đánh giá hiệu năng và rủi ro công bằng).
- **Thống kê thắc mắc sinh viên:** Bảng dashboard tổng hợp các câu hỏi sinh viên hay hỏi trợ giảng ảo để giảng viên nắm được lỗ hổng kiến thức của lớp.

### P2 — Nice to Have (Chức năng mở rộng / Dự phòng chuyển sang GR3)
- **Nhận diện chữ viết tay (Handwritten OCR):** Cho phép sinh viên chụp ảnh bài làm viết tay tải lên; hệ thống nhận dạng OCR tiếng Việt thành văn bản trước khi đưa vào AI chấm (đặt ở cuối danh sách ưu tiên: thực hiện nếu còn thời gian trong GR2, nếu không kịp sẽ chuyển sang đồ án tốt nghiệp GR3).
- **Thông báo qua Email:** Gửi email thông báo điểm và kết quả phúc khảo qua dịch vụ ngoài (tạm thời chỉ dùng thông báo in-app trong GR2).
- **Export báo cáo:** Xuất bảng điểm và thống kê đề thi ra Excel/PDF.

## 5. Core Flows (Happy Path)

### 5.1 Luồng 1: Admin Khởi tạo Người dùng & Phân lớp học
1. Admin đăng nhập vào hệ thống quản trị.
2. Admin tạo danh sách tài khoản (Giảng viên, Sinh viên) và danh mục môn học; hệ thống tự sinh mật khẩu ngẫu nhiên cho từng tài khoản.
3. Admin tạo các lớp học phần theo học kỳ và gán sinh viên cùng giảng viên phụ trách vào lớp tương ứng.
4. Giảng viên và sinh viên đăng nhập bằng tài khoản được cấp, có thể tự đổi mật khẩu cá nhân.

```
┌─────────┐                ┌─────────────────┐                ┌──────────────┐
│  Admin  │ ─────────────► │ API Gateway/LMS │ ─────────────► │  PostgreSQL  │
└─────────┘ Tạo user/lớp   └─────────────────┘ Lưu CSDL       └──────────────┘
                                    │
                                    ▼
                         Sinh mật khẩu mặc định
                                    │
                                    ▼
                         Phân quyền theo Role
```

### 5.2 Luồng 2: Giảng viên Tạo Đề Trắc nghiệm Tự động từ Tài liệu
1. Giảng viên vào lớp học, chọn chức năng "Sinh đề trắc nghiệm bằng AI".
2. Giảng viên tải file tài liệu bài giảng (PDF/Docx/Txt, dung lượng ≤ 20MB) và chọn số lượng câu hỏi mong muốn (tối đa 50 câu).
3. Hệ thống ghi nhận file, tạo bản ghi trạng thái `Đang xử lý` và đẩy job vào hàng đợi `quiz_generation_queue`.
4. AI Content Service lấy job, bóc tách văn bản, gọi LLM sinh bộ câu hỏi JSON có cấu trúc (gồm nội dung câu hỏi, 4–6 đáp án, đáp án đúng, lời giải thích).
5. Khi hoàn tất, hệ thống cập nhật trạng thái bộ câu hỏi thành `Chờ duyệt` và gửi thông báo in-app cho giảng viên.
6. Giảng viên mở giao diện xem trước: chỉnh sửa câu chữ, thêm/xóa câu hỏi, sửa đáp án nhiễu; sau đó bấm "Lưu vào ngân hàng câu hỏi".
7. Giảng viên tạo bài kiểm tra trắc nghiệm cho lớp từ ngân hàng câu hỏi, thiết lập thời gian làm bài, hạn nộp (Deadline) và hạn đóng (Close date).

```
┌────────────┐ Upload PDF  ┌───────────┐ Message ┌──────────┐ Worker ┌────────────┐
│ Giảng viên │ ──────────► │ Core LMS  │ ──────► │ RabbitMQ │ ──────►│ AI Service │
└────────────┘             └───────────┘         └──────────┘        └────────────┘
      ▲                          │                                         │
      │                          ▼ Báo "Đang xử lý"                        │ Gọi LLM
      │ Duyệt/Sửa từng câu       │                                         ▼
      └──────────────────────────┴──────── Nhận kết quả JSON ◄─────────────┘
```

### 5.3 Luồng 3: Sinh viên Nộp bài & Giảng viên Chấm Tự luận theo Barem
1. Giảng viên tạo bài tập tự luận trong lớp: nhập đề bài, thiết lập tiêu chí chấm (Barem gồm tối đa 10 tiêu chí con, tổng điểm = 10), đặt Deadline và Hạn đóng.
2. Sinh viên vào làm bài: nhập Text/Markdown trực tiếp hoặc tải file PDF văn bản.
3. Sinh viên có thể nộp và nộp lại nhiều lần (bản sau xóa bản trước). Khi chắc chắn, sinh viên bấm "Xác nhận nộp để chấm" (hoặc nếu chưa bấm thì đến Hạn đóng hệ thống tự động khóa và lấy bản nộp cuối cùng).
4. Bài tập chuyển sang trạng thái `Đang chấm`, hệ thống đẩy message vào hàng đợi `grading_queue`.
5. AI Grading Service nhận bài, đối chiếu với đề bài và barem điểm, phân tích bài làm: trích xuất điểm từng tiêu chí, trích dẫn câu văn bằng chứng (`evidence`) và ghi nhận xét lý do trừ điểm (`feedback`).
6. Hoàn tất chấm ngầm, bài chuyển sang trạng thái `Chờ giảng viên duyệt`.
7. Giảng viên mở giao diện chấm bài: xem điểm AI đề xuất, đọc các câu bằng chứng được highlight; giảng viên có thể giữ nguyên hoặc điều chỉnh điểm/nhận xét rồi bấm "Phê duyệt".
8. Giảng viên bấm "Công bố điểm" cho cả lớp; hệ thống gửi thông báo in-app tới từng sinh viên.
9. Sinh viên xem chi tiết điểm từng tiêu chí, nhận xét và bằng chứng. Nếu có thắc mắc, sinh viên gửi "Yêu cầu phúc khảo" trong thời hạn cho phép. Giảng viên xem lại, cập nhật điểm (điểm sửa sau công bố được bôi đỏ trên giao diện giảng viên) và phản hồi cho sinh viên.

```
┌───────────┐ Nộp bài ┌──────────┐ Xác nhận chấm ┌──────────┐ Job ┌────────────┐
│ Sinh viên │ ──────► │ Core LMS │ ────────────► │ RabbitMQ │ ──► │ AI Grading │
└───────────┘         └──────────┘               └──────────┘     └────────────┘
                           ▲                                             │
                           │ Chờ GV duyệt ◄────── Kết quả chấm JSON ─────┘
                           ▼
                     ┌────────────┐ Bấm "Công bố" ┌───────────┐
                     │ Giảng viên │ ────────────► │ Sinh viên │ (Xem điểm chi tiết)
                     └────────────┘               └───────────┘
```

### 5.4 Luồng 4: Trợ giảng Ảo (AI Tutor RAG)
1. Giảng viên tải tài liệu bài giảng lên phân hệ bài học. Hệ thống tự động cắt đoạn (chunking 300–500 từ), tạo vector embedding và nạp vào Qdrant Vector DB.
2. Sinh viên mở khung chat Trợ giảng ảo tại môn học đó, nhập câu hỏi thắc mắc (tối đa 1.000 ký tự).
3. Hệ thống chuyển câu hỏi thành vector, tìm kiếm trong Qdrant các đoạn tài liệu có độ tương đồng ngữ nghĩa cao nhất thuộc đúng môn học/lớp học đó.
4. AI Service nhận context trích xuất từ giáo trình + câu hỏi, sinh câu trả lời giải thích chi tiết và trích dẫn rõ số trang trong tài liệu bài giảng.
5. Nếu câu hỏi nằm ngoài tài liệu khóa học, bot phản hồi lịch sự từ chối trả lời ngoài phạm vi.

```
┌───────────┐ Hỏi bài ┌──────────┐ Vector search ┌───────────┐ Trích đoạn
│ Sinh viên │ ──────► │ AI Tutor │ ────────────► │ Qdrant DB │ ────────┐
└───────────┘         └──────────┘               └───────────┘         │
      ▲                     │                                          │
      │ Trả lời + trích trang│ Gửi prompt [Context + Question]          ▼
      └─────────────────────┴────────────────────────────────────► LLM API
```

### 5.5 Luồng 5: Sinh viên Làm bài Trắc nghiệm & Xem Kết quả
1. Sinh viên vào làm bài trắc nghiệm của lớp trước hạn đóng.
2. Sinh viên chọn các đáp án cho từng câu hỏi (hỗ trợ câu chọn 1 hoặc nhiều đáp án); hệ thống tự động lưu nháp từng câu.
3. Sinh viên bấm "Nộp bài".
4. Điểm số và giải thích chi tiết **chỉ được hiển thị** sau khi giảng viên bấm công bố điểm cho bài kiểm tra đó.

## 6. System Behavior Deep Dive

### 6.1 Decision Points

| ID | Flow | Khi nào | YES (Nhánh chấp nhận) | NO (Nhánh từ chối) |
|---|---|---|---|---|
| D1 | Nộp bài | Sinh viên bấm nộp bài | Nếu thời gian ≤ Hạn đóng → Nhận bài, lưu bản nộp | Thời gian > Hạn đóng → Chặn nộp, hiện thông báo lỗi |
| D2 | Nộp lại | Sinh viên nộp đè bản mới | Nếu trạng thái bài là `Đã nộp` (chưa bấm xác nhận chấm) → Ghi đè bản mới, xóa bản cũ | Nếu trạng thái là `Đang chấm` hoặc `Đã chấm` → Chặn nộp đè |
| D3 | Tự động chấm | Đến mốc thời gian Hạn đóng | Nếu sinh viên có bài nộp ở trạng thái `Đã nộp` → Hệ thống tự động chuyển sang `Đang chấm` và đẩy vào RabbitMQ | Nếu sinh viên chưa nộp gì → Ghi nhận trạng thái `Bỏ thi / Không nộp` |
| D4 | Chấm trắc nghiệm đa đáp án | Chấm câu hỏi trắc nghiệm | Nếu sinh viên chọn **đúng và đủ** tất cả đáp án đúng → Tính trọn điểm câu đó | Nếu thiếu hoặc chọn thừa đáp án sai → Tính 0 điểm |
| D5 | Sửa điểm sau công bố | Giảng viên sửa điểm bài tự luận sau khi đã công bố | Cho phép lưu điểm mới; bôi đỏ điểm sửa trên giao diện GV; gửi thông báo in-app cho sinh viên | Không áp dụng |
| D6 | Trợ giảng RAG | Sinh viên hỏi chatbot | Nếu tìm thấy đoạn văn liên quan trong Qdrant thuộc môn học → Trả lời kèm trích dẫn số trang | Nếu không tìm thấy ngữ cảnh liên quan → Trả lời thông báo nằm ngoài tài liệu lớp |

### 6.2 Scenario Matrix (Nộp bài & Hạn nộp)

| Trạng thái hiện tại | Thời điểm thao tác | Hành động của Sinh viên | Xử lý của Hệ thống | Trạng thái mới |
|---|---|---|---|---|
| Chưa nộp | Trước Deadline | Bấm Nộp bài | Nhận bài bình thường | Đã nộp |
| Chưa nộp | Sau Deadline & Trước Hạn đóng | Bấm Nộp bài | Nhận bài, gắn nhãn "Nộp trễ" | Đã nộp (Trễ) |
| Chưa nộp | Sau Hạn đóng | Cố gắng nộp bài | Chặn nộp, báo lỗi quá hạn | Không nộp |
| Đã nộp | Trước Hạn đóng | Nộp lại bản mới | Xóa bản nộp cũ, lưu bản nộp mới | Đã nộp |
| Đã nộp | Trước Hạn đóng | Bấm "Xác nhận nộp để chấm" | Khóa bài nộp, đẩy job vào RabbitMQ | Đang chấm |
| Đang chấm / Đã chấm | Trước hoặc sau Hạn đóng | Bấm Nộp lại | Chặn nộp, báo bài đang/đã chấm | Giữ nguyên trạng thái |
| Đã nộp | Chạm mốc Hạn đóng | Không thao tác gì | Hệ thống tự động đẩy bài vào RabbitMQ | Đang chấm |

### 6.3 State Transitions

```
Tài liệu:      Đang tải lên → Đang xử lý → Sẵn sàng
                                      ↘ Đã hủy / Lỗi xử lý

Bộ câu hỏi AI: Đang sinh → Chờ duyệt → Đã duyệt (Vào ngân hàng câu hỏi)
                        ↘ Sinh lỗi

Bài tự luận:   Đã nộp → Đang chấm → Chờ GV duyệt → Đã duyệt → Đã công bố → Đang phúc khảo → Đã công bố lại
                      ↘ Chấm lỗi (thử lại 3 lần) ↗
```

| Thực thể (Entity) | Từ trạng thái | Sang trạng thái | Tác nhân / Sự kiện kích hoạt | Quay lại được không? |
|---|---|---|---|---|
| Tài liệu bài giảng | Đang tải lên | Đang xử lý | File tải lên server hoàn tất | Không |
| Tài liệu bài giảng | Đang xử lý | Sẵn sàng | AI trích xuất vector & nạp Qdrant thành công | Không |
| Tài liệu bài giảng | Đang xử lý | Đã hủy / Lỗi | Giảng viên tắt trình duyệt giữa chừng hoặc file lỗi | Phải tải lại file mới |
| Bộ câu hỏi AI | Đang sinh | Chờ duyệt | AI sinh JSON câu hỏi thành công | Không |
| Bộ câu hỏi AI | Đang sinh | Sinh lỗi | AI timeout hoặc lỗi định dạng | Bấm thử lại |
| Bộ câu hỏi AI | Chờ duyệt | Đã duyệt | Giảng viên bấm "Lưu vào ngân hàng câu hỏi" | Không |
| Bài tự luận | Đã nộp | Đang chấm | SV bấm xác nhận chấm HOẶC hết Hạn đóng | Không |
| Bài tự luận | Đang chấm | Chờ GV duyệt | AI chấm xong trả về kết quả JSON | Không |
| Bài tự luận | Đang chấm | Chấm lỗi | AI fail sau 3 lần retry | Bấm "Chấm lại" |
| Bài tự luận | Chờ GV duyệt | Đã duyệt | Giảng viên xác nhận điểm | Có thể sửa lại |
| Bài tự luận | Đã duyệt | Đã công bố | Giảng viên bấm "Công bố điểm" | Không quay lại bản nháp |
| Bài tự luận | Đã công bố | Đang phúc khảo | Sinh viên gửi yêu cầu phúc khảo hợp lệ | Không |
| Bài tự luận | Đang phúc khảo | Đã công bố lại | Giảng viên xử lý phúc khảo xong và công bố lại | Không |

### 6.4 Interrupted Transactions

| Tình huống gián đoạn | Hệ thống còn lại gì | Cơ chế Resume / Phục hồi | Cơ chế Cleanup / Dọn dẹp |
|---|---|---|---|
| Giảng viên đóng trình duyệt khi tài liệu đang xử lý | Bản ghi tài liệu ở trạng thái dở dang | Không chạy ngầm tiếp; khi mở lại hiển thị trạng thái `Đã hủy / Lỗi` | Xóa các chunk vector dở dang, yêu cầu tải lại |
| AI Service lỗi hoặc timeout khi đang chấm bài | Message trong RabbitMQ hoặc bản ghi `Đang chấm` | Tự động retry tối đa 3 lần với khoảng cách thời gian tăng dần | Nếu sau 3 lần vẫn lỗi → Chuyển sang `Chấm lỗi`, gửi thông báo in-app cho GV kèm nút "Chấm lại" |
| 2 Giảng viên cùng mở chỉnh sửa 1 bộ câu hỏi | Phiên sửa của người thứ nhất | Khóa chỉnh sửa (Optimistic/Pessimistic lock): Người thứ hai chỉ được xem (Read-only) và nhận thông báo bộ câu hỏi đang được sửa | Tự giải phóng khóa khi người thứ nhất lưu hoặc sau 15 phút không thao tác |
| Sinh viên mất kết nối khi đang làm trắc nghiệm | Các câu trả lời đã tick trước đó | Hệ thống tự động lưu nháp từng câu; khi có mạng trở lại sinh viên làm tiếp nếu còn trong thời gian làm bài | Hết giờ làm bài tự động thu bản nháp gần nhất |

### 6.5 Other Edge Cases
- **Tài liệu hoặc bài luận quá dài:** Khi độ dài vượt quá giới hạn xử lý của mô hình AI, hệ thống không để treo mà trả về trạng thái `Chấm lỗi / Xử lý lỗi` với lý do rõ ràng: *"Nội dung quá dài nên hệ thống chưa xử lý được. Vui lòng chia nhỏ nội dung hoặc chấm thủ công"*.
- **Giảng viên sửa điểm sau khi đã công bố:** Hệ thống ghi vết lịch sử sửa, hiển thị bôi đỏ giá trị điểm mới trên màn hình quản lý của giảng viên để dễ kiểm soát, đồng thời gửi thông báo in-app cập nhật điểm cho sinh viên.

## 7. Validation, Limits & Wording

### 7.1 Validation Rules

| Trường / Dữ liệu | Quy tắc kiểm tra (Validation Rules) |
|---|---|
| Tài liệu upload | Định dạng: `.pdf`, `.docx`, `.txt`. Dung lượng tối đa: 20 MB. Không giới hạn số trang. |
| Đề trắc nghiệm sinh ra | Số lượng: từ 1 đến 50 câu. Mỗi câu có từ 4 đến 6 lựa chọn đáp án. Phải có ít nhất 1 đáp án đúng và phần giải thích. |
| Barem điểm tự luận | Tối đa 10 tiêu chí con cho 1 bài/câu. Mỗi tiêu chí có mã, mô tả và điểm số tối đa. Tổng điểm các tiêu chí con bắt buộc phải bằng đúng điểm tối đa của câu/đề. |
| Bài tự luận nộp | Định dạng Text/Markdown nhập trực tiếp hoặc PDF văn bản (digital text). Không nhận diện chữ viết tay ở luồng chuẩn (đưa vào P2). |
| Câu hỏi Trợ giảng AI | Tối đa 1.000 ký tự mỗi lần gửi câu hỏi. |

### 7.2 Limits & Quotas (Exact Values)

| Tham số | Giá trị cụ thể | Phạm vi (Window) | Hành vi khi vượt quá |
|---|---|---|---|
| Dung lượng file tài liệu | 20 MB | Mỗi file upload | Chặn tải lên, báo lỗi kích thước |
| Số câu hỏi trắc nghiệm AI sinh | 50 câu | Mỗi lần yêu cầu sinh | Chặn chọn số lượng > 50 |
| Số tiêu chí trong Barem | 10 tiêu chí | Mỗi bài tập | Chặn thêm tiêu chí thứ 11 |
| Thang điểm đánh giá | 10.0 (làm tròn 1 chữ số thập phân) | Toàn hệ thống | Tự động làm tròn số (vd: 8.25 → 8.3) |
| Số lần AI tự động thử lại khi chấm lỗi | 3 lần | Mỗi bài nộp | Chuyển sang trạng thái `Chấm lỗi` |
| Hạn gửi yêu cầu phúc khảo | Do giảng viên cấu hình khi tạo bài | Sau khi công bố điểm | Ẩn nút gửi phúc khảo, báo hết hạn |
| Giới hạn hỏi Trợ giảng ảo | 50 câu hỏi | 1 sinh viên / 1 ngày | Chặn gửi câu hỏi, báo đạt hạn mức ngày |

### 7.3 Wording Samples (Exact Strings)

#### Error Messages
| Mã | Tình huống | Câu thông báo chính xác (Wording) |
|---|---|---|
| E-01 | Nộp sau hạn đóng | "Bài tập đã đóng nhận bài lúc {gio_dong}. Bạn không thể nộp thêm." |
| E-02 | Nộp lại khi bài đang/đã chấm | "Bài của bạn đang được chấm hoặc đã được chấm nên không thể nộp lại." |
| E-03 | Sai định dạng file | "Định dạng tệp không được hỗ trợ. Vui lòng dùng PDF, Word (.docx) hoặc Text (.txt)." |
| E-04 | File vượt dung lượng | "Tệp vượt quá 20 MB. Vui lòng chọn tệp nhỏ hơn." |
| E-05 | AI chấm lỗi sau 3 lần retry | "Chưa chấm được bài sau 3 lần thử. Vui lòng chọn Chấm lại." |
| E-06 | Nội dung quá dài | "Nội dung quá dài nên hệ thống chưa xử lý được. Vui lòng chia nhỏ nội dung hoặc chấm thủ công." |
| E-07 | Tổng điểm barem không khớp | "Tổng điểm các tiêu chí phải bằng điểm tối đa của câu ({diem_toi_da})." |
| E-08 | Trùng phiên sửa câu hỏi | "Bộ câu hỏi đang được {ten_giang_vien} chỉnh sửa. Vui lòng thử lại sau." |
| E-09 | Hết hạn phúc khảo | "Đã hết thời hạn gửi yêu cầu phúc khảo." |
| E-10 | RAG ngoài tài liệu giáo trình | "Câu hỏi này nằm ngoài tài liệu của lớp nên mình không thể trả lời chắc chắn." |

#### Success Messages
| Tình huống | Câu thông báo chính xác (Wording) |
|---|---|
| Nộp bài thành công | "Đã nộp bài thành công." |
| Sinh đề trắc nghiệm hoàn tất | "Đã tạo {so_cau} câu hỏi. Vui lòng duyệt trước khi sử dụng." |
| Công bố bảng điểm | "Đã công bố điểm cho {so_luong} sinh viên." |

#### Info / Neutral Messages
| Tình huống | Câu thông báo chính xác (Wording) |
|---|---|
| Tài liệu đang xử lý | "Tài liệu đang được xử lý. Bạn có thể làm việc khác trong lúc chờ." |
| Bài chờ chấm | "Bài của bạn đang chờ chấm." |
| Giảng viên sửa điểm | "Giảng viên đã điều chỉnh điểm bài {ten_bai}." |
| Đánh dấu nộp muộn | "Nộp trễ" (nhãn màu cam hiển thị cạnh bài nộp) |

## 8. Assumptions

1. Đối tượng phục vụ là sinh viên và giảng viên đại học; tài khoản người dùng do nhà trường/admin quản trị tập trung, không mở đăng ký tự do.
2. Bài làm tự luận là văn bản nhập trực tiếp hoặc PDF văn bản (digital text); giảng viên có sẵn tài liệu bài giảng số hóa và barem điểm rõ ràng.
3. Kênh thông báo trong phạm vi đồ án GR2 sử dụng thông báo nội bộ (In-app notification), chưa tích hợp dịch vụ SMS/Email gửi bên ngoài.
4. Hạ tầng máy chủ triển khai trên môi trường Docker có đủ tài nguyên để chạy PostgreSQL, RabbitMQ, Qdrant và các dịch vụ Core/AI.

## 9. Risks

| Rủi ro nghiệp vụ | Khả năng | Hậu quả nghiệp vụ | Cách phòng ngừa & giảm thiểu |
|---|---|---|---|
| **Semantic Cache gây bất công bằng** (Adoption/Process) | Thỉnh thoảng | Sinh viên phát hiện 2 bài làm na ná nhau bị gán chung điểm dù có ý khác biệt, gây khiếu nại. | Thiết lập ngưỡng tương đồng rất cao (>95%) hoặc cho phép giảng viên tắt cache cho các bài thi quan trọng; sinh viên có quyền phúc khảo. |
| **AI chấm trôi dạt điểm / ảo giác** (Adoption/Quality) | Thường | Giảng viên mất niềm tin vào hệ thống nếu AI chấm sai lệch nhiều so với barem. | Ép khuôn Structured Output theo JSON Schema, bắt buộc AI trích dẫn bằng chứng cụ thể; tuân thủ nghiêm ngặt Teacher-in-the-loop (AI chỉ đề xuất, GV phê duyệt). |
| **Nhận diện chữ viết tay lỗi (nếu làm P2)** (Quality/Data) | Thường | Chữ viết tay xấu/nhiễu dẫn tới OCR sai, làm AI chấm oan cho sinh viên. | Đặt tính năng OCR viết tay ở độ ưu tiên cuối cùng (P2); nếu triển khai phải có bước giảng viên xem lại bản dịch chữ trước khi chấm. |
| **Hết hạn ngạch / Chi phí API AI tăng vọt** (Vendor/Cost) | Thỉnh thoảng | Dịch vụ AI bị chặn do hết quota hoặc chi phí vượt dự toán khi cả lớp cùng nộp bài. | Sử dụng RabbitMQ điều tiết tốc độ gọi API; hỗ trợ cấu hình linh hoạt chuyển đổi giữa API thương mại (Gemini/OpenAI) và LLM mã nguồn mở cục bộ (Ollama). |
| **Kỳ vọng giảm 80% thời gian không đạt** (Expectation) | Thỉnh thoảng | Giảng viên vẫn mất nhiều thời gian duyệt lại bằng chứng của AI. | Thiết kế UI trực quan: bôi màu highlight câu bằng chứng tương ứng với từng tiêu chí để giảng viên lướt qua là nắm được ý. |

## 10. Success Criteria (preliminary)

- **Độ chính xác chấm tự luận:** Điểm do AI đề xuất đạt độ tương đồng ≥ 85% so với điểm giảng viên chấm thủ công trên cùng bộ barem.
- **Thời gian xử lý nộp bài:** Hệ thống Core LMS phản hồi xác nhận nộp bài cho sinh viên trong vòng < 500ms; bài làm được đưa vào RabbitMQ và xử lý ngầm hoàn tất cho cả lớp 80 sinh viên trong vòng < 15 phút.
- **Tỷ lệ trích dẫn chính xác của Trợ giảng ảo:** ≥ 90% câu trả lời có kèm số trang chính xác trích xuất từ tài liệu bài giảng đã tải lên.
- **Tính khả dụng của hệ thống:** Core LMS vẫn hoạt động 100% bình thường kể cả khi các dịch vụ AI tạm ngưng hoạt động hoặc quá tải.

## 11. Open Questions

- [ ] **OQ-1:** Sự lệch pha về tiến độ giữa file tổng quan (ghi Core LMS đã xong) và báo cáo tiến độ (ghi 0%) — cần chốt rõ hiện trạng thực tế mã nguồn đang có những gì để lập kế hoạch khớp.
- [ ] **OQ-2:** Quyết định nhà cung cấp mô hình AI chính thức (Gemini API, OpenAI API hay tự host Ollama) và kế hoạch ngân sách token cho đợt thử nghiệm bảo vệ đồ án.
- [ ] **OQ-3:** Quy mô thử nghiệm thực tế phục vụ buổi bảo vệ (dự kiến thử nghiệm trên bao nhiêu môn học, bao nhiêu sinh viên tham gia làm bài cùng lúc).
- [ ] **OQ-4:** Với tính năng nhận diện chữ viết tay (P2), nếu làm kịp trong GR2 thì có cần màn hình cho giảng viên kiểm tra bản dịch văn bản trước khi đưa vào chấm không?
- [ ] **OQ-5:** Xác nhận việc giữ lại hay loại bỏ tính năng Semantic Caching trong môi trường thi cử chính thức để đảm bảo tính công bằng tuyệt đối.
- [ ] **OQ-6:** Định nghĩa phạm vi "Danh mục" mà Admin quản lý gồm những danh mục gì (danh mục khoa viện, danh mục môn học, danh mục học kỳ...).
- [ ] **OQ-7:** Giới hạn số lần sinh viên được gửi yêu cầu phúc khảo cho mỗi bài thi (đề xuất 1 lần/bài).
- [ ] **OQ-8:** Quy định thời gian lưu trữ lịch sử chat của sinh viên với Trợ giảng ảo (lưu theo kỳ học hay lưu vĩnh viễn).

## 12. Next Steps

Sau khi hoàn tất bước Brainstorm tổng quan dự án:
- `/brd project-overview` (hoặc cho từng feature con: `ai-essay-grading`, `ai-quiz-generation`, `ai-tutor-rag`): Xác định mục tiêu kinh doanh, phạm vi in/out-scope chi tiết.
- `/activity "Luồng chấm bài tự luận bất đồng bộ"`: Vẽ sơ đồ luồng phối hợp giữa Sinh viên - LMS - RabbitMQ - AI Service.
- `/srs <feature> --module`: Đặc tả tài liệu SRS Module và SRS Chức năng chi tiết cho từng phân hệ.

