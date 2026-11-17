---
type: fc-function
module: LTHT
fc_code: FC.LTHT.TCB
feature: ai-learning-path
status: draft
updated: 2026-11-15
links:
  - docs/ai-learning-path/srs/MD.LTHT.md
  - docs/ai-learning-path/srs/ai-learning-path-userflow.md
  - docs/ai-learning-path/ai-learning-path-brd.md
---

# FC.LTHT.TCB - Lộ trình học tập cá nhân hóa - Tái cân bằng lộ trình thích ứng

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------ | -------------- | -------- |
| 1 | 2026-11-15 | @pxt | Khởi tạo tài liệu đặc tả chức năng Tái cân bằng lộ trình thích ứng |
| 2 | 2026-11-15 | @senior-ba, @qa-reviewer, @tech-reviewer | Rà soát & cập nhật theo kết quả phản biện: bổ sung kiểm tra không có phiên làm bài kiểm chứng đang mở khi tái cân bằng, xử lý trường hợp lộ trình đã chạm trần 16 tuần tại `TD.01`, bổ sung `TD.03`, `NL.03`, `BR.TCB.04` và thành phần thông báo lỗi `E-LP-04` |

---

## 2. Định nghĩa

Chức năng **Tái cân bằng lộ trình thích ứng** (`FC.LTHT.TCB`) cho phép **Sinh viên** chủ động yêu cầu hệ thống phân bổ lại lịch học và thời lượng của các tuần/chủ đề chưa hoàn thành khi sinh viên bị chậm tiến độ thực tế so với hạn hoàn thành tuần hoặc khi giảng viên cập nhật thêm bài giảng mới vào môn học giữa kỳ, mà **không bị trừ** vào hạn mức 3 lần khởi tạo lộ trình mới trong học kỳ.

Khi hệ thống phát hiện lộ trình hiện hành của sinh viên có tuần học đang mở đã quá hạn hoàn thành hoặc môn học vừa có tài liệu bài giảng mới được tải lên, màn hình `SCR-LP-02` sẽ hiển thị thanh gợi ý **Tái cân bằng lộ trình**. Khi sinh viên nhấn nút **Tái cân bằng lộ trình**, dịch vụ AI chạy ngầm sẽ giữ nguyên toàn bộ các tuần đã đạt trạng thái *Hoàn thành*, giữ nguyên trạng thái *Cần ôn tập lại* cùng bộ đếm số lần trượt liên tiếp của tuần đang học dở, đồng thời tính toán phân bổ lại các chủ đề chưa hoàn thành (và bổ sung tài liệu mới nếu có) vào quỹ thời gian các tuần còn lại của lộ trình. Sau khi tái cân bằng thành công, thanh gợi ý tự động ẩn đi, lộ trình được cập nhật lịch mới tại chỗ và số lượt tạo mới còn lại trong học kỳ (`X/3`) được giữ nguyên không đổi.

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| FC.LTHT.TCB.CB.01 | **Hệ thống:** Khi sinh viên mở màn hình `SCR-LP-02`, hệ thống kiểm tra điều kiện kích hoạt tái cân bằng trên lộ trình đang thực hiện: (1) Thời điểm hiện tại đã vượt quá hạn hoàn thành của tuần học đang mở mà tuần đó chưa đạt trạng thái *Hoàn thành*; hoặc (2) Học phần có tài liệu bài giảng mới được giảng viên tải lên/cập nhật sau thời điểm lộ trình được sinh hoặc tái cân bằng lần gần nhất. | Tự động |
| FC.LTHT.TCB.CB.02 | **Hệ thống:** Hiển thị thanh thông báo gợi ý (**Banner Tái cân bằng lộ trình**) trên đầu màn hình `SCR-LP-02` nêu rõ lý do (chậm tiến độ hoặc giáo trình có bài giảng mới) kèm nút **Tái cân bằng lộ trình (Không trừ lượt tạo mới)**. | Tự động |
| FC.LTHT.TCB.CB.03 | **Người dùng (Sinh viên):** Nhấn nút **Tái cân bằng lộ trình** trên thanh thông báo gợi ý. | Thao tác |
| FC.LTHT.TCB.CB.04 | **Hệ thống:** Kiểm tra quỹ thời gian số tuần còn lại của lộ trình hiện hành (vẫn còn ít nhất 01 tuần trong thời hạn mục tiêu ban đầu hoặc sau khi gia hạn), kiểm tra sinh viên không có phiên làm bài kiểm chứng năng lực nào đang ở trạng thái *Đang làm bài* và không có tác vụ xử lý lộ trình nào khác đang chạy ngầm. | Tự động |
| FC.LTHT.TCB.CB.05 | **Hệ thống:** Khóa nút **Tái cân bằng lộ trình** cùng các nút hành động xung đột (*Làm bài kiểm chứng*, *Tạo lại lộ trình mới*), hiển thị trạng thái đang điều chỉnh lộ trình chạy ngầm (`~15 giây`) và đẩy yêu cầu tái cân bằng vào hàng đợi xử lý ngầm. | Tự động |
| FC.LTHT.TCB.CB.06 | **Hệ thống (Dịch vụ AI chạy ngầm):** Khóa cứng kết quả của các chủ đề đã *Hoàn thành*, bảo toàn nguyên trạng thái *Cần ôn tập lại* cùng số lần trượt liên tiếp hiện có của chủ đề đang học dở, cập nhật chỉ dẫn trang bài giảng mới (nếu có) và phân bổ lại khối lượng các chủ đề chưa hoàn thành vào quỹ thời gian các tuần còn lại. | Tự động |
| FC.LTHT.TCB.CB.07 | **Hệ thống:** Cập nhật lịch biểu mới của các tuần chưa hoàn thành vào lộ trình hiện hành trong một giao dịch nguyên tử, giữ nguyên số hiệu phiên bản hiện tại (`v1`/`v2`/`v3`) và **giữ nguyên số lượt tạo mới còn lại trong học kỳ (`X/3`)**. | Tự động |
| FC.LTHT.TCB.CB.08 | **Hệ thống:** Tự động ẩn thanh thông báo gợi ý tái cân bằng, làm mới dòng thời gian trên màn hình `SCR-LP-02` và hiển thị thông báo (*Toast*): *"Lộ trình đã được điều chỉnh thành công theo tiến độ thực tế của bạn."* | Tự động |

