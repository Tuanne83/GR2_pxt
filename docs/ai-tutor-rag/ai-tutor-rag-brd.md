---
type: brd
feature: ai-tutor-rag
status: draft
updated: 2026-11-09
links:
  - "docs/ai-tutor-rag/brainstorms/tro-giang-ao-rag.md"
  - "docs/project-overview/brainstorms/gr2-ai-edtech-tong-quan.md"
  - "docs/_shared/project-profile.md"
---

# Trợ Giảng Ảo Hỏi Đáp Tài Liệu Môn Học (RAG-based Virtual Teaching Assistant) — Business Requirements Document

## 1. Executive Summary

Phân hệ **Trợ giảng ảo RAG (`ai-tutor-rag`)** thuộc đồ án Nền tảng học tập trực tuyến tích hợp AI (GR2), được xây dựng nhằm giải quyết tình trạng sinh viên bị đứt gãy mạch tự học khi gặp vướng mắc ngoài giờ lên lớp (đặc biệt vào ban đêm hoặc cuối tuần). Tính năng thiết lập một trợ lý học tập AI chuyên biệt hoạt động 24/7 cho từng lớp học, ứng dụng kiến trúc **Retrieval-Augmented Generation (RAG)** để trả lời thắc mắc của sinh viên dựa trên kho tri thức tài liệu bài giảng chính thống (Slide, Giáo trình, Hướng dẫn thực hành) do giảng viên trực tiếp tải lên.

Hệ thống tạo sự khác biệt thông qua 4 trụ cột nghiệp vụ:
1. **Phong cách sư phạm kết hợp (Hybrid Pedagogical Style):** Trả lời trực tiếp, cô đọng kèm trích dẫn số trang cho câu hỏi lý thuyết; kích hoạt chế độ **Socratic** đặt câu hỏi định hướng từng bước tư duy khi phát hiện câu hỏi bài tập về nhà (tuyệt đối không giải hộ hay cung cấp code hoàn chỉnh).
2. **Không gian làm việc đa phiên (Multi-session Workspace):** Cho phép sinh viên tạo và quản lý nhiều chủ đề thảo luận độc lập theo từng chương mục hoặc bài tập.
3. **Trích dẫn tương tác một chạm (Interactive Citations):** Bấm vào thẻ trích dẫn `[Slide X, trang Y]` để mở trình xem PDF tích hợp và tự động cuộn đến chính xác trang tài liệu nguồn.
4. **Báo cáo ẩn danh cho Giảng viên (Instructor Analytics):** Tổng hợp Top 5 chủ đề được hỏi nhiều nhất và xu hướng thắc mắc của cả lớp, ẩn danh 100% danh tính cá nhân nhằm bảo vệ quyền riêng tư và giúp giảng viên nhận diện lỗ hổng kiến thức để kịp thời củng cố trên lớp.

## 2. Business Problem & Context

### 2.1 Problem Statement

| ID | Business Condition | Baseline | Business Impact | Evidence |
|---|---|---|---|---|
| **BP-TR-01** | Sinh viên đại học thường tự học và làm bài tập vào khung giờ đêm muộn (21h–02h) hoặc cuối tuần. Khi gặp khúc mắc, sinh viên không thể liên hệ ngay với giảng viên; các diễn đàn học tập (Forum/Moodle) có độ trễ trả lời từ 24–48 giờ. | Sinh viên phải chờ đợi từ **1 đến 2 ngày** để nhận được câu trả lời cho một thắc mắc nhỏ; giảng viên bị quá tải vì phải trả lời lặp đi lặp lại các câu hỏi giống nhau từ nhiều sinh viên. | Mạch tư duy học tập bị gián đoạn, sinh viên nản lòng và dễ bỏ dở bài tập; giảng viên mất nhiều thời gian trả lời tin nhắn/email cá nhân ngoài giờ. | Khảo sát thói quen tự học của sinh viên các trường đại học kỹ thuật; nhật ký hoạt động trên diễn đàn trao đổi môn học. |
| **BP-TR-02** | Sinh viên có xu hướng sử dụng các công cụ AI đại trà bên ngoài (ChatGPT, Claude web), nhưng các công cụ này thường trả lời chung chung, không bám sát giáo trình trường hoặc đưa ra quy chuẩn công nghệ khác với yêu cầu môn học (thư viện ngoài, chuẩn kiến trúc). | Tỷ lệ câu trả lời của AI ngoài bị ảo giác (hallucination) hoặc trả về code hoàn chỉnh bài tập về nhà lên tới **40–60%**. | Sinh viên tiếp thu kiến thức sai lệch mà không thể tự kiểm chứng; nguy cơ lạm dụng AI để chép bài tập đối phó (cheating) làm suy giảm năng lực tự nghiên cứu và tư duy phản biện. | Phản ánh của các giảng viên chấm bài tập lớn phát hiện sinh viên nộp code copy nguyên bản từ ChatGPT; biên bản họp chuyên môn bộ môn. |

