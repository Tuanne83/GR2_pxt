---
type: fc-function
module: CBTL
fc_code: FC.CBTL.GPK
feature: ai-essay-grading
status: draft
updated: 2026-11-15
links:
  - docs/ai-essay-grading/srs/MD.CBTL.md
  - docs/ai-essay-grading/srs/ai-essay-grading-userflow.md
  - docs/ai-essay-grading/ai-essay-grading-brd.md
---

# FC.CBTL.GPK - Chấm bài tự luận theo barem điểm - Giải quyết phúc khảo và cập nhật điểm bôi đỏ

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------ | -------------- | -------- |
| 1 | 2026-11-15 | @pxt | Khởi tạo tài liệu đặc tả chức năng Giải quyết phúc khảo và cập nhật điểm bôi đỏ |
| 2 | 2026-11-15 | @senior-ba, @qa-reviewer, @tech-reviewer | Rà soát & cập nhật theo kết quả phản biện: bổ sung kiểm tra bắt buộc có ít nhất 1 tiêu chí thay đổi điểm khi chọn Chấp nhận sửa điểm (`CB.05`, `NL.03`), làm rõ quyền điều chỉnh tiêu chí khi chấm lại, bổ sung `NL.04` (bảo toàn dữ liệu khi mất mạng), `NL.05` (phân quyền & hủy bỏ) và loại bỏ thuật ngữ tiếng Anh thừa |

---

## 2. Định nghĩa

Chức năng **Giải quyết phúc khảo và cập nhật điểm bôi đỏ** (`FC.CBTL.GPK`) cho phép **Giảng viên phụ trách lớp học phần** mở Không gian chấm bài 2 cột ở **Chế độ xét duyệt phúc khảo** (`SCR-EG-04`) để trực tiếp thẩm định đơn khiếu nại điểm của sinh viên, quyết định chấp nhận sửa điểm hoặc từ chối giữ nguyên điểm, nhập phản hồi giải thích bắt buộc và hoàn tất phúc khảo.

