---
type: brd
feature: ai-learning-path
status: draft
updated: 2026-11-09
links:
  - "docs/ai-learning-path/brainstorms/lo-trinh-hoc-tap-ca-nhan-hoa.md"
  - "docs/project-overview/brainstorms/gr2-ai-edtech-tong-quan.md"
  - "docs/_shared/project-profile.md"
---

# Lộ Trình Học Tập Cá Nhân Hóa (AI Personalized Learning Pathway) — Business Requirements Document

## 1. Executive Summary

Phân hệ **Lộ trình học tập cá nhân hóa (`ai-learning-path`)** thuộc dự án Nền tảng học tập trực tuyến tích hợp AI (GR2), được xây dựng nhằm giải quyết tình trạng sinh viên đại học khối kỹ thuật và CNTT bị "mông lung", quá tải kiến thức và thiếu phương pháp tự ôn tập trước các kỳ thi. Tính năng ứng dụng mô hình **Lộ trình học thích ứng cấp độ môn học (Course-level Adaptive Learning)**: sinh viên tự thiết lập mục tiêu điểm số và quỹ thời gian; hệ thống phân tích lịch sử làm bài kiểm tra trắc nghiệm kết hợp giáo trình môn học để tự động thiết kế lộ trình ôn tập chia theo từng tuần. Mỗi tuần xác định cụ thể số trang tài liệu cần đọc, bài kiểm tra kiểm chứng năng lực theo phương pháp **Mastery Learning** (ngưỡng đạt $\ge 70\%$ để mở khóa chủ đề tiếp theo), câu hỏi gợi ý cho Trợ giảng ảo, và tính năng tự động tái cân bằng lộ trình khi sinh viên bị chậm tiến độ. Đối với giảng viên, hệ thống cung cấp bảng điều khiển giám sát tiến độ lớp học và gắn cờ cảnh báo sớm các sinh viên gặp khó khăn kiến thức để kịp thời can thiệp sư phạm.

## 2. Business Problem & Context

### 2.1 Problem Statement

| ID | Business Condition | Baseline | Business Impact | Evidence |
|---|---|---|---|---|
| **BP-LP-01** | Sinh viên đại học đối mặt khối lượng kiến thức lý thuyết và bài tập lớn; khi kết quả kiểm tra định kỳ thấp hoặc ôn thi cuối kỳ, sinh viên mất phương hướng, không biết hổng kiến thức ở đâu và phân bổ thời gian thế nào. | Các hệ thống LMS truyền thống chỉ hiển thị điểm số tĩnh (ví dụ: 6.0/10), 0% sinh viên nhận được gợi ý kế hoạch ôn tập thích ứng theo năng lực cá nhân. | Sinh viên học dồn vào cuối kỳ, tỷ lệ thi lại/học lại các môn cơ sở ngành cao, gây áp lực tâm lý và gia tăng chi phí học tập. | Khảo sát nhu cầu tự học của sinh viên khối kỹ thuật; phản ánh định kỳ của cố vấn học tập tại các trường đại học. |
| **BP-LP-02** | Giảng viên phụ trách lớp đông (60–80 sinh viên) không có công cụ phát hiện sớm sinh viên bị tụt lại phía sau trước kỳ thi, chỉ biết kết quả khi đã chấm xong bài thi cuối kỳ. | Giảng viên chỉ nắm điểm số qua các bài thi tập trung; không có dữ liệu theo dõi quá trình tự học và các chủ đề sinh viên hay bị "kẹt". | Giảng viên không kịp thời bổ trợ kiến thức trên lớp; can thiệp sư phạm bị chậm trễ khi kỳ học đã kết thúc. | Phỏng vấn giảng viên các bộ môn chuyên ngành CNTT; biên bản họp hội đồng bộ môn. |

### 2.2 Opportunity & Why Now

