# Use Case: Thiết lập barem, duyệt chấm tự luận AI và công bố điểm

> Scope: Tổng quan Phân hệ Chấm Tự luận theo Barem (`ai-essay-grading` trong `project-overview`) · Level: sea

## Primary Actor

Giảng viên (`Instructor`)

## Stakeholders & Interests

| Stakeholder | Interest |
|---|---|
| Sinh viên | Được chấm điểm công bằng dựa trên barem tiêu chí minh bạch, nhận đầy đủ bằng chứng trích dẫn và chỉ xem điểm sau khi Giảng viên đã rà soát công bố. |

## Trigger

Giảng viên tạo bài tập tự luận mới kèm barem tiêu chí chấm điểm, hoặc mở bảng bài nộp của lớp để rà soát điểm do AI đề xuất, công bố điểm hoặc giải quyết đơn phúc khảo.

## Preconditions

- Giảng viên đã đăng nhập hợp lệ và được phân công phụ trách lớp học phần.
- Tính năng Chấm tự luận theo barem đang được bật cho lớp học phần.

## Guarantees

- __Minimal Guarantee:__ Khi barem cấu hình không hợp tổng điểm hoặc thao tác duyệt gặp lỗi, điểm số chưa duyệt không bị công bố nhầm cho sinh viên; lịch sử chấm cũ vẫn được giữ nguyên.
- __Success Guarantee:__ Bài tập tự luận kèm barem hợp lệ (tổng 10.0 điểm) được xuất bản cho lớp; điểm chính thức chỉ hiển thị cho sinh viên sau khi Giảng viên phê duyệt và bấm Công bố điểm; mọi chỉnh sửa điểm sau công bố hoặc sau phúc khảo đều được lưu vết và đánh dấu trực quan.

## Main Success Scenario

1. Giảng viên mở lớp học phần, tạo bài tập tự luận mới với đề bài, hạn nộp, hạn đóng và bảng barem tiêu chí chi tiết (tổng điểm các tiêu chí bằng 10.0, có thể dùng tính năng AI gợi ý tiêu chí).
2. Khi sinh viên xác nhận nộp bài hoặc chạm hạn đóng, dịch vụ AI xử lý chấm sơ bộ bất đồng bộ qua hàng đợi: tính điểm đề xuất theo từng tiêu chí, trích xuất câu văn bằng chứng và tạo nhận xét.
3. Giảng viên mở không gian chấm bài hai cột, theo dõi các cảnh báo nghi vấn tương đồng giữa các bài (nếu có) và đối chiếu từng bài làm với điểm số cùng bằng chứng mà AI trích xuất.
4. Giảng viên chấp nhận mức điểm AI đề xuất hoặc tự chỉnh sửa lại điểm số và nhận xét từng tiêu chí.
5. Giảng viên bấm Duyệt và Công bố điểm cho các bài đã hoàn tất chấm.
6. Hệ thống chốt điểm chính thức (thang 10.0 làm tròn đến 1 chữ số thập phân), hiển thị điểm cho sinh viên và gửi thông báo nội bộ tới lớp.

## Extensions

__1a. Tổng điểm các tiêu chí trong barem không khớp với điểm tối đa của bài:__
- 1a1. Hệ thống chặn xuất bản bài tập và nhắc Giảng viên điều chỉnh điểm các tiêu chí sao cho bằng đúng tổng quy định.

__2a. Dịch vụ AI chấm lỗi sau 3 lần thử lại hoặc bài làm vượt quá độ dài xử lý:__
- 2a1. Hệ thống gắn trạng thái Chấm lỗi cho bài nộp đó, giữ lại khỏi danh sách công bố hàng loạt để Giảng viên bấm Chấm lại hoặc chấm thủ công.

__5a. Giảng viên tiếp nhận và xử lý đơn phúc khảo của sinh viên sau khi đã công bố điểm:__
- 5a1. Giảng viên mở đơn phúc khảo, xem tiêu chí được khiếu nại cùng giải trình của sinh viên, điều chỉnh điểm hoặc giữ nguyên rồi công bố lại kết quả.
- 5a2. Nếu điểm bị sửa sau khi đã công bố, hệ thống tô đỏ giá trị điểm mới trên màn hình quản lý của Giảng viên để dễ kiểm soát và gửi thông báo cập nhật cho sinh viên.

## Related Requirements

- `discovered — chưa có FR; sẽ liên kết khi chạy /srs`
- Tài liệu tổng quan: `docs/project-overview/brainstorms/gr2-ai-edtech-tong-quan.md` (Mục 5.3, 6.2), `docs/project-overview/srs/project-overview-userflow.md` (`SCR-10`, `SCR-12`, `SCR-14`).
- Đặc tả chi tiết phân hệ: `docs/ai-essay-grading/ai-essay-grading-brd.md`, `docs/ai-essay-grading/srs/ai-essay-grading-userflow.md`.

