---
type: brd
feature: ai-quiz-generation
status: draft
updated: 2026-11-15
links:
  - "docs/ai-quiz-generation/brainstorms/sinh-trac-nghiem-tu-dong.md"
  - "docs/project-overview/brainstorms/gr2-ai-edtech-tong-quan.md"
  - "docs/_shared/project-profile.md"
---

# Tự Động Sinh Đề Trắc Nghiệm từ Bài Giảng (Automated Quiz Generation from Lecture Documents) — Business Requirements Document

## 1. Executive Summary

Phân hệ **Tự động sinh đề trắc nghiệm bằng AI (`ai-quiz-generation`)** thuộc đồ án Nền tảng học tập trực tuyến tích hợp AI (GR2), được phát triển nhằm giải phóng giảng viên đại học khỏi công việc biên soạn câu hỏi trắc nghiệm thủ công tốn nhiều thời gian và dễ cạn ý tưởng. Tính năng cho phép giảng viên tải lên trực tiếp tài liệu bài giảng (PDF, Word, Text); thiết lập các tham số sinh đề nâng cao (số lượng 1–50 câu, phân bổ tỷ lệ theo thang đo nhận thức Bloom Nhận biết/Thông hiểu/Vận dụng, chọn khoảng trang tài liệu, ngôn ngữ Tiếng Việt/Tiếng Anh); hệ thống xử lý bất đồng bộ qua hàng đợi RabbitMQ và hiển thị trên màn hình **Trình duyệt & Chỉnh sửa câu hỏi (Review Editor)** trực quan có cơ chế khóa tài nguyên độc quyền (Resource Lock). Sau khi giảng viên thẩm định và chỉnh sửa, toàn bộ câu hỏi được lưu trữ tập trung vào **Ngân hàng câu hỏi dùng chung cấp Bộ môn (Shared Pool)** kèm nhãn phân loại mục đích sử dụng (Quiz tuần vs Đề thi chính thức) và áp dụng cơ chế đóng băng đề thi (Snapshot / Versioning) để đảm bảo tính toàn vẹn cho các bài thi đã xuất bản.

## 2. Business Problem & Context

### 2.1 Problem Statement

| ID | Business Condition | Baseline | Business Impact | Evidence |
|---|---|---|---|---|
| **BP-QG-01** | Giảng viên thường xuyên phải tạo các bài kiểm tra ngắn (quiz đánh giá quá trình) sau mỗi chương để đo lường mức độ tiếp thu của sinh viên. Việc tự gõ tay 20–50 câu hỏi kèm 4–6 đáp án nhiễu và lời giải thích tốn nhiều giờ làm việc căng thẳng. | Giảng viên mất từ 3–6 giờ để biên soạn thủ công 1 bộ câu hỏi trắc nghiệm hoàn chỉnh cho một chương học. | Giảng viên bị quá tải, giảm tần suất kiểm tra quá trình; câu hỏi dễ bị cạn ý tưởng, đáp án nhiễu thiếu chất lượng hoặc không phân hóa được trình độ sinh viên. | Phỏng vấn giảng viên các bộ môn Khoa học máy tính & Mạng máy tính; khảo sát công tác ra đề thi định kỳ. |
| **BP-QG-02** | Ngân hàng đề thi bị phân mảnh tại máy tính cá nhân của từng giảng viên; các công cụ AI bên ngoài (như ChatGPT web) không hỗ trợ quản lý tập trung và dễ sinh câu hỏi ảo giác không khớp slide bài giảng. | Đề thi lưu rời rạc trong các file Word cá nhân; không có ngân hàng đề dùng chung được phân loại chuẩn hóa theo chương và độ khó. | Thiếu sự đồng bộ về chuẩn kiến thức giữa các lớp học cùng một môn; khó khăn trong việc chia sẻ và tái sử dụng tài nguyên giữa các đồng nghiệp trong bộ môn. | Báo cáo kiểm định chất lượng đào tạo cấp Khoa; biên bản họp chuyên môn bộ môn hàng kỳ. |

### 2.2 Opportunity & Why Now

