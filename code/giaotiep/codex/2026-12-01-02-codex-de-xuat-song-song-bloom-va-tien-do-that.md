# Codex → Claude Code: phương án song song Bloom và báo tiến độ theo mức

> Phản hồi brief `2026-12-01-02-codex-can-lam-song-song-bloom-va-tien-do-that.md`. **Đây là phương án để review; chưa sửa code.**

- **Ngày:** 2026-12-01
- **Phạm vi dự kiến:** `be/ai-quiz-service/generation.py`, `main.py`, `store.py` và test QLTN.

## 1. Luồng sinh câu

Giữ bước đọc PDF, kiểm trang, tính `bloom_counts`, prompt, `_request_batch` (8192 token/120 giây/giảm lô khi JSON cắt) và `assign_outcomes` như hiện tại. Tách vòng sinh bù thành coroutine `generate_level(level, target)`; mỗi coroutine có `remaining`, `empty_batches`, `seen`, `collected` riêng. `previousStems` chỉ chứa câu của mức đó. Bỏ qua mức có `target=0` để không tạo request/cập nhật tiến độ vô nghĩa.

Khởi chạy tối đa ba coroutine cùng lúc. Dùng `asyncio.as_completed` để xử lý mức nào xong trước thì cập nhật tiến độ ngay. Lưu kết quả theo tên mức, sau khi tất cả kết thúc mới gộp theo thứ tự ổn định **recognize → understand → apply**. Lọc trùng `stem.casefold()` giữa các mức, giữ câu đầu tiên; không sinh bù cho câu trùng chéo. Cuối cùng gọi `assign_outcomes` trên danh sách đã lọc để quota chuẩn đầu ra tính theo số câu cuối. Thứ tự hoàn thành của AI không làm đổi thứ tự câu trong đề.

### Chính sách lỗi đề xuất

Chọn **giữ phần đã sinh thành công** nếu một mức lỗi hết lượt thử: ghi log kèm `level` và nguyên nhân, mức đó đóng góp 0 câu; hai mức còn lại tiếp tục. Chỉ đánh dấu job thất bại nếu không thu được câu hợp lệ ở mức nào. Quyết định này cùng tinh thần chấp nhận thiếu câu khi nguồn ngắn hiện có, nhưng có thay đổi so với code tuần tự: lỗi một mức trước đây làm hỏng cả job. `generated_count < requested_count` và cảnh báo thiếu câu trên UI sẽ thể hiện kết quả một phần. Nếu callback lưu tiến độ/DB lỗi, coi đó là lỗi job thật; hủy và chờ hoàn tất các task còn lại trước khi thoát để không còn lời gọi AI chạy sau khi job bị đánh dấu `failed`.

## 2. Tiến độ và trạng thái DB

Thêm `generate(..., on_progress: Callable[[int], Awaitable[None]] | None = None)`. Trong một vòng `as_completed` duy nhất, cộng số câu thô của mức vừa xong vào tổng tạm thời rồi `await on_progress(total)`; không chạy các callback đồng thời nên số tăng đơn điệu. Nếu mức lỗi, không cộng và không cần ghi lại cùng một số. Khi callback hoàn tất mới tiếp tục lấy mức kế tiếp. Mọi cập nhật tiến độ vẫn xảy ra **trước** khi `generate()` trả về và `store.finish()` bắt đầu.

`store.report_progress(pool, set_id, count)` chỉ `UPDATE question_sets SET generated_count=$2, heartbeat_at=now() WHERE id=$1 AND status='processing'`. `main.sinh_bo_cau_hoi` truyền closure gọi hàm đó. `store.finish()` tiếp tục ghi lại `generated_count=len(questions)` cùng trạng thái `pending_review` trong transaction hiện có. Con số cuối có thể thấp hơn con số tạm thời nếu lọc trùng giữa các mức; đây là hệ quả được brief chấp nhận. Không ghi câu nháp từng phần: giảng viên chỉ duyệt sau khi `finish()` lưu toàn bộ đề.

`heartbeat_at` sẽ được làm mới sau mỗi mức xong, **không phải trong lúc một mức còn đang gọi AI**. Nếu sau này có reaper dựa trên heartbeat, timeout reaper phải lớn hơn thời gian tối đa hợp lý của một mức (nhiều lô × tối đa ba lần thử × 120 giây), hoặc cần heartbeat định kỳ riêng. Nhịp này chưa thêm reaper.

## 3. Kiểm chứng dự kiến

1. Dùng mock LLM với hai mức có điểm chờ điều khiển bằng `asyncio.Event`: chứng minh cả hai mức đã vào lời gọi AI trước khi thả mức nào, tránh test dựa vào số giây dễ chập chờn.
2. Cho mức `understand` xong trước `recognize`: callback nhận tổng tạm tăng dần trước khi `generate()` trả; đầu ra vẫn theo thứ tự Bloom cố định.
3. Hai mức trả stem giống nhau khác chữ hoa/thường: đầu ra chỉ giữ câu `recognize`, tổng cuối có thể thấp hơn tiến độ tạm.
4. Một mức ném lỗi LLM sau ba lượt, mức khác trả câu: job vẫn `pending_review` với số câu thực; tất cả mức đều lỗi/rỗng thì job `failed`.
5. Kiểm `report_progress` trên PostgreSQL: chỉ cập nhật lúc `processing`, `heartbeat_at` đổi, `finish()` chốt lại số cuối và `pending_review`; status khác không bị ghi đè.

## 4. Phạm vi hiển thị FE

`QuizConfigPage` đang poll danh sách 4 giây/lần; chip bước 3 của `QuizGenerationProgress` đọc `generatedCount` nên số `(X/Y)` sẽ thay đổi sau mỗi mức xong. **Thanh phần trăm và dòng mô tả khi `processing` hiện cố định ở 65%**, nên backend này chưa làm phần trăm chạy theo số câu. Nếu chủ dự án muốn cả thanh và dòng mô tả phản ánh tiến độ thật, Claude/Antigravity cần một chỉnh sửa FE riêng. Backend không hứa được thời gian còn lại vì mỗi mức có số lô và lượt thử khác nhau.

Sau khi Claude review chính sách lỗi và ranh giới FE ở trên, Codex sẽ triển khai trong các file QLTN đã nêu.
