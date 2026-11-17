---
type: srs-userflow
feature: ai-learning-path
status: draft
stage: flow-approved
primary_device: responsive-desktop-mobile
updated: 2026-11-09
links:
  - "docs/ai-learning-path/ai-learning-path-brd.md"
  - "docs/ai-learning-path/brainstorms/lo-trinh-hoc-tap-ca-nhan-hoa.md"
  - "docs/_shared/project-profile.md"
  - "docs/project-overview/srs/project-overview-userflow.md"
---

# User Flow — Lộ Trình Học Tập Cá Nhân Hóa (AI Personalized Learning Pathway)

## 1. User Flow (tổng) — Mermaid Diagram

```mermaid
flowchart TD
    %% Khởi tạo luồng
    START(["Bắt đầu: Vào mục Lộ trình học tập trong môn học"]) --> DEC_ROLE{"Vai trò người dùng?"}

    %% ==========================================
    %% HÀNH TRÌNH SINH VIÊN - ONBOARDING & KHỞI TẠO
    %% ==========================================
    DEC_ROLE -->|"Vai trò: Sinh viên"| DEC_HAS_PATH{"Sinh viên đã có lộ trình đang chạy?"}
    
    %% Nhánh chưa có lộ trình / tạo mới
    DEC_HAS_PATH -->|"Chưa có lộ trình nào"| DEC_CHECK_PREREQ{"Kiểm tra điều kiện tiên quyết (BR-LP-01)?"}
    
    DEC_CHECK_PREREQ -->|"Chưa làm bài kiểm tra trắc nghiệm nào"| SCR_LP_01_BLOCKED["SCR-LP-01 (Prerequisite Gate): Báo lỗi E-LP-01 kèm nút 'Đi đến bài kiểm tra'"]
    SCR_LP_01_BLOCKED --> ACT_GOTO_QUIZ["Chuyển hướng đến phân hệ Bài kiểm tra để làm bài chẩn đoán"]
    
    DEC_CHECK_PREREQ -->|"Đã có ≥ 1 bài kiểm tra trắc nghiệm"| DEC_CHECK_QUOTA{"Kiểm tra hạn mức tạo lại (BR-LP-02)?"}
    
    DEC_CHECK_QUOTA -->|"Đã hết 3 lần tạo trong kỳ (0/3)"| ERR_QUOTA["Báo lỗi E-LP-03: Hết lượt tạo lại lộ trình cho học kỳ này"]
    
    DEC_CHECK_QUOTA -->|"Còn lượt tạo (X/3)"| SCR_LP_01["SCR-LP-01: Thiết lập mục tiêu & Khởi tạo lộ trình"]
    
    SCR_LP_01 --> ACT_INPUT_GOAL["Nhập: Điểm mục tiêu (5.0-10.0), Thời hạn (1-16 tuần), Số giờ học/tuần (1-40h)"]
    ACT_INPUT_GOAL --> DEC_FEASIBILITY{"Kiểm tra thuật toán tính khả thi (RISK-LP-02)?"}
    
    DEC_FEASIBILITY -->|"Mục tiêu phi thực tế (ví dụ: điểm 10 trong 1 tuần 1h)"| ALERT_FEASIBILITY["Hiển thị Alert Cảnh báo tính khả thi: Khuyến nghị tăng lên ≥ 8h/tuần"]
    ALERT_FEASIBILITY --> ACT_ADJUST_GOAL["Sinh viên điều chỉnh lại mục tiêu hoặc chọn 'Vẫn tiếp tục'"]
    
    DEC_FEASIBILITY -->|"Mục tiêu khả thi"| ACT_SUBMIT_GOAL["Bấm 'Tạo lộ trình học'"]
    ACT_ADJUST_GOAL --> ACT_SUBMIT_GOAL
    
    %% Xử lý nền bất đồng bộ qua RabbitMQ
    ACT_SUBMIT_GOAL --> SCR_LP_01_GENERATING["SCR-LP-01 (Generating State): Màn hình chờ AI xử lý ngầm (~15s)"]
    SCR_LP_01_GENERATING --> ACT_PUSH_QUEUE["Đẩy job vào RabbitMQ 'learning_path_queue'"]
    ACT_PUSH_QUEUE --> ACT_AI_EXEC["AI Service phân tích câu sai trắc nghiệm + đối chiếu bài giảng Qdrant"]
    
    ACT_AI_EXEC --> DEC_AI_RESULT{"Kết quả xử lý từ AI Service?"}
    
    DEC_AI_RESULT -->|"Lỗi / Timeout (Retry < 3 lần)"| ACT_RETRY_QUEUE["RabbitMQ tự động retry với backoff"]
    ACT_RETRY_QUEUE --> ACT_AI_EXEC
    
    DEC_AI_RESULT -->|"Thất bại liên tiếp 3 lần"| ERR_TIMEOUT["Báo lỗi E-LP-04: Gián đoạn kết nối AI kèm nút 'Thử lại'"]
    ERR_TIMEOUT -->|"Bấm 'Thử lại'"| ACT_PUSH_QUEUE
    
    DEC_AI_RESULT -->|"Thành công"| STATE_PATH_ACTIVE["Khởi tạo lộ trình thành công (Trạng thái: Đang thực hiện)"]
    STATE_PATH_ACTIVE -->|"Gửi in-app notification"| SCR_LP_02["SCR-LP-02: Bảng điều khiển Lộ trình học tập theo tuần (Timeline View)"]

    %% ==========================================
    %% HÀNH TRÌNH SINH VIÊN - THỰC HIỆN NHIỆM VỤ
    %% ==========================================
    DEC_HAS_PATH -->|"Đã có lộ trình đang thực hiện"| SCR_LP_02
    
    SCR_LP_02 --> ACT_VIEW_TIMELINE["Xem danh sách nhiệm vụ của Tuần hiện tại (Accordion)"]
    
    %% Nhiệm vụ 1: Đọc slide
    ACT_VIEW_TIMELINE --> ACT_READ_SLIDE["Nhiệm vụ 1: Đọc Slide bài giảng (chỉ rõ trang X đến Y)"]
    ACT_READ_SLIDE --> ACT_OPEN_PDF["Click để mở trực tiếp tài liệu PDF tại trang chỉ định"]
    
    %% Nhiệm vụ 2: Hỏi Trợ giảng AI
    ACT_VIEW_TIMELINE --> ACT_ASK_AI["Nhiệm vụ 2: Bấm vào câu hỏi định hướng cho Trợ giảng AI"]
    ACT_ASK_AI --> SCR_LP_02_D1["SCR-LP-02-D1: Drawer Trợ giảng AI môn học (trượt từ bên phải)"]
    SCR_LP_02_D1 --> ACT_CHAT_TUTOR["Tra cứu giải thích sâu khái niệm trên Drawer mà không rời Timeline"]
    ACT_CHAT_TUTOR --> SCR_LP_02
    
    %% Nhiệm vụ 3: Làm bài kiểm chứng năng lực (Mastery Test)
    ACT_VIEW_TIMELINE --> ACT_TAKE_TEST["Nhiệm vụ 3: Bấm 'Bắt đầu kiểm tra kiểm chứng năng lực'"]
    ACT_TAKE_TEST --> DEC_FALLBACK_BANK{"Ngân hàng đề môn học có đủ câu hỏi cho chủ đề này?"}
    
    DEC_FALLBACK_BANK -->|"< 5 câu hỏi trong kho đề"| ACT_FALLBACK_CONFIRM["Hiển thị nút: 'Tôi xác nhận đã đọc và nắm vững tài liệu' (Fallback)"]
    ACT_FALLBACK_CONFIRM --> ACT_PASS_TOPIC["Đánh dấu Hoàn thành chủ đề"]
    
    DEC_FALLBACK_BANK -->|"≥ 5 câu hỏi chuẩn"| SCR_LP_03["SCR-LP-03: Màn hình Làm bài kiểm tra kiểm chứng (Mastery Test 5-10 câu tính giờ)"]
    SCR_LP_03 --> ACT_SUBMIT_TEST["Sinh viên nộp bài thi kiểm chứng"]
    ACT_SUBMIT_TEST --> SCR_LP_03_M1["SCR-LP-03-M1: Modal Kết quả kiểm chứng & Hướng dẫn ôn tập (Remediation)"]
    
    %% Đánh giá kết quả Mastery Learning (BR-LP-03)
    SCR_LP_03_M1 --> DEC_TEST_SCORE{"Điểm số bài test kiểm chứng đạt chuẩn (BR-LP-03)?"}
    
    DEC_TEST_SCORE -->|"Đạt (Điểm ≥ 70% / 7.0 điểm)"| ACT_PASS_TOPIC
    ACT_PASS_TOPIC --> ACT_UNLOCK_NEXT["Tích xanh Hoàn thành chủ đề & Mở khóa tuần học tiếp theo"]
    ACT_UNLOCK_NEXT --> DEC_IS_FINAL_TOPIC{"Đã hoàn thành chủ đề cuối cùng của môn học?"}
    DEC_IS_FINAL_TOPIC -->|"Đã hoàn thành hết"| END_GOAL_MET(["Kết thúc: Đạt mục tiêu môn học"])
    DEC_IS_FINAL_TOPIC -->|"Còn chủ đề tiếp theo"| SCR_LP_02
    
    DEC_TEST_SCORE -->|"Chưa đạt (Điểm < 70% / 7.0 điểm)"| ACT_FAIL_TOPIC["Khóa tuần học tiếp theo; Liệt kê câu sai + Trang slide cần đọc lại"]
    ACT_FAIL_TOPIC --> DEC_FAIL_COUNT{"Số lần trượt bài test của cùng một chủ đề?"}
    
    DEC_FAIL_COUNT -->|"Lần thứ 1 hoặc lần thứ 2"| ACT_RETRY_TEST["Hiển thị nút 'Làm lại bài kiểm tra' (bốc đề ngẫu nhiên mới)"]
    ACT_RETRY_TEST --> SCR_LP_02
    
    DEC_FAIL_COUNT -->|"Trượt liên tiếp ≥ 3 lần (BR-LP-05)"| FLAG_AT_RISK["Tự động gắn cờ đỏ 'Cần trợ giúp' (At-risk) gửi Giảng viên"]
    FLAG_AT_RISK --> MSG_REASSURE["Modal hiển thị thông báo trấn an: 'Đã báo Giảng viên phụ trách để trợ giúp bạn'"]
    MSG_REASSURE --> ACT_RETRY_TEST

    %% ==========================================
    %% TÁI CÂN BẰNG THÍCH ỨNG & TẠO LẠI LỘ TRÌNH
    %% ==========================================
    SCR_LP_02 --> DEC_DELAY_OR_UPDATE{"Phát hiện chậm tiến độ hoặc Giáo trình có bài mới (BR-LP-06)?"}
    
    DEC_DELAY_OR_UPDATE -->|"Chậm tiến độ thực tế / Cập nhật giáo trình"| BANNER_REBALANCE["Hiển thị Banner: Gợi ý 'Tái cân bằng lộ trình theo tiến độ thực tế'"]
    BANNER_REBALANCE --> ACT_CLICK_REBALANCE["Bấm 'Tái cân bằng lộ trình' (KHÔNG trừ quota 3 lần/kỳ)"]
    ACT_CLICK_REBALANCE --> ACT_AI_REBALANCE["AI giữ nguyên chủ đề đã đạt, phân bổ lại thời gian cho các chủ đề còn lại"]
    ACT_AI_REBALANCE --> TOAST_REBALANCE_OK["Hiển thị thông báo: 'Lộ trình đã điều chỉnh thích ứng thành công'"]
    TOAST_REBALANCE_OK --> SCR_LP_02
    
    %% Tạo lại lộ trình mới hoàn toàn
    SCR_LP_02 -->|"Sinh viên chủ động bấm 'Tạo lại lộ trình mới'"| MODAL_CONFIRM_RECREATE["SCR-LP-02-M1: Modal Xác nhận Tạo lại Lộ trình mới"]
    MODAL_CONFIRM_RECREATE -->|"Cảnh báo: Lộ trình cũ sẽ được lưu trữ; Bạn còn X/3 lượt"| DEC_CONFIRM_RECREATE{"Xác nhận tạo lại?"}
    
    DEC_CONFIRM_RECREATE -->|"Hủy bỏ"| SCR_LP_02
    DEC_CONFIRM_RECREATE -->|"Đồng ý tạo mới"| SCR_LP_01
    ACT_AI_GEN -->|"Tạo bản mới thành công (BR-LP-07)"| ACT_ARCHIVE_OLD["Chuyển lộ trình cũ sang trạng thái 'Đã lưu trữ (Archived)' & trừ 1 lượt hạn mức"]
    
    %% Xem lịch sử lưu trữ
    SCR_LP_02 -->|"Bấm 'Xem lịch sử lộ trình cũ'"| SCR_LP_05["SCR-LP-05: Drawer Lịch sử Lộ trình đã lưu trữ (Archived Pathways v1, v2)"]
    SCR_LP_05 --> SCR_LP_02

    %% ==========================================
    %% HÀNH TRÌNH GIẢNG VIÊN - GIÁM SÁT ĐÀO TẠO
    %% ==========================================
    DEC_ROLE -->|"Vai trò: Giảng viên"| SCR_LP_04["SCR-LP-04: Bảng điều khiển Giám sát Lộ trình của Lớp (Read-only)"]
    FLAG_AT_RISK -->|"Đồng bộ cờ cảnh báo"| SCR_LP_04
    
    SCR_LP_04 --> DEC_GV_VIEW{"Chế độ xem của Giảng viên?"}
    
    DEC_GV_VIEW -->|"Lọc danh sách sinh viên có cờ đỏ 'Cần trợ giúp'"| ACT_VIEW_AT_RISK["Xem danh sách học viên trượt test ≥ 3 lần kèm chủ đề bị kẹt"]
    ACT_VIEW_AT_RISK --> ACT_OFFLINE_INTERVENE["Giảng viên hẹn gặp / gửi tin nhắn hỗ trợ sư phạm cho sinh viên"]
    
    DEC_GV_VIEW -->|"Xem tỷ lệ hoàn thành (%) & Phổ điểm của lớp"| ACT_VIEW_STATS["Theo dõi tiến độ chung và danh sách sinh viên tự giác học tập"]
    
    DEC_GV_VIEW -->|"Xem Biểu đồ nhiệt (Heatmap) chủ đề yếu nhất lớp"| ACT_VIEW_HEATMAP["Nắm bắt các chương có tỷ lệ trượt cao nhất để bố trí giảng bù trên lớp"]
    
    ACT_OFFLINE_INTERVENE --> END_GV(["Kết thúc: Hỗ trợ can thiệp sư phạm kịp thời"])
    ACT_VIEW_STATS --> END_GV
    ACT_VIEW_HEATMAP --> END_GV
```

