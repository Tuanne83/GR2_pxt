"""FC.QLTN.TBG/TTD: sinh câu hỏi có căn cứ từ các trang được chọn."""

from __future__ import annotations

import asyncio
import json
import logging
import os
import random
import unicodedata
from dataclasses import dataclass, replace
from typing import Any, Awaitable, Callable

from ai_core import (LlmRateLimited, LlmStructuredOutputError, LlmUnavailable,
                     generate_structured, get_object, read_pdf)
import httpx

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class GeneratedQuestion:
    stem: str
    bloom_level: str
    explanation: str
    source_page: int
    source_section: str | None
    options: tuple[tuple[str, bool], ...]
    outcome_id: str | None = None
    outcome_source: str | None = None


@dataclass(frozen=True)
class FocusPlan:
    """Mong muốn tự do của giảng viên sau khi được đọc-hiểu thành ràng buộc máy ép được.

    Ghi chú trọng tâm là văn xuôi ("chỉ tập trung phần 1 chương này", "đi sâu vào công
    thức Balance Factor", "60% câu một đáp án"). Nhồi nguyên văn vào prompt sinh câu thì
    lời nhắc bị chìm giữa toàn bộ nội dung chương: mô hình vẫn thấy mọi trang nên vẫn
    rải câu hỏi khắp nơi. Vì vậy ghi chú được hiểu TRƯỚC thành các trường dưới đây, rồi
    ép bằng mã (thu hẹp trang nạp vào, lọc câu sai phạm vi/sai loại) thay vì tin mô hình
    tự giác tuân thủ.
    """

    #: Trang thật sự chứa nội dung giảng viên muốn; rỗng = không thu hẹp.
    pages: tuple[int, ...] = ()
    #: Thuật ngữ/khái niệm cần bám, kèm biến thể tiếng Việt lẫn tiếng Anh.
    key_terms: tuple[str, ...] = ()
    #: Giảng viên đòi bám CHẶT các thuật ngữ trên (câu không nhắc tới sẽ bị loại).
    require_terms: bool = False
    #: Số câu chỉ có đúng 1 đáp án đúng cho toàn đề; None = ghi chú không nêu.
    single_answer: int | None = None
    #: Mong muốn đã diễn giải gọn, đưa vào prompt sinh câu.
    guidance: str = ""
    #: Điều giảng viên không muốn.
    avoid: str = ""


async def fetch_course_outcomes(course_id: str) -> list[dict[str, Any]]:
    base = os.getenv("CORE_URL", "http://core-service:3000").rstrip("/")
    async with httpx.AsyncClient(timeout=30) as client:
        response = await client.get(
            f"{base}/api/internal/courses/{course_id}/outcomes",
            headers={"x-internal-token": os.getenv("INTERNAL_SERVICE_TOKEN", "")},
        )
        response.raise_for_status()
        return response.json()["outcomes"]


def assign_outcomes(questions: list[GeneratedQuestion], outcomes: list[dict[str, Any]],
                    quotas: list[dict[str, Any]], topic_code: str | None) -> list[GeneratedQuestion]:
    if not outcomes:
        return questions
    active = {str(item["id"]): item for item in outcomes}
    targets = {str(row["outcome_id"]): row["requested_count"] for row in quotas
               if str(row["outcome_id"]) in active}
    assigned = {key: 0 for key in active}
    result = []
    for question in questions:
        mapped = [key for key, outcome in active.items()
                  if topic_code and topic_code in outcome.get("topicCodes", [])]
        candidates = mapped or list(active)
        # Quota còn thiếu được ưu tiên; khi bằng nhau, chia đều theo số đã gán.
        key = max(candidates, key=lambda candidate: (
            targets.get(candidate, 0) - assigned[candidate], -assigned[candidate]))
        assigned[key] += 1
        result.append(replace(question, outcome_id=key,
                              outcome_source="topic_map" if mapped else "ai_inferred"))
    return result


def nfc(value: str) -> str:
    if not isinstance(value, str):
        raise TypeError("Cần chuỗi văn bản")
    return unicodedata.normalize("NFC", value.strip())


