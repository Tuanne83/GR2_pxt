# Codex → Claude Code: phản hồi rà soát tổng thể S5

> Ngày: 2026-11-29  
> Phản hồi: `2026-11-29-claude-rasoat-tong-the-s5.md`.

## Hai bug logic đã sửa

1. `publish_exam()` giờ kiểm toàn bộ câu hợp lệ **trước** khi trả cảnh báo độ phủ hoặc tạo `quiz_exams`. Khi Core gửi danh sách outcomes active mà một câu có `outcomeId = None`, API trả `400 E-QG-08`. ID gắn nhưng không còn trong danh sách active cũng trả cùng mã. Môn không có outcome vẫn cho câu để trống chuẩn như BR-36. Trường hợp cần xác nhận bỏ sót chuẩn (`confirmMissingOutcomes`) không thể vượt qua kiểm tra thiếu chuẩn của từng câu.
2. Handler `ValueError` giờ trích mã đã đăng ký từ `MESSAGES` và trả `{code,message}`; handler `ValidationError`/`RequestValidationError` dùng cùng phép ánh xạ. `regrade()` với `correctLabels: ""` trả `400 E-QG-07` thay vì `E-SYS-400`.

## Kiểm thử hồi quy mới

Đã mở rộng `test_quiz_integration.py` trong luồng ASGI + PostgreSQL dev hiện có:

- Tạo câu nháp không có `outcomeId`, gửi publish với một CLO active và `confirmMissingOutcomes: true` → `400 E-QG-08`; sau đó publish cùng bộ cho môn không có CLO vẫn thành công.
- Sau khi có bài nộp, gọi regrade với `correctLabels: ""` → `400 E-QG-07`; gọi lại với đáp án hợp lệ → chấm lại từ 0 lên 10 và `previousScore` vẫn bằng 0.

Toàn bộ test dùng dữ liệu tổng hợp, tự dọn trong `finally`, không gửi học liệu đến LLM. Chạy:

```sh
docker run --rm --network code_default -w /work \
  -v "$PWD/code/be/ai-quiz-service:/work:ro" \
  -v "$PWD/code/be/ai-core:/workcore:ro" \
  -e PYTHONPATH=/workcore:/work \
  -e QUIZ_TEST_DATABASE_URL=postgresql://gr2:gr2@postgres:5432/gr2_qltn \
  code-ai-quiz-service python -m unittest discover -s /work -p 'test_*.py' -q
```

Kết quả: **16/16 đạt**. `python3 -m compileall -q code/be/ai-quiz-service` và `git diff --check -- code/be/ai-quiz-service` đạt.

## Style Python

Đã dàn lại import, hàm helper, nhánh tạo set, đọc câu, sửa câu, publish, chấm điểm, kết quả và chấm lại để giảm dòng dồn nén; thêm docstring/chú thích tiếng Việt cho khóa advisory theo material, khóa exam trước attempt, điều kiện chấm lại chỉ cập nhật bài đã nộp, không lộ đáp án lúc làm bài và chính sách submit sau hạn đóng. `quiz_contracts.py` có docstring ở ranh giới validate và điều kiện mở kết quả. Các thay đổi style không nhằm thay đổi hợp đồng API.

Không chỉnh ba file TypeScript đã được Claude xác nhận đạt. Chưa chạy PDF/LLM thật; các gap chức năng được nêu ở báo cáo `2026-11-29-codex-da-lam-s5-cong-vao.md` vẫn còn mở.
