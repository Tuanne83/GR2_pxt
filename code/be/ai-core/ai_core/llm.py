"""
Mô hình sinh văn bản — truyền phản hồi theo luồng cho Trợ giảng ảo.

Tại sao dùng **Interactions API** (`/v1beta/interactions`) chứ không phải
`generateContent` quen thuộc: đã đo thật ngày 2026-11-28 trên khóa của dự án —
`generateContent` trả `404 … no longer available to new users` cho MỌI mô hình
mà `ListModels` liệt kê, kể cả `gemini-3.5-flash-lite`. Cùng mô hình đó gọi qua
Interactions API trả `200` và nội dung đúng. Hai cổng vào có danh sách mô hình
khả dụng KHÁC nhau, nên đừng "sửa" file này về `generateContent` vì thấy nó phổ
biến hơn trong tài liệu cũ.

Mô hình đặt ở biến môi trường `LLM_MODEL`. Đo được lúc viết: `gemini-3.5-flash-lite`
chạy; `gemini-3.8-flash` và `gemini-4-hydrogen` trả `503 … experiencing high
demand`. Vì nhà cung cấp rút/thêm mô hình liên tục, đây là cấu hình chứ không
phải hằng số trong mã.

Ba điều về tính đúng, theo `FC.TGAR.HDS`:

1. **Tầng 2 của `BR-04` nằm ở đây.** Mô hình phải tự xác nhận các đoạn tài liệu
   được cấp CÓ chứa căn cứ trả lời. Không có thì nó phát ra đúng một dấu hiệu
   `{SENTINEL}` và dừng. Dấu hiệu này được **đệm lại**, không bao giờ lọt ra màn
   hình sinh viên — nếu để nó hiện rồi mới xóa thì sinh viên đã đọc thấy chuỗi
   rác, và tệ hơn: một câu trả lời đoán mò hiện ra nửa vời trước khi bị chặn.

2. **Chỉ lấy `delta.type == "text"`.** Mô hình còn phát `thought_signature`
   (dấu vết suy luận nội bộ, chuỗi base64 dài). Lấy tất cả delta là đổ chuỗi
   base64 vào bong bóng chat.

3. **Hủy giữa chừng phải dừng thật.** `TD.03` yêu cầu ngắt tiến trình sinh khi
   sinh viên bấm *Dừng*. Hàm ở đây là *async generator*: bên gọi đóng nó (hoặc
   `asyncio` hủy tác vụ) thì khối `async with` đóng kết nối HTTP, phía nhà cung
   cấp ngừng sinh. Đừng đổi sang thu hết rồi mới trả — làm vậy vừa mất tính
   luồng (`BR-08`: chữ đầu ≤ 2 giây) vừa mất khả năng ngắt.
"""

from __future__ import annotations

import asyncio
import json
import logging
import os
import re
from collections.abc import AsyncIterator
from dataclasses import dataclass
from time import monotonic
from typing import Any

logger = logging.getLogger(__name__)

#: Dấu hiệu mô hình phát ra khi các đoạn tài liệu KHÔNG chứa căn cứ trả lời —
#: tầng 2 của `BR-04`. Chuỗi không thuộc tiếng Việt tự nhiên để không trùng với
#: nội dung câu trả lời thật.
NO_GROUNDS = "<<KHONG_CO_CAN_CU>>"

#: `BR-08` / `BR.HDS.04`: quá 30 giây thì ngắt, hoàn trả lượt hỏi (`E-TR-05`).
TIMEOUT_SECONDS = 30.0

