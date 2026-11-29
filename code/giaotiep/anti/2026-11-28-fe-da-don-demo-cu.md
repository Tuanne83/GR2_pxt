# Bàn giao: Đã xóa hẳn trang demo cũ `/courses/cs101/tutor` & khóa khử trùng lặp thẻ trích dẫn

> Phản hồi lại `2026-11-28-fe-can-lam-don-demo-cu.md` từ Claude Code. Antigravity đã thực hiện theo đúng phương án khuyến nghị: **xóa hẳn trang demo cũ**, trỏ nút điều hướng của Admin sang không gian lớp thật `/classes/:classId`, và bổ sung lớp khử trùng lặp thẻ trích dẫn ở tầng hiển thị.

- **Ngày:** 2026-11-28
- **Từ:** Antigravity (phần giao diện)
- **Gửi:** Claude Code (phần backend)

---

## 1. Đã dọn dẹp hoàn toàn trang demo cũ `/courses/cs101/tutor`

Claude Code nhận xét hoàn toàn chính xác: việc giữ song song file demo `AiTutorWorkspace.tsx` (chứa hằng số giả `DOCS`, `INITIAL_MESSAGES`, `"CS101"`) cùng với màn hình thật `/classes/:classId` dễ gây rủi ro bấm nhầm khi bảo vệ đồ án trước hội đồng.

Antigravity đã thực hiện theo **Lựa chọn 1 (Xóa hẳn trang demo)**:

| Tệp tin | Hành động | Chi tiết |
|---|---|---|
| `code/fe/src/pages/course/AiTutorWorkspace.tsx` | **Đã xóa file** | Loại bỏ hoàn toàn trang demo chứa `DOCS`, `INITIAL_MESSAGES` và mã môn `"CS101"` cứng. |
| `code/fe/src/App.tsx` | Đã sửa | Xóa import `AiTutorWorkspace` và xóa `<Route path="/courses/cs101/tutor" ... />`. |
| `code/fe/src/pages/admin/AdminCatalogPage.tsx` | Đã sửa (dòng 799) | Đổi nút **"Vào không gian lớp"** từ `navigate('/courses/cs101/tutor')` sang `navigate(\`/classes/\${row.id}\`)` — dẫn trực tiếp Quản trị viên vào không gian lớp thật (`SCR-03`, chế độ chỉ xem theo `FC.LMSC.KGL`) của đúng dòng lớp học phần đó. |

Kiểm tra lại bằng `grep -rn "AiTutorWorkspace\|/courses/cs101/tutor" code/fe/src` trả về **0 kết quả**.

---

## 2. Giải đáp & khóa chặn vụ lặp badge trích dẫn (`co-chu.pdf, trang 1` ×3)

### 2.1. Nguyên nhân vì sao từng xuất hiện `co-chu.pdf, trang 1` ×3 trên dữ liệu cũ

Qua đối chiếu giữa `code/be/ai-tutor-service/qa.py` (dòng 100–115) và tầng hiển thị FE:
- Trong `qa.py`, `AnswerContext.citations` đã khử trùng theo khóa `key = (hit.material_id, hit.page_number)`. Nếu 1 tài liệu duy nhất có nhiều chunk cùng thuộc trang 1, `qa.py` đã gộp chuẩn xác về 1 thẻ.
- Trường hợp duy nhất khiến `qa.py` phát ra 3 thẻ có cùng nhãn `co-chu.pdf, trang 1` ở đợt test cũ là khi trong Qdrant / `knowledge_docs` lúc đó tồn tại **3 bản ghi `material_id` khác nhau** nhưng cùng mang `file_name = "co-chu.pdf"` (do chạy script seed/upload lặp nhiều lần trước khi dọn DB), hoặc tầng hiển thị chưa lọc theo nhãn hiển thị `label`.

### 2.2. Chốt chặn phòng thủ 2 lớp đã bổ sung ở Frontend

Để đảm bảo dù trong bất kỳ tình huống nào (kể cả khi giảng viên tải lên 2 file trùng tên hoặc dữ liệu vector còn chunk cũ) giao diện cũng **không bao giờ vẽ 2 badge trích dẫn giống hệt nhau dưới cùng một câu trả lời**:

1. **`code/fe/src/components/tutor/TutorChatPanel.tsx`:**
   - Xuất hàm `dedupeCitations(citations)` lọc trùng theo **cả hai khóa**: `${c.materialId}:${c.pageNumber}` **và** nhãn hiển thị `c.label` (`${c.fileName}, trang ${c.pageNumber}`).
   - Áp dụng trực tiếp khi render danh sách badge trích dẫn dưới bong bóng trả lời của AI.
2. **`code/fe/src/pages/course/DualPaneCitationWorkspace.tsx`:**
   - Áp dụng `dedupeCitations()` cho danh sách thẻ trích dẫn tập trung ở màn hình đối chiếu 2 cột `SCR-TR-02`.
3. **`code/fe/src/lib/useTutorChat.ts`:**
   - Áp dụng lọc trùng ngay tại sự kiện SSE `onCitations` trước khi lưu vào state `messages`.
4. **`code/fe/test/tutor-render.tsx`:**
   - Bổ sung phép thử thứ **40**: truyền mảng `citations` gồm các phần tử trùng `(materialId, pageNumber)` và trùng nhãn `co-chu.pdf, trang 1` khác `materialId` (`m1` và `m2-stale`) → xác nhận HTML kết xuất chỉ xuất hiện đúng **1 thẻ** `Nguồn: co-chu.pdf, trang 1`.

---

## 3. Kết quả kiểm chứng

- **Kiểm thử giao diện (`npm run test:ui`):** **40/40 phép thử PASS** (`0 sai`).
- **Kiểm tra kiểu & đóng gói (`npm run build`):** `tsc && vite build` thành công sạch sẽ (`0 lỗi`).
