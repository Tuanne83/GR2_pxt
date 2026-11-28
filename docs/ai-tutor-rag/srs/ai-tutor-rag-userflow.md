---
type: srs-userflow
feature: ai-tutor-rag
status: draft
stage: flow-approved
updated: 2026-11-09
links:
  - "docs/ai-tutor-rag/ai-tutor-rag-brd.md"
  - "docs/ai-tutor-rag/brainstorms/tro-giang-ao-rag.md"
  - "docs/_shared/project-profile.md"
  - "docs/project-overview/srs/project-overview-userflow.md"
---

# User Flow — Trợ Giảng Ảo Hỏi Đáp Tài Liệu Môn Học (RAG-based Virtual Teaching Assistant)

## 1. User Flow (tổng) — Mermaid Diagram

```mermaid
flowchart TD
    %% Khởi tạo
    START(["Bắt đầu: Vào mục Trợ giảng ảo môn học"]) --> DEC_ROLE{"Vai trò người dùng?"}

    %% ==========================================
    %% HÀNH TRÌNH SINH VIÊN (STUDENT JOURNEY)
    %% ==========================================
    DEC_ROLE -->|"Vai trò: Sinh viên"| SCR_TR_01["SCR-TR-01: Không gian Chat Trợ giảng (Multi-session)"]
    
    %% Quản lý phiên chat (Sidebar)
    SCR_TR_01 -->|"Thao tác Sidebar phiên"| DEC_SESSION_OP{"Hành động trên phiên chat?"}
    DEC_SESSION_OP -->|"Bấm nút '+'"| ACT_NEW_SESSION["Tạo phiên trò chuyện mới"]
    ACT_NEW_SESSION --> SCR_TR_01
    DEC_SESSION_OP -->|"Menu 3 chấm: Đổi tên"| ACT_RENAME_SESSION["Đổi tên chủ đề phiên chat"]
    ACT_RENAME_SESSION --> SCR_TR_01
    DEC_SESSION_OP -->|"Menu 3 chấm: Xóa"| ACT_SOFT_DELETE["Xóa mềm trên giao diện & Lưu câu hỏi ẩn danh"]
    ACT_SOFT_DELETE --> SCR_TR_01

    %% Luồng gửi câu hỏi
    SCR_TR_01 -->|"Nhập câu hỏi vào khung chat"| DEC_CHECK_LEN{"Kiểm tra độ dài ký tự?"}
    DEC_CHECK_LEN -->|"Vượt quá 1.000 ký tự"| ACT_ERR_LEN["Cảnh báo đỏ, vô hiệu hóa nút gửi (Disable)"]
    ACT_ERR_LEN --> SCR_TR_01
    DEC_CHECK_LEN -->|"Hợp lệ: 5 đến 1.000 ký tự"| DEC_CHECK_QUOTA{"Kiểm tra Quota ngày?"}
    
    DEC_CHECK_QUOTA -->|"Đã hết 50 câu/ngày"| ACT_ERR_QUOTA["Modal thông báo hết lượt, đếm ngược đến 00:00"]
    ACT_ERR_QUOTA --> SCR_TR_01
    DEC_CHECK_QUOTA -->|"Còn lượt hỏi trong ngày"| ACT_SUBMIT_QUERY["Gửi request SSE streaming, trừ 1 lượt Quota"]

    %% Xử lý RAG Pipeline — cổng chặn ngoài-phạm-vi hai tầng (BR-04 của MD.TGAR,
    %% KHÔNG còn một ngưỡng cosine cố định — xem Ghi chú đo thật ở BR-04)
    ACT_SUBMIT_QUERY --> DEC_PINNED{"Khớp câu trả lời mẫu của Giảng viên (Pinned FAQ >= 0.80)?"}
    DEC_PINNED -->|"Có câu trả lời ghim"| ACT_RETURN_PINNED["Trả về nguyên văn câu trả lời mẫu của GV kèm nhãn 'Đã phê duyệt'"]
    ACT_RETURN_PINNED --> ACT_STREAM_VIEW

    DEC_PINNED -->|"Không khớp ghim FAQ"| ACT_VECTOR_SEARCH["Tìm kiếm Top 3-5 đoạn trích trong kho tri thức lớp"]
    ACT_VECTOR_SEARCH --> DEC_COSINE{"Tầng 1: đạt ngưỡng lọc thô hiệu chỉnh theo mô hình nhúng?"}

    %% Rẽ nhánh 1: Lọc thô loại ngay
    DEC_COSINE -->|"Không đạt ngưỡng lọc thô"| ACT_OUT_OF_SCOPE["Từ chối lịch sự bằng mẫu chuẩn ngoài giáo trình"]
    ACT_OUT_OF_SCOPE --> ACT_REFUND_QUOTA["Hoàn trả 1 lượt Quota & Hiển thị thông báo"]
    ACT_REFUND_QUOTA --> SCR_TR_01

    %% Rẽ nhánh 2: Qua lọc thô, còn phải qua Tầng 2 (chốt chặn chính)
    DEC_COSINE -->|"Đạt ngưỡng lọc thô"| DEC_GROUNDED{"Tầng 2: mô hình sinh xác nhận đoạn trích có chứa căn cứ?"}
    DEC_GROUNDED -->|"Không có căn cứ"| ACT_OUT_OF_SCOPE
    DEC_GROUNDED -->|"Có căn cứ"| DEC_INTENT{"Phân loại mục đích câu hỏi?"}
    
    %% Nhánh Socratic vs Trực tiếp
    DEC_INTENT -->|"Hỏi giải hộ bài tập / xin code"| ACT_MODE_SOCRATIC["Kích hoạt Socratic mode: AI hỏi gợi mở từng bước, không cho đáp án"]
    DEC_INTENT -->|"Hỏi lý thuyết / khái niệm"| ACT_MODE_DIRECT["Trả lời trực tiếp, súc tích kèm thẻ trích dẫn [Slide X, trang Y]"]
    
    ACT_MODE_SOCRATIC --> ACT_STREAM_VIEW["Stream dữ liệu thời gian thực về khung chat (SSE)"]
    ACT_MODE_DIRECT --> ACT_STREAM_VIEW

    %% Tương tác sau phản hồi
    ACT_STREAM_VIEW --> DEC_INTERACTION{"Thao tác tiếp theo của sinh viên?"}
    
    %% Nhánh Đánh giá Thumbs Up/Down
    DEC_INTERACTION -->|"Bấm Thumbs Up"| ACT_THUMBS_UP["Ghi nhận đánh giá hữu ích cho hệ thống"]
    ACT_THUMBS_UP --> SCR_TR_01
    DEC_INTERACTION -->|"Bấm Thumbs Down"| ACT_THUMBS_DOWN["Mở Popover chọn lý do: Sai trang / Khó hiểu / Chưa đủ"]
    ACT_THUMBS_DOWN --> SCR_TR_01
    
    %% Nhánh Trích dẫn PDF 2 cột
    DEC_INTERACTION -->|"Click thẻ trích dẫn [Slide X, trang Y]"| SCR_TR_02["SCR-TR-02: Mở Panel PDF Viewer bên phải (chiếm 45%)"]
    SCR_TR_02 --> ACT_SCROLL_PAGE["Tự động cuộn đến trang Y và highlight đoạn văn liên quan"]
    ACT_SCROLL_PAGE --> DEC_PDF_OP{"Thao tác trên PDF Viewer?"}
    DEC_PDF_OP -->|"Bấm 'Hỏi thêm về trang này'"| ACT_PROMPT_PAGE["Tự điền prompt mẫu vào ô chat của SCR-TR-01"]
    ACT_PROMPT_PAGE --> SCR_TR_01
    DEC_PDF_OP -->|"Bấm nút Đóng 'X'"| ACT_CLOSE_PDF["Đóng panel, mở rộng khung chat SCR-TR-01 toàn màn hình"]
    ACT_CLOSE_PDF --> SCR_TR_01

    %% ==========================================
    %% HÀNH TRÌNH GIẢNG VIÊN (INSTRUCTOR JOURNEY)
    %% ==========================================
    DEC_ROLE -->|"Vai trò: Giảng viên"| DEC_GV_CHOICE{"Chọn phân hệ quản trị?"}

    %% Quản lý Kho tri thức Lớp học
    DEC_GV_CHOICE -->|"Quản lý Kho tri thức"| SCR_TR_03["SCR-TR-03: Quản lý Kho tri thức Lớp học"]
    SCR_TR_03 -->|"Bấm 'Tải tài liệu mới'"| ACT_UPLOAD_PDF["Upload file PDF bài giảng <= 50MB"]
    ACT_UPLOAD_PDF --> DEC_CHECK_PDF{"Kiểm tra lớp văn bản số (Text layer)?"}
    DEC_CHECK_PDF -->|"Tệp scan thuần ảnh (không có text)"| ACT_ERR_SCAN["Báo lỗi E-TR-04: Yêu cầu upload file có văn bản số"]
    ACT_ERR_SCAN --> SCR_TR_03
    DEC_CHECK_PDF -->|"Tệp PDF văn bản hợp lệ"| ACT_START_INGEST["Tách chunk 300-500 từ, sinh embeddings lưu Qdrant lớp"]
    ACT_START_INGEST -->|"Hoàn tất bóc tách"| ACT_READY_STATUS["Chuyển trạng thái tài liệu: 'Đã sẵn sàng'"]
    ACT_READY_STATUS --> SCR_TR_03

    %% Dashboard Thống kê & Ghim FAQ
    DEC_GV_CHOICE -->|"Xem Báo cáo Thống kê"| SCR_TR_04["SCR-TR-04: Dashboard Thống kê & Ghim FAQ"]
    SCR_TR_04 -->|"Xem Top 5 chủ đề & Xu hướng"| ACT_VIEW_ANALYTICS["Nắm bắt lỗ hổng kiến thức của lớp (Ẩn danh 100%)"]
    SCR_TR_04 -->|"Xem danh mục thắc mắc phổ biến"| ACT_CHOOSE_TOPIC["Chọn câu hỏi phổ biến và bấm 'Ghim câu trả lời'"]
    ACT_CHOOSE_TOPIC --> ACT_INPUT_FAQ["Soạn nội dung câu trả lời chuẩn chính thức của GV"]
    ACT_INPUT_FAQ --> ACT_SAVE_FAQ["Lưu Pinned FAQ: AI ưu tiên trả lời khi sinh viên hỏi trúng chủ đề"]
    ACT_SAVE_FAQ --> SCR_TR_04
```