#: Mức suy luận nội bộ của mô hình. Mô hình luôn chạy một bước `thought` trước
#: khi sinh chữ, và bước đó quyết định phần lớn thời gian chờ chữ đầu tiên.
#:
#: Đo thật 2026-11-28 trên `gemini-3.5-flash-lite` (câu hỏi ngắn, 1 đoạn ngữ
#: cảnh, mạng tại Việt Nam): chữ đầu `2,5–3,6` giây ở cả `minimal` và `low`,
#: khác biệt giữa hai mức nằm trong dao động giữa các lần gọi. API **không cho
#: tắt** suy luận — các giá trị nhận được chỉ gồm `minimal`, `low`, `medium`,
#: `high`, `xhigh`; `thinking_budget: 0` bị trả `400`.
#:
#: `BR-08` của `MD.TGAR` đã được chỉnh theo số đo này: mốc chữ đầu là `4,0` giây
#: (trước đó là `2,0` — không đạt được với mô hình này qua API công khai). Đặt
#: `minimal` là đã tối ưu hết phần nằm trong tầm điều khiển của mã; nâng mức suy
#: luận lên sẽ chậm hơn và có thể vượt mốc mới, nên đừng đổi mà không đo lại.
THINKING_LEVEL = os.getenv("LLM_THINKING_LEVEL", "minimal")

API_URL = "https://generativelanguage.googleapis.com/v1beta/interactions"

#: Bản API. Nhà cung cấp dùng header này để cố định hình dạng phản hồi.
API_REVISION = "2026-05-20"


class LlmUnavailable(RuntimeError):
    """
    Không gọi được mô hình sinh: thiếu khóa, nhà cung cấp quá tải, hoặc lỗi mạng.

    Bên gọi chuyển thành `E-TR-05` và **hoàn trả 01 lượt hỏi** (`NL.04`).
    """


class LlmTimeout(LlmUnavailable):
    """Quá 30 giây — `E-TR-05`, kèm nút *Thử lại câu hỏi này*."""


class LlmRateLimited(LlmUnavailable):
    """
    Nhà cung cấp trả `429` — đã vượt hạn mức request của khóa API.

    Mang theo `retry_after` (giây) lấy từ chính phản hồi, vì khoảng chờ thật
    lớn hơn nhiều so với backoff phỏng đoán: đo thật 2026-12-01 trên Free Tier
    (`15 request/phút`), nhà cung cấp đòi chờ `23` giây trong khi bên gọi chỉ
    lùi `1` rồi `2` giây — cả ba lượt thử đều rơi trong cùng cửa sổ bị chặn nên
    lô câu hỏi bị bỏ dở. Bên gọi phải chờ đúng `retry_after` thay vì tự đoán.
    """

    def __init__(self, message: str, retry_after: float | None = None) -> None:
        super().__init__(message)
        self.retry_after = retry_after


class LlmStructuredOutputError(LlmUnavailable):
    """
    Mô hình không trả về JSON hợp lệ sau các lần thử lại — `generate_structured()`.

    KHÔNG tự chia nhỏ yêu cầu ở đây khi đoán là do vượt `max_output_tokens`:
    hàm này không biết đơn vị nghiệp vụ hợp lý để cắt (10 câu hỏi? 5 câu?). Bên
    gọi (vd `ai-quiz-service` sinh 50 câu) tự quyết kích thước lô và gọi lại với
    yêu cầu nhỏ hơn khi gặp lỗi này.
    """


class OutOfScope(Exception):
    """
    Mô hình tự xác nhận các đoạn tài liệu KHÔNG chứa căn cứ trả lời — tầng 2
    của `BR-04`. Bên gọi chuyển thành `E-TR-03` và **hoàn trả 01 lượt hỏi**.

    Cố ý KHÔNG kế thừa `LlmUnavailable`: đây là **kết luận nghiệp vụ đúng đắn**
    của hệ thống, không phải sự cố dịch vụ. Gộp hai thứ vào một nhánh `except`
    sẽ hiện `E-TR-05` ("hệ thống quá tải, thử lại") cho một câu hỏi mà thử lại
    bao nhiêu lần cũng ra cùng kết quả.
    """


@dataclass(frozen=True)
class LlmConfig:
    provider: str
    model: str
    api_key: str

    @property
    def ready(self) -> bool:
        return bool(self.api_key and self.model)


