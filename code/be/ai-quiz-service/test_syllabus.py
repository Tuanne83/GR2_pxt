"""Kiểm shape gửi Core mà không gọi LLM hoặc gửi đề cương ra mạng."""

import unittest
from unittest.mock import AsyncMock, patch

import httpx

from syllabus import NotProcessingError, _post_result, extract_syllabus, validate_extraction


class SyllabusExtractionTests(unittest.TestCase):
    def test_normalizes_and_deduplicates_topic_mappings(self):
        source = {
            "outcomes": [{"code": " clo1 ", "statementVi": "  Phân tích hệ thống  ",
                          "contributionLevel": "R", "bloomLevelSuggested": "apply"}],
            "topicMappings": [{"outcomeCode": "CLO1", "topicCodeRaw": "C01"},
                              {"outcomeCode": "clo1", "topicCodeRaw": "c01"}],
            "assessmentComponents": [{"name": "Thi cuối kỳ", "weightPercent": 60}],
        }
        result = validate_extraction(source)
        self.assertEqual(result["outcomes"][0]["code"], "CLO1")
        self.assertEqual(result["outcomes"][0]["statementVi"], "Phân tích hệ thống")
        self.assertEqual(result["topicMappings"],
                         [{"outcomeCode": "CLO1", "topicCodeRaw": "C01"}])

    def test_empty_outcomes_allowed_for_no_clo_in_document(self):
        self.assertEqual(validate_extraction({"outcomes": [], "topicMappings": [],
                                              "assessmentComponents": []})["outcomes"], [])

    def test_malformed_reference_is_rejected(self):
        with self.assertRaises(ValueError):
            validate_extraction({"outcomes": [],
                                 "topicMappings": [{"outcomeCode": "CLO9", "topicCodeRaw": "C01"}],
                                 "assessmentComponents": []})

    def test_assessment_matrix_filters_missing_links_and_duplicates(self):
        result = validate_extraction({
            "outcomes": [{"code": "clo1", "statementVi": "Phân tích", "contributionLevel": "R"}],
            "topicMappings": [],
            "assessmentComponents": [{"name": "Thi cuối kỳ", "weightPercent": 60}],
            "outcomeAssessments": [
                {"outcomeCode": "clo1", "componentName": "Thi cuối kỳ", "form": "quiz"},
                {"outcomeCode": "CLO1", "componentName": "Thi cuối kỳ", "form": "quiz"},
                {"outcomeCode": "CLO9", "componentName": "Thi cuối kỳ", "form": "quiz"},
            ],
        })
        self.assertEqual(result["outcomeAssessments"],
                         [{"outcomeCode": "CLO1", "componentName": "Thi cuối kỳ", "form": "quiz"}])


class SyllabusTransportTests(unittest.IsolatedAsyncioTestCase):
    async def test_duplicate_result_is_success_after_lost_response(self):
        client = AsyncMock()
        client.post.side_effect = [
            httpx.ConnectError("connection lost"),
            httpx.Response(409, json={"code": "ALREADY_PROCESSED", "syllabusId": "id"}),
        ]
        with patch("syllabus.asyncio.sleep", new_callable=AsyncMock):
            receipt = await _post_result(client, "http://core/api/internal", {}, "token")
        self.assertEqual(receipt, {"syllabusId": "id", "alreadyProcessed": True})
        self.assertEqual(client.post.await_count, 2)

    async def test_wrong_status_does_not_report_failure(self):
        client = AsyncMock()
        client.post.return_value = httpx.Response(
            409, json={"code": "NOT_PROCESSING", "currentStatus": "queued"})
        with self.assertRaises(NotProcessingError):
            await _post_result(client, "http://core/api/internal", {}, "token")
        self.assertEqual(client.post.await_count, 1)

    async def test_extraction_error_reports_to_core(self):
        class ClientContext:
            async def __aenter__(self):
                return client

            async def __aexit__(self, *args):
                return None

        client = AsyncMock()
        client.post.return_value = httpx.Response(
            200, json={"ok": True},
            request=httpx.Request("POST", "http://core/api/internal/syllabi/failure"))
        with patch.dict("syllabus.os.environ", {"INTERNAL_SERVICE_TOKEN": "token"}), \
             patch("syllabus._extract_and_submit", new_callable=AsyncMock,
                   side_effect=ValueError("Đề cương PDF không có lớp văn bản đọc được")), \
             patch("syllabus.httpx.AsyncClient", return_value=ClientContext()), \
             patch("syllabus.logger.exception") as log_exception:
            with self.assertRaises(ValueError):
                await extract_syllabus({"syllabusId": "00000000-0000-0000-0000-000000000001"})
        log_exception.assert_not_called()
        self.assertIn("extraction-failed", client.post.call_args.args[0])
        self.assertEqual(client.post.call_args.kwargs["json"]["failureReason"],
                         "Đề cương PDF không có lớp văn bản đọc được")


if __name__ == "__main__":
    unittest.main()
