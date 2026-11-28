# Mục lục Thiết kế HTML Có Màu Toàn Dự Án (Warm Obsidian High-Fidelity Wireframes)

> **Dự án:** Nghiên cứu & Xây dựng Nền tảng Học tập Trực tuyến tích hợp AI theo Kiến trúc Microservice (Đồ án GR2 & Lộ trình Mở rộng GR3)  
> **Nguồn nghiệp vụ chuẩn:** `docs/project-overview/srs/project-overview-userflow.md` (Version 2.0) & toàn bộ **6 `MD.*.md` + 46 `FC.*.*.md`**  
> **Nguồn thiết kế kế thừa & hiệu chỉnh:** Figma `7dg586TbNk80UwW1zUFFYd` (`node-id=0-1`) — Hệ màu **Warm Obsidian** (`1440px` Desktop, Font `'Inter'` & `'JetBrains Mono'`).  
> **Cổng điều hướng tương tác (Master Hub):** [`project-overview-wireframe.html`](./project-overview-wireframe.html)

---

## 1. Tổng quan 7 Tệp HTML theo Luồng Nghiệp vụ (`flow-01` → `flow-07`)

| Mã Flow | Tệp HTML | Phân hệ | Số FC | Màn hình chính (`SCR-*`) | Hộp thoại & Ngăn kéo (`-M*`, `-D*`) |
|---|---|---|:---:|---|---|
| **Flow 01** | [`flow-01-auth-and-account-lifecycle.html`](./flow-01-auth-and-account-lifecycle.html) | `MD.AUTH` | **4/4** | `SCR-01`, `SCR-AD-01` | `SCR-01-M0`, `SCR-01-M1`, `SCR-00-M1`, `SCR-AD-01-M1`, `SCR-AD-01-M2`, `SCR-AD-01-M3`, `SCR-AD-01-M4`, `SCR-AD-01-M5` |
| **Flow 02** | [`flow-02-admin-academic-and-system-config.html`](./flow-02-admin-academic-and-system-config.html) | `MD.LMSC` (Admin) | **4/4** | `SCR-AD-02`, `SCR-AD-03` | `SCR-AD-02-M0`, `SCR-AD-02-M1`, `SCR-AD-02-M2`, `SCR-AD-02-M3`, `SCR-AD-02-M4`, `SCR-AD-03-M1` |
| **Flow 03** | [`flow-03-class-workspace-syllabus-and-materials.html`](./flow-03-class-workspace-syllabus-and-materials.html) | `MD.LMSC` (Workspace) | **4/4** | `SCR-02`, `SCR-03` (`SCR-03-T1`, `SCR-03-T2`, `SCR-03-T3`) | `SCR-03-T2-M1`, `SCR-03-T2-M2`, `SCR-03-T2-M3`, `SCR-03-T3-M1`, `SCR-03-T3-M2`, `SCR-03-T3-M3` |
| **Flow 04** | [`flow-04-ai-tutor-rag.html`](./flow-04-ai-tutor-rag.html) | `MD.TGAR` | **7/7** | `SCR-TR-01`, `SCR-TR-02`, `SCR-TR-03`, `SCR-TR-04` (`🚧`) | `SCR-TR-01-M1`, `SCR-TR-01-FB` (`🚧`), `SCR-TR-03-M1`, `SCR-TR-03-M2`, `SCR-TR-04-M1` (`🚧`), `SCR-TR-04-M2` (`🚧`) |
| **Flow 05** | [`flow-05-ai-quiz-generation.html`](./flow-05-ai-quiz-generation.html) | `MD.QLTN` | **10/10** | `SCR-QG-01`, `SCR-QG-02`, `SCR-QG-03` (`🚧`), `SCR-QG-04`, `SCR-QG-05A`, `SCR-QG-05B` | `SCR-QG-01-M1`, `SCR-QG-01-D1`, `SCR-QG-02-M1`, `SCR-QG-02-M2`, `SCR-QG-02-M3`, `SCR-QG-02-M4`, `SCR-QG-03-D1` (`🚧`), `SCR-QG-03-M1` (`🚧`), `SCR-QG-04-M1`, `SCR-QG-04-M2` (`🚧`), `SCR-QG-04-M3` (`🚧`), `SCR-QG-05A-M1` |
| **Flow 06** | [`flow-06-ai-essay-grading.html`](./flow-06-ai-essay-grading.html) | `MD.CBTL` | **9/9** | `SCR-EG-01`, `SCR-EG-02`, `SCR-EG-03`, `SCR-EG-04`, `SCR-EG-05` | `SCR-EG-01-M1`, `SCR-EG-02-M1`, `SCR-EG-02-M2`, `SCR-EG-03-M1`, `SCR-EG-03-M2` (`🚧`), `SCR-EG-04-M1`, `SCR-EG-04-PK` (`🚧`), `SCR-EG-06` (`🚧`) |
| **Flow 07** | [`flow-07-ai-learning-path.html`](./flow-07-ai-learning-path.html) | `MD.LTHT` | **8/8** | `SCR-LP-01`, `SCR-LP-02`, `SCR-LP-03`, `SCR-LP-04` (`🚧`) | `SCR-LP-01-M1`, `SCR-LP-02-M0`, `SCR-LP-02-D1` (`🚧`), `SCR-LP-02-M1` (`🚧`), `SCR-LP-02-M2` (`🚧`), `SCR-LP-05` (`🚧`), `SCR-LP-03-M0`, `SCR-LP-03-M1`, `SCR-LP-04-D1` (`🚧`) |