### 2.2 Opportunity & Why Now

- **Sự hoàn thiện của công nghệ RAG & Vector Database:** Kiến trúc Retrieval-Augmented Generation kết hợp với cơ sở dữ liệu vector tốc độ cao (Qdrant) cho phép giới hạn hoàn toàn phạm vi tri thức của LLM vào các tài liệu PDF do giảng viên cung cấp, triệt tiêu ảo giác và đảm bảo câu trả lời chuẩn xác theo giáo trình.
- **Kỹ thuật Prompting sư phạm (Socratic Prompting):** Mô hình AI hiện nay đủ năng lực phân loại mục đích câu hỏi của người học (Intent Classification) để điều chỉnh giọng điệu: chuyển từ vai trò "người trả lời trực tiếp" sang "người thầy định hướng", dẫn dắt sinh viên tự tìm ra đáp án.
- **Phù hợp kiến trúc Microservice của GR2:** Tách riêng **RAG Service** xử lý vector embeddings và streaming Server-Sent Events (SSE), đảm bảo thời gian phản hồi tức thì (Time To First Token $< 2$s) mà không gây quá tải cho Web Core LMS.

### 2.3 Strategic Alignment

- **Mục tiêu chuyển đổi số giáo dục:** Hiện thực hóa mô hình học tập thông minh 24/7, hỗ trợ sinh viên tự học mọi lúc mọi nơi theo đúng chuẩn đầu ra của học phần.
- **Giá trị cốt lõi của đồ án GR2:** Là phân hệ tương tác AI trực tiếp nhất với sinh viên, thể hiện sự kết hợp hài hòa giữa công nghệ GenAI hiện đại và phương pháp sư phạm tiến bộ.

## 3. Current State, Future State & Gap

### 3.1 Current State (AS-IS)

1. Sinh viên đọc slide bài giảng vào ban đêm, gặp một đoạn giải thuật khó hiểu.
2. Sinh viên gửi câu hỏi lên diễn đàn môn học hoặc gửi email cho giảng viên.
3. Sinh viên phải chờ 1–2 ngày mới nhận được phản hồi, lúc này mạch học bài đã bị gián đoạn.
4. Một số sinh viên copy câu hỏi sang ChatGPT ngoài: AI trả về lời giải nhưng sử dụng cú pháp thư viện khác với bài giảng trên lớp, khiến sinh viên bối rối hoặc làm bài sai quy chuẩn môn học.
5. Giảng viên lên lớp không có công cụ nào để biết tuần qua lớp mình đang gặp khó khăn ở chương nào, chỉ giảng bài theo giáo án định sẵn.

### 3.2 Future State (TO-BE)

1. Sinh viên vào môn học, chọn mục "Trợ giảng ảo", tạo phiên trò chuyện theo chủ đề (ví dụ: *"Chương 2 - Tiến trình và Luồng"*).
2. Sinh viên nhập câu hỏi: Nếu là hỏi khái niệm lý thuyết ➔ Trợ giảng AI trả lời trực tiếp, rõ ràng dạng streaming trong vòng 3–5 giây, đính kèm thẻ trích dẫn `[Slide_Chuong_2.pdf, trang 14]`.
3. Sinh viên click vào thẻ trích dẫn ➔ Giao diện mở ngay trình xem PDF bên cạnh và cuộn trực tiếp tới trang 14 để sinh viên đối chiếu.
4. Nếu sinh viên gửi nguyên đề bài tập về nhà nhờ giải ➔ Trợ giảng AI nhận diện và chuyển sang chế độ **Socratic**: từ chối cho code/lời giải trực tiếp, chỉ ra công thức liên quan trong slide và đặt câu hỏi gợi mở từng bước để sinh viên tự tư duy.
5. Nếu câu hỏi nằm ngoài tài liệu môn học ➔ AI từ chối lịch sự bằng câu trả lời chuẩn, khuyên sinh viên hỏi thêm giảng viên.
6. Giảng viên truy cập Dashboard "Thống kê Trợ giảng": xem biểu đồ Top 5 chủ đề sinh viên thắc mắc nhiều nhất tuần qua (ẩn danh 100% sinh viên) và có thể **Ghim câu trả lời chuẩn (Pinned FAQ)** cho các câu hỏi phổ biến.

