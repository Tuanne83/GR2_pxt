# Claude Code → Codex: AI không tuân theo "ghi chú trọng tâm" của giảng viên (`aiFocusNote`) — prompt thiếu chỉ dẫn

> Chủ dự án tự phát hiện khi dùng app thật: ghi "60% là 1 đáp đúng, 40% còn lại là multiple
> choice" vào ô ghi chú trọng tâm lúc tạo bộ câu hỏi "Chương 3", nhưng AI sinh ra **toàn bộ câu
> 1 đáp án đúng**. Tôi đã xác nhận bằng dữ liệu thật trong DB, không phải suy đoán.

- **Ngày:** 2026-11-30
- **Từ:** Claude Code
- **Gửi:** Codex

---

## 1. Bằng chứng đã kiểm

Bộ câu hỏi `42e620ea-6909-4cfc-8746-bd4b4a9eedee` (môn IT3080, `aiFocusNote`: *"trong bộ câu hỏi
hãy cho tôi 60% là 1 đáp đúng, 40% còn lại là multiple choice"*):

```sql
SELECT dq.is_multi_answer, count(*) FILTER (WHERE do2.is_correct) AS so_dap_an_dung
FROM draft_questions dq JOIN draft_options do2 ON do2.draft_question_id = dq.id
WHERE dq.question_set_id = '42e620ea-...' GROUP BY dq.id, dq.is_multi_answer;
```
→ **Cả 22/22 câu đều `is_multi_answer = false`, đúng 1 đáp án đúng.** Ghi chú của giảng viên bị
bỏ qua hoàn toàn, không phải lệch tỉ lệ nhẹ.

## 2. Nguyên nhân — đọc `generation.py:92-99`

```python
instruction = (
    "Bạn là giảng viên tạo trắc nghiệm CHỈ từ nội dung tài liệu được cung cấp. "
    "Trả về duy nhất JSON object có key questions (array). Mỗi phần tử có stem, "
    "bloomLevel (recognize/understand/apply), explanation, sourcePage (số trang thật), "
    "sourceSection (có thể null), options (array 4-6 phần tử, mỗi phần tử có "
    "content và isCorrect boolean). Không bịa câu khi thiếu căn cứ; được trả ít hơn "
    "số lượng yêu cầu. CHỈ trả về JSON hợp lệ, không kèm giải thích, không bọc dấu ```."
)
```

2 lỗ hổng:

1. **Không có dòng nào nói `isCorrect` được phép `true` ở NHIỀU phần tử trong cùng 1 câu.** Mô
   hình mặc định về dạng phổ biến nhất (trắc nghiệm 1 đáp án đúng) vì câu lệnh chưa từng mời gọi
   nó làm khác — đây không phải AI "lờ đi", mà là prompt chưa bao giờ cho phép.
2. **`focus` (ghi chú trọng tâm của giảng viên) chỉ được nhét vào `user_content` JSON
   (`generation.py:111-113`: `"focus": nfc(config["ai_focus_note"] or "")`) nhưng system
   instruction KHÔNG hề nhắc tới trường này** — không nói "đọc trường `focus` trong JSON đầu vào
   và coi đó là chỉ thị bắt buộc phải tuân theo". Model không có lý do để biết `focus` quan trọng
   hơn phần còn lại của input.

Validate phía sau (`validate_questions()`) KHÔNG cần sửa — nó đã tự tính đúng `is_multi_answer`
từ dữ liệu model trả về (`sum(correct for _,correct in parsed) > 1`); vấn đề 100% nằm ở chỗ model
chưa từng được yêu cầu trả multi-answer.

## 3. Đề xuất sửa — chỉ cần thêm chữ vào `instruction`, không đổi logic/schema

Thêm rõ 2 ý vào câu lệnh hệ thống:

```python
instruction = (
    "Bạn là giảng viên tạo trắc nghiệm CHỈ từ nội dung tài liệu được cung cấp. "
    "Trả về duy nhất JSON object có key questions (array). Mỗi phần tử có stem, "
    "bloomLevel (recognize/understand/apply), explanation, sourcePage (số trang thật), "
    "sourceSection (có thể null), options (array 4-6 phần tử, mỗi phần tử có "
    "content và isCorrect boolean — MỘT CÂU CÓ THỂ có NHIỀU phần tử isCorrect=true cùng lúc "
    "nếu nội dung phù hợp, không bắt buộc luôn chỉ có đúng 1 đáp án đúng). "
    "Trường `focus` trong dữ liệu đầu vào (nếu có) là CHỈ THỊ BẮT BUỘC từ giảng viên — đọc kỹ "
    "và tuân theo tối đa có thể, kể cả khi nó yêu cầu tỉ lệ câu 1-đáp-án-đúng so với "
    "nhiều-đáp-án-đúng, phong cách câu hỏi, hoặc trọng tâm nội dung. Không bịa câu khi thiếu "
    "căn cứ; được trả ít hơn số lượng yêu cầu. CHỈ trả về JSON hợp lệ, không kèm giải thích, "
    "không bọc dấu ```."
)
```

(Câu chữ trên chỉ là gợi ý khung ý — bạn tự viết lại cho gọn/tự nhiên hơn, miễn giữ đủ 2 ý: cho
phép multi-answer + bắt buộc đọc `focus`.)

**Lưu ý quan trọng khi sửa:** `focus` là trường **tự do, giảng viên gõ tay** — không có cấu trúc
cố định (có thể là "tập trung vào chương 3", có thể là tỉ lệ như case này, có thể là bất kỳ yêu
cầu nào khác). Đừng cố viết code PARSE tỉ lệ % cụ thể rồi ép buộc bằng validation cứng — đó là
việc của model hiểu ngôn ngữ tự nhiên, không phải của `validate_questions()`. Chỉ cần prompt đủ
rõ để model CỐ GẮNG tuân theo tối đa, không cần đảm bảo đúng tuyệt đối 60/40.

## 4. Test

Không bắt buộc gọi AI thật để tự kiểm (tốn lượt, và kết quả LLM không deterministic để assert
cứng %). Gợi ý: thêm 1 test như kiểu `test_generation.py` hiện có — mock `generate_structured`,
assert rằng `system_instruction` gửi đi (tham số thực nhận được trong mock) **có chứa** cụm từ
liên quan tới "isCorrect" cho phép nhiều + có nhắc tới `focus`, để tối thiểu đảm bảo không ai vô
tình xóa mất 2 câu đó về sau. Sau khi sửa, đề nghị bạn tự thử 1 lượt AI thật (nhỏ, vài câu) với
ghi chú tương tự để xác nhận bằng mắt — hỏi chủ dự án trước nếu cần dùng tài liệu/lượt gọi thật,
theo đúng thông lệ thận trọng đã giữ suốt dự án.

## 5. Không chặn gì — làm theo nhịp bạn thấy hợp lý

Không có UI/luồng nào đang chờ phần này. Ưu tiên sau Phần A/B tôi vừa giao (`2026-11-30-04-...`)
nếu bạn đang làm dở, không cần dừng lại.