---

## 2. Danh mục Các Lỗi Nghiệp vụ & Nút Bị Thiếu trên Figma Đã Được Hiệu Chỉnh

1. **`SCR-AD-01` (Figma `53:609`):** Loại bỏ nút *"Xoá người dùng"* (trái quy tắc cấm xóa cứng tài khoản học vụ `FC.AUTH.QLT`), thay bằng bộ 3 nút chuẩn: **Sửa thông tin (`SCR-AD-01-M5`)**, **Đặt lại MK tạm (`SCR-AD-01-M1`)**, **Khóa / Mở khóa (`SCR-AD-01-M4` kèm chặn `E-AU-07`)**, và bổ sung **Bộ lọc Khoa / Viện** (`FC.AUTH.QLT.03`).
2. **`SCR-AD-02` (Figma `53:1196`):** Bổ sung thanh **4 Sub-tabs Danh mục Học vụ** (*Khoa/Viện*, *Học kỳ chuyển `isCurrent` nguyên tử*, *Học phần gốc 1–10 tín chỉ*, *Lớp học phần theo kỳ*) và các nút **Ghi danh SV (`SCR-AD-02-M2`)**, **Bàn giao GV giữa kỳ giải phóng khóa 15p (`SCR-AD-02-M1`)**, **Lưu trữ lớp (`SCR-AD-02-M3`)**, **Rút học phần (`SCR-AD-02-M4`)**.
3. **`SCR-03` (Figma `9:1548`):** Nâng cấp từ 3 tab cũ lên đúng **8 Tab chuẩn**; xây dựng mới hoàn toàn **Tab 2 (`SCR-03-T2` — Danh mục Chương & Kho Tài liệu kiểm tra Text Layer vs Scan thuần ảnh)** và **Tab 3 (`SCR-03-T3` — Bộ 3 Bảng Chuẩn đầu ra CLO Bách Khoa & Cổng khớp chương lệch tên `NL.07`)**.
4. **`SCR-TR-01..04` (Figma `10:333`, `10:438`, `46:490`, `53:506`):** Bỏ icon đính kèm file và `@mention` trên khung nhập chat `SCR-TR-01`; thêm Tìm kiếm phiên, Đổi tên phiên, 3 nhãn sư phạm, khung từ chối ngoài phạm vi `E-TR-03` hoàn trả 01 lượt hỏi; thêm Popover *"Hỏi thêm về trang này"* và Khung *Bản chụp văn bản tĩnh* trên `SCR-TR-02`; sửa mã lỗi PDF scan trên `SCR-TR-03` từ `E-QG-02` sang đúng **`E-TR-04`**; xóa bảng *"Sinh viên có nguy cơ"* (thuộc `MD.LTHT`) khỏi `SCR-TR-04` và thay bằng Thống kê chủ đề ẩn danh 100% + Bảng Quản lý Pinned FAQ.
5. **`SCR-QG-01..05B` (Figma `43:416`, `43:328`):** Bổ sung **Khối 2b Phân bổ số câu theo CLO (`BR-37`)**, Drawer Tiến độ sinh ngầm (`SCR-QG-01-D1`), Hộp chọn CLO & Nhãn căn cứ gán chuẩn trên `SCR-QG-02`, 4 Modals (`M1` so sánh câu trùng ≥ 90%, `M2` gia hạn khóa 15p, `M3` thoát lưu nháp, `M4` gắn nhãn lưu ngân hàng), và thiết kế mới toàn bộ `SCR-QG-03` (Ngân hàng & Version), `SCR-QG-04` (Bảng độ phủ CLO & Đóng băng Snapshot), `SCR-QG-05A/B` (SV Làm bài & 2 chế độ Xem kết quả).
6. **`SCR-EG-01..06` (Figma `11:328`, `53:328`, `11:445`):** Thiết kế mới `SCR-EG-01` (Barem 10.0 + CLO), `SCR-EG-05` & `SCR-EG-06` (SV xem kết quả & gửi phúc khảo); bổ sung quy trình **Nộp bài 2 bước** (`SCR-EG-02-M1/M2`), hiển thị đủ **10 trạng thái vòng đời**, **2 nút đồng thời khi lỗi `E-EG-06`** (*Chấm lại bằng AI* & *Chấm thủ công*), **bôi đỏ điểm sửa sau công bố**, Modal Phổ điểm (`SCR-EG-03-M1`), Modal Đạo văn 2 cột (`SCR-EG-03-M2`), Khung soi ảnh viết tay OCR và Thẻ Xét duyệt Phúc khảo (`SCR-EG-04-PK`).
7. **`SCR-LP-01..05` (Figma `46:328`, `46:422`):** Thiết kế mới `SCR-LP-01` (3 trạng thái khởi tạo + Modal cảnh báo tính khả thi `SCR-LP-01-M1`) và `SCR-LP-04` (Giám sát lớp Read-only: Heatmap + Cảnh báo kho đề `< 15` / `< 5` câu + Bảng làm chủ theo CLO + Danh sách ưu tiên cờ đỏ `🚩 Cần trợ giúp` + Drawer `SCR-LP-04-D1`); bổ sung nhãn phiên bản `v1 • Còn 2/3 lượt`, Banner Tái cân bằng, Modal đọc PDF `SCR-LP-02-M0`, Drawer Trợ giảng tuần `SCR-LP-02-D1`, Khối dự phòng `E-LP-05` (`< 5` câu) trên `SCR-LP-03` và đầy đủ 2 nhánh Đạt/Trượt + Thông báo trấn an trượt ≥ 3 lần trên `SCR-LP-03-M1`.

