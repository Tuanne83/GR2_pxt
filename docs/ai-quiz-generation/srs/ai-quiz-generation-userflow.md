---
type: srs-userflow
feature: ai-quiz-generation
status: draft
stage: flow-approved
primary_device: desktop-1024
updated: 2026-11-15
links:
  - "docs/ai-quiz-generation/ai-quiz-generation-brd.md"
  - "docs/ai-quiz-generation/brainstorms/sinh-trac-nghiem-tu-dong.md"
  - "docs/_shared/project-profile.md"
  - "docs/project-overview/srs/project-overview-userflow.md"
---

# User Flow — Tự Động Sinh Đề Trắc Nghiệm Bằng AI Từ Bài Giảng (Automated Quiz Generation from Lecture Documents)

## 1. User Flow (tổng) — Mermaid Diagram

```mermaid
flowchart TD
    %% Khởi tạo luồng
    START(["Bắt đầu: Vào phân hệ Khảo thí & Đề thi"]) --> DEC_ROLE{"Vai trò người dùng?"}
    DEC_ROLE -->|"Vai trò: Sinh viên (truy cập qua link bài thi đã xuất bản)"| STATE_PUBLISHED

    %% ==========================================
    %% HÀNH TRÌNH GIẢNG VIÊN - UPLOAD & CẤU HÌNH
    %% ==========================================
    DEC_ROLE -->|"Vai trò: Giảng viên"| SCR_QG_01["SCR-QG-01: Upload bài giảng & Cấu hình tham số sinh đề"]
    
    SCR_QG_01 --> ACT_UPLOAD["Kéo thả tệp bài giảng (PDF, DOCX, TXT)"]
    ACT_UPLOAD --> DEC_VAL_FILE{"Kiểm tra tệp tải lên (BR-QG-01)?"}
    
    DEC_VAL_FILE -->|"Dung lượng > 20MB hoặc sai định dạng"| ERR_FILE_SIZE["Báo lỗi E-QG-01: Tệp vượt quá 20MB hoặc sai định dạng"]
    ERR_FILE_SIZE --> SCR_QG_01
    
    DEC_VAL_FILE -->|"Tệp PDF scan thuần ảnh (không có text layer)"| ERR_SCAN_PDF["Báo lỗi E-QG-02: Tệp không có lớp văn bản số hóa"]
    ERR_SCAN_PDF --> SCR_QG_01
    
    DEC_VAL_FILE -->|"Tỷ lệ ký tự lỗi font mã hóa > 30%"| WARN_FONT["Cảnh báo E-QG-06: Tệp lỗi font mã hóa (>30% ký tự rác)"]
    WARN_FONT --> SCR_QG_01
    
    DEC_VAL_FILE -->|"Hợp lệ: Đọc được text layer"| ACT_PARSE_META["Hệ thống đếm tổng số trang & hiển thị thông tin tệp"]
    
    ACT_PARSE_META --> ACT_CONFIG_PARAMS["Thiết lập tham số: Số câu (1-50), Thang Bloom %, Khoảng trang, Ngôn ngữ, Ghi chú trọng tâm (tùy chọn)"]
    ACT_CONFIG_PARAMS --> DEC_VAL_PARAMS{"Kiểm tra quy tắc tham số (BR-QG-02)?"}
    
    DEC_VAL_PARAMS -->|"Tổng tỷ lệ % độ khó ≠ 100%"| ERR_RATIO["Báo lỗi E-QG-04: Tổng tỷ lệ độ khó phải bằng 100%"]
    ERR_RATIO --> ACT_CONFIG_PARAMS
    
    DEC_VAL_PARAMS -->|"Khoảng trang nhập sai giới hạn"| ERR_PAGE_RANGE["Báo lỗi E-QG-03: Khoảng trang không hợp lệ"]
    ERR_PAGE_RANGE --> ACT_CONFIG_PARAMS
    
    DEC_VAL_PARAMS -->|"Hợp lệ: Đúng 100% & Khoảng trang chuẩn"| ACT_SUBMIT_JOB["Bấm 'Bắt đầu sinh câu hỏi'"]
    ACT_SUBMIT_JOB --> TOAST_CONFIRM["Hiển thị Toast: 'Tác vụ đã tiếp nhận, đang xử lý ngầm'"]
    TOAST_CONFIRM --> SCR_QG_01_D1["SCR-QG-01-D1: Drawer Lịch sử & Tiến độ sinh đề ngầm"]

    %% ==========================================
    %% XỬ LÝ NỀN BẤT ĐỒNG BỘ (RABBITMQ & AI WORKER)
    %% ==========================================
    ACT_SUBMIT_JOB --> ACT_PUSH_QUEUE["Đẩy job vào RabbitMQ 'quiz_generation_queue'"]
    ACT_PUSH_QUEUE --> ACT_WORKER_EXEC["AI Content Worker bóc tách text & gọi LLM ép JSON Schema"]
    
    ACT_WORKER_EXEC --> DEC_AI_EXEC{"Kết quả sinh câu hỏi từ AI?"}
    
    DEC_AI_EXEC -->|"Lỗi / Timeout (Retry < 3 lần)"| ACT_RETRY_QUEUE["RabbitMQ tự động retry với backoff"]
    ACT_RETRY_QUEUE --> ACT_WORKER_EXEC
    
    DEC_AI_EXEC -->|"Thất bại liên tiếp 3 lần"| STATE_JOB_FAILED["Cập nhật trạng thái job: 'Lỗi sinh đề'"]
    STATE_JOB_FAILED -->|"Gửi in-app notification"| SCR_QG_01_D1
    
    SCR_QG_01_D1 --> DEC_HANDLE_FAILED{"Thao tác trên job lỗi tại Drawer?"}
    DEC_HANDLE_FAILED -->|"Bấm 'Thử lại (Retry)'"| ACT_PUSH_QUEUE
    DEC_HANDLE_FAILED -->|"Bấm 'Hủy / Đổi file khác'"| SCR_QG_01
    
    DEC_AI_EXEC -->|"Thành công"| STATE_JOB_SUCCESS["Cập nhật job: 'Chờ duyệt' (Lưu tạm danh sách câu hỏi JSON)"]
    STATE_JOB_SUCCESS -->|"Gửi in-app notification: 'Đã tạo xong N câu hỏi'"| ACT_OPEN_REVIEW["Giảng viên nhấp vào thông báo để duyệt"]

    %% ==========================================
    %% REVIEW EDITOR - THẨM ĐỊNH CÂU HỎI
    %% ==========================================
    ACT_OPEN_REVIEW --> DEC_CHECK_LOCK{"Kiểm tra Khóa độc quyền (BR-QG-07)?"}
    
    DEC_CHECK_LOCK -->|"Bộ câu hỏi đang bị Giảng viên khác mở sửa"| BANNER_READONLY["Hiển thị chế độ Chỉ xem (Read-only kèm tên người đang sửa)"]
    BANNER_READONLY --> SCR_QG_03["SCR-QG-03: Ngân hàng câu hỏi dùng chung cấp Bộ môn"]
    
    DEC_CHECK_LOCK -->|"Chưa ai mở HOẶC khóa cũ đã hết hạn (> 15p)"| ACT_ACQUIRE_LOCK["Cấp quyền sửa & Kích hoạt đếm ngược 15:00"]
    ACT_ACQUIRE_LOCK --> SCR_QG_02["SCR-QG-02: Trình duyệt & Chỉnh sửa câu hỏi (Review Editor)"]
    
    %% Các nhánh tương tác trên Review Editor
    SCR_QG_02 --> DEC_PARTIAL_GEN{"AI có sinh thiếu câu (do tài liệu ngắn)?"}
    DEC_PARTIAL_GEN -->|"Có (ví dụ: chỉ sinh được 12/50 câu)"| BANNER_PARTIAL["Hiển thị Banner: 'Ngữ cảnh chỉ đủ tạo 12 câu đạt chuẩn'"]
    BANNER_PARTIAL --> ACT_REVIEW_CARDS["Duyệt danh sách thẻ câu hỏi (Cards)"]
    DEC_PARTIAL_GEN -->|"Đủ số lượng yêu cầu"| ACT_REVIEW_CARDS
    
    ACT_REVIEW_CARDS --> DEC_EDITOR_ACTIONS{"Thao tác chỉnh sửa trên từng thẻ?"}
    DEC_EDITOR_ACTIONS -->|"Sửa nội dung câu hỏi / đáp án / giải thích"| ACT_EDIT_TEXT["Cập nhật trực tiếp trên ô nhập liệu"]
    DEC_EDITOR_ACTIONS -->|"Đổi đáp án đúng"| ACT_TOGGLE_CORRECT["Tích chọn lại checkbox/radio đáp án đúng"]
    DEC_EDITOR_ACTIONS -->|"Xóa câu hỏi không đạt"| ACT_DELETE_CARD["Bấm icon thùng rác để xóa câu"]
    DEC_EDITOR_ACTIONS -->|"Thêm câu hỏi mới"| ACT_ADD_MANUAL["Bấm '+ Thêm câu hỏi thủ công'"]
    DEC_EDITOR_ACTIONS -->|"Đổi thứ tự câu"| ACT_REORDER_CARD["Kéo-thả icon reorder để đổi vị trí câu trong danh sách"]
    DEC_EDITOR_ACTIONS -->|"Nhân bản câu hỏi"| ACT_DUPLICATE_CARD["Bấm icon duplicate, tạo bản sao ngay dưới câu gốc để sửa biến thể"]
    
    %% Xử lý cảnh báo trùng lặp
    ACT_REVIEW_CARDS --> DEC_DUPLICATE{"Phát hiện câu hỏi tương đồng ngữ nghĩa > 90%?"}
    DEC_DUPLICATE -->|"Có câu trùng lặp"| BADGE_DUPLICATE["Gắn badge vàng 'Trùng lặp > 90% với Ngân hàng đề'"]
    BADGE_DUPLICATE --> ACT_COMPARE_DUP["Bấm 'So sánh câu trùng': Chọn Ghi đè / Giữ cả hai / Xóa"]
    DEC_DUPLICATE -->|"Không trùng"| ACT_ASSIGN_TAGS["Gắn nhãn phân loại"]
    ACT_COMPARE_DUP --> ACT_ASSIGN_TAGS
    
    %% Xử lý đếm ngược khóa 15p
    SCR_QG_02 --> DEC_LOCK_TIMER{"Đồng hồ đếm ngược khóa đạt mốc 2:00?"}
    DEC_LOCK_TIMER -->|"Chưa đạt mốc 2:00"| SCR_QG_02
    DEC_LOCK_TIMER -->|"Còn 2 phút"| MODAL_EXTEND_LOCK["Modal cảnh báo: 'Khóa sắp hết hạn trong 2:00. Gia hạn thêm 15p?'"]
    MODAL_EXTEND_LOCK -->|"Bấm 'Gia hạn thêm 15 phút'"| ACT_ACQUIRE_LOCK
    MODAL_EXTEND_LOCK -->|"Không phản hồi / Hết 15 phút"| ACT_AUTO_SAVE_DRAFT["Tự động lưu nháp & Giải phóng khóa về Read-only"]
    ACT_AUTO_SAVE_DRAFT --> SCR_QG_03
    
    %% Thoát trang khi có thay đổi chưa lưu
    SCR_QG_02 -->|"Click Quay lại / Đóng tab khi có thay đổi dở dang"| MODAL_UNSAVED["Modal xác nhận: 'Bạn có thay đổi chưa lưu. Lưu nháp hay Hủy?'"]
    MODAL_UNSAVED -->|"Lưu nháp"| ACT_AUTO_SAVE_DRAFT
    MODAL_UNSAVED -->|"Hủy thay đổi"| SCR_QG_03
    
    %% Lưu vào Ngân hàng câu hỏi
    ACT_EDIT_TEXT --> ACT_ASSIGN_TAGS
    ACT_TOGGLE_CORRECT --> ACT_ASSIGN_TAGS
    ACT_DELETE_CARD --> ACT_ASSIGN_TAGS
    ACT_ADD_MANUAL --> ACT_ASSIGN_TAGS
    ACT_REORDER_CARD --> ACT_ASSIGN_TAGS
    ACT_DUPLICATE_CARD --> ACT_ASSIGN_TAGS
    
    ACT_ASSIGN_TAGS --> DEC_TARGET_PURPOSE{"Gắn nhãn mục đích sử dụng (BR-QG-06)?"}
    DEC_TARGET_PURPOSE -->|"Đánh giá quá trình (Quiz tuần)"| TAG_FORMATIVE["Gắn nhãn 'Quiz tuần (Quá trình)'"]
    DEC_TARGET_PURPOSE -->|"Đề thi chính thức (Giữa kỳ / Cuối kỳ)"| TAG_SUMMATIVE["Gắn nhãn 'Thi chính thức (Bảo mật)'"]
    
    TAG_FORMATIVE --> DEC_EMPTY_LIST{"Danh sách câu hỏi hợp lệ > 0 câu?"}
    TAG_SUMMATIVE --> DEC_EMPTY_LIST
    
    DEC_EMPTY_LIST -->|"Số câu = 0 (Đã xóa hết)"| ERR_EMPTY_QUIZ["Chặn lưu: Danh sách câu hỏi trống. Yêu cầu thêm câu"]
    ERR_EMPTY_QUIZ --> SCR_QG_02
    
    DEC_EMPTY_LIST -->|"Số câu ≥ 1 hợp lệ"| DEC_VAL_CORRECT_ANSWER{"Mọi câu hỏi đã có ít nhất 1 đáp án đúng (BR-QG-03)?"}
    DEC_VAL_CORRECT_ANSWER -->|"Còn câu chưa chọn đáp án đúng"| ERR_NO_CORRECT["Báo lỗi E-QG-07: Câu hỏi số {n} chưa chọn đáp án đúng"]
    ERR_NO_CORRECT --> SCR_QG_02
    
    DEC_VAL_CORRECT_ANSWER -->|"Tất cả câu hợp lệ"| ACT_SAVE_SHARED_POOL["Bấm 'Lưu vào Ngân hàng câu hỏi'"]
    ACT_SAVE_SHARED_POOL --> ACT_RELEASE_LOCK["Lưu vào Shared Pool bộ môn + Giải phóng khóa độc quyền"]
    ACT_RELEASE_LOCK --> SCR_QG_03
    
    SCR_QG_02 -->|"Bấm 'Lưu bản nháp' (thủ công, không thoát màn hình)"| ACT_SAVE_DRAFT_MANUAL["Lưu toàn bộ thay đổi hiện tại thành bản nháp, giữ nguyên khóa chỉnh sửa"]
    ACT_SAVE_DRAFT_MANUAL --> SCR_QG_02

    %% ==========================================
    %% TẠO ĐỀ & XUẤT BẢN SNAPSHOT ĐỘC LẬP
    %% ==========================================
    SCR_QG_03 --> ACT_FILTER_POOL["Lọc câu hỏi theo Chương, Mức độ khó và Mục đích sử dụng"]
    ACT_FILTER_POOL --> ACT_CREATE_ASSESSMENT["Bấm 'Tạo bài kiểm tra từ bộ lọc'"]
    ACT_CREATE_ASSESSMENT --> SCR_QG_04["SCR-QG-04: Thiết lập bài kiểm tra cho Lớp học"]
    
    SCR_QG_04 --> ACT_SET_SCHEDULE["Cài đặt: Tên bài thi, Thời gian làm bài (phút), Deadline, Close date"]
    ACT_SET_SCHEDULE --> ACT_CLICK_PUBLISH["Bấm 'Xuất bản bài thi cho lớp'"]
    
    ACT_CLICK_PUBLISH --> MODAL_SNAPSHOT["SCR-QG-04-M1: Modal Xác nhận Đóng băng Đề thi Snapshot (BR-QG-05)"]
    MODAL_SNAPSHOT -->|"Xác nhận xuất bản"| ACT_FREEZE_SNAPSHOT["Hệ thống sao chép toàn bộ câu hỏi vào bản ghi bài thi (Snapshot độc lập)"]
    ACT_FREEZE_SNAPSHOT --> STATE_PUBLISHED["Bài kiểm tra chuyển sang trạng thái 'Đã xuất bản cho lớp'"]

    %% ==========================================
    %% HÀNH TRÌNH SINH VIÊN - LÀM BÀI & XEM GIẢI THÍCH
    %% ==========================================
    STATE_PUBLISHED -->|"Đến thời gian mở đề"| SCR_QG_05A["SCR-QG-05A: Làm bài trắc nghiệm tính giờ (Focus Mode)"]
    
    SCR_QG_05A --> ACT_DO_QUIZ["Sinh viên trả lời câu hỏi, chuyển câu qua Palette, theo dõi đồng hồ đếm ngược"]
    ACT_DO_QUIZ --> DEC_SUBMIT_QUIZ{"Hành động nộp bài?"}
    DEC_SUBMIT_QUIZ -->|"Sinh viên bấm 'Nộp bài thi'"| CONFIRM_SUBMIT["Xác nhận nộp bài"]
    DEC_SUBMIT_QUIZ -->|"Hết thời gian làm bài (Đồng hồ 00:00)"| CONFIRM_SUBMIT
    
    CONFIRM_SUBMIT --> ACT_AUTO_GRADE["Hệ thống tự động chấm điểm trắc nghiệm"]
    ACT_AUTO_GRADE --> DEC_CHECK_SECURITY{"Kiểm tra mục đích đề thi theo quy tắc bảo mật (BR-QG-06)?"}
    
    DEC_CHECK_SECURITY -->|"Quiz tuần (Đánh giá quá trình)"| SCR_QG_05B_IMMEDIATE["SCR-QG-05B: Mở ngay điểm số, đáp án đúng và lời giải thích chi tiết"]
    
    DEC_CHECK_SECURITY -->|"Đề thi chính thức (Giữa kỳ / Cuối kỳ)"| ACT_HIDE_EXPLANATION["Chỉ hiển thị thông báo nộp thành công + Điểm tổng (nếu cho phép)"]
    ACT_HIDE_EXPLANATION --> DEC_CLOSE_DATE{"Đã chạm mốc Hạn đóng (Close Date) của cả lớp?"}
    DEC_CLOSE_DATE -->|"Chưa đến Close Date"| MASK_EXPLANATION["Khóa xem đáp án & giải thích (Chống lộ đề giữa các ca thi)"]
    MASK_EXPLANATION --> END_WAIT_CLOSE(["Kết thúc: Chờ tới Hạn đóng hoặc giảng viên đóng đề sớm để xem đáp án và giải thích"])
    DEC_CLOSE_DATE -->|"Đã qua Close Date"| SCR_QG_05B_LATER["SCR-QG-05B: Mở toàn bộ đáp án đúng & lời giải thích chi tiết cho sinh viên"]
    
    SCR_QG_05B_IMMEDIATE --> END_SUCCESS(["Kết thúc: Hoàn thành đánh giá trắc nghiệm"])
    SCR_QG_05B_LATER --> END_SUCCESS
```