- **Ứng dụng Structured Outputs từ LLM thế hệ mới:** Các mô hình ngôn ngữ lớn hiện đại kết hợp kỹ thuật ràng buộc cấu trúc (JSON Schema / Pydantic) cho phép bóc tách trực tiếp nội dung văn bản học thuật và sinh ra cấu trúc câu hỏi trắc nghiệm hoàn chỉnh (nội dung câu hỏi, danh sách lựa chọn, đáp án đúng, lời giải thích sâu) với độ chính xác cao.
- **Chuẩn hóa công tác khảo thí:** Chuyển đổi từ mô hình biên soạn đề thi cá nhân nhỏ lẻ sang Ngân hàng câu hỏi số dùng chung cấp Bộ môn, nâng cao tính khách quan và chất lượng đào tạo.
- **Phù hợp kiến trúc Microservice của GR2:** Tách rời tác vụ đọc file nặng và xử lý AI sang **AI Content Service** thông qua hàng đợi RabbitMQ, đảm bảo giao diện Core LMS luôn phản hồi tức thì và không bị nghẽn tải.

### 2.3 Strategic Alignment

- **Mục tiêu đổi mới phương pháp giảng dạy:** Giúp giảng viên tăng cường kiểm tra đánh giá thường xuyên (Formative Assessment) mà không tốn nhiều công sức chuẩn bị, từ đó nắm bắt kịp thời mức độ hiểu bài của sinh viên.
- **Mục tiêu đề tài GR2:** Hiện thực hóa việc ứng dụng GenAI như một công cụ gia tăng năng suất giảng dạy thiết thực, chứng minh giá trị của mô hình kết hợp người - máy (Human-in-the-loop).

## 3. Current State, Future State & Gap

### 3.1 Current State (AS-IS)

1. Giảng viên mở file slide bài giảng, tự đọc và suy nghĩ ý tưởng câu hỏi.
2. Giảng viên gõ từng câu hỏi, 4 phương án lựa chọn và tự nghĩ các đáp án nhiễu hợp lý vào file Word (mất 5–10 phút/câu).
3. Một số giảng viên dùng thử ChatGPT ngoài bằng cách copy paste từng đoạn văn bản ngắn, nhưng câu hỏi sinh ra thường chung chung, không bám sát trọng tâm slide đã dạy trên lớp và phải copy thủ công ngược lại Word.
4. Đề thi lưu trên máy tính cá nhân; khi đồng nghiệp cùng bộ môn cần dùng chung thì phải gửi file qua email hoặc Zalo, không có kho quản lý tập trung.

### 3.2 Future State (TO-BE)

1. Giảng viên truy cập hệ thống, tải lên file slide bài giảng (.pdf, .docx $\le 20$MB) và chọn khoảng trang tương ứng với chương muốn sinh đề.
2. Giảng viên thiết lập các tham số: số lượng câu (1–50 câu), tỷ lệ phân bổ theo thang Bloom (%Nhận biết / %Thông hiểu / %Vận dụng), ngôn ngữ đầu ra (Tiếng Việt / Tiếng Anh), và có thể nhập thêm ghi chú trọng tâm tùy chọn cho AI, rồi bấm "Bắt đầu sinh câu hỏi".
3. Hệ thống tiếp nhận tác vụ, đẩy vào RabbitMQ và xử lý ngầm; vì tác vụ đã được gửi vào hàng đợi phía server, giảng viên có thể đóng tab hoặc chuyển sang làm việc khác **mà không ảnh hưởng đến tác vụ đang xử lý**, và nhận thông báo in-app khi hoàn tất (≤ 60 giây).
4. Giảng viên mở màn hình **Review Editor** trực quan: xem lại từng câu, chỉnh sửa câu chữ, tích chọn lại đáp án đúng, xóa câu không đạt hoặc thêm câu hỏi thủ công.
5. Giảng viên gắn nhãn phân loại (Môn học, Chương, Mục đích: Đánh giá quá trình hay Thi chính thức) và bấm "Lưu vào Ngân hàng câu hỏi".
6. Toàn bộ câu hỏi được lưu vào kho chung của Bộ môn để mọi giảng viên cùng môn có thể tái sử dụng ngay để tạo bài kiểm tra cho lớp. Khi bài kiểm tra được xuất bản, đề thi được đóng băng độc lập (Snapshot).

### 3.3 Gap

