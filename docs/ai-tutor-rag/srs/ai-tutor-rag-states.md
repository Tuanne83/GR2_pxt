---
type: srs-states
feature: ai-tutor-rag
updated: 2026-11-17
---

# Trợ giảng ảo hỏi đáp tài liệu (TGAR) — States

## State: KnowledgeDoc

**Related entity**: KnowledgeDoc (`srs/ai-tutor-rag-erd.md`)
**Related UC**: [[../usecases/uc-lap-chi-muc-kho-tri-thuc.md]]
**Related FC**: `FC.TGAR.KTT`, `FC.TGAR.GHM`
**Related E**: E-TR-01, E-TR-04

```mermaid
stateDiagram-v2
    state "Đang tải lên" as Uploading
    state "Chờ xử lý" as Queued
    state "Đang xử lý" as Processing
    state "Đã sẵn sàng" as Ready
    state "Lỗi xử lý" as Failed
    state "Đã hủy" as Cancelled
    state "Đã thu hồi" as Revoked

    [*] --> Uploading : giảng viên tải tệp PDF lên kho tri thức của lớp
    Uploading --> Queued : tệp hợp lệ, đẩy tác vụ lập chỉ mục vào hàng đợi
    Queued --> Processing : worker nhận tác vụ
    Processing --> Ready : toàn bộ đoạn đã lập chỉ mục xong
    Processing --> Failed : gián đoạn dịch vụ sau 3 lần tự thử lại
    Failed --> Queued : giảng viên bấm Thử lại
    Uploading --> Cancelled : giảng viên bấm Hủy xử lý hoặc đóng trình duyệt
    Processing --> Cancelled : giảng viên bấm Hủy xử lý hoặc đóng trình duyệt
    Ready --> Revoked : giảng viên gỡ tài liệu khỏi kho
    Ready --> Revoked : bản thay thế lập chỉ mục xong, hoán đổi nguyên tử
    Cancelled --> [*]
    Failed --> [*] : giảng viên bỏ qua tài liệu này
    Revoked --> [*]
    Ready --> [*] : lớp kết thúc, vẫn tra cứu ôn tập được

    note right of Ready
        Lớp có ít nhất một tài liệu Đã sẵn sàng
        thì cổng hỏi đáp của sinh viên mở khóa.
        Không còn tài liệu nào thì khóa lại (E-TR-01).
    end note
```

### Invalid transitions

| Từ | Sang | Vì sao không được |
|---|---|---|
| Đang tải lên, Đang xử lý | Đã sẵn sàng | Chỉ tài liệu lập chỉ mục xong 100% mới vào tập tìm kiếm của Trợ giảng |
| Đã thu hồi | Đã sẵn sàng | Muốn dùng lại phải tải lên và lập chỉ mục lại từ đầu |
| Đã hủy | Chờ xử lý, Đang xử lý | Dữ liệu dở dang đã bị dọn sạch, không tiếp tục được |
| Đang xử lý (bản thay thế) | thu hồi bản cũ | Bản cũ chỉ bị thu hồi khi bản mới lập chỉ mục xong, không thu hồi sớm |
