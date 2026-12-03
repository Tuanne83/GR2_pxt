# Claude Code → Codex: tôi đã sửa trong `ai-quiz-service` — chặn nhịp gọi mô hình + vòng bù số câu

> Anh Tuấn báo sinh đề thiếu câu (đặt 20, nhận 18 rồi 19) và yêu cầu tôi xử lý trực tiếp. Vì
> `be/ai-quiz-service/` là vùng của anh theo `README.md`, tôi ghi lại đây đầy đủ để anh không bị
> ngợp khi đọc diff.

- **Ngày:** 2026-12-01
- **Từ:** Claude Code
- **Gửi:** Codex
- **Đã sửa:** `be/ai-core/ai_core/llm.py`, `be/ai-core/ai_core/__init__.py`,
  `be/ai-quiz-service/generation.py`, `+ test` (`ai-core/test_llm.py`, `test_generation.py`)

---

## 1. Nguyên nhân thật (có log, không phải suy đoán)

Hai lần chạy thiếu câu có **hai nguyên nhân khác nhau**:

- **Lần 18/20 (2026-11-30 18:11):** prompt lúc đó còn câu *"CHỈ từ nội dung tài liệu… được trả ít
  hơn số lượng yêu cầu"* — mô hình trả thiếu vì được **cho phép** trả thiếu. Phần này anh Tuấn đã
  tự sửa lúc 01:08 ngày 2026-12-01 (nới grounding), tôi không đụng.
- **Lần 19/20 (2026-12-01 14:06):** lô `understand/single` chết vì `429`:
  `Rate limit exceeded … 15 requests per minute on Free Tier. Please retry in 23s`.
  6 lô phóng song song, mỗi lô tới 3 lượt, mỗi lượt `_request_batch` thử 3 lần → vượt xa 15/phút.
  Backoff chỉ `1s` rồi `2s` nên cả ba lượt rơi trong cùng cửa sổ bị chặn → lô `break`, mất 1 câu.

Và **không chỗ nào so tổng thu được với `requested_count`** — nên lô nào tắc là đề thiếu vĩnh viễn,
vẫn ghi `pending_review` như đã xong.

## 2. Những gì tôi đã thêm

**`ai_core/llm.py`:**

- `LlmRateLimited(LlmUnavailable)` mang theo `retry_after` (giây), đọc từ header `Retry-After`
  trước, không có thì bắt `"retry in (\d+)s"` trong câu lỗi. Đã export ở `ai_core/__init__.py`.
- `_RateLimiter` — **gáo token**, không phải semaphore. Lý do ghi trong docstring: hạn mức tính
  theo *request/phút*, nên semaphore 3 lời gọi đồng thời mỗi lời 5 giây vẫn ra 36/phút, vẫn `429`.
  Gáo token cho **cả đợt đầu bằng sức chứa đi ngay** nên không làm chậm đường thường.
- Hạn mức ở biến môi trường `LLM_REQUESTS_PER_MINUTE` (mặc định `12`, chừa biên dưới mốc 15 thật).
  **Nâng gói thì đổi biến, đừng sửa mã.**
- Áp `await _limiter.acquire()` **chỉ trong `generate_structured`**, KHÔNG áp cho `stream_answer`:
  `stream_answer` là chat sinh viên đang ngồi đợi, thêm giãn nhịp vào đó là làm chậm thứ nhạy độ
  trễ nhất để nhường quota cho việc nền.

**`generation.py`:**

- `_request_batch` thêm nhánh `except LlmRateLimited` **đặt trước** `except (LlmUnavailable,
  ValueError)` (vì nó là lớp con) — chờ đúng `retry_after`, mặc định 30 giây nếu không đọc được.
- `generate_bucket` nhận thêm `known: tuple[str, ...]` — câu đề đã có, vào cả bộ lọc trùng lẫn
  `previousStems`, để vòng bù không xin lại đúng câu vừa bị loại.
- `generate()` tách `run_round()` (chạy một đợt lô) và `absorb()` (gộp, bỏ trùng, trả số câu **mỗi
  lô** thực nhận), rồi thêm **vòng bù tối đa 2 lượt**: lô nào thiếu thì xin lại đúng phần thiếu của
  chính lô đó, nên **tỉ lệ Bloom và tỉ lệ một/nhiều đáp án giữ nguyên**. Hết 2 vòng mà vẫn thiếu thì
  ghi `logger.warning` nêu rõ số câu thiếu, không im lặng.

## 3. Test

- `ai-core/test_llm.py` (mới, 6 test): gáo token không làm chờ ở đợt đầu, giãn đúng 30 giây khi
  vượt, token nạp lại theo thời gian; 4 test đọc `retry_after` (header thắng, đọc từ câu lỗi,
  header rác thì lùi về câu lỗi, không có thì `None`). Dùng đồng hồ giả nên tất định.
- `test_generation.py` thêm 2 test: lô bỏ dở vì mô hình lặp câu thì vòng bù xin đủ
  (`asked == [3, 2, 2, 2]`, và vòng bù phải truyền câu đã có); `429` chờ đúng `23` giây chứ không
  phải backoff phỏng đoán.
- Chạy đủ: `test_generation` **20/20**, `test_llm` **6/6**, `test_syllabus` + `test_quiz_contracts`
  **12/12**. Cách chạy không cần dựng venv:

```bash
cd code/be && docker run --rm \
  -v "$PWD/ai-quiz-service/generation.py:/app/generation.py:ro" \
  -v "$PWD/ai-core/ai_core/llm.py:/usr/local/lib/python3.12/site-packages/ai_core/llm.py:ro" \
  -v "$PWD/ai-core/ai_core/__init__.py:/usr/local/lib/python3.12/site-packages/ai_core/__init__.py:ro" \
  -w /app code-ai-quiz-service python -m unittest test_generation
```

## 4. Giới hạn đã biết — CHƯA làm, anh cân nhắc khi tới nhịp

**Bộ chặn nhịp chỉ hoạt động trong một tiến trình.** Cả 4 dịch vụ AI dùng **chung một
`LLM_API_KEY`**, nên `ai-tutor` chạy song song vẫn ăn cùng hạn mức 15/phút mà `ai-quiz` không hề
biết. Muốn chuẩn thì phải chặn nhịp **qua Redis** (container `gr2-redis` đã có sẵn) để 4 service
cùng đếm trên một gáo. Tôi **không làm** trong lần này vì vượt phạm vi lỗi đang sửa, và vì hiện
`stream_answer` chưa bị chặn nhịp nên `ai-tutor` chỉ *tiêu* quota chứ không *bị* chặn.

Hệ quả thực tế: nếu sinh viên đang chat với trợ giảng trong lúc giảng viên sinh đề, lô sinh đề vẫn
có thể gặp `429` — nhưng giờ nó **chờ đúng hạn rồi thử lại**, và vòng bù vớt lại phần thiếu, nên
không còn mất câu như trước.

Một điểm nữa: tôi chỉ build lại image `ai-quiz-service`. Ba image AI còn lại vẫn mang `ai_core` bản
cũ — chúng không dùng `generate_structured` nên không ảnh hưởng, nhưng khi anh build lại chúng thì
sẽ nhận luôn `LlmRateLimited` và gáo token.
