---
type: srs-erd
feature: ai-quiz-generation
updated: 2026-11-15
---

# Quản lý trắc nghiệm (QLTN) — Entity Relationship Diagram

> Scope: Dữ liệu của module QLTN — sinh bộ câu hỏi bằng AI, duyệt và khóa chỉnh sửa, ngân hàng câu hỏi cấp môn học có phiên bản, bài kiểm tra đóng băng theo lớp, lượt làm bài và chấm điểm. Thực thể Core LMS chỉ hiện ở mức khung, chi tiết xem `docs/project-overview/srs/project-overview-erd.md`.

## Diagram

```mermaid
erDiagram
    COURSE ||--o{ COURSE_TOPIC : "chia chương"
    COURSE_CLASS ||--o{ COURSE_MATERIAL : "kho tài liệu"

    COURSE_MATERIAL ||--o{ QUESTION_SET : "nguồn sinh đề"
    USER_ACCOUNT ||--o{ QUESTION_SET : "yêu cầu sinh"
    QUESTION_SET ||--o{ EDIT_LOCK : "lịch sử khóa"
    USER_ACCOUNT ||--o{ EDIT_LOCK : "giữ khóa"
    QUESTION_SET ||--o{ DRAFT_QUESTION : "gồm câu nháp"
    QUESTION_SET ||--o{ SET_OUTCOME_QUOTA : "phân bổ theo chuẩn"
    COURSE ||--o{ COURSE_OUTCOME : "có chuẩn đầu ra"
    COURSE_OUTCOME ||--o{ SET_OUTCOME_QUOTA : "được yêu cầu sinh"
    COURSE_OUTCOME |o--o{ DRAFT_QUESTION : "câu nháp gắn chuẩn"
    COURSE_OUTCOME |o--o{ QUESTION : "câu ngân hàng gắn chuẩn"
    COURSE_OUTCOME |o--o{ EXAM_QUESTION : "câu trong đề gắn chuẩn"
    DRAFT_QUESTION ||--|{ DRAFT_OPTION : "có 4-6 đáp án"
    COURSE_MATERIAL |o--o{ DRAFT_QUESTION : "trích dẫn từ"
    QUESTION |o--o{ DRAFT_QUESTION : "có thể trùng với"

    COURSE ||--o{ QUESTION : "sở hữu ngân hàng"
    COURSE_TOPIC ||--o{ QUESTION : "phân loại"
    USER_ACCOUNT ||--o{ QUESTION : "tạo"
    QUESTION_SET |o--o{ QUESTION : "có thể sinh ra"
    COURSE_MATERIAL |o--o{ QUESTION : "trích dẫn từ"
    QUESTION ||--|{ QUESTION_VERSION : "có phiên bản"
    QUESTION_VERSION ||--|{ QUESTION_OPTION : "có 4-6 đáp án"

    COURSE_CLASS ||--o{ QUIZ_EXAM : "tổ chức"
    USER_ACCOUNT ||--o{ QUIZ_EXAM : "tạo đề"
    QUIZ_EXAM ||--|{ EXAM_QUESTION : "đóng băng"
    QUESTION_VERSION ||--o{ EXAM_QUESTION : "chụp từ"
    EXAM_QUESTION ||--|{ EXAM_OPTION : "có đáp án"
    QUIZ_EXAM ||--o{ QUIZ_ATTEMPT : "có lượt làm"
    USER_ACCOUNT ||--o{ QUIZ_ATTEMPT : "làm bài"
    QUIZ_ATTEMPT ||--o{ ATTEMPT_ANSWER : "gồm câu trả lời"
    EXAM_QUESTION ||--o{ ATTEMPT_ANSWER : "được trả lời"

    USER_ACCOUNT {
        string id PK
        string full_name "họ tên"
        string role "admin | instructor | student"
    }

    COURSE {
        string id PK
        string code "mã học phần"
        string name "tên môn học"
    }

    COURSE_TOPIC {
        string id PK
        string course_id FK "thuộc môn học"
        string name "tên chương hoặc chủ đề"
    }

    COURSE_OUTCOME {
        string id PK
        string course_id FK "thuộc môn học"
        string code "mã chuẩn đầu ra, ví dụ CLO1"
        string contribution_level "I | R | M theo đề cương"
        string bloom_level "mức Bloom giảng viên đã chốt, rỗng nếu chưa chốt"
        string status "active | hidden"
    }

    SET_OUTCOME_QUOTA {
        string id PK
        string question_set_id FK "thuộc yêu cầu sinh đề"
        string outcome_id FK "chuẩn đầu ra được yêu cầu"
        int requested_count "số câu yêu cầu cho chuẩn này"
        int generated_count "số câu AI sinh được cho chuẩn này"
    }

    COURSE_CLASS {
        string id PK
        string course_id FK "môn học gốc"
        string class_code "mã lớp học phần"
    }

    COURSE_MATERIAL {
        string id PK
        string class_id FK "thuộc kho tài liệu của lớp"
        string file_name "tên tệp"
        string file_type "pdf | docx | txt"
        int page_count "tổng số trang"
    }

    QUESTION_SET {
        string id PK
        string material_id FK "tài liệu nguồn trong kho lớp"
        string created_by FK "giảng viên yêu cầu sinh"
        int page_from "trang bắt đầu trích xuất"
        int page_to "trang kết thúc, cách trang bắt đầu tối đa 100 trang"
        int requested_count "số câu yêu cầu 1-50"
        int ratio_recognize "tỷ lệ Nhận biết phần trăm"
        int ratio_understand "tỷ lệ Thông hiểu phần trăm"
        int ratio_apply "tỷ lệ Vận dụng phần trăm, tổng ba mức bằng 100"
        string language "vi | en"
        string ai_focus_note "ghi chú trọng tâm cho AI, tùy chọn"
        int generated_count "số câu AI sinh được thực tế"
        int retry_count "số lần dịch vụ AI tự thử lại, tối đa 3"
        string failure_reason "lý do lỗi khi sinh đề thất bại"
        string idempotency_key "khóa chống gửi trùng"
        string correlation_id "mã truy vết xuyên service"
        string status "uploading | queued | processing | pending_review | approved | failed | cancelled"
        datetime created_at "thời điểm yêu cầu"
        datetime started_at "thời điểm worker bắt đầu"
        datetime heartbeat_at "nhịp sống worker để phát hiện treo"
        datetime completed_at "thời điểm AI trả kết quả"
    }

    EDIT_LOCK {
        string id PK
        string question_set_id FK "bộ câu hỏi bị khóa"
        string holder_id FK "giảng viên đang giữ khóa"
        datetime acquired_at "thời điểm cấp khóa"
        datetime expires_at "hết hạn sau 15 phút không thao tác"
        int extension_count "số lần gia hạn, tối đa 3"
        datetime released_at "thời điểm giải phóng, rỗng nếu đang giữ"
        string release_reason "saved | cancelled | expired | tab_closed | extension_exhausted | instructor_changed"
    }

    DRAFT_QUESTION {
        string id PK
        string question_set_id FK "thuộc bộ câu hỏi đang duyệt"
        int order_no "thứ tự hiển thị, đổi được khi kéo-thả"
        string stem "nội dung câu hỏi, tối thiểu 10 ký tự"
        string bloom_level "recognize | understand | apply"
        string outcome_id FK "chuẩn đầu ra chính, rỗng nếu môn chưa khai chuẩn"
        string outcome_source "topic_map | ai_inferred | manual"
        boolean warn_topic_mismatch "chuẩn gán không nằm trong ánh xạ chương của tài liệu nguồn"
        boolean warn_form_mismatch "đề cương không đánh giá chuẩn này bằng trắc nghiệm"
        boolean warn_bloom_mismatch "mức Bloom của câu lệch mức đã chốt cho chuẩn"
        boolean is_multi_answer "câu nhiều đáp án đúng"
        string explanation "lời giải thích, tối thiểu 10 ký tự"
        string source_material_id FK "tài liệu được trích dẫn, rỗng với câu thêm tay"
        int source_page "trang trích dẫn"
        string source_section "mục trích dẫn"
        boolean is_manual "giảng viên thêm tay"
        string duplicate_question_id FK "câu trong ngân hàng nghi trùng, rỗng nếu không"
        decimal similarity_score "độ tương đồng ngữ nghĩa, cảnh báo khi trên 0.90"
        string status "active | deleted"
    }

    DRAFT_OPTION {
        string id PK
        string draft_question_id FK "thuộc câu nháp"
        string label "A đến F"
        string content "nội dung lựa chọn"
        boolean is_correct "là đáp án đúng"
    }

    QUESTION {
        string id PK
        string course_id FK "ngân hàng cấp môn học"
        string topic_id FK "chương hoặc chủ đề"
        string outcome_id FK "chuẩn đầu ra chính, bắt buộc khi môn đã khai chuẩn"
        string owner_id FK "giảng viên tạo, chỉ người này được sửa"
        string origin_set_id FK "bộ câu hỏi sinh ra, rỗng nếu thêm thẳng vào ngân hàng"
        string purpose "formative_weekly | official_exam"
        string explanation "lời giải thích bản mới nhất, không tách theo phiên bản"
        string source_material_id FK "tài liệu trích dẫn gốc"
        int source_page "trang trích dẫn"
        string source_section "mục trích dẫn"
        int current_version_no "phiên bản hiện hành"
        string status "active | hidden"
        datetime created_at "thời điểm vào ngân hàng"
    }

    QUESTION_VERSION {
        string id PK
        string question_id FK "thuộc câu hỏi"
        int version_no "1, 2, 3..."
        string stem "nội dung câu hỏi của phiên bản"
        string bloom_level "recognize | understand | apply"
        boolean is_multi_answer "câu nhiều đáp án đúng"
        string created_by FK "người tạo phiên bản"
        datetime created_at "thời điểm tạo phiên bản"
    }

    QUESTION_OPTION {
        string id PK
        string question_version_id FK "thuộc phiên bản"
        string label "A đến F"
        string content "nội dung lựa chọn"
        boolean is_correct "là đáp án đúng"
    }

    QUIZ_EXAM {
        string id PK
        string class_id FK "lớp học phần được giao"
        string created_by FK "giảng viên tạo đề"
        string title "tên bài thi"
        string purpose "formative_weekly | official_exam"
        int duration_minutes "thời gian làm bài tính bằng phút"
        datetime due_at "hạn nộp, mốc khuyến nghị"
        datetime close_at "hạn đóng, mốc cứng cho cả lớp"
        datetime closed_early_at "giảng viên đóng đề sớm, rỗng nếu không"
        string status "unpublished | published"
        datetime published_at "thời điểm xuất bản và đóng băng"
    }

    EXAM_QUESTION {
        string id PK
        string exam_id FK "thuộc bài thi"
        string question_version_id FK "phiên bản được chụp lại"
        int order_no "thứ tự trong đề"
        string stem "nội dung câu hỏi đã đóng băng"
        string bloom_level "recognize | understand | apply"
        string outcome_id FK "chuẩn đầu ra đã đóng băng, rỗng nếu câu không gắn chuẩn"
        string outcome_code "mã chuẩn đã đóng băng, giữ nguyên khi chuẩn bị ẩn hoặc đổi tên"
        boolean is_multi_answer "câu nhiều đáp án đúng"
    }

    EXAM_OPTION {
        string id PK
        string exam_question_id FK "thuộc câu đã đóng băng"
        string label "A đến F"
        string content "nội dung lựa chọn đã đóng băng"
        boolean is_correct "đáp án đúng, chỉ sửa khi chấm lại do lỗi đáp án"
    }

    QUIZ_ATTEMPT {
        string id PK
        string exam_id FK "bài thi"
        string student_id FK "sinh viên làm bài"
        datetime started_at "thời điểm bắt đầu"
        datetime submitted_at "thời điểm nộp"
        string submit_mode "manual | auto_timeout | closed_by_lecturer"
        decimal score "điểm thang 10, làm tròn 1 chữ số"
        decimal previous_score "điểm trước khi chấm lại, rỗng nếu chưa chấm lại"
        int correct_count "số câu đúng"
        string status "in_progress | submitted | graded"
        datetime regraded_at "lần chấm lại gần nhất, rỗng nếu chưa"
    }

    ATTEMPT_ANSWER {
        string id PK
        string attempt_id FK "thuộc lượt làm"
        string exam_question_id FK "câu được trả lời"
        string selected_labels "mảng các lựa chọn đã chọn sắp xếp chuẩn (TEXT[])"
        boolean is_correct "đúng khi chọn đủ và chỉ đúng tập đáp án đúng"
        datetime saved_at "lần lưu tự động gần nhất"
    }
```

