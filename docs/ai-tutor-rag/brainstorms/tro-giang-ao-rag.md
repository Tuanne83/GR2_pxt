---
type: brainstorm
feature: ai-tutor-rag
status: draft
updated: 2026-11-09
links:
  - "docs/project-overview/brainstorms/gr2-ai-edtech-tong-quan.md"
  - "docs/_shared/project-profile.md"
---

# Trợ Giảng Ảo Hỏi Đáp Tài Liệu Môn Học (RAG-based Virtual Teaching Assistant)

## 1. Idea Seed

Bóc tách chi tiết phân hệ "Trợ giảng ảo RAG" (`ai-tutor-rag`) từ đồ án GR2. Tính năng xây dựng một trợ lý học tập AI hoạt động 24/7 cho từng môn học, ứng dụng kiến trúc Retrieval-Augmented Generation (RAG) để trả lời thắc mắc của sinh viên dựa trên tài liệu giảng dạy chính thống do giảng viên tải lên (Slide bài giảng, Giáo trình, Hướng dẫn thực hành). Hệ thống hỗ trợ phong cách sư phạm kết hợp (Hybrid): giải thích lý thuyết trực tiếp kèm trích dẫn số trang chính xác và gợi ý tư duy phương pháp theo lối vấn đáp Socratic (không giải hộ bài tập); cung cấp không gian trò chuyện nhiều phiên (Multi-session Workspace); hỗ trợ trích dẫn tương tác mở trực tiếp trang PDF nguồn; và cung cấp báo cáo thống kê ẩn danh (Aggregated & Anonymized) giúp giảng viên nắm bắt các lỗ hổng kiến thức phổ biến của lớp học.

## 2. Context

- **Bối cảnh & Nỗi đau thực tế (Pain Points):**
  - **Khung giờ tự học lệch pha:** Sinh viên thường tự học và làm bài tập vào ban đêm (21h–02h) hoặc cuối tuần. Khi gặp khúc mắc, sinh viên không thể liên hệ ngay với giảng viên. Các diễn đàn thảo luận môn học (Forum/Moodle) thường có độ trễ trả lời từ 24–48 giờ, làm đứt gãy mạch tư duy học tập.
  - **Ảo giác & Thiếu ngữ cảnh từ AI đại trà:** Sinh viên có xu hướng sử dụng ChatGPT/Claude bên ngoài, nhưng các công cụ này thường trả lời chung chung, không bám sát giáo trình của trường hoặc đưa ra quy chuẩn công nghệ khác với yêu cầu của môn học (ví dụ: dùng thư viện ngoài bị cấm, quy ước kiến trúc khác bài giảng). Tệ hơn, hiện tượng ảo giác (hallucination) có thể cung cấp kiến thức sai lệch mà sinh viên không thể tự kiểm chứng.
  - **Lạm dụng AI làm suy giảm tư duy (Cheating/Over-reliance):** Nếu trợ lý AI trả lời trực tiếp toàn bộ code hoặc lời giải bài tập về nhà, sinh viên sẽ hình thành thói quen chép bài đối phó, triệt tiêu khả năng tự nghiên cứu và tư duy phản biện.
  - **Giảng viên thiếu góc nhìn về "điểm nghẽn kiến thức":** Giảng viên không có số liệu đo lường cụ thể xem trong 60–80 sinh viên của lớp, khái niệm hay chương học nào đang gây khó hiểu nhất để kịp thời củng cố và điều chỉnh bài giảng trên lớp.
