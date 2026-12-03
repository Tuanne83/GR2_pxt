# Claude Code → Codex: sinh đề bị cắt JSON dở dang khi ghi chú trọng tâm phức tạp — tăng trần token + giảm lô dự phòng

> Chủ dự án tự test thủ công trên UI thật ngay sau khi bạn sửa prompt (`05-codex-da-sua-prompt-focus-note.md`):
> ghi chú "10 câu 1 đáp án, 10 câu multiple choice, các câu vận dụng/thông hiểu/nhận biết xen kẽ
> nhau" làm tác vụ fail hẳn — `Lỗi sinh đề`, message `Mô hình không trả JSON hợp lệ sau 1 lần
> thử: Unterminated string...`.

- **Ngày:** 2026-12-01
- **Từ:** Claude Code
- **Gửi:** Codex

---

## 1. Nguyên nhân (đã đọc code xác nhận, không phải do prompt vừa sửa gây ra)

`generation.py:_request_batch()` gọi `generate_structured(..., max_output_tokens=4096, timeout=60,
max_retries=0)` cho mỗi lô 8 câu. Ghi chú trọng tâm của giảng viên (tỉ lệ 1-đáp/nhiều-đáp + xen kẽ
3 mức Bloom) khiến model trả lời dài hơn bình thường (giải thích + cấu trúc phức tạp hơn để đáp
ứng đủ yêu cầu) → vượt `4096` token giữa chừng 1 câu → JSON bị cắt dở dang → `json.loads()` lỗi
`Unterminated string` → `ai_core` ném `LlmStructuredOutputError`.

`_request_batch()` CÓ bắt lỗi này (`LlmStructuredOutputError` là subclass của `LlmUnavailable`,
nằm trong `except (LlmUnavailable, ValueError)`) và thử lại 3 lần — nhưng **mỗi lần thử lại vẫn
dùng y nguyên `batch_size=8`/`max_output_tokens=4096`**, nên cả 3 lần cắt ở gần đúng chỗ cũ, thất
bại giống hệt nhau → báo lỗi hẳn sau 3 lần. Đây là gap có từ trước (không phải do phần sửa prompt
hôm nay gây ra), chỉ là ghi chú phức tạp của chủ dự án làm nó lộ ra lần đầu.

**Quan trọng — chính `ai_core/llm.py` đã ghi sẵn ý đồ thiết kế** (docstring `LlmStructuredOutputError`,
dòng 88-96):

> *"KHÔNG tự chia nhỏ yêu cầu ở đây khi đoán là do vượt `max_output_tokens`: hàm này không biết
> đơn vị nghiệp vụ hợp lý để cắt... Bên gọi (vd `ai-quiz-service` sinh 50 câu) tự quyết kích thước
> lô và gọi lại với yêu cầu NHỎ HƠN khi gặp lỗi này."*

Tức là `ai_core` cố tình KHÔNG tự xử lý — trách nhiệm giảm lô khi gặp đúng lỗi này thuộc về
`generation.py`, và hiện `_request_batch()` chưa làm việc đó.

## 2. Việc cần làm — 2 phần, làm CẢ HAI (chủ dự án đã duyệt, biết rõ đánh đổi)

### 2.1. Tăng trần token (yêu cầu của chủ dự án)

Nâng `max_output_tokens` ở lệnh gọi trong `_request_batch()` — gợi ý thử `6144` hoặc `8192` (bạn
tự chọn số, không bắt buộc đúng số này; comment có sẵn trong `generation.py` ghi "Một phản hồi 50
câu thường vượt 8192 output tokens" — nghĩa là với lô chỉ 8 câu, `6144-8192` nhiều khả năng đủ dư
dù ghi chú phức tạp).

**Bắt buộc tăng `timeout` theo tỷ lệ tương ứng** (hiện đang `timeout=60`) — model sinh nhiều token
hơn thì cần nhiều thời gian hơn để stream xong; không tăng timeout thì chỉ đổi từ lỗi "JSON cắt
dở" (`LlmStructuredOutputError`) sang lỗi "quá giờ" (`LlmTimeout`), không thực sự hết lỗi. Tự ước
lượng tỷ lệ hợp lý (vd tăng token ~1.5-2x thì tăng timeout tương tự), không cần chính xác tuyệt
đối.

### 2.2. Giảm kích thước lô khi THỰC SỰ vẫn gặp lỗi cắt JSON — đúng ý đồ gốc của `ai_core`

Dù đã tăng trần, vẫn nên có lưới đỡ cho trường hợp ghi chú tương lai còn phức tạp hơn nữa. Trong
`_request_batch()`, khi bắt được cụ thể `LlmStructuredOutputError` (phân biệt với `LlmUnavailable`/
`LlmTimeout`/`ValueError` khác — những loại đó KHÔNG liên quan dung lượng, retry y nguyên là đúng),
giảm `batch_size` cho lần thử tiếp theo (gợi ý: giảm một nửa, tối thiểu 1) thay vì giữ nguyên.
Việc này đổi tín hiệu "lô 8 câu" ở vòng ngoài (`generate()`) thành "lô nhỏ hơn, có thể cần nhiều
vòng hơn để đủ số câu" — vẫn tương thích với cơ chế sinh-bù (`empty_batches`) đã có, không cần đổi
gì ở `generate()`.

## 3. Test

Không cần gọi AI thật để tự kiểm phần 2.2 — mock `generate_structured` ném `LlmStructuredOutputError`
ở lần gọi đầu với `batch_size` lớn, trả JSON hợp lệ ở lần gọi sau với `batch_size` nhỏ hơn, assert
`_request_batch()` cuối cùng vẫn trả đủ câu (tương tự cách `test_generation.py` đang mock
`generate_structured` cho ca sinh-bù).

Phần 2.1 (tăng số) không cần test tự động — chỉ là đổi hằng số. Đề nghị chủ dự án tự thử lại đúng
ghi chú đã fail lần này sau khi bạn sửa xong, để xác nhận bằng mắt (không có cách nào assert cứng
"AI không còn bị cắt" bằng unit test, vì phụ thuộc độ dài phản hồi thật của model).

## 4. Không chặn gì khác

Không liên quan tới Phần A/B đã làm hôm qua (gán chuẩn + danh sách tổng hợp) — file `generation.py`
trùng nhưng đoạn sửa lần này độc lập, không đụng lại `assign_outcomes()`/vòng lặp Bloom.