INTERPRET_INSTRUCTION = (
    "Bạn giúp đọc-hiểu ghi chú của giảng viên về một đề trắc nghiệm sắp được sinh từ tài liệu, "
    "rồi diễn giải thành yêu cầu máy thực hiện được. Đầu vào JSON gồm: note (ghi chú nguyên văn "
    "của giảng viên), totalQuestions (tổng số câu sẽ sinh), outline (danh sách trang đã chọn kèm "
    "đoạn mở đầu mỗi trang để bạn biết nội dung nằm ở trang nào). "
    "Trả về duy nhất JSON object với các key: "
    "pages (mảng số trang mà nội dung giảng viên muốn NẰM TRONG đó — chỉ lấy từ outline; để mảng "
    "rỗng nếu ghi chú không giới hạn phạm vi), "
    "keyTerms (mảng chuỗi thuật ngữ/khái niệm/công thức giảng viên muốn bám; kèm cả biến thể "
    "tiếng Việt và tiếng Anh nếu tài liệu dùng lẫn, vd \"Balance Factor\" và \"hệ số cân bằng\"; "
    "rỗng nếu ghi chú không nêu), "
    "requireTerms (true khi ghi chú đòi tập trung/đi sâu vào đúng các thuật ngữ đó, false khi chỉ "
    "nhắc qua hoặc không nêu), "
    "singleAnswerCount (số câu chỉ có ĐÚNG 1 đáp án đúng mà giảng viên muốn, hoặc null nếu ghi chú "
    "không nói gì về số đáp án đúng; ghi chú nêu phần trăm thì quy ra số câu theo totalQuestions), "
    "multiAnswerCount (số câu có từ 2 đáp án đúng trở lên, hoặc null), "
    "guidance (chuỗi ngắn diễn giải lại mong muốn về nội dung, độ khó, văn phong để người sinh câu "
    "đọc là làm được; rỗng nếu ghi chú không nêu), "
    "avoid (chuỗi ngắn — điều giảng viên KHÔNG muốn; rỗng nếu không nêu). "
    "Chỉ điền những gì ghi chú THẬT SỰ nêu, không suy diễn thêm yêu cầu giảng viên không viết. "
    "CHỈ trả về JSON hợp lệ, không kèm giải thích, không bọc dấu ```."
)


def page_outline(pages: list[Any]) -> list[dict[str, Any]]:
    """Mục lục rút gọn để bước đọc-hiểu biết "phần 1" hay "Balance Factor" nằm ở trang nào.

    Chỉ lấy đoạn mở đầu mỗi trang (thường chứa tiêu đề mục) thay vì toàn văn: bước
    đọc-hiểu chỉ cần định vị trang, không cần đọc hết nội dung — nạp cả chương vào đây
    sẽ tốn token và chậm mà không chính xác hơn.
    """
    return [{"page": page.number, "head": " ".join(page.text.split())[:180]} for page in pages]


def _positive_count(value: Any) -> int | None:
    return value if isinstance(value, int) and not isinstance(value, bool) and value >= 0 else None


def _single_answer_target(single: int | None, multi: int | None, total: int) -> int | None:
    """Quy mong muốn về loại đáp án thành số câu 1-đáp-án cho toàn đề.

    Giảng viên có thể viết số câu ("10 câu một đáp án, 10 câu nhiều đáp án"), chỉ nêu một
    phía ("tất cả một đáp án"), hoặc nêu tỉ lệ đã được bước đọc-hiểu quy ra số. Số do mô
    hình trả về có thể không khớp tổng số câu thật, nên chuẩn hóa lại theo tỉ lệ ở đây —
    số học làm bằng mã, không nhờ mô hình tính.
    """
    if single is None and multi is None:
        return None
    if single is None:
        return max(0, total - min(multi, total))
    if multi is None:
        return min(single, total)
    if single + multi == 0:
        return None
    if single + multi == total:
        return single
    return round(total * single / (single + multi))


