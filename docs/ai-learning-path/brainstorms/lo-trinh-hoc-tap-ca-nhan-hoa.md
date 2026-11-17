---
type: brainstorm
feature: ai-learning-path
status: draft
updated: 2026-11-09
links:
  - "docs/project-overview/brainstorms/gr2-ai-edtech-tong-quan.md"
  - "t_ng_quan_d_n_gr2.md"
---

# AI Tư vấn & Xây dựng Lộ trình Học tập Cá nhân hóa (AI Personalized Learning Pathway)

## 1. Idea Seed

Bổ sung phân hệ "AI Tư vấn & Xây dựng Lộ trình Học tập" vào hệ thống LMS thông minh của đồ án GR2. Tính năng cho phép sinh viên tự đặt mục tiêu điểm số và thời hạn hoàn thành trong một môn học cụ thể; AI sẽ kết hợp phân tích kết quả các bài kiểm tra trắc nghiệm trước đó cùng với tài liệu bài giảng của giảng viên để tự động thiết kế lộ trình ôn tập chia theo từng tuần/giai đoạn, chỉ rõ lỗ hổng kiến thức, tài liệu cần đọc, bài kiểm tra luyện tập và câu hỏi gợi ý cho Trợ giảng ảo.

## 2. Context

- **Thực trạng và Nỗi đau (Pain Points):**
  - Sinh viên đại học (đặc biệt khối CNTT/Kỹ thuật) đối mặt với khối lượng kiến thức lý thuyết và thực hành rất lớn. Khi kết quả kiểm tra định kỳ không tốt hoặc sắp đến kỳ thi cuối kỳ, sinh viên thường rơi vào trạng thái "mông lung", không biết mình đang hổng ở chương nào, nên bắt đầu đọc từ đâu và cần phân bổ thời gian học thế nào cho kịp tiến độ.
  - Các hệ thống LMS truyền thống chỉ lưu điểm số tĩnh (ví dụ: điểm 6.5/10), không đưa ra khuyến nghị hành động tiếp theo cho người học.
- **Khảo sát giải pháp trên thị trường:**
  - *Coursera / LinkedIn Learning:* Dựa vào mục tiêu nghề nghiệp và đánh giá kỹ năng để gợi ý khóa học tiếp theo. Tuy nhiên mô hình này đòi hỏi dữ liệu thị trường lao động và kho khóa học rất lớn, không phù hợp cho đồ án môn học cấp trường.
  - *ALEKS / Knewton / Squirrel AI:* Áp dụng lý thuyết không gian kiến thức (Knowledge Space Theory) và phương pháp "Học để làm chủ" (Mastery Learning). Người học phải làm bài kiểm tra chẩn đoán để xác định ranh giới kiến thức, và phải chứng minh năng lực (làm đúng bài test tương ứng) thì mới được học sang chủ đề tiếp theo.
  - *Stellic / Degree Works:* Lập kế hoạch theo khung chương trình đào tạo nhiều học kỳ, yêu cầu dữ liệu tín chỉ và môn tiên quyết.
- **Lựa chọn cho GR2:** Áp dụng mô hình **Lộ trình học thích ứng cấp độ Môn học (Course-level Adaptive Learning)**:
  - Sinh viên tự đặt mục tiêu (Điểm số mong muốn, Thời gian còn lại, Số giờ rảnh/tuần).
  - Tận dụng kết quả các bài kiểm tra trắc nghiệm đã làm để làm chẩn đoán ban đầu (Diagnostic baseline).
  - Khóa tiến độ theo chuẩn Mastery Learning: Phải làm bài test kiểm chứng đạt điểm chuẩn (≥ 70%) mới được mở khóa chủ đề tiếp theo.

## 3. User Types (preliminary)

