"""Hợp đồng nội bộ QLTN và phép chấm tập đáp án theo BR-27."""

from datetime import datetime
from decimal import Decimal, ROUND_HALF_UP
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator


class Contract(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class OutcomeQuota(Contract):
    outcomeId: UUID
    requestedCount: int = Field(ge=0, le=50, strict=True)


class CreateSet(Contract):
    """Kiểm độc lập tại ranh giới dịch vụ dù Core đã validate request."""
    materialId: UUID
    courseId: UUID
    materialTopicCode: str | None = None
    createdBy: UUID
    storageKey: str = Field(min_length=1)
    pageFrom: int = Field(ge=1, strict=True)
    pageTo: int = Field(ge=1, strict=True)
    requestedCount: int = Field(ge=1, le=50, strict=True)
    ratioRecognize: int = Field(ge=0, le=100, strict=True)
    ratioUnderstand: int = Field(ge=0, le=100, strict=True)
    ratioApply: int = Field(ge=0, le=100, strict=True)
    language: Literal["vi", "en"] = "vi"
    aiFocusNote: str | None = Field(default=None, max_length=1000)
    outcomeQuotas: list[OutcomeQuota] = Field(default_factory=list)

    @model_validator(mode="after")
    def validate_distribution(self):
        if not 0 <= self.pageTo - self.pageFrom <= 100:
            raise ValueError("E-QG-03")
        if self.ratioRecognize + self.ratioUnderstand + self.ratioApply != 100:
            raise ValueError("E-QG-04")
        if self.outcomeQuotas:
            if sum(q.requestedCount for q in self.outcomeQuotas) != self.requestedCount:
                raise ValueError("Tổng phân bổ chuẩn đầu ra phải bằng số câu yêu cầu")
            ids = [q.outcomeId for q in self.outcomeQuotas]
            if len(ids) != len(set(ids)):
                raise ValueError("Chuẩn đầu ra không được lặp trong phân bổ")
        return self


class Option(Contract):
    content: str = Field(min_length=1, max_length=500)
    isCorrect: bool = Field(strict=True)


class Question(Contract):
    """Câu nháp hợp lệ phải có đủ lựa chọn và ít nhất một đáp án đúng."""
    stem: str = Field(min_length=10, max_length=1000)
    explanation: str = Field(min_length=10, max_length=1000)
    bloomLevel: Literal["recognize", "understand", "apply"]
    outcomeId: UUID | None = None
    options: list[Option] = Field(min_length=4, max_length=6)

    @model_validator(mode="after")
    def correct_option(self):
        if not any(option.isCorrect for option in self.options):
            raise ValueError("E-QG-07")
        return self


class PublishExam(Contract):
    classId: UUID
    title: str = Field(min_length=1, max_length=250)
    purpose: Literal["formative_weekly", "official_exam"]
    durationMinutes: int = Field(ge=1, strict=True)
    dueAt: datetime | None = None
    closeAt: datetime
    confirmMissingOutcomes: bool = False

    @model_validator(mode="after")
    def validate_dates(self):
        if self.closeAt.tzinfo is None or (self.dueAt and self.dueAt.tzinfo is None):
            raise ValueError("Mốc thời gian phải có múi giờ")
        if self.dueAt and self.dueAt > self.closeAt:
            raise ValueError("Hạn đóng không được trước hạn nộp")
        return self


def canonical_labels(value: str, available: set[str], *, allow_empty: bool = True) -> str:
    """Chặn nhãn lạ; chuẩn hóa thứ tự để lưu và đối chiếu tập đáp án."""
    if not isinstance(value, str) or any(label not in available for label in value):
        raise ValueError("Lựa chọn không thuộc câu hỏi")
    labels = "".join(sorted(set(value)))
    if not labels and not allow_empty:
        raise ValueError("E-QG-07")
    return labels


def grade_answers(answers: dict[str, str], correct: dict[str, str]) -> dict:
    """Mọi câu trong đề đều ở mẫu số, kể cả câu sinh viên chưa trả lời."""
    if not correct:
        raise ValueError("Không thể chấm đề không có câu hỏi")
    results = {
        question: bool(expected) and set(answers.get(question, "")) == set(expected)
        for question, expected in correct.items()
    }
    count = sum(results.values())
    score = (
        Decimal(count) * 10 / Decimal(len(correct))
    ).quantize(Decimal("0.1"), rounding=ROUND_HALF_UP)
    return {"correctCount": count, "score": float(score), "answers": results}


def results_open(
    purpose: str,
    close_at: datetime,
    closed_early_at: datetime | None,
    now: datetime,
) -> bool:
    """Đề chính thức giữ kín kết quả tới hạn đóng hoặc lúc giảng viên đóng sớm."""
    return (
        purpose == "formative_weekly"
        or closed_early_at is not None
        or now >= close_at
    )