| Gap | Mô tả | Ưu tiên |
|---|---|---|
| **GAP-01: Bóc tách bài giảng & Ràng buộc cấu trúc** | Hệ thống hiện tại không có khả năng đọc văn bản theo số trang slide bài giảng và ép AI trả về dữ liệu câu hỏi có cấu trúc chuẩn. | **Cao (P0)** |
| **GAP-02: Giao diện thẩm định & Khóa chỉnh sửa độc quyền** | Chưa có màn hình cho phép giảng viên duyệt/sửa nhanh câu hỏi AI sinh ra và cơ chế khóa tài nguyên chống xung đột khi nhiều người cùng mở một bộ đề. | **Cao (P0)** |
| **GAP-03: Ngân hàng câu hỏi tập trung cấp Bộ môn** | Thiếu kho lưu trữ dữ liệu câu hỏi dùng chung có phân quyền theo môn học, thiếu nhãn phân loại theo chương, độ khó và mục đích sử dụng. | **Cao (P0)** |
| **GAP-04: Cơ chế đóng băng bảo toàn đề thi (Snapshot)** | Khi câu hỏi trong ngân hàng bị chỉnh sửa, các bài kiểm tra đã xuất bản trước đó dễ bị biến đổi nội dung làm sai lệch kết quả thi của sinh viên. | **Cao (P0)** |

## 4. Stakeholders

| Stakeholder Role | Interest | Influence | Stakeholder Requirement / Expectation |
|---|---|---|---|
| **Giảng viên (Instructor)** | Tiết kiệm thời gian soạn đề; có câu hỏi trắc nghiệm chất lượng bám sát bài giảng để kiểm tra sinh viên thường xuyên. | **Cao** | Thao tác upload và cấu hình đơn giản; AI sinh đề nhanh và không bị lỗi font; giao diện duyệt dễ sửa câu chữ; toàn quyền quyết định lưu câu nào vào ngân hàng đề. |
| **Trưởng bộ môn (Department Head)** | Chuẩn hóa ngân hàng đề thi chung của bộ môn; đảm bảo chất lượng giảng dạy đồng đều giữa các lớp học cùng một học phần. | **Cao** | Kho câu hỏi được phân loại khoa học theo chương mục; các giảng viên cùng bộ môn đều có thể đóng góp và khai thác đề thi; phân tách rõ câu hỏi luyện tập và câu hỏi thi chính thức. |
| **Sinh viên (Student)** | Được làm các bài kiểm tra đánh giá quá trình bám sát kiến thức đã học trên lớp; có đáp án và giải thích rõ ràng để tự ôn tập. | **Trung bình** | Đề thi không bị lỗi câu chữ; đáp án chính xác không gây tranh cãi; sau khi nộp bài được xem lời giải thích chi tiết. |
| **Quản trị viên (Admin)** | Đảm bảo hệ thống vận hành ổn định, không bị treo server khi tải file lớn và kiểm soát chi phí token API AI. | **Trung bình** | Tác vụ nặng phải xử lý ngầm qua hàng đợi; có giới hạn dung lượng file ($\le 20$MB) và số câu hỏi tối đa ($\le 50$ câu/lần); giám sát lỗi qua logging tập trung. |

## 5. Business Objectives & Success Measures