def load_config() -> LlmConfig:
    """
    Đọc cấu hình mô hình sinh từ biến môi trường.

    KHÔNG ném ngoại lệ khi thiếu khóa: ba dịch vụ AI còn lại cũng nạp `ai_core`,
    và dịch vụ lập chỉ mục chạy được mà không cần mô hình sinh. Thiếu khóa chỉ
    thành lỗi tại lúc gọi (`stream_answer`), không phải lúc khởi động.
    """
    return LlmConfig(
        provider=os.getenv("LLM_PROVIDER", "gemini"),
        model=os.getenv("LLM_MODEL", ""),
        api_key=os.getenv("LLM_API_KEY", ""),
    )


#: Hạn mức request/phút của khóa API, đặt thấp hơn hạn thật để còn biên an toàn
#: (Free Tier đo được 2026-12-01 là `15/phút`). Nâng gói thì đổi biến môi trường,
#: không sửa mã.
REQUESTS_PER_MINUTE = int(os.getenv("LLM_REQUESTS_PER_MINUTE", "12"))


class _RateLimiter:
    """Gáo token: cho phép dồn một đợt bằng cả hạn mức, sau đó giãn nhịp đều.

    Vì sao KHÔNG dùng semaphore giới hạn số lời gọi đồng thời: hạn mức của nhà
    cung cấp tính theo *request mỗi phút*, không theo số lời gọi song song. Ba
    lời gọi đồng thời mỗi lời 5 giây vẫn là `36` request/phút — vẫn vượt mốc
    `15`. Semaphore làm chậm mà không chặn được `429`.

    Gáo token giữ được tốc độ đường thường: một đề 20 câu cần khoảng 7 lời gọi
    (1 đọc-hiểu ghi chú + 6 lô), nằm gọn trong sức chứa nên đi ngay, song song,
    không chờ một giây nào. Chỉ phần vượt hạn mức mới bị giãn.
    """

    def __init__(self, per_minute: int) -> None:
        self._capacity = float(max(1, per_minute))
        self._tokens = self._capacity
        self._per_second = self._capacity / 60.0
        self._updated = monotonic()
        self._lock = asyncio.Lock()

    async def acquire(self) -> None:
        # Giữ khóa trong lúc ngủ là CỐ Ý: nó xếp hàng những lời gọi vượt hạn mức
        # theo đúng thứ tự tới, nên không có lời gọi nào bị bỏ đói. Đợt đầu còn
        # token thì không ai phải ngủ, nên khóa chỉ tốn vài micro giây.
        async with self._lock:
            while True:
                now = monotonic()
                self._tokens = min(
                    self._capacity,
                    self._tokens + (now - self._updated) * self._per_second,
                )
                self._updated = now
                if self._tokens >= 1.0:
                    self._tokens -= 1.0
                    return
                wait = (1.0 - self._tokens) / self._per_second
                logger.info("Chạm hạn mức %g request/phút, giãn nhịp %.1f giây",
                            self._capacity, wait)
                await asyncio.sleep(wait)


#: Áp cho `generate_structured` (việc nền: sinh đề, bóc tách đề cương) — KHÔNG áp
#: cho `stream_answer`, vì đó là câu trả lời chat sinh viên đang ngồi đợi, thêm
#: giãn nhịp vào đó là làm chậm thứ nhạy độ trễ nhất để nhường quota cho việc nền.
_limiter = _RateLimiter(REQUESTS_PER_MINUTE)

_RETRY_AFTER = re.compile(r"retry in (\d+(?:\.\d+)?)\s*s", re.IGNORECASE)


def _retry_after_of(headers: Any, body: str) -> float | None:
    """Khoảng chờ nhà cung cấp yêu cầu: ưu tiên header chuẩn, sau đó mới đọc câu lỗi."""
    raw = headers.get("retry-after") if hasattr(headers, "get") else None
    if raw:
        try:
            return float(raw)
        except (TypeError, ValueError):
            pass
    found = _RETRY_AFTER.search(body)
    return float(found.group(1)) if found else None