## Entity Reference

| Entity | Purpose | Key attributes |
|--------|---------|----------------|
| `QUESTION_SET` | Bộ câu hỏi AI sinh từ một tài liệu trong kho lớp, kèm tham số cấu hình và trạng thái tác vụ chạy ngầm. | `material_id` (FK), `page_from/page_to`, ba tỷ lệ Bloom, `status` |
| `EDIT_LOCK` | Mỗi lượt giữ khóa chỉnh sửa độc quyền trên một bộ câu hỏi; tại một thời điểm chỉ một lượt chưa giải phóng. | `question_set_id` (FK), `holder_id` (FK), `expires_at`, `extension_count` |
| `DRAFT_QUESTION` | Câu hỏi nháp trong bộ đang duyệt (AI sinh hoặc thêm tay), có trích dẫn nguồn và cảnh báo trùng. | `question_set_id` (FK), `order_no`, `bloom_level`, `duplicate_question_id` (FK) |
| `DRAFT_OPTION` | Lựa chọn đáp án của câu nháp. | `draft_question_id` (FK), `label`, `is_correct` |
| `QUESTION` | Câu hỏi trong ngân hàng dùng chung cấp môn học; giữ nhãn, chủ sở hữu và lời giải thích bản mới nhất. | `course_id`, `topic_id`, `owner_id` (FK), `purpose`, `current_version_no` |
| `QUESTION_VERSION` | Nội dung câu hỏi theo từng phiên bản; sửa nội dung hoặc đáp án tạo phiên bản mới. | `question_id` (FK), `version_no`, `stem` |
| `QUESTION_OPTION` | Lựa chọn đáp án của một phiên bản câu hỏi. | `question_version_id` (FK), `label`, `is_correct` |
| `QUIZ_EXAM` | Bài kiểm tra trắc nghiệm của một lớp, có hạn nộp, hạn đóng và mốc đóng sớm. | `class_id` (FK), `purpose`, `due_at`, `close_at`, `status` |
| `EXAM_QUESTION` | Bản chụp câu hỏi lúc xuất bản, tách khỏi ngân hàng. | `exam_id`, `question_version_id` (FK), `order_no` |
| `EXAM_OPTION` | Bản chụp đáp án; là nơi duy nhất sửa đáp án đúng khi chấm lại sau xuất bản. | `exam_question_id` (FK), `is_correct` |
| `QUIZ_ATTEMPT` | Một lượt làm bài của sinh viên. | `exam_id`, `student_id` (FK), `score`, `submit_mode` |
| `COURSE_OUTCOME` | *(Core LMS)* Chuẩn đầu ra của môn kèm mức độ đóng góp I/R/M và mức Bloom giảng viên đã chốt; nguồn gắn chuẩn cho câu hỏi. | `course_id` (FK), `code`, `bloom_level` |
| `SET_OUTCOME_QUOTA` | Phân bổ số câu yêu cầu sinh cho từng chuẩn đầu ra trong một lần sinh đề; số chuẩn thay đổi theo môn nên tách thành dòng thay vì cột. | `question_set_id`, `outcome_id` (FK), `requested_count` |
| `ATTEMPT_ANSWER` | Lựa chọn của sinh viên cho từng câu, kèm kết quả đúng/sai. | `attempt_id`, `exam_question_id` (FK), `selected_labels`, `is_correct` |

