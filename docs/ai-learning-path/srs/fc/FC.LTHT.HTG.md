---
type: fc-function
module: LTHT
fc_code: FC.LTHT.HTG
feature: ai-learning-path
status: draft
updated: 2026-11-15
links:
  - docs/ai-learning-path/srs/MD.LTHT.md
  - docs/ai-learning-path/srs/ai-learning-path-userflow.md
  - docs/ai-learning-path/ai-learning-path-brd.md
  - docs/ai-tutor-rag/srs/MD.TGAR.md
---

# FC.LTHT.HTG - Lộ trình học tập cá nhân hóa - Hỏi trợ giảng ảo từ nhiệm vụ lộ trình

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------ | -------------- | -------- |
| 1 | 2026-11-15 | @pxt | Khởi tạo tài liệu đặc tả chức năng Hỏi trợ giảng ảo từ nhiệm vụ lộ trình |
| 2 | 2026-11-15 | @pxt | Chuẩn hóa sau rà soát độc lập (`@senior-ba`, `@qa-reviewer`, `@tech-reviewer`): bổ sung điểm mở ngăn kéo từ hộp thoại kết quả kiểm chứng (`SCR-LP-03-M1`), bổ sung `NL.05` khi kho tri thức lớp chưa sẵn sàng, chuẩn hóa chuỗi thông báo lỗi `E-TR-01`/`02`/`03`/`05`, sửa cột `Sau` của `TD.02`/`TD.03` (vẫn tính 1 lượt khi bấm dừng giữa chừng) và bổ sung đầy đủ Control ở Mục 7 |

---

## 2. Định nghĩa

Chức năng **Hỏi trợ giảng ảo từ nhiệm vụ lộ trình** (`FC.LTHT.HTG`) cho phép **Sinh viên** mở trực tiếp ngăn kéo trượt **Trợ giảng ảo môn học** (`SCR-LP-02-D1`) ngay trên màn hình Bảng điều khiển lộ trình theo tuần (`SCR-LP-02`) khi bấm vào các câu hỏi định hướng của chủ đề đang học (hoặc khi bấm hỏi Trợ giảng ảo từ hộp thoại hướng dẫn ôn tập `SCR-LP-03-M1`).

