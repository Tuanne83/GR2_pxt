---
type: srs-flows
feature: ai-quiz-generation
updated: 2026-11-17
---

# Quản lý trắc nghiệm (QLTN) — Flows

## Flow: Tiếp nhận yêu cầu sinh đề

**Trigger**: Giảng viên chọn tài liệu trong kho lớp và gửi cấu hình sinh đề
**Related UC**: [[../usecases/uc-generate-question-set.md]]
**Related FC**: `FC.QLTN.TBG`
**Related E**: E-QG-01, E-QG-02, E-QG-03, E-QG-04, E-QG-06
**Related flows**: tiếp nối bởi *Worker sinh đề và trả kết quả* bên dưới

```mermaid
sequenceDiagram
    actor GV as Giảng viên
    participant Core as Core LMS
    participant QG as Dịch vụ QLTN
    participant DB as CSDL QLTN
    participant MQ as RabbitMQ

    GV->>Core: Chọn tài liệu trong kho lớp, mở màn cấu hình
    Core-->>GV: Tên tệp, số trang, trạng thái bóc tách văn bản
    GV->>QG: Gửi cấu hình (số câu, tỷ lệ Bloom, phân bổ theo chuẩn đầu ra, khoảng trang)
    Note over QG: Kiểm định dạng và dung lượng tệp, lớp văn bản, tỷ lệ ký tự lỗi font, khoảng trang, tổng tỷ lệ Bloom
    QG->>DB: Kiểm số lần đã sinh đề từ tài liệu này

    alt Dữ liệu hợp lệ và tài liệu còn hạn mức
        QG->>DB: Tạo yêu cầu sinh đề, trạng thái Đang xử lý
        QG->>MQ: Đẩy tác vụ kèm khóa chống gửi trùng
        QG-->>GV: Xác nhận đã tiếp nhận, mở ngăn kéo Đang xử lý
        Note over GV,QG: Giảng viên đóng tab hoặc chuyển việc khác, tác vụ vẫn chạy phía máy chủ
    else A1 Dữ liệu đầu vào không hợp lệ
        QG-->>GV: Chặn và giữ nguyên màn hình kèm mã lỗi tương ứng
        Note over QG,GV: E-QG-01 sai định dạng hoặc quá 20 MB, E-QG-02 PDF scan không có lớp văn bản, E-QG-06 lỗi font quá 30 phần trăm, E-QG-03 khoảng trang ngoài phạm vi hoặc cách quá 100 trang, E-QG-04 tổng tỷ lệ Bloom khác 100 phần trăm
    else A2 Tài liệu đã dùng sinh đề đủ 20 lần
        QG-->>GV: Chặn yêu cầu, đề nghị tải lại hoặc chọn tài liệu khác
    end
```

---

## Flow: Worker sinh đề và trả kết quả

**Trigger**: Hàng đợi giao tác vụ sinh đề cho worker, sau khi luồng tiếp nhận đã đẩy tác vụ thành công
**Related UC**: [[../usecases/uc-generate-question-set.md]], [[../usecases/uc-review-save-question-set.md]]
**Related FC**: `FC.QLTN.TTD`, `FC.QLTN.DUY`
**Related E**: —
**Related flows**: nối tiếp *Tiếp nhận yêu cầu sinh đề* bên trên

```mermaid
sequenceDiagram
    actor GV as Giảng viên
    participant Core as Core LMS
    participant QG as Dịch vụ QLTN
    participant DB as CSDL QLTN
    participant Files as Kho tệp MinIO
    participant MQ as RabbitMQ
    participant W as AI Worker QLTN
    participant LLM as LLM API

    MQ->>W: Giao tác vụ sinh đề
    W->>Files: Lấy tệp bài giảng theo khóa định vị
    Files-->>W: Nội dung tệp
    Note over W: Bóc tách văn bản trong khoảng trang đã chọn
    W->>LLM: Yêu cầu sinh câu hỏi theo mức Bloom và chuẩn đầu ra

    alt LLM trả kết quả hợp lệ
        LLM-->>W: Bộ câu hỏi kèm đáp án và lời giải thích
        W->>DB: Ghi câu hỏi nháp, gán chuẩn theo ánh xạ chương của tài liệu
        W->>DB: Chuyển trạng thái sang Chờ duyệt và ghi nhật ký
        W->>MQ: Phát sự kiện hoàn tất
        MQ->>Core: Sự kiện tác vụ AI đã xong
        Core-->>GV: Thông báo trong ứng dụng, đã tạo xong bộ câu hỏi
        GV->>QG: Mở ngăn kéo hoặc bấm thông báo, thấy tác vụ Chờ duyệt kèm nút Mở duyệt
        GV->>QG: Bấm Mở duyệt, chuyển sang màn duyệt bộ câu hỏi
    else A3 LLM lỗi hoặc quá thời gian chờ, chưa đủ 3 lần
        LLM-->>W: Lỗi hoặc hết thời gian chờ
        W->>MQ: Trả tác vụ về hàng đợi, tăng số lần thử
        Note over W,MQ: Thử lại tối đa 3 lần, khoảng cách tăng dần
    else A4 Đã thử đủ 3 lần vẫn lỗi
        LLM-->>W: Lỗi ở lần thử cuối
        W->>DB: Chuyển trạng thái sang Lỗi sinh đề
        W->>MQ: Phát sự kiện thất bại
        MQ->>Core: Sự kiện tác vụ AI thất bại
        Core-->>GV: Thông báo lỗi kèm nút Thử lại giữ nguyên cấu hình và nút Hủy hoặc đổi tệp khác
    end
```