- **Sự bùng nổ của GenAI & Vector Database:** Công nghệ Mô hình ngôn ngữ lớn (LLM) kết hợp cơ sở dữ liệu vector (Qdrant) cho phép hệ thống phân tích ngữ nghĩa kết quả câu sai của sinh viên và đối chiếu tức thì với mục lục bài giảng để thiết kế lộ trình theo thời gian thực với chi phí tối ưu.
- **Chuyển dịch sang giáo dục cá nhân hóa:** Xu hướng giáo dục hiện đại đang dịch chuyển từ "một giáo trình cho tất cả" sang cá nhân hóa lộ trình học tập, nơi người học đóng vai trò trung tâm và tự chủ về tiến độ học tập (Self-paced Learning).
- **Phù hợp với mục tiêu đề tài GR2:** Đây là một trong 4 phân hệ AI cốt lõi nhằm chứng minh tính ứng dụng thực tiễn của kiến trúc Microservices và AI trong môi trường giáo dục đại học.

### 2.3 Strategic Alignment

- **Chiến lược đào tạo:** Phù hợp với định hướng đổi mới phương pháp giảng dạy đại học, thúc đẩy tính tự giác và năng lực tự học của sinh viên theo chuẩn đầu ra.
- **Mục tiêu sản phẩm GR2:** Tạo lợi thế cạnh tranh vượt trội cho nền tảng LMS của đồ án so với các hệ thống mã nguồn mở truyền thống (như Moodle thuần túy), nâng cao trải nghiệm học tập thông minh.

## 3. Current State, Future State & Gap

### 3.1 Current State (AS-IS)

1. Sinh viên làm bài kiểm tra định kỳ trên hệ thống ➔ nhận điểm số tĩnh (ví dụ: 5.5/10).
2. Khi muốn ôn tập, sinh viên phải tự mở toàn bộ slide bài giảng từ chương 1 đến chương cuối để đọc lại một cách dàn trải, không biết phần nào mình đã vững, phần nào đang hổng.
3. Sinh viên không có kế hoạch học tập cụ thể theo từng tuần, thường nước đến chân mới nhảy, dẫn đến quá tải trước ngày thi.
4. Giảng viên không có kênh thông tin nào để biết sinh viên trong lớp đang tự ôn tập ra sao cho đến khi chấm thi kết thúc học phần.

### 3.2 Future State (TO-BE)

1. Sinh viên vào môn học, thiết lập mục tiêu cá nhân: Điểm số mong muốn (thang 10), Thời hạn hoàn thành (1–16 tuần) và Quỹ thời gian học mỗi tuần (1–40 giờ).
2. Hệ thống phân tích lịch sử các câu hỏi làm sai trong bài kiểm tra trắc nghiệm, ánh xạ với tài liệu môn học và sinh lộ trình ôn tập chia theo từng tuần.
3. Mỗi tuần, sinh viên nhận danh sách nhiệm vụ rõ ràng: các trang slide cần đọc, câu hỏi cần hỏi Trợ giảng ảo, và bài test kiểm chứng năng lực (Mastery Test).
4. Áp dụng chuẩn **Mastery Learning**: Sinh viên phải làm bài kiểm chứng đạt điểm $\ge 70\%$ mới được mở khóa chủ đề tiếp theo; nếu chưa đạt, hệ thống chỉ rõ nội dung cần ôn lại.
5. Nếu sinh viên bận việc cá nhân dẫn đến chậm tiến độ, hệ thống hỗ trợ nút "Tái cân bằng lộ trình" để AI phân bổ lại thời gian học cho các chủ đề còn lại.
6. Giảng viên có Dashboard xem tiến độ hoàn thành của cả lớp; các sinh viên trượt bài kiểm chứng $\ge 3$ lần được tự động gắn cờ *"Cần trợ giúp"* để giảng viên hỗ trợ kịp thời.

### 3.3 Gap

| Gap | Mô tả | Ưu tiên |
|---|---|---|
| **GAP-01: Chẩn đoán lỗ hổng tự động** | Hệ thống hiện tại chỉ lưu điểm tổng, chưa có cơ chế bóc tách ma trận câu sai để nhận diện chính xác khái niệm sinh viên đang yếu. | **Cao (P0)** |
| **GAP-02: Cơ chế khóa mở theo Mastery Learning** | Chưa có quy tắc kiểm chứng năng lực bắt buộc trước khi cho phép sinh viên chuyển sang nội dung bài học mới. | **Cao (P0)** |
| **GAP-03: Khả năng tái cân bằng thích ứng** | Khi sinh viên chậm tiến độ hoặc giáo trình có bài giảng mới, lộ trình học tập tĩnh bị vỡ và không thể tự cơ cấu lại thời gian. | **Trung bình (P1)** |
| **GAP-04: Giám sát đào tạo tập trung cho Giảng viên** | Giảng viên hoàn toàn thiếu công cụ theo dõi tiến trình tự học và không có hệ thống cảnh báo sinh viên có nguy cơ rớt môn (*at-risk*). | **Cao (P0)** |

