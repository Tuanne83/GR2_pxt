# Tổng quan Dự án GR2: Hệ thống Hỗ trợ Giáo dục Tích hợp AI

## 1. Thông tin chung

* **Tên đề tài:** Cấu trúc và Phát triển Hệ thống Hỗ trợ Học tập và Đánh giá Tích hợp Trí tuệ Nhân tạo (AI). *(Có thể điều chỉnh theo tên chính thức của bạn)*

* **Loại hình:** Đồ án / Dự án nghiên cứu phát triển.

* **Học phần:** Đồ án 2 (GR2).

## 2. Mục tiêu và Lý do chọn đề tài

### Lý do chọn đề tài

* **Thực trạng:** Giáo viên hiện nay tốn rất nhiều thời gian cho các công việc lặp đi lặp lại như ra đề, chấm điểm (đặc biệt là tự luận), và giải đáp các câu hỏi cơ bản của học sinh.

* **Cơ hội:** Sự bùng nổ của Mô hình Ngôn ngữ Lớn (LLM) mở ra cơ hội tự động hóa các quy trình giáo dục, giúp cá nhân hóa lộ trình học tập và tối ưu hóa thời gian cho giảng viên.

### Mục tiêu dự án

* Xây dựng một nền tảng giáo dục thông minh có khả năng tự động hóa quy trình kiểm tra, đánh giá.

* Tích hợp thành công các công nghệ AI tiên tiến (LLM) vào các luồng nghiệp vụ thực tế.

* Thiết kế hệ thống có khả năng mở rộng tốt, chịu tải cao khi xử lý các tác vụ AI mất nhiều thời gian.

## 3. Kiến trúc hệ thống

Hệ thống được thiết kế theo kiến trúc **Microservices** (thay vì Monolithic truyền thống) để đảm bảo tính mở rộng, dễ dàng bảo trì và cô lập các thành phần tiêu tốn nhiều tài nguyên (như AI Service).

### Cơ chế giao tiếp giữa các services:

* **RESTful API:** Sử dụng cho các giao tiếp đồng bộ (Synchronous), yêu cầu phản hồi ngay lập tức (ví dụ: CRUD người dùng, khóa học, truy xuất dữ liệu cơ bản).

* **RabbitMQ (Message Broker):** Sử dụng cho các giao tiếp bất đồng bộ (Asynchronous). Vì các tác vụ gọi API của LLM (sinh đề, chấm điểm) thường có độ trễ (latency) cao, RabbitMQ giúp đưa các tác vụ này vào hàng đợi (Queue), không làm block hệ thống chính và cho phép scale các AI worker một cách dễ dàng.

## 4. Các tính năng AI cốt lõi

Hệ thống tập trung vào 3 tính năng AI chính để hỗ trợ toàn diện quá trình dạy và học:

1. **Sinh trắc nghiệm tự động (Automated MCQ Generation):**

   * Cho phép giáo viên tải lên tài liệu (PDF, Word, Text).

   * Hệ thống tự động trích xuất nội dung và sinh ra ngân hàng câu hỏi trắc nghiệm kèm đáp án và giải thích chi tiết.

2. **Chấm tự luận theo barem (Rubric-based Essay Grading):**

   * Giáo viên cung cấp đề bài và barem điểm (tiêu chí chấm).

   * AI sẽ phân tích bài làm của học sinh, đối chiếu với barem để chấm điểm và đưa ra nhận xét, giải thích lý do trừ điểm cho từng tiêu chí.

3. **Trợ giảng ảo RAG (RAG-based Virtual Teaching Assistant):**

   * Chatbot hỗ trợ học sinh giải đáp thắc mắc 24/7.

   * Dựa trên kiến thức của khóa học (tài liệu giáo viên cung cấp) chứ không chỉ dựa vào kiến thức chung của LLM, giúp câu trả lời bám sát chương trình học và hạn chế tình trạng "ảo giác" (Hallucination).

## 5. Kỹ thuật tích hợp LLM

Để đảm bảo AI hoạt động chính xác và ổn định, dự án áp dụng các kỹ thuật chuyên sâu:

* **Structured Outputs:** Ép buộc LLM trả về dữ liệu theo định dạng cấu trúc chuẩn (ví dụ: JSON Schema) để hệ thống backend có thể dễ dàng parse và lưu vào Database (đặc biệt quan trọng khi sinh câu hỏi trắc nghiệm).

* **Prompt Engineering:** Thiết kế và tinh chỉnh các câu lệnh phức tạp (Few-shot prompting, Chain-of-Thought) để định hướng LLM đóng vai trò như một giáo viên chấm thi khắt khe, tuân thủ tuyệt đối barem điểm đã cho.