## Notes & Assumptions

* **Lời giải thích đặt ở `QUESTION`, không ở `QUESTION_VERSION` hay `EXAM_QUESTION`** — hiện thực BR-23: nội dung câu hỏi và đáp án đóng băng theo bản chụp, còn lời giải thích luôn đọc bản mới nhất trong ngân hàng.
* **Chấm lại sau xuất bản (BR-24)** sửa `EXAM_OPTION.is_correct` rồi tính lại `ATTEMPT_ANSWER.is_correct` và `QUIZ_ATTEMPT.score`; không đụng tới `QUESTION_VERSION`. Vết thao tác ghi vào `AUDIT_LOG` ở Core LMS.
* **Chấm đúng toàn bộ đáp án (BR-27):** `ATTEMPT_ANSWER.is_correct` chỉ đúng khi `selected_labels` trùng khít tập đáp án đúng của câu; không có điểm từng phần.
* **Giá trị suy ra, không lưu:** số lần đã dùng một tài liệu để sinh đề (đếm `QUESTION_SET` theo `material_id`, tối đa 20 lần — BR-08); khóa đang hiệu lực (`EDIT_LOCK` có `released_at` rỗng và `expires_at` chưa qua); số câu trùng trong bộ (đếm `DRAFT_QUESTION.duplicate_question_id` khác rỗng).
* **Xóa câu hỏi đang được bài thi tham chiếu (BR-22):** chuyển `QUESTION.status = hidden`, không xóa cứng.
* **Phân quyền ngân hàng (BR-19):** giảng viên xem câu hỏi của các môn mình đang được phân công dạy (suy ra từ `COURSE_CLASS.instructor_id`); chỉ `owner_id` được sửa. Trưởng bộ môn không thuộc phạm vi GR2.
* **Kho tài liệu dùng chung theo lớp:** `QUESTION_SET` lấy tài liệu từ `COURSE_MATERIAL` của lớp (chọn tệp có sẵn hoặc tải tệp mới vào kho). Giới hạn ≤ 20 MB và định dạng `.pdf/.docx/.txt` của QLTN áp khi chọn tệp để sinh đề; tệp PDF lớn hơn 20 MB do TGAR tải lên vẫn nằm trong kho nhưng không dùng để sinh đề được.
* **Hạn mức cấu hình được:** dung lượng tệp sinh đề (mặc định 20 MB, 1-50 MB) và số lần thử lại tác vụ AI (mặc định 3, 1-5) lấy từ `SYSTEM_CONFIG` của Core (MD.LMSC BR-10). Đổi giảng viên phụ trách lớp giải phóng ngay `EDIT_LOCK` của giảng viên cũ (MD.LMSC BR-04); lớp đã kết thúc không tạo đề mới.
* **Chống kẹt khóa `EDIT_LOCK` & Tác vụ ngầm:** Partial unique index `EDIT_LOCK(question_set_id) WHERE released_at IS NULL`. Khi cấp khóa mới, hệ thống chạy atomic `UPDATE ... SET released_at = NOW(), release_reason = 'expired' WHERE ... AND expires_at <= NOW()` trước khi chèn khóa mới. `QUESTION_SET` dùng `started_at`, `heartbeat_at` và timeout reaper để khôi phục job nếu AI worker crash.
* **Bảo mật đáp án & Ràng buộc duy nhất:** Tách DTO/projection cho `student` (tuyệt đối không trả `EXAM_OPTION.is_correct` và `QUESTION.explanation` khi `QUIZ_ATTEMPT.status = 'in_progress'` hoặc trước hạn đóng với đề chính thức). Áp dụng `UNIQUE (attempt_id, exam_question_id)` trên `ATTEMPT_ANSWER` để hỗ trợ auto-save upsert.
* **Gắn chuẩn đầu ra cho câu hỏi (BR-36..BR-39):** mỗi câu gắn đúng `01` chuẩn chính. `outcome_source` ghi lại căn cứ gán: `topic_map` khi suy từ ánh xạ chương của tài liệu nguồn (đáng tin nhất), `ai_inferred` khi AI suy từ nội dung câu, `manual` khi giảng viên tự chọn. Môn **chưa khai chuẩn đầu ra** vẫn sinh đề được — `outcome_id` để rỗng và hệ thống báo rõ, không chặn cả phân hệ.
* **Ba cờ cảnh báo khi duyệt:** `warn_topic_mismatch` đối chiếu với `TOPIC_OUTCOME` của Core; `warn_form_mismatch` đối chiếu với `OUTCOME_ASSESSMENT` (đề cương có đánh giá chuẩn này bằng trắc nghiệm không); `warn_bloom_mismatch` so `DRAFT_QUESTION.bloom_level` với `COURSE_OUTCOME.bloom_level` đã chốt. Cả ba **chỉ cảnh báo, không chặn** — giảng viên quyết.
* **Đóng băng chuẩn ở đề thi:** `EXAM_QUESTION` lưu cả `outcome_id` lẫn `outcome_code` tại thời điểm xuất bản, cùng cách đang đóng băng `stem` và `bloom_level`. Chuẩn bị ẩn hoặc đổi mã sau đó không làm sai lệch bảng độ phủ của đề đã xuất bản.
* **Giá trị suy ra, không lưu:** bảng độ phủ chuẩn đầu ra của một đề thi (mỗi chuẩn bao nhiêu câu, chuẩn nào bị bỏ sót) tính từ `EXAM_QUESTION.outcome_code` khi hiển thị; tỷ lệ câu có cảnh báo của một bộ đang duyệt tính từ ba cờ trên `DRAFT_QUESTION`.
* **Nhịp sống worker ghi ở PostgreSQL, KHÔNG tách sang Redis:** `QUESTION_SET.heartbeat_at` chỉ phát sinh khi có tác vụ sinh đề đang chạy (vài chục tác vụ lúc cao điểm, mỗi tác vụ ghi cách nhau hàng chục giây) nên tải ghi nhỏ hơn nhiều bậc so với `USER_SESSION.last_active_at` của Core — không cần chống rung hay tách kho. Giữ ở PostgreSQL còn cho phép reaper quét bằng một câu truy vấn đơn giản trên chính bảng tác vụ và cập nhật trạng thái trong cùng giao dịch; nếu để ở Redis, một lần Redis khởi động lại sẽ làm mọi tác vụ đang chạy trông như đã treo.
* **Kiểm tra FK của linter:** các cột `outcome_id`, `created_by`, `holder_id`, `owner_id`, `origin_set_id`, `source_material_id`, `student_id` đặt tên theo vai trò nên linter không tự khớp được với thực thể cha; đã kiểm tay, mọi quan hệ trên sơ đồ đều có cột FK tương ứng.
* **Ranh giới microservice:** các thực thể Core LMS (`USER_ACCOUNT`, `COURSE`, `COURSE_TOPIC`, `COURSE_CLASS`, `COURSE_MATERIAL`) nằm ở CSDL Core; các khóa trỏ sang chúng là tham chiếu logic, không phải ràng buộc khóa ngoại vật lý.
