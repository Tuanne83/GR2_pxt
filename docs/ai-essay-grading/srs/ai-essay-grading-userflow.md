---
type: srs-userflow
feature: ai-essay-grading
status: draft
stage: flow-approved
primary_device: desktop-1024
updated: 2026-11-09
links:
  - "docs/ai-essay-grading/ai-essay-grading-brd.md"
  - "docs/ai-essay-grading/brainstorms/cham-tu-luan-theo-barem.md"
  - "docs/_shared/project-profile.md"
  - "docs/project-overview/srs/project-overview-userflow.md"
---

# User Flow — Chấm Bài Tự Luận Theo Barem Điểm (Rubric-based Automated Essay Grading)

## 1. User Flow (tổng) — Mermaid Diagram

```mermaid
flowchart TD
    %% Khởi tạo luồng
    START(["Bắt đầu: Vào phân hệ Bài tập tự luận"]) --> DEC_ROLE{"Vai trò người dùng?"}

    %% ==========================================
    %% HÀNH TRÌNH GIẢNG VIÊN - THIẾT LẬP BAREM
    %% ==========================================
    DEC_ROLE -->|"Vai trò: Giảng viên"| SCR_EG_01["SCR-EG-01: Thiết lập đề bài & Cấu hình Barem điểm"]
    
    SCR_EG_01 --> DEC_GEN_RUBRIC{"Sử dụng AI gợi ý barem?"}
    DEC_GEN_RUBRIC -->|"Có: Nhập đề bài + Tóm tắt đáp án"| ACT_AI_SUGGEST["Bấm 'AI gợi ý tiêu chí barem'"]
    ACT_AI_SUGGEST --> ACT_AI_GEN["AI sinh 3-5 tiêu chí phân rã (mã C1.1, C1.2...)"]
    ACT_AI_GEN --> ACT_EDIT_RUBRIC["Giảng viên tinh chỉnh mô tả & điểm thành phần"]
    DEC_GEN_RUBRIC -->|"Không: Tự cấu hình tay"| ACT_EDIT_RUBRIC
    
    ACT_EDIT_RUBRIC --> DEC_VAL_RUBRIC{"Kiểm tra quy tắc Barem (BR-EG-01)?"}
    DEC_VAL_RUBRIC -->|"Lỗi: Tổng điểm ≠ 10.0 hoặc > 10 tiêu chí"| ERR_RUBRIC["Báo lỗi E-EG-01: Barem chưa hợp lệ, yêu cầu cân bằng điểm"]
    ERR_RUBRIC --> SCR_EG_01
    DEC_VAL_RUBRIC -->|"Hợp lệ: Đúng 10.0 điểm & ≤ 10 tiêu chí"| ACT_PUB_ASSIGN["Xuất bản bài tập tự luận cho lớp"]

    %% ==========================================
    %% HÀNH TRÌNH SINH VIÊN - LÀM & NỘP BÀI
    %% ==========================================
    DEC_ROLE -->|"Vai trò: Sinh viên"| SCR_EG_02["SCR-EG-02: Làm bài & Nộp bài tự luận"]
    
    SCR_EG_02 --> DEC_HAS_DRAFT{"Hệ thống phát hiện bản nháp Auto-save?"}
    DEC_HAS_DRAFT -->|"Có bản nháp lưu trong 30s"| BANNER_RESTORE["Hiển thị Banner: Phát hiện bản nháp tự lưu. Bấm 'Khôi phục'"]
    BANNER_RESTORE --> ACT_DO_WORK["Tiếp tục làm bài (Text/Markdown hoặc PDF số hóa hoặc Scan viết tay)"]
    DEC_HAS_DRAFT -->|"Không có"| ACT_DO_WORK
    
    ACT_DO_WORK --> DEC_SUBMIT_TIME{"Thời điểm nộp bài?"}
    DEC_SUBMIT_TIME -->|"Sau Hạn đóng (Close Date)"| ERR_CLOSE["Khóa nộp bài: Báo quá hạn đóng nộp bài (E-EG-03)"]
    
    DEC_SUBMIT_TIME -->|"Sau Deadline nhưng trước Hạn đóng"| ACT_SUBMIT_LATE["Nhận bài nộp: Gắn nhãn 'Nộp trễ'"]
    DEC_SUBMIT_TIME -->|"Đúng hạn (Trước Deadline)"| ACT_SUBMIT_ONTIME["Nhận bài nộp: Ghi nhận hợp lệ"]
    
    ACT_SUBMIT_LATE --> DEC_OVERWRITE{"Sinh viên đã có bản nộp trước đó?"}
    ACT_SUBMIT_ONTIME --> DEC_OVERWRITE
    
    DEC_OVERWRITE -->|"Có: Bấm 'Nộp lại bài'"| CONFIRM_OVERWRITE["Hộp thoại cảnh báo: Tệp mới sẽ ghi đè hoàn toàn bài cũ. Xác nhận?"]
    CONFIRM_OVERWRITE -->|"Hủy"| SCR_EG_02
    CONFIRM_OVERWRITE -->|"Đồng ý"| ACT_SAVE_SUBMISSION["Lưu bản nộp mới nhất vào CSDL / MinIO"]
    DEC_OVERWRITE -->|"Nộp lần đầu"| ACT_SAVE_SUBMISSION
    
    ACT_SAVE_SUBMISSION --> DEC_LOCK_TRIGGER{"Kích hoạt khóa bài nộp (BR-EG-02)?"}
    DEC_LOCK_TRIGGER -->|"Sinh viên bấm 'Xác nhận nộp để chấm'"| ACT_LOCK_SUBMIT["Khóa bài nộp: Chuyển trạng thái 'Đang chấm'"]
    DEC_LOCK_TRIGGER -->|"Chạm mốc Hạn đóng của bài tập"| ACT_LOCK_SUBMIT
    DEC_LOCK_TRIGGER -->|"Chưa nộp chính thức & Chưa đến Hạn đóng"| SCR_EG_02

    %% ==========================================
    %% XỬ LÝ NỀN BẤT ĐỒNG BỘ (RABBITMQ & AI)
    %% ==========================================
    ACT_LOCK_SUBMIT --> ACT_PUSH_QUEUE["Đẩy bài nộp vào RabbitMQ 'grading_queue'"]
    ACT_PUSH_QUEUE --> ACT_CHECK_PLAGIARISM{"Kiểm tra độ tương đồng nội bộ lớp (BR-EG-06)?"}
    ACT_CHECK_PLAGIARISM -->|"Tương đồng ≥ 80%"| FLAG_PLAGIARISM["Tự động gắn cờ đỏ 'Nghi vấn đạo văn ≥80%'"]
    ACT_CHECK_PLAGIARISM -->|"Tương đồng < 80%"| ACT_WORKER_PICK["AI Grading Worker nhận task từ Queue"]
    FLAG_PLAGIARISM --> ACT_WORKER_PICK
    
    ACT_WORKER_PICK --> DEC_HANDWRITING{"Loại bài nộp là Scan viết tay (Bản mở rộng)?"}
    DEC_HANDWRITING -->|"Có: Ảnh scan / PDF scan"| ACT_OCR["Chạy mô hình OCR bóc tách chữ viết tay tiếng Việt"]
    ACT_OCR --> DEC_OCR_CONF{"Độ tin cậy nhận diện OCR?"}
    DEC_OCR_CONF -->|"< 80% (Mờ / Xấu)"| FLAG_LOW_OCR["Gắn cờ cảnh báo 'OCR Low Confidence (<80%)'"]
    DEC_OCR_CONF -->|"≥ 80% (Rõ nét)"| ACT_AI_GRADE["AI đối chiếu Barem tiêu chí"]
    FLAG_LOW_OCR --> ACT_AI_GRADE
    DEC_HANDWRITING -->|"Không: Text / PDF số hóa"| ACT_AI_GRADE
    
    ACT_AI_GRADE --> DEC_AI_CALL{"Kết quả gọi AI Grading Service?"}
    DEC_AI_CALL -->|"Thất bại / Timeout (Retry < 3 lần)"| ACT_RETRY["RabbitMQ tự động retry với backoff tăng dần"]
    ACT_RETRY --> ACT_WORKER_PICK
    DEC_AI_CALL -->|"Thất bại liên tiếp 3 lần"| STATE_GRADE_ERR["Chuyển trạng thái 'Chấm lỗi'"]
    DEC_AI_CALL -->|"Thành công"| ACT_SAVE_EVIDENCE["Lưu JSON điểm từng tiêu chí + Bằng chứng trích dẫn + Nhận xét"]
    ACT_SAVE_EVIDENCE --> STATE_WAIT_REVIEW["Chuyển trạng thái 'Chờ GV duyệt'"]

    %% ==========================================
    %% HÀNH TRÌNH GIẢNG VIÊN - DUYỆT & CÔNG BỐ
    %% ==========================================
    ACT_PUB_ASSIGN --> SCR_EG_03["SCR-EG-03: Bảng điều khiển tiến độ chấm & Danh sách bài nộp của lớp"]
    STATE_GRADE_ERR --> SCR_EG_03
    STATE_WAIT_REVIEW --> SCR_EG_03
    
    SCR_EG_03 --> DEC_GV_ACTION{"Thao tác của Giảng viên trên SCR-EG-03?"}
    
    %% Xử lý bài chấm lỗi
    DEC_GV_ACTION -->|"Hàng có trạng thái 'Chấm lỗi'"| DEC_ERR_ACTION{"Xử lý bài lỗi?"}
    DEC_ERR_ACTION -->|"Bấm 'Chấm lại bằng AI'"| ACT_PUSH_QUEUE
    DEC_ERR_ACTION -->|"Bấm 'Chấm thủ công'"| SCR_EG_04_MANUAL["Mở SCR-EG-04: Barem để trống điểm, GV tự chấm tay"]
    
    %% Xử lý cờ đạo văn
    DEC_GV_ACTION -->|"Nhấp vào cờ 'Nghi vấn đạo văn ≥80%'"| MODAL_PLAG["SCR-EG-03-M2: Modal Đối chiếu Đạo văn (Side-by-side Text Comparison)"]
    MODAL_PLAG --> ACT_RESOLVE_PLAG["GV xem đoạn văn trùng lặp bôi đỏ: Ra quyết định xử lý hoặc giữ nguyên"]
    ACT_RESOLVE_PLAG --> SCR_EG_03
    
    %% Thẩm định bài nộp 2 cột
    DEC_GV_ACTION -->|"Chọn 1 bài nộp để thẩm định"| SCR_EG_04["SCR-EG-04: Không gian chấm bài 2 cột (Grading Workspace)"]
    SCR_EG_04 --> ACT_INSPECT_EVIDENCE["Cột trái: Đọc bài làm highlight bằng chứng (hoặc tab soi ảnh scan gốc)"]
    ACT_INSPECT_EVIDENCE --> ACT_OVERRIDE_SCORE["Cột phải: Xem điểm AI đề xuất, click sửa điểm hoặc thêm ghi chú"]
    ACT_OVERRIDE_SCORE --> ACT_SAVE_SINGLE["Bấm 'Lưu đánh giá bài này' (Trạng thái: Đã duyệt)"]
    ACT_SAVE_SINGLE --> SCR_EG_03
    
    %% Công bố hàng loạt
    DEC_GV_ACTION -->|"Bấm 'Duyệt tất cả & Công bố điểm'"| MODAL_PUB["SCR-EG-03-M1: Modal Phổ điểm & Xác nhận Công bố điểm"]
    MODAL_PUB --> DEC_CONFIRM_PUB{"Xác nhận công bố tại SCR-EG-03-M1?"}
    DEC_CONFIRM_PUB -->|"Hủy / Đóng modal"| SCR_EG_03
    DEC_CONFIRM_PUB -->|"Bấm 'Công bố các bài hợp lệ'"| ACT_DO_PUBLISH["Hệ thống công bố điểm bài hợp lệ; giữ lại bài Chấm lỗi để xử lý sau"]
    ACT_DO_PUBLISH --> STATE_PUBLISHED["Trạng thái toàn bộ bài hợp lệ: 'Đã công bố'"]

    %% ==========================================
    %% HÀNH TRÌNH SINH VIÊN - XEM ĐIỂM & PHÚC KHẢO
    %% ==========================================
    STATE_PUBLISHED -->|"Gửi thông báo in-app"| SCR_EG_05["SCR-EG-05: Xem kết quả điểm chi tiết & Bằng chứng trích dẫn"]
    
    SCR_EG_05 --> DEC_STUDENT_SATISFIED{"Sinh viên đồng ý với điểm số?"}
    DEC_STUDENT_SATISFIED -->|"Hài lòng / Chấp nhận kết quả"| END_SUCCESS(["Kết thúc: Hoàn thành đánh giá bài tập"])
    
    DEC_STUDENT_SATISFIED -->|"Không đồng ý: Muốn phúc khảo"| DEC_REGRADE_WINDOW{"Kiểm tra thời hạn phúc khảo (BR-EG-07)?"}
    DEC_REGRADE_WINDOW -->|"Quá 7 ngày kể từ khi công bố điểm"| ERR_REGRADE_EXP["Khóa phúc khảo: Báo hết thời hạn khiếu nại điểm"]
    
    DEC_REGRADE_WINDOW -->|"Trong thời hạn 7 ngày & chưa từng phúc khảo"| DRAWER_REGRADE["SCR-EG-06: Drawer Gửi đơn phúc khảo trực tuyến"]
    DRAWER_REGRADE --> ACT_FILL_REGRADE["Chọn tiêu chí khiếu nại + Nhập đoạn văn giải trình"]
    ACT_FILL_REGRADE --> DEC_VAL_REGRADE{"Kiểm tra độ dài giải trình?"}
    DEC_VAL_REGRADE -->|"< 20 ký tự hoặc > 1.000 ký tự"| ERR_REGRADE_VAL["Báo lỗi: Giải trình phải từ 20 đến 1.000 ký tự"]
    ERR_REGRADE_VAL --> DRAWER_REGRADE
    DEC_VAL_REGRADE -->|"Hợp lệ: 20-1.000 ký tự"| ACT_SEND_REGRADE["Bấm 'Gửi đơn phúc khảo'"]
    ACT_SEND_REGRADE --> STATE_REGRADING["Bài nộp chuyển sang trạng thái 'Đang phúc khảo'"]

    %% ==========================================
    %% GIẢNG VIÊN XỬ LÝ PHÚC KHẢO (REGRADE MODE)
    %% ==========================================
    STATE_REGRADING -->|"Gửi thông báo có đơn mới"| SCR_EG_04_REGRADE["SCR-EG-04: Grading Workspace (Chế độ Regrade Review Mode)"]
    SCR_EG_04_REGRADE --> ACT_READ_EXPLANATION["Cột trái: Đọc bài làm / Cột phải: Xem giải trình & Tiêu chí SV khiếu nại"]
    
    ACT_READ_EXPLANATION --> DEC_REGRADE_DECISION{"Quyết định của Giảng viên?"}
    
    DEC_REGRADE_DECISION -->|"Chấp nhận: Đồng ý nâng điểm"| ACT_UPDATE_SCORE["Sửa điểm tiêu chí khiếu nại (Hệ thống tự động bôi đỏ điểm mới)"]
    ACT_UPDATE_SCORE --> ACT_INPUT_REPLY["Nhập nội dung phản hồi giải thích (bắt buộc ≥ 10 ký tự)"]
    
    DEC_REGRADE_DECISION -->|"Từ chối: Giữ nguyên điểm cũ"| ACT_KEEP_SCORE["Giữ nguyên điểm số ban đầu"]
    ACT_KEEP_SCORE --> ACT_INPUT_REPLY
    
    ACT_INPUT_REPLY --> DEC_VAL_REPLY{"Kiểm tra phản hồi của GV?"}
    DEC_VAL_REPLY -->|"< 10 ký tự"| ERR_REPLY_LEN["Chặn lưu: Bắt buộc nhập phản hồi giải thích tối thiểu 10 ký tự"]
    ERR_REPLY_LEN --> SCR_EG_04_REGRADE
    
    DEC_VAL_REPLY -->|"≥ 10 ký tự"| ACT_FINISH_REGRADE["Bấm 'Hoàn tất phúc khảo'"]
    ACT_FINISH_REGRADE --> STATE_REPUBLISHED["Trạng thái: 'Đã công bố lại' (Điểm sửa được bôi đỏ trên GV & thông báo SV)"]
    STATE_REPUBLISHED --> END_SUCCESS
```