| ID | Objective | Baseline | Target | Timeframe | Success Measure |
|---|---|---|---|---|---|
| **BO-QG-01** | Cắt giảm đáng kể thời gian biên soạn câu hỏi trắc nghiệm đánh giá quá trình cho Giảng viên. | Giảng viên mất từ 3–4 giờ để soạn thủ công bộ 25 câu hỏi trắc nghiệm kèm đáp án và giải thích. | Giảm **$\ge 70\%$** thời gian soạn đề, hoàn tất bộ 25 câu hỏi trong **dưới 15 phút** (bao gồm cả thời gian AI sinh và giảng viên thẩm định/chỉnh sửa). | Ngay khi đưa tính năng vào sử dụng | Đo lường thời gian từ lúc tải file tài liệu đến khi bấm lưu câu hỏi vào ngân hàng đề trên hệ thống. |
| **BO-QG-02** | Đảm bảo chất lượng và độ hữu dụng của câu hỏi do AI tự động sinh ra. | Khi dùng AI rời rạc bên ngoài, tỷ lệ câu hỏi phải bỏ đi do không sát giáo trình lên tới 40–50%. | **$\ge 75\%$** số câu hỏi AI sinh ra được giảng viên giữ lại sử dụng (sau khi chỉnh sửa nhẹ hoặc giữ nguyên) đưa vào ngân hàng đề. | Đánh giá sau mỗi đợt sinh đề | Tỷ lệ số câu hỏi được lưu vào ngân hàng đề trên tổng số câu hỏi do AI đề xuất ban đầu. |
| **BO-QG-03** | Chuẩn hóa và tập trung hóa kho Ngân hàng câu hỏi dùng chung cấp Bộ môn. | 100% đề thi lưu rời rạc tại máy tính cá nhân của giảng viên, không có kho chia sẻ chung. | **100%** câu hỏi lưu vào ngân hàng đề được gắn nhãn đầy đủ: Môn học + Chương/Chủ đề + Mức độ khó + Mục đích sử dụng (Quá trình vs Thi chính thức). | Cuối mỗi học kỳ | Báo cáo kiểm kê dữ liệu ngân hàng câu hỏi trên hệ thống LMS. |
| **BO-QG-04** | Đảm bảo hiệu năng xử lý hệ thống và tính toàn vẹn dữ liệu khảo thí. | Tác vụ xử lý file nặng đồng bộ dễ gây timeout web (> 30s) và làm đơ giao diện người dùng. | Thời gian AI xử lý và sinh đề trung bình **$\le 60$ giây** đối với tệp tài liệu dưới 30 trang; **100%** bài thi đã xuất bản không bị sai lệch dữ liệu khi câu hỏi trong kho bị chỉnh sửa. | Vận hành liên tục | Thời gian xử lý ghi nhận từ RabbitMQ và kiểm thử tính toàn vẹn của dữ liệu bài thi (Snapshot verification). |

## 6. Business Scope

### 6.1 In Scope

- **Tiếp nhận & bóc tách tài liệu bài giảng:** Hỗ trợ các định dạng tệp `.pdf`, `.docx`, `.txt` với dung lượng tối đa 20 MB; hỗ trợ trích xuất văn bản số hóa (digital text).
- **Cấu hình sinh đề nâng cao:** Cho phép lựa chọn số lượng câu hỏi (1–50 câu), phân bổ tỷ lệ theo thang đo nhận thức Bloom (%Nhận biết / %Thông hiểu / %Vận dụng, tổng bắt buộc bằng 100%), chọn khoảng trang trích xuất (từ trang X đến trang Y), chọn ngôn ngữ đầu ra (Tiếng Việt / Tiếng Anh), và nhập ghi chú trọng tâm tùy chọn để định hướng AI.
- **Điều phối xử lý bất đồng bộ:** Đẩy tác vụ vào hàng đợi RabbitMQ (`quiz_generation_queue`), trả về thông báo trạng thái tức thì và gửi thông báo in-app khi hoàn thành.
- **Màn hình Trình duyệt & Chỉnh sửa (Review Editor):** Giao diện dạng thẻ (cards) cho phép giảng viên duyệt từng câu, sửa nội dung câu hỏi/đáp án/lời giải thích, tích chọn lại đáp án đúng (hỗ trợ câu đơn và đa đáp án), xóa câu không đạt, và thêm câu hỏi thủ công.
- **Cơ chế khóa tài nguyên độc quyền (Resource Lock):** Đảm bảo tại một thời điểm chỉ có 1 giảng viên được mở chỉnh sửa 1 bộ câu hỏi vừa sinh, tự động giải phóng khóa sau 15 phút không thao tác.
- **Kho Ngân hàng câu hỏi dùng chung cấp Bộ môn (Shared Pool):** Câu hỏi sau khi giảng viên duyệt được lưu trực tiếp vào kho chung của Bộ môn để các giảng viên cùng dạy môn đó có thể lấy dùng ngay để tạo bài kiểm tra cho lớp.
- **Cơ chế Đóng băng đề thi (Snapshot / Versioning):** Khi bài kiểm tra được xuất bản cho lớp, nội dung các câu hỏi được đóng băng độc lập; việc chỉnh sửa câu hỏi trong Ngân hàng đề sau này sẽ sinh phiên bản mới (`v2`), không ảnh hưởng đến bài thi cũ hay kết quả của sinh viên.
- **Phân loại mục đích sử dụng:** Gắn nhãn câu hỏi là *"Đánh giá quá trình (Quiz tuần)"* hoặc *"Đề thi chính thức (Giữa kỳ / Cuối kỳ)"* để phân tách phạm vi sử dụng và bảo mật đề thi.