---

## 2. Danh mục màn hình dự kiến (Screen Inventory)

| Mã màn hình | Tên màn hình | Đối tượng sử dụng | Thiết bị tối ưu | Mục đích / Chức năng chính |
|---|---|---|---|---|
| **SCR-QG-01** | Upload bài giảng & Cấu hình tham số sinh đề | Giảng viên | Desktop ($\ge 1024$px) | Kéo thả tài liệu bài giảng (.pdf, .docx, .txt $\le 20$MB); tự động xác thực text layer và đếm tổng số trang; thiết lập số câu (1–50), tỷ lệ phân bổ theo thang đo nhận thức Bloom (%Nhận biết, %Thông hiểu, %Vận dụng có nút Auto-balance tổng 100%), khoảng trang (trang X đến Y), ngôn ngữ, và ô ghi chú trọng tâm tùy chọn cho AI. |
| **SCR-QG-01-D1** | Drawer Lịch sử & Tiến độ sinh đề ngầm | Giảng viên | Desktop (Drawer phải) | Theo dõi danh sách các job sinh đề đang chạy ngầm qua RabbitMQ; hiển thị thông báo hoàn tất kèm nút *"Mở duyệt"*; hiển thị các job bị lỗi kèm lý do và nút *"Thử lại (Retry)"* (giữ nguyên cấu hình để đẩy lại queue). |
| **SCR-QG-02** | Trình duyệt & Chỉnh sửa câu hỏi (Review Editor) | Giảng viên | Desktop ($\ge 1024$px) | Kích hoạt khóa độc quyền 15p kèm đồng hồ đếm ngược; duyệt thẻ câu hỏi (Cards); chỉnh sửa câu chữ, tích chọn lại đáp án đúng (câu đơn/đa đáp án), sửa giải thích; banner cảnh báo sinh thiếu câu; cảnh báo câu hỏi trùng lặp $>90\%$ kèm nút so sánh; modal unsaved changes; gắn nhãn mục đích và lưu Shared Pool. |
| **SCR-QG-03** | Ngân hàng câu hỏi dùng chung cấp Bộ môn (Shared Pool) | Giảng viên | Desktop ($\ge 1024$px) | Kho lưu trữ câu hỏi tập trung của môn học; lọc theo Chương/Chủ đề, Mức độ khó và Mục đích sử dụng (Quiz tuần vs Thi chính thức); quản lý lịch sử phiên bản câu hỏi (`v1`, `v2`); nút bấm *"Tạo bài kiểm tra từ bộ lọc"*. |
| **SCR-QG-04** | Thiết lập bài kiểm tra cho Lớp học | Giảng viên | Desktop ($\ge 1024$px) | Bốc danh sách câu hỏi đã chọn từ ngân hàng đề; cài đặt tiêu đề bài thi, thời gian làm bài (phút), deadline và close date; kiểm tra ma trận đề thi trước khi phát hành cho lớp. |
| **SCR-QG-04-M1** | Modal Xác nhận Đóng băng Đề thi Snapshot | Giảng viên | Desktop (Modal) | Cảnh báo giảng viên: *"Đề thi sẽ được đóng băng snapshot độc lập cho lớp học, việc chỉnh sửa câu hỏi trong ngân hàng sau này sẽ không làm thay đổi bài thi này"*; nút xác nhận xuất bản. |
| **SCR-QG-05A** | Làm bài trắc nghiệm tính giờ (Quiz Taking Focus Mode) | Sinh viên | Desktop / Laptop / Tablet / Mobile | Giao diện làm bài tập trung: đồng hồ đếm ngược, danh sách câu hỏi và palette chuyển câu hỏi nhanh; lưu tự động lựa chọn của sinh viên; nút nộp bài thi (tự nộp khi hết giờ). |
| **SCR-QG-05B** | Kết quả kiểm tra & Lời giải thích chi tiết | Sinh viên | Desktop / Laptop / Tablet / Mobile | Hiển thị bảng điểm tổng kết (Scorecard), phân tích số câu đúng theo độ khó; hiển thị danh sách câu hỏi kèm đáp án đúng được highlight xanh và lời giải thích chi tiết (mở ngay với Quiz tuần, mở sau Close date với Đề thi chính thức). |

