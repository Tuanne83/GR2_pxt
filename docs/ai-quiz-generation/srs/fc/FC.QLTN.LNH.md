# FC.QLTN.LNH - Quản lý trắc nghiệm - Lưu câu hỏi vào ngân hàng

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------- | --------------- | -------- |
| 1   | 2026-11-15          | @pxt             | Khởi tạo tài liệu đặc tả chức năng |
| 2   | 2026-11-17          | @pxt             | Bổ sung ràng buộc mọi câu phải gắn chuẩn đầu ra trước khi lưu ngân hàng (E-QG-08) và tóm tắt phân bổ chuẩn |

---

## 2. Định nghĩa

Chức năng **Lưu câu hỏi vào ngân hàng** gắn nhãn phân loại cho bộ câu hỏi đã được giảng viên duyệt xong ở FC.QLTN.DUY, rồi đưa toàn bộ câu hỏi hợp lệ vào kho dùng chung của bộ môn.

Giảng viên chọn môn học, chương hoặc chủ đề, và mục đích sử dụng (Đánh giá quá trình hay Đề thi chính thức) cho cả bộ. Hệ thống kiểm tra lại lần cuối rằng danh sách còn ít nhất một câu hợp lệ và mọi câu đã có đáp án đúng, rồi ghi vào kho chung, giải phóng khóa chỉnh sửa và chuyển trạng thái bộ câu hỏi sang "Đã duyệt".

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| LNH.CB.01 | **Người dùng:** Từ FC.QLTN.DUY, sau khi đã duyệt xong, bấm "Lưu vào Ngân hàng đề Bộ môn" | Thao tác |
| LNH.CB.02 | **Hệ thống:** Kiểm tra danh sách còn ≥ 1 câu hợp lệ và mọi câu đã chọn đáp án đúng | Tự động |
| LNH.CB.03 | **Người dùng:** Chọn Chương hoặc Chủ đề áp cho cả bộ câu hỏi | Thao tác |
| LNH.CB.04 | **Người dùng:** Chọn nhãn mục đích sử dụng: "Đánh giá quá trình (Quiz tuần)" hoặc "Đề thi chính thức (Giữa kỳ, Cuối kỳ)" | Thao tác |
| LNH.CB.05 | **Hệ thống:** Ghi toàn bộ câu hỏi hợp lệ vào kho dùng chung của bộ môn kèm đầy đủ nhãn, nguồn trích dẫn và số hiệu phiên bản `v1` | Tự động |
| LNH.CB.06 | **Hệ thống:** Giải phóng khóa chỉnh sửa, chuyển trạng thái bộ câu hỏi sang "Đã duyệt", ghi nhật ký | Tự động |
| LNH.CB.07 | **Hệ thống:** Thông báo "Đã lưu thành công {so_cau} câu hỏi vào Ngân hàng câu hỏi của bộ môn.", chuyển sang FC.QLTN.TKN | Tự động |

---

## 5. Bước thay thế (Alternate Flow)

N/A

---

## 6. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| LNH.NL.01 | Danh sách câu hỏi còn 0 câu (đã xóa hết) → Nút "Lưu vào Ngân hàng đề Bộ môn" bị vô hiệu hóa, hiển thị lời nhắc thêm câu hỏi | Tự động | CB.02 | Quay lại FC.QLTN.DUY |
| LNH.NL.02 | Còn câu chưa chọn đáp án đúng → Chặn lưu, báo `E-QG-07` "Câu hỏi số {so_thu_tu} chưa được chọn đáp án đúng. Vui lòng chọn ít nhất 1 đáp án đúng." | Tự động | CB.02 | Quay lại FC.QLTN.DUY |
| LNH.NL.04 | Ở môn đã khai chuẩn đầu ra, còn câu chưa gắn chuẩn → Chặn lưu, báo `E-QG-08` "Câu hỏi số {so_thu_tu} chưa gắn chuẩn đầu ra", liệt kê đủ các câu vi phạm |
| LNH.NL.05 | Môn chưa khai chuẩn đầu ra → Vẫn lưu bình thường, các câu để trống chuẩn, hiển thị dòng nhắc "Môn học chưa khai chuẩn đầu ra, các câu này chưa gắn chuẩn" sau khi lưu thành công |
| LNH.NL.03 | Giảng viên bỏ qua không chọn Chương/Chủ đề hoặc nhãn mục đích → Chặn lưu, yêu cầu chọn đủ trước khi tiếp tục | Tự động | CB.03-04 | Giữ màn |