---

## 2. Danh mục màn hình dự kiến (Screen Inventory)

| Mã màn hình | Tên màn hình | Đối tượng sử dụng | Thiết bị tối ưu | Mục đích / Chức năng chính |
|---|---|---|---|---|
| **SCR-LP-01** | Thiết lập mục tiêu & Khởi tạo lộ trình học tập | Sinh viên | Desktop / Laptop / Mobile | **Cổng Prerequisite:** Chặn nếu chưa làm quiz trắc nghiệm nào kèm nút dẫn sang bài thi.<br/>**Form cấu hình:** Nhập điểm mục tiêu (5.0–10.0), thời hạn (1–16 tuần), số giờ học/tuần; hiển thị Feasibility Warning Alert nếu mục tiêu phi thực tế; kiểm tra quota (X/3).<br/>**Generating State:** Màn hình chờ AI xử lý RabbitMQ (~15s) kèm xử lý lỗi timeout `E-LP-04` và nút *"Thử lại"*. |
| **SCR-LP-02** | Bảng điều khiển Lộ trình học tập theo tuần (Timeline View) | Sinh viên | Desktop / Laptop / Tablet / Mobile | Giao diện Timeline/Accordion tuần; thẻ đọc slide bài giảng (chỉ rõ trang, click mở PDF); thẻ hỏi Trợ giảng AI; thẻ bài test kiểm chứng; banner cảnh báo chậm tiến độ kèm nút Tái cân bằng thích ứng (không trừ quota); banner cập nhật giáo trình; nút mở Drawer lịch sử lưu trữ. |
| **SCR-LP-02-M1** | Modal Xác nhận Tạo lại Lộ trình mới | Sinh viên | Desktop / Mobile (Modal) | Hiển thị cảnh báo: *"Bạn sắp tạo lại toàn bộ lộ trình mới. Lộ trình hiện tại sẽ được lưu trữ vào lịch sử. Bạn còn {X}/3 lượt tạo trong học kỳ này. Bạn có chắc chắn muốn tiếp tục?"* (Nếu quota = 0/3, vô hiệu hóa nút tạo mới kèm thông báo `E-LP-03`). |
| **SCR-LP-02-D1** | Drawer Trợ giảng AI môn học | Sinh viên | Desktop / Tablet / Mobile (Drawer phải) | Ngăn kéo trượt mở hộp thoại Trợ giảng ảo (`ai-tutor-rag`) với prompt câu hỏi gợi ý được điền sẵn, giúp sinh viên giải đáp trực tiếp mà không bị mất dấu vị trí học trên Timeline tuần. |
| **SCR-LP-03** | Làm bài kiểm tra kiểm chứng năng lực (Mastery Test) | Sinh viên | Desktop / Laptop / Tablet / Mobile | Làm bài kiểm tra trắc nghiệm ngắn 5–10 câu ngẫu nhiên tính giờ theo chủ đề tuần; nộp bài để tự động chấm điểm. |
| **SCR-LP-03-M1** | Modal Kết quả kiểm chứng & Hướng dẫn ôn tập (Remediation) | Sinh viên | Desktop / Mobile (Modal) | **Đạt ($\ge 70\%$ / $7.0/10$):** Chúc mừng nắm vững chủ đề, mở khóa tuần sau.<br/>**Chưa đạt ($< 70\%$):** Liệt kê danh sách câu sai kèm chỉ dẫn cụ thể các trang slide bài giảng cần đọc lại và nút *"Làm lại bài kiểm tra"*.<br/>**Trượt lần 3 (At-risk):** Tự động gắn cờ đỏ cho Giảng viên và hiển thị thông báo trấn an: *"Đã báo Giảng viên phụ trách để trợ giúp bạn"*. |
| **SCR-LP-04** | Bảng điều khiển Giám sát Lộ trình của Lớp | Giảng viên | Desktop ($\ge 1024$px) | **Quyền hạn Read-only:** Xem danh sách sinh viên kèm tiến độ hoàn thành (%), điểm các bài test; bộ lọc cờ đỏ *"Cần trợ giúp"* (trượt test $\ge 3$ lần); biểu đồ nhiệt (Heatmap) thống kê các chủ đề có tỷ lệ trượt cao nhất lớp (kèm empty state khi 0 học viên At-risk). |
| **SCR-LP-05** | Drawer Lịch sử Lộ trình đã lưu trữ (Archived Pathways) | Sinh viên | Desktop / Mobile (Drawer phải) | Danh sách các bản lộ trình cũ (`v1`, `v2`) kèm điểm mục tiêu và thời gian lưu trữ để đối chiếu lịch sử tiến trình học tập (kèm empty state khi sinh viên đang ở bản `v1` đầu tiên). |