## 4. Stakeholders

| Stakeholder Role | Interest | Influence | Stakeholder Requirement / Expectation |
|---|---|---|---|
| **Sinh viên (Student)** | Trực tiếp sử dụng lộ trình để ôn tập, nâng cao điểm số và tự tin trước các kỳ thi. | **Cao** | Lộ trình phải thực tế, chỉ rõ chính xác trang tài liệu cần đọc; bài kiểm chứng bám sát nội dung học; có thể tái cân bằng thời gian khi bận; không làm mất lịch sử học tập. |
| **Giảng viên (Instructor)** | Nâng cao chất lượng học tập của lớp, giảm tỷ lệ trượt môn; giảm tải việc giải đáp kiến thức cơ bản lặp lại. | **Cao** | Xem được tiến độ và điểm số của từng sinh viên (Read-only); hệ thống tự cảnh báo sinh viên học yếu ($\ge 3$ lần trượt test); không muốn sinh viên lạm dụng AI tạo lộ trình bừa bãi. |
| **Quản trị viên / Nhà trường (Admin)** | Đảm bảo tính ổn định của hệ thống, kiểm soát ngân sách vận hành hạ tầng AI và bảo mật thông tin. | **Trung bình** | Kiểm soát hạn mức gọi API (Quota 3 lần/kỳ); không để xảy ra nghẽn hệ thống khi cả lớp cùng tạo lộ trình; đảm bảo phân quyền và quyền riêng tư dữ liệu sinh viên. |

## 5. Business Objectives & Success Measures

| ID | Objective | Baseline | Target | Timeframe | Success Measure |
|---|---|---|---|---|---|
| **BO-LP-01** | Cải thiện kết quả học tập và năng lực tự học của sinh viên trong môn học. | Chưa có hệ sinh thái gợi ý lộ trình tự động (LMS truyền thống điểm số tĩnh). | Sinh viên hoàn thành $\ge 80\%$ lộ trình cải thiện điểm số bài thi cuối kỳ cao hơn từ **1.0 – 1.5 điểm** (thang 10) so với bài kiểm tra đầu vào. | Học kỳ áp dụng thử nghiệm (16 tuần) | So sánh điểm bài thi cuối kỳ của nhóm sinh viên hoàn thành lộ trình so với điểm bài test chẩn đoán ban đầu. |
| **BO-LP-02** | Đảm bảo sinh viên thực sự nắm vững kiến thức theo chuẩn Mastery Learning trước khi thi. | Sinh viên tự đọc tài liệu không có cơ chế kiểm chứng năng lực từng chương. | $\ge 60\%$ sinh viên đạt bài kiểm chứng năng lực ($\ge 70\%$) ngay trong lần thi 1 hoặc 2; $100\%$ sinh viên trượt $\ge 3$ lần được gắn cờ cảnh báo giảng viên. | Trong suốt kỳ học | Tỷ lệ vượt qua bài test kiểm chứng và số lượng sinh viên được gắn cờ hỗ trợ trên hệ thống. |
| **BO-LP-03** | Tăng cường năng lực giám sát và hỗ trợ sư phạm kịp thời của Giảng viên. | Giảng viên có 0% công cụ theo dõi tiến độ tự học của sinh viên ngoài giờ lên lớp. | **100%** sinh viên khởi tạo lộ trình được hiển thị tiến độ và cờ hỗ trợ trên Dashboard lớp học của Giảng viên. | Ngay khi tính năng vận hành | Tỷ lệ dữ liệu tiến độ sinh viên được đồng bộ hiển thị lên giao diện của Giảng viên. |
| **BO-LP-04** | Tối ưu hóa vận hành và kiểm soát chi phí hạ tầng trí tuệ nhân tạo. | Chưa có cơ chế điều tiết tải tác vụ AI sinh kế hoạch học tập. | Thời gian sinh lộ trình trung bình **$\le 15$ giây**; $100\%$ sinh viên tuân thủ hạn mức $\le 3$ lần tạo mới/kỳ. | Liên tục trong quá trình vận hành | Thời gian phản hồi đo từ hàng đợi RabbitMQ và thống kê số lần tạo lại lộ trình của sinh viên. |