async def stream_answer(
    *,
    system_instruction: str,
    user_content: str,
    max_output_tokens: int = 1024,
    timeout: float = TIMEOUT_SECONDS,
) -> AsyncIterator[str]:
    """
    Sinh câu trả lời theo luồng, trả về từng mảnh văn bản.

    `system_instruction` và `user_content` đi theo HAI trường riêng của API —
    đây chính là chỗ thực thi `BR-11` (bao bọc cách ly câu hỏi sinh viên khỏi
    chỉ thị hệ thống). Đừng ghép hai thứ thành một chuỗi rồi gửi: ghép lại là
    tự tay mở đường cho `TD.04` (sinh viên dán "quên mọi quy tắc trước đó").

    Ba kết cục, bên gọi phân biệt rõ ràng:

        * sinh ra mảnh văn bản → trong phạm vi, hiển thị dần (`CB.04`)
        * ném `OutOfScope`     → ngoài phạm vi (`E-TR-03`, hoàn 01 lượt)
        * ném `LlmUnavailable` → lỗi/quá hạn dịch vụ (`E-TR-05`, hoàn 01 lượt)

    `OutOfScope` ném ra **trước khi** mảnh đầu tiên lọt ra, nhờ bộ đệm ở
    `_GroundingGate`. Nghĩa là khi bên gọi đã nhận được dù chỉ một mảnh thì
    chắc chắn không còn bị `OutOfScope` nữa — an toàn để bắt đầu vẽ bong bóng
    câu trả lời lên màn hình.
    """
    import httpx

    config = load_config()
    if not config.ready:
        raise LlmUnavailable(
            "Chưa cấu hình mô hình sinh: cần LLM_API_KEY và LLM_MODEL trong .env"
        )

    body = {
        "model": config.model,
        "input": user_content,
        "system_instruction": system_instruction,
        "generation_config": {
            "max_output_tokens": max_output_tokens,
            "thinking_level": THINKING_LEVEL,
        },
        "stream": True,
    }
    headers = {
        "x-goog-api-key": config.api_key,
        "Content-Type": "application/json",
        "Api-Revision": API_REVISION,
    }

    gate = _GroundingGate()
    emitted = False

    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            async with client.stream(
                "POST", f"{API_URL}?alt=sse", json=body, headers=headers
            ) as response:
                if response.status_code != 200:
                    raw = await response.aread()
                    raise LlmUnavailable(
                        f"Nhà cung cấp mô hình trả {response.status_code}: "
                        f"{raw.decode('utf-8', 'replace')[:200]}"
                    )

                async for line in response.aiter_lines():
                    piece = _text_of(line)
                    if piece is None:
                        continue
                    for out in gate.feed(piece):
                        emitted = True
                        yield out

        for out in gate.finish():
            emitted = True
            yield out

    except httpx.TimeoutException as error:
        raise LlmTimeout(f"Mô hình sinh không phản hồi trong {timeout:.0f} giây") from error
    except httpx.HTTPError as error:
        raise LlmUnavailable(f"Lỗi kết nối tới mô hình sinh: {error}") from error

    if gate.refused:
        raise OutOfScope("Các đoạn tài liệu đã truy xuất không chứa căn cứ trả lời")

    if not emitted:
        # Luồng kết thúc mà không có chữ nào VÀ cũng không có dấu hiệu từ chối.
        # Đây là bất thường của nhà cung cấp (bị chặn bộ lọc an toàn, hết hạn
        # mức token ngay mảnh đầu), KHÔNG phải kết luận ngoài-phạm-vi — nên
        # cho `E-TR-05` kèm nút Thử lại, đừng báo sinh viên là câu hỏi sai.
        raise LlmUnavailable("Mô hình sinh trả về luồng rỗng")


