---
type: srs-erd
feature: ai-essay-grading
updated: 2026-11-15
---

# Chấm bài tự luận theo barem (CBTL) — Entity Relationship Diagram

> Scope: Dữ liệu của module CBTL — bài tập tự luận và barem tiêu chí, bài nộp (văn bản, PDF, ảnh quét OCR), điểm AI đề xuất và điểm giảng viên chốt theo tiêu chí, nghi vấn đạo văn trong lớp, phúc khảo và lịch sử sửa điểm sau công bố. Thực thể Core LMS chỉ hiện ở mức khung, chi tiết xem `docs/project-overview/srs/project-overview-erd.md`.

## Diagram

```mermaid
erDiagram
    COURSE_CLASS ||--o{ ESSAY_ASSIGNMENT : "giao bài"
    USER_ACCOUNT ||--o{ ESSAY_ASSIGNMENT : "ra đề"
    COURSE_OUTCOME |o--o{ RUBRIC_CRITERION : "tiêu chí gắn chuẩn"
    ESSAY_ASSIGNMENT ||--|{ RUBRIC_CRITERION : "có 1-10 tiêu chí"
    ESSAY_ASSIGNMENT ||--o{ ESSAY_SUBMISSION : "nhận bài nộp"
    USER_ACCOUNT ||--o{ ESSAY_SUBMISSION : "nộp bài"
    ESSAY_SUBMISSION ||--o{ CRITERION_SCORE : "chấm theo tiêu chí"
    RUBRIC_CRITERION ||--o{ CRITERION_SCORE : "được chấm"
    ESSAY_SUBMISSION ||--o{ SIMILARITY_MATCH : "là bài đang xét"
    ESSAY_SUBMISSION ||--o{ SIMILARITY_MATCH : "là bài đối ứng"
    ESSAY_SUBMISSION ||--o| REGRADE_REQUEST : "có tối đa 1 đơn"
    REGRADE_REQUEST ||--|{ REGRADE_CRITERION : "khiếu nại tiêu chí"
    RUBRIC_CRITERION ||--o{ REGRADE_CRITERION : "bị khiếu nại"
    ESSAY_SUBMISSION ||--o{ SCORE_CHANGE_LOG : "lịch sử sửa điểm"
    RUBRIC_CRITERION ||--o{ SCORE_CHANGE_LOG : "tiêu chí bị sửa"

    USER_ACCOUNT {
        string id PK
        string full_name "họ tên"
        string login_code "mã số sinh viên hoặc giảng viên"
        string role "admin | instructor | student"
    }

    COURSE_CLASS {
        string id PK
        string instructor_id FK "giảng viên phụ trách chính"
        string class_code "mã lớp học phần"
    }

    ESSAY_ASSIGNMENT {
        string id PK
        string class_id FK "lớp học phần được giao"
        string created_by FK "giảng viên phụ trách ra đề"
        string title "tiêu đề, tối thiểu 5 ký tự"
        string prompt "nội dung đề bài"
        string model_answer "đáp án mẫu tóm tắt, ẩn với sinh viên"
        string prompt_attachment_key "khóa kho tệp PDF minh họa đề bài, tùy chọn"
        string prompt_attachment_name "tên tệp hiển thị, đi cùng khóa trên"
        int prompt_attachment_size_bytes "cỡ tệp, đi cùng khóa trên"
        datetime due_at "hạn nộp"
        datetime close_at "hạn đóng, lớn hơn hoặc bằng hạn nộp"
        int regrade_window_days "số ngày nhận phúc khảo 1-30, mặc định 7"
        boolean allow_handwriting "cho nộp ảnh quét bài viết tay để OCR"
        string status "draft | published | closed"
        datetime published_at "thời điểm xuất bản bài tập"
        datetime scores_published_at "lần công bố điểm đầu tiên"
    }

    COURSE_OUTCOME {
        string id PK
        string course_id FK "thuộc môn học ở Core LMS, tham chiếu logic"
        string code "mã chuẩn đầu ra, ví dụ CLO1"
        string contribution_level "I | R | M theo đề cương"
        string status "active | hidden"
    }

    RUBRIC_CRITERION {
        string id PK
        string assignment_id FK "thuộc bài tập"
        string outcome_id FK "chuẩn đầu ra chính của tiêu chí, rỗng nếu môn chưa khai chuẩn"
        boolean warn_form_mismatch "đề cương không đánh giá chuẩn này bằng bài luận"
        string code "mã phân cấp, ví dụ C1.1, duy nhất trong bài"
        string description "yêu cầu để đạt điểm tiêu chí"
        decimal max_score "điểm tối đa lớn hơn 0, tổng các tiêu chí bằng 10.0"
        int order_no "thứ tự hiển thị"
        boolean ai_suggested "do AI gợi ý"
    }

    ESSAY_SUBMISSION {
        string id PK
        string assignment_id FK "bài tập"
        string student_id FK "sinh viên nộp, mỗi sinh viên 1 bài nộp"
        string draft_text "bản nháp tự lưu mỗi 30 giây"
        datetime draft_saved_at "lần tự lưu nháp gần nhất"
        string content_text "nội dung bài làm gõ trực tiếp"
        string file_name "tệp đính kèm hiển thị, tối đa 20 MB"
        string storage_key "khóa định vị object trên S3/MinIO, rỗng nếu gõ trực tiếp"
        string file_checksum "mã băm SHA-256 kiểm tra toàn vẹn tệp"
        string file_type "pdf | jpg | jpeg | png"
        boolean is_handwritten "bài viết tay cần OCR"
        string ocr_text "văn bản nhận diện từ ảnh quét"
        decimal ocr_confidence "độ tin cậy OCR phần trăm, cờ vàng khi dưới 80"
        datetime submitted_at "lần nộp gần nhất, bản sau ghi đè bản trước"
        boolean is_late "nộp sau hạn nộp nhưng trước hạn đóng"
        datetime locked_at "thời điểm khóa bài để chấm"
        int version "optimistic locking chống auto-save ghi đè khi đã khóa"
        decimal max_similarity "tỷ lệ tương đồng cao nhất, cờ đỏ khi từ 80"
        int grading_retry_count "số lần dịch vụ AI tự thử lại, tối đa 3"
        datetime grading_started_at "thời điểm worker bắt đầu chấm để phát hiện treo"
        string grading_idempotency_key "khóa chống chấm trùng lặp"
        string grading_error "mã và lý do Chấm lỗi"
        decimal ai_total_score "tổng điểm AI đề xuất"
        decimal final_total_score "tổng điểm chốt thang 10"
        string approved_by FK "giảng viên duyệt điểm, giữ nguyên khi đổi giảng viên phụ trách"
        datetime approved_at "thời điểm duyệt"
        boolean changed_after_publish "điểm sửa sau công bố, hiển thị bôi đỏ"
        string status "not_submitted | no_submission | submitted | grading | pending_review | approved | grading_error | published | regrading | republished"
        datetime published_at "thời điểm công bố điểm của bài"
    }

    CRITERION_SCORE {
        string id PK
        string submission_id FK "bài nộp"
        string criterion_id FK "tiêu chí barem"
        decimal ai_score "điểm AI đề xuất, từ 0 đến điểm tối đa"
        string evidence_text "câu trích nguyên văn hoặc Không tìm thấy bằng chứng"
        string ai_feedback "nhận xét lý do cho hoặc trừ điểm"
        decimal final_score "điểm giảng viên chốt, bước 0.1"
        string lecturer_feedback "nhận xét giảng viên sau khi sửa"
        boolean is_manual "giảng viên chấm thủ công bài Chấm lỗi"
    }

    SIMILARITY_MATCH {
        string id PK
        string submission_id FK "bài đang xét"
        string matched_submission_id FK "bài đối ứng cùng bài tập"
        decimal similarity_percent "tỷ lệ tương đồng ngữ nghĩa, ghi nhận khi từ 80"
        string overlap_excerpt "mảng các đoạn trùng để bôi đỏ khi đối chiếu (JSONB)"
        boolean reviewed "giảng viên đã đánh dấu đã thẩm định"
        string reviewed_by FK "giảng viên thẩm định"
        datetime reviewed_at "thời điểm thẩm định"
    }

    REGRADE_REQUEST {
        string id PK
        string submission_id FK "bài nộp bị khiếu nại"
        string explanation "giải trình 20-1000 ký tự"
        datetime submitted_at "trong thời hạn phúc khảo"
        string status "pending | resolved"
        string decision "accepted | rejected"
        string lecturer_response "phản hồi tối thiểu 10 ký tự"
        string resolved_by FK "giảng viên xử lý"
        datetime resolved_at "thời điểm hoàn tất phúc khảo"
    }

    REGRADE_CRITERION {
        string id PK
        string request_id FK "đơn phúc khảo"
        string criterion_id FK "tiêu chí sinh viên khiếu nại"
    }

    SCORE_CHANGE_LOG {
        string id PK
        string submission_id FK "bài nộp được sửa điểm"
        string criterion_id FK "tiêu chí bị sửa"
        decimal old_score "điểm trước khi sửa"
        decimal new_score "điểm sau khi sửa"
        string reason "lý do hoặc phản hồi, tối thiểu 10 ký tự"
        string source "regrade | manual_adjust"
        string changed_by FK "giảng viên sửa"
        datetime changed_at "thời điểm sửa"
    }
```

