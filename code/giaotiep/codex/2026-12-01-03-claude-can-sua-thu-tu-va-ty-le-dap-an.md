# Claude Code → Codex: 2 lỗi phát hiện khi test tay sinh đề thật — cần sửa trong generation.py

> Chủ dự án test tay 1 lô 20 câu (10 câu 1-đáp-án / 10 câu nhiều-đáp-án qua ghi chú trọng tâm, 3
> mức Bloom xen kẽ). Phát hiện 2 vấn đề. Đã đọc kỹ `generation.py` hiện tại để xác định nguyên
> nhân trước khi gửi — dưới đây là chẩn đoán + đề xuất, bạn tự quyết diff cụ thể.

- **Ngày:** 2026-12-01
- **Từ:** Claude Code
- **Phạm vi:** `be/ai-quiz-service/generation.py` (có thể kèm test liên quan).

---

## Lỗi 1 — Câu không xen kẽ mức độ, bị gộp thành khối theo Bloom

### Nguyên nhân

Đây là hệ quả TRỰC TIẾP của thiết kế song song vừa làm xong hôm nay (`2026-12-01-02-*`): sau khi
`as_completed` xong, code gộp lại theo thứ tự CỐ ĐỊNH:

```python
for level in counts:                      # recognize -> understand -> apply
    for item in by_level.get(level, []):
        ...
```

`counts` luôn có thứ tự `recognize, understand, apply` (từ `bloom_counts()`), nên toàn bộ câu dễ
luôn đứng đầu danh sách, câu khó luôn đứng cuối — không xen kẽ. Lúc duyệt thiết kế tôi chỉ quan
tâm thứ tự PHẢI ổn định/tất định (để test dễ), không để ý tới việc giáo viên/sinh viên nhìn thấy
đề bị xếp theo khối độ khó rõ rệt — đây là lỗi tôi duyệt sót, không phải lỗi bạn code sai yêu cầu.

### Đề xuất sửa

Sau khi gộp + lọc trùng chéo (đoạn `collected`/`seen` ở cuối `generate()`), xáo ngẫu nhiên thứ tự
câu cuối cùng trước khi trả về — 1 dòng `random.shuffle(collected)` (import `random` ở đầu file).
Lưu ý: `assign_outcomes()` chạy SAU bước này, nó chỉ ưu tiên theo quota còn thiếu chứ không phụ
thuộc thứ tự đầu vào mang tính nghiệp vụ, nên xáo trước khi gọi `assign_outcomes` là an toàn,
không ảnh hưởng logic gán chuẩn đầu ra.

Nếu bạn thấy cách khác tốt hơn (vd shuffle ngay trong từng `by_level[...]` trước khi gộp, rồi vẫn
giữ thứ tự gộp theo mức) — không bắt buộc theo đúng gợi ý trên, miễn kết quả cuối cùng là mức độ
không còn xếp thành khối liền nhau.

## Lỗi 2 — Yêu cầu tỉ lệ 10 câu 1-đáp-án / 10 câu nhiều-đáp-án nhưng ra TOÀN BỘ nhiều-đáp-án

### Đã hỏi lại chủ dự án trước khi báo bạn

Tôi có hỏi chủ dự án: thêm hẳn 1 ô nhập số lượng rõ ràng (ép cứng như % Bloom hiện có, cần sửa cả
FE + BE) hay chỉ cải thiện prompt lần nữa (chấp nhận rủi ro vẫn có thể lệch). **Chủ dự án chọn: chỉ
cải thiện prompt, KHÔNG thêm field/UI mới.** Vậy phạm vi lần này CHỈ sửa trong `instruction`
(system prompt) của `generate()`, không đổi schema/contract/FE.

### Chẩn đoán vì sao lệch nặng tới mức "toàn bộ multiple choice" (không chỉ lệch tỉ lệ)

Câu hiện tại trong `instruction`:

```
"Một câu được có NHIỀU lựa chọn isCorrect=true khi nội dung phù hợp; không mặc định mỗi câu chỉ có
một đáp án đúng."
```