* **RAG (Retrieval-Augmented Generation):** Kết hợp Vector Database (như ChromaDB/Pinecone) để nhúng (embedding) tài liệu học tập. Khi học sinh đặt câu hỏi, hệ thống sẽ tìm kiếm các đoạn văn bản liên quan nhất (Retrieve) và đưa vào context cho LLM tạo câu trả lời (Generate).

## 6. Lộ trình thực hiện và Tiến độ hiện tại

| Giai đoạn | Nội dung công việc | Trạng thái | 
| ----- | ----- | ----- | 
| **Giai đoạn 1** | Khảo sát, phân tích yêu cầu và thiết kế kiến trúc hệ thống, Database. | \[x\] Hoàn thành | 
| **Giai đoạn 2** | Xây dựng các Core Services (Auth, Course, User) bằng RESTful API. | \[x\] Hoàn thành | 
| **Giai đoạn 3** | Thiết lập RabbitMQ, xây dựng AI Service (tích hợp Prompt & Structured Outputs). | \[-\] Đang làm | 
| **Giai đoạn 4** | Phát triển tính năng RAG cho Trợ giảng ảo (Xử lý tài liệu, Vector DB). | \[ \] Chưa bắt đầu | 
| **Giai đoạn 5** | Tích hợp Frontend, kiểm thử toàn bộ hệ thống (End-to-end testing). | \[ \] Chưa bắt đầu | 
| **Giai đoạn 6** | Tối ưu hóa hiệu năng, viết báo cáo và chuẩn bị bảo vệ. | \[ \] Chưa bắt đầu | 

> **Tiến độ hiện tại:** Đang ở Giai đoạn 3, tập trung xử lý luồng giao tiếp bất đồng bộ qua RabbitMQ và tối ưu hóa Prompt cho tính năng chấm điểm tự luận/sinh trắc nghiệm.
Đây là những câu hỏi cực kỳ xác đáng và "chạm đúng huyệt" từ thầy hướng dẫn. Khi làm đồ án về ứng dụng AI, nếu chỉ dừng lại ở mức *"em tích hợp AI để sinh câu hỏi và chấm bài"* thì rất dễ bị đánh giá là đồ án chung chung, thiếu chiều sâu kỹ thuật.

Dưới đây là bản làm rõ chi tiết cho 3 câu hỏi trên để bạn trả lời trực tiếp với thầy và đưa vào báo cáo:

---

### 1. Context: Hệ thống phục vụ cấp học nào?

**Lựa chọn tối ưu cho đề tài: Bậc Đại học (Khối ngành Kỹ thuật / Công nghệ thông tin)**.

* **Tại sao không chọn Phổ thông (Cấp 1/2/3)?**
* Chương trình phổ thông đòi hỏi tính chuẩn hóa rất khắt khe theo khung của Bộ GD&ĐT (format thi tốt nghiệp, ma trận đề trắc nghiệm chuẩn). Nếu AI sinh sai lệch một chút sẽ khó nghiệm thu.
* Bài thi phổ thông đa phần là trắc nghiệm hoặc viết văn cảm thụ (vốn rất khó định lượng barem điểm chính xác bằng AI).


* **Tại sao chọn Bậc Đại học?**
* **Đặc thù bài giảng:** Bài giảng đại học có cấu trúc rõ ràng (Slide, giáo trình PDF 20–50 trang), chứa nhiều khái niệm chuyên ngành, thuật ngữ kỹ thuật. Đây là môi trường lý tưởng để thử nghiệm kỹ thuật **RAG** (AI đọc tài liệu chuyên sâu để trả lời câu hỏi và sinh đề).
* **Đặc thù bài tập tự luận:** Sinh viên đại học thường làm các bài tập dạng phân tích, giải thích cơ chế, so sánh giải thuật/kiến trúc (ví dụ: *"So sánh Process và Thread"*, *"Phân tích ưu nhược điểm của Microservice so với Monolithic"*). Dạng bài này có **tiêu chí đúng/sai rõ ràng theo ý (Rubric)**, rất phù hợp để AI chấm điểm định lượng.
* **Tính khả thi thực nghiệm:** Bạn có thể lấy ngay slide và đề thi của các môn học trong khoa (Kiến trúc phần mềm, Mạng máy tính, Hệ điều hành) làm dữ liệu thử nghiệm thực tế.



---

### 2. Pain Points thực sự của thầy cô & Bài toán kỹ thuật cốt lõi