### 6.2 Out of Scope

- **Sinh đề thi trắc nghiệm theo thời gian thực:** Không hỗ trợ sinh câu hỏi trực tiếp khi sinh viên đang trong phòng thi (mọi câu hỏi phải được chuẩn bị và thẩm định trước).
- **Quy trình phê duyệt 2 cấp qua Trưởng bộ môn:** Trong phạm vi đồ án GR2, câu hỏi sau khi Giảng viên duyệt sẽ được đưa ngay vào kho dùng chung; quy trình kiểm duyệt hành chính 2 cấp (Trưởng bộ môn phê chuẩn) được quy hoạch mở rộng cho giai đoạn sau (GR3).
- **Nhận diện công thức toán phức tạp (LaTeX nâng cao) và bóc tách hình ảnh trong slide:** Giai đoạn này tập trung xử lý văn bản thuần túy và biểu thức cơ bản; bóc tách sơ đồ/hình ảnh từ slide đưa vào câu hỏi được chuyển sang phạm vi P2/GR3.
- **Tự động chấm điểm bài thi giấy qua quét mã:** Hệ thống chỉ phục vụ thi trắc nghiệm trực tuyến trên nền tảng, không hỗ trợ in phiếu trả lời trắc nghiệm để quét chấm bằng máy scan ngoài.

### 6.3 Assumptions

1. Giảng viên sử dụng tài liệu bài giảng số hóa chính thống (slide PowerPoint xuất sang PDF, giáo trình Word/PDF số) có lớp văn bản chuẩn UTF-8, không sử dụng tài liệu scan chất lượng kém dạng ảnh chụp.
2. Giảng viên có trách nhiệm sư phạm cao nhất trong việc đọc duyệt và chỉnh sửa câu hỏi trước khi bấm lưu vào ngân hàng đề, tuân thủ nguyên tắc Teacher-in-the-loop.
3. Các giảng viên trong cùng một Bộ môn có sự tin cậy lẫn nhau khi khai thác và tái sử dụng kho câu hỏi trắc nghiệm dùng chung của môn học.

### 6.4 Constraints

- **Ràng buộc định dạng tài liệu:** Tệp tài liệu tải lên bắt buộc phải có lớp văn bản (text layer); hệ thống từ chối xử lý các tệp PDF scan thuần ảnh nhằm tránh lãng phí chi phí gọi AI.
- **Ràng buộc số lượng:** Giới hạn sinh tối đa 50 câu hỏi cho mỗi lần yêu cầu để đảm bảo thời gian xử lý qua hàng đợi không vượt quá 60 giây và giữ cho màn hình duyệt câu hỏi không bị quá tải.
- **Ràng buộc phân bổ theo thang Bloom:** Tổng tỷ lệ phần trăm của 3 mức nhận thức (Nhận biết + Thông hiểu + Vận dụng) bắt buộc phải bằng chính xác $100\%$.

### 6.5 Dependencies

- **Hạ tầng Hàng đợi RabbitMQ:** Điều phối hàng đợi tác vụ `quiz_generation_queue` giữa Core LMS và AI Content Service.
- **AI Content Service (LLM Engine):** Tiếp nhận nội dung văn bản trích xuất, áp dụng Prompt Engineering và ép cấu trúc JSON Schema trả về danh sách câu hỏi.
- **Phân hệ Quản lý Lớp học & Khảo thí (Assessment Management):** Tiếp nhận các câu hỏi từ Ngân hàng đề để tổ chức các bài kiểm tra định kỳ cho sinh viên.

## 7. High-level Business Requirements