---

## 3. Phân chia Flow chi tiết (Flow Grouping)

### 3.1 `flow-learning-path-onboarding` — Kiểm tra điều kiện, thiết lập mục tiêu & AI sinh lộ trình
* **Phạm vi màn hình:** `SCR-LP-01`.
* **Mục tiêu nghiệp vụ:** Xác thực dữ liệu chẩn đoán ban đầu của sinh viên, hỗ trợ thiết lập mục tiêu cá nhân thực tế, kiểm soát hạn mức tài nguyên AI (quota 3 lần/kỳ) và xử lý sinh lộ trình bất đồng bộ qua RabbitMQ an toàn.
* **Kịch bản bao phủ:**
  * *Happy path:* Đã có $\ge 1$ bài quiz trong môn $\rightarrow$ Nhập mục tiêu hợp lệ $\rightarrow$ Phân tích tính khả thi đạt chuẩn $\rightarrow$ Bấm tạo lộ trình $\rightarrow$ Màn hình chờ ~15s $\rightarrow$ Tạo thành công $\rightarrow$ Chuyển tiếp `SCR-LP-02`.
  * *Error path (Chưa đủ điều kiện):* Chưa làm bài kiểm tra nào $\rightarrow$ Prerequisite Gate chặn truy cập, báo lỗi `E-LP-01` kèm nút chuyển hướng đến bài kiểm tra.
  * *Error path (Hết quota):* Đã dùng hết 3 lượt tạo lại trong học kỳ $\rightarrow$ Báo lỗi `E-LP-03`, chặn submit.
  * *Error path (AI Timeout):* RabbitMQ retry quá 3 lần thất bại $\rightarrow$ Báo lỗi `E-LP-04` kèm nút *"Thử lại (Retry)"* để chạy lại job mà không mất thông tin đã nhập.
  * *Edge path (Mục tiêu phi thực tế):* Nhập mục tiêu quá cao trong thời gian quá ít $\rightarrow$ Hiển thị Alert cảnh báo tính khả thi, khuyến nghị tăng số giờ học.

