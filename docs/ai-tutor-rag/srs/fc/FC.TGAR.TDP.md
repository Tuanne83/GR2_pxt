---
type: fc-function
module: TGAR
fc_code: FC.TGAR.TDP
feature: ai-tutor-rag
status: draft
updated: 2026-11-15
links:
  - docs/ai-tutor-rag/srs/MD.TGAR.md
  - docs/ai-tutor-rag/srs/ai-tutor-rag-userflow.md
  - docs/ai-tutor-rag/ai-tutor-rag-brd.md
---

# FC.TGAR.TDP - Trợ giảng ảo hỏi đáp tài liệu môn học - Đối chiếu trích dẫn tương tác trên trình xem PDF 2 cột

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------ | -------------- | -------- |
| 1 | 2026-11-15 | @pxt | Khởi tạo tài liệu đặc tả chức năng Đối chiếu trích dẫn tương tác trên trình xem PDF 2 cột |
| 2 | 2026-11-15 | @senior-ba, @qa-reviewer, @tech-reviewer | Rà soát & cập nhật theo kết quả phản biện: bổ sung kiểm tra phân quyền lớp học phần tại `CB.02` & `NL.03`, tách bước đóng khung PDF sang `TD.03`, khóa nút Hỏi thêm về trang này khi tài liệu gốc đã bị xóa, tách bảng `7.1` & `7.2`, mở rộng độ dài `FC.TGAR.TDP.02` (`nvarchar(50)`) và `FC.TGAR.TDP.05` (`nvarchar(4000)`) |

---

## 2. Định nghĩa

Chức năng **Đối chiếu trích dẫn tương tác trên trình xem PDF 2 cột** (`FC.TGAR.TDP`) cho phép **Sinh viên** nhấp trực tiếp vào bất kỳ thẻ trích dẫn `[Tên tài liệu.pdf, trang X]` nào bên dưới câu trả lời của Trợ giảng ảo để mở khung **Trình xem tài liệu PDF đối chiếu 2 cột** (`SCR-TR-02`) ngay bên phải màn hình trò chuyện, tự động nhảy đến đúng trang `X` và tô sáng (*Highlight*) đoạn văn bản nguồn đã được dùng để tổng hợp câu trả lời.

Nhờ bố cục chia đôi màn hình (*Split-screen*: bên trái là luồng hội thoại, bên phải là trang tài liệu PDF gốc chiếm `45%` chiều rộng trên máy tính hoặc ngăn kéo toàn màn hình trên thiết bị di động), sinh viên có thể kiểm chứng tính xác thực của kiến thức ngay tại chỗ mà không bị mất dấu cuộc trò chuyện, đồng thời có thể bấm nút **Hỏi thêm về trang này** để điền nhanh câu hỏi đào sâu vào ô nhập liệu. Trong trường hợp tài liệu PDF gốc đã bị giảng viên xóa hoặc thay thế bằng phiên bản mới sau thời điểm câu trả lời được tạo, hệ thống hiển thị khung thông báo dự phòng *"Tài liệu gốc đã thay đổi"* kèm nguyên văn đoạn văn bản trích dẫn đã được lưu trữ lúc trả lời (`BR-06` của `MD.TGAR`).

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| FC.TGAR.TDP.CB.01 | **Người dùng (Sinh viên):** Tại màn hình hội thoại `SCR-TR-01` (hoặc khi mở từ ngăn kéo Trợ giảng ảo `SCR-LP-02-D1` thuộc phân hệ Lộ trình học tập `MD.LTHT`), nhấp chuột vào một thẻ trích dẫn `📄 [Tên_tài_liệu.pdf, trang X]` bên dưới câu trả lời của Trợ giảng ảo. | Thao tác |
| FC.TGAR.TDP.CB.02 | **Hệ thống:** Kiểm tra phân quyền hợp lệ (tài liệu PDF và thẻ trích dẫn thuộc đúng lớp học phần sinh viên đã ghi danh và thuộc phiên trò chuyện của sinh viên đó theo `BR-01`, `BR-12` của `MD.TGAR`), đồng thời kiểm tra trạng thái tồn tại và phiên bản hiện hành của tệp tài liệu PDF được tham chiếu trong kho tri thức của lớp học phần. | Tự động |
| FC.TGAR.TDP.CB.03 | **Hệ thống:** Mở khung **Trình xem PDF Đối chiếu 2 cột** (`SCR-TR-02`) ở nửa bên phải màn hình (chiếm `45%` chiều rộng trên màn hình máy tính, giữ nguyên cuộc trò chuyện ở `55%` bên trái), tải tệp PDF và tự động cuộn thẳng đến đúng **Trang `X`**. | Tự động |
| FC.TGAR.TDP.CB.04 | **Hệ thống:** Tự động tô sáng (*Highlight* màu vàng nhạt) đoạn văn bản nguồn trên trang `X` khớp với bản chụp đoạn văn bản đã được lưu kèm thẻ trích dẫn khi sinh câu trả lời. | Tự động |
| FC.TGAR.TDP.CB.05 | **Người dùng (Sinh viên):** Đọc đối chiếu nội dung bài giảng gốc trên trang `X`, sử dụng thanh công cụ để phóng to/thu nhỏ hoặc chuyển trang liền kề (`X-1`, `X+1`) để nắm trọn vẹn ngữ cảnh bài học. | Thao tác |
| FC.TGAR.TDP.CB.06 | **Người dùng (Sinh viên):** Nhấn nút **Hỏi thêm về trang này** trên thanh công cụ của trình xem PDF `SCR-TR-02`. | Thao tác |
| FC.TGAR.TDP.CB.07 | **Hệ thống:** Tự động điền sẵn mẫu câu hỏi gợi ý kèm ngữ cảnh trang tài liệu (`"Giải thích rõ hơn giúp mình nội dung tại [Tên_tài_liệu.pdf, trang X]: ..."`) vào ô nhập câu hỏi `FC.TGAR.HDS.06` và đặt con trỏ chuột vào ô nhập để sinh viên bổ sung ý muốn hỏi. | Tự động |

