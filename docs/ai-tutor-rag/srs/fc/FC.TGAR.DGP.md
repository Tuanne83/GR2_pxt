---
type: fc-function
module: TGAR
fc_code: FC.TGAR.DGP
feature: ai-tutor-rag
status: draft
updated: 2026-11-15
links:
  - docs/ai-tutor-rag/srs/MD.TGAR.md
  - docs/ai-tutor-rag/srs/ai-tutor-rag-userflow.md
  - docs/ai-tutor-rag/ai-tutor-rag-brd.md
---

# FC.TGAR.DGP - Trợ giảng ảo hỏi đáp tài liệu môn học - Đánh giá chất lượng câu trả lời và gợi ý câu hỏi tiếp theo

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------ | -------------- | -------- |
| 1 | 2026-11-15 | @pxt | Khởi tạo tài liệu đặc tả chức năng Đánh giá chất lượng câu trả lời và gợi ý câu hỏi tiếp theo |
| 2 | 2026-11-15 | @senior-ba, @qa-reviewer, @tech-reviewer | Rà soát & cập nhật theo kết quả phản biện: làm rõ tính độc lập giữa thao tác đánh giá (`👍`/`👎`) và thao tác chọn câu hỏi gợi ý tiếp theo, làm rõ nguồn sinh câu hỏi gợi ý cho cả câu trả lời thường và Pinned FAQ (`10–150` ký tự), ẩn đánh giá trên thông báo lỗi `E-TR-03`/`E-TR-05`, và tách bảng `7.1` & `7.2` |

---

## 2. Định nghĩa

Chức năng **Đánh giá chất lượng câu trả lời và gợi ý câu hỏi tiếp theo** (`FC.TGAR.DGP`) hoạt động ngay bên dưới mỗi bong bóng câu trả lời hoàn tất của Trợ giảng ảo trên màn hình `SCR-TR-01`, cho phép **Sinh viên** đánh giá mức độ hữu ích của câu trả lời (*Thumbs Up / Thumbs Down* kèm lý do chi tiết) và nhấp chọn nhanh từ `2` đến `3` **Câu hỏi gợi ý tiếp theo** (*Follow-up Suggestions*) để đào sâu mạch kiến thức đang học.

