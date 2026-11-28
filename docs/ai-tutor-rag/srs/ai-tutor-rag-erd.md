---
type: srs-erd
feature: ai-tutor-rag
updated: 2026-11-15
---

# Trợ giảng ảo hỏi đáp tài liệu (TGAR) — Entity Relationship Diagram

> Scope: Dữ liệu của module TGAR — chỉ mục kho tri thức theo từng tài liệu PDF trong kho lớp, phiên trò chuyện đa chủ đề có xóa mềm ẩn danh, lượt hỏi đáp kèm trích dẫn trang, đánh giá câu trả lời, câu trả lời chuẩn đã ghim và hạn mức hỏi theo ngày. Thực thể Core LMS và LTHT chỉ hiện ở mức khung.

## Diagram

```mermaid
erDiagram
    COURSE_CLASS ||--o{ COURSE_MATERIAL : "kho tài liệu"
    COURSE_MATERIAL ||--o| KNOWLEDGE_DOC : "được lập chỉ mục"
    KNOWLEDGE_DOC ||--o{ DOC_CHUNK : "cắt thành đoạn"
    COURSE_CLASS ||--o{ CHAT_SESSION : "trong lớp"
    USER_ACCOUNT |o--o{ CHAT_SESSION : "sở hữu, rỗng khi xóa mềm"
    PATH_TOPIC |o--o{ CHAT_SESSION : "có thể mở từ lộ trình"
    CHAT_SESSION ||--o{ CHAT_MESSAGE : "gồm lượt hỏi đáp"
    PINNED_FAQ |o--o{ CHAT_MESSAGE : "có thể trả lời bằng"
    COURSE_TOPIC |o--o{ CHAT_MESSAGE : "có thể phân loại"
    CHAT_MESSAGE ||--o{ MESSAGE_CITATION : "trích dẫn"
    DOC_CHUNK |o--o{ MESSAGE_CITATION : "đoạn nguồn"
    CHAT_MESSAGE ||--o| ANSWER_FEEDBACK : "được đánh giá"
    COURSE_CLASS ||--o{ PINNED_FAQ : "ghim cho lớp"
    COURSE_MATERIAL |o--o{ PINNED_FAQ : "tham chiếu"
    USER_ACCOUNT ||--o{ DAILY_QUOTA : "dùng lượt"
    COURSE_CLASS ||--o{ DAILY_QUOTA : "theo lớp"

    USER_ACCOUNT {
        string id PK
        string full_name "họ tên"
        string role "admin | instructor | student"
    }

    COURSE_CLASS {
        string id PK
        string instructor_id FK "giảng viên phụ trách"
        string class_code "mã lớp học phần"
    }

    COURSE_TOPIC {
        string id PK
        string course_id FK "môn học"
        string name "tên chương hoặc chủ đề"
    }

    COURSE_MATERIAL {
        string id PK
        string class_id FK "kho tài liệu của lớp"
        string file_name "tên tệp"
        int version_no "phiên bản tài liệu"
    }

    PATH_TOPIC {
        string id PK
        string path_id FK "lộ trình của sinh viên ở module LTHT"
        int week_no "tuần học"
    }

    KNOWLEDGE_DOC {
        string id PK
        string material_id FK "phiên bản tài liệu PDF được lập chỉ mục, duy nhất"
        string class_id FK "kho tri thức phân lập của lớp"
        string index_status "uploading | queued | processing | ready | failed | cancelled | revoked"
        int chunk_count "số đoạn đã lập chỉ mục"
        int progress_percent "tiến độ xử lý"
        string error_message "lý do lỗi, E-TR-04 hoặc dịch vụ bận"
        string correlation_id "mã truy vết tác vụ lập chỉ mục"
        datetime indexed_at "thời điểm đạt Đã sẵn sàng"
        datetime revoked_at "thu hồi chỉ mục khi xóa hoặc thay phiên bản"
    }

    DOC_CHUNK {
        string id PK
        string knowledge_doc_id FK "thuộc tài liệu đã lập chỉ mục"
        string qdrant_point_id "UUID point trên Qdrant (dùng chung id)"
        int page_no "trang nguồn"
        int chunk_order "thứ tự đoạn trong tài liệu"
        string content "đoạn 300-500 từ, gối đầu 50 từ"
        int word_count "số từ của đoạn"
    }

    CHAT_SESSION {
        string id PK
        string class_id FK "lớp học phần"
        string student_id FK "sinh viên sở hữu, xóa trắng khi xóa mềm"
        string path_topic_id FK "chặng lộ trình đã mở phiên, rỗng nếu mở từ trang Trợ giảng"
        string title "tên phiên 1-100 ký tự"
        boolean is_deleted "đã xóa mềm khỏi giao diện sinh viên"
        datetime deleted_at "thời điểm xóa mềm"
        datetime created_at "thời điểm tạo phiên"
        datetime last_message_at "lượt hỏi gần nhất"
    }

    CHAT_MESSAGE {
        string id PK
        string session_id FK "thuộc phiên"
        string question_text "câu hỏi 5-1000 ký tự"
        string answer_text "câu trả lời đã hiển thị"
        string pedagogy_mode "theory | socratic | out_of_scope | pinned_faq"
        string pinned_faq_id FK "câu trả lời chuẩn được dùng, rỗng nếu không"
        string topic_id FK "chủ đề phân loại cho thống kê Top 5"
        decimal top_similarity "điểm tương đồng cao nhất của lọc thô tầng 1, ngưỡng hiệu chỉnh theo mô hình nhúng (BR-04), KHÔNG phải cổng chặn duy nhất"
        string status "streaming | completed | stopped | timeout"
        boolean counted_in_quota "có tính vào hạn mức ngày, hoàn trả khi ngoài phạm vi hoặc quá 30 giây"
        string suggested_followups "2-3 câu hỏi gợi ý tiếp theo (JSONB/TEXT[])"
        datetime asked_at "thời điểm gửi câu hỏi"
        int first_token_ms "thời gian ra chữ đầu tiên"
        datetime completed_at "thời điểm hoàn tất hoặc bị ngắt"
    }

    MESSAGE_CITATION {
        string id PK
        string message_id FK "câu trả lời có trích dẫn"
        string chunk_id FK "đoạn nguồn, rỗng khi tài liệu đã bị xóa"
        string material_name "tên tài liệu tại thời điểm trả lời"
        int page_no "trang được trích dẫn"
        string quoted_text "bản lưu đoạn trích để hiển thị khi tài liệu gốc đã thay đổi"
    }

    ANSWER_FEEDBACK {
        string id PK
        string message_id FK "câu trả lời được đánh giá, duy nhất"
        string rating "up | down"
        string reasons "wrong_page | hard_to_understand | insufficient (TEXT[])"
        string comment "góp ý tối đa 200 ký tự"
        datetime created_at "thời điểm đánh giá"
    }

    PINNED_FAQ {
        string id PK
        string class_id FK "lớp áp dụng"
        string created_by FK "giảng viên phụ trách biên soạn"
        string question_text "câu hỏi mẫu 5-500 ký tự, so khớp từ 0.80"
        string qdrant_point_id "UUID vector embedding của question_text trên Qdrant"
        string answer_text "câu trả lời chuẩn 10-5000 ký tự"
        string material_id FK "tài liệu tham chiếu"
        int page_no "trang tham chiếu"
        string quoted_text "bản lưu văn bản trang tham chiếu"
        string status "pinned | unpinned | suspended"
        int hit_count "số lượt đã trả lời sinh viên"
        boolean is_deleted "đã xóa mềm (ẩn khỏi danh sách và ngừng khớp câu hỏi)"
        datetime deleted_at "thời điểm xóa mềm"
        datetime updated_at "lần cập nhật gần nhất"
    }

    DAILY_QUOTA {
        string id PK
        string student_id FK "sinh viên"
        string class_id FK "lớp học phần"
        date usage_date "ngày theo giờ UTC+7"
        int used_count "số lượt đã dùng, tối đa 50"
    }
```