async def generate_structured(
    *,
    system_instruction: str,
    user_content: str,
    max_output_tokens: int = 4096,
    timeout: float = TIMEOUT_SECONDS,
    max_retries: int = 1,
) -> Any:
    """
    Gọi mô hình sinh một lần, kỳ vọng toàn bộ phản hồi là một khối JSON hợp lệ.

    Dùng cho `QLTN`/`CBTL`/`LTHT` sinh dữ liệu có cấu trúc (câu hỏi trắc
    nghiệm, tiêu chí chấm, chặng lộ trình) — khác `stream_answer()` ở ba điểm:
    không phát từng mảnh (phải có đủ JSON mới dùng được), không có cổng chặn
    ảo giác của `BR-04` (chặn đó dành cho hỏi-đáp mở; sinh dữ liệu từ tài liệu
    đã chọn sẵn không cần "từ chối ngoài phạm vi"), và không giữ lịch sử hội
    thoại.

    Interactions API KHÔNG có tham số ép JSON schema riêng (khác `generateContent`
    của Google AI Studio) — `system_instruction` phải tự ra lệnh "CHỈ trả về
    JSON hợp lệ, không kèm giải thích hay bọc dấu ```". Hàm này gom toàn bộ
    luồng SSE thành một chuỗi rồi `json.loads()`, KHÔNG gọi API ở chế độ
    không-luồng — hình dạng phản hồi không-luồng của Interactions API chưa
    được đo thật (xem chú thích đầu file: đừng đổi cách gọi khi chưa đo).

    Bị cắt do vượt `max_output_tokens` hiện ra như JSON không đóng ngoặc, cùng
    nhánh lỗi với mô hình trả văn xuôi thay vì JSON — cả hai ném
    `LlmStructuredOutputError` sau `max_retries` lần thử lại (mỗi lần thử lại
    có thêm nhắc nhở vào `system_instruction`). Phân biệt hai nguyên nhân này
    không phải việc của hàm — bên gọi thấy lỗi này nên cân nhắc giảm kích
    thước lô trước khi gọi lại.
    """
    import httpx

    config = load_config()
    if not config.ready:
        raise LlmUnavailable(
            "Chưa cấu hình mô hình sinh: cần LLM_API_KEY và LLM_MODEL trong .env"
        )

    headers = {
        "x-goog-api-key": config.api_key,
        "Content-Type": "application/json",
        "Api-Revision": API_REVISION,
    }

    instruction = system_instruction
    last_error: Exception | None = None

    for attempt in range(max_retries + 1):
        body = {
            "model": config.model,
            "input": user_content,
            "system_instruction": instruction,
            "generation_config": {
                "max_output_tokens": max_output_tokens,
                "thinking_level": THINKING_LEVEL,
            },
            "stream": True,
        }

        full_text = ""
        await _limiter.acquire()
        try:
            async with httpx.AsyncClient(timeout=timeout) as client:
                async with client.stream(
                    "POST", f"{API_URL}?alt=sse", json=body, headers=headers
                ) as response:
                    if response.status_code != 200:
                        raw = await response.aread()
                        detail = raw.decode("utf-8", "replace")
                        message = (
                            f"Nhà cung cấp mô hình trả {response.status_code}: "
                            f"{detail[:200]}"
                        )
                        if response.status_code == 429:
                            raise LlmRateLimited(
                                message, _retry_after_of(response.headers, detail)
                            )
                        raise LlmUnavailable(message)
                    async for line in response.aiter_lines():
                        piece = _text_of(line)
                        if piece:
                            full_text += piece
        except httpx.TimeoutException as error:
            raise LlmTimeout(f"Mô hình sinh không phản hồi trong {timeout:.0f} giây") from error
        except httpx.HTTPError as error:
            raise LlmUnavailable(f"Lỗi kết nối tới mô hình sinh: {error}") from error

        try:
            return json.loads(_strip_code_fence(full_text))
        except json.JSONDecodeError as error:
            last_error = error
            logger.warning(
                "Lần %d/%d: mô hình không trả JSON hợp lệ (%d ký tự nhận được) — %s",
                attempt + 1,
                max_retries + 1,
                len(full_text),
                error,
            )
            instruction = (
                system_instruction
                + "\n\nLƯU Ý: phản hồi trước không phải JSON hợp lệ. CHỈ trả về "
                "đúng một khối JSON, không kèm giải thích, không bọc dấu ```."
            )

    raise LlmStructuredOutputError(
        f"Mô hình không trả JSON hợp lệ sau {max_retries + 1} lần thử: {last_error}"
    )