## 6. Business Scope

### 6.1 In Scope

- **Thiết lập mục tiêu cá nhân hóa:** Sinh viên nhập điểm mục tiêu (5.0 – 10.0), thời hạn hoàn thành (1 – 16 tuần), số giờ học rảnh mỗi tuần (1 – 40 giờ).
- **Chẩn đoán lỗ hổng kiến thức:** Tự động tổng hợp ma trận câu hỏi sai từ lịch sử kiểm tra trắc nghiệm của sinh viên trong môn học.
- **Sinh lộ trình phân bổ theo tuần:** Lộ trình có cấu trúc chia theo tuần/chủ đề, chỉ định rõ: các trang tài liệu/slide cần đọc, câu hỏi gợi ý cho Trợ giảng ảo, và bài test kiểm chứng.
- **Cơ chế kiểm chứng năng lực (Mastery Learning):** Bài kiểm tra 5–10 câu trắc nghiệm ngẫu nhiên theo chủ đề; ngưỡng đạt $\ge 70\%$ ($7.0/10$) để đánh dấu hoàn thành và mở khóa nội dung tiếp theo.
- **Tái cân bằng lộ trình thích ứng (Re-balancing):** Cho phép sinh viên bấm cập nhật lại lộ trình khi bị chậm tiến độ thực tế hoặc khi môn học có cập nhật bài giảng mới.
- **Lưu trữ lịch sử học tập:** Lộ trình cũ được tự động chuyển sang trạng thái `Đã lưu trữ (Archived)` khi sinh viên tạo lộ trình mới thay thế.
- **Bảng điều khiển Giám sát dành cho Giảng viên:** Giao diện cho phép Giảng viên xem danh sách sinh viên đã tạo lộ trình, tỷ lệ hoàn thành (%) và điểm bài kiểm chứng (quyền Read-only).
- **Gắn cờ cảnh báo hỗ trợ:** Tự động gắn cờ *"Cần trợ giúp"* trên danh sách của Giảng viên đối với các sinh viên trượt bài kiểm chứng $\ge 3$ lần.

### 6.2 Out of Scope

- **Lập kế hoạch cấp độ Toàn khóa học (Degree-level Planning):** Không lập kế hoạch học tập nhiều học kỳ xuyên suốt cả chương trình đào tạo cử nhân/kỹ sư.
- **Kiểm chứng năng lực bằng bài thi tự luận:** Giai đoạn này chỉ áp dụng bài kiểm tra trắc nghiệm khách quan cho bước kiểm chứng (bài tập tự luận chấm barem sẽ xem xét tích hợp ở giai đoạn P2).
- **Gửi thông báo qua kênh ngoài:** Không gửi tin nhắn SMS, Email hoặc Zalo tự động (chỉ gửi thông báo In-app trên hệ thống LMS).
- **Giảng viên can thiệp sửa trực tiếp lộ trình cá nhân:** Giảng viên chỉ có quyền xem (Read-only) và nhận diện học viên cần trợ giúp; không được phép xóa hay ép buộc sửa đổi kế hoạch học tập cá nhân của sinh viên.
- **Gợi ý tài liệu và khóa học bên ngoài:** Không tích hợp việc cào dữ liệu hoặc gợi ý các khóa học từ Coursera, YouTube, Udemy nằm ngoài giáo trình môn học.

### 6.3 Assumptions

1. Môn học đã có sẵn giáo trình dạng slide bài giảng hoặc tài liệu PDF số (digital text) do giảng viên tải lên và đã được phân tích embedding lưu trữ trong Vector Database (Qdrant).
2. Ngân hàng câu hỏi trắc nghiệm của môn học có đủ độ phủ câu hỏi theo từng chương/chủ đề (khuyến nghị $\ge 15$ câu/chương) để hệ thống bốc ngẫu nhiên 5–10 câu cho bài test kiểm chứng mà không bị trùng lặp quá nhiều.
3. Sinh viên có tinh thần tự giác học tập; hệ thống đóng vai trò định hướng sư phạm và kiểm chứng năng lực khách quan chứ không can thiệp giám sát camera hay thời gian sinh viên mở máy tính.

