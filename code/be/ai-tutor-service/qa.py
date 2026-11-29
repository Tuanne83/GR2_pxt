"""
FC.TGAR.HDS — hỏi đáp dạng luồng trên kho tri thức của một lớp học phần.

Phân chia trách nhiệm (giữ đúng nguyên tắc mỗi dịch vụ một CSDL):

* **Core LMS** sở hữu xác thực, quyền thành viên lớp và cờ bật/tắt Trợ giảng.
  Nó xác minh sinh viên rồi chuyển tiếp câu hỏi sang đây.
* **Dịch vụ này** sở hữu toàn bộ phần *lượt hỏi*: kho tri thức
  (`knowledge_docs`, `doc_chunks`, Qdrant), hạn mức (`daily_quotas`), phiên và
  lượt hỏi đáp (`chat_sessions`, `chat_messages`, `message_citations`) — tất cả
  nằm trong `gr2_tgar` theo `ai-tutor-rag-erd.md`.

Hạn mức để ở đây vì nó được suy từ chính các lượt hỏi; đặt nó sang `gr2_core`
là tạo ra hai nguồn sự thật phải đồng bộ với nhau. Việc tạm giữ và hoàn trả
lượt nằm ở `store.py`.

Mô-đun này chỉ lo truy xuất và sinh, trả về đúng ba loại kết cục để tuyến HTTP
quyết định hoàn lượt hay không: có nội dung · ngoài phạm vi (`E-TR-03`) · lỗi
hoặc quá hạn (`E-TR-05`).

Ngưỡng lọc thô tầng 1 của `BR-04` đặt ở biến môi trường, KHÔNG viết cứng. Phép
đo đã làm (ghi trong Ghi chú của `BR-04`) cho thấy không mô hình nhúng nào tách
được sàn-trong-phạm-vi khỏi trần-ngoài-phạm-vi đủ xa để một hằng số là an toàn.
Nên mặc định ở đây cố tình đặt THẤP: nó chỉ chặn trường hợp kho tri thức không
có gì liên quan chút nào, còn phán quyết thật thuộc tầng 2 trong `prompts.py`.
"""

from __future__ import annotations

import logging
import os
from collections.abc import AsyncIterator
from dataclasses import dataclass

from ai_core import Hit, embed_query, search
from ai_core.llm import LlmUnavailable, OutOfScope, stream_answer

import prompts

logger = logging.getLogger(__name__)

#: Câu từ chối chuẩn của `E-TR-03`, nguyên văn theo `BR-04` của `MD.TGAR`.
REFUSAL_MESSAGE = (
    "Câu hỏi này nằm ngoài tài liệu của lớp nên mình không thể trả lời chắc chắn. "
    "Bạn vui lòng tham khảo thêm tài liệu môn học hoặc thảo luận cùng giảng viên nhé!"
)

#: Câu lỗi của `E-TR-05`, nguyên văn theo `FC.TGAR.HDS.NL.04`.
SERVICE_SLOW_MESSAGE = (
    "Hệ thống phản hồi chậm do quá tải mạng. Vui lòng bấm 'Thử lại' hoặc đổi câu hỏi khác."
)

#: Số đoạn truy xuất — `CB.03` quy định từ 3 đến 5.
TOP_K = 5

#: Ngưỡng lọc thô tầng 1. Xem chú thích đầu file về việc vì sao để thấp.
RETRIEVAL_FLOOR = float(os.getenv("TGAR_RETRIEVAL_FLOOR", "0.60"))

#: `BR-05`: chỉ ghép tối đa 5 lượt gần nhất trong CÙNG phiên.
HISTORY_TURNS = 5

#: Số câu HỎI gần nhất ghép vào truy vấn tìm tài liệu (khác `HISTORY_TURNS` —
#: xem chú thích ở `retrieve()`). Giữ nhỏ: ghép nhiều câu hỏi cũ không cùng chủ
#: đề sẽ kéo kết quả tìm kiếm lệch khỏi ý định thật của câu hỏi hiện tại.
RETRIEVAL_HISTORY_TURNS = 2