| User Type | Pain Point | Primary Need |
|---|---|---|
| **Sinh viên (Student)** | Mông lung, mất phương hướng khi ôn thi; không biết bản thân đang hổng kiến thức ở chương/khái niệm nào; thiếu kế hoạch học tập chi tiết theo từng tuần. | Nhận được chẩn đoán chính xác điểm mạnh/yếu; có lộ trình học từng tuần rõ ràng (trang slide cần đọc, bài trắc nghiệm cần luyện, câu hỏi cần hỏi Trợ giảng AI); tự tin cải thiện điểm số. |
| **Giảng viên (Instructor)** | Không nắm được sinh viên trong lớp đang tự học ra sao; không biết sinh viên yếu đồng loạt ở chương nào để giảng bù trên lớp. | Bảng điều khiển (Dashboard) xem lộ trình và tiến độ hoàn thành của từng sinh viên trong lớp; nắm bắt thống kê các chủ đề sinh viên hay bị trượt bài test kiểm chứng. |
| **Admin** | Cần đảm bảo hệ thống vận hành trơn tru, tài nguyên AI không bị lạm dụng hoặc quá tải. | Cấu hình hạn mức sinh lộ trình và giám sát hàng đợi xử lý qua RabbitMQ. |

## 4. Capabilities Breakdown

### P0 — Must Have (Phạm vi cốt lõi)
- **Thiết lập mục tiêu cá nhân:** Sinh viên nhập điểm số mong muốn (thang 10), thời hạn hoàn thành (số tuần/ngày thi), số giờ có thể học mỗi tuần.
- **Kiểm tra điều kiện tiên quyết:** Bắt buộc sinh viên đã làm ít nhất 1 bài kiểm tra trắc nghiệm trong môn học để hệ thống có dữ liệu chẩn đoán.
- **AI Phân tích chẩn đoán & Sinh lộ trình:** Hệ thống tổng hợp các câu hỏi làm sai, ánh xạ với tài liệu bài giảng và gọi AI Service qua RabbitMQ để sinh lộ trình học có cấu trúc JSON.
- **Giao diện Lộ trình theo tuần/giai đoạn:** Hiển thị danh sách nhiệm vụ học tập theo từng tuần (Nội dung cần đọc có kèm số trang slide, bài test kiểm chứng, câu hỏi gợi ý cho Trợ giảng AI).
- **Cơ chế kiểm chứng năng lực (Mastery Validation):** Sinh viên bắt buộc làm bài kiểm tra ngắn (5–10 câu) thuộc chủ đề đó và đạt điểm ≥ 70% thì hệ thống mới tự động xác nhận hoàn thành và mở khóa nội dung tiếp theo.
- **Giảng viên theo dõi tiến độ (Read-only):** Giảng viên mở lớp học xem được danh sách sinh viên đã tạo lộ trình, thanh phần trăm tiến độ hoàn thành và cờ cảnh báo hỗ trợ (quyền Read-only, không can thiệp sửa lộ trình cá nhân của sinh viên).

### P1 — Should Have (Nâng cao trải nghiệm & Giám sát đào tạo)
- **Tự động gắn cờ At-risk (Cần trợ giúp):** Tự động gắn cờ *"Cần trợ giúp"* trên Dashboard Giảng viên khi sinh viên trượt bài test kiểm chứng năng lực của cùng một chủ đề $\ge 3$ lần để giảng viên kịp thời hỗ trợ sư phạm.
- **Tự động đề xuất Tái cân bằng lộ trình (Re-balancing):** Khi sinh viên bị chậm tiến độ so với kế hoạch ban đầu hoặc khi môn học có cập nhật giáo trình mới, hệ thống hiển thị nút *"Cập nhật lại lộ trình theo tiến độ thực tế"* để AI tính toán và dàn trải lại bài học cho thời gian còn lại (giữ nguyên lộ trình hiện tại nếu sinh viên không bấm cập nhật).
- **Quản lý lịch sử lộ trình (Archiving):** Khi sinh viên tạo lại lộ trình mới, lộ trình cũ không bị xóa mà chuyển sang trạng thái `Đã lưu trữ (Archived)`.
- **Tích hợp sâu với Trợ giảng ảo (RAG Integration):** Tại mỗi chủ đề yếu, có nút "Hỏi ngay Trợ giảng AI" gắn sẵn câu hỏi mẫu để giải thích sâu khái niệm đó.