---

## 3. Phân chia Flow chi tiết (Flow Grouping)

### 3.1 `flow-quiz-generation-config` — Upload slide, kiểm tra text layer, auto-balance độ khó & đẩy RabbitMQ
* **Phạm vi màn hình:** `SCR-QG-01`, `SCR-QG-01-D1`.
* **Mục tiêu nghiệp vụ:** Tiếp nhận tài liệu bài giảng của giảng viên, kiểm duyệt chất lượng lớp văn bản số hóa, chuẩn hóa tham số cấu hình ma trận đề thi và đẩy tác vụ vào hàng đợi RabbitMQ xử lý ngầm, đảm bảo giao diện không bị treo.
* **Kịch bản bao phủ:**
  * *Happy path:* Kéo thả file PDF $\le 20$MB $\rightarrow$ Text layer hợp lệ $\rightarrow$ Tự động đếm trang $\rightarrow$ Thiết lập số câu & Auto-balance độ khó = 100% $\rightarrow$ Bấm sinh đề $\rightarrow$ Toast xác nhận $\rightarrow$ Mở Drawer theo dõi tiến độ ngầm.
  * *Error path (File rác/scan):* Upload file PDF scan thuần ảnh không có text layer hoặc dung lượng $> 20$MB $\rightarrow$ Chặn tải, báo lỗi `E-QG-01`, `E-QG-02`.
  * *Error path (Lỗi font):* Tỷ lệ ký tự lỗi mã hóa $> 30\% \rightarrow$ Báo lỗi `E-QG-06`, yêu cầu đổi sang Word hoặc kiểm tra lại file.
  * *Error path (AI Timeout & Retry):* Worker thất bại sau 3 lần retry $\rightarrow$ Trạng thái `Lỗi sinh đề` hiển thị trên Drawer $\rightarrow$ Giảng viên bấm nút *"Thử lại (Retry)"* để đẩy lại job mà không cần upload lại file.