---

## 2. Danh mục màn hình dự kiến (Screen Inventory)

| Mã màn hình | Tên màn hình | Đối tượng sử dụng | Thiết bị tối ưu | Mục đích / Chức năng chính |
|---|---|---|---|---|
| **SCR-EG-01** | Thiết lập đề bài & Cấu hình Barem điểm | Giảng viên | Desktop ($\ge 1024$px) | Nhập đề bài, deadline, hạn đóng; tạo 1–10 tiêu chí barem phân cấp (mã `C1.1`, `C1.2`), tổng điểm bắt buộc bằng 10.0; hỗ trợ nút *"AI gợi ý tiêu chí barem"*. |
| **SCR-EG-02** | Làm bài & Nộp bài tự luận | Sinh viên | Desktop / Laptop / Tablet | Trình soạn thảo Text/Markdown trực tiếp, upload file PDF ($\le 20$MB) hoặc upload ảnh scan viết tay; hỗ trợ Auto-save định kỳ 30s kèm banner khôi phục; dialog cảnh báo ghi đè khi nộp lại. |
| **SCR-EG-03** | Bảng điều khiển tiến độ chấm & Danh sách bài nộp của lớp | Giảng viên | Desktop ($\ge 1024$px) | Xem tiến độ chấm realtime từ RabbitMQ; danh sách bài nộp phân loại theo trạng thái (`Chờ GV duyệt`, `Chấm lỗi`, `Đang phúc khảo`); lọc cờ cảnh báo đạo văn $\ge 80\%$; nút mở modal công bố điểm cả lớp. |
| **SCR-EG-03-M1** | Modal Phổ điểm & Xác nhận Công bố điểm | Giảng viên | Desktop (Modal) | Hiển thị biểu đồ phân phối phổ điểm (Min, Max, Avg); tự động lọc loại trừ các bài `Chấm lỗi` để lại chấm tay; cảnh báo danh sách bài nghi vấn đạo văn; xác nhận công bố điểm hàng loạt. |
| **SCR-EG-03-M2** | Modal Đối chiếu Nghi vấn Đạo văn | Giảng viên | Desktop (Modal rộng) | Hiển thị song song 2 bài nộp bị trùng lặp $\ge 80\%$ (Side-by-side Text Comparison), bôi đỏ các đoạn văn giống nhau và hiển thị tỷ lệ tương đồng cụ thể để giảng viên ra quyết định. |
| **SCR-EG-04** | Không gian chấm bài 2 cột (Grading Workspace) | Giảng viên | Desktop ($\ge 1024$px) | **Chế độ 1 (Chấm chuẩn):** Cột trái xem bài làm có highlight bằng chứng (hoặc tab soi ảnh scan gốc kèm cảnh báo OCR $<80\%$); Cột phải xem barem, điểm AI đề xuất, evidence, feedback, click sửa điểm trực tiếp.<br/>**Chế độ 2 (Regrade Review Mode):** Cột phải ghim Thẻ đơn phúc khảo của SV, cho phép sửa điểm (tự động bôi đỏ) và bắt buộc nhập phản hồi $\ge 10$ ký tự. |
| **SCR-EG-05** | Xem kết quả điểm chi tiết & Bằng chứng trích dẫn | Sinh viên | Desktop / Mobile / Tablet | Xem điểm tổng kết; bảng phân rã điểm từng tiêu chí barem kèm nhận xét và câu văn trích dẫn highlight; hiển thị điểm bôi đỏ nếu đã sửa qua phúc khảo; nút mở Drawer gửi phúc khảo. |
| **SCR-EG-06** | Drawer Gửi đơn phúc khảo trực tuyến | Sinh viên | Desktop (Drawer phải) / Mobile (Bottom Sheet) | Tích chọn tiêu chí muốn khiếu nại trong barem; nhập đoạn văn giải trình lý do (ràng buộc từ 20 đến 1.000 ký tự); đếm ngược thời hạn phúc khảo 7 ngày. |

