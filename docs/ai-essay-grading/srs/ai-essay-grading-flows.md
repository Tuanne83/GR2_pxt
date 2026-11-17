---
type: srs-flows
feature: ai-essay-grading
updated: 2026-11-17
---

# Chấm bài tự luận theo barem (CBTL) — Flows

## Flow: Chấm bài tự luận bằng AI chạy ngầm

**Trigger**: Sinh viên xác nhận nộp để chấm, hoặc đồng hồ máy chủ chạm mốc Hạn đóng
**Related UC**: [[../usecases/uc-nop-bai-tap-tu-luan.md]], [[../usecases/uc-duyet-dieu-chinh-diem-bai-nop.md]]
**Related FC**: `FC.CBTL.LNB`, `FC.CBTL.CTD`, `FC.CBTL.QLC`
**Related E**: E-EG-06

```mermaid
sequenceDiagram
    actor SV as Sinh viên
    participant CB as Dịch vụ CBTL
    participant DB as CSDL CBTL
    participant Files as Kho tệp MinIO
    participant MQ as RabbitMQ
    participant W as AI Worker CBTL
    participant LLM as LLM API
    actor GV as Giảng viên

    SV->>CB: Xác nhận nộp để chấm, đồng ý khóa bài
    CB->>DB: Khóa bài vĩnh viễn, xóa nháp tạm, chuyển trạng thái Đang chấm
    Note over CB,DB: Thực hiện trong một giao dịch nguyên tử
    CB->>MQ: Đẩy tác vụ chấm kèm khóa chống chấm trùng
    CB-->>SV: Đã nộp bài thành công
    MQ->>W: Giao tác vụ chấm bài
    W->>DB: Kiểm khóa tác vụ, đảm bảo chỉ một tiến trình chấm đang chạy
    W->>Files: Lấy tệp bài nộp theo khóa định vị
    Files-->>W: Nội dung tệp

    alt Văn bản bóc tách hợp lệ, không quá 50.000 ký tự
        W->>DB: So khớp tương đồng với các bài nộp khác cùng bài tập
        DB-->>W: Tỷ lệ tương đồng cao nhất và bài đối ứng
        W->>LLM: Chấm theo từng tiêu chí barem, văn bản bài làm đã bao bọc cách ly
        Note over W,LLM: Bao bọc cách ly chống chèn chỉ thị vào tập lệnh chấm điểm

        alt LLM trả kết quả hợp lệ
            LLM-->>W: Điểm đề xuất, câu trích bằng chứng và nhận xét theo từng tiêu chí
            W->>DB: Kiểm trạng thái bài, giảng viên chưa chuyển Chấm thủ công hay Đã duyệt
            W->>DB: Lưu bảng điểm, bằng chứng, nhận xét và tỷ lệ tương đồng, chuyển Chờ duyệt
            W-->>GV: Cập nhật thanh tiến độ chấm của lớp theo thời gian thực
        else B2 Dịch vụ AI lỗi hoặc quá thời gian, chưa đủ 3 lần
            LLM-->>W: Lỗi hoặc hết thời gian chờ
            W->>MQ: Trả tác vụ về hàng đợi, tăng số lần thử
            Note over W,MQ: Thử lại ngầm tối đa 3 lần, khoảng cách tăng dần
        else B3 Đã thử đủ 3 lần vẫn lỗi
            W->>DB: Chuyển trạng thái sang Chấm lỗi kèm mã E-EG-06
            W-->>GV: Báo bài cần chấm thủ công
        end
    else B1 Văn bản vượt 50.000 ký tự hoặc tệp PDF không đọc được văn bản
        W->>DB: Chuyển trạng thái sang Chấm lỗi kèm mã E-EG-06
        W-->>GV: Báo bài cần chấm thủ công
    end
```