### 3.2 `flow-quiz-review-editor` — Thẩm định câu hỏi, khóa độc quyền 15p, xử lý sinh thiếu câu & Lưu Shared Pool
* **Phạm vi màn hình:** `SCR-QG-02`, `SCR-QG-03`.
* **Mục tiêu nghiệp vụ:** Cung cấp không gian làm việc an toàn, chống xung đột ghi đè giữa các giảng viên; cho phép biên tập nhanh nội dung câu hỏi/đáp án/giải thích; phát hiện câu hỏi trùng lặp và gắn nhãn phân loại trước khi lưu vào ngân hàng chung của bộ môn.
* **Kịch bản bao phủ:**
  * *Happy path:* Nhận thông báo $\rightarrow$ Mở Review Editor $\rightarrow$ Hệ thống cấp khóa độc quyền 15 phút $\rightarrow$ Đọc duyệt câu hỏi $\rightarrow$ Chỉnh sửa câu chữ, đổi đáp án đúng $\rightarrow$ Gắn nhãn mục đích $\rightarrow$ Lưu vào Shared Pool $\rightarrow$ Giải phóng khóa.
  * *Edge path (Sinh thiếu câu):* Tài liệu ngắn chỉ đủ ngữ cảnh tạo 12/50 câu $\rightarrow$ Hiển thị banner cảnh báo sinh thiếu câu $\rightarrow$ Giảng viên chọn chấp nhận hoặc bổ sung câu hỏi thủ công.
  * *Edge path (Trùng lặp > 90%):* Thẻ câu hỏi gắn badge vàng trùng lặp $\rightarrow$ Bấm nút So sánh để chọn Ghi đè, Giữ cả hai hoặc Xóa.
  * *Edge path (Hết hạn khóa 15p):* Đếm ngược đạt mốc 2:00 $\rightarrow$ Modal cảnh báo gia hạn; nếu không phản hồi tự động lưu nháp và giải phóng khóa về Read-only.
  * *Negative path (Xung đột truy cập):* Giảng viên khác đang mở bộ câu hỏi $\rightarrow$ Chuyển sang chế độ Read-only banner.

