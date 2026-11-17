---
type: fc-function
module: LTHT
fc_code: FC.LTHT.TLL
feature: ai-learning-path
status: draft
updated: 2026-11-15
links:
  - docs/ai-learning-path/srs/MD.LTHT.md
  - docs/ai-learning-path/srs/ai-learning-path-userflow.md
  - docs/ai-learning-path/ai-learning-path-brd.md
---

# FC.LTHT.TLL - Lộ trình học tập cá nhân hóa - Tạo lại lộ trình mới và xem lịch sử lưu trữ

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------ | -------------- | -------- |
| 1 | 2026-11-15 | @pxt | Khởi tạo tài liệu đặc tả chức năng Tạo lại lộ trình mới và xem lịch sử lưu trữ |
| 2 | 2026-11-15 | @senior-ba, @qa-reviewer, @tech-reviewer | Rà soát & cập nhật theo kết quả phản biện: bổ sung hủy phiên kiểm chứng dở và đồng bộ lại cờ Cần trợ giúp khi lưu trữ lộ trình cũ tại `CB.06`, làm rõ thao tác độc lập `CB.07`–`CB.08`, thống nhất mã màn hình `SCR-LP-05` và câu thông báo `FC.LTHT.TLL.01` |

---

## 2. Định nghĩa

Chức năng **Tạo lại lộ trình mới và xem lịch sử lưu trữ** (`FC.LTHT.TLL`) cho phép **Sinh viên** chủ động khởi tạo lại một lộ trình học tập mới từ đầu (khi muốn thay đổi căn bản mục tiêu điểm số, tổng số tuần hoặc quỹ giờ học mỗi tuần) trong phạm vi hạn mức 3 lần/môn/học kỳ, đồng thời cho phép tra cứu lại các phiên bản lộ trình cũ (`v1`, `v2`) đã được chuyển sang trạng thái *Đã lưu trữ* (*Archived*) ở chế độ chỉ xem.