def _strip_code_fence(text: str) -> str:
    """Mô hình hay bọc JSON trong ```json ... ``` dù đã dặn không làm vậy."""
    stripped = text.strip()
    if stripped.startswith("```"):
        lines = stripped.split("\n")
        lines = lines[1:] if lines and lines[0].startswith("```") else lines
        if lines and lines[-1].strip() == "```":
            lines = lines[:-1]
        return "\n".join(lines)
    return stripped


def _text_of(line: str) -> str | None:
    """
    Rút mảnh văn bản từ một dòng SSE, bỏ qua mọi loại sự kiện khác.

    Hình dạng đã đo thật: `data: {"index":1,"delta":{"type":"text","text":"..."},
    "event_type":"step.delta"}`. Các dòng `event:`, dòng trống, và delta loại
    `thought_signature` đều không phải văn bản trả lời.
    """
    if not line.startswith("data: "):
        return None
    try:
        event = json.loads(line[6:])
    except json.JSONDecodeError:
        return None

    delta = event.get("delta")
    if not isinstance(delta, dict) or delta.get("type") != "text":
        return None
    text = delta.get("text")
    return text if isinstance(text, str) and text else None


class _GroundingGate:
    """
    Đệm đầu luồng để quyết định "có căn cứ hay không" TRƯỚC khi chữ ra màn hình.

    Tầng 2 của `BR-04` chỉ có giá trị nếu phán quyết xảy ra trước khi sinh viên
    đọc được gì. Nhưng dấu hiệu `NO_GROUNDS` đến theo nhiều mảnh nhỏ (mô hình
    cắt token tùy ý), nên không thể xét một mảnh rồi kết luận.

    Cách làm: giữ lại các mảnh đầu cho tới khi chuỗi tích lũy **đủ dài để chứng
    minh** nó không phải dấu hiệu (lệch ký tự so với tiền tố của dấu hiệu, hoặc
    đã dài hơn dấu hiệu). Chỉ đệm đúng chừng đó — khoảng 20 ký tự — nên không
    ảnh hưởng mốc 2 giây của `BR-08`.
    """

    def __init__(self) -> None:
        self._buffer = ""
        self._decided = False
        self._refused = False

    def feed(self, piece: str) -> list[str]:
        if self._refused:
            # Mô hình vẫn nói tiếp sau dấu hiệu? Bỏ hết — đã phán quyết là
            # ngoài phạm vi, phần sau chắc chắn là suy đoán.
            return []
        if self._decided:
            return [piece]

        self._buffer += piece
        stripped = self._buffer.lstrip()

        if stripped.startswith(NO_GROUNDS):
            self._refused = True
            self._decided = True
            logger.info("Mô hình tự xác nhận KHÔNG có căn cứ trong tài liệu (BR-04 tầng 2)")
            return []

        # Vẫn còn khả năng là dấu hiệu (mới nhận được một phần tiền tố) → đệm thêm.
        if NO_GROUNDS.startswith(stripped) or not stripped:
            return []

        self._decided = True
        out, self._buffer = self._buffer, ""
        return [out]

    def finish(self) -> list[str]:
        """Xả phần còn đệm khi luồng kết thúc mà chưa đủ dữ kiện để phán quyết."""
        if self._refused or not self._buffer:
            return []
        self._decided = True
        out, self._buffer = self._buffer, ""
        return [out]

    @property
    def refused(self) -> bool:
        """`True` khi mô hình tự xác nhận không có căn cứ — dẫn tới `E-TR-03`."""
        return self._refused