### 3.2 `flow-learning-path-execution` — Học theo tuần, hỏi Trợ giảng AI, Mastery Test $\ge 70\%$ & Tái cân bằng
* **Phạm vi màn hình:** `SCR-LP-02`, `SCR-LP-02-M1`, `SCR-LP-02-D1`, `SCR-LP-03`, `SCR-LP-03-M1`, `SCR-LP-05`.
* **Mục tiêu nghiệp vụ:** Cung cấp không gian học tập có định hướng chi tiết; kiểm chứng năng lực nghiêm ngặt theo chuẩn Mastery Learning; hỗ trợ giải đáp trực tiếp với Trợ giảng AI; bảo vệ quota khi tái cân bằng thích ứng và lưu trữ lịch sử học tập.
* **Kịch bản bao phủ:**
  * *Happy path:* Đọc slide theo số trang $\rightarrow$ Mở Drawer hỏi Trợ giảng AI $\rightarrow$ Làm Mastery Test đạt $\ge 70\% \rightarrow$ Tích xanh Hoàn thành chủ đề $\rightarrow$ Mở khóa tuần tiếp theo.
  * *Negative path (Chưa đạt test):* Điểm test $< 70\% \rightarrow$ Khóa tuần tiếp theo, Modal `SCR-LP-03-M1` chỉ rõ các trang slide cần ôn lại $\rightarrow$ Bấm làm lại bài test (bốc đề mới).
  * *Edge path (Cờ At-risk lần 3):* Trượt bài test kiểm chứng 3 lần liên tiếp $\rightarrow$ Tự động gắn cờ đỏ *"Cần trợ giúp"* cho Giảng viên và hiển thị thông báo trấn an sinh viên.
  * *Edge path (Tái cân bằng thích ứng):* Chậm tiến độ hoặc giáo trình có bài mới $\rightarrow$ Bấm nút "Tái cân bằng lộ trình" $\rightarrow$ AI dàn trải lại bài học mà **không trừ quota 3 lần/kỳ**.
  * *Edge path (Tạo lại lộ trình mới):* Bấm "Tạo lại lộ trình mới" $\rightarrow$ Modal `SCR-LP-02-M1` cảnh báo tiêu hao quota (X/3) và lưu trữ bản hiện tại vào `SCR-LP-05` (Archived).
  * *Fallback path (Thiếu đề trắc nghiệm):* Ngân hàng đề có $< 5$ câu $\rightarrow$ Cho phép sinh viên tự xác nhận hoàn thành sau khi đã đọc tài liệu.