---

## 3. Phân chia Flow chi tiết (Flow Grouping)

### 3.1 `flow-essay-rubric-config` — Thiết lập đề bài & AI sinh Barem tiêu chí
* **Phạm vi màn hình:** `SCR-EG-01`.
* **Mục tiêu nghiệp vụ:** Giúp giảng viên nhanh chóng khởi tạo đề bài tự luận và chuẩn hóa bảng barem điểm 10 theo tiêu chuẩn học vụ, giảm tải công sức viết tiêu chí thủ công nhờ AI.
* **Kịch bản bao phủ:**
  * *Happy path:* Nhập đề + đáp án tóm tắt $\rightarrow$ AI sinh 3–5 tiêu chí $\rightarrow$ Chỉnh sửa $\rightarrow$ Tổng điểm đúng 10.0 $\rightarrow$ Xuất bản.
  * *Error path:* Tổng điểm các tiêu chí con $\ne 10.0$ hoặc nhập $> 10$ tiêu chí $\rightarrow$ Báo lỗi `E-EG-01`, chặn nút xuất bản và hiển thị chênh lệch điểm cần bù/trừ.

### 3.2 `flow-essay-submission` — Sinh viên làm bài, Auto-save & Khóa bài nộp
* **Phạm vi màn hình:** `SCR-EG-02`.
* **Mục tiêu nghiệp vụ:** Cung cấp trải nghiệm làm bài an toàn, chống mất dữ liệu khi mất kết nối; hỗ trợ nộp đa dạng định dạng (Text/PDF/Scan viết tay) và khóa nộp đúng hạn.
* **Kịch bản bao phủ:**
  * *Happy path:* Làm bài $\rightarrow$ Auto-save 30s $\rightarrow$ Nộp bài đúng hạn $\rightarrow$ Bấm *"Xác nhận nộp để chấm"*.
  * *Edge path (Khôi phục nháp):* Mất kết nối/tắt trình duyệt $\rightarrow$ Mở lại thấy Banner thông báo nạp lại bản nháp tự lưu gần nhất.
  * *Edge path (Ghi đè bài cũ):* Nộp lại file mới trước hạn đóng $\rightarrow$ Bật Hộp thoại xác nhận phá hủy dữ liệu cũ $\rightarrow$ Ghi đè bản mới.
  * *Error path (Quá hạn):* Nộp bài sau Hạn đóng $\rightarrow$ Hệ thống khóa nút nộp, báo lỗi quá hạn.