#: Độ dài đoạn trích lưu kèm thẻ trích dẫn. Đủ để đọc hiểu ngữ cảnh khi tài
#: liệu gốc đã bị thay, nhưng không chép lại cả đoạn 500 từ vào mỗi thẻ.
QUOTE_CHARS = 400


@dataclass(frozen=True)
class Citation:
    """Một thẻ trích dẫn `[Tên tài liệu.pdf, trang X]` dưới bong bóng trả lời."""

    material_id: str
    file_name: str
    page_number: int
    quoted_text: str = ""

    @property
    def label(self) -> str:
        return f"{self.file_name}, trang {self.page_number}"


@dataclass
class AnswerContext:
    """Kết quả truy xuất, dùng cho cả phần sinh lẫn phần thẻ trích dẫn."""

    hits: list[Hit]
    mode: prompts.Mode
    badge: str
    top_similarity: float

    @property
    def citations(self) -> list[Citation]:
        """
        Thẻ trích dẫn, mỗi (tài liệu, trang) chỉ một thẻ.

        Hai đoạn liền nhau trong cùng một trang là chuyện thường (một trang
        giáo trình dài hơn 500 từ sẽ bị chia), nhưng hiện hai thẻ giống nhau
        dưới một câu trả lời thì trông như lỗi.
        """
        seen: set[tuple[str, int]] = set()
        out: list[Citation] = []
        for hit in self.hits:
            key = (hit.material_id, hit.page_number)
            if key in seen:
                continue
            seen.add(key)
            out.append(
                Citation(
                    material_id=hit.material_id,
                    file_name=hit.file_name,
                    page_number=hit.page_number,
                    quoted_text=hit.content[:QUOTE_CHARS],
                )
            )
        return out


async def retrieve(
    *, class_id: str, question: str, history: list[tuple[str, str]] | None = None
) -> AnswerContext | None:
    """
    `CB.03` — truy xuất ngữ cảnh trong kho tri thức của ĐÚNG lớp học phần.

    Trả `None` khi bị chặn ở lọc thô tầng 1 (`BR-04`) — bên gọi coi là
    ngoài phạm vi (`E-TR-03`) và hoàn trả lượt hỏi.

    `class_id` luôn thành bộ lọc trong Qdrant (xem `ai_core.vector.search`) —
    đây là chỗ `BR-01` được thực thi, không có đường gọi nào bỏ qua được.

    `history` chỉ dùng để LÀM GIÀU câu hỏi trước khi tìm tài liệu — câu hỏi
    tiếp nối ngắn ("giải thích chi tiết đi", "còn gì nữa không") tự nó không
    mang từ khóa nào, nên embed riêng nó luôn ra điểm liên quan thấp và bị tầng
    1 chặn oan (phát hiện thật 2026-11-28: "Có bao nhiêu đường truyền vật lý?"
    rồi "Giải thích chi tiết đi" bị từ chối `E-TR-03` dù cùng chủ đề). Chỉ ghép
    tối đa `RETRIEVAL_HISTORY_TURNS` câu HỎI gần nhất (bỏ câu trả lời) — ghép
    cả câu trả lời sẽ pha loãng vector tìm kiếm vì câu trả lời dài hơn nhiều so
    với câu hỏi. Câu hỏi gốc vẫn dùng nguyên văn cho `classify()` và cho bước
    sinh câu trả lời — chỉ bước tìm tài liệu dùng bản đã làm giàu.
    """
    prior_questions = [q for q, _ in (history or [])[-RETRIEVAL_HISTORY_TURNS:]]
    retrieval_query = "\n".join([*prior_questions, question])

    vector = embed_query(retrieval_query)
    hits = await search(class_id=class_id, query_vector=vector, limit=TOP_K)

    if not hits:
        logger.info("Lớp %s: kho tri thức không trả về đoạn nào", class_id)
        return None

    top = hits[0].score
    if top < RETRIEVAL_FLOOR:
        logger.info(
            "Lớp %s: điểm cao nhất %.3f dưới ngưỡng lọc thô %.2f — ngoài phạm vi (tầng 1)",
            class_id,
            top,
            RETRIEVAL_FLOOR,
        )
        return None

    mode = prompts.classify(question)
    return AnswerContext(
        hits=hits, mode=mode, badge=prompts.BADGE[mode], top_similarity=top
    )