### 3.3 `flow-quiz-publish-assessment` — Tạo đề thi từ ngân hàng đề, đóng băng Snapshot & Xuất bản cho lớp
* **Phạm vi màn hình:** `SCR-QG-03`, `SCR-QG-04`, `SCR-QG-04-M1`.
* **Mục tiêu nghiệp vụ:** Khai thác tối đa kho câu hỏi dùng chung của bộ môn để tạo đề kiểm tra cho từng lớp học; thực thi cơ chế đóng băng Snapshot độc lập để bảo toàn tính toàn vẹn dữ liệu khảo thí, chống sai lệch điểm số khi câu hỏi trong kho bị chỉnh sửa về sau.
* **Kịch bản bao phủ:**
  * *Happy path:* Vào Shared Pool $\rightarrow$ Lọc theo Chương/Độ khó $\rightarrow$ Bấm tạo bài kiểm tra $\rightarrow$ Cài đặt thời gian làm bài, deadline $\rightarrow$ Modal xác nhận đóng băng Snapshot `SCR-QG-04-M1` $\rightarrow$ Xuất bản bài thi cho lớp học.
  * *Edge path (Phiên bản Snapshot):* Câu hỏi trong ngân hàng sau này bị sửa/xóa $\rightarrow$ Tự động sinh version `v2`, bài thi đã xuất bản cho lớp học vẫn giữ nguyên version `v1` ban đầu.

