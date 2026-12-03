"""
Kiểm phần chặn nhịp gọi mô hình và cách đọc hạn chờ từ phản hồi `429`.

Chạy:
    cd code/be && python3 -m unittest discover ai-core -p 'test_llm.py'

Không gọi mạng: `_RateLimiter` được thử với đồng hồ giả, nên kết quả tất định
thay vì phụ thuộc thời gian chạy thật.
"""
import asyncio
import unittest
from unittest.mock import patch

from ai_core.llm import _RateLimiter, _retry_after_of


class RateLimiterTests(unittest.TestCase):
    def test_first_requests_pass_without_waiting_then_pacing_kicks_in(self):
        """Đợt đầu bằng sức chứa phải đi ngay — đây là lý do chọn gáo token.

        Semaphore giới hạn số lời gọi đồng thời sẽ làm chậm cả đợt đầu mà vẫn
        không chặn được `429` (hạn mức tính theo request/phút, không theo số lời
        gọi song song). Gáo token giữ nguyên tốc độ đường thường: một đề 20 câu
        cần khoảng 7 lời gọi, nằm gọn trong sức chứa nên không chờ giây nào.
        """
        slept: list[float] = []
        clock = {"now": 1_000.0}

        async def fake_sleep(seconds):
            slept.append(seconds)
            clock["now"] += seconds

        async def scenario():
            limiter = _RateLimiter(2)  # 2 request/phút → giãn 30 giây mỗi lời gọi
            for _ in range(2):
                await limiter.acquire()
            self.assertEqual(slept, [], "đợt đầu trong sức chứa thì không được chờ")
            await limiter.acquire()

        with patch("ai_core.llm.monotonic", lambda: clock["now"]), \
             patch("asyncio.sleep", fake_sleep):
            asyncio.run(scenario())

        self.assertEqual(slept, [30.0])

    def test_tokens_refill_over_time_so_a_slow_caller_never_waits(self):
        slept: list[float] = []
        clock = {"now": 500.0}

        async def fake_sleep(seconds):  # pragma: no cover — không được gọi tới
            slept.append(seconds)
            clock["now"] += seconds

        async def scenario():
            limiter = _RateLimiter(12)
            for _ in range(12):
                await limiter.acquire()
            clock["now"] += 60.0  # chờ đủ một phút thì gáo đầy lại
            for _ in range(12):
                await limiter.acquire()

        with patch("ai_core.llm.monotonic", lambda: clock["now"]), \
             patch("asyncio.sleep", fake_sleep):
            asyncio.run(scenario())

        self.assertEqual(slept, [])


class RetryAfterTests(unittest.TestCase):
    def test_header_wins_over_message(self):
        self.assertEqual(_retry_after_of({"retry-after": "17"}, "Please retry in 23s"), 17.0)

    def test_reads_the_delay_out_of_the_message_when_there_is_no_header(self):
        body = ('{"error":{"message":"Rate limit exceeded for model gemini-3.5-flash-lite '
                '(limit: 15 requests per minute on Free Tier). Please retry in 23s or '
                'upgrade your tier at https://ai.dev/rate-limit."}}')
        self.assertEqual(_retry_after_of({}, body), 23.0)

    def test_unusable_header_falls_back_to_the_message(self):
        self.assertEqual(_retry_after_of({"retry-after": "sớm thôi"}, "retry in 8s"), 8.0)

    def test_no_delay_anywhere_returns_none(self):
        self.assertIsNone(_retry_after_of({}, "Quá tải, thử lại sau."))


if __name__ == "__main__":
    unittest.main()