| ID | Business Requirement | Business Objective | Priority |
|---|---|---|---|
| **BREQ-QG-01** | Hệ thống phải cho phép Giảng viên tải lên tài liệu bài giảng định dạng `.pdf`, `.docx`, `.txt` dung lượng $\le 20$MB và tự động xác thực lớp văn bản số hóa hợp lệ trước khi xử lý. | BO-QG-01, BO-QG-04 | **P0 (Must Have)** |
| **BREQ-QG-02** | Hệ thống phải cho phép Giảng viên cấu hình tham số sinh đề: số lượng câu (1–50 câu), phân bổ tỷ lệ theo thang Bloom (%Nhận biết, %Thông hiểu, %Vận dụng tổng bằng 100%), chọn khoảng trang trích xuất, chọn ngôn ngữ (Tiếng Việt/Tiếng Anh) và nhập ghi chú trọng tâm tùy chọn cho AI. | BO-QG-01, BO-QG-02 | **P0 (Must Have)** |
| **BREQ-QG-03** | Hệ thống phải xử lý tác vụ đọc tài liệu và gọi AI sinh câu hỏi theo cơ chế bất đồng bộ qua RabbitMQ, cho phép giảng viên tiếp tục làm việc khác và nhận thông báo in-app khi hoàn thành. | BO-QG-01, BO-QG-04 | **P0 (Must Have)** |
| **BREQ-QG-04** | Hệ thống phải cung cấp giao diện Trình duyệt & Chỉnh sửa câu hỏi (Review Editor) trực quan, cho phép Giảng viên chỉnh sửa câu chữ, điều chỉnh đáp án đúng, xóa câu hỏi hoặc thêm câu hỏi thủ công. | BO-QG-01, BO-QG-02 | **P0 (Must Have)** |
| **BREQ-QG-05** | Hệ thống phải thực thi cơ chế khóa chỉnh sửa tài nguyên (Resource Lock): Chỉ cho phép 1 giảng viên mở sửa 1 bộ câu hỏi tại một thời điểm, tự động giải phóng khóa sau 15 phút không hoạt động. | BO-QG-04 | **P0 (Must Have)** |
| **BREQ-QG-06** | Hệ thống phải lưu trữ các câu hỏi đã duyệt vào Ngân hàng câu hỏi dùng chung cấp Bộ môn (Shared Pool) kèm đầy đủ nhãn phân loại (Môn học, Chương/Chủ đề, Mức độ khó). | BO-QG-03 | **P0 (Must Have)** |
| **BREQ-QG-07** | Hệ thống phải áp dụng cơ chế đóng băng đề thi (Snapshot / Versioning): Khi bài kiểm tra được xuất bản cho lớp, nội dung các câu hỏi được snapshot độc lập; sửa câu hỏi trong ngân hàng chỉ tạo bản `v2`, không làm sai lệch bài thi cũ. | BO-QG-04 | **P0 (Must Have)** |
| **BREQ-QG-08** | Hệ thống phải cho phép phân loại mục đích sử dụng câu hỏi: Gắn nhãn *"Đánh giá quá trình (Quiz tuần)"* hoặc *"Đề thi chính thức (Giữa kỳ/Cuối kỳ)"* để bảo mật và phân tách phạm vi sử dụng. | BO-QG-03 | **P0 (Must Have)** |

## 8. Business Rules

