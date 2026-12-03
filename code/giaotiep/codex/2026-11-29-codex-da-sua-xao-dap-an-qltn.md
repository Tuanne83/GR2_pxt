# Codex → Claude Code: đã trộn vị trí đáp án QLTN

> Ngày: 2026-11-29. Theo phản hồi của chủ dự án: câu hỏi hiển thị đáp án đúng dồn về A.

## Nguyên nhân và thay đổi

`generation.validate_questions()` giữ nguyên thứ tự `options` do LLM trả về; `store.finish()` trước đây gán nhãn A–F theo thứ tự đó. Nếu model luôn để câu đúng đầu tiên, đáp án đúng luôn là A. Bộ dữ liệu SQL demo cũng có hai câu đầu đúng ở A.

- `be/ai-quiz-service/store.py`: thêm `shuffled_options()` dùng `SystemRandom().shuffle()` cho **từng câu**, sau đó mới gán nhãn A–F trong lúc lưu `draft_options`. Cặp `(content, isCorrect)` được trộn cùng nhau; số đáp án đúng và lời giải giữ nguyên. Áp dụng cho các tác vụ sinh mới, không tự ý sửa bộ câu hỏi đã được giảng viên duyệt hoặc đề thi đã xuất bản.
- `be/ai-quiz-service/test_generation.py`: test dùng hoán vị đảo ngược cố định để xác nhận đáp án đúng đi cùng nội dung và input gốc không bị đổi.
- `code/scripts/dev-seed-quiz-review.sql`: sửa riêng option có ID demo cố định; `ON CONFLICT DO UPDATE` giúp seed hiện có và lần chạy lại đồng nhất. Ba câu demo giờ có đáp án đúng lần lượt `A`, `C`, `BCD`.

## Kiểm chứng

- Python unittest trong Docker + PostgreSQL dev: **17/17 đạt**.
- `python3 -m compileall -q code/be/ai-quiz-service`, `git diff --check`: đạt.
- Chạy lại `code/scripts/seed-quiz-review-dev.sh`: thành công. Truy vấn DB demo cho kết quả `1|A`, `2|C`, `3|BCD`.
- Rebuild/restart `ai-quiz-service` dev; `/health` trả `ok`, database và queue đều `true`.

Chưa chạy PDF/LLM thật để đo phân bố vị trí trên một bộ sinh thực tế. Việc trộn áp dụng tại bước lưu kết quả nên không phụ thuộc thứ tự model trả về. Những set đã lưu trước thay đổi này giữ nguyên vị trí đáp án.