Thầy cô hiện nay đều đã biết dùng ChatGPT, Copilot hay Gemini bên ngoài. Vậy **tại sao họ vẫn cần một hệ thống LMS tích hợp AI theo kiến trúc Microservice?**

| Hiện trạng thầy cô tự dùng ChatGPT ngoài | Pain Points thực sự | Giải pháp kỹ thuật trong hệ thống của bạn |
| --- | --- | --- |
| **Đứt gãy quy trình (Manual Workflow):** Phải copy text từ slide $\rightarrow$ dán vào ChatGPT $\rightarrow$ copy câu hỏi ra Word $\rightarrow$ tạo Google Form $\rightarrow$ sinh viên làm $\rightarrow$ lại copy bài sinh viên vào ChatGPT để nhờ chấm. | **Mất thời gian tích hợp:** Quy trình rời rạc, không gắn liền với sổ điểm, tài khoản lớp học và kho bài giảng. | **Quy trình khép kín:** Upload slide $\rightarrow$ AI sinh Quiz $\rightarrow$ Giảng viên bấm duyệt $\rightarrow$ Đề tự động publish lên lớp học $\rightarrow$ Điểm tự lưu vào CSDL. |
| **Ảo giác kiến thức (Hallucination):** ChatGPT dùng tri thức chung trên mạng, trả lời không sát với định nghĩa trong slide bài giảng của môn học. | **Nội dung không chuẩn giáo trình:** Sinh viên học một đằng, AI ngoài trả lời một nẻo; câu hỏi sinh ra lệch trọng tâm môn học. | **Kỹ thuật RAG + Vector DB:** Buộc AI chỉ được trích xuất ngữ cảnh và sinh câu hỏi từ đúng tài liệu mà thầy cô tải lên. |
| **Điểm số trôi dạt (Grading Inconsistency):** Cùng 1 bài làm, hỏi ChatGPT 2 lần có thể cho ra 2 mức điểm khác nhau vì câu lệnh tự do. | **Thiếu công bằng, khó kiểm soát:** Giảng viên không tin tưởng điểm số do AI tự do chấm. | **Rubric-based Decomposition & JSON Schema:** Ép AI chấm bóc tách theo từng ý nhỏ trong barem và trả về điểm số dạng số nguyên/số thực cố định. |
| **Nghẽn tác vụ khi xử lý hàng loạt:** Một lớp có 60–100 sinh viên nộp bài tự luận, không ai có thể copy-paste 100 lần vào chatbox. | **Quá tải xử lý:** Trình duyệt đơ, dính Rate Limit của API. | **Kiến trúc Microservice + Message Queue:** Đẩy 100 bài nộp vào RabbitMQ để Worker xử lý ngầm lần lượt và lưu kết quả tự động. |

---

### 3. Đi sâu vào bài toán: Chấm bài thi tự luận tự động

Đây là bài toán trọng tâm cần làm rõ 2 khía cạnh: **Phạm vi nhận diện nội dung** và **Độ chính xác / Hiệu năng**.

#### 3.1. Phạm vi nhận diện nội dung bài làm (Input Scope)

* **Chốt rõ phạm vi với thầy:** Để đảm bảo tính khả thi trong thời gian làm GR2, hệ thống tập trung vào bài làm dạng **Text / Markdown nhập trực tiếp trên Web** hoặc **file PDF văn bản (digital text)** do sinh viên nộp.
* *Lưu ý kỹ thuật:* **Không nhận diện bài viết tay (Handwritten OCR)** trong phạm vi đồ án này. OCR chữ viết tay tiếng Việt là một bài toán rất phức tạp (độ nhiễu cao, chữ xấu, công thức toán/hình vẽ), nếu ôm đồm sẽ làm lệch trọng tâm của đề tài (vốn là Kiến trúc Microservice & Tích hợp dịch vụ).

#### 3.2. Giải pháp nâng cao Độ chính xác (Accuracy & Fairness)

Nếu chỉ đưa prompt: *"Hãy chấm bài này thang điểm 10"*, AI sẽ chấm rất cảm tính. Độ chính xác được giải quyết qua 3 bước kỹ thuật:

1. **Phân rã Barem điểm (Rubric Decomposition):**
* Giảng viên cấu hình barem gồm các tiêu chí nguyên tử. Ví dụ đề bài *"So sánh TCP và UDP" (10 điểm)*:
* *Tiêu chí 1 (3đ):* Nêu được tính chất kết nối (TCP có bắt tay 3 bước, UDP connectionless).
* *Tiêu chí 2 (4đ):* So sánh độ tin cậy và cơ chế kiểm soát luồng/tắc nghẽn.
* *Tiêu chí 3 (3đ):* Nêu được ứng dụng thực tế của mỗi loại (TCP cho Web/Mail, UDP cho Streaming/Game).




