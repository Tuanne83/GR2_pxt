---
type: srs-flows
feature: project-overview
updated: 2026-11-17
---

# Tổng quan hệ thống — Flows

## Flow: Gỡ tài liệu học phần và đồng bộ sang các phân hệ AI

**Trigger**: Giảng viên phụ trách lớp bấm Gỡ tài liệu trong kho tài liệu của lớp
**Related UC**: [[../usecases/uc-manage-class-materials.md]]
**Related FC**: `FC.LMSC.TLH`, `FC.TGAR.KTT`
**Related E**: E-TR-01

```mermaid
sequenceDiagram
    actor GV as Giảng viên
    participant Core as Core LMS
    participant CoreDB as CSDL Core
    participant Files as Kho tệp MinIO
    participant MQ as RabbitMQ
    participant TG as Dịch vụ TGAR
    participant Qdrant as Qdrant

    GV->>Core: Bấm Gỡ tài liệu
    Core->>CoreDB: Đếm phạm vi ảnh hưởng của tài liệu
    CoreDB-->>Core: Số câu trả lời chuẩn, số chặng lộ trình, số câu hỏi đang trích dẫn
    Core-->>GV: Hộp thoại liệt kê ảnh hưởng, chờ xác nhận

    alt Giảng viên xác nhận gỡ
        Core->>CoreDB: Chuyển tài liệu sang Đã gỡ, xóa mềm
        Note over Core,Files: Tệp gốc vẫn giữ trong kho, không xóa vật lý
        Core->>CoreDB: Ghi nhật ký kiểm toán
        Core->>MQ: Phát sự kiện tài liệu đã bị gỡ
        Core-->>GV: Làm mới danh sách, tài liệu không còn hiển thị với sinh viên
        MQ->>TG: Sự kiện tài liệu đã bị gỡ
        TG->>Qdrant: Thu hồi toàn bộ đoạn chỉ mục của tài liệu khỏi tập tìm kiếm
        TG->>TG: Chuyển câu trả lời chuẩn chỉ tham chiếu tài liệu này sang Tạm ngưng
        Note over TG: Giữ nguyên đoạn trích và số trang đã lưu cho các câu trả lời lịch sử

        opt Lớp không còn tài liệu nào Đã sẵn sàng
            TG-->>GV: Cổng hỏi đáp của sinh viên chuyển sang tạm khóa, mã E-TR-01
        end
    else Giảng viên hủy thao tác
        Core-->>GV: Đóng hộp thoại, giữ nguyên tài liệu
    end
```