Khi giảng viên mở một bài nộp đang ở trạng thái **Đang phúc khảo**, hệ thống ghim nổi bật **Thẻ đơn phúc khảo của sinh viên** ở đầu cột phải (hiển thị rõ các tiêu chí sinh viên khiếu nại và toàn văn lời giải trình từ 20–1.000 ký tự) đối chiếu trực tiếp với bài làm của sinh viên ở cột trái. Giảng viên trực tiếp ra quyết định (tuyệt đối không để AI tự động duyệt phúc khảo): nếu chọn *Chấp nhận sửa điểm*, giảng viên điều chỉnh điểm tại tiêu chí khiếu nại (hoặc bất kỳ tiêu chí nào phát hiện chấm sót khi rà soát lại, bắt buộc có ít nhất 01 tiêu chí thay đổi điểm so với ban đầu) và hệ thống tự động tính lại tổng điểm kèm **bôi đỏ** điểm số mới; dù chấp nhận sửa điểm hay từ chối giữ nguyên điểm cũ, giảng viên đều bắt buộc phải nhập nội dung phản hồi giải thích từ `10` ký tự trở lên trước khi nhấn **Hoàn tất phúc khảo**. Sau khi hoàn tất, bài nộp chuyển sang trạng thái **Đã công bố lại**, lưu vết kiểm toán đầy đủ và gửi thông báo kết quả phúc khảo cho sinh viên.

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| FC.CBTL.GPK.CB.01 | **Người dùng (Giảng viên):** Nhận thông báo có đơn phúc khảo mới hoặc lọc trạng thái **Đang phúc khảo** trên màn hình `SCR-EG-03` và nhấp chọn bài nộp có yêu cầu phúc khảo. | Thao tác |
| FC.CBTL.GPK.CB.02 | **Hệ thống:** Kiểm tra quyền giảng viên phụ trách lớp (`BR-12` của `MD.CBTL`), tải bài làm của sinh viên, bảng điểm đã công bố trước đó cùng thông tin đơn phúc khảo của sinh viên (danh sách mã tiêu chí khiếu nại, nội dung giải trình và thời gian gửi đơn). | Tự động |
| FC.CBTL.GPK.CB.03 | **Hệ thống:** Mở màn hình **Không gian chấm bài 2 cột ở Chế độ xét duyệt phúc khảo** (`SCR-EG-04`): **Cột trái** hiển thị bài làm của sinh viên (hoặc ảnh quét gốc nếu là bài viết tay OCR); **Cột phải** ghim cố định **Thẻ đơn phúc khảo của sinh viên** ở trên cùng, làm nổi bật các thẻ tiêu chí barem mà sinh viên tích chọn khiếu nại và hiển thị ô nhập **Phản hồi phúc khảo của Giảng viên**. | Tự động |
| FC.CBTL.GPK.CB.04 | **Người dùng (Giảng viên):** Đọc nội dung giải trình của sinh viên đối chiếu với bài làm ở cột trái, chọn quyết định **Chấp nhận sửa điểm**, sửa lại điểm số tại tiêu chí sinh viên khiếu nại (hoặc tiêu chí phát hiện chấm sót, trong khoảng `[0.0, Điểm tối đa tiêu chí]`, bước nhảy `0.1`, làm tròn 1 chữ số thập phân) và nhập nội dung **Phản hồi giải thích của Giảng viên** (tối thiểu `10` ký tự). | Thao tác |
| FC.CBTL.GPK.CB.05 | **Hệ thống:** Kiểm tra đã có ít nhất `01` tiêu chí có điểm mới khác điểm cũ khi chọn *Chấp nhận sửa điểm*, tự động tính lại tổng điểm mới của bài làm, hiển thị **bôi đỏ** điểm tiêu chí vừa sửa và tổng điểm mới (kèm chú thích điểm cũ trước phúc khảo) ngay trên giao diện và kiểm tra độ dài nội dung phản hồi của giảng viên `>= 10` ký tự (sau khi cắt khoảng trắng thừa). | Tự động |
| FC.CBTL.GPK.CB.06 | **Người dùng (Giảng viên):** Nhấn nút **Hoàn tất phúc khảo**. | Thao tác |
| FC.CBTL.GPK.CB.07 | **Hệ thống:** Khóa nút bấm chống gửi trùng và thực hiện trong một giao dịch nguyên tử: (1) Lưu điểm mới (được đánh dấu cờ sửa điểm sau công bố để hiển thị **bôi đỏ** trên cả màn hình giảng viên lẫn sinh viên); (2) Lưu nội dung phản hồi phúc khảo của giảng viên; (3) Ghi bản ghi vào nhật ký kiểm toán (người duyệt, thời điểm, điểm cũ, điểm mới, nội dung giải trình và phản hồi); (4) Chuyển trạng thái bài nộp từ *Đang phúc khảo* sang **Đã công bố lại**. | Tự động |
| FC.CBTL.GPK.CB.08 | **Hệ thống:** Gửi thông báo nội bộ báo kết quả phúc khảo cho sinh viên và điều hướng giảng viên quay lại màn hình `SCR-EG-03`. | Tự động |

---

## 4. Bước thay thế (Alternate Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.CBTL.GPK.TD.01 | **Giảng viên từ chối yêu cầu phúc khảo và giữ nguyên điểm số ban đầu:** Tại `CB.04`, sau khi đọc lại bài làm và bằng chứng trích dẫn, nếu thấy điểm chấm ban đầu đã hoàn toàn chính xác → **Giảng viên** chọn **Từ chối phúc khảo (Giữ nguyên điểm cũ)**, giữ nguyên điểm các tiêu chí, nhập nội dung **Phản hồi giải thích lý do giữ nguyên điểm** (bắt buộc `>= 10` ký tự) và nhấn **Hoàn tất phúc khảo** → **Hệ thống** giữ nguyên điểm số ban đầu (không gắn cờ bôi đỏ sửa điểm), lưu phản hồi của giảng viên cùng nhật ký kiểm toán, chuyển trạng thái bài nộp sang **Đã công bố lại** và gửi thông báo phản hồi chi tiết cho sinh viên (`AC.13`). | Tương tác | CB.03 | CB.06 |

---