---

## 4. Bước thay thế (Alternate Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.LTHT.TCB.TD.01 | **Tổng số tuần mục tiêu ban đầu đã hết hạn hoàn toàn nhưng vẫn còn chủ đề chưa xong:** Tại `CB.04`, nếu thời điểm hiện tại đã vượt qua hạn kết thúc của tuần cuối cùng trong lộ trình ban đầu mà sinh viên vẫn còn chủ đề chưa hoàn thành → (a) Nếu tổng số tuần hiện tại của lộ trình `< 16` tuần: **Hệ thống** hiển thị hộp thoại yêu cầu sinh viên chọn **Gia hạn thêm số tuần** (từ `1` đến `16 - Số tuần hiện tại` theo trần `16` tuần của `BR-09` thuộc `MD.LTHT`; nếu nhập ngoài khoảng thì báo lỗi `E-LP-02`) trước khi chuyển sang `CB.05`; (b) Nếu tổng số tuần của lộ trình đã chạm kịch trần `16` tuần: **Hệ thống** không hiển thị ô gia hạn thêm tuần mà thông báo gom toàn bộ các chủ đề chưa hoàn thành vào 01 tuần ôn tập tổng hợp cuối kỳ kèm cảnh báo tăng thời lượng tự học trước khi chuyển sang `CB.05`. | Tương tác | CB.04 | CB.05 |
| FC.LTHT.TCB.TD.02 | **Sinh viên tạm thời bỏ qua thanh gợi ý Tái cân bằng:** Tại `CB.02`, nếu sinh viên chưa muốn tái cân bằng ngay (ví dụ: muốn làm nốt bài kiểm chứng năng lực của tuần đang trễ hạn ngay lập tức) → Sinh viên tiếp tục học và làm bài kiểm chứng bình thường; nếu sinh viên vượt qua bài kiểm chứng của tuần trễ hạn đó và bắt kịp tiến độ, thanh gợi ý tái cân bằng sẽ tự động ẩn đi mà không cần bấm tái cân bằng. | Tự động | CB.02 | Kết thúc |
| FC.LTHT.TCB.TD.03 | **Sinh viên rời màn hình trong khi tác vụ tái cân bằng đang chạy ngầm:** Tại `CB.05` – `CB.06`, nếu sinh viên đóng trình duyệt hoặc chuyển sang màn hình khác → Tác vụ tái cân bằng vẫn tiếp tục chạy ngầm đến khi hoàn tất tại `CB.07`; ngay khi sinh viên quay lại màn hình `SCR-LP-02`, lộ trình đã được cập nhật lịch biểu mới. | Tự động | CB.05 | CB.08 |

---