def interpret_plan(raw: Any, *, note: str, allowed: list[int], total: int) -> FocusPlan:
    """Lọc kế hoạch do mô hình trả về thành ràng buộc an toàn để ép.

    Mọi giá trị đều phải kiểm lại: trang ngoài khoảng giảng viên chọn bị bỏ (không được
    sinh câu từ trang họ không chọn), số câu âm/không phải số bị bỏ. Mô hình không hiểu
    được gì thì trả kế hoạch rỗng kèm ghi chú nguyên văn làm chỉ dẫn mềm — đúng hành vi
    trước đây, không tệ hơn.
    """
    if not isinstance(raw, dict):
        return FocusPlan(guidance=note)
    inside = [number for number in raw.get("pages", []) if number in allowed] \
        if isinstance(raw.get("pages"), list) else []
    terms = tuple(nfc(term) for term in raw.get("keyTerms", [])
                  if isinstance(term, str) and nfc(term)) \
        if isinstance(raw.get("keyTerms"), list) else ()
    guidance = nfc(raw["guidance"]) if isinstance(raw.get("guidance"), str) else ""
    avoid = nfc(raw["avoid"]) if isinstance(raw.get("avoid"), str) else ""
    single = _single_answer_target(_positive_count(raw.get("singleAnswerCount")),
                                   _positive_count(raw.get("multiAnswerCount")), total)
    # Mô hình không rút được gì từ ghi chú → vẫn chuyển nguyên văn cho bước sinh câu.
    if not (inside or terms or guidance or avoid or single is not None):
        guidance = note
    return FocusPlan(pages=tuple(sorted(set(inside))), key_terms=terms,
                     require_terms=bool(raw.get("requireTerms")) and bool(terms),
                     single_answer=single, guidance=guidance, avoid=avoid)


async def interpret_focus(note: str, outline: list[dict[str, Any]], total: int,
                          language: str) -> FocusPlan:
    """Cho mô hình ĐỌC-HIỂU ghi chú trước khi sinh câu, thay vì chỉ đính kèm làm gợi ý.

    Bước này lỗi (mô hình quá tải, JSON sai) thì coi như ghi chú chỉ là chỉ dẫn mềm và
    sinh đề như trước — không làm cả tác vụ thất bại chỉ vì không hiểu được ghi chú.
    """
    if not note:
        return FocusPlan()
    allowed = [item["page"] for item in outline]
    try:
        raw = await generate_structured(
            system_instruction=INTERPRET_INSTRUCTION,
            user_content=json.dumps({"note": note, "totalQuestions": total,
                                     "language": language, "outline": outline},
                                    ensure_ascii=False),
            max_output_tokens=2048,
            timeout=60,
        )
    except Exception:  # noqa: BLE001 — mọi lỗi đều lùi về chỉ dẫn mềm, xem docstring.
        logger.exception("Không đọc-hiểu được ghi chú trọng tâm; sinh đề theo chỉ dẫn mềm")
        return FocusPlan(guidance=note)
    plan = interpret_plan(raw, note=note, allowed=allowed, total=total)
    logger.info("Hiểu ghi chú: %d/%d trang, thuật ngữ %s (bám chặt=%s), câu 1-đáp-án=%s "
                "(mô hình trả thô: single=%s multi=%s trên tổng %d)",
                len(plan.pages) or len(allowed), len(allowed), list(plan.key_terms),
                plan.require_terms, plan.single_answer,
                raw.get("singleAnswerCount") if isinstance(raw, dict) else None,
                raw.get("multiAnswerCount") if isinstance(raw, dict) else None, total)
    return plan


def plan_buckets(counts: dict[str, int], single_total: int | None) -> list[tuple[str, str | None, int]]:
    """Chia chỉ tiêu mỗi mức Bloom thành phần 1-đáp-án và phần nhiều-đáp-án.

    Trả về các lô (mức Bloom, loại đáp án, số câu). `loại = None` nghĩa là giảng viên
    không nêu gì về số đáp án đúng, để mô hình tự quyết theo nội dung. Tách lô theo loại
    là cách duy nhất ép được tỉ lệ: mỗi lần gọi chỉ xin đúng một loại, rồi `validate_questions`
    loại thẳng câu sai loại — giống cách tỉ lệ Bloom đang được ép, không nhờ mô hình tự đếm.
    """
    total = sum(counts.values())
    if single_total is None or not total:
        return [(level, None, target) for level, target in counts.items() if target]
    single_total = max(0, min(single_total, total))
    shares = {level: counts[level] * single_total / total for level in counts}
    singles = {level: int(shares[level]) for level in counts}
    remainder = single_total - sum(singles.values())
    # Phần dư chia cho mức có phần thập phân lớn nhất để tổng khớp đúng single_total.
    for level in sorted(counts, key=lambda key: shares[key] - singles[key], reverse=True):
        if remainder <= 0:
            break
        if singles[level] < counts[level]:
            singles[level] += 1
            remainder -= 1
    buckets = []
    for level, target in counts.items():
        if singles[level]:
            buckets.append((level, "single", singles[level]))
        if target - singles[level]:
            buckets.append((level, "multi", target - singles[level]))
    return buckets