Khi sinh viên nhấn nút **Tạo lại lộ trình mới** trên màn hình `SCR-LP-02`, hệ thống mở hộp thoại xác nhận (`SCR-LP-02-M1`) cảnh báo rõ việc lộ trình hiện tại sẽ được đưa vào lưu trữ và số lượt tạo còn lại trong học kỳ (`X/3`). Nếu sinh viên xác nhận đồng ý, hệ thống mở màn hình thiết lập mục tiêu (`SCR-LP-01` thuộc `FC.LTHT.TMT`); **chỉ sau khi lộ trình mới (`v2` hoặc `v3`) được dịch vụ AI sinh thành công**, hệ thống mới chuyển lộ trình cũ sang trạng thái *Đã lưu trữ* và trừ `01` lượt hạn mức. Bất kỳ lúc nào trên màn hình `SCR-LP-02`, sinh viên đều có thể nhấn nút **Xem lịch sử lộ trình cũ** để mở ngăn kéo trượt bên phải (`SCR-LP-05`) đối chiếu các bản lộ trình đã lưu trữ trước đó.

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| FC.LTHT.TLL.CB.01 | **Người dùng (Sinh viên):** Tại màn hình Bảng điều khiển lộ trình theo tuần (`SCR-LP-02`), nhấn vào nút **Tạo lại lộ trình mới**. | Thao tác |
| FC.LTHT.TLL.CB.02 | **Hệ thống:** Kiểm tra số lượt khởi tạo lộ trình còn lại của sinh viên trong môn học ở học kỳ hiện tại (`Quota = X/3`, với điều kiện `X > 0`). | Tự động |
| FC.LTHT.TLL.CB.03 | **Hệ thống:** Mở hộp thoại **Xác nhận Tạo lại Lộ trình mới** (`SCR-LP-02-M1`) hiển thị thông điệp cảnh báo: *"Bạn sắp tạo lại toàn bộ lộ trình mới. Lộ trình hiện tại sẽ được lưu trữ vào lịch sử sau khi lộ trình mới tạo thành công. Bạn còn {X}/3 lượt tạo trong học kỳ này. Bạn có chắc chắn muốn tiếp tục?"* | Tự động |
| FC.LTHT.TLL.CB.04 | **Người dùng (Sinh viên):** Nhấn nút **Đồng ý tạo mới** trên hộp thoại `SCR-LP-02-M1`. | Thao tác |
| FC.LTHT.TLL.CB.05 | **Hệ thống:** Đóng hộp thoại xác nhận và điều hướng sinh viên sang biểu mẫu **Thiết lập mục tiêu & Khởi tạo lộ trình** (`SCR-LP-01` - `FC.LTHT.TMT`) ở chế độ tạo phiên bản mới (`v2` hoặc `v3`), trong khi vẫn giữ lộ trình hiện tại ở trạng thái *Đang thực hiện* cho đến khi bản mới sinh xong. | Tự động |
| FC.LTHT.TLL.CB.06 | **Hệ thống:** Sau khi sinh viên nhập mục tiêu mới và dịch vụ AI sinh lộ trình mới thành công (tại `FC.LTHT.TMT.CB.08`), hệ thống thực hiện trong cùng một giao dịch nguyên tử: (1) Chuyển lộ trình cũ sang trạng thái *Đã lưu trữ (Archived)* kèm dấu thời gian lưu trữ; (2) Kích hoạt lộ trình mới (`v2` hoặc `v3`) sang trạng thái *Đang thực hiện*; (3) Giảm số lượt tạo còn lại trong học kỳ từ `X/3` xuống `(X-1)/3`; (4) Hủy các phiên làm bài kiểm chứng đang bỏ dở (nếu có) của lộ trình cũ và đồng bộ lại trạng thái cờ *Cần trợ giúp* của sinh viên trên bảng giám sát giảng viên theo lộ trình mới đang thực hiện. | Tự động |
| FC.LTHT.TLL.CB.07 | **Người dùng (Sinh viên):** *(Thao tác tra cứu độc lập bất kỳ lúc nào trên màn hình `SCR-LP-02`)* Nhấn vào nút **Xem lịch sử lộ trình cũ** để đối chiếu lại các bản lộ trình trước đó. | Thao tác |
| FC.LTHT.TLL.CB.08 | **Hệ thống:** Mở ngăn kéo trượt bên phải **Lịch sử Lộ trình đã lưu trữ** (`SCR-LP-05`), hiển thị danh sách các phiên bản lộ trình đã lưu trữ (`v1`, `v2`) kèm ngày tạo, ngày lưu trữ, điểm mục tiêu, tỷ lệ hoàn thành đạt được trước khi lưu trữ và cho phép bấm xem chi tiết cấu trúc tuần của bản cũ ở chế độ chỉ xem (*Read-only*). | Tự động |

---

## 4. Bước thay thế (Alternate Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.LTHT.TLL.TD.01 | **Sinh viên mở ngăn kéo xem lịch sử lưu trữ khi đang ở phiên bản đầu tiên (`v1`):** Tại `CB.07`, nếu sinh viên mới tạo lộ trình lần đầu tiên (`v1`) và chưa có bản lộ trình nào được lưu trữ → **Hệ thống** mở ngăn kéo `SCR-LP-05` hiển thị trạng thái trống (*Empty State*): *"Bạn đang ở phiên bản lộ trình đầu tiên (v1). Chưa có lộ trình cũ nào trong lịch sử lưu trữ."* | Tự động | CB.07 | Kết thúc (Đóng ngăn kéo) |
| FC.LTHT.TLL.TD.02 | **Sinh viên xem chi tiết từng tuần của một lộ trình đã lưu trữ:** Tại `CB.08`, **Sinh viên** nhấp vào một phiên bản cũ (ví dụ `Phiên bản v1`) trong ngăn kéo → **Hệ thống** mở rộng danh sách các tuần học và điểm số các bài kiểm chứng sinh viên đã làm ở bản `v1` ở chế độ chỉ xem (không cho phép bấm làm bài kiểm chứng hay tái cân bằng trên bản đã lưu trữ). | Tương tác | CB.08 | Kết thúc |

---