### 3.3 `flow-learning-path-monitoring` — Giảng viên giám sát tiến độ lớp & Phát hiện sinh viên At-risk
* **Phạm vi màn hình:** `SCR-LP-04`.
* **Mục tiêu nghiệp vụ:** Giúp giảng viên nắm bắt toàn cảnh mức độ tự học của lớp học ở chế độ Read-only; phát hiện sớm các sinh viên gặp khó khăn kiến thức để can thiệp sư phạm kịp thời trước kỳ thi; nhận biết các chủ đề có tỷ lệ trượt cao để bố trí giảng bù trên lớp.
* **Kịch bản bao phủ:**
  * *Happy path:* Giảng viên mở Dashboard $\rightarrow$ Xem tỷ lệ hoàn thành (%) của cả lớp và điểm bài kiểm chứng của từng sinh viên.
  * *Edge path (Xử lý At-risk):* Giảng viên lọc danh sách cờ đỏ *"Cần trợ giúp"* $\rightarrow$ Xem chi tiết các chủ đề sinh viên trượt $\ge 3$ lần $\rightarrow$ Hẹn gặp hoặc gửi tin nhắn phụ đạo offline.
  * *Edge path (Phân tích Heatmap):* Giảng viên xem biểu đồ nhiệt $\rightarrow$ Phát hiện Chương 2 có 45% sinh viên bị trượt test $\rightarrow$ Bố trí giảng bù trên lớp.

