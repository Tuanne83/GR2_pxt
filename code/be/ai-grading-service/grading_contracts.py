"""Hợp đồng CBTL và các phép tính điểm thuần, không phụ thuộc CSDL."""

from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
from typing import Any
from unicodedata import normalize


def nfc(value: str) -> str:
    return normalize("NFC", value.strip())


def score(value: Any) -> Decimal:
    try:
        raw = Decimal(str(value))
        if not raw.is_finite() or raw != raw.quantize(Decimal("0.1")):
            raise ValueError("Điểm không hợp lệ")
        result = raw.quantize(Decimal("0.1"), rounding=ROUND_HALF_UP)
    except (InvalidOperation, TypeError) as error:
        raise ValueError("Điểm không hợp lệ") from error
    if not result.is_finite():
        raise ValueError("Điểm không hợp lệ")
    return result


def validate_rubric(criteria: list[dict], *, publish: bool) -> None:
    if (publish and not 1 <= len(criteria) <= 10) or (not publish and len(criteria) > 10):
        raise ValueError("E-EG-01")
    codes = [nfc(row["code"]) for row in criteria]
    if len(codes) != len(set(codes)) or any(not code for code in codes):
        raise ValueError("E-EG-01")
    if any(not isinstance(row.get("description"), str) or not row["description"].strip()
           for row in criteria):
        raise ValueError("E-EG-01")
    values = [score(row["maxScore"]) for row in criteria]
    if any(value <= 0 or value != Decimal(str(row["maxScore"]))
           for value, row in zip(values, criteria)):
        raise ValueError("E-EG-01")
    if publish and sum(values) != Decimal("10.0"):
        raise ValueError("E-EG-01")


def total_score(values: list[Decimal]) -> Decimal:
    return sum(values, Decimal("0.0")).quantize(Decimal("0.1"), rounding=ROUND_HALF_UP)