Khi sinh viên nhấp vào một câu hỏi gợi ý thuộc *Nhiệm vụ 2: Hỏi Trợ giảng AI* trên thẻ tuần của lộ trình, hệ thống mở ngăn kéo trượt từ cạnh phải màn hình, tự động gắn ngữ cảnh chủ đề kèm khoảng trang tài liệu bài giảng của tuần đó (`Trang X – Y`) và điền sẵn câu hỏi định hướng vào khung hội thoại. Sinh viên có thể gửi ngay câu hỏi gợi ý hoặc đặt thêm các câu hỏi đào sâu về khái niệm của chủ đề đó, nhận phản hồi dạng luồng kèm thẻ trích dẫn trang tài liệu từ dịch vụ Trợ giảng ảo (`MD.TGAR`) mà không phải rời khỏi màn hình dòng thời gian lộ trình. Sau khi tra cứu xong và đóng ngăn kéo, hệ thống đánh dấu hoàn thành nhiệm vụ hỏi Trợ giảng ảo trên thẻ tuần hiện tại.

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| FC.LTHT.HTG.CB.01 | **Người dùng (Sinh viên):** Tại thẻ tuần đang mở trên màn hình `SCR-LP-02`, nhấp vào một **Câu hỏi gợi ý cho Trợ giảng AI** tại khu vực *Nhiệm vụ 2* (hoặc nhấn nút **Hỏi Trợ giảng AI** từ hộp thoại kết quả kiểm chứng `SCR-LP-03-M1`). | Thao tác |
| FC.LTHT.HTG.CB.02 | **Hệ thống:** Kiểm tra điều kiện kho tri thức bài giảng của lớp học phần đã có ít nhất 01 tài liệu ở trạng thái *Đã sẵn sàng* và kiểm tra hạn mức câu hỏi trong ngày của sinh viên tại phân hệ Trợ giảng ảo (`MD.TGAR` - tối đa `50` câu/môn/ngày). | Tự động |
| FC.LTHT.HTG.CB.03 | **Hệ thống:** Mở ngăn kéo trượt **Drawer Trợ giảng AI môn học** (`SCR-LP-02-D1`) ở bên phải màn hình `SCR-LP-02`, tự động khởi tạo (hoặc nối tiếp) phiên trò chuyện gắn với chủ đề tuần hiện tại, ghim thẻ ngữ cảnh `Chủ đề: {Tên chủ đề} • Tài liệu: {Tên tệp PDF} (Trang X–Y)` và điền sẵn nội dung câu hỏi gợi ý vào ô nhập tin nhắn. | Tự động |
| FC.LTHT.HTG.CB.04 | **Người dùng (Sinh viên):** Bấm nút **Gửi** để gửi câu hỏi gợi ý đã điền sẵn (hoặc chỉnh sửa/nhập câu hỏi làm rõ khái niệm trong phạm vi chủ đề tuần từ `5` đến `1.000` ký tự rồi bấm **Gửi**). | Thao tác |
| FC.LTHT.HTG.CB.05 | **Hệ thống:** Truyền câu hỏi cùng ngữ cảnh khoảng trang bài giảng của tuần hiện tại sang dịch vụ Trợ giảng ảo (`MD.TGAR`), truy xuất đoạn văn bản học liệu tương ứng và hiển thị câu trả lời truyền theo thời gian thực kèm thẻ trích dẫn `[Tên tài liệu, trang X]` và danh sách 2–3 câu hỏi gợi ý đào sâu tiếp theo. | Tự động |
| FC.LTHT.HTG.CB.06 | **Hệ thống:** Ghi nhận sinh viên đã thực hiện nhiệm vụ tương tác với Trợ giảng ảo tại tuần học hiện tại và trừ `01` lượt vào hạn mức hỏi đáp trong ngày (`50` lượt/môn/ngày của `MD.TGAR`). | Tự động |
| FC.LTHT.HTG.CB.07 | **Người dùng (Sinh viên):** Đọc lời giải thích, có thể bấm hỏi tiếp các câu hỏi gợi ý hoặc nhấn nút **Đóng ngăn kéo (`×`)** để quay lại dòng thời gian lộ trình `SCR-LP-02` tại đúng vị trí tuần đang học. | Thao tác |

---

## 4. Bước thay thế (Alternate Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.LTHT.HTG.TD.01 | **Sinh viên bấm vào thẻ trích dẫn số trang ngay trong ngăn kéo Trợ giảng ảo:** Tại `CB.05`, khi câu trả lời hiển thị thẻ trích dẫn `[Tên tài liệu, trang X]`, **Sinh viên** nhấp vào thẻ trích dẫn → **Hệ thống** mở khung trình xem PDF nhảy trực tiếp đến đúng trang `X` để sinh viên đối chiếu văn bản gốc mà không làm mất lịch sử hội thoại trong ngăn kéo. | Tương tác | CB.05 | CB.07 |
| FC.LTHT.HTG.TD.02 | **Sinh viên hỏi bài tập hoặc sao chép câu hỏi từ bài kiểm chứng năng lực:** Tại `CB.04`, nếu sinh viên dán nội dung câu hỏi trắc nghiệm từ bài kiểm chứng năng lực (`FC.LTHT.KCN`) hoặc yêu cầu giải hộ bài tập → **Hệ thống** tự động kích hoạt chế độ **Gợi ý tư duy Socratic** (theo quy tắc `BR-05` của `MD.TGAR`), chỉ nhắc lại định nghĩa/nguyên lý trong trang slide cần đọc và đặt câu hỏi dẫn dắt chứ tuyệt đối không chỉ ra đáp án đúng `A/B/C/D`. | Tự động | CB.04 | CB.05 |
| FC.LTHT.HTG.TD.03 | **Sinh viên bấm Dừng phản hồi giữa chừng:** Tại `CB.05`, khi phản hồi đang truyền nội dung theo thời gian thực, **Sinh viên** nhấn nút **Dừng phản hồi** → **Hệ thống** ngắt tiến trình sinh văn bản ngay lập tức, lưu lại phần nội dung đã hiển thị kèm nhãn *Đã dừng giữa chừng* và chuyển sang `CB.06` (vẫn tính `01` lượt hỏi hợp lệ và ghi nhận đã tương tác vì câu trả lời đã bắt đầu truyền nội dung). | Thao tác | CB.05 | CB.06 |