### 6.4 Constraints

- **Ràng buộc điều kiện tiên quyết:** Sinh viên bắt buộc phải làm và nộp ít nhất 1 bài kiểm tra trắc nghiệm trong môn học để hệ thống có dữ liệu chẩn đoán ban đầu.
- **Ràng buộc thời gian:** Thời hạn hoàn thành lộ trình tối đa không vượt quá 16 tuần (độ dài tiêu chuẩn của 1 học kỳ đại học).
- **Ràng buộc tài nguyên AI:** Mỗi sinh viên chỉ được phép tạo mới/tái cấu trúc toàn bộ lộ trình tối đa 3 lần trong một học kỳ cho mỗi môn học nhằm kiểm soát chi phí token API.

### 6.5 Dependencies

- **Phân hệ Quản lý Môn học & Đề thi (Course & Assessment Module):** Cung cấp dữ liệu điểm số, danh sách câu hỏi trắc nghiệm đã làm và ngân hàng câu hỏi theo chương.
- **Hạ tầng Hàng đợi RabbitMQ:** Điều phối các tác vụ phân tích và sinh lộ trình giữa Core LMS và AI Service nhằm đảm bảo hệ thống không bị nghẽn tải.
- **Phân hệ Trợ giảng ảo (ai-tutor-rag):** Tiếp nhận các câu hỏi gợi ý từ lộ trình học tập để giải đáp chi tiết cho sinh viên khi cần.

## 7. High-level Business Requirements

| ID | Business Requirement | Business Objective | Priority |
|---|---|---|---|
| **BREQ-LP-01** | Hệ thống phải cho phép sinh viên thiết lập mục tiêu điểm số cá nhân, thời hạn ôn tập (1–16 tuần) và số giờ học mỗi tuần (1–40h) trong một môn học cụ thể. | BO-LP-01 | **P0 (Must Have)** |
| **BREQ-LP-02** | Hệ thống phải tự động phân tích lịch sử các câu hỏi làm sai từ bài kiểm tra trắc nghiệm của sinh viên kết hợp với tài liệu bài giảng để xác định các lỗ hổng kiến thức cần ôn tập. | BO-LP-01 | **P0 (Must Have)** |
| **BREQ-LP-03** | Hệ thống phải sinh lộ trình học tập có cấu trúc chia theo từng tuần, chỉ rõ các trang tài liệu cần đọc, bài test kiểm chứng cần làm và câu hỏi định hướng cho Trợ giảng ảo. | BO-LP-01, BO-LP-04 | **P0 (Must Have)** |
| **BREQ-LP-04** | Hệ thống phải thực thi cơ chế kiểm chứng năng lực (Mastery Learning): Bắt buộc đạt điểm $\ge 70\%$ trong bài test chủ đề mới được mở khóa chủ đề tiếp theo; nếu không đạt phải yêu cầu ôn tập lại tài liệu chỉ định. | BO-LP-02 | **P0 (Must Have)** |
| **BREQ-LP-05** | Hệ thống phải cho phép sinh viên kích hoạt tính năng "Tái cân bằng lộ trình" để AI phân bổ lại thời gian học khi sinh viên bị chậm tiến độ hoặc khi giảng viên cập nhật giáo trình mới. | BO-LP-01 | **P1 (Should Have)** |
| **BREQ-LP-06** | Hệ thống phải cung cấp Dashboard giám sát dành cho Giảng viên hiển thị danh sách sinh viên, tỷ lệ hoàn thành lộ trình (%) và điểm số kiểm chứng năng lực ở chế độ Xem (Read-only). | BO-LP-03 | **P0 (Must Have)** |
| **BREQ-LP-07** | Hệ thống phải tự động gắn cờ trạng thái *"Cần trợ giúp"* trên bảng theo dõi của Giảng viên khi sinh viên trượt bài kiểm chứng năng lực từ 3 lần trở lên. | BO-LP-02, BO-LP-03 | **P0 (Must Have)** |
| **BREQ-LP-08** | Hệ thống phải tự động lưu trữ lộ trình cũ (Archived) khi sinh viên tạo lại lộ trình mới, đảm bảo sinh viên có thể xem lại lịch sử tiến trình học tập của mình. | BO-LP-01 | **P1 (Should Have)** |