### P2 — Nice to Have (Mở rộng cho GR3)
- **Gợi ý tài liệu mở rộng:** AI tự động gợi ý thêm video bài giảng hoặc tài liệu tham khảo uy tín bên ngoài phù hợp với chủ đề sinh viên đang học.

## 5. Core Flows (Happy Path)

### 5.1 Luồng 1: Thiết lập Mục tiêu & Sinh Lộ trình Học tập
1. Sinh viên vào môn học, chọn tab "Lộ trình học tập" (hoặc bấm vào banner gợi ý sau khi xem điểm bài kiểm tra trắc nghiệm).
2. Hệ thống kiểm tra điều kiện: Nếu sinh viên chưa làm bài kiểm tra nào trong môn ➔ Báo lỗi yêu cầu làm ít nhất 1 bài kiểm tra. Nếu đã đủ điều kiện ➔ Hiển thị form thiết lập mục tiêu.
3. Sinh viên nhập: Điểm mục tiêu (ví dụ: 8.5/10), Thời hạn hoàn thành (ví dụ: 4 tuần), Số giờ học/tuần (ví dụ: 5 giờ/tuần) ➔ Bấm "Tạo lộ trình học".
4. Core LMS Service tạo bản ghi ở trạng thái `Đang phân tích`, đẩy message vào hàng đợi `learning_path_queue` của RabbitMQ và trả thông báo chờ cho sinh viên.
5. AI Service nhận job: phân tích ma trận câu sai trong lịch sử kiểm tra của sinh viên ➔ đối chiếu với mục lục/chunk bài giảng môn học trong Qdrant ➔ gọi LLM sinh lộ trình theo cấu trúc tuần JSON.
6. Hoàn tất xử lý, lộ trình chuyển sang trạng thái `Đang thực hiện`, hệ thống gửi thông báo in-app và hiển thị giao diện lộ trình cho sinh viên.

```
┌───────────┐ Nhập mục tiêu ┌──────────┐ Job ┌──────────┐ Worker ┌────────────┐
│ Sinh viên │ ────────────► │ Core LMS │ ──► │ RabbitMQ │ ────► │ AI Service │
└───────────┘               └──────────┘     └──────────┘       └────────────┘
      ▲                          │                                    │
      │ Xem lộ trình             ▼ Báo "Đang phân tích"               │ Gọi LLM + Qdrant
      └──────────────────────────┴──────── Nhận kết quả JSON ◄────────┘
```

### 5.2 Luồng 2: Thực hiện Nhiệm vụ & Kiểm chứng Năng lực (Mastery Learning)
1. Sinh viên xem danh sách nhiệm vụ của Tuần hiện tại:
   - Nhiệm vụ 1: Đọc Slide bài giảng Chương 2 (từ trang 15 đến trang 28).
   - Nhiệm vụ 2: Bấm vào câu hỏi gợi ý để mở Trợ giảng AI giải thích cơ chế "Bắt tay 3 bước TCP".
   - Nhiệm vụ 3: Làm bài kiểm tra kiểm chứng năng lực (Mastery Test - 5 câu trắc nghiệm).
2. Sinh viên đọc tài liệu xong và bấm "Bắt đầu kiểm tra kiểm chứng".
3. Hệ thống bốc ngẫu nhiên 5 câu hỏi từ ngân hàng đề thuộc đúng chủ đề Chương 2.
4. Sinh viên làm bài và nộp bài:
   - **Trường hợp Đạt (Điểm ≥ 70%):** Hệ thống đánh dấu tích xanh `Hoàn thành` cho chủ đề Chương 2, mở khóa chủ đề tiếp theo và cập nhật thanh tiến độ môn học.
   - **Trường hợp Chưa đạt (Điểm < 70%):** Hệ thống khóa bước tiếp theo, hiển thị chi tiết câu sai kèm chỉ dẫn trang slide cần đọc lại, yêu cầu ôn tập và bấm "Làm lại bài kiểm tra" (đề sinh ngẫu nhiên mới).