## Entity Reference

| Entity | Purpose | Key attributes |
|--------|---------|----------------|
| `ESSAY_ASSIGNMENT` | Bài tập tự luận của một lớp: đề bài, đáp án mẫu, tệp PDF minh họa đề bài (tùy chọn), các mốc thời gian và thời hạn phúc khảo. | `class_id` (FK), `due_at`, `close_at`, `regrade_window_days`, `status` |
| `RUBRIC_CRITERION` | Tiêu chí barem phân cấp; 1-10 tiêu chí, tổng điểm tối đa bằng 10.0. | `assignment_id` (FK), `code`, `max_score` |
| `ESSAY_SUBMISSION` | Bài nộp duy nhất của mỗi sinh viên cho một bài tập; nộp lại ghi đè bản cũ cho tới khi khóa. | `assignment_id`, `student_id` (FK), `status`, `is_late`, `final_total_score` |
| `CRITERION_SCORE` | Điểm và bằng chứng theo từng tiêu chí: phần AI đề xuất và phần giảng viên chốt. | `submission_id`, `criterion_id` (FK), `ai_score`, `final_score`, `evidence_text` |
| `COURSE_OUTCOME` | *(Core LMS)* Chuẩn đầu ra của môn; mỗi tiêu chí barem gắn `01` chuẩn chính để đo độ phủ của bài tập tự luận. | `course_id` (FK), `code` |
| `SIMILARITY_MATCH` | Một cặp bài nộp nghi vấn đạo văn trong cùng bài tập, có trạng thái thẩm định. | `submission_id`, `matched_submission_id` (FK), `similarity_percent`, `reviewed` |
| `REGRADE_REQUEST` | Đơn phúc khảo của sinh viên và quyết định của giảng viên. | `submission_id` (FK), `explanation`, `decision`, `status` |
| `REGRADE_CRITERION` | Các tiêu chí được khiếu nại trong một đơn (ít nhất 1). | `request_id`, `criterion_id` (FK) |
| `SCORE_CHANGE_LOG` | Vết mỗi lần sửa điểm tiêu chí sau công bố, dùng để bôi đỏ và kiểm toán. | `submission_id`, `criterion_id` (FK), `old_score`, `new_score`, `source` |