## 8. Business Rules

| ID | Business Rule | Rationale |
|---|---|---|
| **BR-LP-01** | **Điều kiện tạo lộ trình:** Sinh viên bắt buộc phải có ít nhất 1 bài kiểm tra trắc nghiệm đã nộp và có điểm trong môn học mới được phép khởi tạo lộ trình học tập. | Đảm bảo AI có dữ liệu khách quan để chẩn đoán điểm mạnh/yếu ban đầu của sinh viên, tránh việc sinh lộ trình chung chung thiếu căn cứ. |
| **BR-LP-02** | **Hạn mức tạo lại lộ trình:** Mỗi sinh viên chỉ được phép tạo lại lộ trình tối đa **3 lần** cho một môn học trong suốt một học kỳ. | Ngăn chặn việc sinh viên liên tục đổi kế hoạch gây lãng phí chi phí gọi API LLM; rèn luyện tính kiên định trong việc thực hiện mục tiêu học tập. |
| **BR-LP-03** | **Ngưỡng đạt kiểm chứng năng lực:** Sinh viên phải đạt điểm tối thiểu **$\ge 70\%$ ($7.0/10$)** trong bài kiểm tra kiểm chứng của một chủ đề thì chủ đề đó mới được xác nhận Hoàn thành và mở khóa bước học tiếp theo. | Hiện thực hóa triết lý Mastery Learning (Học để làm chủ); đảm bảo sinh viên không mang "lỗ hổng kiến thức" sang các chương phức tạp hơn. |
| **BR-LP-04** | **Quyền hạn Giảng viên (Read-only):** Giảng viên phụ trách lớp học chỉ có quyền xem tiến độ hoàn thành (%), điểm số và cờ cảnh báo của sinh viên; tuyệt đối không có quyền chỉnh sửa hay can thiệp vào lộ trình học tập cá nhân của sinh viên. | Tôn trọng quyền tự chủ trong học tập của sinh viên; lộ trình là cam kết cá nhân giữa sinh viên và hệ thống, giảng viên đóng vai trò cố vấn hỗ trợ. |
| **BR-LP-05** | **Gắn cờ cảnh báo At-risk:** Khi một sinh viên làm bài kiểm tra kiểm chứng năng lực của cùng một chủ đề đến lần thứ 3 mà vẫn không đạt điểm chuẩn ($< 70\%$), hệ thống tự động gắn cờ *"Cần trợ giúp"* trên Dashboard của Giảng viên. | Giúp giảng viên phát hiện kịp thời các sinh viên đang gặp khó khăn nghiêm trọng về mặt khái niệm để chủ động hẹn gặp hoặc phụ đạo trực tiếp. |
| **BR-LP-06** | **Chính sách cập nhật giáo trình giữa kỳ:** Khi giảng viên tải thêm bài giảng/chương mới giữa kỳ học, hệ thống giữ nguyên lộ trình đang chạy của sinh viên, đồng thời hiển thị thông báo gợi ý: *"Giáo trình có cập nhật mới — Bạn có muốn tái cân bằng lại lộ trình không?"* để sinh viên tự quyết định. | Tránh xáo trộn đột ngột kế hoạch học tập đang ổn định của sinh viên; trao quyền chủ động cho người học. |
| **BR-LP-07** | **Bảo toàn lịch sử lộ trình:** Khi sinh viên tạo lộ trình mới thay thế, lộ trình cũ không bị xóa mà được chuyển sang trạng thái `Đã lưu trữ (Archived)`. | Phục vụ việc đối chiếu, đánh giá sự thay đổi trong kế hoạch học tập của sinh viên và hỗ trợ truy vết dữ liệu cho giảng viên/nhà trường. |

## 9. Cost-Benefit (định tính)

### 9.1 Cost Drivers

- **Chi phí gọi API LLM:** Phát sinh khi AI phân tích câu sai và sinh cấu trúc lộ trình tuần (JSON); được kiểm soát chặt chẽ bằng hạn mức tối đa 3 lần tạo mới/sinh viên/kỳ và điều phối qua hàng đợi RabbitMQ.
- **Chi phí lưu trữ và truy vấn Vector:** Chi phí duy trì Qdrant Vector DB để lưu trữ embeddings của tài liệu bài giảng môn học phục vụ việc ánh xạ câu hỏi sai vào tài liệu.
- **Chi phí cơ sở dữ liệu quan hệ (PostgreSQL):** Lưu trữ trạng thái tiến độ từng nhiệm vụ, lịch sử làm bài kiểm chứng và cờ cảnh báo của sinh viên.