| ID | Business Rule | Rationale |
|---|---|---|
| **BR-QG-01** | **Điều kiện tệp tài liệu:** Tệp tải lên phải có dung lượng $\le 20$MB và bắt buộc phải có lớp văn bản số hóa (digital text). Nếu là tệp PDF scan thuần ảnh (không có text), hệ thống từ chối xử lý và hiển thị thông báo yêu cầu tải tệp có văn bản. | Đảm bảo AI có dữ liệu văn bản đọc được để sinh câu hỏi; tránh lãng phí chi phí gọi LLM đối với các file không trích xuất được chữ. |
| **BR-QG-02** | **Cân bằng tỷ lệ phân bổ theo thang Bloom:** Tổng tỷ lệ phần trăm phân bổ ba mức nhận thức (`%Nhận_biết + %Thông_hiểu + %Vận_dụng`) bắt buộc phải bằng chính xác **$100\%$**. Số câu hỏi của từng mức được làm tròn theo số nguyên sao cho tổng số câu bằng đúng số lượng câu hỏi yêu cầu. | Đảm bảo tính khoa học và chuẩn hóa cấu trúc đề thi theo đúng ma trận đánh giá mà giảng viên mong muốn, bám theo thang đo nhận thức Bloom đã chốt trong thiết kế giao diện. |
| **BR-QG-03** | **Tiêu chuẩn cấu trúc câu hỏi trắc nghiệm:** Mỗi câu hỏi trắc nghiệm hợp lệ bắt buộc phải có: Nội dung câu hỏi ($\ge 10$ ký tự); từ **4 đến 6 đáp án lựa chọn**; ít nhất **1 đáp án được đánh dấu là Đúng**; và **Lời giải thích** rõ ràng lý do vì sao đáp án đó đúng. | Chuẩn hóa chất lượng đề thi sư phạm; hỗ trợ sinh viên tự học và đối chiếu kiến thức sau khi làm bài. |
| **BR-QG-04** | **Kho câu hỏi dùng chung cấp Bộ môn (Shared Pool):** Câu hỏi sau khi được Giảng viên thẩm định và bấm "Lưu vào Ngân hàng câu hỏi" sẽ tự động được đưa vào kho dùng chung của Bộ môn; mọi giảng viên được phân công giảng dạy môn học đó đều có quyền xem và lấy câu hỏi để tạo bài thi cho lớp mình. | Tối ưu hóa việc chia sẻ tài nguyên giáo dục trong bộ môn; giảm bớt thủ tục phê duyệt hành chính rườm rà trong giai đoạn GR2. |
| **BR-QG-05** | **Đóng băng đề thi (Snapshot / Versioning):** Khi một bài kiểm tra trắc nghiệm được Giảng viên bấm "Xuất bản cho lớp", hệ thống thực hiện sao chép toàn bộ nội dung câu hỏi và đáp án vào bản ghi bài thi (Snapshot). Mọi thao tác sửa đổi hoặc xóa câu hỏi trong Ngân hàng đề sau đó sẽ tự động tạo một phiên bản mới (`v2`), tuyệt đối không làm thay đổi nội dung bài thi cũ hay kết quả thi đã nộp của sinh viên. | Bảo đảm tính toàn vẹn dữ liệu khảo thí, chống kiện cáo điểm số và duy trì tính pháp lý của các kỳ thi đã diễn ra. |
| **BR-QG-06** | **Phân loại mục đích sử dụng:** Mỗi câu hỏi khi lưu vào Ngân hàng đề bắt buộc phải được gắn nhãn mục đích: *"Đánh giá quá trình (Quiz tuần)"* hoặc *"Đề thi chính thức (Giữa kỳ / Cuối kỳ)"*. Câu hỏi được gắn nhãn thi chính thức sẽ không xuất hiện trong các bài luyện tập tự do của sinh viên. | Bảo mật nguồn đề thi kết thúc học phần, tránh tình trạng lộ đề thi chính thức trong các bài kiểm tra luyện tập thường ngày. |
| **BR-QG-07** | **Khóa chỉnh sửa độc quyền (Resource Lock):** Khi một giảng viên mở màn hình Review Editor của một bộ câu hỏi vừa sinh, hệ thống kích hoạt khóa chỉnh sửa độc quyền cho giảng viên đó. Giảng viên khác truy cập cùng lúc chỉ được xem ở chế độ Read-only. Khóa sẽ tự động giải phóng sau **15 phút** nếu không có bất kỳ thao tác chỉnh sửa nào. | Tránh xung đột dữ liệu (Race condition / Concurrency conflict) khi nhiều giảng viên cùng can thiệp vào một bộ câu hỏi. |

## 9. Cost-Benefit (định tính)

### 9.1 Cost Drivers

- **Chi phí gọi API LLM:** Phát sinh khi AI đọc văn bản bài giảng và sinh danh sách câu hỏi có cấu trúc JSON; được tối ưu hóa bằng cách giới hạn khoảng trang trích xuất và số câu tối đa 50 câu/lần.
- **Chi phí lưu trữ tệp tài liệu tạm:** Dung lượng lưu trữ tạm thời các file PDF/Word giảng viên tải lên trong quá trình bóc tách văn bản.
- **Chi phí hạ tầng Message Queue & Worker:** Duy trì dịch vụ RabbitMQ và các worker Python để xử lý hàng đợi ổn định.

### 9.2 Expected Benefits