### 3.3 Gap

| Gap | Mô tả | Ưu tiên |
|---|---|---|
| **GAP-01: Kho tri thức RAG bám sát giáo trình** | Hệ thống LMS truyền thống chưa có cơ chế bóc tách vector và truy xuất ngữ cảnh chính xác từ tài liệu PDF bài giảng của lớp. | **Cao (P0)** |
| **GAP-02: Bộ lọc Socratic chống gian lận bài tập** | Các chatbot AI thông thường trả lời thẳng đáp án/code bài tập; thiếu bộ phân loại mục đích để kích hoạt phản hồi gợi mở tư duy. | **Cao (P0)** |
| **GAP-03: Trích dẫn liên kết trực tiếp trang PDF** | Chưa có tính năng liên kết ngược từ câu trả lời của AI đến số trang cụ thể trong file PDF bài giảng của giảng viên. | **Cao (P0)** |
| **GAP-04: Báo cáo phân tích ẩn danh cho Giảng viên** | Giảng viên hoàn toàn thiếu số liệu định lượng về các chủ đề sinh viên hay bị "kẹt" để kịp thời củng cố bài giảng trên lớp. | **Cao (P0)** |

## 4. Stakeholders

| Stakeholder Role | Interest | Influence | Stakeholder Requirement / Expectation |
|---|---|---|---|
| **Sinh viên (Student)** | Được giải đáp thắc mắc ngay lập tức 24/7; câu trả lời bám sát slide bài giảng; trích dẫn số trang rõ ràng để kiểm chứng; quản lý lịch sử trò chuyện theo chủ đề. | **Cao** | Tốc độ phản hồi nhanh (streaming mượt mà); trích dẫn click là mở đúng trang tài liệu; được gợi ý phương pháp giải khi gặp bài khó; danh tính được bảo mật tuyệt đối khi đặt câu hỏi. |
| **Giảng viên (Instructor)** | Giảm tải việc trả lời các câu hỏi cơ bản lặp lại; sinh viên không dùng AI chép bài tập; nắm bắt được các chủ đề lớp đang yếu để giảng bù. | **Cao** | Dễ dàng tải tài liệu bài giảng lên; AI tuân thủ nghiêm ngặt giáo trình của lớp; có báo cáo ẩn danh Top 5 chủ đề thắc mắc; có quyền ghim câu trả lời chuẩn cho các câu hỏi hay gặp. |
| **Quản trị viên / Nhà trường (Admin)** | Đảm bảo hệ thống vận hành ổn định, không bị rò rỉ dữ liệu giữa các môn học và kiểm soát chi phí gọi API LLM. | **Trung bình** | Cô lập không gian vector (tenant isolation theo lớp học); kiểm soát hạn mức quota (50 câu/ngày/SV); cơ chế ngắt socket kịp thời khi client disconnect để tiết kiệm token. |

## 5. Business Objectives & Success Measures

| ID | Objective | Baseline | Target | Timeframe | Success Measure |
|---|---|---|---|---|---|
| **BO-TR-01** | Cung cấp dịch vụ hỗ trợ học tập tức thì 24/7 cho sinh viên với độ trễ tối thiểu. | Sinh viên mất từ 24–48 giờ để nhận phản hồi từ diễn đàn hoặc email của giảng viên. | Giảm **$\ge 80\%$** thời gian chờ giải đáp; thời gian sinh token đầu tiên (TTFT) **$\le 4.0$ giây**; hoàn tất câu trả lời trung bình **$\le 8.0$ giây**. | Vận hành liên tục trong kỳ học | Đo lường độ trễ từ lúc gửi câu hỏi đến khi nhận token đầu tiên và hoàn tất qua kết nối SSE. |
| **BO-TR-02** | Đảm bảo tính chính xác, bám sát giáo trình và an toàn học thuật (Grounding Fidelity). | AI ngoài có tỷ lệ ảo giác và cung cấp kiến thức lệch giáo trình lên tới 40–50%. | **100%** trích dẫn tài liệu mở chính xác trang nguồn; tỷ lệ từ chối câu hỏi ngoài giáo trình đạt **$\ge 95\%$**; **0%** trường hợp AI giải hộ trực tiếp code/đáp án bài tập về nhà. | Đánh giá ngẫu nhiên định kỳ | Kiểm thử tự động trên bộ câu hỏi kiểm thử và thống kê các trường hợp kích hoạt chế độ Socratic. |
| **BO-TR-03** | Nâng cao mức độ hài lòng và tính tự chủ trong học tập của Sinh viên. | Sinh viên đánh giá mức độ hữu ích của các kênh hỗ trợ truyền thống chỉ đạt 50–60%. | **$\ge 80\%$** phản hồi tích cực (Thumbs Up) từ sinh viên trên tổng số các câu hỏi được trợ giảng giải đáp. | Trong suốt kỳ học | Tỷ lệ đánh giá Thumbs Up / Thumbs Down trên giao diện người dùng. |
| **BO-TR-04** | Cung cấp thông tin định lượng giúp Giảng viên cải tiến chất lượng giảng dạy trên lớp. | Giảng viên có 0% báo cáo số liệu thống kê về các khúc mắc tự học của sinh viên ngoài giờ lên lớp. | **100%** lớp học có báo cáo Top 5 chủ đề được hỏi nhiều nhất được cập nhật tự động hàng tuần phục vụ giảng viên điều chỉnh bài giảng. | Hàng tuần trong học kỳ | Tỷ lệ các lớp học có dữ liệu báo cáo thống kê hiển thị đầy đủ trên Dashboard giảng viên. |

