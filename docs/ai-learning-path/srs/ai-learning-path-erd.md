---
type: srs-erd
feature: ai-learning-path
updated: 2026-11-15
---

# Lộ trình học tập cá nhân hóa (LTHT) — Entity Relationship Diagram

> Scope: Dữ liệu của module LTHT — lộ trình theo phiên bản của từng sinh viên trong một lớp, tác vụ sinh và tái cân bằng chạy ngầm, các chặng tuần gắn chương của môn, bài kiểm chứng năng lực bốc từ ngân hàng câu hỏi QLTN. Thực thể Core LMS và QLTN chỉ hiện ở mức khung.

## Diagram

```mermaid
erDiagram
    COURSE_CLASS ||--o{ CLASS_ENROLLMENT : "danh sách lớp"
    CLASS_ENROLLMENT ||--o{ LEARNING_PATH : "lộ trình của ghi danh"
    CLASS_ENROLLMENT ||--o{ PATH_JOB : "yêu cầu của ghi danh"
    LEARNING_PATH |o--o{ PATH_JOB : "có thể là kết quả"
    LEARNING_PATH ||--|{ PATH_TOPIC : "chia chặng tuần"
    COURSE_TOPIC ||--o{ PATH_TOPIC : "ứng với chương"
    COURSE_MATERIAL |o--o{ PATH_TOPIC : "giao đọc"
    PATH_TOPIC ||--o{ MASTERY_ATTEMPT : "có lượt kiểm chứng"
    MASTERY_ATTEMPT ||--|{ MASTERY_ANSWER : "gồm 5-10 câu"
    QUESTION_VERSION ||--o{ MASTERY_ANSWER : "bốc từ ngân hàng"

    COURSE_CLASS {
        string id PK
        string semester_id FK "học kỳ, dùng tính hạn mức 3 lần mỗi kỳ"
        string class_code "mã lớp học phần"
        boolean ai_path_enabled "cờ cấp lớp Lộ trình học tập"
        string status "active | ended"
    }

    CLASS_ENROLLMENT {
        string id PK
        string class_id FK "lớp học phần"
        string student_id FK "sinh viên"
        string status "studying | withdrawn"
    }

    COURSE_TOPIC {
        string id PK
        string course_id FK "môn học"
        string name "tên chương hoặc chủ đề"
    }

    COURSE_MATERIAL {
        string id PK
        string class_id FK "kho tài liệu của lớp"
        string file_name "tên tệp bài giảng"
    }

    QUESTION_VERSION {
        string id PK
        string question_id FK "câu hỏi trong ngân hàng QLTN"
        int version_no "phiên bản"
    }

    LEARNING_PATH {
        string id PK
        string enrollment_id FK "ghi danh của sinh viên trong lớp"
        string student_id FK "sinh viên (read-replica từ ghi danh để tự chủ truy vấn)"
        string class_id FK "lớp học phần (read-replica)"
        string semester_id FK "học kỳ (read-replica kiểm tra hạn mức)"
        int version_no "1, 2, 3, mỗi kỳ tối đa 3 bản"
        decimal target_score "điểm mục tiêu 5.0-10.0, bước 0.5"
        int duration_weeks "thời hạn 1-16 tuần, gồm cả số tuần gia hạn"
        int hours_per_week "quỹ giờ tự học 1-40 giờ mỗi tuần"
        decimal progress_percent "phần trăm chủ đề đã hoàn thành"
        string status "active | completed | archived"
        datetime created_at "thời điểm sinh thành công"
        datetime completed_at "hoàn thành chủ đề cuối"
        datetime archived_at "chuyển lưu trữ khi bản mới sinh thành công"
    }

    PATH_JOB {
        string id PK
        string enrollment_id FK "ghi danh của sinh viên yêu cầu"
        string student_id FK "sinh viên (read-replica)"
        string class_id FK "lớp học phần (read-replica)"
        string path_id FK "lộ trình được tạo hoặc được tái cân bằng"
        string job_type "create | recreate | rebalance"
        string idempotency_key "khóa chống gửi trùng"
        string correlation_id "mã truy vết xuyên service"
        decimal target_score "tham số giữ lại để Thử lại không phải nhập lại"
        int duration_weeks "tham số mục tiêu"
        int hours_per_week "tham số mục tiêu"
        int extend_weeks "số tuần gia hạn khi tái cân bằng"
        int retry_count "số lần tự thử lại, mặc định tối đa 3 từ SYSTEM_CONFIG"
        string status "queued | processing | succeeded | failed"
        string error_code "E-LP-04 khi thất bại"
        datetime created_at "thời điểm gửi yêu cầu"
        datetime started_at "thời điểm worker bắt đầu xử lý"
        datetime heartbeat_at "nhịp sống worker để phát hiện treo"
        datetime finished_at "thời điểm kết thúc"
    }

    PATH_TOPIC {
        string id PK
        string path_id FK "thuộc lộ trình"
        string topic_id FK "chương hoặc chủ đề của môn"
        int week_no "tuần thứ mấy"
        int order_no "thứ tự mở khóa"
        datetime due_at "hạn hoàn thành tuần"
        string material_id FK "tài liệu giao đọc"
        int page_from "trang bắt đầu cần đọc"
        int page_to "trang kết thúc cần đọc"
        boolean reading_viewed "đã mở tài liệu"
        string suggested_questions "1-3 câu gợi ý hỏi Trợ giảng (JSONB/TEXT[])"
        string status "locked | learning | needs_review | completed"
        int consecutive_fail_count "số lần trượt liên tiếp, về 0 khi đạt"
        decimal best_score "điểm kiểm chứng cao nhất"
        string completion_mode "passed | self_confirmed"
        datetime completed_at "thời điểm hoàn thành"
    }

    MASTERY_ATTEMPT {
        string id PK
        string path_topic_id FK "chặng đang kiểm chứng"
        int question_count "số câu bốc được 5-10"
        string status "in_progress | submitted"
        datetime started_at "thời điểm bắt đầu, làm trong 15 phút"
        datetime submitted_at "thời điểm nộp"
        string submit_mode "manual | auto_timeout"
        int correct_count "số câu đúng"
        decimal score "điểm thang 10, làm tròn 1 chữ số"
        boolean passed "đạt khi từ 7.0"
        boolean is_review "làm lại để ôn chủ đề đã hoàn thành"
    }

    MASTERY_ANSWER {
        string id PK
        string attempt_id FK "thuộc lượt kiểm chứng"
        string question_version_id FK "câu nhãn Quiz tuần của chủ đề"
        int order_no "thứ tự trong đề"
        string selected_labels "mảng các lựa chọn đã chọn sắp xếp chuẩn (TEXT[])"
        boolean is_correct "đúng khi chọn đủ và chỉ đúng tập đáp án đúng"
        datetime saved_at "thời điểm lưu lựa chọn gần nhất"
    }
```