## 5. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| FC.LTHT.TLL.NL.01 | **Đã sử dụng hết hạn mức 3 lần khởi tạo trong học kỳ (`E-LP-03`):** Tại `CB.01` hoặc `CB.02`, nếu số lượt khởi tạo lộ trình còn lại của sinh viên trong môn học bằng `0/3` (đã tạo đủ `v1`, `v2`, `v3`) → **Hệ thống** khóa/vô hiệu hóa thao tác tạo mới, hiển thị thông báo `E-LP-03`: *"Bạn đã sử dụng hết số lần tạo lại lộ trình cho môn học này (tối đa 3 lần/kỳ)."* và hướng dẫn sinh viên sử dụng chức năng **Tái cân bằng lộ trình** (`FC.LTHT.TCB`). | Tự động | CB.01 / CB.02 | Giữ nguyên `SCR-LP-02` |
| FC.LTHT.TLL.NL.02 | **Sinh viên nhấn Hủy bỏ trên hộp thoại xác nhận (`SCR-LP-02-M1`):** Tại `CB.03`, nếu **Sinh viên** nhấn nút **Hủy bỏ** (hoặc đóng hộp thoại) → **Hệ thống** đóng hộp thoại `SCR-LP-02-M1`, giữ nguyên lộ trình hiện tại ở trạng thái *Đang thực hiện* và không thay đổi số lượt hạn mức. | Thao tác | CB.03 | Giữ nguyên `SCR-LP-02` |
| FC.LTHT.TLL.NL.03 | **Sinh viên hủy ở màn hình nhập mục tiêu hoặc dịch vụ AI lỗi khi đang tạo bản mới (`E-LP-04`):** Tại `CB.05` – `CB.06`, nếu sinh viên quay lại mà không bấm tạo hoặc dịch vụ AI thất bại sau 3 lần thử lại (`E-LP-04`) → **Hệ thống** bảo toàn nguyên vẹn lộ trình hiện tại ở trạng thái *Đang thực hiện* (không chuyển sang *Đã lưu trữ*) và không trừ lượt hạn mức `X/3` (`BR-11` của `MD.LTHT`). | Tự động / Thao tác | CB.05 / CB.06 | Về lại `SCR-LP-02` |

---

## 6. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ---------------- | -------- |
| 1 | BR.TLL.01 | **Hạn mức tối đa 3 phiên bản lộ trình mỗi môn trong một học kỳ (Tham chiếu `BR-03` của `MD.LTHT`):** Trong một học kỳ, mỗi sinh viên chỉ được khởi tạo tối đa `3` phiên bản lộ trình thành công cho một môn học (`v1` ban đầu và tối đa 2 lần tạo lại `v2`, `v3`). Khi còn `0/3` lượt, hệ thống chặn tạo mới bằng mã lỗi `E-LP-03`. | Hệ thống |
| 2 | BR.TLL.02 | **Nguyên tắc chuyển trạng thái Lưu trữ nguyên tử (Tham chiếu `BR-11` của `MD.LTHT`):** Hệ thống tuyệt đối không chuyển lộ trình hiện tại sang trạng thái *Đã lưu trữ* ngay lúc sinh viên bấm nút *Đồng ý tạo mới* trên hộp thoại xác nhận, mà chỉ thực hiện chuyển lộ trình cũ sang *Đã lưu trữ* và trừ `01` lượt hạn mức **sau khi** phiên bản lộ trình mới đã được dịch vụ AI sinh thành công. | Hệ thống |
| 3 | BR.TLL.03 | **Bảo toàn dữ liệu lịch sử ở chế độ chỉ xem (Tham chiếu `BR-11` của `MD.LTHT`):** Các lộ trình ở trạng thái *Đã lưu trữ (Archived)* không bao giờ bị xóa cứng; sinh viên có thể mở xem lại thông số mục tiêu, cấu trúc tuần và điểm số kiểm chứng đã đạt của các bản `v1`, `v2` ở chế độ chỉ xem (*Read-only*), không được phép khôi phục hay làm bài kiểm chứng trên bản đã lưu trữ. | Hệ thống |

---

## 7. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `FC.LTHT.TLL.XX` với `XX` = STT (2 chữ số). Màn hình áp dụng: Hộp thoại `SCR-LP-02-M1` (*Modal Xác nhận Tạo lại Lộ trình mới*) và Ngăn kéo `SCR-LP-05` (*Drawer Lịch sử Lộ trình đã lưu trữ*).