### 3.4 `flow-student-quiz-taking` — Sinh viên làm bài kiểm tra tính giờ & Xem kết quả theo phân quyền bảo mật
* **Phạm vi màn hình:** `SCR-QG-05A`, `SCR-QG-05B`.
* **Mục tiêu nghiệp vụ:** Cung cấp giao diện làm bài tập trung cho sinh viên; tự động chấm điểm tức thì; đồng thời thực thi nghiêm ngặt chính sách bảo mật đề thi `BR-QG-06` nhằm ngăn chặn lộ đề thi chính thức giữa các ca thi.
* **Kịch bản bao phủ:**
  * *Happy path (Quiz tuần):* Vào bài thi `SCR-QG-05A` $\rightarrow$ Trả lời câu hỏi $\rightarrow$ Bấm nộp bài (hoặc tự nộp khi hết giờ) $\rightarrow$ Xem ngay điểm số, đáp án đúng và lời giải thích chi tiết trên `SCR-QG-05B`.
  * *Edge path (Đề thi chính thức):* Vào bài thi chính thức $\rightarrow$ Nộp bài $\rightarrow$ Hệ thống chỉ xác nhận nộp thành công; ẩn toàn bộ đáp án và lời giải thích $\rightarrow$ Khi chạm mốc Hạn đóng (Close Date) của cả lớp mới mở toàn bộ lời giải thích trên `SCR-QG-05B`.