---

## 5. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.LTHT.HTG.NL.01 | **Sinh viên đã hết hạn mức 50 câu hỏi/môn/ngày (`E-TR-02`):** Tại `CB.02` hoặc `CB.04`, nếu sinh viên đã sử dụng hết `50/50` lượt hỏi Trợ giảng ảo của môn học đó trong ngày → **Hệ thống** vẫn mở ngăn kéo để sinh viên xem lại lịch sử các câu đã hỏi trước đó của chủ đề, nhưng khóa ô nhập câu hỏi mới kèm thông báo `E-TR-02`: *"Bạn đã sử dụng hết 50 lượt hỏi trong ngày hôm nay. Hạn mức sẽ được làm mới vào lúc 00:00 ngày mai."* kèm đồng hồ đếm ngược (Sinh viên vẫn được phép làm bài kiểm chứng năng lực bình thường). | Tự động | CB.02 / CB.04 | Kết thúc (Giữ ngăn kéo ở chế độ chỉ xem) |
| FC.LTHT.HTG.NL.02 | **Độ dài câu hỏi tự nhập không hợp lệ (`E-TR-01`):** Tại `CB.04`, nếu sinh viên xóa câu hỏi gợi ý và tự gõ câu hỏi mới ngắn hơn `5` ký tự hoặc vượt quá `1.000` ký tự → **Hệ thống** chặn gửi và hiển thị cảnh báo ngay dưới ô nhập: nếu `< 5` ký tự thì khóa nút gửi kèm nhắc *"Câu hỏi quá ngắn (tối thiểu 5 ký tự). Vui lòng nhập đầy đủ nội dung câu hỏi."*; nếu `> 1.000` ký tự thì báo đỏ `E-TR-01`: *"Câu hỏi của bạn quá dài (tối đa 1.000 ký tự). Vui lòng rút gọn ý chính để trợ giảng hỗ trợ tốt nhất."* | Tự động | CB.04 | CB.04 (Giữ nguyên `SCR-LP-02-D1`) |
| FC.LTHT.HTG.NL.03 | **Câu hỏi tự nhập nằm ngoài phạm vi tài liệu môn học (`E-TR-03`):** Tại `CB.05`, nếu sinh viên tự nhập một câu hỏi được hệ thống xác định nằm ngoài phạm vi tài liệu bài giảng của lớp học phần (theo quy tắc kiểm soát phạm vi học liệu của `MD.TGAR`) → **Hệ thống** hiển thị thông điệp từ chối chuẩn `E-TR-03`: *"Câu hỏi này nằm ngoài tài liệu của lớp nên mình không thể trả lời chắc chắn. Bạn vui lòng tham khảo thêm tài liệu môn học hoặc thảo luận cùng giảng viên nhé!"* và **hoàn trả lại 01 lượt hỏi** trong ngày. | Tự động | CB.05 | CB.07 |
| FC.LTHT.HTG.NL.04 | **Phản hồi quá thời gian chờ 30 giây (`E-TR-05`):** Tại `CB.05`, nếu kết nối đến dịch vụ AI bị gián đoạn hoặc quá `30 giây` không hoàn tất phản hồi → **Hệ thống** ngắt kết nối, **hoàn trả lại 01 lượt hỏi** trong ngày và hiển thị thông báo lỗi `E-TR-05`: *"Hệ thống phản hồi chậm do quá tải mạng. Vui lòng bấm 'Thử lại' hoặc đổi câu hỏi khác."* kèm nút **Thử lại** ngay tại khung hội thoại. | Tự động | CB.05 | CB.04 (Giữ nguyên `SCR-LP-02-D1`) |
| FC.LTHT.HTG.NL.05 | **Kho tri thức tài liệu của lớp học phần chưa sẵn sàng:** Tại `CB.02`, nếu toàn bộ tài liệu bài giảng của lớp đang trong quá trình cập nhật chỉ mục hoặc đã bị giảng viên gỡ bỏ (chưa có tài liệu nào ở trạng thái *Đã sẵn sàng*) → **Hệ thống** tạm khóa ô nhập câu hỏi trong ngăn kéo và hiển thị thông báo nhắc sinh viên chờ giảng viên cập nhật học liệu (theo `BR-01` của `MD.TGAR`). | Tự động | CB.02 | Kết thúc (Giữ ngăn kéo ở chế độ thông báo) |