- **Giải pháp kỹ thuật của hệ thống:**
  - **Kiến trúc RAG chuyên biệt (Course-grounded RAG):** Tài liệu môn học (PDF/Slide số) được bóc tách văn bản, chia đoạn (chunking 300–500 từ kèm 50 từ gối đầu), sinh vector embeddings và lưu trữ tại Vector Database (Qdrant). Khi sinh viên hỏi, hệ thống truy xuất Top 3–5 đoạn thông tin liên quan nhất làm ngữ cảnh đưa vào LLM.
  - **Phong cách sư phạm kết hợp (Hybrid Pedagogical Prompting):** Phân loại mục đích câu hỏi của sinh viên:
    - *Câu hỏi lý thuyết/khái niệm:* Trả lời trực tiếp, rõ ràng, súc tích và đính kèm trích dẫn nguồn cụ thể.
    - *Câu hỏi bài tập/đề thi:* Kích hoạt chế độ Socratic (vấn đáp gợi mở), chỉ ra các công thức/nguyên lý liên quan trong slide, đặt câu hỏi ngược để gợi ý từng bước mà không giải hộ kết quả cuối cùng.
  - **Trích dẫn tương tác (Interactive Citations):** Mỗi thông tin trích xuất đều mang metadata số trang `[Slide X, trang Y]`. Sinh viên click vào trích dẫn sẽ mở ngay trình xem PDF tích hợp và tự động cuộn đến chính xác trang tài liệu đó.
  - **Báo cáo ẩn danh cho Giảng viên (Instructor Analytics):** Thống kê tổng hợp Top 5 chủ đề được hỏi nhiều nhất và xu hướng tần suất câu hỏi theo thời gian, bảo mật tuyệt đối danh tính cá nhân của sinh viên để các em thoải mái hỏi mà không sợ bị đánh giá.

## 3. User Types (preliminary)

| User Type | Pain Point | Primary Need |
|---|---|---|
| **Sinh viên (Student)** | Gặp bế tắc khi tự học lúc nửa đêm; dùng AI ngoài thì câu trả lời không khớp giáo trình hoặc bị ảo giác; tìm kiếm tài liệu trong slide hàng trăm trang rất mất thời gian. | Được giải đáp thắc mắc 24/7 sát tài liệu môn học; trích dẫn rõ nguồn để kiểm chứng và đọc sâu; quản lý nhiều phiên chat theo từng chương; được gợi ý phương pháp giải thay vì bị từ chối cộc lốc. |
| **Giảng viên (Instructor)** | Quá tải vì phải trả lời lặp đi lặp lại các câu hỏi cơ bản của sinh viên; lo ngại sinh viên dùng AI chép bài tập; không biết sinh viên đang yếu phần nào trong giáo trình. | Tải tài liệu lên để AI trả lời thay các câu hỏi thường gặp; AI không giải hộ bài tập mà hướng dẫn tư duy; xem báo cáo ẩn danh Top 5 chủ đề sinh viên hay hỏi nhất để củng cố trên lớp. |
| **Quản trị viên (Admin)** | Nguy cơ bùng nổ chi phí API LLM nếu sinh viên spam câu hỏi; nghẽn tài nguyên Vector DB và rủi ro rò rỉ dữ liệu giữa các môn học. | Kiểm soát hạn mức chặt chẽ (Quota 50 câu/ngày/SV, tối đa 1.000 ký tự/câu); cô lập không gian vector (tenant isolation theo môn học) và giám sát độ trễ streaming. |

## 4. Capabilities Breakdown

### P0 — Must Have (Phạm vi cốt lõi)
- **Quản lý Kho tri thức Môn học (Knowledge Base Ingestion):**
  - Giảng viên tải lên tài liệu giảng dạy định dạng PDF (Slide bài giảng, Ebook, Lab guide có digital text $\le 50$MB).
  - Hệ thống tự động bóc tách text, chia đoạn (chunk 300–500 từ, overlap 50 từ), sinh embeddings và lưu trữ tại Qdrant phân lập theo từng Lớp học của giảng viên phụ trách (Classroom-level isolation).
- **Không gian Trò chuyện Đa phiên (Multi-session Chat Workspace):**
  - Sinh viên có thể tạo nhiều phiên trò chuyện (chat threads) độc lập trong từng môn học (ví dụ: Session "Chương 2 - Tiến trình", Session "Ôn tập Giữa kỳ").
  - Cho phép Đổi tên phiên chat, Xóa phiên chat và Tải lại lịch sử hội thoại gần nhất.
