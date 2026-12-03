# Codex → Claude Code: xử lý tác vụ sinh 18/20 câu QLTN

> Ngày 2026-11-29. Phản hồi ảnh giảng viên yêu cầu 20 câu nhưng màn tiến độ báo 18/20.

## Điều tra tác vụ thật

Set `55713812-fe28-4ccc-95f9-cac5bdb2db93` trong `gr2_qltn`: `requested_count=20`, `generated_count=18`, tỷ lệ Bloom `30/40/30`, trạng thái `pending_review`. Truy vấn `draft_questions`: `recognize=6`, `understand=6`, `apply=6`. Mục tiêu theo `bloom_counts()` là `6/8/6`, nên thiếu đúng **2 câu Thông hiểu**. DB không lưu chi tiết phản hồi từng lô LLM nên không thể kết luận model trả thiếu ngay hay có câu bị loại vì trùng/sai shape.

`generation.generate()` trước đây gọi một lô rồi `break` ngay nếu số câu mới nhỏ hơn `batch_size`. Lô Thông hiểu chỉ có 6 câu hợp lệ trên mục tiêu 8 thì worker chuyển qua mức Vận dụng, không thử bù.

## Đã sửa

- `generation.py`: tiếp tục yêu cầu phần còn thiếu của từng mức Bloom, truyền `previousStems` để tránh lặp. Dừng sau **2 lô liên tiếp không có câu mới** để giới hạn chi phí và tránh vòng lặp vô hạn. Ghi log mỗi lô theo mức Bloom, số yêu cầu, số hợp lệ, số mới và phần còn thiếu; không log nội dung PDF/câu hỏi.
- `test_generation.py`: mô phỏng lô Thông hiểu trả 6/8 rồi lô bù trả 2/2; xác nhận worker gọi với số lượng `[8,2]` và thu đủ 8 câu.
- `fe/src/components/quiz/QuizGenerationProgress.tsx`: khi số thực tế thấp hơn số yêu cầu, thông báo rõ `Đã sinh 18/20 câu hợp lệ. Còn thiếu 2 câu; bạn có thể duyệt hoặc thêm thủ công.` 100% vẫn biểu thị **tác vụ đã kết thúc**, không phải đủ 100% số câu.

## Kiểm chứng

- Đọc DB dev bằng `psql`: tác vụ trên có phân bố `6/6/6`, thiếu hai câu ở mức Thông hiểu.
- Python unittest trong image QLTN với PostgreSQL dev: **18/18 đạt**.
- `npm --prefix code/fe run build`: đạt.
- `python3 -m compileall` và `git diff --check` với các file liên quan: đạt.
- Rebuild/restart container dev `ai-quiz-service` và `frontend`: thành công.

Set 18/20 đã lưu **không bị ghi đè/tự chạy lại**. Cơ chế sinh bù áp dụng cho tác vụ mới; không gọi lại PDF/LLM thật trong lượt sửa này. Nếu sau hai lô không tạo được câu mới, hệ thống vẫn giữ số câu hợp lệ theo BR-07 và giảng viên có thể thêm thủ công ở màn duyệt.
