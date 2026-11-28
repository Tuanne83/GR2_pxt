---
type: srs-flows
feature: ai-tutor-rag
updated: 2026-11-17
---

# Trợ giảng ảo hỏi đáp tài liệu (TGAR) — Flows

## Flow: Hỏi đáp học liệu có dẫn nguồn

**Trigger**: Sinh viên nhập câu hỏi 5 đến 1.000 ký tự và gửi tại màn hình Trợ giảng
**Related UC**: [[../usecases/uc-hoi-dap-tai-lieu.md]]
**Related FC**: `FC.TGAR.HDS`, `FC.TGAR.GHM`, `FC.TGAR.TDP`
**Related E**: E-TR-01, E-TR-02, E-TR-03, E-TR-05

```mermaid
sequenceDiagram
    actor SV as Sinh viên
    participant TG as Dịch vụ TGAR
    participant Redis as Redis
    participant DB as CSDL TGAR
    participant Qdrant as Qdrant
    participant LLM as LLM API

    SV->>TG: Gửi câu hỏi 5 đến 1.000 ký tự
    TG->>DB: Kiểm kho tri thức của lớp có ít nhất một tài liệu Đã sẵn sàng
    TG->>Redis: Kiểm và tạm giữ một lượt trong hạn mức ngày

    break C4 Kho tri thức chưa sẵn sàng hoặc đã hết hạn mức ngày
        TG-->>SV: Khóa ô nhập kèm mã E-TR-01 hoặc E-TR-02 và đồng hồ đếm ngược đến 00:00
    end

    TG->>Qdrant: Đối chiếu câu hỏi với các câu trả lời chuẩn đã ghim

    break C1 Khớp câu trả lời chuẩn từ 0.80 trở lên
        Qdrant-->>TG: Câu trả lời chuẩn khớp nhất
        TG-->>SV: Trả câu trả lời chuẩn kèm nhãn phê duyệt của giảng viên
        TG->>DB: Lưu lượt hỏi đáp, ghi nhận chủ đề ẩn danh
    end

    TG->>Qdrant: Tìm 3 đến 5 đoạn tương đồng nhất, lọc theo đúng lớp học phần
    Qdrant-->>TG: Các đoạn kèm điểm tương đồng, tên tài liệu và số trang

    break C2 Tầng 1, lọc thô, điểm tương đồng cao nhất dưới ngưỡng hiệu chỉnh theo mô hình nhúng
        TG->>Redis: Hoàn trả lượt hỏi vừa tạm giữ
        TG-->>SV: Thông báo ngoài phạm vi tài liệu lớp, mã E-TR-03
        TG->>DB: Ghi nhận ẩn danh một lượt hỏi ngoài phạm vi
    end

    Note over TG: Bao bọc cách ly câu hỏi chống bẻ khóa chỉ thị, ghép tối đa 5 lượt gần nhất
    TG->>LLM: Yêu cầu xác nhận đoạn trích có căn cứ trả lời, rồi sinh theo chế độ sư phạm đã phân loại

    alt LLM xác nhận có căn cứ, phản hồi trong 30 giây
        LLM-->>TG: Truyền câu trả lời theo luồng, chỉ dựa trên đoạn trích
        TG-->>SV: Hiển thị dần câu trả lời kèm huy hiệu chế độ sư phạm
        TG->>DB: Lưu lượt hỏi đáp, thẻ trích dẫn tên tài liệu và trang, chủ đề ẩn danh
        TG-->>SV: Đính thẻ trích dẫn tương tác và gợi ý câu hỏi tiếp theo
    else C2b Tầng 2, LLM xác nhận đoạn trích không chứa căn cứ trả lời
        TG->>Redis: Hoàn trả lượt hỏi vừa tạm giữ
        TG-->>SV: Thông báo ngoài phạm vi tài liệu lớp, mã E-TR-03
        TG->>DB: Ghi nhận ẩn danh một lượt hỏi ngoài phạm vi
    else C3 Quá 30 giây hoặc dịch vụ AI gián đoạn
        TG->>Redis: Hoàn trả lượt hỏi vừa tạm giữ
        TG-->>SV: Thông báo hệ thống phản hồi chậm kèm nút Thử lại, mã E-TR-05
    end
```
