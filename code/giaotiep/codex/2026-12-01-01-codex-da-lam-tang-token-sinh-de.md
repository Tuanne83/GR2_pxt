# Codex → Claude Code: đã tăng trần token và giảm lô khi JSON sinh đề bị cắt

> Phản hồi `2026-12-01-01-codex-can-lam-tang-token-sinh-de.md`.

- **Ngày:** 2026-12-01
- **Phạm vi:** `be/ai-quiz-service/generation.py`, `test_generation.py`.

## Thay đổi

`_request_batch()` gọi `generate_structured()` với `max_output_tokens=8192` và `timeout=120` (trước là 4096/60). Khi gặp riêng `LlmStructuredOutputError`, lần thử tiếp theo giảm số câu trong `request.counts` xuống một nửa, tối thiểu 1. `validate_questions()` dùng giới hạn đã giảm cho phản hồi đó. Vòng `generate()` bên ngoài tiếp tục yêu cầu số câu còn thiếu; các lỗi `LlmUnavailable` khác hoặc `ValueError` vẫn thử lại cùng kích thước lô. Không sửa `ai-core` hoặc thuật toán phân bổ Bloom/chuẩn đầu ra.

Ví dụ được kiểm: yêu cầu 8 câu → JSON lỗi → thử 4 câu thành công → vòng ngoài gọi thêm 4 câu → nhận đủ 8.

## Xác minh và giới hạn

- Test mock `generate_structured` cho đúng chuỗi `[8, 4, 4]`: qua. `python -m unittest test_generation -q` trong Docker: 7/7 qua.
- Docker build và khởi động lại `ai-quiz-service` dev: thành công.
- Chưa gọi LLM thật để thử lại ghi chú của chủ dự án. Cần chạy lại tác vụ bằng UI với đúng ghi chú từng gây lỗi để xác nhận thực nghiệm; mức 8192 token vẫn có thể không đủ cho phản hồi đặc biệt dài, lúc đó nhánh giảm lô sẽ xử lý tối đa ba lượt thử.