## 6. Business Scope

### 6.1 In Scope

- **Quản lý Kho tri thức phân lập theo Lớp học (Classroom-level Knowledge Base):**
  - Giảng viên tải lên tài liệu giảng dạy định dạng PDF (Slide bài giảng, Ebook, Hướng dẫn thực hành $\le 50$MB, có digital text).
  - Hệ thống tự động bóc tách text, chia đoạn (chunk 300–500 từ, overlap 50 từ), sinh embeddings và lưu trữ tại Qdrant phân lập theo từng lớp học của giảng viên phụ trách.
- **Không gian Trò chuyện Đa phiên (Multi-session Chat Workspace):**
  - Sinh viên có thể tạo nhiều phiên trò chuyện (chat threads) độc lập trong môn học (ví dụ: Session "Chương 2", Session "Ôn thi Giữa kỳ").
  - Hỗ trợ đổi tên phiên chat, tải lại lịch sử hội thoại gần nhất và xóa phiên chat.
- **Chính sách Xóa mềm & Ẩn danh (Soft Delete & Anonymize):**
  - Khi sinh viên xóa phiên chat, phiên trò chuyện biến mất trên giao diện người dùng; tuy nhiên nội dung câu hỏi được ẩn danh hóa và lưu giữ để phục vụ tổng hợp báo cáo Top 5 chủ đề.
- **RAG Pipeline & Truy xuất Ngữ cảnh:**
  - Nhận câu hỏi, tìm kiếm Top 3–5 chunks có độ tương đồng cosine cao nhất trong kho tài liệu lớp học; lọc thô theo ngưỡng hiệu chỉnh theo mô hình nhúng (`BR-04` của `MD.TGAR`, không còn hằng số cố định), rồi mô hình sinh tự xác nhận các chunk có chứa căn cứ hay không trước khi trả lời — thiếu căn cứ ở một trong hai bước đều kích hoạt fallback từ chối chuẩn ngoài phạm vi.
- **Phản hồi Sư phạm Kết hợp (Hybrid Pedagogical Prompting):**
  - *Hỏi lý thuyết:* Giải thích trực tiếp, rõ ràng kèm thẻ trích dẫn số trang.
  - *Hỏi bài tập/đề thi:* Kích hoạt chế độ Socratic, chỉ dẫn nguyên lý trong slide, đặt câu hỏi gợi mở từng bước, từ chối đưa lời giải/code hoàn chỉnh.
- **Trích dẫn Tương tác Mở tài liệu (Interactive Citations):**
  - Câu trả lời gắn kèm thẻ trích dẫn `[Tên file, trang X]`. Bấm vào thẻ sẽ mở panel PDF Viewer bên cạnh và cuộn trực tiếp tới trang tài liệu tương ứng.
- **Phản hồi Trực tiếp Dạng Luồng (SSE Streaming):**
  - Truyền dữ liệu streaming qua Server-Sent Events (SSE) hiển thị chữ theo thời gian thực; cơ chế timeout tự động ngắt kết nối sau 30 giây.
- **Kiểm soát Hạn mức Bảo vệ Tài nguyên (Quotas & Limits):**
  - Giới hạn tối đa 1.000 ký tự/câu hỏi; tối đa 50 câu hỏi/sinh viên/môn học/ngày (reset lúc 00:00 UTC+7).