## 5. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.LTHT.TCB.NL.01 | **Dịch vụ AI gián đoạn sau 3 lần tự động thử lại khi tái cân bằng (`E-LP-04`):** Tại `CB.06`, nếu tác vụ tái cân bằng lộ trình bị quá thời gian phản hồi 15 giây hoặc lỗi kết nối sau cả 3 lần hệ thống tự động thử lại → **Hệ thống** giữ nguyên cấu trúc lộ trình hiện hành (không làm mất hay sai lệch bất kỳ dữ liệu tiến độ nào), hiển thị thông báo lỗi `E-LP-04`: *"Hệ thống chưa thể thiết lập lộ trình lúc này do đường truyền AI gián đoạn. Vui lòng bấm Thử lại."* kèm nút **Thử lại** ngay trên thanh thông báo. | Tự động | CB.06 | Giữ nguyên `SCR-LP-02` (Chờ bấm Thử lại → `CB.05`) |
| FC.LTHT.TCB.NL.02 | **Đang có tác vụ tái cân bằng hoặc đang làm bài kiểm chứng dở:** Tại `CB.03` – `CB.04`, nếu sinh viên bấm lặp lại ở tab thứ hai khi tác vụ tái cân bằng đang chạy hoặc đang có phiên làm bài kiểm chứng năng lực chưa nộp → **Hệ thống** chặn gửi yêu cầu trùng lặp và hiển thị trạng thái đang xử lý (hoặc nhắc hoàn tất bài kiểm chứng đang làm dở trước khi tái cân bằng). | Tự động | CB.03 | CB.05 |
| FC.LTHT.TCB.NL.03 | **Sinh viên nhấn Hủy bỏ trên hộp thoại gia hạn tuần (`TD.01`):** Tại `TD.01`, nếu sinh viên nhấn nút **Hủy bỏ** trên hộp thoại gia hạn thêm số tuần → **Hệ thống** đóng hộp thoại, không đẩy tác vụ tái cân bằng vào hàng đợi và giữ nguyên màn hình `SCR-LP-02`. | Thao tác | TD.01 | Giữ nguyên `SCR-LP-02` |

---

## 6. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ---------------- | -------- |
| 1 | BR.TCB.01 | **Không trừ hạn mức 3 lần khởi tạo trong học kỳ (Tham chiếu `BR-09` của `MD.LTHT`):** Thao tác *Tái cân bằng lộ trình* là sự điều chỉnh thích ứng trên chính phiên bản lộ trình đang chạy (`v1`, `v2` hoặc `v3`), do đó hoàn toàn miễn phí lượt hạn mức và tuyệt đối không làm giảm bộ đếm `X/3` lượt khởi tạo mới trong học kỳ của sinh viên. | Hệ thống |
| 2 | BR.TCB.02 | **Bảo toàn tuyệt đối kết quả đã đạt và bộ đếm trượt liên tiếp (Tham chiếu `BR-09` của `MD.LTHT`):** Khi tái cân bằng, hệ thống bắt buộc giữ nguyên các chủ đề đã ở trạng thái *Hoàn thành* (kèm điểm số và lịch sử bài làm); đối với chủ đề đang học dở ở trạng thái *Cần ôn tập lại*, hệ thống bắt buộc giữ nguyên trạng thái *Cần ôn tập lại*, giữ nguyên bộ đếm số lần trượt liên tiếp hiện có và cờ *Cần trợ giúp* (nếu đã gắn), không cho phép dùng nút tái cân bằng để xóa lịch sử trượt kiểm chứng. | Hệ thống |
| 3 | BR.TCB.03 | **Tôn trọng quyền chủ động của sinh viên khi giáo trình cập nhật (Tham chiếu `BR-10` của `MD.LTHT`):** Khi giảng viên tải thêm tài liệu bài giảng mới giữa kỳ, hệ thống không tự ý chạy ngầm sửa đè làm xáo trộn lịch học hiện tại của sinh viên mà chỉ hiển thị thanh thông báo gợi ý để sinh viên chủ động bấm *Tái cân bằng lộ trình* khi sẵn sàng. | Hệ thống / Sinh viên |
| 4 | BR.TCB.04 | **Kiểm soát tác vụ đồng thời và cơ chế tự động thử lại (Tham chiếu `BR-04` của `MD.LTHT`):** Mỗi sinh viên chỉ được có tối đa `01` tác vụ xử lý lộ trình chạy ngầm tại một thời điểm trên mỗi môn học. Nếu dịch vụ AI phản hồi quá 15 giây hoặc gián đoạn kết nối, hệ thống tự động thử lại tối đa `3` lần với thời gian chờ tăng dần trước khi trả về mã lỗi `E-LP-04` và bảo toàn nguyên trạng lộ trình hiện tại. | Hệ thống |

---

## 7. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `FC.LTHT.TCB.XX` với `XX` = STT (2 chữ số). Màn hình áp dụng: Khu vực thanh thông báo và điều khiển tái cân bằng trên `SCR-LP-02`.