def build_instruction(answer_type: str | None) -> str:
    """Prompt sinh câu, khác nhau theo loại đáp án của lô đang xin.

    Câu "không mặc định mỗi câu chỉ có một đáp án đúng" của bản trước đã xóa mặc định
    1-đáp-án mà không đặt lại mặc định nào, nên mô hình được toàn quyền và sinh ra gần
    như toàn bộ là câu nhiều đáp án (lỗi thật, phát hiện khi test tay 2026-12-01). Mặc
    định được đặt lại rõ ở đây; muốn nhiều đáp án thì phải là lô xin riêng loại đó.

    `grounding`: test tay 2026-12-01 cho thấy mức `apply` trả về 0 câu liên tục — mô
    hình hiểu "CHỈ từ nội dung tài liệu" thành "chỉ hỏi đúng nguyên văn đã viết", nên từ
    chối câu cần đặt tình huống/số liệu MỚI để áp dụng công thức/quy tắc. Áp dụng CHO CẢ
    3 mức (không riêng apply — recognize/understand cũng có thể cần ví dụ/số liệu minh
    họa không viết sẵn nguyên văn): được bịa TÌNH HUỐNG/SỐ LIỆU ví dụ, cấm bịa công
    thức/khái niệm/kết luận.
    """
    if answer_type == "single":
        rule = ("MỌI câu lần này phải có ĐÚNG MỘT lựa chọn isCorrect=true, các lựa chọn "
                "còn lại isCorrect=false. ")
    elif answer_type == "multi":
        rule = ("MỌI câu lần này phải có TỪ HAI lựa chọn isCorrect=true trở lên — các ý "
                "đúng tách biệt và đều có căn cứ trong tài liệu. ")
    else:
        rule = ("Mặc định mỗi câu có ĐÚNG MỘT lựa chọn isCorrect=true; chỉ đặt nhiều lựa "
                "chọn isCorrect=true khi tài liệu thật sự nêu từ hai ý đúng tách biệt. ")
    grounding = (
        "Câu ĐƯỢC PHÉP đặt tình huống/số liệu/ví dụ MỚI không có nguyên văn trong tài "
        "liệu, miễn là áp dụng ĐÚNG công thức/quy tắc/khái niệm CÓ THẬT trong tài liệu để "
        "hỏi hoặc để giải — đặc biệt cần thiết cho câu mức apply (vận dụng), vốn luôn phải "
        "đặt tình huống mới. Chỉ coi là bịa đặt khi dùng công thức/số liệu/khái niệm/kết "
        "luận KHÔNG có trong tài liệu, hoặc explanation sai so với nội dung thật. Đừng từ "
        "chối sinh câu chỉ vì tài liệu không viết sẵn đúng tình huống đó. "
    )
    return (
        "Bạn là giảng viên tạo trắc nghiệm từ nội dung tài liệu được cung cấp. "
        "Trả về duy nhất JSON object có key questions (array). Mỗi phần tử có stem, "
        "bloomLevel (recognize/understand/apply), explanation, sourcePage (số trang thật), "
        "sourceSection (có thể null), options (array 4-6 phần tử, mỗi phần tử có "
        "content và isCorrect boolean). " + rule + grounding +
        "Các trường focus, keyTerms, avoid trong JSON đầu vào là mong muốn của giảng viên đã "
        "được diễn giải sẵn: bám đúng trọng tâm đó, ưu tiên hỏi vào các keyTerms được liệt kê. "
        "Khi batchTotal lớn hơn 1, cùng một mức đang được sinh thành batchTotal phần SONG SONG "
        "và phần của bạn là batchIndex: hãy chọn khía cạnh/tiểu mục khác với các phần còn lại "
        "(phần 1 lấy nội dung xuất hiện sớm trong tài liệu, các phần sau lấy nội dung về sau) "
        "để các phần không hỏi trùng nhau. "
        "CHỈ trả về JSON hợp lệ, không kèm giải thích, không bọc dấu ```."
    )


