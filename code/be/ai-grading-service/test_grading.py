import asyncio
import unittest
from decimal import Decimal
from unittest.mock import patch

from ai_core import LlmStructuredOutputError
from grading import grade_submission, suggest_rubric
from grading_contracts import validate_rubric


class GradingTests(unittest.TestCase):
    def test_decimal_rubric_exact_ten(self):
        criteria = [{"code": f"C1.{i}", "description": "Ý", "maxScore": "0.1"} for i in range(1, 101)]
        with self.assertRaises(ValueError):
            validate_rubric(criteria, publish=True)
        values = ["0.1", "0.2", "0.3", "9.4"]
        validate_rubric([{"code": f"C1.{i}", "description": "Ý", "maxScore": value}
                         for i, value in enumerate(values)], publish=True)

    def test_evidence_is_normalized_and_unsubstantiated_score_is_zero(self):
        config = {"content_text": "Tôi đã phân tích dữ liệu. Không có thêm ý nào.",
                  "prompt": "Phân tích dữ liệu", "model_answer": None,
                  "criteria": [{"code": "C1.1", "description": "Phân tích", "max_score": Decimal("5.0")},
                               {"code": "C1.2", "description": "Kết luận", "max_score": Decimal("5.0")}]}

        async def answer(**kwargs):
            self.assertIn('"submission"', kwargs["user_content"])
            self.assertNotIn("Tôi đã phân tích", kwargs["system_instruction"])
            return {"scores": [
                {"code": "C1.1", "score": 5, "evidence": "Tôi đã phân tích dữ liệu.", "feedback": "Đủ ý"},
                {"code": "C1.2", "score": 5, "evidence": "Một câu không có trong bài.", "feedback": "Đủ ý"}]}

        with patch("grading.generate_structured", answer):
            _content, results, total = asyncio.run(grade_submission(config))
        self.assertEqual([item.score for item in results], [Decimal("5.0"), Decimal("0.0")])
        self.assertIsNone(results[1].evidence)
        self.assertEqual(total, Decimal("5.0"))

    def test_truncated_json_splits_criteria_but_keeps_full_essay(self):
        content = "Đầy đủ ý một. Đầy đủ ý hai."
        config = {"content_text": content, "prompt": "Nêu hai ý", "model_answer": None,
                  "criteria": [{"code": "C1.1", "description": "Ý một", "max_score": Decimal("5.0")},
                               {"code": "C1.2", "description": "Ý hai", "max_score": Decimal("5.0")}]}
        calls = []

        async def answer(**kwargs):
            import json
            payload = json.loads(kwargs["user_content"])
            calls.append(payload)
            if len(payload["criteria"]) == 2:
                raise LlmStructuredOutputError("JSON bị cắt")
            criterion = payload["criteria"][0]
            return {"scores": [{"code": criterion["code"], "score": "5.0",
                                "evidence": "Đầy đủ ý một." if criterion["code"] == "C1.1" else "Đầy đủ ý hai.",
                                "feedback": "Đạt"}]}

        with patch("grading.generate_structured", answer):
            _content, results, total = asyncio.run(grade_submission(config))
        self.assertEqual(len(calls), 3)
        self.assertTrue(all(call["submission"] == content for call in calls))
        self.assertEqual(total, Decimal("10.0"))

    def test_suggest_rubric_uses_only_known_outcome_codes(self):
        outcomes = [{"code": "CLO1", "statementVi": "Phân tích thuật toán"},
                    {"code": "CLO2", "statementVi": "Đánh giá độ phức tạp"}]

        async def answer(**kwargs):
            import json
            payload = json.loads(kwargs["user_content"])
            self.assertEqual(payload["outcomes"], outcomes)
            self.assertNotIn("Phân tích thuật toán", kwargs["system_instruction"])
            return {"criteria": [
                {"code": "C1.1", "description": "Phân tích", "maxScore": "5.0", "outcomeCode": "CLO1"},
                {"code": "C1.2", "description": "Ý khác", "maxScore": "5.0", "outcomeCode": "CLO99"}]}

        with patch("grading.generate_structured", answer):
            criteria = asyncio.run(suggest_rubric("Phân tích thuật toán", outcomes=outcomes))
        self.assertEqual(criteria[0]["outcomeCode"], "CLO1")
        self.assertNotIn("outcomeCode", criteria[1])

    def test_suggest_rubric_without_outcomes_clears_hallucinated_code(self):
        async def answer(**kwargs):
            import json
            self.assertEqual(json.loads(kwargs["user_content"])["outcomes"], [])
            return {"criteria": [{"code": "C1.1", "description": "Phân tích", "maxScore": "10.0",
                                  "outcomeCode": ["CLO1"]}]}

        with patch("grading.generate_structured", answer):
            criteria = asyncio.run(suggest_rubric("Phân tích"))
        self.assertNotIn("outcomeCode", criteria[0])


if __name__ == "__main__":
    unittest.main()