---

## 2. Danh sách Màn hình (Screen Inventory)

| Mã màn hình | Tên màn hình | Vai trò | Mục đích & Thành phần giao diện chi tiết | Các trạng thái màn hình (States) |
|---|---|---|---|---|
| **SCR-TR-01** | **Không gian Chat Trợ giảng ảo (Multi-session Chat Workspace)** | Sinh viên | - **Sidebar phiên chat:** Danh sách phiên theo chủ đề, nút "+ Tạo phiên mới", menu 3 chấm (Đổi tên, Xóa mềm).<br>- **Header:** Tên môn học, Tên phiên chat, Trạng thái (Online 24/7), Badge Quota ("Còn X/50 câu hôm nay").<br>- **Khung tin nhắn:** Tin nhắn người dùng & Trợ giảng; Badge sư phạm (*[Giải thích lý thuyết]* hoặc *[Gợi ý tư duy Socratic]*); Thẻ trích dẫn `[Tên file, trang X]` clickable; nút Thumbs Up / Down; nút Hủy stream (Stop).<br>- **Ô nhập liệu:** Form nhập văn bản, bộ đếm ngược 1.000 ký tự, nút Gửi. | - `Default (Empty session)`: Hiển thị gợi ý câu hỏi mẫu.<br>- `Streaming SSE`: Hiển thị chữ gõ theo thời gian thực.<br>- `Out-of-scope Warning`: Khung màu vàng từ chối ngoài giáo trình.<br>- `Quota Reached`: Vô hiệu hóa ô nhập, đếm ngược đến 00:00.<br>- `Popover Feedback`: Popup nhỏ chọn lý do khi Thumbs Down. |
| **SCR-TR-02** | **Trình xem PDF đối chiếu 2 cột (Integrated PDF Viewer Panel)** | Sinh viên | - **Bố cục:** Desktop chia 2 cột (Chat 55%, PDF 45%); Mobile mở Modal/Bottom Drawer trượt toàn màn hình.<br>- **Toolbar PDF:** Phóng to/thu nhỏ, nhảy số trang, nút *"Hỏi thêm về trang này"*, nút Đóng (X).<br>- **Canvas PDF:** Tự động cuộn đến chính xác trang trích dẫn và highlight đoạn văn bản liên quan. | - `Loading PDF`: Vòng xoay tải tài liệu.<br>- `Rendered & Scrolled`: Hiển thị trang kèm highlight chữ.<br>- `Error Document`: Thông báo tài liệu nguồn bị thay đổi/xóa. |
| **SCR-TR-03** | **Quản lý Kho tri thức Lớp học (Classroom Knowledge Base)** | Giảng viên | - Bảng danh sách tài liệu: Tên file, Ngày tải, Số trang, Dung lượng, Trạng thái nạp tri thức (*Đang tải lên, Đang xử lý, Đã sẵn sàng, Lỗi xử lý, Đã hủy*).<br>- Modal tải lên: Kéo thả file PDF $\le 50$MB, thanh tiến trình upload, thông báo lỗi nếu là PDF scan ảnh. | - `Empty KB`: Chưa có tài liệu nào.<br>- `Ingesting`: Đang bóc tách vector ngầm.<br>- `Ready`: Tài liệu sẵn sàng phục vụ hỏi đáp.<br>- `Error`: File scan thuần ảnh không có text. |
| **SCR-TR-04** | **Dashboard Thống kê & Ghim FAQ (Instructor Analytics & Pinned FAQ)** | Giảng viên | - **Thống kê ẩn danh 100%:** Biểu đồ cột Top 5 chủ đề/từ khóa hỏi nhiều nhất tuần; Biểu đồ đường biến động số câu hỏi.<br>- **Danh mục thắc mắc & Ghim FAQ:** Danh sách các câu hỏi hay gặp, nút "Ghim câu trả lời chuẩn (Pinned FAQ)", form nhập câu trả lời mẫu chính thức của Giảng viên. | - `Analytics Ready`: Dữ liệu thống kê trực quan.<br>- `Empty Analytics`: Đầu kỳ chưa có câu hỏi.<br>- `FAQ Modal`: Form nhập câu trả lời mẫu ghim. |