---

## 4. Bảng chuyển màn hình (Screen Navigation Matrix)

| Từ màn hình | Đến màn hình | Hành động kích hoạt (Trigger) | Điều kiện / Loại nhánh |
|---|---|---|---|
| `SCR-QG-01` | `SCR-QG-01` | Tải tệp không hợp lệ | Dung lượng > 20MB, file scan thuần ảnh, lỗi font > 30% (Negative Path) |
| `SCR-QG-01` | `SCR-QG-01-D1` | Bấm "Bắt đầu sinh câu hỏi" | Tham số hợp lệ $\rightarrow$ Đẩy job vào RabbitMQ & Mở Drawer tiến độ (Happy Path) |
| `SCR-QG-01-D1` | `SCR-QG-01` | Bấm "Hủy / Đổi file khác" tại job lỗi | Job bị lỗi AI worker sau 3 lần retry (Error Recovery) |
| `SCR-QG-01-D1` | `SCR-QG-02` | Bấm vào job hoàn tất trong Drawer | Bộ câu hỏi ở trạng thái `Chờ duyệt` & Chưa ai khóa (Happy Path) |
| In-app Notice | `SCR-QG-02` | Nhấp vào thông báo "Đã tạo xong N câu hỏi" | Giảng viên sở hữu job mở duyệt câu hỏi (Happy Path) |
| `SCR-QG-02` | `SCR-QG-03` | Giảng viên khác mở bộ câu hỏi đang bị khóa | Hiển thị Banner Read-only kèm tên người đang sửa (Concurrency Conflict) |
| `SCR-QG-02` | `SCR-QG-02` | Đồng hồ đếm ngược đạt mốc 2:00 | Hiển thị Modal cảnh báo gia hạn khóa thêm 15 phút (Edge Case) |
| `SCR-QG-02` | `SCR-QG-03` | Hết 15 phút không phản hồi / Thoát trang | Tự động lưu nháp & Giải phóng khóa về Read-only (Edge Case) |
| `SCR-QG-02` | `SCR-QG-03` | Bấm "Lưu vào Ngân hàng câu hỏi" | Danh sách câu hỏi $\ge 1$ câu hợp lệ $\rightarrow$ Lưu Shared Pool (Happy Path) |
| `SCR-QG-03` | `SCR-QG-04` | Bấm "Tạo bài kiểm tra từ bộ lọc" | Đã chọn danh sách câu hỏi phù hợp từ ngân hàng đề (Happy Path) |
| `SCR-QG-04` | `SCR-QG-04-M1` | Bấm "Xuất bản bài thi cho lớp" | Cài đặt thời gian làm bài, deadline hợp lệ (Happy Path) |
| `SCR-QG-04-M1` | Danh sách bài thi | Bấm "Xác nhận xuất bản" | Đóng băng Snapshot đề thi độc lập cho lớp học (Happy Path) |
| Danh sách bài thi | `SCR-QG-05A` | Sinh viên bấm "Bắt đầu làm bài" | Trong thời gian mở đề thi (Happy Path) |
| `SCR-QG-05A` | `SCR-QG-05B` | Bấm "Nộp bài" hoặc hết giờ làm bài | Đề thi loại Quiz tuần (Đánh giá quá trình) $\rightarrow$ Mở ngay giải thích (Happy Path) |
| `SCR-QG-05A` | Màn hình xác nhận | Bấm "Nộp bài" hoặc hết giờ làm bài | Đề thi chính thức (Giữa kỳ/Cuối kỳ) $\rightarrow$ Ẩn giải thích chờ Close Date (Security Rule) |
| Màn hình xác nhận | `SCR-QG-05B` | Hệ thống chạm mốc Hạn đóng (Close Date) | Mở toàn bộ đáp án đúng & lời giải thích chi tiết cho sinh viên (Happy Path) |

---

## 5. Ma trận bao phủ kịch bản (Scenario Coverage Matrix)