- **Chính sách Xóa mềm & Ẩn danh (Soft Delete):** Khi sinh viên xóa phiên chat, phiên biến mất khỏi giao diện cá nhân nhưng nội dung câu hỏi được ẩn danh hóa và lưu giữ phục vụ báo cáo Top 5 cho Giảng viên.
- **RAG Pipeline & Truy xuất Ngữ cảnh (Context Retrieval):**
  - Nhận câu hỏi từ sinh viên, chuyển đổi thành vector truy vấn, tìm kiếm Top 3–5 chunks có độ tương đồng cosine cao nhất trong phạm vi môn học đó.
- **Phản hồi Sư phạm Kết hợp (Hybrid Pedagogical Prompting):**
  - Đối với câu hỏi lý thuyết: Trả lời trực tiếp, cô đọng kèm trích dẫn.
  - Đối với câu hỏi bài tập/yêu cầu code hoàn chỉnh: Chuyển sang phong cách Socratic, gợi ý kiến thức nền tảng từ tài liệu, đặt câu hỏi định hướng từng bước tư duy.
- **Trích dẫn Tương tác Mở tài liệu (Interactive Citations):**
  - Câu trả lời của AI gắn kèm các thẻ trích dẫn dạng `[Tên file, trang X]`.
  - Sinh viên bấm vào trích dẫn sẽ mở panel xem PDF bên cạnh (hoặc modal) và cuộn trực tiếp tới trang tài liệu tương ứng.
- **Cơ chế Chống Ảo giác & Từ chối Ngoài phạm vi (Grounding & Fallback):**
  - Khi độ tương đồng của tài liệu thấp hơn ngưỡng an toàn (cosine similarity < 0.65), AI bắt buộc từ chối lịch sự bằng mẫu chuẩn: *"Câu hỏi này nằm ngoài tài liệu của lớp nên mình không thể trả lời chắc chắn. Bạn vui lòng tham khảo thêm tài liệu môn học hoặc thảo luận cùng giảng viên nhé!"*.
- **Phản hồi Trực tiếp Dạng Luồng (SSE Streaming):**
  - Truyền dữ liệu streaming qua Server-Sent Events (SSE) giúp sinh viên thấy chữ hiển thị theo thời gian thực (giảm Time to First Token < 2s), có cơ chế timeout ngắt sau 30s.
- **Kiểm soát Hạn mức & Độ dài (Quotas & Limits):**
  - Giới hạn tối đa 1.000 ký tự cho mỗi câu hỏi gửi lên.
  - Giới hạn tối đa 50 câu hỏi / sinh viên / môn học / ngày (reset vào 00:00 UTC+7).

### P1 — Should Have (Nâng cao trải nghiệm & Thống kê Giảng viên)
- **Ghim Câu trả lời Chuẩn (Pinned FAQ):** Cho phép Giảng viên duyệt qua danh mục thắc mắc phổ biến và ghim câu trả lời mẫu chính thức; AI sẽ ưu tiên đưa ra câu trả lời chuẩn này của giảng viên kèm trích dẫn khi sinh viên hỏi trúng chủ đề.
- **Báo cáo Thống kê Ẩn danh cho Giảng viên (Instructor Analytics - Mức A):**
  - Dashboard trực quan hiển thị: Top 5 chủ đề/từ khóa được hỏi nhiều nhất trong tuần/tháng; Biểu đồ số lượng câu hỏi biến động theo thời gian.
  - Ẩn danh 100% thông tin sinh viên nhằm bảo vệ quyền riêng tư học tập.
- **Gợi ý Câu hỏi Tiếp theo (Follow-up Suggestions):**
  - Dưới mỗi câu trả lời của AI, hệ thống tự động sinh 2–3 câu hỏi gợi ý liên quan để sinh viên tiếp tục đào sâu bài học.
- **Đánh giá Hữu ích (Feedback Thumbs Up/Down):**
  - Sinh viên đánh giá độ chính xác của câu trả lời kèm lý do (ví dụ: "Trích dẫn sai trang", "Giải thích khó hiểu") để phục vụ việc tinh chỉnh hệ thống.