```
┌───────────┐ Làm bài test ┌──────────┐ Chấm điểm ┌──────────────────────────┐
│ Sinh viên │ ───────────► │ Core LMS │ ────────► │ Điểm số ≥ 70%?          │
└───────────┘              └──────────┘           └──────────────────────────┘
                                                    │                │
                                               [YES]│            [NO]│
                                                    ▼                ▼
                                            Tích xanh Hoàn thành    Khóa bước tiếp theo,
                                            Mở khóa bài tiếp        chỉ rõ trang cần đọc lại
```

### 5.3 Luồng 3: Tự động Tái cân bằng Lộ trình khi Chậm tiến độ
1. Sinh viên bận việc cá nhân, bỏ quên lộ trình 2 tuần (đã hết 2 tuần nhưng mới hoàn thành khối lượng của Tuần 1).
2. Khi sinh viên truy cập lại tab Lộ trình học tập, hệ thống phát hiện độ lệch giữa thời gian thực tế và kế hoạch.
3. Giao diện hiển thị cảnh báo: *"Tiến độ hiện tại đang chậm hơn kế hoạch. Bạn có muốn AI phân bổ lại thời gian học không?"* kèm nút **"Cập nhật lại lộ trình theo tiến độ thực tế"**.
4. Sinh viên bấm cập nhật ➔ Hệ thống đẩy yêu cầu tính toán lại vào RabbitMQ.
5. AI Service giữ nguyên các chủ đề đã hoàn thành, chỉ cơ cấu lại các chủ đề còn lại vào quỹ thời gian thực tế còn lại cho đến ngày thi.

## 6. System Behavior Deep Dive

### 6.1 Decision Points

| ID | Flow | Khi nào | YES (Nhánh chấp nhận) | NO (Nhánh từ chối) |
|---|---|---|---|---|
| D1 | Khởi tạo lộ trình | Sinh viên bấm "Tạo lộ trình" | Nếu đã làm ≥ 1 bài kiểm tra trắc nghiệm trong môn → Mở form thiết lập | Chưa làm bài nào → Chặn, hiển thị thông báo E-LP-01 |
| D2 | Kiểm tra giới hạn tạo | Sinh viên bấm xác nhận tạo | Nếu số lần tạo lại trong kỳ < 3 → Đẩy job vào RabbitMQ | Đã tạo 3 lần → Báo lỗi đạt giới hạn E-LP-03 |
| D3 | Kiểm chứng năng lực | Sinh viên nộp bài test kiểm chứng | Nếu điểm bài test ≥ 7.0/10 (≥ 70%) → Đánh dấu hoàn thành chủ đề, mở khóa bước sau | Điểm < 7.0/10 → Khóa bước sau, hiện nhận xét và trang cần đọc lại |
| D4 | Kiểm tra tiến độ | Sinh viên truy cập lộ trình | Nếu thời gian thực tế vượt quá mốc giai đoạn mà chưa hoàn thành → Hiển thị cảnh báo chậm tiến độ và nút tái cân bằng | Tiến độ đúng hạn → Hiển thị bình thường |

### 6.2 Scenario Matrix (Kiểm chứng & Tiến độ)

| Trạng thái chủ đề | Kết quả bài test kiểm chứng | Hành động của hệ thống | Trạng thái mới của chủ đề |
|---|---|---|---|
| Đang học | Đạt (Điểm ≥ 70%) | Tự động tick hoàn thành, mở khóa chủ đề tiếp theo | Hoàn thành |
| Đang học | Chưa đạt (Điểm < 70%) | Khóa bài tiếp, liệt kê câu sai + trang slide cần đọc lại, yêu cầu thi lại | Cần ôn tập lại |
| Cần ôn tập lại | Làm lại bài test (đề mới) ≥ 70% | Gỡ khóa, ghi nhận hoàn thành | Hoàn thành |
| Đang học | Chưa làm bài test | Bước học tiếp theo ở trạng thái khóa | Đang học |

### 6.3 State Transitions

```
Lộ trình:   Đang phân tích (Queue) → Đang thực hiện → Chậm tiến độ → Hoàn thành
                                  ↘ Đã lưu trữ (Khi sinh viên tạo lộ trình mới)
```