Ngay sau khi một câu trả lời trong phạm vi học liệu truyền xong (`FC.TGAR.HDS.CB.05`), hệ thống tự động sinh từ `2` đến `3` câu hỏi gợi ý ngắn gọn (`10–150` ký tự/câu) bám sát đoạn tài liệu vừa trích dẫn (hoặc dựa trên nội dung câu trả lời chuẩn đã ghim và trang tham chiếu) và hiển thị cùng cụm nút đánh giá chất lượng (*Hữu ích* / *Chưa hữu ích*). Khi sinh viên bấm chọn một câu hỏi gợi ý, hệ thống kiểm tra hạn mức câu hỏi trong ngày (`50` câu/môn/ngày) rồi gửi câu hỏi đó vào luồng hỏi đáp (`FC.TGAR.HDS`) kèm ngữ cảnh tối đa `5` lượt gần nhất của phiên. Khi sinh viên bấm đánh giá *Hữu ích* hoặc *Chưa hữu ích* (kèm lý do như *Trích dẫn sai trang*, *Giải thích khó hiểu*, *Thông tin chưa đủ*), hệ thống ghi nhận phản hồi ẩn danh để tổng hợp chỉ số chất lượng trên bảng điều khiển của Giảng viên (`FC.TGAR.TKV`).

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| FC.TGAR.DGP.CB.01 | **Hệ thống:** Ngay sau khi Trợ giảng ảo hoàn tất truyền một câu trả lời trong phạm vi học liệu (`FC.TGAR.HDS.CB.05`), hệ thống hiển thị cụm nút đánh giá (**Hữu ích 👍** / **Chưa hữu ích 👎**) và tự động sinh từ `2` đến `3` thẻ **Câu hỏi gợi ý tiếp theo** (`10–150` ký tự/câu) bám sát chủ đề vừa giải thích bên dưới câu trả lời. | Tự động |
| FC.TGAR.DGP.CB.02 | **Người dùng (Sinh viên):** *(Thao tác độc lập 1)* Đọc xong câu trả lời và nhấn vào biểu tượng **Hữu ích (👍 Thumbs Up)** (hoặc **Chưa hữu ích (👎 Thumbs Down)**) bên dưới bong bóng phản hồi. | Thao tác |
| FC.TGAR.DGP.CB.03 | **Hệ thống:** Làm nổi bật trạng thái nút vừa chọn, ghi nhận ngay trạng thái đánh giá của sinh viên gắn với lượt trả lời đó và cập nhật bộ đếm tỷ lệ phản hồi hữu ích ẩn danh của lớp học phần (thao tác đánh giá hoàn toàn miễn phí, không trừ lượt hỏi trong ngày). | Tự động |
| FC.TGAR.DGP.CB.04 | **Người dùng (Sinh viên):** *(Thao tác độc lập 2 — không bắt buộc phải bấm đánh giá tại `CB.02` trước)* Nhấp chọn một trong các thẻ **Câu hỏi gợi ý tiếp theo** hiển thị bên dưới câu trả lời cuối cùng của phiên trò chuyện để tìm hiểu sâu hơn. | Thao tác |
| FC.TGAR.DGP.CB.05 | **Hệ thống:** Kiểm tra số lượt hỏi còn lại trong ngày của sinh viên (`> 0/50`) và kiểm tra hiện không có câu hỏi nào khác đang truyền phản hồi; tự động gửi nội dung câu hỏi gợi ý vừa chọn vào luồng hỏi đáp `FC.TGAR.HDS` (kèm ngữ cảnh tối đa `5` lượt hỏi đáp gần nhất của phiên và tính `01` lượt hỏi hợp lệ trong ngày). | Tự động |

---

## 4. Bước thay thế (Alternate Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.TGAR.DGP.TD.01 | **Sinh viên chọn Chưa hữu ích (👎 Thumbs Down) và gửi lý do chi tiết:** Tại `CB.02` – `CB.03`, nếu **Sinh viên** nhấn biểu tượng **Chưa hữu ích (👎)** → **Hệ thống** ghi nhận trạng thái *Chưa hữu ích* và mở khung chọn nhanh lý do ngay bên dưới gồm 3 thẻ (cho phép chọn một hoặc nhiều thẻ): `Trích dẫn sai trang`, `Giải thích khó hiểu`, `Thông tin chưa đủ`, kèm ô nhập góp ý ngắn tùy chọn (tối đa `200` ký tự) và nút **Gửi phản hồi**. Khi sinh viên chọn ít nhất 01 lý do (hoặc nhập góp ý) và bấm **Gửi phản hồi**, hệ thống cập nhật chi tiết lý do vào bản ghi đánh giá và hiển thị lời cảm ơn *"Cảm ơn góp ý của bạn để Trợ giảng cải thiện tốt hơn!"* (`AC.10`). | Tương tác | CB.02 | Kết thúc (Hoặc chuyển sang `CB.04`) |
| FC.TGAR.DGP.TD.02 | **Sinh viên thay đổi hoặc hủy đánh giá đã bấm trên cùng câu trả lời:** Tại `CB.03`, nếu sinh viên bấm lại vào nút đã chọn (để bỏ đánh giá) hoặc chuyển từ 👍 sang 👎 → **Hệ thống** cập nhật đè trạng thái đánh giá mới nhất trên lượt trả lời đó (mỗi lượt trả lời chỉ ghi nhận tối đa `01` trạng thái đánh giá hiện hành của sinh viên, không cộng dồn trùng lặp). | Tương tác | CB.03 | Kết thúc |
| FC.TGAR.DGP.TD.03 | **Phản hồi là thông báo từ chối ngoài phạm vi (`E-TR-03`), lỗi hệ thống (`E-TR-05`) hoặc bị dừng giữa chừng:** Tại `CB.01`, nếu lượt phản hồi trước đó là thông báo từ chối ngoài phạm vi (`E-TR-03`) hoặc thông báo lỗi quá thời gian chờ (`E-TR-05`) → **Hệ thống** ẩn cả cụm nút đánh giá (`👍 / 👎`) và khung câu hỏi gợi ý tiếp theo; nếu câu trả lời bị dừng giữa chừng (`FC.TGAR.HDS.TD.03`) → Hệ thống ẩn khung câu hỏi gợi ý tiếp theo. | Tự động | CB.01 | Kết thúc |

