---
type: fc-function
module: CBTL
fc_code: FC.CBTL.QLC
feature: ai-essay-grading
status: draft
updated: 2026-11-15
links:
  - docs/ai-essay-grading/srs/MD.CBTL.md
  - docs/ai-essay-grading/srs/ai-essay-grading-userflow.md
  - docs/ai-essay-grading/ai-essay-grading-brd.md
---

# FC.CBTL.QLC - Chấm bài tự luận theo barem điểm - Quản lý tiến độ chấm và danh sách bài nộp của lớp

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------ | -------------- | -------- |
| 1 | 2026-11-15 | @pxt | Khởi tạo tài liệu đặc tả chức năng Quản lý tiến độ chấm và danh sách bài nộp của lớp |
| 2 | 2026-11-15 | @senior-ba, @qa-reviewer, @tech-reviewer | Rà soát & cập nhật theo kết quả phản biện: kiểm tra trạng thái nguyên tử khi bấm Chấm lại bằng AI tại `TD.01`, bổ sung `TD.05` (mở hộp thoại công bố điểm `FC.CBTL.CBD`), làm rõ mở bài ở trạng thái `Đã công bố` / `Đã công bố lại` tại `CB.04` và chuẩn hóa tham chiếu `BR` |

---

## 2. Định nghĩa

Chức năng **Quản lý tiến độ chấm và danh sách bài nộp của lớp** (`FC.CBTL.QLC`) cung cấp cho **Giảng viên phụ trách lớp học phần** bảng điều khiển trung tâm (`SCR-EG-03`) để theo dõi tiến độ nộp bài và tiến độ chấm tự động của toàn bộ sinh viên trong lớp theo thời gian thực.

Trên màn hình `SCR-EG-03`, giảng viên xem được thanh tiến độ tổng hợp cùng bảng danh sách toàn bộ sinh viên trong lớp được phân loại chính xác theo `10` trạng thái vòng đời bài nộp (*Chưa nộp*, *Không nộp bài*, *Đã nộp*, *Đang chấm*, *Chờ GV duyệt*, *Đã duyệt*, *Chấm lỗi*, *Đã công bố*, *Đang phúc khảo*, *Đã công bố lại*). Giảng viên có thể lọc nhanh các bài có cờ đỏ *Nghi vấn đạo văn ($\ge 80\%$)* (để mở `FC.CBTL.DCD`), cờ vàng *OCR độ tin cậy thấp (<80%)*, nhãn cam *Nộp trễ*, các bài đang *Chấm lỗi* (để bấm **Chấm lại bằng AI** hoặc mở **Chấm thủ công**), chọn từng bài nộp để vào không gian chấm 2 cột (`FC.CBTL.KGC`), hoặc bấm **Duyệt tất cả & Công bố điểm** (`FC.CBTL.CBD`).

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| FC.CBTL.QLC.CB.01 | **Người dùng (Giảng viên):** Chọn một bài tập tự luận đã xuất bản trong lớp học phần mình phụ trách để mở màn hình **Bảng điều khiển tiến độ chấm & Danh sách bài nộp của lớp** (`SCR-EG-03`). | Thao tác |
| FC.CBTL.QLC.CB.02 | **Hệ thống:** Kiểm tra quyền giảng viên phụ trách lớp (`BR-12` của `MD.CBTL`), tổng hợp số liệu thống kê theo 10 trạng thái bài nộp của toàn bộ sinh viên trong lớp và tải danh sách bài nộp kèm điểm đề xuất của AI, điểm chốt của giảng viên và các cờ cảnh báo. | Tự động |
| FC.CBTL.QLC.CB.03 | **Hệ thống:** Hiển thị màn hình `SCR-EG-03` gồm: (1) Thanh tiến độ chấm tự động cập nhật theo thời gian thực (`Đã chấm xong X/Y bài nộp`); (2) Các thẻ đếm nhanh theo nhóm trạng thái (Chờ GV duyệt, Đã duyệt, Chấm lỗi, Nghi vấn đạo văn $\ge 80\%$, Đang phúc khảo); (3) Thanh tìm kiếm, bộ lọc và bảng danh sách bài nộp của lớp; (4) Nút **Duyệt tất cả & Công bố điểm**. | Tự động |
| FC.CBTL.QLC.CB.04 | **Người dùng (Giảng viên):** Sử dụng bộ lọc trạng thái hoặc bộ lọc cờ cảnh báo để rà soát danh sách, sau đó nhấp vào một dòng bài nộp đang ở trạng thái *Chờ GV duyệt*, *Đã duyệt*, *Đã công bố* hoặc *Đã công bố lại*. | Thao tác |
| FC.CBTL.QLC.CB.05 | **Hệ thống:** Điều hướng giảng viên sang màn hình **Không gian chấm bài 2 cột** (`SCR-EG-04` - `FC.CBTL.KGC`) của đúng bài nộp vừa chọn để thẩm định chi tiết hoặc điều chỉnh điểm sau công bố. | Tự động |