| Thực thể (Entity) | Từ trạng thái | Sang trạng thái | Tác nhân / Sự kiện kích hoạt | Quay lại được không? |
|---|---|---|---|---|
| Lộ trình học | Đang phân tích | Đang thực hiện | AI Service sinh xong lộ trình JSON | Không |
| Lộ trình học | Đang thực hiện | Chậm tiến độ | Hết mốc thời gian tuần mà chưa hoàn thành nhiệm vụ | Có (sau khi tái cân bằng hoặc học bù) |
| Lộ trình học | Đang thực hiện | Hoàn thành | Sinh viên vượt qua bài kiểm chứng của chủ đề cuối cùng | Không |
| Lộ trình học | Đang thực hiện | Đã lưu trữ | Sinh viên xác nhận tạo một lộ trình mới thay thế | Không (chỉ xem lại lịch sử) |
| Nhiệm vụ chủ đề | Khóa | Đang học | Chủ đề tiên quyết phía trước hoàn thành | Không |
| Nhiệm vụ chủ đề | Đang học | Hoàn thành | Bài test kiểm chứng đạt điểm ≥ 70% | Có thể làm lại để cải thiện điểm |

### 6.4 Interrupted Transactions

| Tình huống gián đoạn | Hệ thống còn lại gì | Cơ chế phục hồi (Resume) | Cơ chế dọn dẹp (Cleanup) |
|---|---|---|---|
| AI Service bị treo/timeout khi sinh lộ trình | Bản ghi ở trạng thái `Đang phân tích` | RabbitMQ tự động retry tối đa 3 lần; nếu vẫn lỗi thì chuyển sang `Lỗi sinh lộ trình` và thông báo cho sinh viên kèm nút "Thử lại" | Xóa message lỗi khỏi hàng đợi sau 3 lần fail |
| Sinh viên mất kết nối khi đang làm bài test kiểm chứng | Các câu đã chọn trước khi mất mạng | Khi có mạng trở lại, tiếp tục làm bài nếu còn trong thời gian cho phép | Hết giờ tự động nộp bản làm hiện tại |
| Ngân hàng câu hỏi của môn học thiếu đề cho 1 chủ đề | Lộ trình bị thiếu câu hỏi kiểm chứng | Hệ thống fallback: Cho phép sinh viên tự xác nhận hoàn thành sau khi đã đọc tài liệu | Gửi cảnh báo hệ thống cho Giảng viên bổ sung câu hỏi vào ngân hàng |

### 6.5 Other Edge Cases
- **Sinh viên đặt mục tiêu phi thực tế:** Nhập điểm mục tiêu 10.0 nhưng chọn thời gian hoàn thành 1 tuần với thời lượng 1 giờ/tuần. Hệ thống không chặn cứng nhưng hiển thị cảnh báo phân tích tính khả thi: *"Khối lượng kiến thức cần bù rất lớn so với thời gian bạn chọn. Bạn nên tăng số giờ học lên tối thiểu 8h/tuần để đảm bảo tính khả thi"*.

## 7. Validation, Limits & Wording

### 7.1 Validation Rules

| Trường / Dữ liệu | Quy tắc kiểm tra (Validation Rules) |
|---|---|
| Điểm mục tiêu | Bắt buộc. Kiểu số thập phân từ 5.0 đến 10.0. |
| Thời hạn hoàn thành | Bắt buộc. Từ 1 tuần đến 16 tuần (tối đa 1 học kỳ). |
| Thời lượng học mỗi tuần | Bắt buộc. Kiểu số nguyên từ 1 đến 40 giờ/tuần. |
| Điều kiện tạo lộ trình | Sinh viên bắt buộc phải có ít nhất 1 bài kiểm tra trắc nghiệm đã nộp và đã có điểm trong môn học. |

### 7.2 Limits & Quotas (Exact Values)