---

## 4. Bước thay thế (Alternate Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.TGAR.TDP.TD.01 | **Chuyển nhanh giữa nhiều thẻ trích dẫn trong cùng hoặc khác câu trả lời:** Tại `CB.05`, khi khung trình xem PDF `SCR-TR-02` đang mở mà **Sinh viên** nhấp sang một thẻ trích dẫn khác `[Tài_liệu_B.pdf, trang Y]` → **Hệ thống** giữ nguyên khung `SCR-TR-02` và chuyển mượt sang tài liệu/trang `Y` mới kèm tô sáng đoạn văn bản tương ứng mà không cần đóng mở lại khung. | Tương tác | CB.05 | CB.04 |
| FC.TGAR.TDP.TD.02 | **Hiển thị trên thiết bị di động hoặc máy tính bảng màn hình hẹp (< 1024px):** Tại `CB.03`, nếu sinh viên đang sử dụng thiết bị có chiều rộng màn hình `< 1024px` (hoặc mở chồng từ ngăn kéo hẹp) → **Hệ thống** mở trình xem PDF `SCR-TR-02` dưới dạng ngăn kéo trượt toàn màn hình (*Full-screen Slide-over Drawer*) có nút **← Quay lại cuộc trò chuyện** ở góc trên để đảm bảo chữ trên trang slide PDF đủ lớn và rõ nét. | Tự động | CB.02 | CB.04 |
| FC.TGAR.TDP.TD.03 | **Sinh viên đóng khung trình xem PDF sau khi đối chiếu xong:** Tại `CB.05`, khi đã đọc xong trang tài liệu, **Sinh viên** nhấn nút **Đóng (`×`)** (hoặc **← Quay lại cuộc trò chuyện** trên thiết bị di động) → **Hệ thống** đóng khung `SCR-TR-02` và mở rộng lại vùng hội thoại `SCR-TR-01` ra toàn màn hình. | Thao tác | CB.05 | Kết thúc |

---

