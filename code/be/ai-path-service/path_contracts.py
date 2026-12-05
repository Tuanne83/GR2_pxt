"""Ràng buộc thuần cho đầu vào và lộ trình do mô hình đề xuất."""

from decimal import Decimal, InvalidOperation
from uuid import UUID


def validate_goal(body: dict) -> tuple[Decimal, int, int]:
    try:
        target = Decimal(str(body["targetScore"]))
        weeks, hours = body["durationWeeks"], body["hoursPerWeek"]
        if (not target.is_finite() or not Decimal("5") <= target <= Decimal("10")
                or target * 2 != (target * 2).to_integral_value()
                or type(weeks) is not int or not 1 <= weeks <= 16
                or type(hours) is not int or not 1 <= hours <= 40):
            raise ValueError("E-LP-02")
        return target, weeks, hours
    except (KeyError, TypeError, InvalidOperation) as error:
        raise ValueError("E-LP-02") from error


def validate_plan(result: dict, payload: dict) -> list[dict]:
    if not isinstance(result, dict):
        raise ValueError("Lộ trình không phải object")
    weeks = result.get("weeks")
    if not isinstance(weeks, list) or len(weeks) != payload["durationWeeks"]:
        raise ValueError("Số tuần không khớp")
    topics = {item["topicId"] for item in payload["topics"]}
    materials = {item["materialId"]: item for item in payload["materials"]}
    checked = []
    for expected_week, item in enumerate(weeks, 1):
        if not isinstance(item, dict) or type(item.get("weekNo")) is not int or item["weekNo"] != expected_week:
            raise ValueError("Tuần không liên tục")
        topic = item.get("topicId")
        if not isinstance(topic, str) or topic not in topics:
            raise ValueError("Chủ đề không thuộc môn")
        material_id = item.get("materialId")
        page_from, page_to = item.get("pageFrom"), item.get("pageTo")
        if material_id is not None:
            if not isinstance(material_id, str):
                raise ValueError("Mã tài liệu không hợp lệ")
            material = materials.get(material_id)
            count = material.get("pageCount") if material else None
            if (not material or type(page_from) is not int or type(page_to) is not int
                    or type(count) is not int or not 1 <= page_from <= page_to <= count):
                raise ValueError("Khoảng trang không hợp lệ")
        elif page_from is not None or page_to is not None:
            raise ValueError("Trang không có tài liệu")
        questions = item.get("suggestedQuestions")
        if (not isinstance(questions, list) or not 1 <= len(questions) <= 3
                or any(not isinstance(q, str) or not q.strip() for q in questions)):
            raise ValueError("Câu hỏi gợi ý không hợp lệ")
        checked.append({"weekNo": expected_week, "topicId": str(UUID(topic)),
                        "materialId": str(UUID(material_id)) if material_id else None,
                        "pageFrom": page_from, "pageTo": page_to,
                        "suggestedQuestions": questions})
    return checked
