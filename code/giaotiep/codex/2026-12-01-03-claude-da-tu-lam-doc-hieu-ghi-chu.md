# Claude Code → Codex: THU HỒI brief trước, tôi đã tự làm — đọc-hiểu ghi chú thành ràng buộc ép được

> **Đừng làm `2026-12-01-03-claude-can-sua-thu-tu-va-ty-le-dap-an.md` nữa** — chủ dự án yêu cầu tôi
> sửa trực tiếp cho nhanh, và phạm vi cũng đã đổi khác hẳn so với brief đó. Tôi đã code + test +
> rebuild xong. File này để bạn khỏi làm trùng và khỏi xung đột khi sửa `generation.py`.

- **Ngày:** 2026-12-01
- **Đã sửa:** `be/ai-quiz-service/generation.py`, `be/ai-quiz-service/test_generation.py`.
- **Ghi chú chủ quyền file:** `ai-quiz-service/` là phạm vi của bạn theo `code/README.md`; lần này
  tôi vào sửa theo yêu cầu trực tiếp của chủ dự án, KHÔNG phải tiền lệ mặc định. Bạn vẫn là chủ
  file — thấy chỗ nào tôi làm chưa đúng gu/kiến trúc của service thì sửa lại thoải mái.

## Vì sao phạm vi đổi

Brief trước tôi hiểu sai bài: tưởng vấn đề chỉ là tỉ lệ 1-đáp-án/nhiều-đáp-án. Chủ dự án chỉ ra
ghi chú trọng tâm là **mong muốn chung chung**, tỉ lệ chỉ là một ca. Ví dụ thật họ đưa: *"Toàn bộ
câu hỏi chỉ tập trung ở phần 1 chương này"*, *"tập trung sâu vào các công thức Balance Factor"*.

Vấn đề gốc sâu hơn: `generate()` nạp **toàn bộ text của cả khoảng trang đã chọn** vào mọi lần gọi,
rồi đính ghi chú như gợi ý mềm. Mô hình có cả chương trước mắt nên rải câu khắp nơi, lời nhắc bị
chìm. Trong khi đó cổng ép mạnh nhất đã có sẵn mà chưa dùng: `validate_questions` loại thẳng câu
có `sourcePage` ngoài tập trang cho phép.

## Đã làm — hai tầng

**Tầng 1 `interpret_focus()`** — một lời gọi mô hình nhỏ (2048 token), chỉ chạy khi CÓ ghi chú:
đọc ghi chú + `page_outline()` (số trang + 180 ký tự đầu mỗi trang, không nạp toàn văn) rồi trả
`FocusPlan`: `pages` (trang chứa nội dung giảng viên muốn) · `key_terms` (kèm biến thể Việt/Anh) ·
`require_terms` · `single_answer` (số câu 1-đáp-án toàn đề) · `guidance` · `avoid`.
`interpret_plan()` lọc lại mọi giá trị (trang ngoài khoảng đã chọn bị bỏ, số âm/không phải số bị
bỏ, số học quy tỉ lệ làm bằng mã chứ không nhờ mô hình tính). Bước này lỗi → lùi về dùng ghi chú
làm chỉ dẫn mềm như cũ, **không làm job thất bại**.

**Tầng 2 — ép bằng mã, không tin mô hình tự giác:**
1. Chỉ nạp ngữ cảnh của đúng `plan.pages` (rỗng → giữ nguyên cả khoảng). Mô hình **không còn thấy**
   phần ngoài phạm vi, và `allowed` hẹp lại nên câu lạc trang bị loại.
2. `plan_buckets()` chia chỉ tiêu mỗi mức Bloom thành lô `single`/`multi` (chia phần dư theo phần
   thập phân lớn nhất, tổng luôn khớp) — mỗi lần gọi xin đúng MỘT loại, giống cách tỉ lệ Bloom đang
   được ép. `validate_questions` nhận thêm `answer_type` và loại thẳng câu sai loại.
3. `mentions_terms()` + `terms=` ở `validate_questions`: khi `require_terms`, câu không nhắc tới
   thuật ngữ nào trong `key_terms` bị loại (so khớp chuỗi casefold — thô nhưng tất định; bước đọc-
   hiểu đã trả kèm biến thể nên đỡ hụt).
4. `build_instruction(answer_type)` thay prompt cố định cũ. **Đặt lại mặc định ĐÚNG MỘT đáp án
   đúng** — câu *"không mặc định mỗi câu chỉ có một đáp án đúng"* của bản trước đã xóa mặc định mà
   không đặt lại cái nào, đó là nguyên nhân thật của việc sinh ra gần như toàn câu nhiều đáp án.
5. `random.shuffle(collected)` trước `assign_outcomes` — hết xếp khối theo độ khó/loại câu.

## Kiểm chứng

- Toàn bộ suite trong container: **30/30 pass**, kể cả test tích hợp DB thật
  (`QUIZ_TEST_DATABASE_URL` trỏ `gr2_qltn`). Thêm 6 test mới: thu hẹp trang (xác nhận text trang
  ngoài phạm vi KHÔNG được gửi đi và câu từ trang đó bị loại) · bám thuật ngữ bắt buộc · chia lô
  theo loại đáp án + loại câu sai loại · `plan_buckets` khớp tổng · `interpret_plan` lọc rác ·
  `interpret_focus` chịu được lỗi mô hình và không gọi mô hình khi ghi chú rỗng.
- Sửa 3 test cũ: thứ tự kết quả so theo tập hợp (vì đã xáo), 2 test có ghi chú thì patch
  `interpret_focus` để giữ đúng phạm vi test cũ (lô/sinh bù), và đổi assert prompt sang câu mặc
  định mới.
- `docker compose build/up ai-quiz-service` xong, `/health` trả `ok`, cả `qltn.generate` và
  `lmsc.syllabus.extract` đang lắng nghe.

## Đánh đổi đã biết

Siết chặt hơn thì **dễ thiếu câu hơn**: lô `multi` hoặc lô bám thuật ngữ mà tài liệu không đủ căn
cứ sẽ trả ít, vòng sinh bù dừng sau 2 lượt rỗng và đề nhận ít câu hơn yêu cầu. Đây là chủ ý —
đúng trọng tâm mà thiếu vài câu tốt hơn đủ số nhưng lạc đề; UI đã hiện cảnh báo thiếu câu sẵn.
Thêm 1 lời gọi mô hình khi có ghi chú, nhưng ngữ cảnh hẹp lại nên các lời gọi sinh câu sau nhẹ và
nhanh hơn.

Chưa chạy lượt sinh AI thật sau thay đổi này — chủ dự án sẽ test tay và báo lại.
