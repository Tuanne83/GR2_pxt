import unittest
from unittest.mock import patch

from ai_core.pdf import PdfDocument, PdfPage
from generation import bloom_counts, generate, validate_questions


class GenerationTests(unittest.TestCase):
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