- **Ghim Câu trả lời Chuẩn của Giảng viên (Pinned FAQ):**
  - Giảng viên có quyền ghim câu trả lời mẫu cho các câu hỏi phổ biến; AI sẽ ưu tiên đưa ra câu trả lời chuẩn này kèm trích dẫn khi sinh viên hỏi trúng chủ đề.
- **Báo cáo Thống kê Ẩn danh cho Giảng viên (Instructor Analytics - Mức A):**
  - Dashboard trực quan hiển thị Top 5 chủ đề/từ khóa được hỏi nhiều nhất và biểu đồ tần suất câu hỏi theo thời gian; bảo mật 100% danh tính cá nhân của sinh viên.

### 6.2 Out of Scope

- **Hỏi đáp bằng Giọng nói (Voice Chat):** Tích hợp Web Speech API đàm thoại hai chiều được quy hoạch cho giai đoạn sau (GR3).
- **RAG Đa phương thức (Multimodal Vision RAG):** Phân tích các biểu đồ mạng, sơ đồ mạch điện phức tạp trong tài liệu dạng ảnh được chuyển sang phạm vi mở rộng (GR3).
- **Tự động gửi email giải đáp cho sinh viên:** Hệ thống chỉ tương tác trực tuyến trên nền tảng web, không gửi email tự động trả lời câu hỏi.
- **Kho tri thức dùng chung liên trường:** Hệ thống chỉ phân lập trong phạm vi lớp học/môn học của trường đại học, không tích hợp dữ liệu bên ngoài.

### 6.3 Assumptions

1. Giảng viên cung cấp tài liệu bài giảng số hóa chính thống (slide PPT xuất sang PDF, giáo trình Word/PDF số) có lớp văn bản chuẩn UTF-8, không phải tài liệu scan chất lượng kém dạng ảnh chụp.
2. Sinh viên sử dụng tài khoản học tập của trường, có ý thức tự học và tuân thủ liêm chính học thuật; chấp nhận việc AI đóng vai trò người dẫn dắt phương pháp chứ không làm hộ bài tập.
3. Hạ tầng Qdrant Vector DB đáp ứng thời gian truy vấn Top-K vector dưới 200ms cho các lớp học có quy mô từ 5–10 bộ slide/giáo trình lớn.

### 6.4 Constraints

- **Ràng buộc độ dài câu hỏi:** Câu hỏi của sinh viên có độ dài tối thiểu 5 ký tự và tối đa không quá 1.000 ký tự.
- **Ràng buộc hạn ngạch sử dụng:** Mỗi sinh viên bị giới hạn tối đa 50 lượt hỏi / ngày cho mỗi môn học để tránh tình trạng spam câu hỏi làm bùng nổ chi phí token API.
- **Ràng buộc thời gian chờ (Timeout):** Kết nối streaming SSE tự động ngắt sau 30 giây nếu hệ thống mạng hoặc mô hình AI phản hồi chậm trễ.

### 6.5 Dependencies

- **Cơ sở dữ liệu Vector Qdrant:** Lưu trữ và tìm kiếm vector embeddings của các đoạn tài liệu bài giảng môn học.
- **Hạ tầng Tệp tin (MinIO / S3):** Lưu trữ tệp PDF bài giảng phục vụ việc mở xem trực tiếp trang tài liệu trên trình duyệt.
- **Phân hệ Quản lý Lớp học (Course Management):** Cung cấp thông tin môn học, danh sách sinh viên lớp và phân quyền giảng viên.

## 7. High-level Business Requirements