---

## 4. Bảng chuyển màn hình (Screen Navigation Matrix)

| Từ màn hình | Đến màn hình | Hành động kích hoạt (Trigger) | Điều kiện / Loại nhánh |
|---|---|---|---|
| Môn học | `SCR-LP-01` (Blocked) | Sinh viên chọn tab "Lộ trình học tập" | Chưa làm bài kiểm tra trắc nghiệm nào trong môn (Prerequisite Gate) |
| `SCR-LP-01` (Blocked) | Danh sách bài kiểm tra | Bấm "Đi đến danh sách bài kiểm tra" | Chuyển hướng làm bài kiểm tra chẩn đoán ban đầu (Happy Path) |
| Môn học | `SCR-LP-01` | Sinh viên chọn tab "Lộ trình học tập" | Đã có $\ge 1$ bài quiz & Còn quota tạo lại (Happy Path) |
| `SCR-LP-01` | `SCR-LP-01` (Generating) | Bấm "Tạo lộ trình học" | Mục tiêu hợp lệ $\rightarrow$ Đẩy job RabbitMQ ngầm (Happy Path) |
| `SCR-LP-01` (Generating) | `SCR-LP-01` | AI Worker retry quá 3 lần thất bại | Báo lỗi timeout `E-LP-04` kèm nút "Thử lại" (Negative Path) |
| `SCR-LP-01` (Generating) | `SCR-LP-02` | AI Service sinh lộ trình thành công | Lộ trình chuyển sang trạng thái `Đang thực hiện` (Happy Path) |
| `SCR-LP-02` | Tài liệu PDF | Bấm vào thẻ đọc tài liệu slide bài giảng | Mở trực tiếp tệp slide PDF tại trang chỉ định (Happy Path) |
| `SCR-LP-02` | `SCR-LP-02-D1` | Bấm vào câu hỏi gợi ý cho Trợ giảng AI | Mở ngăn kéo trượt Trợ giảng AI kèm prompt điền sẵn (Happy Path) |
| `SCR-LP-02` | `SCR-LP-03` | Bấm "Bắt đầu kiểm tra kiểm chứng" | Môn học có đủ $\ge 5$ câu hỏi trong ngân hàng đề (Happy Path) |
| `SCR-LP-03` | `SCR-LP-03-M1` | Bấm "Nộp bài" hoặc hết giờ làm bài | Hệ thống tự động chấm điểm bài test trắc nghiệm (Happy Path) |
| `SCR-LP-03-M1` | `SCR-LP-02` | Điểm bài test kiểm chứng $\ge 70\%$ | Đạt chuẩn Mastery Learning $\rightarrow$ Tích xanh & Mở tuần sau (Happy Path) |
| `SCR-LP-03-M1` | `SCR-LP-02` | Điểm bài test kiểm chứng $< 70\%$ | Chưa đạt $\rightarrow$ Khóa tuần sau & Hiển thị trang slide cần ôn lại (Negative Path) |
| `SCR-LP-03-M1` | `SCR-LP-04` | Sinh viên trượt bài test liên tiếp $\ge 3$ lần | Tự động gắn cờ đỏ "Cần trợ giúp" trên Dashboard Giảng viên (At-risk) |
| `SCR-LP-02` | `SCR-LP-02` | Bấm "Tái cân bằng lộ trình" tại Banner | Chậm tiến độ hoặc giáo trình mới $\rightarrow$ Không trừ quota (Edge Case) |
| `SCR-LP-02` | `SCR-LP-02-M1` | Bấm "Tạo lại lộ trình mới" | Mở Modal cảnh báo tiêu hao quota X/3 và lưu trữ bản cũ (Edge Case) |
| `SCR-LP-02-M1` | `SCR-LP-01` | Bấm "Xác nhận tạo mới" tại Modal | Mở form tạo mới (Chỉ chuyển bản cũ sang `Đã lưu trữ` tại `SCR-LP-05` sau khi AI sinh bản mới thành công) |
| `SCR-LP-02` | `SCR-LP-05` | Bấm "Xem lịch sử lộ trình cũ" | Mở Drawer danh sách các bản lộ trình `v1`, `v2` đã lưu trữ (Happy Path) |
| Menu Giảng viên | `SCR-LP-04` | Giảng viên chọn tab "Giám sát lộ trình lớp" | Xem báo cáo tiến độ và cờ hỗ trợ ở quyền Read-only (Happy Path) |