---

## 6. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ---------------- | -------- |
| 1 | BR.HTG.01 | **Gắn sẵn ngữ cảnh chủ đề và khoảng trang của tuần học (Tham chiếu `AC.13` của `MD.LTHT`):** Khi mở ngăn kéo Trợ giảng ảo từ một tuần trên lộ trình (`SCR-LP-02` hoặc `SCR-LP-03-M1`), hệ thống bắt buộc truyền kèm tên chủ đề tuần và khoảng trang tài liệu chỉ định (`Trang X – Y`) làm ngữ cảnh ưu tiên để câu trả lời bám sát đúng phần kiến thức sinh viên đang cần bù đắp. | Hệ thống |
| 2 | BR.HTG.02 | **Không giải hộ câu hỏi bài kiểm chứng năng lực (Tham chiếu `BR-05` của `MD.TGAR`):** Trợ giảng ảo trong ngăn kéo lộ trình chỉ giải thích khái niệm lý thuyết hoặc dẫn dắt tư duy theo phương pháp vấn đáp *Socratic*; tuyệt đối không đưa trực tiếp đáp án đúng (`A`, `B`, `C`, `D`) của các câu hỏi thuộc bài kiểm tra kiểm chứng năng lực (`FC.LTHT.KCN`). | Hệ thống |
| 3 | BR.HTG.03 | **Chia sẻ chung chính sách hạn mức và trích dẫn với `MD.TGAR` (Tham chiếu `BR-03`, `BR-06`, `BR-08` của `MD.TGAR`):** Mọi câu trả lời trong phạm vi học liệu phải kèm thẻ trích dẫn `[Tên tài liệu, trang X]`. Mỗi lượt hỏi hợp lệ trong phạm vi giáo trình từ ngăn kéo lộ trình (kể cả khi sinh viên bấm *Dừng phản hồi* sau khi nội dung đã bắt đầu hiển thị) được tính `01` lượt vào hạn mức chung `50 câu/sinh viên/môn/ngày`; trường hợp câu hỏi ngoài phạm vi (`E-TR-03`) hoặc lỗi quá hạn 30 giây (`E-TR-05`) được hoàn trả lại `01` lượt hỏi. | Hệ thống |

---

## 7. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `FC.LTHT.HTG.XX` với `XX` = STT (2 chữ số). Màn hình áp dụng: `SCR-LP-02-D1` (*Drawer Trợ giảng AI môn học trượt bên phải màn hình `SCR-LP-02`*).