### 3.3 `flow-essay-grading-review` — Quản lý RabbitMQ, Chấm 2 cột soi ảnh scan & Công bố điểm
* **Phạm vi màn hình:** `SCR-EG-03`, `SCR-EG-03-M1`, `SCR-EG-03-M2`, `SCR-EG-04`.
* **Mục tiêu nghiệp vụ:** Tự động hóa khâu chấm sơ bộ qua RabbitMQ; hỗ trợ giảng viên thẩm định trực quan trên giao diện 2 cột (có đối chiếu ảnh scan viết tay gốc); ngăn chặn rủi ro đạo văn và duyệt công bố điểm cả lớp một chạm an toàn.
* **Kịch bản bao phủ:**
  * *Happy path:* Theo dõi tiến độ RabbitMQ $\rightarrow$ Mở 1 vài bài ngẫu nhiên trên Workspace 2 cột để kiểm chứng $\rightarrow$ Bấm *"Duyệt tất cả"* $\rightarrow$ Kiểm tra phổ điểm trên Modal `SCR-EG-03-M1` $\rightarrow$ Xác nhận công bố điểm cả lớp.
  * *Negative path (AI Timeout):* Lỗi AI sau 3 lần retry $\rightarrow$ Trạng thái `Chấm lỗi` $\rightarrow$ Giảng viên có 2 tùy chọn: *"Chấm lại bằng AI"* hoặc *"Mở chấm thủ công"*.
  * *Edge path (Nghi vấn đạo văn $\ge 80\%$):* Cờ đỏ xuất hiện $\rightarrow$ Giảng viên bấm mở `SCR-EG-03-M2` để đối chiếu 2 bài làm song song trước khi quyết định.
  * *Edge path (OCR chữ xấu $<80\%$):* Tab bài làm gắn cờ vàng `OCR Low Confidence` $\rightarrow$ Giảng viên bật tab ảnh scan gốc, sử dụng công cụ zoom/xoay để đọc và ghi đè điểm.
  * *Edge path (Lọc bài lỗi khi công bố):* Giảng viên bấm công bố cả lớp $\rightarrow$ Modal `SCR-EG-03-M1` tự động lọc riêng các bài `Chấm lỗi` để lại, chỉ công bố các bài đã hoàn tất hợp lệ.