### P2 — Nice to Have (Mở rộng cho GR3)
- **Hỏi đáp Đa phương thức (Multimodal RAG):**
  - Cho phép sinh viên gửi ảnh chụp sơ đồ/bảng biểu trong sách giáo khoa để AI phân tích và giải thích.
- **Hỏi đáp bằng Giọng nói (Voice Chat):**
  - Tích hợp Web Speech API cho phép sinh viên hỏi và nghe câu trả lời trực tiếp bằng giọng đọc tự nhiên.
- **Xuất Sổ tay Học tập (Export Chat to Study Notes):**
  - Xuất toàn bộ nội dung thảo luận chất lượng cao trong phiên chat ra file Markdown/PDF để phục vụ ôn thi.

## 5. Core Flows (Happy Path)

### 5.1 Luồng 1: Giảng viên Tải lên & Nạp Kho tri thức Tài liệu (Document Ingestion)
1. Giảng viên truy cập tab "Tài liệu môn học", tải lên file PDF (Slide bài giảng hoặc Giáo trình).
2. Hệ thống kiểm tra định dạng và tính hợp lệ của file (dung lượng <= 50MB, có text layer).
3. Hệ thống đẩy tác vụ vào hàng đợi xử lý ngầm (Background Job):
   - Trích xuất toàn văn bản và đánh dấu vị trí từng trang (`page_number`).
   - Cắt nhỏ văn bản thành các chunks 300–500 từ (overlap 50 từ).
   - Gọi Embedding Model để sinh vector cho từng chunk.
   - Lưu trữ vector và metadata vào Qdrant Collection của môn học.
4. Trạng thái tài liệu chuyển sang `Đã sẵn sàng`. Giảng viên thấy tài liệu đã được đưa vào kho tri thức của Trợ giảng ảo.

```
┌────────────┐ Upload PDF ┌──────────┐ Lưu file ┌──────────┐ Task Ingestion ┌────────────────┐
│ Giảng viên │ ─────────► │ Core LMS │ ────────►│ MinIO/S3 │ ──────────────►│ RAG Service    │
└────────────┘            └──────────┘          └──────────┘                └────────────────┘
                                                                                    │
                                               Tách chunk & Embeddings              ▼
                                                ┌─────────────┐ Chunk + Metadata ┌───────┐
                                                │ Qdrant DB   │ ◄─────────────── │ Model │
                                                └─────────────┘                  └───────┘
```

### 5.2 Luồng 2: Sinh viên Hỏi đáp & Nhận Phản hồi RAG dạng Streaming
1. Sinh viên vào môn học, chọn mục "Trợ giảng ảo", chọn phiên chat hiện có hoặc bấm "Tạo phiên trò chuyện mới".
2. Sinh viên nhập câu hỏi (dưới 1.000 ký tự) và bấm gửi.
3. Client kiểm tra Quota còn lại trong ngày (nếu > 0 thì cho phép gửi).
4. RAG Service nhận câu hỏi, sinh vector truy vấn và tìm kiếm Top 3–5 chunks tài liệu có liên quan nhất trong Qdrant.
5. Kiểm tra điểm tương đồng:
   - Nếu điểm tương đồng cao: Hệ thống ghép Context + Lịch sử chat gần nhất + System Prompt (xác định phong cách Socratic nếu là bài tập, hoặc giải thích trực tiếp nếu là lý thuyết).
   - Nếu điểm tương đồng thấp (< 0.65): Trả về câu từ chối chuẩn ngoài phạm vi.
6. RAG Service gọi LLM và mở kết nối SSE stream nội dung phản hồi về giao diện sinh viên theo thời gian thực.
7. Khi hoàn tất, giao diện hiển thị các trích dẫn tài liệu đính kèm bên dưới câu trả lời.