## Entity Reference

| Entity | Purpose | Key attributes |
|--------|---------|----------------|
| `KNOWLEDGE_DOC` | Trạng thái lập chỉ mục của một phiên bản tài liệu PDF trong kho lớp. | `material_id` (FK, duy nhất), `class_id`, `index_status`, `chunk_count` |
| `DOC_CHUNK` | Đoạn văn bản 300-500 từ gắn số trang, dùng để truy xuất ngữ cảnh. | `knowledge_doc_id` (FK), `page_no`, `content` |
| `CHAT_SESSION` | Phiên trò chuyện theo chủ đề của sinh viên trong một lớp; xóa mềm thì ẩn và xóa trắng định danh. | `class_id`, `student_id`, `path_topic_id` (FK), `is_deleted` |
| `CHAT_MESSAGE` | Một lượt hỏi đáp: câu hỏi, câu trả lời, chế độ sư phạm, trạng thái truyền và việc tính lượt. | `session_id` (FK), `pedagogy_mode`, `status`, `counted_in_quota` |
| `MESSAGE_CITATION` | Thẻ trích dẫn trang của câu trả lời, có bản lưu đoạn trích dự phòng. | `message_id`, `chunk_id` (FK), `page_no`, `quoted_text` |
| `ANSWER_FEEDBACK` | Đánh giá hữu ích hoặc chưa hữu ích kèm lý do. | `message_id` (FK), `rating`, `reasons` |
| `PINNED_FAQ` | Câu trả lời chuẩn giảng viên ghim cho lớp, được ưu tiên trả khi câu hỏi khớp từ 0.80. | `class_id`, `material_id` (FK), `status`, `hit_count` |
| `DAILY_QUOTA` | Bộ đếm lượt hỏi theo ngày của sinh viên trong một lớp. | `student_id`, `class_id` (FK), `usage_date`, `used_count` |

## Notes & Assumptions