---

## 3. Phân chia Flow chi tiết (Flow Grouping)

Phân hệ `ai-tutor-rag` được chia thành **3 Flow nghiệp vụ cốt lõi**:

### 3.1 `flow-chat-rag-qa` (Hỏi đáp Trợ giảng RAG & Kiểm soát Sư phạm)
- **Màn hình liên quan:** `SCR-TR-01`.
- **Use Cases bao hàm:**
  - `UC-TR-01`: Tạo và quản lý phiên trò chuyện (thêm, đổi tên, xóa mềm).
  - `UC-TR-02`: Gửi câu hỏi và kiểm soát hạn mức Quota (50 câu/ngày, 1.000 ký tự).
  - `UC-TR-03`: Nhận phản hồi RAG dạng luồng SSE theo phong cách Sư phạm kết hợp (Lý thuyết vs Socratic).
  - `UC-TR-04`: Đánh giá phản hồi (Thumbs Up / Thumbs Down popover).

### 3.2 `flow-citation-pdf-view` (Tương tác Trích dẫn & Trình xem PDF 2 cột)
- **Màn hình liên quan:** `SCR-TR-01` $\leftrightarrow$ `SCR-TR-02`.
- **Use Cases bao hàm:**
  - `UC-TR-05`: Click thẻ trích dẫn mở panel PDF Viewer đối chiếu 2 cột side-by-side (hoặc Drawer trên mobile).
  - `UC-TR-06`: Tự động cuộn trang và highlight câu văn bằng chứng.
  - `UC-TR-07`: Bấm nút *"Hỏi thêm về trang này"* tự động sinh prompt vào ô chat.