```
┌───────────┐ Hỏi bài (SSE) ┌─────────────┐ Vector Search ┌───────────┐
│ Sinh viên │ ────────────► │ RAG Service │ ────────────► │ Qdrant DB │
└───────────┘               └─────────────┘               └───────────┘
      ▲                            │                            │
      │ Stream Markdown + Citations│ Top 3-5 Chunks liên quan   ▼
      └────────────────────────────┴────── Prompt + Context ◄───┘
                                   │
                                   ▼ Gọi LLM
                            ┌──────────────┐
                            │ LLM Service  │
                            └──────────────┘
```

### 5.3 Luồng 3: Sinh viên Tương tác với Trích dẫn Tài liệu (Interactive Citations)
1. Trong câu trả lời của AI, sinh viên thấy trích dẫn được gắn link nổi bật: `[Slide_Chuong_2.pdf, trang 14]`.
2. Sinh viên click vào đường dẫn trích dẫn.
3. Màn hình mở thanh panel PDF Viewer bên phải (hoặc modal xem trước tài liệu).
4. Trình xem tự động cuộn đến chính xác trang 14 của tài liệu `Slide_Chuong_2.pdf` và highlight đoạn văn bản liên quan.
5. Sinh viên có thể đối chiếu trực tiếp kiến thức giữa câu trả lời của AI và tài liệu gốc của giảng viên.

### 5.4 Luồng 4: Giảng viên Xem Báo cáo Thống kê Ẩn danh (Analytics Dashboard)
1. Giảng viên truy cập tab "Thống kê Trợ giảng" trong trang quản trị môn học.
2. Hệ thống tải dữ liệu tổng hợp đã được ẩn danh từ cơ sở dữ liệu:
   - Bảng xếp hạng Top 5 chủ đề/từ khóa được hỏi nhiều nhất tuần qua (ví dụ: *"Deadlock trong HĐH"*, *"Thuật toán Round Robin"*).
   - Biểu đồ đường thể hiện mật độ câu hỏi tăng vọt trước ngày thi hoặc ngày nộp bài tập lớn.
3. Giảng viên ghi nhận các chủ đề sinh viên đang thắc mắc nhiều để dành 15 phút đầu buổi học tiếp theo giải đáp trực tiếp trên lớp.

## 6. System Behavior Deep Dive

### 6.1 Bảng điểm quyết định (Decision Points)

| Mã | Điểm quyết định | Điều kiện | Hành vi hệ thống |
|---|---|---|---|
| **DP-01** | **Xác định loại câu hỏi (Pedagogy Classifier)** | Câu hỏi chứa từ khóa bài tập, code cụ thể, hoặc yêu cầu giải hộ ("giải bài này", "cho xin code", "đáp án câu 3"). | Kích hoạt System Prompt phong cách **Socratic**: từ chối đưa lời giải trực tiếp, gợi ý công thức/nguyên lý trong tài liệu, đưa ra câu hỏi gợi mở từng bước. |
| **DP-02** | **Xác định loại câu hỏi (Pedagogy Classifier)** | Câu hỏi hỏi về khái niệm, định nghĩa, so sánh lý thuyết ("là gì", "tại sao", "phân biệt A và B"). | Kích hoạt System Prompt giải thích trực tiếp, rõ ràng, đính kèm đầy đủ thẻ trích dẫn số trang. |
| **DP-03** | **Độ tin cậy ngữ cảnh (Grounding Threshold)** | Điểm tương đồng cosine cao nhất của các chunks trong Qdrant < 0.65. | Không cho phép LLM suy đoán bừa bãi; kích hoạt fallback từ chối lịch sự bằng mẫu văn bản chuẩn. |
| **DP-04** | **Kiểm tra Hạn mức ngày (Daily Quota Check)** | Số câu hỏi sinh viên đã gửi trong ngày >= 50. | Chặn gửi câu hỏi mới; hiển thị thông báo chạm hạn mức kèm đồng hồ đếm ngược đến 00:00 để reset. |
| **DP-05** | **Độ dài câu hỏi đầu vào (Input Length Check)** | Độ dài chuỗi câu hỏi > 1.000 ký tự. | Chặn gửi ngay tại client (disable nút gửi) và từ chối xử lý tại API Gateway nếu cố tình gửi request vượt ngưỡng. |