## 5. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.CBTL.GPK.NL.01 | **Giảng viên để trống hoặc nhập phản hồi phúc khảo dưới 10 ký tự:** Tại `CB.05` – `CB.06`, nếu giảng viên nhấn **Hoàn tất phúc khảo** (dù chấp nhận sửa điểm hay từ chối giữ nguyên điểm) mà ô *Phản hồi giải thích của Giảng viên* có độ dài dưới `10` ký tự (sau khi cắt khoảng trắng thừa) → **Hệ thống** chặn lưu, viền đỏ ô phản hồi và hiển thị thông báo: *"Bắt buộc nhập nội dung phản hồi giải thích kết quả phúc khảo cho sinh viên (tối thiểu 10 ký tự)."* (`BR-11` của `MD.CBTL`, `AC.13`). | Tự động | CB.05 / CB.06 | CB.04 (Giữ nguyên `SCR-EG-04`) |
| FC.CBTL.GPK.NL.02 | **Giảng viên nhập điểm sửa vượt quá điểm tối đa của tiêu chí hoặc nhỏ hơn 0.0:** Tại `CB.04` – `CB.05`, nếu điểm sửa của tiêu chí nằm ngoài khoảng `[0.0, Điểm tối đa tiêu chí]` → **Hệ thống** chặn hoàn tất và báo lỗi biên điểm ngay tại thẻ tiêu chí đó. | Tự động | CB.05 | CB.04 (Giữ nguyên `SCR-EG-04`) |
| FC.CBTL.GPK.NL.03 | **Giảng viên chọn Chấp nhận sửa điểm nhưng chưa thay đổi điểm của bất kỳ tiêu chí nào:** Tại `CB.05` – `CB.06`, nếu giảng viên chọn tùy chọn *Chấp nhận sửa điểm* nhưng điểm của tất cả các tiêu chí vẫn giữ nguyên bằng điểm cũ → **Hệ thống** chặn hoàn tất và hiển thị nhắc: *"Bạn đang chọn 'Chấp nhận sửa điểm' nhưng chưa thay đổi điểm tiêu chí nào. Vui lòng nhập điểm mới hoặc chuyển sang chọn 'Từ chối (Giữ nguyên điểm)'."* | Tự động | CB.05 / CB.06 | CB.04 |
| FC.CBTL.GPK.NL.04 | **Mất kết nối mạng tạm thời khi đang xét duyệt phúc khảo:** Tại `CB.04` – `CB.06`, nếu trình duyệt của giảng viên mất kết nối mạng → **Hệ thống** bảo toàn nguyên vẹn điểm sửa và nội dung phản hồi đang gõ trên màn hình, hiển thị thanh cảnh báo mất mạng và tạm khóa nút *Hoàn tất phúc khảo* cho đến khi có mạng trở lại. | Tự động | CB.04 | CB.06 |
| FC.CBTL.GPK.NL.05 | **Người dùng không có quyền truy cập hoặc Giảng viên bấm Quay lại / Hủy bỏ:** Tại `CB.02`, nếu người dùng không phải Giảng viên phụ trách lớp → Chặn truy cập theo `BR-12` của `MD.CBTL`. Tại `CB.04`, nếu giảng viên bấm *Quay lại danh sách* mà chưa hoàn tất → Hệ thống hỏi xác nhận trước khi quay về `SCR-EG-03` và giữ nguyên trạng thái *Đang phúc khảo*. | Tự động / Thao tác | CB.02 / CB.04 | Kết thúc (Về `SCR-EG-03`) |

---

## 6. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ---------------- | -------- |
| 1 | BR.GPK.01 | **Bắt buộc Giảng viên trực tiếp xét duyệt và phản hồi tối thiểu 10 ký tự (Tham chiếu `BR-11` của `MD.CBTL`):** Hệ thống tuyệt đối không cho phép AI tự động duyệt hoặc tự động sửa điểm phúc khảo. Mọi đơn phúc khảo phải do giảng viên phụ trách lớp trực tiếp xem xét và bắt buộc nhập lời phản hồi giải thích tối thiểu `10` ký tự trước khi hoàn tất (áp dụng cho cả trường hợp nâng điểm lẫn giữ nguyên điểm). | Hệ thống / Giảng viên |
| 2 | BR.GPK.02 | **Quy tắc tự động bôi đỏ điểm sửa sau công bố và lưu vết kiểm toán (Tham chiếu `BR-11` của `MD.CBTL`):** Khi điểm của bất kỳ tiêu chí nào (và tổng điểm bài làm) được thay đổi qua quá trình giải quyết phúc khảo, hệ thống bắt buộc phải lưu vết kiểm toán (`điểm cũ`, `điểm mới`, `người sửa`, `thời gian`, `phản hồi`) và hiển thị **bôi đỏ** điểm số mới trên cả bảng danh sách/không gian chấm của giảng viên (`SCR-EG-03`, `SCR-EG-04`) lẫn màn hình xem điểm của sinh viên (`SCR-EG-05`). | Hệ thống |

---

## 7. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `FC.CBTL.GPK.XX` với `XX` = STT (2 chữ số). Màn hình áp dụng: `SCR-EG-04` (*Không gian chấm bài 2 cột - Chế độ Xét duyệt phúc khảo*).

