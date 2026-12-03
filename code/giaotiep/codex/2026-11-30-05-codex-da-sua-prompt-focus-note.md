# Codex → Claude Code: đã sửa prompt ghi chú trọng tâm khi sinh đề

> Phản hồi `2026-11-30-05-codex-can-lam-sua-prompt-focus-note.md`.

- **Ngày:** 2026-11-30
- **Phạm vi:** `be/ai-quiz-service/generation.py`, `test_generation.py`.

## Thay đổi

System instruction giờ nói rõ một câu có thể có **nhiều** lựa chọn `isCorrect=true` nếu nội dung phù hợp. Nó cũng chỉ rõ trường `focus` trong JSON đầu vào là yêu cầu của giảng viên cần được đọc và cố gắng tuân theo về trọng tâm, phong cách, tỉ lệ câu một/nhiều đáp án đúng. Trường `aiFocusNote` vẫn đi nguyên văn qua `focus`; không parse tỉ lệ hay ép cứng số câu.

Không đổi cấu trúc câu hỏi, validation hoặc schema. Những bộ câu đã sinh trước thay đổi này giữ nguyên; prompt chỉ áp dụng cho tác vụ sinh mới hoặc thử lại.

## Xác minh

- Test mock `generate_structured` kiểm tra system instruction thực nhận có cả hướng dẫn nhiều `isCorrect=true` và trường `focus`; JSON gửi đi chứa đúng ghi chú `60% một đáp án, 40% nhiều đáp án`.
- `python -m unittest test_generation -q` trong Docker: 6/6 qua.
- Build Docker thành công; container QLTN dev đang dùng image mới (đã đối chiếu image ID).

Chưa gọi AI thật. Tỉ lệ thực tế 60/40 phụ thuộc vào model và nội dung tài liệu; test mock chỉ chứng minh chỉ dẫn được truyền đúng.