### 9.2 Expected Benefits

- **Nâng cao tỷ lệ qua môn và giảm tỷ lệ thi lại:** Sinh viên được hướng dẫn ôn tập đúng trọng tâm, bù đắp kịp thời các lỗ hổng kiến thức trước kỳ thi cuối kỳ.
- **Tăng cường năng lực tự học của sinh viên:** Hình thành thói quen học tập có kế hoạch, đo lường được kết quả qua bài test kiểm chứng và chủ động quản lý thời gian.
- **Tối ưu hóa thời gian sư phạm của Giảng viên:** Giảng viên không mất thời gian dò hỏi từng sinh viên; nhìn vào Dashboard là biết ngay lớp đang yếu ở chương nào và sinh viên nào cần được can thiệp trợ giúp.
- **Gia tăng giá trị cạnh tranh cho đồ án GR2:** Nâng tầm hệ thống từ một kho chứa tài liệu thông thường thành một "Trường học thông minh thích ứng" (Adaptive Smart LMS).

### 9.3 Priority / Rough ROI

- **Mức độ ưu tiên chiến lược:** **P0 / High Priority** (Tính năng tạo sự khác biệt cốt lõi của đồ án).
- **Đánh giá ROI định tính:** Chi phí đầu tư API LLM ở mức thấp (nhờ cơ chế giới hạn 3 lần/kỳ và xử lý batch qua RabbitMQ) nhưng mang lại giá trị sư phạm và giá trị nghiên cứu đồ án rất cao.

## 10. Risks

| ID | Risk | Likelihood | Impact | Mitigation | Owner Role |
|---|---|---|---|---|---|
| **RISK-LP-01** | Ngân hàng câu hỏi trắc nghiệm của môn học không đủ câu hỏi theo từng chương, khiến bài test kiểm chứng bị lặp lại hoặc không sinh được đề. | **Trung bình** | **Cao** | Hệ thống tự động kiểm tra số lượng câu hỏi trong ngân hàng trước khi cho phép bật tính năng lộ trình; gửi cảnh báo cho Giảng viên nếu một chương có $< 15$ câu hỏi. | Giảng viên |
| **RISK-LP-02** | Sinh viên đặt mục tiêu học tập phi thực tế (ví dụ: muốn đạt 10.0 nhưng chỉ học 1h/tuần trong 1 tuần) dẫn đến nản lòng và bỏ cuộc. | **Cao** | **Trung bình** | Tích hợp thuật toán kiểm tra tính khả thi ngay trên form nhập liệu; hiển thị cảnh báo phân tích và khuyến nghị số giờ học tối thiểu tương ứng với mục tiêu điểm số. | BA / Product |
| **RISK-LP-03** | Sinh viên lạm dụng việc tạo lại lộ trình liên tục gây phát sinh chi phí token API không cần thiết. | **Thấp** | **Trung bình** | Áp dụng chính sách nghiệp vụ cứng: Giới hạn tối đa 3 lần tạo mới/môn/học kỳ (`BR-LP-02`). | Admin |
| **RISK-LP-04** | Sinh viên bị nản lòng và từ bỏ học tập khi liên tục trượt bài kiểm chứng năng lực ($\ge 3$ lần). | **Trung bình** | **Cao** | Hệ thống không khóa tài khoản; tự động gắn cờ *"Cần trợ giúp"* trên dashboard giảng viên (`BR-LP-05`) để giảng viên liên hệ hỗ trợ sư phạm kịp thời. | Giảng viên |

## 11. Open Questions

- [ ] **OQ-LP-1:** Trong tương lai (GR3), khi tích hợp bài tập tự luận vào lộ trình, tiêu chí chấm tự luận có nên tự động lấy từ barem điểm của bài tập lớn môn học hay không?
- [ ] **OQ-LP-2:** Có nên bổ sung tính năng xuất bản báo cáo lộ trình học tập ra file PDF để sinh viên lưu lại làm hồ sơ năng lực cá nhân hay không?