### 7.1. Khối Hộp thoại Xác nhận Tạo lại Lộ trình mới (`SCR-LP-02-M1`)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 1 | FC.LTHT.TLL.01 | Nội dung cảnh báo lưu trữ & hạn mức | Modal Text | nvarchar | 500 | Hiển thị khi bấm *Tạo lại lộ trình mới* | Y | Y | N | Nội dung: *"Bạn sắp tạo lại toàn bộ lộ trình mới. Lộ trình hiện tại sẽ được lưu trữ vào lịch sử sau khi lộ trình mới tạo thành công. Bạn còn {X}/3 lượt tạo trong học kỳ này. Bạn có chắc chắn muốn tiếp tục?"* (Nếu `X = 0` thì hiện lỗi `E-LP-03`) | Đồng bộ `CB.03` |
| 2 | FC.LTHT.TLL.02 | Đồng ý tạo mới | Button | N/A | N/A | Primary/Warning Button; khóa khi `X = 0` | N | N | N | Nhấn để chuyển sang màn hình nhập mục tiêu mới `SCR-LP-01` | Kích hoạt `CB.04` |
| 3 | FC.LTHT.TLL.03 | Hủy bỏ | Button | N/A | N/A | Secondary Button | N | N | N | Nhấn để đóng hộp thoại và giữ nguyên lộ trình đang chạy | Kích hoạt `NL.02` |

### 7.2. Khối Ngăn kéo Lịch sử Lộ trình đã lưu trữ (`SCR-LP-05`)

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 4 | FC.LTHT.TLL.04 | Danh sách các phiên bản lộ trình đã lưu trữ | Card List / Accordion | nvarchar | 1000 | Sắp xếp theo phiên bản mới nhất lên đầu (`v2`, `v1`) | N | Y | N | Mỗi thẻ hiển thị: Số hiệu phiên bản (`Phiên bản v1`), nhãn `Đã lưu trữ`, Điểm mục tiêu, Thời hạn tuần, Tỷ lệ hoàn thành lúc lưu trữ (`%`) và Thời gian lưu trữ (`DD/MM/YYYY HH:mm`) | Chế độ chỉ xem (*Read-only*) |
| 5 | FC.LTHT.TLL.05 | Chi tiết tuần học của bản lưu trữ | Read-only Accordion | nvarchar | 2000 | Mở rộng khi nhấp vào thẻ phiên bản lưu trữ | N | Y | N | Hiển thị danh sách các tuần học, trạng thái từng tuần và điểm kiểm chứng đã đạt tại thời điểm bản lộ trình đó được lưu trữ | Không có nút làm bài kiểm chứng |
| 6 | FC.LTHT.TLL.06 | Thông báo trống khi chưa có bản lưu trữ | Empty State Box | nvarchar | 300 | Hiển thị khi sinh viên đang ở bản `v1` đầu tiên | N | Y | N | Nội dung: *"Bạn đang ở phiên bản lộ trình đầu tiên (v1). Chưa có lộ trình cũ nào trong lịch sử lưu trữ."* | Kích hoạt tại `TD.01` |
| 7 | FC.LTHT.TLL.07 | Đóng ngăn kéo lịch sử (`×`) | Icon Button | N/A | N/A | Góc trên bên phải của Drawer | N | N | N | Nhấn để đóng ngăn kéo và quay lại màn hình `SCR-LP-02` | |

---

## 8. Giao diện

- **Màn hình tương ứng trên User Flow:** `SCR-LP-02-M1` (*Modal Xác nhận Tạo lại Lộ trình mới*) và `SCR-LP-05` (*Drawer Lịch sử Lộ trình đã lưu trữ*) trong [docs/ai-learning-path/srs/ai-learning-path-userflow.md](../ai-learning-path-userflow.md).
- **Thiết bị hỗ trợ:** Hộp thoại (*Modal*) và Ngăn kéo trượt bên phải (*Right Drawer*) đáp ứng trên Desktop, Tablet và Mobile.

---

## 9. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | -------------- | --------------- | ----- |
| MD.LTHT | Bước 6 | Thao tác / Tự động | Sinh viên đang có lộ trình ở trạng thái *Đang thực hiện* trên `SCR-LP-02`. | Khi tạo lại thành công: bản cũ chuyển sang *Đã lưu trữ*, bản mới chuyển sang *Đang thực hiện* và trừ 1 lượt hạn mức. Sinh viên tra cứu được các bản cũ trong ngăn kéo lịch sử. | Xác nhận tạo lại lộ trình mới từ đầu (trong hạn mức 3 lần/kỳ) và xem lại lịch sử các phiên bản lộ trình đã lưu trữ. |