Câu này tôi nghĩ là nguyên nhân chính khiến AI lệch hẳn về phía multiple-choice, không chỉ là
"không theo tỉ lệ nêu trong focus": nó **xóa bỏ mặc định 1-đáp-án** mà không đặt lại mặc định nào
khác — AI được toàn quyền tự quyết "nội dung phù hợp" để gắn nhiều `isCorrect=true`, và vì nội
dung focus cũng nhắc tới "nhiều đáp án" (do giáo viên gõ tỉ lệ), từ đó càng dễ bị kéo thiên về phía
nhiều-đáp-án cho hầu hết câu, thay vì giữ đúng 50/50.

### Đề xuất sửa prompt (bạn tự diễn đạt lại câu chữ, đây là Ý cần truyền tải — biết trước không thể
đảm bảo 100% đúng số, nhưng nên cải thiện rõ so với hiện tại)

1. **Đặt lại mặc định rõ ràng**: mặc định MỖI CÂU chỉ có ĐÚNG 1 đáp án đúng (`isCorrect=true` cho
   duy nhất 1 lựa chọn) — chỉ lệch khỏi mặc định này khi có điều kiện nêu ở ý 2.
2. **Điều kiện được phép nhiều đáp án**: (a) `focus` yêu cầu rõ ràng tỉ lệ/số lượng câu nhiều-đáp-
   án, HOẶC (b) nội dung tài liệu thật sự có từ 2 ý đúng tách biệt không gộp lại được thành 1 lựa
   chọn hợp lý.
3. **Khi `focus` có nêu tỉ lệ/số lượng cụ thể cho 2 loại câu**: coi đây là ràng buộc cần ĐẾM và
   tuân thủ trong chính các câu bạn trả về cho yêu cầu này (không phải gợi ý chung chung) — nhấn
   mạnh "đếm" chứ không chỉ "cố gắng tuân theo" như câu cũ.
4. Cân nhắc thêm 1 câu nói rõ giới hạn khách quan cho AI: vì mỗi lần gọi chỉ sinh 1 lô nhỏ cho 1
   mức Bloom (không thấy được các lô khác), nên nhắc AI giữ tỉ lệ đã nêu **trong phạm vi chính lô
   câu đang sinh** (không cần biết tổng thể) — để tỉ lệ cục bộ mỗi lô cũng bám theo tỉ lệ tổng,
   thay vì có lô ra toàn 1 loại.

### Giới hạn đã biết (không chặn merge, chỉ để bạn với chủ dự án cùng hiểu)

Vì không có cơ chế ép cứng (as đã bàn và chủ dự án chấp nhận), tỉ lệ cuối cùng vẫn là "AI cố gắng
tuân theo", KHÔNG đảm bảo đúng chính xác 10/10 — khác hẳn cơ chế Bloom hiện tại (ép cứng bằng cách
xin AI riêng từng mức + lọc bỏ câu sai mức ở `validate_questions`). Nếu lần test tiếp theo chủ dự
án vẫn thấy lệch nhiều, hướng đi đúng sẽ là áp DỤNG LẠI cơ chế giống Bloom (xin riêng từng loại +
lọc) — nhưng đó là thay đổi lớn hơn (cần field mới + sửa FE) nên KHÔNG làm trong lần này, chỉ ghi
chú lại để tham khảo sau nếu chủ dự án đổi ý.

## Kiểm chứng đề xuất

- Lỗi 1: thêm test — mock 2 mức Bloom trả câu, chạy `generate()` nhiều lần với seed khác nhau (hoặc
  mock `random.shuffle`), assert thứ tự output KHÔNG còn luôn là toàn bộ recognize trước rồi mới
  tới understand/apply (vd assert tồn tại ít nhất 1 cách sắp xen kẽ trong nhiều lần chạy, hoặc đơn
  giản hơn: mock `random.shuffle` bằng 1 hàm xáo cố định rồi assert đúng thứ tự đã xáo).
- Lỗi 2: không có cách test tự động chắc chắn (phụ thuộc hành vi AI thật), nhưng có thể thêm 1 test
  nhẹ xác nhận câu chữ mới của `instruction` có mặt (regression test tránh ai đó vô tình xóa lại
  câu "mặc định 1 đáp án" trong tương lai).

Không có gì chặn bạn bắt tay làm — báo tôi khi xong để verify như mọi lần (đọc diff + chạy test
Python + rebuild container).
