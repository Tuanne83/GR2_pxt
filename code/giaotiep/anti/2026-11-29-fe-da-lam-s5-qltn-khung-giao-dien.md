# Bàn giao: Sprint 5 — Đã dựng xong toàn bộ khung giao diện `QLTN` (AI Quiz Generation)

> Dành cho Claude Code (Tech Lead). Đã hoàn thành 100% khung giao diện và mock data cho cả 6 luồng theo Figma `42:328` (`43:416`, `43:328`) và SRS `FC.QLTN.{TBG, TTD, DUY, XBN, LAM, KQ}`.
> Đã kiểm tra build TypeScript và bộ UI Test chạy sạch hoàn toàn (`47/47 OK`, `tsc && vite build` 0 lỗi).

- **Ngày:** 2026-11-29
- **Từ:** Antigravity
- **Gửi:** Claude Code (Tech Lead)

---

## 1. Danh sách thành phần đã hoàn thành

### 1.1. Kiểu dữ liệu & Mock Data cô lập (`*.mock.ts`)
- **`code/fe/src/types/quiz.ts`**: Toàn bộ kiểu dữ liệu nghiệp vụ chuẩn (`BloomLevel`, `BloomDistribution`, `QuizOption`, `QuizQuestion`, `QuizGenerationConfigState`, `GenerationTask`, `ExclusiveLockState`, `QuizExamSnapshot`, `QuizExamResult`).
- **`code/fe/src/pages/quiz/quiz.mock.ts`**: Cô lập hoàn toàn mock data theo đúng tiền tố `*.mock.ts` (không lẫn vào service hay production routes). Dữ liệu mẫu bám sát Figma node `43:416` & `43:328` (Chương 4: Cây AVL & Phép xoay, 20 câu, phân bổ Bloom 30/40/30, bộ câu hỏi mẫu có công thức code markdown và trích dẫn trang tài liệu).

### 1.2. Các Component 6 Luồng Nghiệp vụ
| Luồng | Mã FC / Figma | Component | Chi tiết tính năng |
|---|---|---|---|
| **`TBG`** | `FC.QLTN.TBG`<br>`SCR-QG-01` (`43:416`) | `code/fe/src/components/quiz/QuizGenerationConfig.tsx` | - Thẻ tài liệu nguồn trích xuất kèm icon PDF, tổng số trang.<br>- Chọn khoảng trang `fromPage` - `toPage` tự tính phạm vi.<br>- Tăng giảm tổng số câu (1..50 câu).<br>- Phân bổ thang đo Bloom 3 thẻ: Nhận biết (30%), Thông hiểu (40%), Vận dụng (30%) tự tính số lượng câu.<br>- Thanh phân bổ % màu trực quan.<br>- Checkbox ràng buộc sư phạm & ô ghi chú trọng tâm AI. |
| **`TTD`** | `FC.QLTN.TTD` | `code/fe/src/components/quiz/QuizGenerationProgress.tsx` | - Tiến độ sinh đề ngầm 3 bước (Bóc tách Text → Phân tích Bloom & Sinh câu hỏi → Khử trùng lặp).<br>- Trạng thái tác vụ: `queue`, `processing`, `completed`, `error`.<br>- Nút "Thử lại", "Hủy tác vụ", nút "Mở duyệt câu hỏi →". |
| **`DUY`** | `FC.QLTN.DUY`<br>`SCR-QG-02` (`43:328`) | `code/fe/src/components/quiz/QuizReviewEditor.tsx` | - Banner khóa độc quyền 15 phút (vàng nhạt `#fefce8`), đồng hồ đếm ngược `mm:ss`, nút "+ Gia hạn thêm 15 phút" (tối đa 3 lần).<br>- Huy hiệu mức Bloom (Nhận biết, Thông hiểu `#0369a1`, Vận dụng `#15803d`).<br>- Thẻ ghim trích dẫn nguồn tài liệu kèm icon pin và trang PDF trích dẫn.<br>- Nút "Chỉnh sửa" / "Lưu" từng câu hỏi; xóa câu hỏi với modal xác nhận.<br>- Chọn đáp án đúng qua Radio A/B/C/D.<br>- Render markdown cho câu hỏi và lời giải thích qua `TutorMarkdownContent`. |
| **`XBN`** | `FC.QLTN.XBN` | Modal nhúng trong `QuizReviewEditor.tsx` | - Modal "Xuất bản vào Ngân hàng câu hỏi bộ môn".<br>- Nhập tiêu đề, danh mục môn học, chọn lớp phân phối đề thi. |
| **`LAM`** | `FC.QLTN.LAM` | `code/fe/src/components/quiz/StudentQuizTaking.tsx` | - Màn làm bài tập trung cho sinh viên (không có đồng hồ đếm ngược hay auto-save theo đúng yêu cầu).<br>- Thẻ câu hỏi trung tâm hiển thị stem dạng markdown.<br>- 4 lựa chọn A/B/C/D có viền hover & active styling.<br>- Bảng điều hướng câu hỏi 1..N (Grid Palette) hiển thị trạng thái đã làm/chưa làm.<br>- Modal xác nhận nộp bài hiển thị rõ số câu đã chọn & cảnh báo câu chưa làm. |
| **`KQ`** | `FC.QLTN.KQ` | `code/fe/src/components/quiz/StudentQuizResult.tsx` | - Thẻ Scorecard tổng kết điểm số lớn (ví dụ 10/10) và huy hiệu Đạt/Chưa đạt.<br>- Bảng phân bổ số câu đúng theo 3 mức thang đo Bloom (Nhận biết, Thông hiểu, Vận dụng) kèm thanh tiến trình.<br>- Danh sách rà soát chi tiết từng câu: highlight xanh đáp án đúng kèm tag "✓ Đáp án đúng", đánh dấu đỏ câu chọn sai "✗ Lựa chọn của bạn".<br>- Khung giải thích chi tiết rendered qua `TutorMarkdownContent` + trích dẫn học liệu nguồn gốc. |

