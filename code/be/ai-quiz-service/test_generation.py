import unittest
import asyncio
from unittest.mock import patch

from ai_core import LlmRateLimited, LlmStructuredOutputError, LlmUnavailable
from ai_core.pdf import PdfDocument, PdfPage
from generation import (FocusPlan, GeneratedQuestion, assign_outcomes, bloom_counts, generate,
                        interpret_focus, interpret_plan, plan_buckets, split_batches,
                        validate_questions)
from store import shuffled_options


class GenerationTests(unittest.TestCase):
    def test_levels_run_together_and_progress_precedes_final_result(self):
        async def scenario():
            entered = {level: asyncio.Event() for level in ('recognize', 'understand')}
            release = {level: asyncio.Event() for level in entered}
            progress = []

            async def answer(**kwargs):
                level = next(iter(__import__('json').loads(kwargs['user_content'])['counts']))
                entered[level].set()
                await release[level].wait()
                return {'questions': [
                    {'stem': f'Câu hỏi {level} có đủ căn cứ?', 'bloomLevel': level,
                     'explanation': 'Giải thích theo tài liệu.', 'sourcePage': 1,
                     'options': [{'content': value, 'isCorrect': i == 0}
                                 for i, value in enumerate(('Đúng', 'Sai B', 'Sai C', 'Sai D'))]}]}

            async def report(count):
                progress.append(count)

            config = {'page_from': 1, 'page_to': 1, 'requested_count': 2,
                      'ratio_recognize': 50, 'ratio_understand': 50, 'ratio_apply': 0,
                      'language': 'vi', 'ai_focus_note': None}
            document = PdfDocument([PdfPage(1, 'Nội dung tài liệu. ' * 20)], False)
            with patch('generation.get_object', return_value=b'pdf'), \
                 patch('generation.read_pdf', return_value=document), \
                 patch('generation.generate_structured', answer):
                work = asyncio.create_task(generate({'storageKey': 'demo'}, config,
                                                    on_progress=report))
                await asyncio.wait_for(asyncio.gather(*(event.wait() for event in entered.values())), 1)
                self.assertFalse(work.done())
                release['understand'].set()
                await asyncio.wait_for(asyncio.sleep(0), 1)
                # Chờ callback của mức đầu hoàn thành trước khi thả mức còn lại.
                for _ in range(20):
                    if progress:
                        break
                    await asyncio.sleep(0)
                self.assertEqual(progress, [1])
                self.assertFalse(work.done())
                release['recognize'].set()
                result = await asyncio.wait_for(work, 1)
            self.assertEqual(progress, [1, 2])
            # Thứ tự cuối được xáo (đề không xếp khối theo độ khó) nên so theo tập hợp.
            self.assertEqual(sorted(q.bloom_level for q in result), ['recognize', 'understand'])

        asyncio.run(scenario())

    def test_cross_level_duplicate_keeps_recognize_question(self):
        async def answer(**kwargs):
            level = next(iter(__import__('json').loads(kwargs['user_content'])['counts']))
            return {'questions': [{
                'stem': 'Câu hỏi trùng giữa hai mức Bloom?', 'bloomLevel': level,
                'explanation': 'Theo tài liệu trang một.', 'sourcePage': 1,
                'options': [{'content': value, 'isCorrect': i == 0}
                            for i, value in enumerate(('Đúng', 'Sai B', 'Sai C', 'Sai D'))]}]}

        config = {'page_from': 1, 'page_to': 1, 'requested_count': 2,
                  'ratio_recognize': 50, 'ratio_understand': 50, 'ratio_apply': 0,
                  'language': 'vi', 'ai_focus_note': None}
        document = PdfDocument([PdfPage(1, 'Nội dung tài liệu. ' * 20)], False)
        progress = []
        async def report(count): progress.append(count)
        with patch('generation.get_object', return_value=b'pdf'), \
             patch('generation.read_pdf', return_value=document), \
             patch('generation.generate_structured', answer):
            result = asyncio.run(generate({'storageKey': 'demo'}, config, on_progress=report))
        self.assertEqual(progress, [1, 2])
        self.assertEqual(len(result), 1)
        self.assertEqual(result[0].bloom_level, 'recognize')

    def test_one_failed_level_keeps_other_and_all_failed_raises(self):
        config = {'page_from': 1, 'page_to': 1, 'requested_count': 2,
                  'ratio_recognize': 50, 'ratio_understand': 50, 'ratio_apply': 0,
                  'language': 'vi', 'ai_focus_note': None}
        document = PdfDocument([PdfPage(1, 'Nội dung tài liệu. ' * 20)], False)
        async def answer(**kwargs):
            level = next(iter(__import__('json').loads(kwargs['user_content'])['counts']))
            if level == 'recognize':
                raise LlmUnavailable('Lỗi mức nhận biết')
            return {'questions': [{
                'stem': 'Câu hỏi thông hiểu có đủ căn cứ?', 'bloomLevel': level,
                'explanation': 'Theo tài liệu trang một.', 'sourcePage': 1,
                'options': [{'content': value, 'isCorrect': i == 0}
                            for i, value in enumerate(('Đúng', 'Sai B', 'Sai C', 'Sai D'))]}]}
        with patch('generation.get_object', return_value=b'pdf'), \
             patch('generation.read_pdf', return_value=document), \
             patch('generation.generate_structured', answer), \
             patch('generation.asyncio.sleep', return_value=None):
            result = asyncio.run(generate({'storageKey': 'demo'}, config))
        self.assertEqual([q.bloom_level for q in result], ['understand'])
        async def fail_all(**_kwargs):
            raise LlmUnavailable('LLM không sẵn sàng')
        with patch('generation.get_object', return_value=b'pdf'), \
             patch('generation.read_pdf', return_value=document), \
             patch('generation.generate_structured', fail_all), \
             patch('generation.asyncio.sleep', return_value=None):
            with self.assertRaises(ValueError):
                asyncio.run(generate({'storageKey': 'demo'}, config))

    def test_progress_failure_cancels_other_level(self):
        async def scenario():
            waiting = asyncio.Event()
            cancelled = asyncio.Event()

            async def answer(**kwargs):
                level = next(iter(__import__('json').loads(kwargs['user_content'])['counts']))
                if level == 'understand':
                    waiting.set()
                    try:
                        await asyncio.Event().wait()
                    except asyncio.CancelledError:
                        cancelled.set()
                        raise
                await waiting.wait()
                return {'questions': [{
                    'stem': 'Câu hỏi nhận biết có đủ căn cứ?', 'bloomLevel': level,
                    'explanation': 'Theo tài liệu trang một.', 'sourcePage': 1,
                    'options': [{'content': value, 'isCorrect': i == 0}
                                for i, value in enumerate(('Đúng', 'Sai B', 'Sai C', 'Sai D'))]}]}

            async def broken_progress(_count):
                raise RuntimeError('DB không ghi được tiến độ')

            config = {'page_from': 1, 'page_to': 1, 'requested_count': 2,
                      'ratio_recognize': 50, 'ratio_understand': 50, 'ratio_apply': 0,
                      'language': 'vi', 'ai_focus_note': None}
            document = PdfDocument([PdfPage(1, 'Nội dung tài liệu. ' * 20)], False)
            with patch('generation.get_object', return_value=b'pdf'), \
                 patch('generation.read_pdf', return_value=document), \
                 patch('generation.generate_structured', answer):
                with self.assertRaises(RuntimeError):
                    await asyncio.wait_for(generate({'storageKey': 'demo'}, config,
                                                    on_progress=broken_progress), 1)
            self.assertTrue(cancelled.is_set())

        asyncio.run(scenario())

    def test_truncated_json_halves_batch_then_fills_remainder(self):
        document = PdfDocument([PdfPage(1, "Nội dung tài liệu có căn cứ. " * 20)], False)
        requested = []
        produced = []

        async def answer(**kwargs):
            count = __import__('json').loads(kwargs['user_content'])['counts']['recognize']
            requested.append(count)
            if len(requested) == 1:
                raise LlmStructuredOutputError('JSON bị cắt')
            start = len(produced)
            produced.extend(range(start, start + count))
            return {'questions': [
                {'stem': f'Câu hỏi nhận biết số {index} có căn cứ?',
                 'bloomLevel': 'recognize', 'explanation': 'Theo nội dung trang một.',
                 'sourcePage': 1,
                 'options': [{'content': value, 'isCorrect': position == 0}
                             for position, value in enumerate(('Đúng', 'Sai B', 'Sai C', 'Sai D'))]}
                for index in range(start, start + count)]}

        config = {'page_from': 1, 'page_to': 1, 'requested_count': 8,
                  'ratio_recognize': 100, 'ratio_understand': 0, 'ratio_apply': 0,
                  'language': 'vi', 'ai_focus_note': 'xen kẽ loại câu hỏi'}

        async def soft_plan(*_args, **_kwargs):
            return FocusPlan(guidance=config['ai_focus_note'])

        with patch('generation.get_object', return_value=b'pdf'), \
             patch('generation.read_pdf', return_value=document), \
             patch('generation.interpret_focus', soft_plan), \
             patch('generation.generate_structured', answer), \
             patch('generation.asyncio.sleep', return_value=None):
            result = asyncio.run(generate({'storageKey': 'demo'}, config))
        # Lô tối đa 4 câu; lượt đầu bị cắt JSON nên _request_batch tự giảm còn 2 rồi bù tiếp.
        self.assertEqual(requested, [4, 2, 4, 2])
        self.assertEqual(len(result), 8)

    def test_assigns_active_outcomes_by_topic_and_quota(self):
        questions = [GeneratedQuestion(f'Câu hỏi số {i} có căn cứ', 'recognize', 'Giải thích', 1,
                                       None, (('Đúng', True), ('Sai', False))) for i in range(3)]
        outcomes = [{'id': 'one', 'topicCodes': ['C01']},
                    {'id': 'two', 'topicCodes': ['C01']}]
        quotas = [{'outcome_id': 'one', 'requested_count': 1},
                  {'outcome_id': 'two', 'requested_count': 2}]
        result = assign_outcomes(questions, outcomes, quotas, 'C01')
        self.assertEqual([q.outcome_id for q in result], ['two', 'one', 'two'])
        self.assertTrue(all(q.outcome_source == 'topic_map' for q in result))
        inferred = assign_outcomes(questions[:1], outcomes, quotas, None)
        self.assertEqual(inferred[0].outcome_source, 'ai_inferred')
        self.assertIsNone(assign_outcomes(questions[:1], [], quotas, 'C01')[0].outcome_id)

    def test_requests_missing_bloom_questions_after_partial_batch(self):
        document = PdfDocument([PdfPage(1, "Nội dung học liệu có căn cứ. " * 20)], False)
        requested = []
        instructions = []
        focuses = []

        async def fetch(_key):
            return b"pdf"

        produced = []

        async def answer(**kwargs):
            request = __import__("json").loads(kwargs["user_content"])
            instructions.append(kwargs["system_instruction"])
            focuses.append(request["focus"])
            count = request["counts"]["understand"]
            requested.append(count)
            # Lượt đầu mô hình trả thiếu một câu so với yêu cầu; các lượt sau trả đủ.
            amount = count - 1 if len(requested) == 1 else count
            start = len(produced)
            produced.extend(range(start, start + amount))
            return {"questions": [
                {"stem": f"Câu hỏi Thông hiểu số {index} có căn cứ?",
                 "bloomLevel": "understand", "explanation": "Theo nội dung trang một.",
                 "sourcePage": 1,
                 "options": [{"content": text, "isCorrect": position == 0}
                             for position, text in enumerate(("Đúng", "Sai B", "Sai C", "Sai D"))]}
                for index in range(start, start + amount)
            ]}

        config = {"page_from": 1, "page_to": 1, "requested_count": 8,
                  "ratio_recognize": 0, "ratio_understand": 100, "ratio_apply": 0,
                  "language": "vi", "ai_focus_note": "ưu tiên phần định nghĩa"}

        async def soft_plan(*_args, **_kwargs):
            return FocusPlan(guidance=config["ai_focus_note"])

        with patch("generation.get_object", fetch), \
             patch("generation.read_pdf", return_value=document), \
             patch("generation.interpret_focus", soft_plan), \
             patch("generation.generate_structured", answer):
            result = asyncio.run(generate({"storageKey": "demo"}, config))

        self.assertEqual(requested, [4, 4, 1])
        self.assertEqual(len(result), 8)
        self.assertEqual(focuses, [config['ai_focus_note']] * 3)
        # Ghi chú không nêu số đáp án đúng → prompt phải đặt lại mặc định ĐÚNG MỘT đáp án
        # (bản trước xóa mặc định này nên mô hình sinh ra gần như toàn câu nhiều đáp án).
        self.assertTrue(all('ĐÚNG MỘT lựa chọn isCorrect=true' in text and 'keyTerms' in text
                            for text in instructions))

    def test_top_up_round_refills_a_bucket_that_stalled_on_repeated_questions(self):
        """Lô bỏ dở vì mô hình lặp câu thì vòng bù phải xin cho đủ số đã đặt.

        Trước khi có vòng bù, lô này chốt ở 1 câu và đề giao thiếu mà không ai
        biết: không chỗ nào so tổng thu được với `requested_count` (đo thật
        2026-11-30 — đặt 20 câu, nhận 18; lô `recognize/single` dừng ở 2/4 sau
        khi mô hình trả lại đúng hai câu đã có).
        """
        document = PdfDocument([PdfPage(1, "Nội dung học liệu có căn cứ. " * 20)], False)
        asked = []
        previous = []

        async def fetch(_key):
            return b"pdf"

        async def answer(**kwargs):
            request = __import__("json").loads(kwargs["user_content"])
            asked.append(request["counts"]["recognize"])
            previous.append(list(request["previousStems"]))
            # Hai lượt giữa trả lại đúng câu đã có → lô cạn lượt bù và bỏ dở.
            stems = (["Câu nhận biết số 1 có căn cứ?"] if len(asked) <= 3
                     else ["Câu nhận biết số 2 có căn cứ?", "Câu nhận biết số 3 có căn cứ?"])
            return {"questions": [
                {"stem": stem, "bloomLevel": "recognize",
                 "explanation": "Theo nội dung trang một.", "sourcePage": 1,
                 "options": [{"content": text, "isCorrect": position == 0}
                             for position, text in enumerate(("Đúng", "Sai B", "Sai C", "Sai D"))]}
                for stem in stems]}

        config = {"page_from": 1, "page_to": 1, "requested_count": 3,
                  "ratio_recognize": 100, "ratio_understand": 0, "ratio_apply": 0,
                  "language": "vi", "ai_focus_note": ""}

        with patch("generation.get_object", fetch), \
             patch("generation.read_pdf", return_value=document), \
             patch("generation.generate_structured", answer):
            result = asyncio.run(generate({"storageKey": "demo"}, config))

        self.assertEqual(len(result), config["requested_count"])
        # Lô chính cạn sau 3 lượt (1 câu mới + 2 lượt trùng), vòng bù xin nốt 2 câu.
        self.assertEqual(asked, [3, 2, 2, 2])
        # Vòng bù phải nói cho mô hình biết câu đề đã có, nếu không nó lặp lại tiếp.
        self.assertEqual(previous[-1], ["Câu nhận biết số 1 có căn cứ?"])

    def test_one_bucket_fires_its_batches_at_once_instead_of_one_after_another(self):
        """Lô lớn bắn mọi lượt cùng lúc — chờ bằng một vòng, không bằng số lượt.

        Trước đây lô 8 câu xin 4 câu, chờ xong mới xin 4 câu tiếp, nên thời gian sinh
        đề phụ thuộc TỈ LỆ BLOOM giảng viên đặt chứ không chỉ số câu: 50 câu dồn vào
        một mức phải chờ 13 lượt nối đuôi, cùng 50 câu chia đều ba mức chỉ chờ 5.
        Test khóa hành vi mới bằng cách chỉ thả các lượt sau khi CẢ HAI đã vào — nếu
        có ai đưa vòng lặp nối tiếp trở lại thì lượt đầu treo và test hết giờ.
        """
        async def scenario():
            document = PdfDocument([PdfPage(1, "Nội dung học liệu có căn cứ. " * 20)], False)
            both_inside = asyncio.Event()
            inside = 0
            asked = []

            async def answer(**kwargs):
                nonlocal inside
                request = __import__("json").loads(kwargs["user_content"])
                count = request["counts"]["recognize"]
                asked.append((request["batchIndex"], request["batchTotal"], count))
                inside += 1
                if inside == 2:
                    both_inside.set()
                await asyncio.wait_for(both_inside.wait(), 1)
                inside -= 1
                return {"questions": [
                    {"stem": f"Câu nhận biết phần {request['batchIndex']} số {number}?",
                     "bloomLevel": "recognize", "explanation": "Theo nội dung trang một.",
                     "sourcePage": 1,
                     "options": [{"content": text, "isCorrect": position == 0}
                                 for position, text in enumerate(("Đúng", "Sai B", "Sai C", "Sai D"))]}
                    for number in range(count)]}

            config = {"page_from": 1, "page_to": 1, "requested_count": 8,
                      "ratio_recognize": 100, "ratio_understand": 0, "ratio_apply": 0,
                      "language": "vi", "ai_focus_note": ""}
            with patch("generation.get_object", return_value=b"pdf"), \
                 patch("generation.read_pdf", return_value=document), \
                 patch("generation.generate_structured", answer):
                result = await asyncio.wait_for(generate({"storageKey": "demo"}, config), 2)

            self.assertEqual(len(result), 8)
            # Tám câu chia đều thành hai lượt bốn câu, mỗi lượt biết mình là phần mấy
            # trên tổng mấy để chọn khía cạnh khác nhau, tránh hỏi trùng.
            self.assertEqual(sorted(asked), [(1, 2, 4), (2, 2, 4)])

        asyncio.run(scenario())

    def test_split_batches_spreads_the_target_evenly(self):
        """Chia đều chứ không nhồi đầy rồi bỏ lượt cuối lẻ: các lượt cùng về đích một lúc."""
        self.assertEqual(split_batches(8), [4, 4])
        self.assertEqual(split_batches(5), [3, 2])
        self.assertEqual(split_batches(4), [4])
        self.assertEqual(split_batches(1), [1])
        self.assertEqual(split_batches(0), [])
        self.assertEqual(split_batches(20), [4, 4, 4, 4, 4])
        # Với mọi chỉ tiêu hợp lệ: không lượt nào quá 4 câu và tổng không đổi.
        for target in range(1, 51):
            parts = split_batches(target)
            self.assertEqual(sum(parts), target)
            self.assertTrue(all(1 <= part <= 4 for part in parts))

    def test_rate_limited_batch_waits_exactly_as_long_as_the_provider_asks(self):
        """`429` phải chờ đúng hạn nhà cung cấp đòi, không phải backoff phỏng đoán.

        Đo thật 2026-12-01: Free Tier đòi chờ 23 giây, bên gọi chỉ lùi 1 rồi 2
        giây nên cả ba lượt thử rơi trong cùng cửa sổ bị chặn và lô mất 1 câu.
        """
        document = PdfDocument([PdfPage(1, "Nội dung học liệu có căn cứ. " * 20)], False)
        slept = []
        attempts = []

        async def fetch(_key):
            return b"pdf"

        async def answer(**kwargs):
            attempts.append(1)
            if len(attempts) == 1:
                raise LlmRateLimited("Nhà cung cấp mô hình trả 429: ...", 23.0)
            return {"questions": [
                {"stem": "Câu nhận biết số 1 có căn cứ?", "bloomLevel": "recognize",
                 "explanation": "Theo nội dung trang một.", "sourcePage": 1,
                 "options": [{"content": text, "isCorrect": position == 0}
                             for position, text in enumerate(("Đúng", "Sai B", "Sai C", "Sai D"))]}]}

        async def fake_sleep(seconds):
            slept.append(seconds)

        config = {"page_from": 1, "page_to": 1, "requested_count": 1,
                  "ratio_recognize": 100, "ratio_understand": 0, "ratio_apply": 0,
                  "language": "vi", "ai_focus_note": ""}

        with patch("generation.get_object", fetch), \
             patch("generation.read_pdf", return_value=document), \
             patch("generation.generate_structured", answer), \
             patch("asyncio.sleep", fake_sleep):
            result = asyncio.run(generate({"storageKey": "demo"}, config))

        self.assertEqual(len(result), 1)
        self.assertEqual(slept, [23.0])

    def test_note_narrows_pages_so_other_pages_are_never_sent_or_accepted(self):
        """Ghi chú "chỉ tập trung phần 1" phải thu hẹp NGUỒN, không chỉ là lời nhắc mềm."""
        document = PdfDocument([PdfPage(1, "Phần 1. Định nghĩa cây AVL. " * 20),
                                PdfPage(2, "Phần 2. Cây đỏ đen và bảng băm. " * 20)], False)
        contexts = []

        async def answer(**kwargs):
            request = __import__("json").loads(kwargs["user_content"])
            contexts.append(request["pages"])
            # Mô hình vẫn thử trả thêm câu lấy từ trang 2 (ngoài phạm vi giảng viên muốn).
            return {"questions": [
                {"stem": "Cây AVL được định nghĩa thế nào?", "bloomLevel": "recognize",
                 "explanation": "Theo phần 1 trang một.", "sourcePage": 1,
                 "options": [{"content": text, "isCorrect": index == 0}
                             for index, text in enumerate(("Đúng", "Sai B", "Sai C", "Sai D"))]},
                {"stem": "Bảng băm xử lý xung đột ra sao?", "bloomLevel": "recognize",
                 "explanation": "Theo phần 2 trang hai.", "sourcePage": 2,
                 "options": [{"content": text, "isCorrect": index == 0}
                             for index, text in enumerate(("Đúng", "Sai B", "Sai C", "Sai D"))]}]}

        async def plan(*_args, **_kwargs):
            return FocusPlan(pages=(1,), guidance="Chỉ phần 1 của chương")

        config = {"page_from": 1, "page_to": 2, "requested_count": 2,
                  "ratio_recognize": 100, "ratio_understand": 0, "ratio_apply": 0,
                  "language": "vi", "ai_focus_note": "Toàn bộ câu hỏi chỉ tập trung ở phần 1"}
        with patch("generation.get_object", return_value=b"pdf"), \
             patch("generation.read_pdf", return_value=document), \
             patch("generation.interpret_focus", plan), \
             patch("generation.generate_structured", answer), \
             patch("generation.asyncio.sleep", return_value=None):
            result = asyncio.run(generate({"storageKey": "demo"}, config))

        self.assertTrue(all("Phần 2" not in text for text in contexts))
        self.assertEqual([q.source_page for q in result], [1])

    def test_required_terms_reject_questions_that_ignore_the_focus(self):
        """Ghi chú "đi sâu vào công thức Balance Factor" phải loại câu không nói về nó."""
        document = PdfDocument([PdfPage(1, "Balance Factor của node AVL. " * 20)], False)

        async def answer(**_kwargs):
            return {"questions": [
                {"stem": "Balance Factor của một node được tính thế nào?",
                 "bloomLevel": "recognize", "explanation": "Hiệu chiều cao hai cây con.",
                 "sourcePage": 1,
                 "options": [{"content": text, "isCorrect": index == 0}
                             for index, text in enumerate(("Đúng", "Sai B", "Sai C", "Sai D"))]},
                {"stem": "Độ phức tạp của phép chèn là bao nhiêu?", "bloomLevel": "recognize",
                 "explanation": "Theo trang một.", "sourcePage": 1,
                 "options": [{"content": text, "isCorrect": index == 0}
                             for index, text in enumerate(("Đúng", "Sai B", "Sai C", "Sai D"))]}]}

        async def plan(*_args, **_kwargs):
            return FocusPlan(key_terms=("Balance Factor", "hệ số cân bằng"), require_terms=True,
                             guidance="Đi sâu vào công thức Balance Factor")

        config = {"page_from": 1, "page_to": 1, "requested_count": 2,
                  "ratio_recognize": 100, "ratio_understand": 0, "ratio_apply": 0,
                  "language": "vi", "ai_focus_note": "tập trung sâu vào công thức Balance Factor"}
        with patch("generation.get_object", return_value=b"pdf"), \
             patch("generation.read_pdf", return_value=document), \
             patch("generation.interpret_focus", plan), \
             patch("generation.generate_structured", answer), \
             patch("generation.asyncio.sleep", return_value=None):
            result = asyncio.run(generate({"storageKey": "demo"}, config))

        self.assertEqual([q.stem for q in result],
                         ["Balance Factor của một node được tính thế nào?"])

    def test_answer_type_plan_splits_buckets_and_rejects_wrong_type(self):
        document = PdfDocument([PdfPage(1, "Nội dung tài liệu có căn cứ. " * 20)], False)
        asked = []

        async def answer(**kwargs):
            request = __import__("json").loads(kwargs["user_content"])
            level, amount = next(iter(request["counts"].items()))
            single = "ĐÚNG MỘT lựa chọn isCorrect=true" in kwargs["system_instruction"]
            asked.append((level, "single" if single else "multi", amount))
            # Luôn trả câu MỘT đáp án đúng: lô "multi" phải bị loại hết, không lọt câu sai loại.
            return {"questions": [
                {"stem": f"Câu hỏi {level} số {index} có căn cứ?", "bloomLevel": level,
                 "explanation": "Theo tài liệu trang một.", "sourcePage": 1,
                 "options": [{"content": text, "isCorrect": position == 0}
                             for position, text in enumerate(("Đúng", "Sai B", "Sai C", "Sai D"))]}
                for index in range(amount)]}

        async def plan(*_args, **_kwargs):
            return FocusPlan(single_answer=2, guidance="một nửa câu một đáp án")

        config = {"page_from": 1, "page_to": 1, "requested_count": 4,
                  "ratio_recognize": 100, "ratio_understand": 0, "ratio_apply": 0,
                  "language": "vi", "ai_focus_note": "2 câu một đáp án, 2 câu nhiều đáp án"}
        with patch("generation.get_object", return_value=b"pdf"), \
             patch("generation.read_pdf", return_value=document), \
             patch("generation.interpret_focus", plan), \
             patch("generation.generate_structured", answer), \
             patch("generation.asyncio.sleep", return_value=None):
            result = asyncio.run(generate({"storageKey": "demo"}, config))

        self.assertIn(("recognize", "single", 2), asked)
        self.assertIn(("recognize", "multi", 2), asked)
        self.assertEqual(len(result), 2)
        self.assertTrue(all(sum(correct for _, correct in q.options) == 1 for q in result))

    def test_model_error_on_refill_keeps_questions_already_generated(self):
        """Lỗi mô hình ở lượt bù KHÔNG được xóa câu các lượt trước đã sinh được.

        Đo thật 2026-12-01: lô apply/multi sinh được 1 câu rồi lượt sau lỗi, kết quả về 0
        nên đề chỉ có 18/20 câu. Ngoại lệ thoát khỏi `generate_bucket` làm mất `collected`.
        """
        document = PdfDocument([PdfPage(1, "Nội dung tài liệu có căn cứ. " * 20)], False)
        calls = []

        async def answer(**kwargs):
            calls.append(1)
            if len(calls) > 1:
                raise LlmUnavailable("Nhà cung cấp quá tải")
            return {"questions": [
                {"stem": "Câu hỏi đầu tiên đã sinh được có căn cứ?", "bloomLevel": "recognize",
                 "explanation": "Theo tài liệu trang một.", "sourcePage": 1,
                 "options": [{"content": text, "isCorrect": index == 0}
                             for index, text in enumerate(("Đúng", "Sai B", "Sai C", "Sai D"))]}]}

        config = {"page_from": 1, "page_to": 1, "requested_count": 4,
                  "ratio_recognize": 100, "ratio_understand": 0, "ratio_apply": 0,
                  "language": "vi", "ai_focus_note": None}
        with patch("generation.get_object", return_value=b"pdf"), \
             patch("generation.read_pdf", return_value=document), \
             patch("generation.generate_structured", answer), \
             patch("generation.asyncio.sleep", return_value=None):
            result = asyncio.run(generate({"storageKey": "demo"}, config))

        self.assertEqual([q.stem for q in result],
                         ["Câu hỏi đầu tiên đã sinh được có căn cứ?"])

    def test_plan_buckets_keeps_totals_exact(self):
        counts = {"recognize": 6, "understand": 7, "apply": 7}
        buckets = plan_buckets(counts, 10)
        self.assertEqual(sum(target for _, _, target in buckets), 20)
        self.assertEqual(sum(target for _, kind, target in buckets if kind == "single"), 10)
        for level in counts:
            self.assertEqual(sum(target for name, _, target in buckets if name == level),
                             counts[level])
        self.assertEqual(plan_buckets(counts, None),
                         [(level, None, target) for level, target in counts.items()])

    def test_interpret_plan_drops_pages_outside_selection_and_bad_numbers(self):
        plan = interpret_plan({"pages": [2, 99], "keyTerms": ["Balance Factor", 7],
                               "requireTerms": True, "singleAnswerCount": 6,
                               "multiAnswerCount": 2, "guidance": "Phần 1", "avoid": ""},
                              note="ghi chú", allowed=[1, 2, 3], total=4)
        self.assertEqual(plan.pages, (2,))
        self.assertEqual(plan.key_terms, ("Balance Factor",))
        self.assertTrue(plan.require_terms)
        self.assertEqual(plan.single_answer, 3)  # 6:2 quy về tổng 4 câu
        # Mô hình không rút được gì → chuyển nguyên văn ghi chú làm chỉ dẫn mềm.
        empty = interpret_plan({"pages": [], "keyTerms": [], "guidance": "", "avoid": ""},
                               note="ghi chú gốc", allowed=[1], total=4)
        self.assertEqual(empty.guidance, "ghi chú gốc")
        self.assertIsNone(empty.single_answer)
        self.assertFalse(empty.require_terms)

    def test_interpret_focus_survives_model_failure_and_skips_empty_note(self):
        async def broken(**_kwargs):
            raise LlmUnavailable("Mô hình quá tải")

        with patch("generation.generate_structured", broken):
            plan = asyncio.run(interpret_focus("chỉ phần 1", [{"page": 1, "head": "x"}], 4, "vi"))
        self.assertEqual(plan.guidance, "chỉ phần 1")
        self.assertEqual(plan.pages, ())

        async def never(**_kwargs):
            raise AssertionError("Ghi chú rỗng thì không được gọi mô hình")

        with patch("generation.generate_structured", never):
            self.assertEqual(asyncio.run(interpret_focus("", [], 4, "vi")), FocusPlan())

    def test_shuffle_keeps_correct_answer_with_its_content(self):
        options = (("Đúng", True), ("Sai A", False), ("Sai B", False), ("Sai C", False))

        class ReverseRandom:
            def shuffle(self, values):
                values.reverse()

        with patch("store.SystemRandom", return_value=ReverseRandom()):
            result = shuffled_options(options)

        self.assertEqual(result[-1], ("Đúng", True))
        self.assertEqual(sum(correct for _, correct in result), 1)
        self.assertEqual(options[0], ("Đúng", True))

    def test_remainder_goes_to_understand(self):
        self.assertEqual(bloom_counts(7, 30, 40, 30),
                         {"recognize": 2, "understand": 3, "apply": 2})

    def test_invalid_or_unsubstantiated_questions_are_discarded(self):
        valid = {"stem": "Nội dung của giao thức này là gì?", "bloomLevel": "recognize",
                 "explanation": "Dựa vào phần định nghĩa ở trang 2.", "sourcePage": 2,
                 "options": [{"content": text, "isCorrect": index == 0}
                             for index, text in enumerate(["Đúng", "Sai A", "Sai B", "Sai C"])]}
        result = validate_questions({"questions": [valid, {**valid, "sourcePage": 99}]},
                                    pages={2}, limits={"recognize": 2, "understand": 0, "apply": 0})
        self.assertEqual(len(result), 1)
        self.assertEqual(result[0].source_page, 2)

    def test_rollback_to_actual_count_when_document_is_short(self):
        async def fetch(_key):
            return b"pdf"

        async def answer(**_kwargs):
            question = {"stem": "Mô hình mạng được mô tả như thế nào?",
                        "bloomLevel": "recognize", "explanation": "Theo nội dung trang 1.",
                        "sourcePage": 1,
                        "options": [{"content": value, "isCorrect": index == 0}
                                    for index, value in enumerate(["Một", "Hai", "Ba", "Bốn"])]}
            return {"questions": [question]}

        config = {"page_from": 1, "page_to": 1, "requested_count": 3,
                  "ratio_recognize": 100, "ratio_understand": 0, "ratio_apply": 0,
                  "language": "vi", "ai_focus_note": None}
        document = PdfDocument([PdfPage(1, "Nội dung học liệu có nhiều thông tin. " * 10)], False)
        with patch("generation.get_object", fetch), patch("generation.read_pdf", return_value=document), \
             patch("generation.generate_structured", answer):
            result = __import__("asyncio").run(generate({"storageKey": "x"}, config))
        self.assertEqual(len(result), 1)


if __name__ == "__main__":
    unittest.main()