### 3.4 `flow-essay-regrade` — Tra cứu điểm minh chứng & Xử lý phúc khảo bôi đỏ điểm mới
* **Phạm vi màn hình:** `SCR-EG-05`, `SCR-EG-06`, `SCR-EG-04` (Regrade Review Mode).
* **Mục tiêu nghiệp vụ:** Minh bạch hóa kết quả học tập cho sinh viên thông qua bằng chứng trích dẫn; xử lý khiếu nại điểm văn minh, có căn cứ và lưu vết trực quan điểm số thay đổi.
* **Kịch bản bao phủ:**
  * *Happy path:* Sinh viên xem điểm và bằng chứng $\rightarrow$ Gửi đơn phúc khảo kèm giải trình 20–1.000 ký tự $\rightarrow$ Giảng viên mở Workspace 2 cột chế độ phúc khảo $\rightarrow$ Sửa điểm (tự động bôi đỏ) + Nhập phản hồi $\ge 10$ ký tự $\rightarrow$ Hoàn tất phúc khảo $\rightarrow$ Cập nhật điểm mới cho sinh viên.
  * *Negative path:* Giảng viên từ chối phúc khảo $\rightarrow$ Giữ nguyên điểm cũ + Bắt buộc nhập phản hồi giải thích $\ge 10$ ký tự $\rightarrow$ Hoàn tất phúc khảo.
  * *Error path:* Sinh viên nộp đơn quá 7 ngày $\rightarrow$ Nút phúc khảo bị vô hiệu hóa kèm thông báo quá hạn.