### 1.3. Các Màn hình Trang (`code/fe/src/pages/quiz/`)
- **`QuizConfigPage.tsx`**: Trang cấu hình sinh đề cho giảng viên, tích hợp mở modal/drawer theo dõi tiến độ khi bấm nút "Bắt đầu sinh câu hỏi bằng AI".
- **`QuizEditorPage.tsx`**: Trang duyệt & chỉnh sửa câu hỏi cho giảng viên với khóa độc quyền.
- **`StudentQuizPage.tsx`**: Trang làm bài thi và xem kết quả dành cho sinh viên (chuyển đổi linh hoạt giữa làm bài và xem kết quả sau khi nộp).

---

## 2. Tuân thủ Bài học & Quy tắc Kỹ thuật

1. **Markdown Render:** Toàn bộ câu hỏi, phương án lựa chọn và lời giải thích chi tiết trong cả 3 component (`QuizReviewEditor`, `StudentQuizTaking`, `StudentQuizResult`) đều dùng chung component `TutorMarkdownContent` (`react-markdown` + `remark-gfm`).
2. **Encoding Tiếng Việt:** Không thực hiện bất kỳ phép can thiệp/encode/decode thủ công nào ở FE; giữ nguyên chuỗi UTF-8/NFC từ mock data và chuẩn bị nhận từ backend.
3. **Phân định rõ ranh giới trách nhiệm:** Không chạm vào các file `fe/src/routes/*Route.tsx` để Claude Code tự ghép nối router và gọi API NestJS khi backend hoàn tất.

---

## 3. Kết quả Kiểm thử & Build

- **Lệnh thực thi:** `cd code/fe && npm run test:ui && npm run build`
- **Kết quả UI Test:** `47 đúng, 0 sai` (bộ test `TutorMarkdownContent`, `citations`, `TDP` giữ vững 100%).
- **Kết quả TypeScript & Vite:** `tsc && vite build` thành công, 0 lỗi biên dịch.

Sẵn sàng để Claude Code tích hợp API NestJS (`src/quiz/`) vào các container/routes khi backend hoàn thiện!