| Nhóm kịch bản | Trường hợp kiểm thử nghiệp vụ | Màn hình / Vị trí thể hiện | Kết quả mong đợi |
|---|---|---|---|
| **Happy Path** | Giảng viên upload slide PDF số hóa, auto-balance độ khó, sinh đề qua RabbitMQ ngầm. | `SCR-QG-01`, `SCR-QG-01-D1` | Job đẩy vào queue thành công, giảng viên đóng tab làm việc khác mà không mất dữ liệu. |
| **Happy Path** | Giảng viên duyệt thẻ câu hỏi trên Review Editor, sửa câu chữ, đổi đáp án, lưu ngân hàng. | `SCR-QG-02`, `SCR-QG-03` | Bộ câu hỏi lưu vào Shared Pool bộ môn, gắn nhãn đầy đủ, giải phóng khóa chỉnh sửa. |
| **Happy Path** | Giảng viên bốc câu hỏi từ ngân hàng tạo bài kiểm tra, xuất bản đề thi snapshot cho lớp. | `SCR-QG-03`, `SCR-QG-04`, `SCR-QG-04-M1` | Bài thi đóng băng snapshot độc lập, sinh viên trong lớp nhận thông báo thi. |
| **Happy Path** | Sinh viên làm Quiz tuần, nộp bài tính giờ, xem ngay điểm số và lời giải thích chi tiết. | `SCR-QG-05A`, `SCR-QG-05B` | Tự động chấm điểm trắc nghiệm, hiển thị đáp án đúng highlight xanh kèm giải thích. |
| **Negative Path** | Giảng viên upload tệp PDF scan thuần ảnh (không có text layer) hoặc file $> 20$MB. | `SCR-QG-01` | Chặn upload, hiển thị thông báo lỗi `E-QG-01`, `E-QG-02`. |
| **Negative Path** | Tệp tải lên bị lỗi font mã hóa (ký tự rác $> 30\%$). | `SCR-QG-01` | Cảnh báo lỗi font `E-QG-06`, yêu cầu kiểm tra lại tài liệu gốc. |
| **Negative Path** | AI Worker timeout hoặc lỗi gọi LLM quá 3 lần retry liên tiếp. | `SCR-QG-01-D1` | Cập nhật trạng thái `Lỗi sinh đề`, hiển thị nút *"Thử lại (Retry)"* để chạy lại job. |
| **Negative Path** | Giảng viên khác cố gắng truy cập bộ câu hỏi đang bị khóa chỉnh sửa độc quyền. | `SCR-QG-02` | Chặn chỉnh sửa, hiển thị Banner Read-only kèm tên người đang thao tác. |
| **Negative Path** | Giảng viên xóa hết toàn bộ câu hỏi (0 câu) rồi bấm Lưu vào ngân hàng đề. | `SCR-QG-02` | Chặn lưu, hiển thị Empty State và yêu cầu thêm câu hỏi thủ công. |
| **Edge Case** | Tài liệu ngắn chỉ đủ ngữ cảnh sinh 12/50 câu hỏi đạt chuẩn. | `SCR-QG-02` | Hiển thị Banner cảnh báo sinh thiếu câu, cho phép duyệt 12 câu hoặc thêm câu thủ công. |
| **Edge Case** | Phát hiện câu hỏi AI vừa sinh trùng lặp ngữ nghĩa $> 90\%$ với câu có sẵn trong kho. | `SCR-QG-02` | Gắn badge vàng cảnh báo trùng lặp, mở giao diện so sánh chọn ghi đè hoặc giữ cả hai. |
| **Edge Case** | Giảng viên không thao tác khi đồng hồ khóa đếm ngược về mốc 2:00 và 00:00, hoặc chủ động đóng tab/quay lại khi có thay đổi chưa lưu. | `SCR-QG-02` | Bật modal cảnh báo gia hạn (hoặc modal xác nhận thoát); hệ thống tự động lưu nháp toàn bộ thay đổi và giải phóng khóa — **không mất dữ liệu đã chỉnh sửa**. |
| **Negative Path** | Giảng viên bấm Lưu khi còn câu hỏi chưa chọn đáp án đúng (BR-QG-03). | `SCR-QG-02` | Chặn lưu, báo lỗi `E-QG-07` kèm số thứ tự câu hỏi vi phạm. |
| **Edge Case** | Câu hỏi trong Ngân hàng đề bị sửa đổi sau khi bài thi đã được xuất bản cho lớp học. | `SCR-QG-03`, `SCR-QG-04` | Ngân hàng đề sinh phiên bản `v2`, bài thi của lớp vẫn giữ nguyên snapshot `v1` (Snapshot integrity). |
| **Edge Case** | Sinh viên nộp bài thi chính thức (Giữa kỳ / Cuối kỳ) sớm trong phòng thi. | `SCR-QG-05A`, `SCR-QG-05B` | Hệ thống ẩn toàn bộ đáp án và giải thích chi tiết cho đến mốc Close Date để chống lộ đề thi. |