---

## 4. Bước thay thế (Alternate Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.CBTL.QLC.TD.01 | **Xử lý bài ở trạng thái Chấm lỗi bằng nút Chấm lại bằng AI:** Tại `CB.03`, đối với dòng bài nộp đang có trạng thái **Chấm lỗi** (`E-EG-06`, do gián đoạn dịch vụ AI tạm thời), **Giảng viên** nhấn nút **Chấm lại bằng AI** ngay trên dòng đó (hoặc nút **Chấm lại tất cả bài lỗi**) → **Hệ thống** kiểm tra nguyên tử trạng thái bài hiện tại đúng là *Chấm lỗi*, đặt lại trạng thái về **Đang chấm**, đẩy lại tác vụ vào hàng đợi xử lý ngầm (`FC.CBTL.CTD`) và cập nhật thanh tiến độ (nếu bài bị lỗi do vượt quá độ dài tối đa `50.000` ký tự thì hệ thống hướng dẫn giảng viên bấm *Chấm thủ công*). | Tương tác | CB.03 | Kết thúc (Chờ `FC.CBTL.CTD` hoàn tất) |
| FC.CBTL.QLC.TD.02 | **Xử lý bài ở trạng thái Chấm lỗi bằng nút Chấm thủ công:** Tại `CB.03`, đối với dòng bài nộp đang có trạng thái **Chấm lỗi** (`E-EG-06`), **Giảng viên** nhấn nút **Chấm thủ công** → **Hệ thống** mở thẳng màn hình **Không gian chấm bài 2 cột** (`SCR-EG-04` - `FC.CBTL.KGC`) với nội dung bài làm ở cột trái và bảng tiêu chí barem để trống điểm ở cột phải để giảng viên tự nhập điểm và nhận xét bằng tay (`AC.06`). | Tương tác | CB.03 | CB.05 |
| FC.CBTL.QLC.TD.03 | **Lọc và mở đối chiếu Nghi vấn đạo văn ($\ge 80\%$):** Tại `CB.03`, **Giảng viên** nhấp trực tiếp vào nhãn cờ đỏ **Nghi vấn đạo văn ($\ge 80\%$)** trên một dòng bài nộp → **Hệ thống** mở hộp thoại **Đối chiếu Nghi vấn Đạo văn** (`SCR-EG-03-M2` - `FC.CBTL.DCD`). | Thao tác | CB.03 | Kết thúc (Mở `FC.CBTL.DCD`) |
| FC.CBTL.QLC.TD.04 | **Lọc và mở xử lý các đơn Đang phúc khảo:** Tại `CB.03`, **Giảng viên** chọn tab lọc **Đang phúc khảo** và nhấp vào bài nộp có đơn khiếu nại → **Hệ thống** mở không gian chấm 2 cột ở **Chế độ xét duyệt phúc khảo** (`FC.CBTL.GPK`). | Thao tác | CB.03 | Kết thúc (Mở `FC.CBTL.GPK`) |
| FC.CBTL.QLC.TD.05 | **Nhấn nút Duyệt tất cả & Công bố điểm cả lớp:** Tại `CB.03`, khi **Giảng viên** nhấn nút **Duyệt tất cả & Công bố điểm** (`FC.CBTL.QLC.03`) → **Hệ thống** mở hộp thoại **Xác nhận Công bố điểm & Phổ điểm lớp** (`SCR-EG-03-M1` thuộc chức năng `FC.CBTL.CBD`). | Thao tác | CB.03 | Kết thúc (Mở `FC.CBTL.CBD`) |

---