## Entity Reference

| Entity | Purpose | Key attributes |
|--------|---------|----------------|
| `LEARNING_PATH` | Một phiên bản lộ trình của sinh viên trong một lớp; bản cũ chuyển lưu trữ khi bản mới sinh thành công. | `enrollment_id` (FK), `version_no`, `target_score`, `status` |
| `PATH_JOB` | Tác vụ chạy ngầm sinh mới, tạo lại hoặc tái cân bằng; giữ tham số để thử lại. | `enrollment_id`, `path_id` (FK), `job_type`, `status` |
| `PATH_TOPIC` | Một chặng tuần gắn chương của môn, có nhiệm vụ đọc, câu gợi ý và trạng thái mở khóa. | `path_id`, `topic_id`, `material_id` (FK), `status`, `consecutive_fail_count` |
| `MASTERY_ATTEMPT` | Một lượt làm bài kiểm chứng năng lực của chặng. | `path_topic_id` (FK), `score`, `passed` |
| `MASTERY_ANSWER` | Câu hỏi được bốc ngẫu nhiên và lựa chọn của sinh viên. | `attempt_id`, `question_version_id` (FK), `is_correct` |

## Notes & Assumptions

* **Lộ trình gắn với bản ghi ghi danh:** `LEARNING_PATH` và `PATH_JOB` trỏ vào `CLASS_ENROLLMENT` (đúng FC.LMSC.GDS.06), suy ra sinh viên, lớp và học kỳ qua đó. Sinh viên rút lớp rồi được thêm lại sẽ khôi phục cùng bản ghi ghi danh nên lộ trình cũ vẫn còn.
* **Hạn mức 3 lần mỗi kỳ (BR-03) suy ra, không lưu bộ đếm:** số lượt đã dùng = số bản `LEARNING_PATH` của bản ghi ghi danh đó (mỗi sinh viên chỉ có một ghi danh cho một lớp trong học kỳ).
* **Lớp đã kết thúc (MD.LMSC BR-06):** khi `COURSE_CLASS.status = ended`, không tạo lượt kiểm chứng mới để mở khóa chặng; lộ trình và lịch sử vẫn xem được. Tác vụ lỗi không sinh bản mới nên không bị trừ lượt; tái cân bằng cập nhật bản hiện hành nên cũng không trừ.
* **Một tác vụ đang chạy cho mỗi sinh viên trong một lớp (BR-04):** tối đa một `PATH_JOB` ở trạng thái `queued` hoặc `processing` cho mỗi `enrollment_id` (áp dụng partial unique index `WHERE status IN ('queued', 'processing')`). Hệ thống sử dụng `started_at`, `heartbeat_at` và timeout reaper để giải phóng job kẹt khi AI worker crash; `retry_count` tối đa lấy từ `SYSTEM_CONFIG` (mặc định `3`, khoảng `1–5`).
* **Ràng buộc chống mở nhiều lượt kiểm chứng song song:** Partial unique index `MASTERY_ATTEMPT(path_topic_id) WHERE status = 'in_progress'` ngăn sinh viên mở đồng thời nhiều lượt để reroll đề; `PATH_TOPIC` dùng khóa dòng `SELECT ... FOR UPDATE` khi cập nhật `consecutive_fail_count`.
* **Tạo lại nguyên tử (BR-11):** chỉ khi `PATH_JOB` loại `recreate` thành công mới tạo bản `LEARNING_PATH` mới và chuyển bản cũ sang `archived`. Các `PATH_TOPIC` của bản cũ giữ nguyên để xem lại trong ngăn kéo lịch sử.
* **Cờ Cần trợ giúp (BR-08) suy ra:** sinh viên có cờ khi lộ trình hiện hành có ít nhất một `PATH_TOPIC` với `consecutive_fail_count` từ 3 trở lên; tự gỡ khi bộ đếm về 0. Biểu đồ nhiệt chủ đề yếu của giảng viên thống kê `MASTERY_ATTEMPT` theo `COURSE_TOPIC`.
* **Bài kiểm chứng bốc từ ngân hàng QLTN:** chỉ lấy câu có nhãn Đánh giá quá trình (Quiz tuần) thuộc đúng `topic_id` của chặng; không lấy câu Đề thi chính thức. Chấm theo luật đúng toàn bộ đáp án như QLTN: câu nhiều đáp án chỉ đúng khi chọn đủ và chỉ đúng tập đáp án đúng.
* **Điều kiện tạo lộ trình (BR-01)** đọc từ `QUIZ_ATTEMPT` của QLTN (đã nộp ít nhất một bài kiểm tra trắc nghiệm trong lớp); dữ liệu chẩn đoán lấy từ `ATTEMPT_ANSWER` sai. Không có khóa lưu trong LTHT cho việc này.
* **Hỏi Trợ giảng từ chặng tuần** tạo phiên trò chuyện ở module TGAR (`CHAT_SESSION.path_topic_id`), tính vào hạn mức 50 câu/ngày của TGAR.
* **Chuẩn đầu ra đi theo câu hỏi, KHÔNG lưu thêm ở LTHT (MD.LTHT BR-13):** bài kiểm chứng bốc câu từ ngân hàng QLTN qua `MASTERY_ANSWER.question_version_id`, nên chuẩn đầu ra của từng câu đã nằm sẵn ở `QUESTION.outcome_id` bên QLTN — LTHT không thêm cột nào. Chặng tuần gắn `topic_id`, mà chương đã ánh xạ sang chuẩn trong đề cương (`TOPIC_OUTCOME` của Core), nên biết được mỗi chặng phục vụ chuẩn nào mà không cần lưu lại.
* **Giá trị suy ra, không lưu:** mức làm chủ theo chuẩn đầu ra của một sinh viên (mỗi chuẩn đã trả lời đúng bao nhiêu trên tổng số câu đã làm) tính từ `MASTERY_ANSWER.is_correct` ghép với chuẩn của câu hỏi tương ứng; độ phủ chuẩn của cả lộ trình tính từ các chương của `PATH_TOPIC`.
* **Nhịp sống worker ghi ở PostgreSQL, KHÔNG tách sang Redis:** `PATH_JOB.heartbeat_at` chỉ phát sinh khi có tác vụ tạo hoặc tái cân bằng lộ trình đang chạy (vài chục tác vụ lúc cao điểm, mỗi tác vụ ghi cách nhau hàng chục giây) nên tải ghi nhỏ hơn nhiều bậc so với `USER_SESSION.last_active_at` của Core — không cần chống rung hay tách kho. Giữ ở PostgreSQL còn cho phép reaper quét bằng một câu truy vấn đơn giản trên chính bảng tác vụ và cập nhật trạng thái trong cùng giao dịch; nếu để ở Redis, một lần Redis khởi động lại sẽ làm mọi tác vụ đang chạy trông như đã treo.
* **Kiểm tra FK của linter:** các cột `student_id`, `enrollment_id`, `path_id`, `material_id`, `question_version_id` đặt tên theo vai trò hoặc viết gọn nên linter có thể không tự khớp với thực thể cha; đã kiểm tay, mọi quan hệ trên sơ đồ đều có cột FK tương ứng.
* **Ranh giới microservice:** `COURSE_CLASS`, `CLASS_ENROLLMENT`, `COURSE_TOPIC`, `COURSE_MATERIAL` thuộc Core LMS; `QUESTION_VERSION` thuộc service QLTN. `LEARNING_PATH` và `PATH_JOB` lưu thêm `student_id`, `class_id`, `semester_id` dạng read-replica để tự chủ truy vấn mà không cần join chéo DB. Các khóa trỏ sang là tham chiếu logic.