### 6.2 Ma trận kịch bản (Scenario Matrix)

| Kịch bản | Tình huống kích hoạt | Hành vi hệ thống & Phản hồi | Trạng thái hiển thị |
|---|---|---|---|
| **Happy Path** | Sinh viên hỏi câu lý thuyết nằm trong giáo trình môn học (Quota còn, < 1.000 ký tự). | Truy xuất 3 chunks, LLM stream câu trả lời trong vòng 3–5s, đính kèm 2 trích dẫn clickable, giảm quota đi 1. | Hiển thị tin nhắn dạng Markdown chuẩn, trích dẫn nổi bật màu xanh dương. |
| **Negative 1: Ngoài phạm vi** | Sinh viên hỏi câu hỏi đời sống hoặc kiến thức môn học khác không có trong tài liệu. | Điểm cosine < 0.65, hệ thống trả về thông điệp chuẩn từ chối hỗ trợ ngoài phạm vi, không trừ quota của sinh viên. | Hộp tin nhắn cảnh báo màu vàng nhẹ kèm lời khuyên hỏi giảng viên. |
| **Negative 2: Vượt Quota ngày** | Sinh viên gửi câu hỏi thứ 51 trong cùng một ngày. | Hệ thống từ chối nhận câu hỏi, không gọi RAG/LLM. | Modal thông báo: *"Bạn đã dùng hết 50 lượt hỏi hôm nay. Vui lòng quay lại vào ngày mai!"*. |
| **Negative 3: Yêu cầu giải hộ bài tập** | Sinh viên dán nguyên đề thi/bài tập lớn vào khung chat. | Bộ phân loại nhận diện yêu cầu giải bài; AI đóng vai gia sư Socratic đặt câu hỏi dẫn dắt từng bước. | Tin nhắn dạng câu hỏi gợi ý, highlight các mục cần đọc trong Slide. |
| **Boundary 1: Câu hỏi quá dài** | Sinh viên paste đoạn văn 1.500 ký tự vào ô chat. | Giao diện hiển thị viền đỏ cảnh báo (1.500/1.000 ký tự), vô hiệu hóa nút gửi kèm dòng nhắc nhở. | Cảnh báo đỏ dưới khung nhập liệu. |
| **Boundary 2: File tài liệu bị lỗi chữ (Scan/Ảnh)** | Giảng viên upload file PDF dạng ảnh chụp không có text layer. | Ingestion pipeline thất bại ở bước trích xuất text; gửi thông báo lỗi cho giảng viên yêu cầu upload file bản chuẩn. | Trạng thái tài liệu chuyển sang `Lỗi xử lý (Không có văn bản số)`. |
| **Degraded 1: Timeout gọi LLM (> 30s)** | Mạng chậm hoặc nhà cung cấp LLM bị quá tải không trả về token trong 30s. | Ngắt kết nối SSE, hoàn trả 1 lượt quota cho sinh viên, hiển thị nút "Thử lại câu hỏi này". | Tin nhắn báo lỗi mạng kèm nút bấm Retry thuận tiện. |
| **Degraded 2: File PDF nguồn bị xóa/sửa** | Sinh viên bấm vào trích dẫn của tài liệu cũ đã bị giảng viên xóa hoặc thay thế. | PDF Viewer hiển thị thông báo tài liệu đã cập nhật, đồng thời hiển thị đoạn text trích dẫn đã được lưu trong DB. | Banner thông báo: *"Tài liệu gốc đã thay đổi. Đoạn trích dẫn lưu trữ: [...]"*. |

### 6.3 Chuyển dịch trạng thái (State Transition)

```
[Khởi tạo Session] ──► [Session: Hoạt động] ──► [Gửi câu hỏi: Đang xử lý]
                             ▲                               │
                             │ Trả lời hoàn tất (Streaming)   │
                             └───────────────────────────────┘
                                                             │
                                                             ▼ (Lỗi / Timeout)
                                                [Báo lỗi & Hoàn Quota]
```