async def answer(
    *,
    class_id: str,
    question: str,
    history: list[tuple[str, str]] | None = None,
    mode: prompts.Mode | None = None,
) -> AsyncIterator[tuple[str, object]]:
    """
    `CB.03` đến `CB.05` — sinh câu trả lời theo luồng.

    Phát ra từng cặp `(loại, dữ liệu)` để bên gọi dựng SSE:

        ("mode",     {"mode":…, "badge":…, "topSimilarity":…})  — khi biết chế độ
        ("delta",    "<mảnh văn bản>")              — nhiều lần
        ("citations", [ {...}, ... ])               — sau khi sinh xong
        ("refusal",  {"code": "E-TR-03", ...})      — ngoài phạm vi, hoàn lượt
        ("error",    {"code": "E-TR-05", ...})      — lỗi/quá hạn, hoàn lượt

    `refusal` và `error` KHÔNG bao giờ xuất hiện sau `delta` đầu tiên: cổng đệm
    trong `ai_core.llm` đã chốt phán quyết trước khi mảnh đầu lọt ra. Nhờ vậy
    giao diện không phải xóa chữ đã hiện.
    """
    context = await retrieve(class_id=class_id, question=question, history=history)

    if context is None:
        yield "refusal", {"code": "E-TR-03", "message": REFUSAL_MESSAGE, "tier": 1}
        return

    # Kèm `topSimilarity` để tuyến HTTP ghi vào `chat_messages`. Cột đó là dữ
    # liệu hiệu chỉnh ngưỡng tầng 1 của `BR-04`: muốn biết ngưỡng nên đặt bao
    # nhiêu thì phải có số đo trên câu hỏi thật, không phải trên 14 câu thử.
    yield "mode", {
        "mode": context.mode.value,
        "badge": context.badge,
        "topSimilarity": round(context.top_similarity, 3),
    }

    prompt = prompts.build(
        question=question,
        hits=context.hits,
        history=(history or [])[-HISTORY_TURNS:],
        mode=mode or context.mode,
    )

    try:
        async for piece in stream_answer(
            system_instruction=prompt.system_instruction,
            user_content=prompt.user_content,
        ):
            yield "delta", piece

    except OutOfScope:
        # Tầng 2 của `BR-04` — chốt chặn CHÍNH. Mô hình đã đọc các đoạn và tự
        # xác nhận chúng không chứa căn cứ. Cùng mã lỗi, cùng việc hoàn lượt
        # như tầng 1, nhưng ghi `tier` khác để `FC.TGAR.TKV` thống kê được
        # tầng nào đang chặn nhiều hơn.
        yield "refusal", {"code": "E-TR-03", "message": REFUSAL_MESSAGE, "tier": 2}
        return

    except LlmUnavailable as error:
        logger.warning("Lớp %s: mô hình sinh không phục vụ được — %s", class_id, error)
        yield "error", {"code": "E-TR-05", "message": SERVICE_SLOW_MESSAGE}
        return

    yield "citations", [
        {
            "materialId": citation.material_id,
            "fileName": citation.file_name,
            "pageNumber": citation.page_number,
            "label": citation.label,
            # Nguyên văn đoạn đã dùng. `BR-06` yêu cầu thẻ trích dẫn cũ vẫn
            # đọc được sau khi giảng viên thay hoặc gỡ tài liệu, nên nội dung
            # phải được chụp lại tại đây chứ không chỉ trỏ sang `doc_chunks`.
            "quotedText": citation.quoted_text,
        }
        for citation in context.citations
    ]