---

## 4. Bảng chuyển màn hình (Screen Navigation Matrix)

| Từ màn hình | Đến màn hình | Hành động kích hoạt (Trigger) | Điều kiện / Loại nhánh |
|---|---|---|---|
| `SCR-EG-01` | `SCR-EG-01` | Bấm "AI gợi ý tiêu chí barem" | Nhập đề bài và tóm tắt đáp án (Luồng phụ) |
| `SCR-EG-01` | `SCR-EG-03` | Bấm "Xuất bản bài tập" | Barem hợp lệ (tổng điểm = 10.0, $\le 10$ tiêu chí) (Happy Path) |
| `SCR-EG-02` | `SCR-EG-02` | Tải lại trang / Mất mạng vào lại | Phát hiện bản nháp Auto-save 30s $\rightarrow$ Bấm "Khôi phục" (Edge Case) |
| `SCR-EG-02` | `SCR-EG-02` | Tải tệp mới đè lên tệp cũ | Hiển thị Dialog cảnh báo ghi đè bài làm cũ (Edge Case) |
| `SCR-EG-02` | `SCR-EG-03` | Bấm "Xác nhận nộp để chấm" / Chạm Hạn đóng | Khóa bài nộp $\rightarrow$ Đẩy vào RabbitMQ `grading_queue` (Happy Path) |
| `SCR-EG-03` | `SCR-EG-04` | Nhấp chọn 1 sinh viên trong danh sách bài nộp | Bài nộp ở trạng thái `Chờ GV duyệt` (Happy Path) |
| `SCR-EG-03` | `SCR-EG-04` | Chọn "Chấm thủ công" tại hàng bị `Chấm lỗi` | Bài nộp bị lỗi AI quá 3 lần retry (Negative Path) |
| `SCR-EG-03` | `SCR-EG-03-M2` | Nhấp vào cờ đỏ "Nghi vấn đạo văn $\ge 80\%$" | Bài nộp có độ tương đồng văn bản $\ge 80\%$ (Edge Case) |
| `SCR-EG-03` | `SCR-EG-03-M1` | Bấm "Duyệt tất cả & Công bố điểm" | Lớp học có các bài đã chấm xong (Happy Path) |
| `SCR-EG-03-M1` | `SCR-EG-03` | Bấm "Công bố các bài hợp lệ" | Hệ thống công bố điểm các bài chuẩn, giữ lại bài lỗi (Edge Case) |
| `SCR-EG-04` | `SCR-EG-03` | Bấm "Lưu đánh giá bài này" | Giảng viên hoàn tất thẩm định 1 bài nộp (Happy Path) |
| `SCR-EG-03` | `SCR-EG-05` | Giảng viên bấm công bố điểm | Sinh viên nhận thông báo in-app và mở xem điểm (Happy Path) |
| `SCR-EG-05` | `SCR-EG-06` | Bấm "Gửi yêu cầu phúc khảo" | Trong thời hạn 7 ngày và chưa từng phúc khảo (Happy Path) |
| `SCR-EG-06` | `SCR-EG-05` | Bấm "Gửi đơn" | Giải trình hợp lệ từ 20 đến 1.000 ký tự (Happy Path) |
| `SCR-EG-05` | `SCR-EG-04` (Regrade) | Sinh viên gửi đơn phúc khảo thành công | Giảng viên nhận thông báo và mở xử lý phúc khảo (Happy Path) |
| `SCR-EG-04` (Regrade) | `SCR-EG-05` | Giảng viên bấm "Hoàn tất phúc khảo" | Phản hồi GV $\ge 10$ ký tự $\rightarrow$ Điểm sửa được bôi đỏ (Happy Path) |