## 5. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.TGAR.TDP.NL.01 | **Tài liệu PDF gốc đã bị Giảng viên xóa hoặc thay thế phiên bản mới sau thời điểm trả lời:** Tại `CB.02`, nếu hệ thống phát hiện tệp PDF gốc của thẻ trích dẫn trong tin nhắn lịch sử đã bị giảng viên xóa hoặc đã bị thay thế bằng phiên bản mới (`FC.TGAR.KTT.TD.01`, `TD.02`) → **Hệ thống** mở khung `SCR-TR-02` ở chế độ **Xem đoạn trích dẫn lưu trữ**, hiển thị thông báo rõ ràng: **"Tài liệu gốc đã thay đổi"** (`E-TR-06`: *"Tài liệu bài giảng này đã được Giảng viên cập nhật hoặc gỡ bỏ sau thời điểm câu trả lời được tạo. Dưới đây là nguyên văn đoạn trích dẫn tại Trang {X} đã được hệ thống lưu lại:"*) kèm nội dung văn bản của đoạn trích dẫn đã lưu (đồng thời khóa nút *Hỏi thêm về trang này* nếu tài liệu đã bị xóa) (`BR-06` của `MD.TGAR`, `AC.07`). | Tự động | CB.02 | Kết thúc (Đóng khung tại `TD.03`) |
| FC.TGAR.TDP.NL.02 | **Lỗi kết nối mạng tạm thời khi tải tệp PDF:** Tại `CB.03`, nếu đường truyền mạng của sinh viên bị gián đoạn khiến tệp PDF chưa tải xong → **Hệ thống** hiển thị thông báo *"Không thể tải trang tài liệu PDF do kết nối mạng gián đoạn."* kèm nguyên văn đoạn văn bản trích dẫn lưu trữ và nút **Tải lại trang PDF**. | Tự động | CB.03 | Giữ nguyên `SCR-TR-02` (Chờ bấm Tải lại → `CB.03`) |
| FC.TGAR.TDP.NL.03 | **Truy cập trái phép tài liệu hoặc thẻ trích dẫn của lớp học phần khác:** Tại `CB.02`, nếu phát hiện yêu cầu mở tài liệu không thuộc lớp học phần mà sinh viên ghi danh → **Hệ thống** chặn truy cập ngay lập tức theo `BR-12` của `MD.TGAR`. | Tự động | CB.02 | Kết thúc |

---

## 6. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ---------------- | -------- |
| 1 | BR.TDP.01 | **Độ chính xác 100% giữa thẻ trích dẫn và trang tài liệu mở ra (Tham chiếu `BR-06` của `MD.TGAR`):** Mọi thẻ trích dẫn `[Tên tài liệu.pdf, trang X]` bắt buộc chứa định danh tài liệu, số trang `X` và bản chụp nội dung đoạn văn bản nguồn tại thời điểm trả lời. Khi nhấp vào thẻ, trình xem PDF phải mở chính xác trang `X` và tô sáng đoạn văn bản đó. | Hệ thống |
| 2 | BR.TDP.02 | **Cơ chế dự phòng bất biến khi tài liệu gốc thay đổi (Tham chiếu `BR-06` của `MD.TGAR`):** Khi giảng viên xóa hoặc cập nhật phiên bản mới cho tài liệu PDF trong kho tri thức, các thẻ trích dẫn trong lịch sử trò chuyện cũ của sinh viên không được phép gây lỗi hỏng giao diện mà phải tự động hiển thị thông báo *"Tài liệu gốc đã thay đổi"* kèm đoạn văn bản trích dẫn đã lưu trữ. | Hệ thống |
| 3 | BR.TDP.03 | **Hỏi thêm về trang tài liệu tuân thủ hạn mức ngày (Tham chiếu `BR-03` của `MD.TGAR`):** Nút *Hỏi thêm về trang này* chỉ hỗ trợ điền sẵn câu hỏi ngữ cảnh vào ô nhập liệu; khi sinh viên nhấn gửi câu hỏi đó, hệ thống vẫn kiểm tra và tính `01` lượt vào hạn mức `50` câu hỏi/môn/ngày như câu hỏi thông thường. | Hệ thống / Sinh viên |

---

## 7. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `FC.TGAR.TDP.XX` với `XX` = STT (2 chữ số). Màn hình áp dụng: `SCR-TR-02` (*Khung Trình xem PDF Đối chiếu 2 cột*).