| ID | Business Requirement | Business Objective | Priority |
|---|---|---|---|
| **BREQ-TR-01** | Hệ thống phải cho phép Giảng viên tải lên tài liệu bài giảng định dạng PDF ($\le 50$MB có text layer) và tự động bóc tách, sinh embeddings lưu vào kho vector phân lập theo từng Lớp học. | BO-TR-01, BO-TR-02 | **P0 (Must Have)** |
| **BREQ-TR-02** | Hệ thống phải cung cấp Không gian trò chuyện đa phiên (Multi-session Workspace) cho phép sinh viên tạo mới, đổi tên, xóa và xem lại lịch sử các phiên chat theo chủ đề. | BO-TR-01, BO-TR-03 | **P0 (Must Have)** |
| **BREQ-TR-03** | Hệ thống phải thực thi RAG Pipeline truy xuất Top 3–5 đoạn tài liệu liên quan nhất qua cổng chặn hai tầng (lọc thô theo ngưỡng hiệu chỉnh + mô hình sinh tự xác nhận căn cứ); không đủ căn cứ ở tầng nào, bắt buộc từ chối ngoài phạm vi bằng câu trả lời chuẩn. | BO-TR-02 | **P0 (Must Have)** |
| **BREQ-TR-04** | Hệ thống phải áp dụng Phong cách sư phạm kết hợp (Hybrid Prompting): giải thích trực tiếp cho câu hỏi lý thuyết, và chuyển sang chế độ Socratic gợi mở tư duy khi phát hiện câu hỏi bài tập. | BO-TR-02, BO-TR-03 | **P0 (Must Have)** |
| **BREQ-TR-05** | Hệ thống phải gắn kèm Thẻ trích dẫn tương tác `[Tên file, trang X]` trong câu trả lời, cho phép sinh viên bấm vào để mở PDF Viewer và tự động cuộn đến chính xác trang tài liệu nguồn. | BO-TR-02, BO-TR-03 | **P0 (Must Have)** |
| **BREQ-TR-06** | Hệ thống phải truyền dữ liệu phản hồi dạng luồng (SSE Streaming) với thời gian phản hồi token đầu tiên $\le 2$s và ngắt kết nối sau 30s nếu timeout; kiểm soát hạn mức 1.000 ký tự/câu và 50 câu/ngày/SV. | BO-TR-01 | **P0 (Must Have)** |
| **BREQ-TR-07** | Hệ thống phải cho phép Giảng viên Ghim câu trả lời chuẩn (Pinned FAQ) cho các thắc mắc phổ biến, giúp AI ưu tiên đưa ra câu trả lời chuẩn này khi sinh viên hỏi trúng chủ đề. | BO-TR-02, BO-TR-04 | **P1 (Should Have)** |
| **BREQ-TR-08** | Hệ thống phải cung cấp Báo cáo thống kê ẩn danh cho Giảng viên (Instructor Analytics) hiển thị Top 5 chủ đề thắc mắc nhiều nhất và biểu đồ tần suất câu hỏi theo thời gian, bảo mật 100% danh tính sinh viên. | BO-TR-04 | **P1 (Should Have)** |
| **BREQ-TR-09** | Hệ thống phải áp dụng cơ chế Xóa mềm & Ẩn danh (Soft Delete): khi sinh viên xóa phiên chat, giao diện người dùng được dọn dẹp nhưng dữ liệu câu hỏi được lưu giữ ẩn danh cho báo cáo thống kê. | BO-TR-04 | **P1 (Should Have)** |

## 8. Business Rules

