---
type: srs-states
feature: ai-essay-grading
updated: 2026-11-17
---

# Chấm bài tự luận theo barem (CBTL) — States

## State: EssaySubmission

**Related entity**: EssaySubmission (`srs/ai-essay-grading-erd.md`)
**Related UC**: [[../usecases/uc-nop-bai-tap-tu-luan.md]], [[../usecases/uc-duyet-dieu-chinh-diem-bai-nop.md]], [[../usecases/uc-cong-bo-bang-diem-tu-luan.md]], [[../usecases/uc-giai-quyet-phuc-khao-tu-luan.md]]
**Related FC**: `FC.CBTL.LNB`, `FC.CBTL.CTD`, `FC.CBTL.KGC`, `FC.CBTL.CBD`, `FC.CBTL.GPK`
**Related E**: E-EG-02, E-EG-03, E-EG-06

```mermaid
stateDiagram-v2
    state "Chưa nộp" as NotSubmitted
    state "Không nộp bài" as NoSubmission
    state "Đã nộp" as Submitted
    state "Đang chấm" as Grading
    state "Chờ giảng viên duyệt" as PendingReview
    state "Chấm lỗi" as GradingError
    state "Đã duyệt" as Approved
    state "Đã công bố" as Published
    state "Đang phúc khảo" as Regrading
    state "Đã công bố lại" as Republished

    [*] --> NotSubmitted : giảng viên xuất bản bài tập
    NotSubmitted --> Submitted : sinh viên nộp bài trước hạn đóng
    Submitted --> Submitted : nộp đè bản mới, xác nhận hộp thoại ghi đè
    Submitted --> Grading : sinh viên bấm Xác nhận nộp để chấm
    Submitted --> Grading : chạm hạn đóng, hệ thống tự khóa và đẩy hàng đợi
    NotSubmitted --> NoSubmission : chạm hạn đóng mà chưa nộp gì
    Grading --> PendingReview : AI chấm xong, lưu bảng điểm và bằng chứng
    Grading --> GradingError : lỗi AI sau 3 lần thử hoặc bài vượt ngưỡng xử lý
    GradingError --> Grading : giảng viên bấm Chấm lại bằng AI
    GradingError --> Approved : giảng viên chấm thủ công và lưu đánh giá
    PendingReview --> Approved : giảng viên duyệt điểm trên không gian 2 cột
    Approved --> Published : giảng viên công bố điểm cả lớp
    Published --> Published : giảng viên sửa điểm khi phát hiện chấm sót, bôi đỏ
    Published --> Regrading : sinh viên gửi đơn phúc khảo trong thời hạn
    Regrading --> Republished : giảng viên hoàn tất phúc khảo kèm phản hồi
    NoSubmission --> [*]
    Published --> [*] : hết thời hạn phúc khảo
    Republished --> [*]

    note right of GradingError
        Giảng viên chọn một trong hai:
        chấm lại bằng AI, hoặc tự chấm
        thủ công không cần trích dẫn tự động.
    end note
```

### Invalid transitions

| Từ | Sang | Vì sao không được |
|---|---|---|
| Đang chấm, Chờ giảng viên duyệt, Đã duyệt, Đã công bố, Đang phúc khảo, Đã công bố lại | Đã nộp | Bài đã khóa, sinh viên không nộp lại được (`E-EG-02`) |
| Chưa nộp | Đã nộp | Sau hạn đóng không nhận bài nộp mới (`E-EG-03`) |
| Không nộp bài | Đã nộp, Đang chấm | Hết hạn đóng mà không có bài, không có gì để chấm |
| Đã công bố, Đã công bố lại | Đang chấm | Điểm đã công bố chỉ sửa qua phúc khảo hoặc điều chỉnh có lưu vết, không chấm lại bằng AI |
| Đang phúc khảo | Đã công bố | Phúc khảo luôn kết thúc ở Đã công bố lại, kể cả khi giữ nguyên điểm |