- **Vòng đời Phiên chat (Chat Session Lifecycle):**
  - `Active` (Hoạt động): Đang mở, cho phép hỏi đáp và duy trì lịch sử context.
  - `Archived/Deleted` (Đã xóa): Sinh viên chủ động xóa hoặc môn học kết thúc học kỳ.
- **Trạng thái Xử lý Tài liệu (Document Ingestion Lifecycle):**
  - `Uploaded` ➔ `Extracting` ➔ `Vectorizing` ➔ `Ready` (Sẵn sàng) HOẶC `Failed` (Lỗi trích xuất/vector).

### 6.4 Giao dịch dở dang (Interrupted Transactions)

- **Sinh viên tắt tab/mất mạng khi AI đang stream câu trả lời:**
  - Client đóng kết nối SSE ➔ Backend phát hiện ngắt kết nối (Client Disconnect), lập tức hủy lời gọi API tới LLM để tiết kiệm token chi phí.
  - Nội dung đã stream dở dang được lưu lại vào cơ sở dữ liệu với cờ `interrupted: true` để khi sinh viên F5 mở lại phiên chat vẫn thấy nội dung đã sinh đến thời điểm ngắt kết nối.
- **Mất mạng khi đang tải trang PDF trong trình xem trích dẫn:**
  - Trình xem PDF hiển thị nút "Tải lại tài liệu" mà không làm ảnh hưởng hay mất mát nội dung hội thoại đang trò chuyện.

## 7. Validation, Limits & Error Wording

| Trường / Hành động | Quy tắc kiểm tra (Validation Rule) | Thông điệp thông báo lỗi (Error Wording) |
|---|---|---|
| **Độ dài câu hỏi** | Độ dài tối thiểu 5 ký tự; tối đa 1.000 ký tự. | *"Câu hỏi của bạn quá dài (tối đa 1.000 ký tự). Vui lòng rút gọn ý chính để trợ giảng hỗ trợ tốt nhất."* |
| **Hạn mức sử dụng ngày** | Tối đa 50 lượt hỏi / ngày / sinh viên. | *"Bạn đã sử dụng hết 50 lượt hỏi trong ngày hôm nay. Hạn mức sẽ được làm mới vào lúc 00:00 ngày mai."* |
| **Câu hỏi ngoài phạm vi** | Cosine similarity < 0.65 trong cơ sở dữ liệu vector. | *"Câu hỏi này nằm ngoài tài liệu của lớp nên mình không thể trả lời chắc chắn. Bạn vui lòng tham khảo thêm tài liệu môn học hoặc thảo luận cùng giảng viên nhé!"* |
| **Tài liệu tải lên** | Định dạng bắt buộc `.pdf`, dung lượng tối đa 50MB, phải có lớp văn bản số (digital text). | *"File tài liệu không hợp lệ. Vui lòng tải lên file PDF có chứa văn bản (dung lượng dưới 50MB)."* |
| **Timeout xử lý** | Quá 30 giây kể từ khi gửi câu hỏi mà không nhận được phản hồi từ server. | *"Hệ thống phản hồi chậm do quá tải mạng. Vui lòng bấm 'Thử lại' hoặc đổi câu hỏi khác."* |

## 8. Key Assumptions

1. **Chất lượng Tài liệu Nguồn:** Toàn bộ tài liệu giảng viên cung cấp là file PDF văn bản số (digital text, được xuất trực tiếp từ PowerPoint hoặc Word), đảm bảo quá trình trích xuất văn bản không bị lỗi font hay mất chữ.
2. **Quyền riêng tư & Đạo đức Học thuật:** Sinh viên sử dụng trợ giảng ảo với tinh thần tự học; giảng viên chấp nhận việc thống kê được ẩn danh hoàn toàn để tạo môi trường cởi mở cho sinh viên đặt câu hỏi.
3. **Hiệu năng Hạ tầng Vector DB:** Qdrant Vector DB triển khai trên hạ tầng máy chủ đáp ứng thời gian tìm kiếm Top-K vector dưới 200ms cho các môn học có quy mô từ 5–10 giáo trình lớn.