| ID | Business Rule | Rationale |
|---|---|---|
| **BR-TR-01** | **Phân lập Kho tri thức theo Lớp học (Tenant Isolation):** Mỗi lớp học của một giảng viên phụ trách sở hữu một kho vector tài liệu độc lập trong Qdrant. Sinh viên lớp nào chỉ được hỏi đáp dựa trên tài liệu bài giảng của lớp đó. | Tránh xung đột yêu cầu kỹ thuật, giáo trình hoặc thư viện lập trình giữa các giảng viên khác nhau cùng dạy chung một môn học. |
| **BR-TR-02** | **Chính sách Sư phạm Kết hợp (Hybrid Pedagogy):** Khi sinh viên hỏi lý thuyết/khái niệm, AI trả lời trực tiếp kèm trích dẫn số trang. Khi sinh viên hỏi bài tập về nhà hoặc yêu cầu viết code hoàn chỉnh, AI bắt buộc chuyển sang chế độ **Socratic**: chỉ ra công thức/nguyên lý trong tài liệu, đặt câu hỏi định hướng từng bước và từ chối cung cấp lời giải/code trọn gói. | Ngăn chặn hiện tượng sinh viên lạm dụng AI để gian lận bài tập (cheating); rèn luyện năng lực tự tư duy và nghiên cứu tài liệu. |
| **BR-TR-03** | **Nguyên tắc Grounding & Từ chối Ngoài phạm vi — hai tầng:** (1) Lọc thô theo ngưỡng cosine hiệu chỉnh theo mô hình nhúng đang dùng (`BR-04` của `MD.TGAR`); (2) AI sinh câu trả lời phải tự xác nhận các đoạn tài liệu truy xuất có chứa căn cứ hay không TRƯỚC khi trả lời. Thiếu căn cứ ở tầng nào, AI tuyệt đối không được phép suy đoán bừa bãi mà bắt buộc phải từ chối lịch sự bằng mẫu văn bản chuẩn: *"Câu hỏi này nằm ngoài tài liệu của lớp nên mình không thể trả lời chắc chắn. Bạn vui lòng tham khảo thêm tài liệu môn học hoặc thảo luận cùng giảng viên nhé!"*. | Triệt tiêu hoàn toàn hiện tượng ảo giác (hallucination) của mô hình AI; bảo đảm tính chuẩn xác học thuật của môi trường đại học. Một ngưỡng cosine tuyệt đối không đủ làm cổng chặn duy nhất — xem Ghi chú đo thật ở `BR-04` của `MD.TGAR`. |
| **BR-TR-04** | **Hạn mức Sử dụng Bảo vệ Tài nguyên:** Giới hạn câu hỏi tối đa **1.000 ký tự** cho mỗi lần gửi; mỗi sinh viên chỉ được phép gửi tối đa **50 câu hỏi / ngày** cho mỗi môn học (hạn ngạch được làm mới vào lúc 00:00 UTC+7 hàng ngày). | Ngăn chặn hành vi spam câu hỏi, chống quá tải hệ thống và kiểm soát ngân sách chi phí token API LLM. |
| **BR-TR-05** | **Bắt buộc Trích dẫn Tương tác:** Mọi câu trả lời giải thích lý thuyết của AI bắt buộc phải đính kèm ít nhất 1 thẻ trích dẫn tài liệu hợp lệ dạng `[Tên file, trang X]`, có khả năng click để mở đúng trang PDF nguồn. | Giúp sinh viên đối chiếu trực tiếp với bài giảng gốc của thầy cô; tạo thói quen học tập có căn cứ khoa học. |
| **BR-TR-06** | **Ghim Câu trả lời Chuẩn (Pinned FAQ):** Khi giảng viên thiết lập một câu trả lời mẫu cho một chủ đề thắc mắc, hệ thống gán nhãn ưu tiên cao nhất cho câu trả lời này; khi sinh viên hỏi câu có độ tương đồng cao với chủ đề đã ghim, AI sẽ trả về nguyên văn câu trả lời chuẩn của giảng viên kèm ghi chú *"Câu trả lời được Giảng viên phê duyệt"*. | Giúp giảng viên chuẩn hóa câu trả lời cho các thắc mắc lặp lại nhiều lần, tăng tính nhất quán và độ tin cậy sư phạm. |
| **BR-TR-07** | **Chính sách Xóa mềm & Ẩn danh (Soft Delete):** Khi sinh viên thực hiện thao tác xóa một phiên trò chuyện, phiên đó sẽ biến mất hoàn toàn trên giao diện cá nhân của sinh viên; tuy nhiên, các câu hỏi trong phiên (đã được bóc tách loại bỏ toàn bộ thông tin định danh cá nhân) vẫn được lưu trữ trong cơ sở dữ liệu để phục vụ thuật toán tổng hợp báo cáo Top 5 chủ đề. | Bảo vệ quyền riêng tư của sinh viên nhưng vẫn bảo toàn dữ liệu phục vụ nghiên cứu và cải tiến bài giảng cho giảng viên. |
| **BR-TR-08** | **Bảo mật Danh tính Học tập (100% Anonymized Analytics):** Bảng điều khiển thống kê dành cho Giảng viên chỉ hiển thị dữ liệu tổng hợp cấp độ toàn lớp (từ khóa, chủ đề, số lượng câu hỏi biến động); tuyệt đối không hiển thị tên, mã sinh viên hay liên kết câu hỏi cụ thể với cá nhân nào. | Tạo môi trường an tâm tuyệt đối để sinh viên thoải mái đặt các câu hỏi mình chưa hiểu mà không sợ bị giảng viên đánh giá năng lực hay thành kiến điểm số. |

## 9. Cost-Benefit (định tính)

### 9.1 Cost Drivers

- **Chi phí gọi API LLM:** Phát sinh khi sinh vector truy vấn và sinh câu trả lời streaming; được kiểm soát bằng hạn mức cứng 50 câu/ngày/sinh viên, cắt chunk nhỏ (300–500 từ) và chỉ lấy Top 3–5 chunks.
- **Chi phí lưu trữ Vector DB (Qdrant):** Chi phí duy trì hạ tầng cơ sở dữ liệu vector để lưu trữ embeddings của tài liệu các lớp học.
- **Chi phí lưu trữ tệp PDF (Storage):** Chi phí lưu trữ slide bài giảng trên MinIO / Cloud Storage để phục vụ hiển thị trên PDF Viewer.