## Notes & Assumptions

* **10 trạng thái bài nộp** lưu ở `ESSAY_SUBMISSION.status`, khớp danh sách của FC.CBTL.QLC: `not_submitted` (Chưa nộp), `no_submission` (Không nộp bài), `submitted` (Đã nộp), `grading` (Đang chấm), `pending_review` (Chờ GV duyệt), `approved` (Đã duyệt), `grading_error` (Chấm lỗi), `published` (Đã công bố), `regrading` (Đang phúc khảo), `republished` (Đã công bố lại).
* **Mỗi sinh viên một bài nộp cho mỗi bài tập** (cặp `assignment_id` + `student_id` duy nhất); nộp lại chỉ ghi đè nội dung trên cùng bản ghi, không tạo bản ghi mới (profile dự án: bản sau ghi đè và xóa bản trước).
* **Một đơn phúc khảo cho mỗi bài nộp** (BR-10) nên quan hệ là `||--o|`. Thời hạn phúc khảo suy ra từ `ESSAY_SUBMISSION.published_at` + `ESSAY_ASSIGNMENT.regrade_window_days`, không lưu riêng.
* **Cặp đạo văn lưu một lần cho mỗi cặp:** Áp dụng ràng buộc `CHECK (submission_id < matched_submission_id)` và `UNIQUE (submission_id, matched_submission_id)` để không bị chèn trùng `(A, B)` và `(B, A)`; cả hai bài cùng hiện cờ đỏ vì `max_similarity` của mỗi bài được cập nhật khi phát hiện cặp mới (BR-07). Tính toán cặp chạy qua async batch job (lọc sơ bộ bằng embedding trước khi đối chiếu chi tiết).
* **Bảo mật đáp án mẫu & Khóa đồng thời:** Bắt buộc tách DTO/projection riêng cho role `student` (tuyệt đối ẩn `ESSAY_ASSIGNMENT.model_answer`). Dùng cột `version` (optimistic locking) kết hợp điều kiện `locked_at IS NULL` để chặn auto-save/resubmit ghi đè khi bài đã khóa chấm. Các ràng buộc duy nhất ở DB: `ESSAY_SUBMISSION(assignment_id, student_id)`, `CRITERION_SCORE(submission_id, criterion_id)`, `REGRADE_REQUEST(submission_id)`.
* **Tệp minh họa đề bài (`prompt_attachment_*`, `FC.CBTL.TDB.08`) khác đáp án mẫu ở quyền xem** — hiện cho MỌI thành viên lớp, không ẩn với sinh viên. Ba cột luôn cùng `NULL` hoặc cùng có giá trị (không có nửa bộ). `prompt_attachment_key` không bao giờ ra khỏi Core: mọi client (kể cả giảng viên) chỉ nhận `prompt_attachment_name` + `prompt_attachment_size_bytes`, tải tệp qua tuyến stream riêng của Core.
* **Điểm sửa sau công bố** ghi một dòng `SCORE_CHANGE_LOG` cho mỗi tiêu chí thay đổi, đồng thời bật `changed_after_publish`. Từ chối phúc khảo giữ nguyên điểm nên không sinh dòng log, chỉ lưu `REGRADE_REQUEST.decision = rejected`.
* **Lịch sử người chấm khi đổi giảng viên giữa kỳ (MD.LMSC BR-04):** `ESSAY_SUBMISSION.approved_by` và `SCORE_CHANGE_LOG.changed_by` lưu đúng người đã duyệt/sửa điểm; đổi `COURSE_CLASS.instructor_id` chỉ chuyển quyền xử lý các bài chưa duyệt sang giảng viên mới, không ghi đè người chấm của bài đã công bố.
* **Gắn chuẩn đầu ra ở cấp tiêu chí barem (MD.LMSC BR-16):** một bài tự luận thường chạm nhiều chuẩn nên chuẩn được gắn ở từng `RUBRIC_CRITERION`, không gắn ở cả bài. Môn chưa khai chuẩn đầu ra thì `outcome_id` để rỗng và vẫn lập barem, chấm, công bố bình thường. `warn_form_mismatch` bật khi ma trận kiểm tra đánh giá của đề cương không đánh giá chuẩn đó bằng hình thức *Bài luận* — chỉ cảnh báo, không chặn.
* **Giá trị suy ra, không lưu:** độ phủ chuẩn đầu ra của một bài tập tự luận (mỗi chuẩn chiếm bao nhiêu điểm trên thang 10 và bao nhiêu tiêu chí) tính từ `RUBRIC_CRITERION.outcome_id` cùng `max_score` khi hiển thị.
* **Dung lượng tệp bài nộp** mặc định 20 MB, Admin chỉnh được 1-50 MB trong `SYSTEM_CONFIG` (MD.LMSC BR-10). Lớp đã kết thúc (`COURSE_CLASS.status = ended`) không nhận bài nộp hay đơn phúc khảo mới.
* **Giá trị suy ra, không lưu:** tổng điểm barem (cộng `RUBRIC_CRITERION.max_score`), phổ điểm lớp và tiến độ chấm (thống kê trên `ESSAY_SUBMISSION`).
* **Kiểm tra FK của linter:** các cột `created_by`, `student_id`, `matched_submission_id`, `reviewed_by`, `resolved_by`, `changed_by`, `approved_by` đặt tên theo vai trò nên linter không tự khớp được với thực thể cha; đã kiểm tay, mọi quan hệ trên sơ đồ đều có cột FK tương ứng.
* **Ranh giới microservice:** `USER_ACCOUNT`, `COURSE_CLASS` thuộc CSDL Core LMS; khóa trỏ sang là tham chiếu logic.