* **Kho tài liệu dùng chung theo lớp:** tài liệu nằm ở `COURSE_MATERIAL` của Core LMS. TGAR chỉ lập chỉ mục tệp PDF có lớp văn bản, ≤ 50 MB; mỗi phiên bản tài liệu có một `KNOWLEDGE_DOC`. Thay phiên bản mới thì lập chỉ mục bản mới trước, đạt `ready` rồi mới thu hồi (`revoked`) chỉ mục bản cũ, giữ kho luôn trả lời được.
* **Bộ đếm lượt hỏi phải tách riêng (`DAILY_QUOTA`):** xóa mềm phiên sẽ xóa trắng `CHAT_SESSION.student_id` để ẩn danh (BR-09). Nếu chỉ đếm từ `CHAT_MESSAGE`, sinh viên xóa phiên giữa ngày sẽ được trả lại lượt. `used_count` tăng khi gửi câu hỏi hợp lệ và giảm khi hoàn trả (ngoài phạm vi, quá 30 giây).
* **Hạn mức cấu hình được:** hạn ngạch hỏi (mặc định 50, 1-500 câu/sinh viên/môn/ngày, giảng viên không bị giới hạn) và dung lượng giáo trình (mặc định 50 MB, 1-100 MB) lấy từ `SYSTEM_CONFIG` của Core (MD.LMSC BR-10). `DAILY_QUOTA` đếm theo lớp, tương đương theo môn vì mỗi sinh viên chỉ ghi danh một lớp của môn trong học kỳ. Lớp đã kết thúc vẫn hỏi ôn tập được trong hạn ngạch (MD.LMSC BR-06).
* **Lượt hỏi từ ngăn kéo Lộ trình (LTHT)** cũng là `CHAT_MESSAGE` trong một `CHAT_SESSION` có `path_topic_id`, tính chung vào `DAILY_QUOTA`.
* **Trích dẫn dự phòng (BR-06):** `MESSAGE_CITATION.quoted_text` và `material_name` được lưu tại thời điểm trả lời; khi tài liệu bị xóa hoặc thay thế, `chunk_id` có thể trỏ tới chỉ mục đã thu hồi nhưng trình xem vẫn hiển thị đoạn trích đã lưu kèm thông báo "Tài liệu gốc đã thay đổi".
* **Câu trả lời chuẩn tạm ngưng:** khi tài liệu tham chiếu bị xóa, `PINNED_FAQ.status` chuyển sang `suspended` cho tới khi giảng viên chọn lại tài liệu.
* **Giá trị suy ra, không lưu:** Top 5 chủ đề, xu hướng câu hỏi theo ngày và tỷ lệ hữu ích (thống kê ẩn danh trên `CHAT_MESSAGE`, `ANSWER_FEEDBACK`, gồm cả phiên đã xóa mềm); lớp có Trợ giảng sẵn sàng hay chưa (có ít nhất một `KNOWLEDGE_DOC` ở `ready`).
* **Vector embedding & Đồng bộ Postgres – Qdrant:** Vector embedding của `DOC_CHUNK` và `PINNED_FAQ.question_text` lưu ở Qdrant (dùng chung UUID làm `qdrant_point_id`), kèm payload bắt buộc `{class_id, knowledge_doc_id, is_active}` để filter cô lập theo lớp. Thao tác lập chỉ mục (`ready`) hoặc thu hồi (`revoked`) từ event `CourseMaterialRemoved`/`CourseMaterialReplaced` dùng cơ chế Outbox / reconciliation job đảm bảo không rò rỉ dữ liệu tài liệu đã gỡ.
* **Ranh giới PostgreSQL – Qdrant:** nội dung đoạn (`DOC_CHUNK.content`) và câu trả lời (`CHAT_MESSAGE.answer_text`) nằm ở PostgreSQL; Qdrant chỉ giữ vector kèm payload lọc theo lớp. Qdrant là chỉ mục phái sinh, dựng lại được từ tệp PDF gốc trên MinIO/S3 khi cần đổi mô hình nhúng hoặc khôi phục sự cố. Bước truy xuất lấy 3-5 đoạn theo khóa chính sau khi tìm vector, chi phí không đáng kể so với ngưỡng chờ 30 giây của cả luồng (`FC.TGAR.HDS` NL.04).
* **Ràng buộc chống race condition (`DAILY_QUOTA`):** Khai báo `UNIQUE (student_id, class_id, usage_date)` và thực hiện tăng/giảm bằng atomic conditional SQL `UPDATE ... SET used_count = used_count + 1 WHERE used_count < $limit` (hoặc qua Redis atomic counter).
* **Kiểm tra FK của linter:** các cột `student_id`, `created_by`, `material_id`, `chunk_id`, `pinned_faq_id`, `topic_id`, `path_topic_id` đặt tên theo vai trò hoặc viết gọn nên linter có thể không tự khớp với thực thể cha; đã kiểm tay, mọi quan hệ trên sơ đồ đều có cột FK tương ứng.
* **Ranh giới microservice:** `USER_ACCOUNT`, `COURSE_CLASS`, `COURSE_TOPIC`, `COURSE_MATERIAL` thuộc Core LMS; `PATH_TOPIC` thuộc service LTHT. Các khóa trỏ sang là tham chiếu logic.