### 9.2 Expected Benefits

- **Hỗ trợ học tập 24/7 tức thì:** Giải quyết triệt để vấn đề "đứt gãy tư duy" khi sinh viên tự học đêm khuya hoặc cuối tuần, giúp sinh viên làm bài tập và ôn thi hiệu quả hơn.
- **Giải phóng thời gian ngoài giờ cho Giảng viên:** Giảm tải đến 70–80% thời gian giảng viên phải trả lời các tin nhắn, email hỏi bài cơ bản lặp đi lặp lại.
- **Bảo đảm chuẩn kiến thức và liêm chính học thuật:** Bó hẹp tri thức trong giáo trình của lớp, không lo sinh viên tiếp nhận kiến thức sai lệch từ AI ngoài; cơ chế Socratic ngăn chặn gian lận bài tập.
- **Cải thiện chất lượng giảng dạy trên lớp:** Báo cáo Top 5 chủ đề giúp giảng viên biết chính xác sinh viên đang "hổng" phần nào để dành thời gian đầu buổi học củng cố trọng tâm.

### 9.3 Priority / Rough ROI

- **Mức độ ưu tiên chiến lược:** **P0 / High Priority** (Tính năng tương tác AI trực tiếp, mang lại giá trị trải nghiệm nổi bật nhất cho sinh viên trong đồ án GR2).
- **Đánh giá ROI định tính:** Chi phí vận hành token API ở mức kiểm soát được (nhờ Quota 50 câu/ngày) nhưng mang lại giá trị to lớn về mặt nâng cao chất lượng đào tạo và sự hài lòng của người học.

## 10. Risks

| ID | Risk | Likelihood | Impact | Mitigation | Owner Role |
|---|---|---|---|---|---|
| **RISK-TR-01** | AI bị ảo giác (Hallucination) dẫn đến trả lời sai kiến thức chuyên môn hoặc bịa đặt số trang tài liệu. | **Trung bình** | **Cao** | Thiết lập chỉ thị System Prompt nghiêm ngặt (Strict Grounding): Chỉ trả lời dựa trên context được cung cấp; nếu thiếu context bắt buộc từ chối theo mẫu chuẩn (`BR-TR-03`); kiểm tra đối chiếu số trang hợp lệ trước khi render thẻ trích dẫn. | BA / Dev |
| **RISK-TR-02** | Sinh viên tìm cách "bẻ khóa" (Jailbreak / Prompt Injection) để ép AI giải hộ toàn bộ bài tập về nhà hoặc sinh mã nguồn hoàn chỉnh. | **Cao** | **Trung bình** | Áp dụng bộ lọc nhận diện intent bài tập (Socratic Classifier); gài chỉ thị an toàn cấp cao trong system prompt không bao giờ xuất code hoàn chỉnh khi phát hiện từ khóa bài tập. | Dev / Prompt Eng |
| **RISK-TR-03** | Bùng nổ chi phí gọi API LLM khi sinh viên spam liên tục các câu hỏi dài. | **Trung bình** | **Cao** | Áp dụng hạn ngạch cứng: Tối đa 1.000 ký tự/câu và 50 câu/sinh viên/ngày (`BR-TR-04`); tích hợp Semantic Caching cho các câu hỏi tương đồng đã được hỏi trong lớp. | Admin / Dev |
| **RISK-TR-04** | Kết nối streaming SSE bị nghẽn mạng hoặc treo socket làm sinh viên thấy màn hình loading vô tận. | **Thấp** | **Trung bình** | Cài đặt timeout ngắt kết nối sau 30 giây; xử lý ngắt socket tức thì khi sinh viên đóng tab hoặc tắt mạng; hiển thị nút "Thử lại câu hỏi này" trên giao diện. | Dev |

## 11. Open Questions

- [ ] **OQ-TR-1:** Trong tương lai (GR3), khi tích hợp RAG Đa phương thức (Multimodal Vision), hệ thống sẽ xử lý việc trích xuất và hiển thị các sơ đồ mạng phức tạp từ slide sang cửa sổ chat như thế nào để sinh viên dễ quan sát trên điện thoại?
- [ ] **OQ-TR-2:** Có nên cho phép Giảng viên thiết lập "Từ khóa cấm" (Blacklist keywords) riêng cho từng môn học để Trợ giảng AI tuyệt đối không trả lời các câu hỏi liên quan đến nội dung nhạy cảm đó không?