---

## 5. Ma trận bao phủ kịch bản (Scenario Coverage Matrix)

| Nhóm kịch bản | Trường hợp kiểm thử nghiệp vụ | Màn hình / Vị trí thể hiện | Kết quả mong đợi |
|---|---|---|---|
| **Happy Path** | Giảng viên tạo đề, nhờ AI sinh barem, sửa điểm = 10.0 và xuất bản. | `SCR-EG-01` | Tạo đề bài thành công, sinh viên bắt đầu nộp bài được. |
| **Happy Path** | Sinh viên gõ bài luận Text/Markdown, nộp bài đúng hạn, bấm xác nhận chấm. | `SCR-EG-02` | Khóa bài làm, chuyển trạng thái `Đang chấm`, đẩy job vào RabbitMQ. |
| **Happy Path** | AI Worker bóc tách barem, chấm điểm, sinh câu văn trích dẫn bằng chứng và nhận xét. | `SCR-EG-03`, `SCR-EG-04` | Điểm số hiển thị đầy đủ trên giao diện 2 cột, câu văn được highlight theo màu tiêu chí. |
| **Happy Path** | Giảng viên xem phổ điểm trên modal và bấm công bố điểm cho cả lớp một lần. | `SCR-EG-03-M1` | 100% sinh viên có bài hợp lệ nhận thông báo xem điểm in-app. |
| **Happy Path** | Sinh viên gửi đơn phúc khảo giải trình 20–1.000 ký tự; Giảng viên nâng điểm và bôi đỏ điểm mới. | `SCR-EG-05`, `SCR-EG-06`, `SCR-EG-04` | Điểm mới cập nhật ngay lập tức, hiển thị bôi đỏ trên GV và gửi thông báo cho SV. |
| **Negative Path** | Barem điểm có tổng $\ne 10.0$ hoặc nhập $> 10$ tiêu chí con. | `SCR-EG-01` | Chặn lưu bài tập, hiển thị thông báo lỗi `E-EG-01`. |
| **Negative Path** | Sinh viên cố gắng nộp bài sau mốc Hạn đóng (Close Date). | `SCR-EG-02` | Chặn nộp bài, gán trạng thái `Không nộp bài` (nếu chưa có bản nộp trước). |
| **Negative Path** | AI Worker timeout hoặc lỗi gọi LLM quá 3 lần retry liên tiếp. | `SCR-EG-03` | Bài nộp chuyển sang trạng thái `Chấm lỗi`, hiển thị 2 nút *"Chấm lại"* và *"Chấm thủ công"*. |
| **Negative Path** | Sinh viên gửi phúc khảo khi đã quá thời hạn 7 ngày hoặc giải trình $< 20$ ký tự. | `SCR-EG-05`, `SCR-EG-06` | Vô hiệu hóa nút gửi hoặc hiển thị lỗi validation chặn gửi đơn. |
| **Negative Path** | Giảng viên xử lý phúc khảo nhưng để trống ô phản hồi giải thích ($< 10$ ký tự). | `SCR-EG-04` (Regrade) | Chặn bấm nút *"Hoàn tất phúc khảo"*, yêu cầu nhập giải thích cho sinh viên. |
| **Edge Case** | Sinh viên nộp đè bản làm mới trước Hạn đóng. | `SCR-EG-02` | Hiển thị Dialog cảnh báo phá hủy dữ liệu cũ; khi xác nhận mới ghi đè bản mới. |
| **Edge Case** | Mất mạng hoặc tắt trình duyệt khi đang làm bài dở. | `SCR-EG-02` | Banner khôi phục bản nháp tự lưu định kỳ 30s hiển thị khi mở lại trang. |
| **Edge Case** | Phát hiện 2 bài làm trong lớp có độ tương đồng ngữ nghĩa $\ge 80\%$. | `SCR-EG-03`, `SCR-EG-03-M2` | Gắn cờ đỏ cảnh báo; click cờ mở modal so khớp song song văn bản bôi đỏ câu trùng. |
| **Edge Case** | Bài thi viết tay có ảnh scan bị mờ, chữ xấu dẫn đến độ tin cậy OCR $< 80\%$. | `SCR-EG-04` | Cột trái gắn cờ vàng `OCR Low Confidence`, cung cấp công cụ zoom/xoay ảnh scan gốc. |
| **Edge Case** | Giảng viên bấm công bố điểm khi lớp còn bài bị `Chấm lỗi`. | `SCR-EG-03-M1` | Modal tự động bóc tách các bài lỗi để lại chấm tay, chỉ phát hành điểm cho bài hợp lệ. |