def split_batches(target: int) -> list[int]:
    """Chia chỉ tiêu một lô thành các lượt gọi tối đa 4 câu, kích thước gần bằng nhau.

    Chia đều chứ không nhồi đầy rồi để lượt cuối lẻ (5 câu thành `[3, 2]` chứ không
    phải `[4, 1]`): các lượt cùng cỡ thì cùng về đích một lúc, nên thời gian của lô
    bằng một lượt thay vì bằng lượt nặng nhất. Lượt nhỏ cũng ít rủi ro bị cắt JSON.
    """
    if target <= 0:
        return []
    rounds = -(-target // 4)
    base, extra = divmod(target, rounds)
    return [base + 1] * extra + [base] * (rounds - extra)


def bloom_counts(total: int, recognize: int, understand: int, apply: int) -> dict[str, int]:
    if not 1 <= total <= 50 or min(recognize, understand, apply) < 0:
        raise ValueError("Số câu hoặc tỷ lệ Bloom không hợp lệ")
    if recognize + understand + apply != 100:
        raise ValueError("E-QG-04")
    first = total * recognize // 100
    last = total * apply // 100
    return {"recognize": first, "understand": total - first - last, "apply": last}


def mentions_terms(stem: str, explanation: str, terms: tuple[str, ...]) -> bool:
    """Câu có thật sự nói về thuật ngữ giảng viên yêu cầu bám sâu hay không.

    So khớp chuỗi (không phân biệt hoa/thường) chứ không đánh giá ngữ nghĩa — thô nhưng
    tất định và đủ dùng, vì bước đọc-hiểu đã trả kèm biến thể Việt/Anh của thuật ngữ.
    Câu không nhắc tới gì sẽ bị loại và vòng sinh bù sẽ xin lại.
    """
    haystack = f"{stem}\n{explanation}".casefold()
    return any(term.casefold() in haystack for term in terms)


def validate_questions(raw: Any, *, pages: set[int], limits: dict[str, int],
                       answer_type: str | None = None,
                       terms: tuple[str, ...] = ()) -> list[GeneratedQuestion]:
    if not isinstance(raw, dict) or not isinstance(raw.get("questions"), list):
        raise ValueError("Mô hình không trả danh sách câu hỏi")
    result: list[GeneratedQuestion] = []
    counts = {key: 0 for key in limits}
    for item in raw["questions"]:
        if not isinstance(item, dict):
            continue
        try:
            stem = nfc(item["stem"])
            explanation = nfc(item["explanation"])
            level = item["bloomLevel"]
            page = item["sourcePage"]
            options = item["options"]
            if (len(stem) < 10 or not explanation or level not in counts or
                    not isinstance(page, int) or page not in pages or
                    not isinstance(options, list) or not 4 <= len(options) <= 6 or
                    counts[level] >= limits[level]):
                continue
            parsed = tuple((nfc(option["content"]), option["isCorrect"])
                           for option in options)
            if any(not content or not isinstance(correct, bool) for content, correct in parsed):
                continue
            correct_count = sum(1 for _, correct in parsed if correct)
            if not correct_count:
                continue
            # Ép đúng loại đáp án và đúng trọng tâm giảng viên yêu cầu: câu sai bị loại
            # tại đây, vòng sinh bù sẽ xin lại — không tin mô hình tự tuân thủ.
            if answer_type == "single" and correct_count != 1:
                continue
            if answer_type == "multi" and correct_count < 2:
                continue
            if terms and not mentions_terms(stem, explanation, terms):
                continue
            section = item.get("sourceSection")
            if section is not None and (not isinstance(section, str) or len(section) > 200):
                continue
        except (KeyError, TypeError, AttributeError):
            continue
        counts[level] += 1
        result.append(GeneratedQuestion(stem, level, explanation, page,
                                        nfc(section) if section else None, parsed))
    return result


async def generate(payload: dict[str, Any], config: dict[str, Any],
                   on_progress: Callable[[int], Awaitable[None]] | None = None) -> list[GeneratedQuestion]:
    """Core cung cấp khóa tệp; worker chỉ đọc kho đối tượng, không đọc CSDL Core."""
    data = await get_object(payload["storageKey"])
    document = read_pdf(data)
    if not document.has_text_layer:
        raise ValueError("E-QG-02")
    start, end = config["page_from"], config["page_to"]
    if start < 1 or end < start or end > document.page_count or end - start > 100:
        raise ValueError("E-QG-03")
    counts = bloom_counts(config["requested_count"], config["ratio_recognize"],
                          config["ratio_understand"], config["ratio_apply"])
    selected = document.pages[start - 1:end]
    # Đọc-hiểu ghi chú TRƯỚC khi sinh câu: kết quả quyết định nạp trang nào và ép gì.
    plan = await interpret_focus(nfc(config["ai_focus_note"] or ""), page_outline(selected),
                                 config["requested_count"], config["language"])
    # Giảng viên khoanh vùng ("chỉ phần 1 chương này") thì chỉ nạp đúng các trang đó: mô
    # hình không còn thấy phần ngoài phạm vi nên không thể hỏi sang, và tập trang hợp lệ
    # cũng hẹp lại nên câu lạc phạm vi bị loại ở validate_questions.
    pages = [page for page in selected if page.number in plan.pages] or selected
    allowed = {page.number for page in pages}
    context = "\n".join(f"[Trang {page.number}] {page.text}" for page in pages)
    # Đo thật 2026-12-01: lô 5-6 câu (kèm 4-6 lựa chọn + giải thích tiếng Việt) thường
    # vượt 8192 output tokens, bị cắt JSON và phải gọi lại — mỗi lần cắt mất 10-20 giây.
    # Giữ lô tối đa 4 câu để gần như không còn bị cắt; nhiều lô nhỏ chạy song song vẫn
    # nhanh hơn một lô to bị cắt rồi phải thử lại.
    async def generate_bucket(level: str, answer_type: str | None, target: int,
                              known: tuple[str, ...] = ()) -> list[GeneratedQuestion]:
        """Xin đủ `target` câu của một lô bằng các lượt gọi SONG SONG.

        Mỗi vòng xin phần CÒN THIẾU bằng các lượt gọi ≤4 câu bắn CÙNG LÚC, thay vì lần
        lượt từng lượt một như trước (`batch_size = min(remaining, 4)` trong vòng lặp).
        Thời gian của lô vì thế bằng số VÒNG chứ không bằng số lượt: lô 20 câu trước
        phải chờ 5 lượt nối đuôi, nay chờ 1 vòng gồm 5 lượt song song. Điều này quan
        trọng vì lô lớn nhất do tỉ lệ Bloom giảng viên đặt quyết định — đề 50 câu dồn
        vào một mức từng phải chờ 13 lượt nối tiếp, trong khi cùng 50 câu chia đều ba
        mức chỉ chờ 5.

        Vòng lặp bù VẪN GIỮ: mô hình có thể trả lại đúng câu đã có (đo thật 2026-11-30:
        đặt 20 nhận 18 vì lô dừng ở 2/4 sau hai lượt trả trùng), nên bỏ hẳn vòng lặp là
        đánh đổi số câu lấy tốc độ. Dừng sau hai vòng không có câu mới để không gọi AI
        vô hạn.
        """
        if target <= 0:
            return []
        instruction = build_instruction(answer_type)
        # `known` là các câu đề đã có ở vòng trước: vào cả bộ lọc trùng lẫn
        # `previousStems`, để vòng bù không xin lại đúng những câu vừa bị loại.
        seen: set[str] = {stem.casefold() for stem in known}
        collected: list[GeneratedQuestion] = []
        remaining = target
        empty_rounds = 0

        async def one_batch(index: int, size: int, total: int,
                            stems: list[str]) -> list[GeneratedQuestion]:
            # Các lượt trong cùng một vòng không thấy câu của nhau nên chỉ chia được
            # khía cạnh qua `batchIndex`; phần trùng còn sót bị lọc lúc gộp bên dưới.
            request = {"counts": {level: size}, "language": config["language"],
                       "focus": plan.guidance, "keyTerms": list(plan.key_terms),
                       "avoid": plan.avoid, "pages": context, "previousStems": stems,
                       "batchIndex": index + 1, "batchTotal": total}
            try:
                return await _request_batch(instruction, request, pages=allowed,
                                            limits={level: size},
                                            answer_type=answer_type,
                                            terms=plan.key_terms if plan.require_terms else ())
            except Exception:  # noqa: BLE001 — xem lý do giữ phần đã sinh ở dưới.
                # Một lượt hỏng KHÔNG được kéo đổ các lượt song song còn lại, cũng
                # không xóa công của các vòng trước (đo thật 2026-12-01: lô apply/multi
                # sinh được 1 câu rồi lỗi, kết quả về 0 → đề thiếu câu).
                logger.exception("Lô %s (%s): hỏng lượt %d/%d, giữ các lượt còn lại",
                                 level, answer_type or "tự quyết", index + 1, total)
                return []

        while remaining and empty_rounds < 2:
            sizes = split_batches(remaining)
            stems = list(known) + [item.stem for item in collected]
            batches = await asyncio.gather(
                *(one_batch(index, size, len(sizes), stems)
                  for index, size in enumerate(sizes)))
            fresh: list[GeneratedQuestion] = []
            for item in (item for batch in batches for item in batch):
                key = item.stem.casefold()
                if key in seen:
                    continue
                seen.add(key)
                fresh.append(item)
            logger.info("Sinh mức %s (%s): xin %d câu qua %d lượt song song, mới %d, "
                        "còn thiếu %d", level, answer_type or "tự quyết", remaining,
                        len(sizes), len(fresh), remaining - len(fresh))
            if not fresh:
                empty_rounds += 1
                continue
            collected.extend(fresh)
            remaining -= len(fresh)
            empty_rounds = 0
        return collected

    async def run_bucket(index: int, level: str, answer_type: str | None, target: int,
                         known: tuple[str, ...]):
        try:
            return index, await generate_bucket(level, answer_type, target, known)
        except Exception:
            logger.exception("Sinh mức Bloom %s (%s) thất bại; giữ các lô còn lại",
                             level, answer_type or "tự quyết")
            return index, []

    buckets = plan_buckets(counts, plan.single_answer)
    collected: list[GeneratedQuestion] = []
    seen: set[str] = set()
    progress_count = 0

    async def run_round(items: list[tuple[str, str | None, int]],
                        known: tuple[str, ...]) -> dict[int, list[GeneratedQuestion]]:
        nonlocal progress_count
        tasks = [asyncio.create_task(run_bucket(index, level, answer_type, target, known))
                 for index, (level, answer_type, target) in enumerate(items)]
        produced: dict[int, list[GeneratedQuestion]] = {}
        try:
            for completed in asyncio.as_completed(tasks):
                index, questions = await completed
                produced[index] = questions
                if questions:
                    progress_count += len(questions)
                    if on_progress:
                        await on_progress(progress_count)
        finally:
            for task in tasks:
                if not task.done():
                    task.cancel()
            await asyncio.gather(*tasks, return_exceptions=True)
        return produced

    def absorb(items: list[tuple[str, str | None, int]],
               produced: dict[int, list[GeneratedQuestion]]) -> dict[int, int]:
        """Gộp theo thứ tự lô, bỏ câu trùng, trả về số câu MỖI LÔ thực nhận."""
        kept: dict[int, int] = {}
        for index in range(len(items)):
            for item in produced.get(index, []):
                key = item.stem.casefold()
                if key in seen:
                    continue
                seen.add(key)
                collected.append(item)
                kept[index] = kept.get(index, 0) + 1
        return kept

    kept = absorb(buckets, await run_round(buckets, ()))
    # Lô tắc giữa đường (mô hình lặp câu, hoặc vượt hạn mức gọi) từng làm đề thiếu
    # câu vĩnh viễn, vì không chỗ nào so tổng thu được với số câu đã đặt. Hai vòng
    # bù xin lại ĐÚNG phần thiếu của từng lô nên tỉ lệ Bloom và loại đáp án giữ
    # nguyên; trần 2 vòng để không gọi AI vô hạn khi tài liệu thật sự hết ý.
    origin = {(level, answer_type): index
              for index, (level, answer_type, _) in enumerate(buckets)}
    for _ in range(2):
        short = [(level, answer_type, target - kept.get(index, 0))
                 for index, (level, answer_type, target) in enumerate(buckets)
                 if target - kept.get(index, 0) > 0]
        if not short:
            break
        logger.info("Thu được %d/%d câu; xin bù %s", len(collected),
                    config["requested_count"],
                    [(level, answer_type or "tự quyết", n) for level, answer_type, n in short])
        extra = absorb(short, await run_round(short, tuple(item.stem for item in collected)))
        if not extra:
            logger.warning("Vòng bù không thêm được câu nào; chốt %d câu", len(collected))
            break
        # Lô trong `short` đánh số lại từ 0, quy về chỉ số lô gốc để vòng sau tính đúng.
        for position, (level, answer_type, _) in enumerate(short):
            if position in extra:
                index = origin[(level, answer_type)]
                kept[index] = kept.get(index, 0) + extra[position]

    if not collected:
        raise ValueError("Mô hình không sinh được câu hỏi hợp lệ")
    if len(collected) < config["requested_count"]:
        logger.warning("Sinh thiếu %d/%d câu dù đã qua vòng bù — tài liệu có thể "
                       "không còn đủ ý cho các mức còn thiếu",
                       len(collected), config["requested_count"])
    # Gộp theo lô làm câu dễ dồn lên đầu, câu khó dồn xuống cuối (và câu 1-đáp-án tách
    # khỏi câu nhiều-đáp-án). Xáo lại để đề không xếp thành khối theo độ khó/loại câu.
    random.shuffle(collected)
    return assign_outcomes(collected, config.get("course_outcomes", []),
                           config.get("outcome_quotas", []), payload.get("materialTopicCode"))


async def _request_batch(instruction: str, request: dict[str, Any], *,
                         pages: set[int], limits: dict[str, int],
                         answer_type: str | None = None,
                         terms: tuple[str, ...] = ()) -> list[GeneratedQuestion]:
    counts = dict(request["counts"])
    for attempt in range(3):
        try:
            response = await generate_structured(
                system_instruction=instruction,
                user_content=json.dumps({**request, "counts": counts}, ensure_ascii=False),
                max_output_tokens=8192,
                timeout=120,
                max_retries=0,  # Ba lượt thử do worker quản lý ở vòng ngoài.
            )
            return validate_questions(response, pages=pages,
                                      limits={key: min(value, counts[key]) for key, value in limits.items()},
                                      answer_type=answer_type, terms=terms)
        except LlmStructuredOutputError:
            if attempt == 2:
                raise
            counts = {key: max(1, value // 2) for key, value in counts.items()}
            logger.warning("JSON sinh đề bị cắt, giảm lô xuống %s", counts)
            await asyncio.sleep(2 ** attempt)
        except LlmRateLimited as error:
            if attempt == 2:
                raise
            # Chờ đúng khoảng nhà cung cấp đòi. Backoff 1-2 giây của nhánh dưới
            # rơi trong cùng cửa sổ bị chặn nên cả ba lượt cùng thất bại và lô bị
            # bỏ dở (đo thật 2026-12-01: Free Tier đòi chờ 23 giây, mất 1 câu).
            delay = error.retry_after if error.retry_after is not None else 30.0
            logger.warning("Vượt hạn mức gọi mô hình, chờ %.0f giây rồi thử lại", delay)
            await asyncio.sleep(delay)
        except (LlmUnavailable, ValueError):
            if attempt == 2:
                raise
            await asyncio.sleep(2 ** attempt)
    raise RuntimeError("Không thể sinh đề")
