---
type: srs-states
feature: project-overview
updated: 2026-11-17
---

# Tổng quan hệ thống — States

## State: CourseSyllabus

**Related entity**: CourseSyllabus (`srs/project-overview-erd.md`)
**Related UC**: [[../usecases/uc-manage-class-materials.md]]
**Related FC**: `FC.LMSC.CDR`
**Related E**: E-LM-13, E-LM-14, E-LM-15

```mermaid
stateDiagram-v2
    state "Đang tải lên" as Uploading
    state "Chờ xử lý" as Queued
    state "Đang xử lý" as Processing
    state "Chờ duyệt" as PendingReview
    state "Đã duyệt" as Approved
    state "Lỗi xử lý" as Failed
    state "Đã hủy" as Cancelled
    state "Đã thay thế" as Replaced

    [*] --> Uploading : giảng viên chọn tệp đề cương
    Uploading --> Queued : tệp hợp lệ, lưu kho và đẩy tác vụ bóc tách
    Queued --> Processing : worker nhận tác vụ
    Processing --> PendingReview : AI bóc tách xong ba bảng của đề cương
    Processing --> Failed : gián đoạn sau 3 lần tự thử lại
    Failed --> Queued : giảng viên bấm Thử lại
    PendingReview --> Approved : giảng viên sửa và duyệt danh sách
    PendingReview --> Cancelled : giảng viên bấm Hủy kết quả bóc tách
    Approved --> Replaced : đề cương bản mới được duyệt
    Cancelled --> [*]
    Failed --> [*] : giảng viên bỏ qua và nhập chuẩn bằng tay
    Replaced --> [*]
    Approved --> [*] : còn hiệu lực cho tới khi có bản thay thế

    note right of PendingReview
        Kết quả bóc tách chưa có hiệu lực.
        Đề cương và chuẩn đầu ra của bản
        trước vẫn dùng bình thường.
    end note
```

### Invalid transitions

| Từ | Sang | Vì sao không được |
|---|---|---|
| Đang tải lên | Chờ duyệt | Tệp sai định dạng hoặc quá dung lượng bị chặn ngay, không tạo bản ghi đề cương (`E-LM-13`) |
| Chờ duyệt | Đã thay thế | Chỉ bản đã duyệt mới bị bản sau thay thế; bản chờ duyệt thì hủy chứ không thay thế |
| Đã duyệt | Đang xử lý | Muốn bóc tách lại phải tải bản mới, không xử lý lại bản đã duyệt |
| Đã hủy, Đã thay thế | mọi trạng thái | Hai trạng thái này là kết cục cuối, bản ghi không quay lại vòng đời |