## 5. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.CBTL.QLC.NL.01 | **Người dùng không phải Giảng viên phụ trách lớp học phần truy cập màn hình quản lý chấm (`BR-12` của `MD.CBTL`):** Tại `CB.02`, nếu sinh viên hoặc giảng viên không phụ trách lớp học phần cố truy cập `SCR-EG-03` → **Hệ thống** từ chối truy cập ngay lập tức và ẩn toàn bộ dữ liệu danh sách bài nộp của lớp (`AC.15`). | Tự động | CB.02 | Kết thúc |
| FC.CBTL.QLC.NL.02 | **Giảng viên bấm mở chấm trên dòng sinh viên Chưa nộp, Không nộp bài, Đã nộp (chưa khóa) hoặc Đang chấm:** Tại `CB.04`, nếu giảng viên nhấp vào dòng sinh viên chưa có bài nộp đã khóa (*Chưa nộp*, *Không nộp bài*) hoặc bài đang trong tiến trình xử lý ngầm (*Đang chấm*) → **Hệ thống** hiển thị thông báo sinh viên chưa có bài làm sẵn sàng để chấm (đối với *Không nộp bài* khi đã qua hạn đóng thì điểm mặc định là `0.0`). | Tự động | CB.04 | Giữ nguyên `SCR-EG-03` |

---

## 6. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ---------------- | -------- |
| 1 | BR.QLC.01 | **Quản lý đầy đủ 10 trạng thái vòng đời bài nộp (Tham chiếu `BR-02`, `BR-05`, `BR-08`, `BR-11` của `MD.CBTL`):** Bảng điều khiển phải phản ánh chính xác 10 trạng thái chuẩn: (1) *Chưa nộp*, (2) *Không nộp bài*, (3) *Đã nộp*, (4) *Đang chấm*, (5) *Chờ GV duyệt*, (6) *Đã duyệt*, (7) *Chấm lỗi*, (8) *Đã công bố*, (9) *Đang phúc khảo*, (10) *Đã công bố lại*. | Hệ thống |
| 2 | BR.QLC.02 | **Cung cấp 2 lối thoát xử lý cho mọi bài Chấm lỗi (Tham chiếu `BR-08` của `MD.CBTL`):** Mọi bài nộp ở trạng thái *Chấm lỗi* (`E-EG-06`) bắt buộc phải hiển thị rõ thông báo lỗi kèm 2 nút hành động trực tiếp: **Chấm lại bằng AI** và **Chấm thủ công** để không một bài nộp nào của sinh viên bị kẹt không có điểm. | Hệ thống / Giảng viên |
| 3 | BR.QLC.03 | **Hiển thị điểm sửa sau công bố bằng màu bôi đỏ (Tham chiếu `BR-11` của `MD.CBTL`):** Trên bảng danh sách `SCR-EG-03`, đối với các bài nộp ở trạng thái *Đã công bố lại* mà có điểm số thay đổi sau khi đã công bố lần đầu (do giải quyết phúc khảo hoặc do giảng viên chủ động điều chỉnh điểm chấm sót), cột điểm chốt phải được **bôi đỏ** kèm chú thích điểm cũ để giảng viên dễ dàng nhận diện và kiểm toán. | Hệ thống |

---

## 7. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `FC.CBTL.QLC.XX` với `XX` = STT (2 chữ số). Màn hình áp dụng: `SCR-EG-03` (*Bảng điều khiển tiến độ chấm & Danh sách bài nộp của lớp*).

### 7.1. Khối Thanh tiến độ chấm thời gian thực & Thẻ thống kê trạng thái (Realtime Progress & Summary Cards)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 1 | FC.CBTL.QLC.01 | Thanh tiến độ chấm tự động của lớp | Realtime Progress Bar | varchar | 100 | Cập nhật tự động khi hàng đợi chấm xong từng bài | Y | Y | N | Hiển thị: `Tiến độ chấm AI: Đã hoàn tất {Done}/{Total_Locked} bài nộp ({P}%)` | |
| 2 | FC.CBTL.QLC.02 | Nhóm thẻ lọc nhanh theo trạng thái & Cờ cảnh báo | Stat Filter Cards | N/A | N/A | Mặc định chọn: `Tất cả ({Total})` | Y | N | N | Hiển thị số lượng bài theo các nhóm: `Chờ GV duyệt`, `Đã duyệt`, `Chấm lỗi`, `🚩 Nghi vấn đạo văn ≥80%`, `⚠️ OCR <80%`, `Đang phúc khảo` | Nhấp vào thẻ để lọc bảng |
| 3 | FC.CBTL.QLC.03 | Duyệt tất cả & Công bố điểm | Button | N/A | N/A | Primary Button góc phải màn hình | N | N | N | Nhấn để mở hộp thoại xem phổ điểm và xác nhận công bố điểm cả lớp (`SCR-EG-03-M1` - `FC.CBTL.CBD`) | Kích hoạt `TD.05` |

