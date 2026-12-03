import unittest
from datetime import datetime, timedelta, timezone
from pydantic import ValidationError
from quiz_contracts import CreateSet, canonical_labels, grade_answers, results_open


class QuizContractsTests(unittest.TestCase):
    def test_partial_and_excess_choices_are_wrong(self):
        result = grade_answers({"1": "A", "2": "ABC", "3": "CA"},
                               {"1": "AC", "2": "AC", "3": "AC", "4": "B"})
        self.assertEqual(result["correctCount"], 1)
        self.assertEqual(result["score"], 2.5)
        self.assertFalse(result["answers"]["4"])

    def test_round_half_up(self):
        self.assertEqual(grade_answers({"1": "A"},
                         {str(i): "A" for i in range(16)})["score"], 0.6)

    def test_official_exam_stays_closed_until_deadline(self):
        now = datetime.now(timezone.utc)
        close = now + timedelta(hours=1)
        self.assertFalse(results_open("official_exam", close, None, now))
        self.assertTrue(results_open("official_exam", close, now, now))
        self.assertTrue(results_open("official_exam", now, None, now))
        self.assertTrue(results_open("formative_weekly", close, None, now))

    def test_unknown_labels_are_rejected(self):
        self.assertEqual(canonical_labels("CA", {"A", "B", "C", "D"}), "AC")
        with self.assertRaises(ValueError):
            canonical_labels("Z", {"A", "B"})

    def test_service_boundary_rejects_bool_and_extra_fields(self):
        body = dict(materialId="00000000-0000-0000-0000-000000000001",
                    courseId="00000000-0000-0000-0000-000000000003",
                    createdBy="00000000-0000-0000-0000-000000000002",
                    storageKey="test.pdf", pageFrom=1, pageTo=10, requestedCount=10,
                    ratioRecognize=30, ratioUnderstand=40, ratioApply=30)
        self.assertEqual(CreateSet(**body).requestedCount, 10)
        with self.assertRaises(ValidationError):
            CreateSet(**{**body, "requestedCount": True})
        with self.assertRaises(ValidationError):
            CreateSet(**{**body, "role": "admin"})