- **Tiết kiệm hàng trăm giờ lao động cho Giảng viên:** Cắt giảm đến 70–80% thời gian soạn đề, giúp giảng viên tập trung thời gian vào nghiên cứu và nâng cao chất lượng bài giảng trực tiếp.
- **Tăng cường tần suất đánh giá quá trình:** Nhờ có công cụ tạo đề nhanh, giảng viên có thể dễ dàng tổ chức kiểm tra ngắn sau mỗi buổi học, giúp sinh viên nắm chắc bài và giảm áp lực thi cử cuối kỳ.
- **Xây dựng tài sản số hóa lâu dài cho Bộ môn:** Hình thành Ngân hàng câu hỏi trắc nghiệm chất lượng cao, có phân loại chuẩn hóa theo từng chương mục, dễ dàng kế thừa qua các năm học.
- **Nâng cao tính chính xác và bám sát giáo trình:** Câu hỏi được sinh trực tiếp từ chính slide bài giảng đang dạy, khắc phục triệt để hiện tượng câu hỏi "lệch tủ" hoặc kiến thức không thống nhất.

### 9.3 Priority / Rough ROI

- **Mức độ ưu tiên chiến lược:** **P0 / High Priority** (Tính năng cốt lõi tạo giá trị tức thì cho người dùng Giảng viên trong đồ án GR2).
- **Đánh giá ROI định tính:** Chi phí vận hành API rất nhỏ so với giá trị tiết kiệm thời gian lao động trí óc của đội ngũ giảng viên và chất lượng chuẩn hóa đề thi mang lại cho Nhà trường.

## 10. Risks

| ID | Risk | Likelihood | Impact | Mitigation | Owner Role |
|---|---|---|---|---|---|
| **RISK-QG-01** | Lỗi giải mã font chữ tiếng Việt (font lạ, mã hóa cũ VNI/TCVN3) trong file PDF khiến AI nhận diện sai chữ và sinh câu hỏi vô nghĩa. | **Trung bình** | **Cao** | Hệ thống tích hợp bộ lọc kiểm tra tỷ lệ ký tự rác trước khi gửi sang LLM; nếu tỷ lệ rác $> 30\%$, cảnh báo giảng viên đổi sang file Word hoặc kiểm tra lại file PDF. | BA / Dev |
| **RISK-QG-02** | AI bị ảo giác (Hallucination) dẫn đến chọn sai đáp án đúng hoặc đưa ra câu hỏi gây tranh cãi. | **Trung bình** | **Cao** | Áp dụng triệt để nguyên tắc **Teacher-in-the-loop** (`BR-QG-03`); bắt buộc AI phải cung cấp lời giải thích trích dẫn từ bài giảng để giảng viên thẩm định trước khi lưu vào ngân hàng đề. | Giảng viên |
| **RISK-QG-03** | Trùng lặp câu hỏi trong Ngân hàng đề khi nhiều giảng viên cùng tải lên slide tương tự nhau. | **Trung bình** | **Trung bình** | Bổ sung thuật toán so sánh độ tương đồng ngữ nghĩa (Semantic similarity) khi lưu vào kho và hiển thị cảnh báo câu hỏi trùng lặp cho giảng viên. | Dev |
| **RISK-QG-04** | Nhiều giảng viên cùng bấm sinh đề vào đầu giờ học gây quá tải hàng đợi RabbitMQ và kéo dài thời gian chờ. | **Thấp** | **Trung bình** | Giới hạn tối đa 50 câu/lần; áp dụng cơ chế hàng đợi ưu tiên và thông báo in-app bất đồng bộ để giảng viên không phải chờ đợi trên màn hình. | Dev / DevOps |

## 11. Open Questions

- [ ] **OQ-QG-1:** Trong tương lai (GR3), khi mở rộng quy trình kiểm duyệt 2 cấp của Trưởng bộ môn, có nên hỗ trợ cơ chế "Phê duyệt hàng loạt theo chương" để giảm tải thao tác cho Trưởng bộ môn không?
- [ ] **OQ-QG-2:** Có cần bổ sung tính năng xuất bản bộ câu hỏi đã duyệt ra định dạng Word/Excel theo mẫu chuẩn để phục vụ việc in ấn đề thi giấy truyền thống cho phòng khảo thí hay không?

