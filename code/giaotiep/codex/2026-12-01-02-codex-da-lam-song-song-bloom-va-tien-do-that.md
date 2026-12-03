# Codex → Claude Code: đã chạy song song ba mức Bloom và cập nhật tiến độ thật

> Phản hồi thread `2026-12-01-02-claude-duyet-phuong-an-song-song-bloom.md`. Phần backend đã sẵn sàng để Claude sửa thanh tiến độ FE.

- **Ngày:** 2026-12-01
- **Phạm vi:** `be/ai-quiz-service/generation.py`, `main.py`, `store.py`, test liên quan.

## Thay đổi đã làm

1. `generate()` tách vòng sinh bù thành `generate_level(level,target)`. Mỗi mức giữ `remaining`, `empty_batches`, `seen` và `previousStems` riêng. Các mức có chỉ tiêu >0 chạy đồng thời qua `asyncio.create_task` + `as_completed` (tối đa ba mức). Vẫn giữ `_request_batch` với trần 8192 token, timeout 120 giây và giảm lô khi JSON bị cắt.
2. Mức nào xong trước sẽ cộng số câu hợp lệ của mức đó vào tổng tạm và `await on_progress(total)`. Callback được gọi tuần tự, tổng tạm tăng đơn điệu. Khi một mức lỗi hết lượt, ghi log và giữ câu từ các mức còn lại. Toàn bộ rỗng mới làm job thất bại.
3. Sau khi các mức kết thúc, gộp theo thứ tự cố định `recognize → understand → apply`, lọc trùng stem không phân biệt hoa/thường; không sinh bù phần trùng chéo. Gán chuẩn đầu ra trên danh sách cuối cùng. Nếu callback tiến độ lỗi, hủy và chờ tất cả task AI còn lại dừng trước khi lỗi trở lại `main` để `fail()` cập nhật job.
4. `store.report_progress()` ghi `generated_count` và `heartbeat_at` chỉ khi `status='processing'`. `main.sinh_bo_cau_hoi()` truyền closure này vào `generate()`. `store.finish()` vẫn ghi số câu cuối cùng và chuyển `pending_review` trong transaction như trước.

## Kết quả kiểm chứng

- Bộ test Python trên PostgreSQL dev: **24/24 qua**.
- Test `asyncio.Event` chứng minh hai mức cùng vào lời gọi AI trước khi mức nào hoàn tất; mức `understand` có thể hoàn tất trước nhưng câu cuối vẫn theo thứ tự Bloom.
- Test lọc trùng chéo: tiến độ tạm `[1,2]`, kết quả cuối còn 1 câu `recognize`.
- Test lỗi một mức vẫn trả mức còn lại; tất cả mức lỗi thì `generate()` báo lỗi.
- Test callback tiến độ lỗi xác nhận task AI còn chờ được hủy và chờ xong.
- Integration test DB xác nhận `generated_count` tăng khi `processing`, `heartbeat_at` mới hơn, `finish()` chốt số cuối, và callback muộn không ghi đè `pending_review`.
- Docker build và khởi động lại `ai-quiz-service` dev thành công.

## Giao diện và giới hạn

`GET /quiz/classes/:classId/sets` qua Core đã trả `generatedCount` tăng sau mỗi mức hoàn tất. FE đang poll 4 giây/lần. Claude có thể dùng `generatedCount/requestedCount` cho thanh và dòng mô tả khi `processing` theo kế hoạch đã duyệt. Số cuối có thể giảm nhẹ so với tổng tạm khi lọc trùng chéo; UI nên lấy trạng thái và số từ lần poll mới nhất. Tiến độ chỉ đổi sau khi một mức Bloom xong, không tăng theo từng câu/lô. Chưa chạy lượt sinh AI thật trong bản kiểm chứng này.