### 7.1. Khối Thẻ Đơn phúc khảo của Sinh viên & Khung Quyết định Phúc khảo của Giảng viên (`SCR-EG-04`)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 1 | FC.CBTL.GPK.01 | Thẻ Đơn phúc khảo của Sinh viên (Ghim đầu cột phải) | Pinned Appeal Card | nvarchar | 1500 | Hiển thị dữ liệu từ đơn `FC.CBTL.XPK` | Y | Y | N | Hiển thị thời gian gửi đơn, danh sách các mã tiêu chí sinh viên khiếu nại (`C1.2`...) và toàn văn nội dung giải trình của sinh viên | |
| 2 | FC.CBTL.GPK.02 | Tùy chọn quyết định phúc khảo | Radio / Segmented Control | varchar | 30 | 2 lựa chọn: `Chấp nhận sửa điểm` / `Từ chối (Giữ nguyên điểm)` | Y | N | N | Nếu chọn *Từ chối*, hệ thống khóa chỉnh sửa ô điểm tiêu chí và khôi phục về điểm ban đầu; nếu chọn *Chấp nhận sửa điểm*, bắt buộc có ít nhất 1 tiêu chí thay đổi điểm (`NL.03`) | |
| 3 | FC.CBTL.GPK.03 | Ô sửa điểm tiêu chí & Nhãn bôi đỏ | Number Input & Red Diff Badge | decimal(3,1) | 4 | Ràng buộc `0.0 <= Điểm mới <= Điểm tối đa tiêu chí`, bước nhảy `0.1` | Y | N (khi chấp nhận sửa) | N | Làm nổi bật các tiêu chí sinh viên khiếu nại; khi điểm mới khác điểm cũ, hiển thị trực quan: `Điểm cũ: 2.0` → **`Điểm mới: 3.5` (Bôi đỏ)** | Đáp ứng `AC.12` |
| 4 | FC.CBTL.GPK.04 | Tổng điểm sau phúc khảo (Bôi đỏ nếu thay đổi) | Total Score Badge | decimal(3,1) | 4 | Tự động cộng tổng điểm các tiêu chí (`/10.0`) | Y | Y | N | Hiển thị **bôi đỏ** tổng điểm mới kèm chú thích tổng điểm trước phúc khảo | |
| 5 | FC.CBTL.GPK.05 | Nội dung phản hồi giải thích của Giảng viên | Textarea | nvarchar | 1000 | Bắt buộc nhập tối thiểu `10` ký tự | Y | N | N | Placeholder: *Nhập phản hồi giải thích rõ lý do điều chỉnh điểm hoặc giữ nguyên điểm cho sinh viên (tối thiểu 10 ký tự)...* | Chặn lưu nếu `< 10` ký tự (`NL.01`) |
| 6 | FC.CBTL.GPK.06 | Hoàn tất phúc khảo / Quay lại | Button Group | N/A | N/A | Primary Button: `Hoàn tất phúc khảo` | N | N | N | Nhấn để lưu kết quả phúc khảo, chuyển trạng thái bài sang *Đã công bố lại* và gửi thông báo cho sinh viên | Kích hoạt `CB.06` → `CB.08` |

---

## 8. Giao diện

- **Màn hình tương ứng trên User Flow:** `SCR-EG-04` (*Không gian chấm bài 2 cột - Chế độ Xét duyệt phúc khảo*) trong [docs/ai-essay-grading/srs/ai-essay-grading-userflow.md](../ai-essay-grading-userflow.md).
- **Thiết bị hỗ trợ:** Tối ưu cho màn hình máy tính để bàn (*Desktop* `>= 1024px`) của Giảng viên.

---

## 9. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | -------------- | --------------- | ----- |
| MD.CBTL | Bước 7 | Thao tác / Tự động | Sinh viên đã gửi yêu cầu phúc khảo hợp lệ và bài nộp đang ở trạng thái *Đang phúc khảo*. | Bài nộp chuyển sang trạng thái *Đã công bố lại*; điểm chỉnh sửa được lưu vết và tự động bôi đỏ trên cả giao diện giảng viên lẫn sinh viên; sinh viên nhận được thông báo kèm phản hồi của giảng viên. | Giảng viên xem xét giải trình của sinh viên trên không gian 2 cột `SCR-EG-04`, quyết định sửa điểm hoặc giữ nguyên điểm, nhập phản hồi $\ge 10$ ký tự và hoàn tất phúc khảo. |