### 3.3 `flow-instructor-kb-analytics` (Quản trị Tri thức Lớp học & Thống kê Giảng viên)
- **Màn hình liên quan:** `SCR-TR-03` $\rightarrow$ `SCR-TR-04`.
- **Use Cases bao hàm:**
  - `UC-TR-08`: Upload tài liệu bài giảng PDF, xác thực text layer và nạp vector Qdrant lớp học.
  - `UC-TR-09`: Giảng viên xem báo cáo Top 5 chủ đề thắc mắc và xu hướng câu hỏi ẩn danh 100%.
  - `UC-TR-10`: Soạn thảo và Ghim câu trả lời chuẩn (Pinned FAQ) cho các câu hỏi phổ biến.

---

## 4. Scenario Coverage Matrix (Ma trận Kịch bản Nghiệp vụ)

| Mã kịch bản | Loại kịch bản | Tình huống kích hoạt | Hành vi hệ thống & Điều hướng màn hình |
|---|---|---|---|
| **SC-TR-01** | **Happy Path** | Sinh viên hỏi câu lý thuyết có trong giáo trình (Quota còn, câu hỏi hợp lệ). | RAG tìm thấy 3 chunks, LLM stream câu trả lời kèm thẻ trích dẫn `[Slide X, trang Y]`; giảm Quota đi 1. |
| **SC-TR-02** | **Edge Case (Socratic)** | Sinh viên dán nguyên đề bài tập về nhà nhờ giải hoặc xin code hoàn chỉnh. | Bộ phân loại nhận diện bài tập; AI chuyển sang chế độ **Socratic**: từ chối cho code/đáp án, gợi ý công thức và hỏi ngược từng bước tư duy. |
| **SC-TR-03** | **Negative 1 (Ngoài phạm vi)** | Sinh viên hỏi câu hỏi đời sống hoặc kiến thức ngoài giáo trình, bị chặn ở lọc thô hoặc mô hình sinh không xác nhận được căn cứ (cổng chặn hai tầng của `BR-04`). | AI từ chối lịch sự theo mẫu chuẩn: *"Câu hỏi này nằm ngoài tài liệu của lớp nên mình không thể trả lời chắc chắn..."*; hoàn trả 1 lượt Quota. |
| **SC-TR-04** | **Boundary 1 (Hết Quota)** | Sinh viên gửi câu hỏi thứ 51 trong cùng một ngày. | Ô nhập liệu bị vô hiệu hóa; hiển thị modal thông báo hết hạn ngạch kèm đồng hồ đếm ngược đến 00:00 UTC+7. |
| **SC-TR-05** | **Boundary 2 (Câu hỏi quá dài)** | Sinh viên dán đoạn văn bản $> 1.000$ ký tự vào ô chat. | Bộ đếm ký tự chuyển sang màu đỏ (ví dụ: `1.200/1.000`), vô hiệu hóa nút gửi kèm dòng cảnh báo rút gọn ý chính. |
| **SC-TR-06** | **Happy Path (Citation)** | Sinh viên click vào thẻ trích dẫn `[Slide_Chuong_2.pdf, trang 14]`. | `SCR-TR-02` mở ra bên phải chiếm 45% màn hình (Desktop) hoặc mở Modal toàn màn hình (Mobile), cuộn đúng trang 14 và highlight chữ. |
| **SC-TR-07** | **Feature (Hỏi sâu)** | Sinh viên đang xem PDF và bấm nút *"Hỏi thêm về trang này"*. | Hệ thống tự động điền prompt mẫu `Dựa vào trang 14 của Slide_Chuong_2.pdf, giải thích thêm...` vào ô chat của `SCR-TR-01`. |
| **SC-TR-08** | **Negative 2 (File scan)** | Giảng viên tải lên file PDF là ảnh chụp sách không có lớp văn bản số. | `SCR-TR-03` chặn xử lý, hiển thị lỗi `E-TR-04`: *"File không có văn bản số"*, không tốn chi phí gọi vector/embedding. |
| **SC-TR-09** | **Feature (Pinned FAQ)** | Sinh viên hỏi câu hỏi trúng chủ đề Giảng viên đã ghim câu trả lời chuẩn. | AI ưu tiên trả về câu trả lời mẫu của Giảng viên kèm thẻ *"Được Giảng viên phê duyệt"* thay vì sinh động từ LLM. |
| **SC-TR-10** | **Degraded (Disconnect)** | Sinh viên đóng tab hoặc rớt mạng khi AI đang stream phản hồi SSE. | Backend phát hiện socket disconnect, lập tức hủy gọi LLM; lưu phần đã stream vào DB với cờ `interrupted: true` để khi F5 vẫn xem được. |
| **SC-TR-11** | **Privacy Protection** | Giảng viên truy cập xem Dashboard `SCR-TR-04`. | Hệ thống tổng hợp số liệu ẩn danh 100%, tuyệt đối không hiển thị tên, mã sinh viên hay thời gian hỏi cụ thể của từng em. |