### 7.1. Khối Thanh công cụ & Vùng hiển thị Trình xem PDF 2 cột (PDF Split-Viewer & Toolbar)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 1 | FC.TGAR.TDP.01 | Tiêu đề tên tài liệu & Bộ điều hướng số trang | Viewer Header Bar | nvarchar | 250 | Định dạng: `{Tên_tài_liệu.pdf} — Trang {X}/{Tổng_trang}` | Y | Y | N | Hiển thị tên tệp bài giảng đang đối chiếu cùng nút chuyển trang trước (`<`), trang sau (`>`) và nút nhảy về đúng trang trích dẫn gốc | |
| 2 | FC.TGAR.TDP.02 | Thanh công cụ Phóng to / Thu nhỏ (`Zoom`) | Toolbar Controls | nvarchar | 50 | Mặc định: `Vừa khung (Fit Width)`; biên độ `50% – 200%` | Y | N | N | Giúp sinh viên phóng to công thức toán hoặc sơ đồ trên trang slide bài giảng | |
| 3 | FC.TGAR.TDP.03 | Vùng hiển thị trang PDF kèm lớp tô sáng đoạn trích dẫn | PDF Canvas & Highlight Layer | N/A | N/A | Tự động cuộn tới trang `X` và tô sáng đoạn văn bản nguồn | Y (khi tệp còn hiệu lực) | Y | N | Hiển thị trực quan trang tài liệu PDF và làm nổi bật đoạn văn bản được Trợ giảng ảo trích dẫn | Đáp ứng `AC.07` |
| 4 | FC.TGAR.TDP.04 | Hỏi thêm về trang này | Button | N/A | N/A | Secondary Action Button trên thanh công cụ PDF; khóa nếu tài liệu gốc đã bị xóa | N | N | N | Nhấn để điền sẵn câu hỏi kèm tên tài liệu và số trang `X` vào ô nhập câu hỏi `FC.TGAR.HDS.06` (`CB.06`) | Đáp ứng `AC.07` |
| 5 | FC.TGAR.TDP.05 | Đóng khung trình xem PDF (`×`) / Quay lại cuộc trò chuyện | Icon / Back Button | N/A | N/A | Hiển thị `×` trên Desktop (`>= 1024px`) hoặc `← Quay lại cuộc trò chuyện` trên Mobile (`< 1024px`) | Y | N | N | Nhấn để đóng khung đối chiếu PDF và mở rộng lại vùng hội thoại toàn màn hình (`TD.02`, `TD.03`) | |

### 7.2. Khối Khung Dự phòng Tài liệu thay đổi & Khôi phục Lỗi tải (Fallback & Network Retry Box)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 6 | FC.TGAR.TDP.06 | Khung dự phòng "Tài liệu gốc đã thay đổi" | Fallback Snapshot Box | nvarchar | 4000 | Chỉ hiện khi tài liệu gốc đã bị xóa hoặc thay thế (`NL.01`) | N | Y | N | Hiển thị tiêu đề cảnh báo **"Tài liệu gốc đã thay đổi"** và nguyên văn đoạn văn bản trích dẫn (`300–500` từ) tại trang `X` đã được lưu trữ lúc tạo câu trả lời | Tuân thủ `BR.TDP.02` |
| 7 | FC.TGAR.TDP.07 | Khung thông báo lỗi tải PDF & Nút Tải lại trang PDF | Error Box & Retry Button | nvarchar | 4000 | Chỉ hiện khi gián đoạn kết nối mạng lúc tải tệp PDF (`NL.02`) | N | N | N | Hiển thị: *"Không thể tải trang tài liệu PDF do kết nối mạng gián đoạn."* kèm đoạn trích dẫn lưu trữ và nút **Tải lại trang PDF** | Đáp ứng `NL.02` |

---

## 8. Giao diện

- **Màn hình tương ứng trên User Flow:** `SCR-TR-02` (*Trình xem PDF Đối chiếu 2 cột - Interactive PDF Citation Viewer*) tích hợp bên phải `SCR-TR-01` trong [docs/ai-tutor-rag/srs/ai-tutor-rag-userflow.md](../ai-tutor-rag-userflow.md).
- **Thiết bị hỗ trợ:** Khung chia đôi 2 cột (`45%` chiều rộng phải) trên Desktop (`>= 1024px`) và Ngăn kéo trượt toàn màn hình trên Tablet / Mobile (`< 1024px`).

---

## 9. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | -------------- | --------------- | ----- |
| MD.TGAR | Bước 5 | Thao tác / Tự động | Câu trả lời của Trợ giảng ảo có đính kèm thẻ trích dẫn `[Tên tài liệu.pdf, trang X]`. | Khung trình xem PDF `SCR-TR-02` mở ra tại đúng trang `X` kèm tô sáng đoạn văn bản nguồn (hoặc hiển thị thông báo *"Tài liệu gốc đã thay đổi"* kèm đoạn trích dẫn lưu trữ nếu tệp gốc đã bị xóa/thay thế). | Sinh viên nhấp vào thẻ trích dẫn để đối chiếu trang tài liệu PDF gốc trên giao diện 2 cột và bấm hỏi đào sâu thêm về trang đó. |