### 7.1. Khối Ngăn kéo Trợ giảng ảo theo ngữ cảnh tuần (Contextual AI Tutor Drawer)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 1 | FC.LTHT.HTG.01 | Tiêu đề ngăn kéo & Thẻ ngữ cảnh tuần | Drawer Header & Context Pill | nvarchar | 250 | Tự động điền theo tuần đang chọn | Y | Y | N | Hiển thị: *"Trợ giảng AI • {Tên chủ đề tuần}"* và nhãn ngữ cảnh: *"Đang bám sát: {Tên tệp PDF} (Trang X–Y)"* | |
| 2 | FC.LTHT.HTG.02 | Bộ đếm lượt hỏi còn lại trong ngày | Badge | varchar | 30 | Định dạng: `Còn {K}/50 câu hôm nay` | Y | Y | N | Đồng bộ thời gian thực với bộ đếm hạn mức ngày của sinh viên trong môn học tại `MD.TGAR` (kèm đồng hồ đếm ngược đến `00:00` khi `K = 0`) | |
| 3 | FC.LTHT.HTG.03 | Danh sách câu hỏi định hướng của tuần | Prompt Chips | nvarchar | 300 | Hiển thị 2–3 câu hỏi gợi ý do lộ trình sinh ra | Y | N | N | Nhấp vào một thẻ câu hỏi gợi ý để điền thẳng hoặc gửi ngay vào khung hội thoại | |
| 4 | FC.LTHT.HTG.04 | Khung luồng hội thoại & Huy hiệu sư phạm | Chat Stream Container | N/A | N/A | Hiển thị lịch sử hỏi đáp của chủ đề | Y | Y | N | Hiển thị tin nhắn của sinh viên, phản hồi truyền theo thời gian thực của AI kèm huy hiệu `[Giải thích lý thuyết]` hoặc `[Gợi ý tư duy Socratic]` và thông báo ngoài phạm vi `E-TR-03` | |
| 5 | FC.LTHT.HTG.05 | Thẻ trích dẫn trang tài liệu | Interactive Citation Chip | varchar | 150 | Định dạng: `[Tên tài liệu, trang X]` | Y | N | N | Đính kèm cuối câu trả lời của AI; nhấp vào để mở trình xem PDF tại đúng trang `X` | |
| 6 | FC.LTHT.HTG.06 | Khung cảnh báo lỗi phản hồi chậm (`E-TR-05`) & Nút Thử lại | Error Bubble & Button | nvarchar | 400 | Hiển thị khi quá thời gian chờ `30 giây` | N | Y | N | Hiển thị thông báo `E-TR-05` kèm nút **Thử lại** để gửi lại câu hỏi vừa bị gián đoạn mà không mất thêm lượt | Kích hoạt tại `NL.04` |
| 7 | FC.LTHT.HTG.07 | Ô nhập câu hỏi & Cảnh báo hạn mức (`E-TR-01`, `E-TR-02`) | Textarea | nvarchar | 1000 | Tự động điền sẵn câu hỏi gợi ý; khóa khi `K = 0` (`E-TR-02`) | Y | N | N | Cho phép nhập từ `5` đến `1.000` ký tự (kèm bộ đếm `N/1000`). Ngoài khoảng này khóa nút gửi và báo lỗi `E-TR-01` | |
| 8 | FC.LTHT.HTG.08 | Gửi / Dừng phản hồi | Button | N/A | N/A | Nút Gửi (chuyển thành nút Dừng khi đang truyền phản hồi) | N | N | N | Nhấn để gửi câu hỏi hoặc nhấn dừng ngay lập tức khi AI đang truyền phản hồi (`TD.03`) | |
| 9 | FC.LTHT.HTG.09 | Đóng ngăn kéo (`×`) | Icon Button | N/A | N/A | Góc trên bên phải của Drawer | N | N | N | Nhấn hoặc bấm ra ngoài vùng mờ để đóng ngăn kéo `SCR-LP-02-D1`, giữ nguyên vị trí cuộn trên `SCR-LP-02` | |

---

## 8. Giao diện

- **Màn hình tương ứng trên User Flow:** `SCR-LP-02-D1` (*Drawer Trợ giảng AI môn học*) trượt từ cạnh phải trên màn hình `SCR-LP-02` trong [docs/ai-learning-path/srs/ai-learning-path-userflow.md](../ai-learning-path-userflow.md).
- **Thiết bị hỗ trợ:** Ngăn kéo trượt bên phải trên Desktop/Tablet (`width: 420px–480px`) và ngăn kéo toàn màn hình (*Bottom/Full Sheet*) trên Mobile (`375px`).

---

## 9. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | -------------- | --------------- | ----- |
| MD.LTHT | Bước 3 | Thao tác | Sinh viên đang xem nhiệm vụ của tuần học đang mở trên `SCR-LP-02` (hoặc hộp thoại `SCR-LP-03-M1`); lớp học phần đã có tài liệu bài giảng sẵn sàng trong kho tri thức. | Sinh viên được giải đáp khái niệm có trích dẫn trang tài liệu ngay trên ngăn kéo `SCR-LP-02-D1` và nhiệm vụ hỏi Trợ giảng ảo của tuần được đánh dấu đã thực hiện. | Bấm câu hỏi gợi ý trên thẻ tuần để mở ngăn kéo Trợ giảng ảo với câu hỏi và ngữ cảnh trang tài liệu được điền sẵn. |