## 9. Risks & Mitigation

| Rủi ro (Risk) | Mức độ | Biện pháp giảm thiểu (Mitigation) |
|---|---|---|
| **Ảo giác kiến thức (Hallucination)** | **Cao** | Bắt buộc gài System Prompt nghiêm ngặt (Strict Grounding): Chỉ trả lời dựa vào Context được cung cấp. Nếu Context không đủ thông tin, bắt buộc kích hoạt câu từ chối chuẩn đã định nghĩa trước. |
| **Sinh viên gian lận bài tập (Cheating)** | **Trung bình** | Sử dụng Intent Classifier phát hiện câu hỏi bài tập để kích hoạt phong cách Socratic; chỉ giải thích phương pháp giải, tuyệt đối không sinh trọn vẹn đoạn mã hoặc kết quả cuối cùng. |
| **Bùng nổ chi phí gọi API LLM** | **Cao** | Giới hạn 50 câu/ngày/SV; chunk tài liệu súc tích (300–500 từ); chỉ lấy Top 3–5 chunks; áp dụng Semantic Caching cho các câu hỏi tương đồng đã được hỏi trước đó. |
| **Nghẽn kết nối Streaming SSE** | **Thấp** | Thiết lập timeout đóng kết nối sau 30s; hỗ trợ ngắt socket kịp thời khi phía client đóng tab để giải phóng tài nguyên server. |

## 10. Success Criteria

- **Thời gian phản hồi (TTFT):** Thời gian sinh token đầu tiên (Time To First Token) đạt dưới 2.0 giây; hoàn thành toàn bộ câu trả lời trung bình dưới 8.0 giây.
- **Độ chính xác của trích dẫn (Citation Accuracy):** 100% đường dẫn trích dẫn mở chính xác tài liệu và trang tài liệu chứa thông tin liên quan.
- **Mức độ hài lòng của sinh viên (Student Satisfaction):** Đạt tỷ lệ phản hồi hữu ích (Thumbs Up) >= 80% trên tổng số câu hỏi được giải đáp.
- **Độ an toàn kiến thức (Grounding Fidelity):** Tỷ lệ từ chối đúng đối với các câu hỏi ngoài phạm vi môn học đạt >= 95%, không phát sinh tình trạng bịa đặt thông tin.

## 11. Open Questions

1. **Mở rộng Đa phương thức (Multimodal):** Trong tương lai (GR3), môn học Kiến trúc máy tính hoặc Mạng máy tính có nhiều sơ đồ mạch và biểu đồ gói tin phức tạp; cần đánh giá chi phí khi tích hợp Multimodal Vision Model để phân tích hình ảnh trong tài liệu.
2. [x] **Câu trả lời được Giảng viên Ghim (Pinned Answers):** ➔ *Đã giải quyết trong BRD (BR-TR-06): Cho phép Giảng viên ghim câu trả lời mẫu cho các câu hỏi phổ biến; AI ưu tiên hiển thị câu trả lời chuẩn này của giảng viên kèm nhãn "Được Giảng viên phê duyệt".*

## 12. Next Steps (BA Pipeline)

1. **User Flow & Screen Structure:** Chạy `/user-flow ai-tutor-rag` để xây dựng sơ đồ phân chia luồng thao tác người dùng (Giao diện Chat đa phiên, Trình xem PDF trích dẫn 2 cột, Dashboard thống kê giảng viên).
2. **Wireframe HTML:** Chạy `/wireframe-html ai-tutor-rag` để phác thảo giao diện HTML đen-trắng chi tiết cho Designer.
3. **Module & Function SRS:** Chạy `/srs ai-tutor-rag --module` và `/srs ai-tutor-rag --fc` để đặc tả chi tiết các màn hình và logic tích hợp API Microservices.