---

## 7. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ----------------- | -------- |
| 1   | BR.01 (= BR-15 MD.QLTN) | Không lưu được bộ câu hỏi rỗng | Hệ thống |
| 2   | BR.02 (= BR-10 MD.QLTN) | Mọi câu phải có ≥ 1 đáp án đúng trước khi lưu (`E-QG-07`) | Hệ thống |
| 3   | BR.03 (= BR-17 MD.QLTN) | Câu hỏi đã duyệt vào thẳng kho dùng chung của bộ môn, không qua kiểm duyệt 2 cấp | Hệ thống |
| 4   | BR.04 (= BR-18 MD.QLTN) | Mỗi câu hỏi bắt buộc có nhãn mục đích: Đánh giá quá trình hoặc Đề thi chính thức | Người dùng |
| 6   | BR.06 (= BR-36 MD.QLTN) | Mỗi câu lưu vào ngân hàng gắn đúng 01 chuẩn đầu ra chính của môn; môn chưa khai chuẩn thì để trống và vẫn lưu được | Hệ thống |
| 7   | BR.07 (= BR-39 MD.QLTN) | Ở môn đã khai chuẩn, còn câu trống chuẩn thì chặn lưu và nêu đích danh số thứ tự câu vi phạm (`E-QG-08`) | Hệ thống |
| 5   | BR.05 (= BR-20 MD.QLTN) | Nội dung câu hỏi và đáp án được giữ để sau này đóng băng snapshot khi xuất bản | Hệ thống |

---

## 8. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `LNH.XX` với XX = STT (2 chữ số). Chưa thấy khối gắn nhãn trong vùng Figma đã trích xuất của `SCR-QG-02` — field suy từ `ai-quiz-generation-userflow.md` (`ACT_ASSIGN_TAGS`, `DEC_TARGET_PURPOSE`) và `MD.QLTN.md`.

### Khối gắn nhãn trước khi lưu

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------- | -------- | --------- | ------ | -------------------------- | ----- |
| 1   | LNH.01 | Chương / Chủ đề | Combobox | nvarchar | 100 | Lấy theo danh mục chương của môn học | Y | N | N | Áp cho cả bộ câu hỏi | |
| 2   | LNH.02 | Mục đích sử dụng | Radio group | nvarchar | 50 | Enum: Đánh giá quá trình (Quiz tuần) / Đề thi chính thức (Giữa kỳ, Cuối kỳ) | Y | N | N | Câu thi chính thức bị loại khỏi bài luyện tập tự do (BR-18) | |
| 3   | LNH.03 | Số câu sẽ lưu | Text display | int | N/A | Tính tự động từ danh sách còn lại | Y | Y | N | | |
| 5   | LNH.05 | Tóm tắt phân bổ chuẩn đầu ra trước khi lưu | Text display | nvarchar | 200 | Tính tự động từ danh sách còn lại | N | Y | N | VD: *"CLO1: 6 câu • CLO2: 4 câu • Chưa gắn: 2 câu"*; phần *Chưa gắn* bôi đỏ khi môn đã khai chuẩn | Ẩn khi môn chưa khai chuẩn |
| 4   | LNH.04 | Thông báo kết quả lưu | Toast/Banner | nvarchar | 100 | "Đã lưu thành công {so_cau} câu hỏi vào Ngân hàng câu hỏi của bộ môn." | Y | Y | N | | |

---

## 9. Giao diện

- **Hình ảnh / Mockup:** Chưa có khối gắn nhãn riêng trong Figma hiện có (mới có nút "Lưu vào Ngân hàng đề Bộ môn" trên `SCR-QG-02`).
- **Link Figma (màn hình chính):** https://www.figma.com/design/7dg586TbNk80UwW1zUFFYd/GR2---PXT?node-id=42-328 (chung màn với FC.QLTN.DUY, chưa có khối gắn nhãn).
- **Link Figma (modal nếu có):** Chưa có.

---

## 10. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | --------------- | ----------------- | ----- |
| QLTN | Bước 4 | Thao tác / Tự động | Giảng viên đã duyệt xong bộ câu hỏi (Bước 3) | Câu hỏi hợp lệ nằm trong ngân hàng bộ môn kèm đủ nhãn | Lưu vào ngân hàng câu hỏi |