---

## 5. Ma trận bao phủ kịch bản (Scenario Coverage Matrix)

| Nhóm kịch bản | Trường hợp kiểm thử nghiệp vụ | Màn hình / Vị trí thể hiện | Kết quả mong đợi |
|---|---|---|---|
| **Happy Path** | Sinh viên đã có điểm quiz, thiết lập mục tiêu hợp lệ, AI sinh lộ trình tuần thành công. | `SCR-LP-01`, `SCR-LP-02` | Tạo lộ trình thành công trong $\le 15$s, hiển thị Timeline chia tuần rõ ràng. |
| **Happy Path** | Sinh viên đọc slide đúng trang, mở Drawer hỏi Trợ giảng AI mà không rời trang Timeline. | `SCR-LP-02`, `SCR-LP-02-D1` | Drawer trượt mở mượt mà, prompt điền sẵn, không làm mất vị trí học trên Timeline. |
| **Happy Path** | Sinh viên làm Mastery Test đạt điểm $\ge 70\%$ ($7.0/10$). | `SCR-LP-03`, `SCR-LP-03-M1` | Tích xanh Hoàn thành chủ đề, mở khóa tuần tiếp theo, cập nhật tiến độ môn học. |
| **Happy Path** | Giảng viên mở Dashboard xem tỷ lệ hoàn thành (%) và điểm kiểm chứng của cả lớp. | `SCR-LP-04` | Hiển thị đầy đủ danh sách sinh viên ở chế độ Read-only, không thể sửa lộ trình SV. |
| **Negative Path** | Sinh viên chưa từng làm bài kiểm tra trắc nghiệm nào trong môn học. | `SCR-LP-01` (Blocked) | Prerequisite Gate chặn truy cập, báo lỗi `E-LP-01` kèm nút dẫn tới bài kiểm tra. |
| **Negative Path** | Sinh viên đã dùng hết 3 lượt tạo lại lộ trình trong học kỳ. | `SCR-LP-01`, `SCR-LP-02-M1` | Vô hiệu hóa nút tạo mới, hiển thị thông báo lỗi `E-LP-03` hết lượt. |
| **Negative Path** | AI Service bị timeout hoặc lỗi kết nối sau 3 lần retry qua RabbitMQ. | `SCR-LP-01` (Generating) | Hiển thị thông báo lỗi `E-LP-04` kèm nút *"Thử lại"* để đẩy lại job. |
| **Negative Path** | Sinh viên làm Mastery Test chưa đạt chuẩn ($< 70\%$). | `SCR-LP-03`, `SCR-LP-03-M1` | Khóa tuần sau, chỉ rõ câu sai và trang slide cần đọc lại kèm nút làm lại bài test. |
| **Edge Case** | Sinh viên đặt mục tiêu phi thực tế (ví dụ: điểm 10.0 trong 1 tuần với 1h/tuần). | `SCR-LP-01` | Hiển thị Alert cảnh báo tính khả thi, khuyến nghị tăng số giờ học lên $\ge 8$h/tuần. |
| **Edge Case** | Sinh viên trượt bài test kiểm chứng của cùng một chủ đề liên tiếp $\ge 3$ lần. | `SCR-LP-03-M1`, `SCR-LP-04` | Tự động gắn cờ đỏ "Cần trợ giúp" gửi GV, hiển thị thông báo trấn an tâm lý cho SV. |
| **Edge Case** | Sinh viên chậm tiến độ hoặc môn học có bài giảng mới giữa kỳ. | `SCR-LP-02` | Hiển thị Banner gợi ý Tái cân bằng; bấm cập nhật **không bị trừ quota 3 lần/kỳ**. |
| **Edge Case** | Sinh viên xác nhận tạo lại lộ trình mới hoàn toàn. | `SCR-LP-02-M1`, `SCR-LP-05` | Modal cảnh báo trừ quota; lộ trình cũ chuyển sang Archived (`v1`, `v2`) trong Drawer. |
| **Edge Case** | Ngân hàng câu hỏi của môn học thiếu đề trắc nghiệm cho một chủ đề ($< 5$ câu). | `SCR-LP-02` | Hiển thị nút Fallback cho phép sinh viên tự xác nhận đã đọc và hiểu tài liệu. |
| **Edge Case** | Dashboard Giảng viên khi lớp không có sinh viên nào gặp khó khăn At-risk. | `SCR-LP-04` | Hiển thị Empty State tích cực: *"Tuyệt vời! Hiện không có sinh viên nào cần hỗ trợ"*. |

