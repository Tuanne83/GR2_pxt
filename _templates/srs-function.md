# {FC_CODE} - {TÊN_MODULE} - {TÊN_CHỨC_NĂNG}

## 1. Lịch sử thay đổi

| STT | Thời gian thay đổi | Người thay đổi | Nội dung |
| --- | ------------------ | -------------- | -------- |
| 1   | {YYYY-MM-DD}       | {Tác giả}      | Khởi tạo tài liệu đặc tả chức năng |

---

## 2. Định nghĩa

Chức năng **{Tên chức năng}** cho phép {tác nhân/người dùng} thực hiện {mô tả hành động}.

Khi người dùng thực hiện {hành động/bấm nút}, hệ thống kiểm tra điều kiện và {mô tả xử lý: mở modal / hiển thị thông tin / ghi nhận giao dịch}. Sau khi xử lý thành công, hệ thống {ghi nhận dữ liệu, cập nhật trạng thái, thông báo kết quả}.

---

## 3. Luồng cơ bản (Basic Flow)

| Code | Mô tả | Loại |
| ---- | ----- | ---- |
| {FC_CODE}.CB.01 | **Người dùng:** {Mô tả thao tác người dùng: vào màn hình, chọn dòng, click button...} | Thao tác |
| {FC_CODE}.CB.02 | **Hệ thống:** {Kiểm tra điều kiện tiên quyết, dữ liệu hợp lệ...} | Tự động |
| {FC_CODE}.CB.03 | **Hệ thống:** {Hiển thị modal / giao diện nhập liệu với dữ liệu mặc định...} | Tự động |
| {FC_CODE}.CB.04 | **Người dùng:** {Nhập thông tin / xác nhận hành động trên modal hoặc màn hình...} | Thao tác |
| {FC_CODE}.CB.05 | **Hệ thống:** {Kiểm tra ràng buộc dữ liệu đầu vào...} | Tự động |
| {FC_CODE}.CB.06 | **Hệ thống:** {Dữ liệu hợp lệ → Thực hiện ghi nhận DB trong 1 transaction...} | Tự động |
| {FC_CODE}.CB.07 | **Hệ thống:** {Thông báo kết quả thành công, đóng modal/cập nhật trạng thái...} | Tự động |

---

## 5. Bước thay thế (Alternate Flow)

{Ghi nhận các bước thay thế nếu có, hoặc ghi N/A}

---

## 6. Bước ngoại lệ (Exception Flow)

| Code | Mô tả | Loại | Trước | Sau |
| ---- | ----- | ---- | ----- | --- |
| {FC_CODE}.NL.01 | {Điều kiện lỗi 1 (vd: chưa chọn dữ liệu / rỗng)} → {Hệ thống thông báo lỗi, không mở modal/không xử lý} | Tự động | CB.02 | Kết thúc |
| {FC_CODE}.NL.02 | {Dữ liệu đầu vào không hợp lệ / thiếu trường bắt buộc} → {Hệ thống báo lỗi tại trường} | Tự động | CB.05 | Giữ modal |
| {FC_CODE}.NL.03 | **Người dùng** nhấn **Hủy bỏ** / Đóng → Đóng modal, không ghi nhận dữ liệu | Thao tác | CB.03 | Kết thúc |

---

## 7. Yêu cầu nghiệp vụ (Business Rule)

| STT | Mã quy tắc | Nội dung quy tắc | Tác nhân |
| --- | ---------- | ---------------- | -------- |
| 1   | BR.01      | {Nội dung quy tắc nghiệp vụ 1 (điều kiện mở modal, quyền thao tác)} | Hệ thống / Người dùng |
| 2   | BR.02      | {Nội dung quy tắc nghiệp vụ 2 (ràng buộc dữ liệu, quy tắc tính toán)} | Hệ thống |
| 3   | BR.03      | {Nội dung quy tắc nghiệp vụ 3 (xử lý sau khi lưu thành công)} | Hệ thống |

---

## 8. Chi tiết thành phần (Data Dictionary & UI Elements)

> Code thành phần: `{FC_CODE}.XX` với XX = STT (2 chữ số).

### {Nhóm / Khối thành phần 1 (vd: Khối tìm kiếm / Bộ lọc / Bảng dữ liệu / Modal...)}

| STT | Code | Tên trường | Loại Control | Kiểu dữ liệu | Độ dài | Yêu cầu & mặc định | Bắt buộc | Read-Only | UNIQUE | Mô tả, ràng buộc và gợi ý | Notes |
| --- | ---- | ---------- | ------------ | ------------ | ------ | ------------------ | -------- | --------- | ------ | ------------------------- | ----- |
| 1   | {FC_CODE}.01 | {Tên trường 1} | Textbox | nvarchar | 100 | Placeholder: *...* | Y | N | N | {Mô tả, ràng buộc} | |
| 2   | {FC_CODE}.02 | {Tên nút/chọn} | Button | N/A | N/A | Icon ... | N | N | N | {Thực hiện hành động} | |
| 3   | {FC_CODE}.03 | {Tên combobox} | Combobox | nvarchar | 50 | Mặc định *...* | Y | N | N | {Danh sách chọn} | |

---

## 9. Giao diện

- **Hình ảnh / Mockup:** {Đính kèm ảnh màn hình / modal}
- **Link Figma (màn hình chính):** {URL Figma}
- **Link Figma (modal nếu có):** {URL Figma}

---

## 10. Các bước module tham chiếu đến chức năng

| Module Code | Step Code | Step type | Pre-conditions | Post-conditions | Mô tả |
| ----------- | --------- | --------- | -------------- | --------------- | ----- |
| {MÃ_MODULE} | Bước {N} | Thao tác / Tự động | {Điều kiện trước} | {Điều kiện sau} | {Mô tả liên kết đến bước trong module} |