| Tham số | Giá trị cụ thể | Phạm vi (Window) | Hành vi khi vượt quá |
|---|---|---|---|
| Thời gian lộ trình tối đa | 16 tuần | Mỗi môn học | Giới hạn chọn trên giao diện tối đa 16 tuần |
| Thời lượng học tối đa/tuần | 40 giờ | Mỗi tuần | Chặn nhập số > 40 |
| Số câu hỏi test kiểm chứng | 5 – 10 câu | Mỗi chủ đề bài học | Lấy ngẫu nhiên theo cấu hình ngân hàng đề |
| Ngưỡng điểm kiểm chứng đạt | ≥ 70% (7.0/10) | Mỗi bài test kiểm chứng | Dưới 70% chặn mở khóa nội dung tiếp |
| Số lần tạo lại lộ trình | 3 lần | 1 sinh viên / 1 môn / 1 kỳ | Chặn tạo mới, báo hết lượt cho phép |

### 7.3 Wording Samples (Exact Strings)

#### Error Messages
| Mã | Tình huống | Câu thông báo chính xác (Wording) |
|---|---|---|
| E-LP-01 | Chưa đủ điều kiện bài test | "Bạn cần hoàn thành ít nhất 1 bài kiểm tra trắc nghiệm trong môn học để AI có dữ liệu phân tích năng lực ban đầu." |
| E-LP-02 | Chưa đạt bài test kiểm chứng | "Bạn đạt {diem}/10. Vui lòng đọc lại tài liệu tại các trang gợi ý và làm lại bài kiểm tra để mở khóa nội dung tiếp theo." |
| E-LP-03 | Hết lượt tạo lại lộ trình | "Bạn đã sử dụng hết số lần tạo lại lộ trình cho môn học này (tối đa 3 lần/kỳ)." |
| E-LP-04 | AI sinh lộ trình bị lỗi | "Hệ thống chưa thể thiết lập lộ trình lúc này do đường truyền AI gián đoạn. Vui lòng bấm Thử lại." |

#### Success Messages
| Tình huống | Câu thông báo chính xác (Wording) |
|---|---|
| Thiết lập lộ trình thành công | "Lộ trình học tập cá nhân hóa của bạn đã được thiết lập thành công!" |
| Vượt qua bài test kiểm chứng | "Chúc mừng! Bạn đã nắm vững chủ đề {ten_chu_de}." |
| Tái cân bằng thành công | "Lộ trình đã được điều chỉnh thành công theo tiến độ thực tế của bạn." |

#### Info / Neutral Messages
| Tình huống | Câu thông báo chính xác (Wording) |
|---|---|
| Đang phân tích sinh lộ trình | "AI đang phân tích kết quả bài thi và giáo trình môn học để xây dựng lộ trình. Vui lòng chờ trong giây lát..." |
| Nhắc nhở chậm tiến độ | "Tiến độ hiện tại đang chậm hơn kế hoạch. Bạn có muốn AI phân bổ lại thời gian học không?" |

## 8. Assumptions

1. Môn học đã có sẵn giáo trình dạng slide/tài liệu PDF được tải lên và đã số hóa embedding trong Qdrant Vector DB.
2. Ngân hàng câu hỏi của môn học có đủ câu hỏi trắc nghiệm được phân loại theo từng chương/chủ đề để phục vụ bài test kiểm chứng.
3. Sinh viên chủ động thực hiện việc tự học; hệ thống đóng vai trò định hướng và kiểm soát điều kiện tiên quyết chứ không ép buộc thời gian sinh viên mở máy tính học.

## 9. Risks

| Rủi ro nghiệp vụ | Khả năng | Hậu quả nghiệp vụ | Cách phòng ngừa & giảm thiểu |
|---|---|---|---|
| **Ngân hàng câu hỏi thiếu hụt đề theo chương** (Data/Process) | Thường | Không có đủ câu hỏi để tạo bài test kiểm chứng ngẫu nhiên nhiều lần cho sinh viên. | Kiểm tra độ phủ của ngân hàng đề trước khi cho phép bật tính năng; cảnh báo giảng viên bổ sung câu hỏi trắc nghiệm cho các chương còn trống. |
| **Sinh viên đặt mục tiêu phi thực tế** (Adoption/Expectation) | Thường | Sinh viên đặt mục tiêu quá cao trong thời gian quá ngắn ➔ AI tạo lịch học dày đặc ➔ Sinh viên nản lòng và bỏ cuộc. | Tích hợp thuật toán cảnh báo tính khả thi; khuyến nghị số giờ học tối thiểu tương ứng với mục tiêu điểm số. |
| **Chi phí gọi API AI khi sinh lộ trình** (Vendor/Cost) | Thấp | Chi phí token tăng nếu sinh viên bấm tạo lại lộ trình liên tục. | Giới hạn cứng tối đa 3 lần tạo lại lộ trình/môn/học kỳ; sử dụng RabbitMQ để điều tiết tần suất gọi LLM. |
| **Đánh giá năng lực phiến diện** (Quality) | Thỉnh thoảng | Chỉ dựa vào điểm bài trắc nghiệm có thể chưa phản ánh hết năng lực thực tế của sinh viên. | Kết hợp phân tích cả lịch sử hỏi đáp của sinh viên với Trợ giảng AI để phát hiện thêm các chủ đề sinh viên hay thắc mắc. |