---

## 3. Chuẩn hóa Thiết kế Khớp 1:1 Mã Nguồn Frontend (`code/fe/`)

Toàn bộ 7 luồng giao diện HTML đã được chuẩn hóa lại đồng bộ với kiến trúc frontend React/Tailwind hiện có trong `code/fe/src/`:
- **Design Tokens:** Sử dụng màu nền trang chính xác `var(--hust-page)` (`#FAFAF9`), thẻ nội dung nền trắng viền `var(--hust-subtle)` (`#E7E5E4`), nút hành động chính màu Obsidian `#18181B` (hover `#27272A`), typography chuẩn font chữ `Inter` và `JetBrains Mono`.
- **Top Navigation Bar Chuẩn Bách Khoa:** Chiều cao 56px, badge biểu tượng BK đen/trắng, đường dẫn Breadcrumb ngữ cảnh học kỳ/học phần/lớp học, cùng thông tin người dùng và vai trò rõ ràng.
- **Hệ thống Hộp thoại (Modal Popups) Tương tác Thật:** Không còn hiển thị các khối modal tĩnh trên nền tối như tài liệu đặc tả; mọi modal (`-M*`) và ngăn kéo (`-D*`) đều ẩn sau lớp nền mờ (`modal-backdrop` backdrop-blur), mở ra khi người dùng bấm vào các nút hành động tương ứng và đóng lại khi bấm `✕`, nút `Hủy` hoặc bấm ra ngoài màn hình.
- **Thanh Chuyển Màn hình Nổi (Floating Control Bar):** Mỗi tệp HTML đóng vai trò là một ứng dụng web hoàn chỉnh, có thanh điều khiển nổi tinh gọn ở đáy màn hình cho phép chuyển đổi nhanh chóng giữa các màn hình trong luồng (`SCR-*`) mà không làm vỡ bố cục ứng dụng 1440px chuẩn.
