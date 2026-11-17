---
type: srs-states
feature: ai-quiz-generation
updated: 2026-11-17
---

# Quản lý trắc nghiệm (QLTN) — States

## State: QuestionSet

**Related entity**: QuestionSet (`srs/ai-quiz-generation-erd.md`)
**Related UC**: [[../usecases/uc-generate-question-set.md]], [[../usecases/uc-review-save-question-set.md]]
**Related FC**: `FC.QLTN.TBG`, `FC.QLTN.TTD`, `FC.QLTN.DUY`, `FC.QLTN.LNH`
**Related E**: E-QG-01, E-QG-02, E-QG-03, E-QG-04, E-QG-06, E-QG-08

```mermaid
stateDiagram-v2
    state "Đang tải lên" as Uploading
    state "Chờ xử lý" as Queued
    state "Đang sinh" as Processing
    state "Chờ duyệt" as PendingReview
    state "Đã lưu ngân hàng" as Approved
    state "Lỗi sinh đề" as Failed
    state "Đã hủy" as Cancelled

    [*] --> Uploading : giảng viên tải tệp hoặc chọn tài liệu trong kho lớp
    Uploading --> Queued : cấu hình hợp lệ, đẩy tác vụ vào hàng đợi
    Queued --> Processing : worker nhận tác vụ
    Processing --> PendingReview : AI trả bộ câu hỏi nháp
    Processing --> Failed : lỗi hoặc quá hạn sau 3 lần tự thử lại
    Failed --> Queued : giảng viên bấm Thử lại, giữ nguyên cấu hình
    Failed --> Cancelled : giảng viên bấm Hủy hoặc đổi tệp khác
    PendingReview --> Approved : giảng viên duyệt và lưu vào ngân hàng câu hỏi
    Uploading --> Cancelled : giảng viên đóng trình duyệt khi đang tải tệp
    Processing --> Cancelled : giảng viên đóng trình duyệt khi đang sinh
    Approved --> [*]
    Cancelled --> [*]

    note right of PendingReview
        Khóa chỉnh sửa cấp cho một giảng viên,
        hết hạn sau 15 phút không thao tác,
        gia hạn tối đa 3 lần.
    end note
```

### Invalid transitions

| Từ | Sang | Vì sao không được |
|---|---|---|
| Đang tải lên | Chờ duyệt | Cấu hình sai bị chặn ngay khi gửi, không tạo tác vụ (`E-QG-01` đến `E-QG-04`, `E-QG-06`) |
| Chờ duyệt | Đã lưu ngân hàng | Không lưu được khi còn câu chưa chọn đáp án đúng, hoặc còn câu chưa gắn chuẩn đầu ra ở môn đã khai chuẩn (`E-QG-08`) |
| Đã lưu ngân hàng | Đang sinh | Bộ đã vào ngân hàng thì sinh lại là tạo yêu cầu mới, không tái dùng bản ghi cũ |
| Đã hủy | mọi trạng thái | Tác vụ đã hủy bị dọn sạch dữ liệu dở dang, không khôi phục |