### 7.2. Khối Bộ lọc tìm kiếm & Bảng danh sách bài nộp của lớp (Submission Management Table)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 4 | FC.CBTL.QLC.04 | Ô tìm kiếm sinh viên | Search Input | nvarchar | 100 | Placeholder: *Tìm theo MSSV hoặc Họ tên sinh viên...* | N | N | N | Lọc tức thì danh sách bài nộp theo MSSV hoặc họ tên | |
| 5 | FC.CBTL.QLC.05 | Bộ lọc trạng thái chi tiết & Nhãn nộp trễ | Combobox / Multi-filter | varchar | 50 | Lọc theo 10 trạng thái bài nộp hoặc nhãn `Nộp trễ` | N | N | N | Cho phép giảng viên lọc chính xác từng trạng thái trong 10 trạng thái chuẩn | |
| 6 | FC.CBTL.QLC.06 | Bảng danh sách bài nộp của sinh viên | Data Table | N/A | N/A | Phân trang mặc định `20 dòng/trang` | Y | Y | N | Các cột: `STT`, `MSSV`, `Họ và tên`, `Thời điểm nộp` (kèm nhãn cam `Nộp trễ` nếu sau Deadline), `Trạng thái bài nộp` (1 trong 10 trạng thái), `Cờ cảnh báo` (Cờ đỏ `Đạo văn {S}%` / `Đã thẩm định đạo văn {S}%` / Cờ vàng `OCR {C}%`), `Điểm AI đề xuất`, `Điểm GV chốt` (bôi đỏ nếu sửa sau công bố), `Hành động` | |
| 7 | FC.CBTL.QLC.07 | Nút hành động trên dòng bài Chấm lỗi & Nút Chấm lại tất cả bài lỗi | Action Buttons | N/A | N/A | Chỉ hiện khi có bài ở trạng thái `Chấm lỗi` (`E-EG-06`) | N | N | N | Gồm 2 nút trên từng dòng lỗi: **Chấm lại bằng AI** (đẩy lại hàng đợi nếu lỗi kết nối) và **Chấm thủ công** (mở `SCR-EG-04` barem trống), cùng nút **Chấm lại tất cả bài lỗi** trên đầu bảng | Đáp ứng `AC.06` |
| 8 | FC.CBTL.QLC.08 | Nút Thẩm định / Xem chi tiết bài làm | Action Button | N/A | N/A | Hiển thị trên các dòng bài nộp đã chấm xong hoặc cần chấm tay | N | N | N | Nhấn để mở không gian chấm 2 cột (`SCR-EG-04` - `FC.CBTL.KGC` hoặc `FC.CBTL.GPK`) | |

---

## 8. Giao diện

- **Màn hình tương ứng trên User Flow:** `SCR-EG-03` (*Bảng điều khiển tiến độ chấm & Danh sách bài nộp của lớp*) trong [docs/ai-essay-grading/srs/ai-essay-grading-userflow.md](../ai-essay-grading-userflow.md).
- **Thiết bị hỗ trợ:** Tối ưu cho màn hình máy tính để bàn (*Desktop* `>= 1024px`) của Giảng viên.

---

## 9. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | -------------- | --------------- | ----- |
| MD.CBTL | Bước 4 | Thao tác | Bài tập tự luận đã được xuất bản và các bài nộp đang/đã qua xử lý tại Bước 3. | Giảng viên nắm bắt tiến độ chấm toàn lớp, xử lý các bài *Chấm lỗi* (chấm lại hoặc chấm tay) và điều hướng sang đối chiếu đạo văn hoặc thẩm định 2 cột. | Giảng viên theo dõi tiến độ chấm và quản lý danh sách bài nộp của lớp trên màn hình `SCR-EG-03`. |