---

## 5. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.TGAR.DGP.NL.01 | **Sinh viên bấm vào Câu hỏi gợi ý tiếp theo khi đã hết hạn mức 50 câu/ngày (`E-TR-02`) hoặc đang có câu trả lời đang truyền:** Tại `CB.04` – `CB.05`, nếu số lượt hỏi còn lại trong ngày của sinh viên đã bằng `0/50` (hoặc đang có một câu hỏi khác đang truyền phản hồi) → **Hệ thống** khóa thao tác gửi câu hỏi gợi ý và nếu hết hạn mức thì hiển thị thông báo `E-TR-02`: *"Bạn đã sử dụng hết 50 lượt hỏi trong ngày hôm nay. Hạn mức sẽ được làm mới vào lúc 00:00 ngày mai."* (`BR-03` của `MD.TGAR`). | Tự động | CB.04 / CB.05 | Kết thúc |
| FC.TGAR.DGP.NL.02 | **Tiến trình sinh câu hỏi gợi ý phụ trợ gặp lỗi hoặc chậm quá 3 giây:** Tại `CB.01`, nếu tác vụ sinh 2–3 câu hỏi gợi ý bị chậm quá `3` giây hoặc lỗi nhẹ → **Hệ thống** âm thầm bỏ qua khung câu hỏi gợi ý (không hiển thị lỗi làm gián đoạn việc đọc câu trả lời chính của sinh viên). | Tự động | CB.01 | CB.02 |

---

## 6. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ---------------- | -------- |
| 1 | BR.DGP.01 | **Câu hỏi gợi ý tiếp theo phải bám sát học liệu của lớp và tính vào hạn mức ngày (Tham chiếu `BR-01`, `BR-03` của `MD.TGAR`):** Các câu hỏi gợi ý tiếp theo (`2–3` câu, độ dài từ `10` đến `150` ký tự/câu) chỉ được sinh dựa trên nội dung các đoạn tài liệu bài giảng vừa truy xuất của lớp học phần đó (hoặc dựa trên nội dung câu trả lời chuẩn đã ghim và trang tài liệu tham chiếu của nó). Khi sinh viên bấm chọn một câu hỏi gợi ý để gửi đi, hệ thống áp dụng đầy đủ quy tắc kiểm tra và trừ `01` lượt hỏi trong hạn mức `50` câu/môn/ngày (`AC.10`). | Hệ thống |
| 2 | BR.DGP.02 | **Tính duy nhất và ẩn danh của đánh giá chất lượng câu trả lời (Tham chiếu `BR-10` của `MD.TGAR`):** Mỗi câu trả lời của Trợ giảng ảo chỉ lưu tối đa `01` kết quả đánh giá (*Hữu ích* hoặc *Chưa hữu ích*) từ sinh viên sở hữu phiên đó. Khi tổng hợp lên bảng điều khiển của Giảng viên (`FC.TGAR.TKV`), toàn bộ đánh giá và lý do phản hồi được ẩn danh 100% danh tính người đánh giá. | Hệ thống |

---

## 7. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `FC.TGAR.DGP.XX` với `XX` = STT (2 chữ số). Màn hình áp dụng: Khu vực chân mỗi bong bóng phản hồi của Trợ giảng ảo trên `SCR-TR-01`.

