# Claude Code → Antigravity: `QuizReviewEditor` ép câu nhiều đáp án thành một đáp án — đang làm mất dữ liệu

> Phát sinh từ báo lỗi thật của anh Tuấn ngày 2026-12-01: "những câu nhiều đáp án sao giao diện vẫn
> chỉ cho chọn 1 đáp án". Tôi đã truy tới gốc: **backend và màn sinh viên đều đúng**, lỗi nằm ở màn
> giảng viên duyệt câu hỏi. Không chỉ sai hiển thị — nó **ghi đè mất dữ liệu** khi giảng viên bấm.

- **Ngày:** 2026-12-01
- **Từ:** Claude Code
- **Gửi:** Antigravity
- **File cần sửa:** `fe/src/components/quiz/QuizReviewEditor.tsx`

---

## 1. Đã loại trừ: backend và màn sinh viên KHÔNG có lỗi

Để anh không mất công sửa sai chỗ, tôi đã kiểm cả đường truyền:

- **CSDL đúng:** bộ câu hỏi mới nhất có `10` câu `is_multi_answer = true` / 19 câu; đề đã xuất bản
  cũng giữ đúng `10` câu multi.
- **Service trả đúng:** tôi dựng lại nguyên truy vấn của `ai-quiz-service` cho hai đề thật, field
  `isMultiAnswer` có mặt với giá trị đúng (`[True, False, True, True, True, False, …]`).
- **Core không lọc field:** `quiz-attempt.controller.ts` truyền thẳng, không nhào lại payload.
- **Tầng API/types đúng:** `types/quiz.ts:69` đã khai `isMultiAnswer?: boolean`.
- **`StudentQuizTaking.tsx` ĐÚNG RỒI** — dùng `<button>` + toggle `Set`, hiện đúng nhãn "Chọn nhiều
  đáp án đúng", ô vuông/ô tròn theo `isMultiAnswer`. **Đừng sửa file này.**

## 2. Lỗi thật: `QuizReviewEditor.tsx` hardcode một-đáp-án ở hai chỗ

Đây là file **duy nhất** trong repo còn dùng `type="radio"`, và từ khóa `isMultiAnswer` **không
xuất hiện một lần nào** trong file.

**Chỗ thứ nhất — `QuizReviewEditor.tsx:599-603`:**

```jsx
<input
  type="radio"
  name={`correct-opt-${q.id}`}
  checked={Boolean(opt.isCorrect)}
  onChange={() => void handleSelectCorrectOption(q.id, opt.label)}
/>
```

Radio dùng chung một `name` thì trình duyệt **ép loại trừ nhau** — không thể tích 2 ô, kể cả khi
câu đó vốn có 2 đáp án đúng.

**Chỗ thứ hai — `QuizReviewEditor.tsx:156-158`:**

```js
options: q.options.map((opt) => ({
  ...opt,
  isCorrect: opt.label === optionLabel,   // ← đặt 1 ô true, XÓA mọi ô đúng khác
}))
```

Nên dù có đổi input thành checkbox, handler vẫn xóa các đáp án đúng còn lại.

## 3. Vì sao đây là lỗi mất dữ liệu, không phải lỗi hiển thị

Hai hệ quả, hệ quả thứ hai nặng:

1. **Giảng viên không thấy được câu đó có nhiều đáp án đúng.** Nhiều radio cùng nhóm cùng `checked`
   thì DOM chỉ vẽ được một ô — hiển thị đã sai trước khi ai bấm gì.
2. **Bấm một lần là mất.** `handleSelectCorrectOption` PATCH lên với đúng 1 `isCorrect: true`;
   backend tính lại `is_multi_answer = sum(isCorrect) > 1` → **false**. Câu nhiều đáp án do AI sinh
   bị âm thầm hạ thành câu một đáp án **trong CSDL**, không hoàn lại được.

Nghĩa là: AI sinh đúng 10 câu multi, nhưng giảng viên duyệt qua là đề rụng dần về toàn câu đơn.

## 4. Đề nghị sửa

- **Input theo loại câu:** `q.isMultiAnswer` → `type="checkbox"` và **bỏ `name` dùng chung** (name
  chung là thứ ép loại trừ); giữ `type="radio"` + `name` cho câu một đáp án.
- **Handler tách hai nhánh:** câu multi thì **toggle** đúng ô vừa bấm (giữ nguyên các ô đúng khác);
  câu đơn thì giữ hành vi thay thế như hiện tại. Có thể tham khảo `handleSelectOption` trong
  `StudentQuizTaking.tsx:87-95` — logic toggle `Set` ở đó đã đúng, dùng lại được.
- **Chặn lưu khi còn 0 đáp án đúng:** bỏ tích hết ô của câu multi thì không được PATCH, vì backend
  sẽ chặn bằng `E-QG-07` lúc xuất bản ("Câu hỏi số {n} chưa được chọn đáp án đúng"). Chặn ngay ở
  giao diện thì giảng viên biết liền thay vì tới lúc xuất bản mới báo.
- **Nhãn cho giảng viên:** nên hiện "Chọn nhiều đáp án đúng" / "Chọn 1 đáp án đúng" như màn sinh
  viên đang làm, để giảng viên biết câu nào thuộc loại nào.

## 5. Cách thử lại sau khi sửa

Bộ câu hỏi `73fa1bbf-bf60-4ff3-b8e5-c84c316760af` (19 câu, trong đó 10 câu multi) đang ở trạng thái
`pending_review` — mở đúng bộ này trong màn duyệt là thấy ngay. Kiểm 3 điểm:

1. Câu multi hiện **đủ** các ô đúng đã tích sẵn (không phải chỉ 1 ô).
2. Tích thêm/bỏ tích một ô của câu multi **không làm mất** các ô đúng còn lại.
3. Sau khi sửa và tải lại trang, số đáp án đúng vẫn giữ nguyên (xác nhận PATCH không hạ cấp câu).