## 10. Success Criteria (preliminary)

- **Tỷ lệ cải thiện điểm số:** Sinh viên hoàn thành ≥ 80% lộ trình có điểm bài thi cuối kỳ cao hơn ít nhất 1.0 – 1.5 điểm so với điểm bài kiểm tra chẩn đoán ban đầu.
- **Thời gian phản hồi sinh lộ trình:** Thời gian AI phân tích và trả về lộ trình hoàn chỉnh qua RabbitMQ không quá 15 giây.
- **Tỷ lệ hoàn thành chủ đề:** Ít nhất 60% sinh viên tham gia lộ trình vượt qua bài kiểm chứng năng lực ngay từ lần thi thứ nhất hoặc thứ hai.

## 11. Open Questions

- [x] **OQ-LP-1:** Khi giảng viên tải thêm slide bài giảng mới hoặc cập nhật ngân hàng câu hỏi giữa kỳ học, hệ thống có tự động gửi thông báo đề xuất cập nhật lộ trình cho sinh viên không? ➔ *Đã giải quyết trong BRD (BR-LP-06): Giữ nguyên lộ trình đang chạy của sinh viên để tránh xáo trộn, đồng thời hiển thị thông báo gợi ý tái cân bằng để sinh viên tự quyết định.*
- [ ] **OQ-LP-2:** Số lượng câu hỏi tối thiểu cần có trong ngân hàng đề cho mỗi chương là bao nhiêu (ví dụ: tối thiểu 15 câu/chương) để đảm bảo bài test kiểm chứng 5 câu không bị lặp lại quá nhiều lần?
- [x] **OQ-LP-3:** Giảng viên có quyền điều chỉnh thủ công lộ trình học tập của một sinh viên cụ thể trong lớp không (ví dụ: gán thêm bài tập riêng cho sinh viên học yếu)? ➔ *Đã giải quyết trong BRD (BR-LP-04 & BR-LP-05): Giảng viên có quyền Xem (Read-only); khi sinh viên trượt test $\ge 3$ lần hệ thống gắn cờ "Cần trợ giúp" để giảng viên hỗ trợ sư phạm offline, không sửa đè lộ trình cá nhân của sinh viên.*
- [ ] **OQ-LP-4:** Có nên bổ sung bài kiểm tra tự luận ngắn vào cơ chế kiểm chứng năng lực (kết hợp với tính năng AI Chấm tự luận theo barem) thay vì chỉ dùng bài trắc nghiệm không?
- [ ] **OQ-LP-5:** Thiết kế giao diện theo dạng danh sách phẳng (Checklist theo tuần) hay dạng bản đồ cây kỹ năng trực quan (Skill Tree / Graph view giống Duolingo)?

## 12. Next Steps

Sau khi hoàn tất bước Brainstorm tính năng `ai-learning-path`:
- `/user-flow ai-learning-path`: Phân tích luồng thao tác màn hình chi tiết (từ xem điểm quiz ➔ thiết lập mục tiêu ➔ xem lộ trình ➔ làm bài test kiểm chứng).
- `/wireframe-html ai-learning-path`: Phác thảo khung giao diện HTML đen-trắng mô tả các màn hình lộ trình cho Designer.
- `/srs ai-learning-path --module`: Viết tài liệu đặc tả chức năng SRS chi tiết theo mẫu công ty.