2. **Trích xuất bằng chứng (Evidence Extraction):**
* Yêu cầu AI không chỉ cho điểm, mà bắt buộc phải trích xuất:
* `criterion_id`: Mã tiêu chí.
* `score`: Điểm đạt được.
* `evidence`: Trích dẫn nguyên văn câu văn của sinh viên chứng minh cho việc đạt điểm.
* `feedback`: Lý do bị trừ điểm và cách viết lại cho đúng.




3. **Cơ chế "Teacher-in-the-loop" (AI hỗ trợ, Thầy phê duyệt):**
* AI đóng vai trò **Trợ lý chấm trước (Pre-grading)**: Hệ thống highlight sẵn các câu đúng/sai và đề xuất điểm trên giao diện. Giảng viên chỉ cần lướt qua xem các bằng chứng AI trích xuất và bấm "Chấp nhận" hoặc điều chỉnh điểm số. Điều này giúp giảng viên giảm 80% thời gian đọc bài nhưng vẫn giữ quyền quyết định cuối cùng.



#### 3.3. Giải pháp đảm bảo Hiệu năng (Performance & Latency)

* **Vấn đề:** Thời gian LLM đọc 1 bài luận và đối chiếu barem mất khoảng **5 – 10 giây/bài**. Nếu cả lớp 80 sinh viên cùng nộp vào cuối giờ, tổng thời gian xử lý mất gần 10 phút. Nếu dùng Web thông thường (giao tiếp đồng bộ), server sẽ sập vì timeout.
* **Giải pháp với Microservice:**
* **Asynchronous Processing:** Khi sinh viên nộp bài, `Core LMS Service` lưu bài ở trạng thái `SUBMITTED`, bắn Event vào hàng đợi `grading_queue` của **RabbitMQ** và trả kết quả *"Đã nộp thành công"* ngay lập tức cho sinh viên (< 200ms).
* **Worker Pool:** `AI Grading Service` chạy nhiều worker tiêu thụ (consume) tin nhắn trong hàng đợi theo cơ chế điều phối tải (Load Balancing) và tuân thủ giới hạn lượt gọi (Rate Limit) của API AI.
* **Semantic Caching (Redis):** Với các câu hỏi lý thuyết ngắn, nếu có những bài làm giống nhau hoặc tương đồng ngữ nghĩa cao (> 95%), hệ thống tận dụng kết quả đã chấm trước đó để trả kết quả ngay mà không cần gọi lại LLM.



---

### Mẫu câu trả lời ngắn gọn gửi thầy:

> *"Thưa thầy, em xin phép làm rõ 3 điểm thầy đã góp ý về đề tài:*
> 1. ***Về Context (Bậc học):** Hệ thống hướng tới đối tượng **Bậc Đại học (khối ngành CNTT/Kỹ thuật)**, tận dụng các bài giảng dạng Slide/PDF chuyên sâu và bài tập tự luận dạng phân tích khái niệm/kiến trúc có tiêu chí chấm (Rubric) rõ ràng.
> 2. ***Về Pain point thực sự:** Khắc phục tình trạng thầy cô phải copy-paste thủ công giữa ChatGPT và LMS; giải quyết vấn đề AI ngoài bị 'ảo giác' không bám sát giáo trình (thông qua kỹ thuật RAG); và giải quyết bài toán chấm bài nhất quán theo barem điểm cố định.
> 3. ***Về chấm bài tự luận:**
> * *Phạm vi nội dung:* Nhận diện bài làm dạng Text/Markdown trực tiếp hoặc PDF văn bản (không làm OCR chữ viết tay để tập trung vào kiến trúc hệ thống).
> * *Độ chính xác:* Áp dụng kỹ thuật phân rã tiêu chí chấm (Rubric Decomposition), buộc AI trích dẫn bằng chứng cụ thể trong bài làm của sinh viên và hoạt động theo mô hình Teacher-in-the-loop (AI chấm đề xuất, giảng viên duyệt).
> * *Hiệu năng:* Áp dụng kiến trúc Microservice với RabbitMQ để đưa các bài nộp vào hàng đợi xử lý ngầm, đảm bảo hệ thống không bị nghẽn/timeout khi cả lớp cùng nộp bài."*
> 
> 
> 
>