### 7.1. Khối Đánh giá Chất lượng Câu trả lời & Khung Lý do Chi tiết (Answer Feedback Controls)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 1 | FC.TGAR.DGP.01 | Nút đánh giá Hữu ích (`👍`) | Icon Toggle Button | boolean | N/A | Hiển thị dưới mỗi câu trả lời hoàn tất trong phạm vi học liệu | N | N | N | Nhấn để đánh dấu câu trả lời là hữu ích; loại trừ tương hỗ với nút `👎` | Đáp ứng `AC.10` |
| 2 | FC.TGAR.DGP.02 | Nút đánh giá Chưa hữu ích (`👎`) | Icon Toggle Button | boolean | N/A | Hiển thị cạnh nút `👍` | N | N | N | Nhấn để đánh dấu câu trả lời chưa đạt yêu cầu và mở khung chọn lý do `FC.TGAR.DGP.03` | Đáp ứng `AC.10` |
| 3 | FC.TGAR.DGP.03 | Nhóm thẻ chọn nhanh lý do Chưa hữu ích | Multi-select Tag Chips | nvarchar | 100 | Chỉ hiện khi bấm `👎` (`TD.01`) | N | N | N | Gồm 3 thẻ lý do: `Trích dẫn sai trang`, `Giải thích khó hiểu`, `Thông tin chưa đủ` | |
| 4 | FC.TGAR.DGP.04 | Ô nhập góp ý chi tiết tùy chọn | Textarea | nvarchar | 200 | Placeholder: *Nhập thêm góp ý của bạn (tối đa 200 ký tự)...* | N | N | N | Cho phép sinh viên mô tả cụ thể điểm chưa rõ của câu trả lời | |
| 5 | FC.TGAR.DGP.05 | Gửi phản hồi & Thông báo cảm ơn | Button & Inline Toast | nvarchar | 150 | Kích hoạt khi đã chọn $\ge 1$ thẻ lý do hoặc đã nhập góp ý | N | N | N | Nhấn để lưu chi tiết lý do và hiển thị *"Cảm ơn góp ý của bạn để Trợ giảng cải thiện tốt hơn!"* | Kích hoạt `TD.01` |

### 7.2. Khối Danh sách Thẻ Câu hỏi Gợi ý Tiếp theo (Follow-up Suggestion Chips)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 6 | FC.TGAR.DGP.06 | Danh sách Thẻ Câu hỏi gợi ý tiếp theo | Suggestion Chip List | nvarchar | 150 | Hiển thị từ `2` đến `3` câu hỏi gợi ý (`10–150` ký tự/câu) | N | Y | N | Nhấp vào 1 thẻ để tự động gửi câu hỏi đó vào phiên trò chuyện hiện tại (`CB.04` – `CB.05`); tự động khóa khi đang truyền phản hồi hoặc khi hết `50/50` lượt hỏi ngày | Đáp ứng `AC.10` |

---

## 8. Giao diện

- **Màn hình tương ứng trên User Flow:** Cụm đánh giá phản hồi và câu hỏi gợi ý tiếp theo trên màn hình `SCR-TR-01` (*Không gian Trợ giảng ảo Đa phiên*) trong [docs/ai-tutor-rag/srs/ai-tutor-rag-userflow.md](../ai-tutor-rag-userflow.md).
- **Thiết bị hỗ trợ:** Giao diện đáp ứng (*Responsive*) trên Desktop, Tablet và Mobile.

---

## 9. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | -------------- | --------------- | ----- |
| MD.TGAR | Bước 6 | Thao tác / Tự động | Trợ giảng ảo đã hoàn tất truyền câu trả lời trong phạm vi học liệu từ Bước 4. | Đánh giá *Thumbs Up/Down* kèm lý do được lưu ẩn danh; hoặc câu hỏi gợi ý được gửi tiếp vào luồng hỏi đáp và trừ 01 lượt hỏi trong ngày. | Sinh viên đánh giá chất lượng câu trả lời của Trợ giảng ảo và bấm chọn các câu hỏi gợi ý tiếp theo để đào sâu kiến thức. |