### 7.1. Khối Thanh gợi ý & Điều khiển Tái cân bằng lộ trình (Adaptive Rebalance Banner & Dialog)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 1 | FC.LTHT.TCB.01 | Khung thông báo gợi ý Tái cân bằng | Alert Banner | nvarchar | 400 | Ẩn mặc định; hiện khi trễ hạn tuần hoặc có bài giảng mới | N | Y | N | Hiển thị thông điệp: *"Phát hiện tiến độ thực tế đang chậm hơn kế hoạch (hoặc Giáo trình môn học vừa có cập nhật mới). Bạn có muốn AI tái cân bằng lại lịch học các tuần còn lại không? (Không trừ lượt tạo mới)"* | Tự ẩn sau khi tái cân bằng xong |
| 2 | FC.LTHT.TCB.02 | Tái cân bằng lộ trình | Button | N/A | N/A | Primary/Outline Button trên Banner `FC.LTHT.TCB.01` | N | N | N | Nhấn để kích hoạt luồng phân bổ lại các chủ đề chưa hoàn thành vào thời gian còn lại | Kích hoạt `CB.03` |
| 3 | FC.LTHT.TCB.03 | Hộp thoại gia hạn thêm số tuần (khi hết hạn tổng) | Popover / Modal Number Input | int | 2 | Chỉ hiện khi tổng số tuần ban đầu đã trôi qua hết và `< 16` tuần (`TD.01`) | Y (khi mở) | N | N | Cho phép chọn số tuần gia hạn thêm (`1` đến `16 - Số tuần hiện tại`) kèm nút *Xác nhận* và *Hủy bỏ*; nếu đã chạm trần `16` tuần thì hiển thị thông báo gom vào 1 tuần ôn tập tổng hợp | Tuân thủ `BR-09` |
| 4 | FC.LTHT.TCB.04 | Trạng thái đang tái cân bằng | Inline Spinner / Progress | nvarchar | 150 | Hiển thị khi tác vụ đang chạy ngầm (`~15s`) | N | Y | N | Khóa nút bấm và hiển thị *"Đang điều chỉnh lại lộ trình thích ứng..."* | |
| 5 | FC.LTHT.TCB.05 | Thông báo hoàn tất tái cân bằng | Toast Notification | nvarchar | 200 | Tự động đóng sau 5 giây | N | Y | N | Hiển thị: *"Lộ trình đã được điều chỉnh thành công theo tiến độ thực tế của bạn."* | |
| 6 | FC.LTHT.TCB.06 | Khung thông báo lỗi gián đoạn AI (`E-LP-04`) | Error Banner | nvarchar | 300 | Chỉ hiện khi tái cân bằng thất bại sau 3 lần tự động thử lại (`NL.01`) | N | Y | N | Hiển thị: *"Hệ thống chưa thể thiết lập lộ trình lúc này do đường truyền AI gián đoạn. Vui lòng bấm Thử lại."* | Đi kèm `NL.01` |
| 7 | FC.LTHT.TCB.07 | Thử lại | Button | N/A | N/A | Đi kèm trên khung thông báo lỗi `FC.LTHT.TCB.06` | N | N | N | Nhấn để đẩy lại yêu cầu tái cân bằng vào hàng đợi xử lý (`CB.05`) | |

---

## 8. Giao diện

- **Màn hình tương ứng trên User Flow:** Khu vực thanh thông báo gợi ý tái cân bằng lộ trình trên màn hình `SCR-LP-02` (*Bảng điều khiển Lộ trình học tập theo tuần*) trong [docs/ai-learning-path/srs/ai-learning-path-userflow.md](../ai-learning-path-userflow.md).
- **Bản mẫu giao diện (HTML Preview):** Nút `Tái cân bằng lộ trình` tại Goal Banner trên tab `3. SCR-LP-02: Roadmap Tuần`.
- **Thiết bị hỗ trợ:** Giao diện đáp ứng (*Responsive*) trên Desktop, Tablet và Mobile.

---

## 9. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | -------------- | --------------- | ----- |
| MD.LTHT | Bước 6 | Thao tác / Tự động | Lộ trình đang ở trạng thái *Đang thực hiện* và hệ thống phát hiện tuần học đang mở bị trễ hạn hoặc học phần có bài giảng mới. | Các chủ đề đã *Hoàn thành* và trạng thái/số lần trượt của chủ đề *Cần ôn tập lại* được giữ nguyên; các chủ đề còn lại được phân bổ lại lịch học; không trừ lượt hạn mức `X/3`; thanh gợi ý tự động ẩn đi. | Sinh viên bấm tái cân bằng lộ trình thích ứng từ thanh gợi ý trên màn hình `SCR-LP-02`. |
