# BỘ PROMPT THIẾT KẾ FIGMA TOÀN DỰ ÁN — WARM OBSIDIAN & ALABASTER EDITION (HUST GR2)
> **Dự án:** Nghiên cứu & Xây dựng Nền tảng Học tập Trực tuyến tích hợp AI theo Kiến trúc Microservice (GR2)  
> **Figma File Gốc:** [`GR2 - PXT` (Key: `7dg586TbNk80UwW1zUFFYd`)](https://www.figma.com/design/7dg586TbNk80UwW1zUFFYd/GR2---PXT?node-id=0-1)  
> **Chuẩn Phong Cách Bắt Buộc:** **WARM OBSIDIAN & ALABASTER (Đen Than Chì & Giấy Ngà Ấm)** — Điềm đạm, trí thức, mang đậm chất thư viện học thuật hiện đại. **Triệt tiêu hoàn toàn 100% cảm giác "xanh công nghiệp", "tím bóng bẩy" hay "đỏ rượu".**  
> **Nguyên Tắc Kế Thừa & Tái Sử Dụng Assets:** Mọi màn hình từ Flow 01 đến Flow 07 bắt buộc giữ nguyên 100% bảng màu, Typography Matrix (`Inter`) và tái sử dụng các Master Components/Assets đã thiết lập từ các màn hình trước (`SCR-01`, `Header/AppTopBar`, `Navigation/WorkspaceTabs`, `Input Container 44px`, `Primary Obsidian Button #18181B`, `Warm Stone Status Badge`, `Modal Shell #FFFFFF` và bộ Icon SVG đơn sắc `#78716C` / `#1C1917`).

---

## BẢNG MÀU CHUẨN TOÀN HỆ THỐNG (MASTER COLOR PALETTE — KHÔNG ĐƯỢC PHÉP SAI LỆCH)

Mọi prompt dưới đây đều khóa cứng vào hệ mã màu **OBSIDIAN & WARM STONE (WCAG 2.2 AAA / AA Compliant)** bạn đã định nghĩa:

1. **Brand & Primary Action (Đen than chì sang trọng):**
   * `Primary Button / Action`: `#18181B` (Zinc 900 — Obsidian Black tuyền sắc sảo)
   * `Primary Hover`: `#27272A` (Zinc 800)
   * `Focus Ring Token`: `0 0 0 3px rgba(24, 24, 27, 0.15)`, Border: `#18181B`
   * `Caret Color`: `#18181B`
2. **Warm Neutrals (Loại bỏ hoàn toàn ánh xanh lạnh):**
   * `Dark Panel / Obsidian Surface`: `#18181B` (Zinc 900 — Đen than chì trầm tĩnh)
   * `Page Global Background`: `#FAFAF9` (Stone 50 — Trắng ngà ấm áp, dễ chịu cho mắt)
   * `Form / Card Surface`: `#FFFFFF` (Pure White)
   * `Subtle Box / Header / Footer Surface`: `#F5F5F4` (Stone 100)
   * `Text Primary`: `#1C1917` (Stone 900 — Đen mực in, tương phản 16:1)
   * `Text Option / Strong Secondary`: `#44403C` (Stone 700)
   * `Text Secondary`: `#57534E` (Stone 600 — Xám đá ấm, tương phản 7.0:1)
   * `Text Placeholder / Icon Default`: `#78716C` (Stone 500 — Tương phản 4.6:1, ĐẠT chuẩn WCAG AA)
   * `Text On Dark Surface`: `#F4F4F5` (Headline), `#E7E5E4` (Subheader), `#D6D3D1` (Badge), `#A8A29E` (Description)
   * `Border Subtle`: `#E7E5E4` (Stone 200 — Mỏng 1px sắc gọn)
   * `Border Input Default`: `#D6D3D1` (Stone 300)
   * `Border Control / Checkbox`: `#A8A29E` (Stone 400)
   * `Border Input Focus`: `#18181B` (Zinc 900)
3. **Functional Feedback (Chỉ dùng đúng 3 bộ màu ngữ nghĩa này, tuyệt đối không dùng xanh dương hay tím):**
   * `Error / Danger`: Text `#B91C1C`, Background `#FEF2F2`, Border `#FECACA`
   * `Warning / At-risk`: Text `#B45309` (Warm Amber), Background `#FFFBEB`, Border `#FDE68A`
   * `Success / Passed`: Text `#15803D`, Background `#F0FDF4`, Border `#BBF7D0`
   * *(Các nhãn AI / Socratic / Thông tin học thuật đều sử dụng tone Warm Stone `#F5F5F4` viền `#D6D3D1` chữ `#1C1917` hoặc Pill Obsidian `#18181B` chữ `#F4F4F5` để giữ sự tĩnh tại học thuật).*

---

# FLOW 01: XÁC THỰC & VÒNG ĐỜI TÀI KHOẢN (`MD.AUTH`)

---

## MÀN 1.1: `SCR-01` — CỔNG ĐĂNG NHẬP NỘI BỘ (ADMIN-PROVISIONED LOGIN)

```text
FIGMA DESIGN PROMPT: WARM OBSIDIAN & ALABASTER EDITION (HUST GR2 — SCR-01)

1. ART DIRECTION & PALETTE PHILOSOPHY
- Palette Theme: WARM OBSIDIAN & ALABASTER (Đen Than Chì & Giấy Ngà Ấm)
- Tone of Voice: Điềm đạm, trí thức, mang đậm chất thư viện học thuật hiện đại. Triệt tiêu hoàn toàn cảm giác "xanh công nghiệp", "tím bóng bẩy" hay "đỏ rượu".
- Screen Code: SCR-01 — Cổng Đăng Nhập Nội Bộ (Admin-Provisioned Login)
- Surface Mode: OPERATE (Môi trường khép kín, tài khoản do Admin cấp, không đăng ký tự do, không SSO thứ ba).
- Kích thước Frame:
  * Desktop (Primary): 1440 x 900 px (Split-column: 42% Visual Panel / 58% Form Container).
  * Mobile: 375 x 812 px (Single Column card, nền giấy ngà).

2. COLOR PALETTE: OBSIDIAN & WARM STONE (WCAG 2.2 AAA / AA Compliant)
- Brand & Primary Action (Đen than chì sang trọng):
  * Primary Button / Action: #18181B (Zinc 900 — Obsidian Black tuyền sắc sảo)
  * Primary Hover: #27272A (Zinc 800)
  * Focus Ring Token: 0 0 0 3px rgba(24, 24, 27, 0.15), Border: #18181B
  * Caret Color: #18181B
- Warm Neutrals (Loại bỏ ánh xanh lạnh):
  * Left Panel Background: #18181B (Zinc 900 — Đen than chì trầm tĩnh)
  * Page Global Background: #FAFAF9 (Stone 50 — Trắng ngà ấm áp, dễ chịu cho mắt)
  * Form Card Surface: #FFFFFF (Pure White)
  * Text Primary: #1C1917 (Stone 900 — Đen mực in, tương phản 16:1)
  * Text Secondary: #57534E (Stone 600 — Xám đá ấm, tương phản 7.0:1)
  * Text Placeholder: #78716C (Stone 500 — Tương phản 4.6:1, ĐẠT chuẩn WCAG AA)
  * Border Subtle: #E7E5E4 (Stone 200 — Mỏng 1px sắc gọn)
  * Border Input Focus: #18181B (Zinc 900)
- Functional Feedback:
  * Error: Text #B91C1C, Background #FEF2F2, Border #FECACA
  * Warning / At-risk: Text #B45309 (Warm Amber), Background #FFFBEB, Border #FDE68A
  * Success: Text #15803D, Background #F0FDF4, Border #BBF7D0

3. TYPOGRAPHY MATRIX (Inter — Bookish Precision)
- Headline Editorial (Cột trái): Inter SemiBold 30px / Line-height 38px / Tracking -0.02em (#F4F4F5 trắng ngà).
- Form Title (H1): Inter SemiBold 24px / Line-height 32px (#1C1917, mực in sắc nét, không gradient).
- Form Body: Inter Regular 14px / Line-height 20px (#57534E).
- Input Label: Inter Medium 13px / Line-height 18px (#1C1917).
- Input Text & Button: Inter Medium 14px / Line-height 22px.
- Helper / Metadata: Inter Regular 12px / Line-height 16px.

4. BỐ CỤC CHI TIẾT (DESKTOP 1440 x 900 px)
CỘT TRÁI (42% — 605px): EDITORIAL & INSTITUTIONAL TRUST
- Nền: Đen than chì `#18181B`, bề mặt nhám mờ tối giản, không màu mè.
- Padding: 64px 48px, Auto-layout Vertical, căn lề trên (Top-aligned), Gap: 48px.
- Cụm Header:
  * Logo HUST tối giản (đơn sắc trắng ngà #F4F4F5).
  * Tên phân hệ: "CỔNG HỌC TẬP & KHẢO THÍ SỐ" (#E7E5E4, 14px Medium, tracking 0.05em).
- Cụm Nội dung chính (Middle Content):
  * Tiêu đề: "Nền tảng Tích hợp AI theo Kiến trúc Microservice" (Inter SemiBold 28px, #F4F4F5).
  * Đoạn mô tả: "Hệ thống quản lý học phần, hỗ trợ giảng viên biên soạn - chấm điểm tự động và đồng hành cá nhân hóa lộ trình học tập cho sinh viên." (#A8A29E, 14px, Line-height 22px).
  * Operational Status Badge: Viền 1px `rgba(255, 255, 255, 0.12)`, padding 6px 14px, bo góc 6px, nền `rgba(255, 255, 255, 0.04)`:
    Text: "Học kỳ 2026.1 • Hệ thống thử nghiệm GR2" (#D6D3D1, 12px). *(Đã loại bỏ dòng Footer đơn vị chủ quản)*

CỘT PHẢI (58% — 835px): AUTHENTICATION WORKBENCH
- Bố cục: Nền giấy ngà `#FAFAF9`, Form Frame nổi bật ở giữa với nền trắng `#FFFFFF`, bo góc 12px, viền 1px `#E7E5E4`, Box-shadow cực nhẹ `0 1px 3px rgba(0,0,0,0.04)`, Max-width: 400px, Padding: 36px 32px, Gap: 24px.
- Form Header:
  * H1: "Đăng nhập hệ thống" (Inter SemiBold 24px, #1C1917).
  * Phụ đề: "Sử dụng tài khoản nội bộ do Quản trị viên (Admin) cấp để truy cập." (#57534E, 14px).
- Input 1: Tên đăng nhập / Mã số:
  * Label: "Tên đăng nhập hoặc Mã số" (Inter Medium 13px, #1C1917, có `*`).
  * Input Container: Chiều cao 44px, bo góc 6px, viền 1px `#D6D3D1`, padding 0 14px, nền `#FFFFFF`.
  * Prefix Icon: Icon 'User' SVG 18px màu `#78716C`.
  * Placeholder: "vd: 20236010, CB1024 hoặc admin" (#78716C — tương phản 4.6:1).
  * Browser behavior: `autocomplete="username"`, cho phép paste.
- Input 2: Mật khẩu:
  * Label hàng ngang:
    + Trái: "Mật khẩu" (Inter Medium 13px, #1C1917, có `*`).
    + Phải: "Quên mật khẩu?" (Inter Medium 13px, gạch chân nhẹ, màu #1C1917, vùng click 44x44px).
  * Input Container: Chiều cao 44px, bo góc 6px, viền 1px `#D6D3D1`, padding 0 14px.
  * Prefix Icon: Icon 'Lock' SVG 18px màu `#78716C`.
  * Value: `••••••••••••`.
  * Suffix Icon: Icon 'Eye' / 'EyeOff' SVG 18px màu `#78716C` để ẩn/hiện mật khẩu.
  * Browser behavior: `autocomplete="current-password"`.
- Tùy chọn bổ sung (Options Row):
  * Checkbox hình vuông 18x18px bo góc 4px, viền `#A8A29E`. Khi check: nền đen `#18181B` kèm icon tick trắng.
  * Text: "Duy trì đăng nhập trong 30 ngày" (Inter Regular 13px, #44403C).
- Nút Đăng nhập chính (Primary Action Button):
  * Nút "Đăng nhập" (Full-width 336px, Chiều cao 44px, Bo góc 6px).
  * Nền: Đen than chì `#18181B` (Solid Obsidian), Text trắng tuyền Inter Medium 14px.
  * Hover: Nền `#27272A` (Transition 150ms ease-out).
  * Focus: Hào quang khói đen `0 0 0 3px rgba(24, 24, 27, 0.15)`.
- Footer Form (Chỉ dẫn hỗ trợ tài khoản do Admin cấp):
  * Khung thông báo nhỏ: Nền `#F5F5F4`, viền 1px `#E7E5E4`, bo góc 6px, padding 12px:
    Text: "Chưa nhận được tài khoản hoặc cần cấp lại mật khẩu? Vui lòng liên hệ Quản trị viên (Admin) của bộ môn." (#57534E, 12px, căn giữa).

5. FIGMA COMPONENT SET & TRẠNG THÁI (5 STATES)
- `State=Default`: Viền input `#D6D3D1`, placeholder `#78716C`, nút đen `#18181B` sắc nét.
- `State=Focus-Visible`: Viền input chuyển đen `#18181B`, Focus Ring khói `0 0 0 3px rgba(24, 24, 27, 0.15)`.
- `State=Inline-Error`:
  * Viền input chuyển đỏ `#B91C1C`, nền cảnh báo `#FEF2F2` viền `#FECACA`.
  * Text lỗi cụ thể ngay dưới ô: *"Tên đăng nhập hoặc mật khẩu không chính xác. Vui lòng kiểm tra lại thông tin được cấp."* (Bao phủ cả lỗi tài khoản bị khóa `E-AU-03` và tạm khóa 15 phút do sai 5 lần `E-AU-04`).
- `State=Loading`: Nút đăng nhập mờ 70%, hiển thị Spinner SVG xoay tròn trắng kèm chữ *"Đang xác thực..."*, con trỏ chuyển `cursor: wait`.
- `State=First-Time-Password-Change` (Modal kích hoạt tài khoản `SCR-01-M1` & Modal Quên mật khẩu `SCR-01-M0` / Đổi mật khẩu `SCR-00-M1`):
  * Xuất hiện Modal trung tâm trên lớp phủ mờ `rgba(24, 24, 27, 0.55)` khi đăng nhập lần đầu bằng mật khẩu khởi tạo từ Admin:
  * Nền Modal: Trắng `#FFFFFF`, viền `#E7E5E4`, bo góc 12px, rộng 440px.
  * Tiêu đề: "Đổi mật khẩu lần đầu" (Inter SemiBold 18px, #1C1917).
  * Mô tả: "Tài khoản của bạn đang sử dụng mật khẩu mặc định từ Quản trị viên. Vui lòng đặt mật khẩu mới để kích hoạt tài khoản." (#57534E, 13px).
  * Nút bấm: Nút đen `#18181B` "Kích hoạt & Tiếp tục".

6. KIỂM ĐỊNH THIẾT KẾ (IMPECCABLE CRAFT FLOOR CHECKLIST)
- [x] Đã loại bỏ hoàn toàn Footer Cột Trái theo yêu cầu.
- [x] Không còn bất kỳ sắc tím, đỏ rượu hay xanh công nghiệp.
- [x] Áp dụng chuẩn phong cách Warm Obsidian & Alabaster (#18181B / #FAFAF9) — điềm đạm, sang trọng, mang chất trí thức học thuật cao cấp.
- [x] Đúng 100% nghiệp vụ: Tài khoản do Admin cấp, không đăng ký tự do, không SSO bên ngoài.
- [x] Tương phản chữ đen trên nền giấy ngà đạt 16:1, placeholder đạt 4.6:1 (Vượt chuẩn WCAG 2.2 AA).
```

---

## MÀN 1.2: `SCR-AD-01` — QUẢN TRỊ TÀI KHOẢN NGƯỜI DÙNG NỘI BỘ (ADMIN USER PROVISIONING)

```text
FIGMA DESIGN PROMPT: WARM OBSIDIAN & ALABASTER EDITION (HUST GR2 — SCR-AD-01)

1. ART DIRECTION & PALETTE PHILOSOPHY
- Palette Theme: WARM OBSIDIAN & ALABASTER (Đen Than Chì & Giấy Ngà Ấm)
- Design Continuity & Asset Reuse (BẮT BUỘC): Kế thừa 100% phong cách thiết kế của màn SCR-01 (Figma Node 53:609 & 10:333). Tái sử dụng trực tiếp các Master Components và Assets đã có trong file Figma: Input Container viền #D6D3D1 focus #18181B, Primary Obsidian Button #18181B, Checkbox 18x18px #A8A29E, bộ Icon SVG đơn sắc #78716C và Header/AppTopBar. Tuyệt đối không dùng bất kỳ sắc xanh công nghiệp, tím hay đỏ rượu nào.
- Screen Code: SCR-AD-01 — Quản Trị Tài Khoản Người Dùng (Admin User Provisioning & Lifecycle)
- Surface Mode: OPERATE / ADMIN WORKBENCH (Quản trị tập trung tài khoản Giảng viên, Sinh viên, Admin; cấp phát đơn lẻ hoặc qua file Excel; cấm xóa cứng tài khoản để bảo toàn toàn vẹn lịch sử học vụ FC.AUTH.QLT).
- Kích thước Frame:
  * Desktop (Primary): 1440 x 900 px (Top Navigation 56px + Main Workbench 1280px căn giữa, Padding 32px 80px).

2. COLOR PALETTE: OBSIDIAN & WARM STONE (WCAG 2.2 AAA / AA Compliant)
- Brand & Primary Action (Đen than chì sang trọng):
  * Primary Button / Action: #18181B (Zinc 900 — Obsidian Black tuyền sắc sảo)
  * Primary Hover: #27272A (Zinc 800)
  * Focus Ring Token: 0 0 0 3px rgba(24, 24, 27, 0.15), Border: #18181B
  * Caret Color: #18181B
- Warm Neutrals (Loại bỏ ánh xanh lạnh):
  * Page Global Background: #FAFAF9 (Stone 50 — Trắng ngà ấm áp)
  * Card / Table Surface: #FFFFFF (Pure White)
  * Table Header / Subtle Box Surface: #F5F5F4 (Stone 100)
  * Text Primary: #1C1917 (Stone 900 — Đen mực in, tương phản 16:1)
  * Text Secondary: #57534E (Stone 600 — Xám đá ấm, tương phản 7.0:1)
  * Text Placeholder: #78716C (Stone 500 — Tương phản 4.6:1, ĐẠT chuẩn WCAG AA)
  * Border Subtle: #E7E5E4 (Stone 200 — Mỏng 1px sắc gọn)
  * Border Input Default: #D6D3D1 (Stone 300)
  * Border Input Focus: #18181B (Zinc 900)
- Functional Feedback:
  * Error / Locked: Text #B91C1C, Background #FEF2F2, Border #FECACA
  * Warning / First-Login Pending: Text #B45309 (Warm Amber), Background #FFFBEB, Border #FDE68A
  * Success / Active: Text #15803D, Background #F0FDF4, Border #BBF7D0

3. TYPOGRAPHY MATRIX (Inter — Bookish Precision)
- Page Title (H1): Inter SemiBold 24px / Line-height 32px / Tracking -0.02em (#1C1917).
- Metric Number: Inter SemiBold 26px / Line-height 34px (#1C1917).
- Section / Modal Title (H2): Inter SemiBold 18px / Line-height 26px (#1C1917).
- Table Column Header: Inter SemiBold 12px / Line-height 16px / Tracking 0.04em / Uppercase (#57534E).
- Table Cell Primary: Inter Medium 13px / Line-height 20px (#1C1917).
- Table Cell Secondary / Email: Inter Regular 13px / Line-height 20px (#57534E).
- Input Text & Button: Inter Medium 14px / Line-height 22px.
- Badge / Metadata: Inter Medium 12px / Line-height 16px.

4. BỐ CỤC CHI TIẾT (DESKTOP 1440 x 900 px)
PHẦN 1: TOP NAVIGATION BAR (Chiều cao 56px, Full-width 1440px)
- Nền `#FFFFFF`, viền dưới 1px `#E7E5E4`, Padding ngang 40px, Auto-layout Horizontal (Space-between).
- Cụm Trái: Badge vuông 28x28px nền `#18181B` bo góc 6px chữ "BK" (`#F4F4F5` Inter SemiBold 13px) + Tên hệ thống "CỔNG HỌC TẬP & KHẢO THÍ SỐ" (`#1C1917` 13px SemiBold) + Dấu phân cách `/` (`#D6D3D1`) + Breadcrumb "Quản trị tài khoản nội bộ" (`#57534E` 13px Medium).
- Cụm Phải: Operational Badge nền `#F5F5F4` viền 1px `#E7E5E4` bo góc 6px "Học kỳ 2026.1" (`#57534E` 12px) + Avatar tròn 32x32px nền `#18181B` chữ "AD" (`#F4F4F5` 12px Medium).

PHẦN 2: HEADER WORKBENCH & 4 THẺ CHỈ SỐ (Width 1280px, Gap 24px)
- Hàng Tiêu đề:
  * Trái: H1 "Quản lý Tài khoản Người dùng" (`#1C1917`, 24px SemiBold) + Mô tả "Cấp phát tài khoản nội bộ, phân quyền vai trò và kiểm soát trạng thái truy cập toàn hệ thống." (`#57534E`, 14px).
  * Phải (Auto-layout ngang, Gap 12px, tái sử dụng Component Button từ SCR-01):
    + Nút Secondary: "Nhập danh sách Excel" (Cao 40px, Padding 0 16px, nền `#FFFFFF`, viền 1px `#D6D3D1`, bo góc 6px, Icon 'Upload' SVG 16px `#57534E`, chữ `#1C1917` 14px Medium).
    + Nút Primary: "+ Cấp tài khoản mới" (Cao 40px, Padding 0 18px, nền `#18181B`, hover `#27272A`, bo góc 6px, chữ `#FFFFFF` 14px Medium).
- Lưới 4 Thẻ Thống kê (Grid 4 cột đều nhau, Gap 16px; mỗi thẻ nền `#FFFFFF`, viền 1px `#E7E5E4`, bo góc 10px, Padding 20px):
  * Card 1: Label "Tổng tài khoản" (`#57534E` 13px) • Số liệu "1,420" (`#1C1917` 26px SemiBold) • Helper "Cấp phát trong kỳ 2026.1" (`#78716C` 12px).
  * Card 2: Label "Sinh viên đang hoạt động" (`#57534E` 13px) • Số liệu "1,280" (`#1C1917` 26px SemiBold) • Badge Success nền `#F0FDF4` viền `#BBF7D0` chữ `#15803D` "90.1% đã kích hoạt".
  * Card 3: Label "Giảng viên & Quản trị viên" (`#57534E` 13px) • Số liệu "132" (`#1C1917` 26px SemiBold) • Helper "120 Giảng viên • 12 Admin" (`#57534E` 12px).
  * Card 4: Label "Tài khoản bị khóa / Chờ kích hoạt" (`#57534E` 13px) • Số liệu "08" (`#B91C1C` 26px SemiBold) • Badge Error nền `#FEF2F2` viền `#FECACA` chữ `#B91C1C` "08 đang khóa tạm thời".

PHẦN 3: BẢNG DỮ LIỆU & THANH LỌC (Card `#FFFFFF`, viền 1px `#E7E5E4`, bo góc 12px)
- Thanh Công cụ Lọc (Padding 16px 20px, viền dưới 1px `#E7E5E4`, Auto-layout ngang, Gap 12px):
  * Ô tìm kiếm (Rộng 340px, cao 40px, tái sử dụng Input Container từ SCR-01): Viền 1px `#D6D3D1`, bo góc 6px, Prefix Icon 'Search' SVG 18px `#78716C`, Placeholder "Tìm theo Mã số (20236010, CB1024), Họ tên, Email..." (`#78716C`).
  * 3 Dropdown Filter (Cao 40px, nền `#FFFFFF`, viền 1px `#D6D3D1`, bo góc 6px, Padding 0 14px, chữ `#1C1917` 13px Medium):
    1. "Vai trò: Tất cả (3)"
    2. "Đơn vị: Tất cả Khoa / Viện"
    3. "Trạng thái: Tất cả"
- Bảng Danh sách Tài khoản (Header nền `#F5F5F4` cao 40px viền dưới `#E7E5E4`; mỗi dòng dữ liệu cao 56px viền dưới `#E7E5E4`):
  * Cột 1 (Checkbox 48px): Checkbox vuông 18x18px bo góc 4px viền `#A8A29E` (tái sử dụng từ SCR-01).
  * Cột 2 (Mã số - 120px): `20236010`, `CB1024`, `20215311` (`#1C1917`, 13px Medium).
  * Cột 3 (Họ và tên - 220px): `Phạm Xuân Tuấn`, `TS. Nguyễn Văn A`, `Trần Quốc Bảo` (`#1C1917`, 13px Medium).
  * Cột 4 (Email nội bộ - 240px): `tuan.px236010@sis.hust.edu.vn` (`#57534E`, 13px Regular).
  * Cột 5 (Vai trò - 140px): Pill trung tính nền `#F5F5F4` viền 1px `#E7E5E4` chữ `#44403C` 12px Medium (`Sinh viên`, `Giảng viên`, `Quản trị viên`).
  * Cột 6 (Khoa / Viện - 220px): `Trường CNTT & Truyền thông` (`#57534E`, 13px).
  * Cột 7 (Trạng thái - 150px):
    + `Đang hoạt động`: Pill nền `#F0FDF4`, viền `#BBF7D0`, chữ `#15803D`.
    + `Chờ đổi MK lần đầu`: Pill nền `#FFFBEB`, viền `#FDE68A`, chữ `#B45309`.
    + `Đã khóa`: Pill nền `#FEF2F2`, viền `#FECACA`, chữ `#B91C1C`.
  * Cột 8 (Thao tác - 140px, căn phải, Gap 6px): Chỉ gồm đúng 3 nút Icon 32x32px bo góc 6px viền `#E7E5E4` nền `#FFFFFF`:
    1. Icon 'Edit-2' (`#57534E`): Sửa thông tin & vai trò.
    2. Icon 'Key' (`#57534E`): Cấp lại mật khẩu tạm.
    3. Icon 'Lock' / 'Unlock' (`#B91C1C` / `#15803D`): Khóa hoặc Mở khóa tài khoản.
    *(Quy tắc nghiệp vụ bất biến FC.AUTH.QLT: Tuyệt đối KHÔNG có nút Xóa người dùng).*
- Thanh Phân trang (Footer Table, cao 48px, Padding 0 20px, nền `#F5F5F4`): Trái "Hiển thị 1–10 trên 1,420 tài khoản" (`#57534E` 12px); Phải là cụm nút chuyển trang `[Trước] [1 - nền #18181B chữ trắng] [2] [3] ... [142] [Sau]`.

5. FIGMA COMPONENT SET & TRẠNG THÁI (5 STATES & MODALS)
- `State=Default`: Bảng danh sách hiển thị đầy đủ 3 trạng thái mẫu (Đang hoạt động, Chờ đổi MK lần đầu, Đã khóa).
- `State=Modal-Create-User (SCR-AD-01-M2)`: Modal trung tâm rộng 500px, nền `#FFFFFF`, viền `#E7E5E4`, bo góc 12px trên lớp phủ `rgba(24, 24, 27, 0.55)`. Gồm các Input 44px tái sử dụng từ SCR-01: Mã số*, Họ và tên*, Email nội bộ*, Vai trò* (Sinh viên / Giảng viên / Admin), Khoa/Viện*, và khung nền `#F5F5F4` hiển thị Mật khẩu tạm tự sinh kèm nút "Sao chép" và dòng chú thích "Người dùng bắt buộc đổi mật khẩu này ở lần đăng nhập đầu tiên".
- `State=Modal-Import-Excel (SCR-AD-01-M3)`: Modal rộng 620px, vùng kéo thả tệp `.xlsx` viền nét đứt `#D6D3D1` nền `#FAFAF9`, nút tải file mẫu và bảng đối chiếu kết quả kiểm tra (báo dòng hợp lệ màu xanh `#15803D`, dòng trùng mã số/email màu đỏ `#B91C1C` `E-AU-07`).
- `State=Modal-Lock-Account (SCR-AD-01-M1)`: Modal xác nhận rộng 440px, cảnh báo nền `#FEF2F2` viền `#FECACA` chữ `#B91C1C`: "Khóa tài khoản sẽ thu hồi ngay lập tức phiên đăng nhập hiện tại của người dùng này. Lịch sử học tập và chấm điểm vẫn được bảo toàn."
- `State=Modal-Reset-Temp-Password (SCR-AD-01-M4)`: Modal cấp lại mật khẩu mặc định mới cho người dùng quên mật khẩu hoặc cần hỗ trợ.

6. KIỂM ĐỊNH THIẾT KẾ (IMPECCABLE CRAFT FLOOR CHECKLIST)
- [x] Sử dụng đúng 100% bảng màu Warm Obsidian & Alabaster (#18181B / #FAFAF9 / #FFFFFF / #F5F5F4) từ SCR-01.
- [x] Không có bất kỳ sắc tím, đỏ rượu hay xanh công nghiệp nào.
- [x] Tái sử dụng toàn bộ Input Container 44px, Button #18181B, Checkbox #A8A29E và Typography Inter từ SCR-01.
- [x] Đúng 100% nghiệp vụ FC.AUTH.QLT: Chỉ khóa mềm, tuyệt đối không có nút xóa cứng tài khoản.
- [x] Độ tương phản văn bản chính 16:1 và placeholder 4.6:1 đạt chuẩn WCAG 2.2 AA/AAA.
```

---

# FLOW 02: QUẢN TRỊ HỌC VỤ & CẤU HÌNH HỆ THỐNG (`MD.LMSC` ADMIN)

---

## MÀN 2.1: `SCR-AD-02` — QUẢN LÝ DANH MỤC HỌC VỤ & LỚP HỌC PHẦN

```text
FIGMA DESIGN PROMPT: WARM OBSIDIAN & ALABASTER EDITION (HUST GR2 — SCR-AD-02)

1. ART DIRECTION & PALETTE PHILOSOPHY
- Palette Theme: WARM OBSIDIAN & ALABASTER (Đen Than Chì & Giấy Ngà Ấm)
- Design Continuity & Asset Reuse (BẮT BUỘC): Kế thừa trực tiếp khung Workbench của màn SCR-AD-01 (Figma Node 53:1196) và hệ thống Token từ SCR-01. Tái sử dụng Header/AppTopBar, Table Container, Filter Bar, Input 40px/44px, Primary Obsidian Button #18181B và Status Pill. Giữ nguyên chất học thuật tĩnh tại như một cuốn niên giám đào tạo hiện đại.
- Screen Code: SCR-AD-02 — Quản Lý Danh Mục Học Vụ & Lớp Học Phần (Academic Catalog & Class Instances)
- Surface Mode: OPERATE / ACADEMIC REGISTRY (Quản lý 4 phân mục: Khoa/Viện, Học kỳ với cờ isCurrent nguyên tử, Học phần gốc 1–10 tín chỉ, và Lớp học phần mở trong kỳ kèm nghiệp vụ bàn giao giảng viên).
- Kích thước Frame:
  * Desktop (Primary): 1440 x 900 px (Top Navigation 56px + Sub-navigation Tabs 48px + Main Container 1280px).

2. COLOR PALETTE: OBSIDIAN & WARM STONE (WCAG 2.2 AAA / AA Compliant)
- Brand & Primary Action (Đen than chì sang trọng):
  * Primary Button / Active Tab Indicator: #18181B (Zinc 900 — Obsidian Black)
  * Primary Hover: #27272A (Zinc 800)
  * Focus Ring Token: 0 0 0 3px rgba(24, 24, 27, 0.15), Border: #18181B
- Warm Neutrals (Loại bỏ ánh xanh lạnh):
  * Page Global Background: #FAFAF9 (Stone 50 — Trắng ngà ấm)
  * Card / Table Surface: #FFFFFF (Pure White)
  * Subtle Header / Tag Surface: #F5F5F4 (Stone 100)
  * Text Primary: #1C1917 (Stone 900 — Tương phản 16:1)
  * Text Secondary: #57534E (Stone 600 — Tương phản 7.0:1)
  * Text Placeholder: #78716C (Stone 500 — Tương phản 4.6:1, chuẩn WCAG AA)
  * Border Subtle: #E7E5E4 (Stone 200 — 1px)
  * Border Input Default: #D6D3D1 (Stone 300)
- Functional Feedback:
  * Error: Text #B91C1C, Background #FEF2F2, Border #FECACA
  * Warning / Handover Notice: Text #B45309 (Warm Amber), Background #FFFBEB, Border #FDE68A
  * Success / Active Semester: Text #15803D, Background #F0FDF4, Border #BBF7D0

3. TYPOGRAPHY MATRIX (Inter — Bookish Precision)
- Page Title (H1): Inter SemiBold 24px / Line-height 32px (#1C1917).
- Sub-Tab Label: Inter Medium 14px / Line-height 20px (Active: SemiBold #1C1917; Inactive: #57534E).
- Table Column Header: Inter SemiBold 12px / Line-height 16px / Uppercase / Tracking 0.04em (#57534E).
- Table Cell Primary: Inter Medium 13px / Line-height 20px (#1C1917).
- Table Cell Secondary: Inter Regular 13px / Line-height 20px (#57534E).
- Input Text & Button: Inter Medium 14px / Line-height 22px.

4. BỐ CỤC CHI TIẾT (DESKTOP 1440 x 900 px)
PHẦN 1: TOPBAR & THANH 4 SUB-TABS HỌC VỤ
- Topbar (56px): Tái sử dụng `Header/AppTopBar`, Breadcrumb: "CỔNG HỌC TẬP & KHẢO THÍ SỐ  /  Quản trị danh mục học vụ".
- Thanh 4 Sub-tabs Học vụ (Chiều cao 48px, nền `#FFFFFF`, viền dưới 1px `#E7E5E4`, Padding ngang 80px, Gap 32px):
  1. `1. Khoa / Viện đào tạo (12)` (Inactive: `#57534E`)
  2. `2. Học kỳ năm học (06)` (Inactive: `#57534E`, kèm chấm xanh `#15803D` báo kỳ hiện hành `2026.1`)
  3. `3. Danh mục Học phần gốc (84)` (Inactive: `#57534E`)
  4. `4. Lớp học phần mở trong kỳ (142)` (Active: Chữ `#1C1917` SemiBold, gạch chân đáy dày 2px màu `#18181B`)

PHẦN 2: HEADER & TOOLBAR LỚP HỌC PHẦN (Width 1280px, Padding trên 28px)
- Hàng Tiêu đề:
  * Trái: H1 "Quản lý Lớp học phần — Học kỳ 2026.1" (`#1C1917`) + Phụ đề "Khởi tạo lớp học phần từ học phần gốc, phân công giảng viên phụ trách và ghi danh sinh viên theo lớp." (`#57534E` 14px).
  * Phải (Gap 12px):
    + Nút Secondary: "Ghi danh SV từ Excel (M2)" (Cao 40px, nền `#FFFFFF`, viền `#D6D3D1`, chữ `#1C1917`).
    + Nút Primary: "+ Mở lớp học phần mới (M1)" (Cao 40px, nền `#18181B`, chữ `#FFFFFF`).
- Thanh Lọc (Nền `#FFFFFF`, viền 1px `#E7E5E4`, bo góc trên 12px, Padding 16px 20px, Gap 12px):
  * Ô tìm kiếm (320px): "Tìm theo Mã lớp (148290), Mã HP (IT3080), Tên Giảng viên..." (`#78716C`).
  * Dropdown 1: "Học kỳ: 2026.1 (Hiện hành - isCurrent)"
  * Dropdown 2: "Khoa/Viện: Trường CNTT & Truyền thông"
  * Dropdown 3: "Trạng thái: Đang giảng dạy"

PHẦN 3: BẢNG DANH SÁCH LỚP HỌC PHẦN (Nền `#FFFFFF`, viền 1px `#E7E5E4`, bo góc dưới 12px)
- Cột 1 (Mã lớp - 110px): `148290`, `148291`, `150104` (`#1C1917` SemiBold 13px).
- Cột 2 (Học phần gốc - 280px): `IT3080 — Cấu trúc Dữ liệu & Giải thuật` (Dòng phụ 12px `#57534E`: `3 Tín chỉ • Trường CNTT & TT`).
- Cột 3 (Học kỳ - 110px): Badge nền `#F5F5F4` viền `#E7E5E4` chữ `#1C1917` `2026.1`.
- Cột 4 (Giảng viên phụ trách - 220px): `TS. Nguyễn Văn A` (Dòng phụ 12px `#78716C`: `CB1024 • nguyenvana@hust.edu.vn`).
- Cột 5 (Sĩ số - 120px): `58 / 60 SV` (Thanh tiến độ ngang mỏng 4px nền `#E7E5E4`, phần lấp đầy màu đen `#18181B`).
- Cột 6 (Trạng thái lớp - 150px):
  * `Đang mở`: Pill nền `#F0FDF4`, viền `#BBF7D0`, chữ `#15803D`.
  * `Đã đóng / Lưu trữ`: Pill nền `#F5F5F4`, viền `#D6D3D1`, chữ `#57534E`.
- Cột 7 (Thao tác học vụ - 250px, căn phải, Gap 8px):
  * Nút 1: "Bàn giao GV (M1)" (Cao 32px, Padding 0 10px, nền `#FFFFFF`, viền `#D6D3D1`, chữ `#1C1917` 12px Medium).
  * Nút 2: "Ghi danh SV (M2)" (Cao 32px, Padding 0 10px, nền `#FFFFFF`, viền `#D6D3D1`, chữ `#1C1917` 12px Medium).
  * Nút 3: "Lưu trữ (M3)" (Cao 32px, Padding 0 10px, nền `#F5F5F4`, viền `#E7E5E4`, chữ `#57534E` 12px).

5. FIGMA COMPONENT SET & TRẠNG THÁI (5 STATES & MODALS)
- `State=SubTab-4-Classes`: Hiển thị bảng Lớp học phần như bố cục chính.
- `State=SubTab-2-Semesters`: Hiển thị bảng Học kỳ với công tắc chuyển đổi nguyên tử `isCurrent` (khi bật học kỳ `2026.1` làm kỳ hiện tại, hệ thống tự động tắt cờ `isCurrent` của kỳ `2025.2` theo đúng `FC.LMSC.QLDM.02`).
- `State=Modal-Handover-Lecturer (SCR-AD-02-M1)`: Modal bàn giao lớp học phần giữa kỳ cho giảng viên mới (rộng 500px). Có hộp thông báo nền `#FFFBEB` viền `#FDE68A` chữ `#B45309`: *"Khi xác nhận bàn giao lớp 148290 sang Giảng viên mới, hệ thống sẽ tự động thu hồi quyền chỉnh sửa và giải phóng mọi phiên khóa đề 15 phút (Editing Lock) của Giảng viên cũ."*
- `State=Modal-Batch-Enroll (SCR-AD-02-M2)`: Modal ghi danh sinh viên hàng loạt vào lớp (chọn từ danh sách hoặc tải file Excel MSSV, kèm tùy chọn gỡ sinh viên rút học phần mà vẫn giữ lịch sử bài nộp).
- `State=Modal-Archive-Class (SCR-AD-02-M3)`: Modal chốt sổ và chuyển lớp học phần sang trạng thái Lưu trữ chỉ đọc (Read-only) khi kết thúc học kỳ.

6. KIỂM ĐỊNH THIẾT KẾ (IMPECCABLE CRAFT FLOOR CHECKLIST)
- [x] Tuân thủ tuyệt đối bảng màu Warm Obsidian & Alabaster (#18181B / #FAFAF9 / #FFFFFF / #F5F5F4).
- [x] Không có bất kỳ sắc xanh công nghiệp, tím hay đỏ rượu nào.
- [x] Tái sử dụng 100% Header, Filter Input, Table Component và Button từ SCR-01 và SCR-AD-01.
- [x] Phản ánh đầy đủ 4 danh mục học vụ, quy tắc chuyển kỳ nguyên tử `isCurrent`, tín chỉ 1–10 và bàn giao giảng viên giữa kỳ.
```

---

## MÀN 2.2: `SCR-AD-03` — CẤU HÌNH HỆ THỐNG, FEATURE FLAGS & GIÁM SÁT MICROSERVICES

```text
FIGMA DESIGN PROMPT: WARM OBSIDIAN & ALABASTER EDITION (HUST GR2 — SCR-AD-03)

1. ART DIRECTION & PALETTE PHILOSOPHY
- Palette Theme: WARM OBSIDIAN & ALABASTER (Đen Than Chì & Giấy Ngà Ấm)
- Design Continuity & Asset Reuse (BẮT BUỘC): Kế thừa trọn vẹn phong cách điềm đạm của SCR-01 và SCR-AD-01. Tái sử dụng Header/AppTopBar, Card Surface #FFFFFF viền #E7E5E4, Input Container 44px, Primary Obsidian Button #18181B và Status Pill. Tuyệt đối không biến màn giám sát kỹ thuật thành giao diện "neon cyberpunk" hay xanh/tím công nghiệp — giữ nguyên nền giấy ngà #FAFAF9 và mực đen than chì #18181B.
- Screen Code: SCR-AD-03 — Cấu Hình Tham Số Hệ Thống, Feature Flags & Giám Sát 9 Microservices
- Surface Mode: OPERATE / SYSTEM CONTROL PANEL (Điều khiển công tắc tính năng AI theo phạm vi lớp học phần Whitelist, cấu hình hạn mức Quota LLM và theo dõi sức khỏe 9 dịch vụ Microservice).
- Kích thước Frame:
  * Desktop (Primary): 1440 x 900 px (Split 2 cột cân đối trong khung 1280px: Cột trái 628px Feature Flags & Quota / Cột phải 628px 9-Service Health & Queue Telemetry).

2. COLOR PALETTE: OBSIDIAN & WARM STONE (WCAG 2.2 AAA / AA Compliant)
- Brand & Primary Action:
  * Primary Button / Toggle ON Track: #18181B (Zinc 900 — Obsidian Black)
  * Primary Hover: #27272A (Zinc 800)
  * Focus Ring Token: 0 0 0 3px rgba(24, 24, 27, 0.15), Border: #18181B
- Warm Neutrals:
  * Page Global Background: #FAFAF9 (Stone 50)
  * Card Surface: #FFFFFF (Pure White)
  * Subtle Box / Tag Surface: #F5F5F4 (Stone 100)
  * Toggle OFF Track: #D6D3D1 (Stone 300)
  * Text Primary: #1C1917 (Stone 900 — 16:1)
  * Text Secondary: #57534E (Stone 600 — 7.0:1)
  * Text Placeholder: #78716C (Stone 500 — 4.6:1)
  * Border Subtle: #E7E5E4 (Stone 200)
- Functional Feedback:
  * Error / Service Down: Text #B91C1C, Background #FEF2F2, Border #FECACA
  * Warning / High Latency: Text #B45309, Background #FFFBEB, Border #FDE68A
  * Success / Healthy: Text #15803D, Background #F0FDF4, Border #BBF7D0

3. TYPOGRAPHY MATRIX (Inter — Bookish Precision)
- Page Title (H1): Inter SemiBold 24px / Line-height 32px (#1C1917).
- Panel Card Title (H2): Inter SemiBold 16px / Line-height 24px (#1C1917).
- Setting Label: Inter Medium 14px / Line-height 20px (#1C1917).
- Setting Description: Inter Regular 13px / Line-height 18px (#57534E).
- Metric & Service Latency: Inter Medium 13px / Line-height 18px (#1C1917).

4. BỐ CỤC CHI TIẾT (DESKTOP 1440 x 900 px)
PHẦN 1: TOPBAR & PAGE HEADER (Width 1280px)
- Topbar (56px): Tái sử dụng `Header/AppTopBar`, Breadcrumb: "CỔNG HỌC TẬP & KHẢO THÍ SỐ  /  Cấu hình hệ thống & Phân hệ AI".
- Page Header: Trái là H1 "Cấu hình Tham số Hệ thống & Giám sát Dịch vụ" (`#1C1917`); Phải là nút Primary "Lưu cấu hình hệ thống (M1)" (Cao 40px, nền `#18181B`, chữ `#FFFFFF`).

PHẦN 2: CỘT TRÁI (628px) — FEATURE FLAGS & WHITELIST LỚP HỌC PHẦN
- Card nền `#FFFFFF`, viền 1px `#E7E5E4`, bo góc 12px, Padding 24px, Gap 20px:
  * Tiêu đề Card: "Công tắc Phân hệ AI (Feature Flags) & Phạm vi Áp dụng" (`#1C1917`, 16px SemiBold).
  * Khối Flag 1 (`MD.TGAR` — Trợ giảng AI Hỏi đáp RAG):
    + Hàng ngang: Tên phân hệ + Switch Toggle đang BẬT (Nền `#18181B`, nút tròn trắng bên phải).
    + Ô cấu hình Whitelist mã lớp áp dụng (Nền `#F5F5F4`, viền `#D6D3D1`, bo góc 6px, Padding 10px): Hiển thị các chip mã lớp `[148290 ✕]` `[148291 ✕]` `[Tất cả lớp CNTT]` + nút `+ Thêm mã lớp`.
    + Hạn mức kèm theo: Input nhỏ "Giới hạn câu hỏi/SV/ngày: `20` câu".
  * Khối Flag 2 (`MD.QLTN` — Sinh đề Trắc nghiệm AI theo Bloom & CLO):
    + Switch Toggle đang BẬT (`#18181B`) • Hạn mức: "Số câu tối đa mỗi lần sinh: `30` câu" • "Thời gian khóa duyệt đề: `15` phút".
  * Khối Flag 3 (`MD.CBTL` — Chấm bài Tự luận AI theo Barem 10.0):
    + Switch Toggle đang BẬT (`#18181B`) • Tùy chọn phụ: "Nhận diện ảnh chụp bài viết tay OCR (Mở rộng GR3)" đang TẮT (Switch màu `#D6D3D1`, kèm nhãn `#57534E` "Đang phát triển").
  * Khối Flag 4 (`MD.LTHT` — Lộ trình Học tập Cá nhân hóa AI):
    + Switch Toggle đang BẬT (`#18181B`) • Hạn mức: "Số lần khởi tạo lộ trình mới tối đa/SV/kỳ: `03` lần".

PHẦN 3: CỘT PHẢI (628px) — GIÁM SÁT 9 MICROSERVICES & HẠN MỨC QUOTA LLM
- Card 1: Bảng Trạng thái Sức khỏe 9 Microservices (Nền `#FFFFFF`, viền 1px `#E7E5E4`, bo góc 12px, Padding 24px):
  * Header Card: "Trạng thái Kiến trúc Microservices (9 Services)" + Badge `#F0FDF4` chữ `#15803D` "Hệ thống ổn định • 99.95%".
  * Danh sách 9 dòng dịch vụ (Mỗi dòng cao 38px, viền dưới `#E7E5E4`):
    1. `API Gateway (Kong / Nginx)` — Latency `12 ms` — Pill `#F0FDF4` chữ `#15803D` `Healthy`
    2. `Auth & Identity Service` — Latency `18 ms` — Pill `Healthy`
    3. `Core LMS & Academic Service` — Latency `24 ms` — Pill `Healthy`
    4. `Document & PDF Ingestion Service` — Latency `42 ms` — Pill `Healthy`
    5. `AI Tutor RAG Service (Vector Qdrant)` — Latency `185 ms` — Pill `Healthy`
    6. `AI Quiz Generation Worker` — Latency `310 ms` — Pill `Healthy`
    7. `AI Essay Grading Worker` — Latency `420 ms` — Pill `#FFFBEB` chữ `#B45309` `High Load (Queue: 14)`
    8. `Adaptive Learning Path Service` — Latency `95 ms` — Pill `Healthy`
    9. `RabbitMQ Message Broker & Redis Lock` — Latency `8 ms` — Pill `Healthy`
- Card 2: Hạn mức Token / Quota LLM toàn trường trong ngày (Nền `#FFFFFF`, viền 1px `#E7E5E4`, bo góc 12px, Padding 20px):
  * Tiêu đề: "Sử dụng Hạn mức LLM API Hôm nay" • Số liệu: `4,820 / 10,000 Requests (48.2%)`.
  * Thanh tiến độ ngang cao 8px bo góc 4px nền `#F5F5F4`, phần đã dùng 48.2% màu `#18181B`.

5. FIGMA COMPONENT SET & TRẠNG THÁI (STATES & MODALS)
- `State=Default`: Toàn bộ 4 phân hệ AI cốt lõi đang bật, cờ OCR viết tay đang đóng băng ở trạng thái GR3.
- `State=Modal-Confirm-Config-Change (SCR-AD-03-M1)`: Modal xác nhận khi Admin tắt một Feature Flag hoặc thay đổi hạn mức Quota:
  * Nền `#FFFFFF`, rộng 460px, bo góc 12px, viền `#E7E5E4`.
  * Khung cảnh báo nền `#FFFBEB` viền `#FDE68A` chữ `#B45309`: *"Tắt phân hệ Sinh đề AI sẽ ẩn tính năng tạo đề mới nhưng vẫn cho phép Giảng viên hoàn tất các phiên duyệt đề đang khóa dở."*
  * Nút bấm: Nút đen `#18181B` "Xác nhận áp dụng" và nút trắng viền `#D6D3D1` "Hủy bỏ".

6. KIỂM ĐỊNH THIẾT KẾ (IMPECCABLE CRAFT FLOOR CHECKLIST)
- [x] Đúng 100% bảng màu Warm Obsidian & Alabaster (#18181B / #FAFAF9 / #FFFFFF / #F5F5F4).
- [x] Không dùng biểu đồ xanh/tím lòe loẹt; mọi thanh tiến độ và switch đều dùng màu đen than chì #18181B.
- [x] Tái sử dụng toàn bộ Header, Card, Input, Button và Modal Shell từ các màn trước.
- [x] Đủ 9 Microservices, Whitelist theo mã lớp học phần và hạn mức Quota đúng SRS `FC.LMSC.CHHT`.
```

---

# FLOW 03: KHÔNG GIAN LỚP HỌC, HỌC LIỆU & ĐỀ CƯƠNG CLO (`MD.LMSC` WORKSPACE)

---

## MÀN 3.1: `SCR-02` — BẢNG ĐIỀU KHIỂN LỚP HỌC PHẦN (COURSE DASHBOARD)

```text
FIGMA DESIGN PROMPT: WARM OBSIDIAN & ALABASTER EDITION (HUST GR2 — SCR-02)

1. ART DIRECTION & PALETTE PHILOSOPHY
- Palette Theme: WARM OBSIDIAN & ALABASTER (Đen Than Chì & Giấy Ngà Ấm)
- Design Continuity & Asset Reuse (BẮT BUỘC): Giữ nguyên không khí thư viện học thuật trầm tĩnh của màn SCR-01. Tái sử dụng Header/AppTopBar, Input Search 40px, Card Surface #FFFFFF viền #E7E5E4, Primary Button #18181B và Operational Badge. Các thẻ lớp học (Course Cards) sử dụng header màu đen than chì #18181B đồng bộ trực tiếp với Cột Trái của màn hình đăng nhập SCR-01.
- Screen Code: SCR-02 — Bảng Điều Khiển Lớp Học Phần (Student & Lecturer Course Dashboard)
- Surface Mode: OPERATE / ACADEMIC WORKSPACE HUB (Hiển thị danh sách các lớp học phần được phân công hoặc ghi danh trong học kỳ hiện hành, kèm danh sách hạn chót bài tập/kiểm tra sắp tới).
- Kích thước Frame:
  * Desktop (Primary): 1440 x 900 px (Topbar 56px + Layout 2 cột trong khung 1280px: Cột chính 880px Lưới Lớp học / Cột phải 368px Hạn chót học tập & Tác vụ nhanh).

2. COLOR PALETTE: OBSIDIAN & WARM STONE (WCAG 2.2 AAA / AA Compliant)
- Brand & Primary Action:
  * Primary Button / Course Card Header: #18181B (Zinc 900 — Obsidian Black)
  * Primary Hover: #27272A (Zinc 800)
  * Focus Ring Token: 0 0 0 3px rgba(24, 24, 27, 0.15), Border: #18181B
- Warm Neutrals:
  * Page Global Background: #FAFAF9 (Stone 50 — Trắng ngà ấm)
  * Card Surface: #FFFFFF (Pure White)
  * Subtle Box Surface: #F5F5F4 (Stone 100)
  * Text Primary: #1C1917 (Stone 900 — 16:1)
  * Text Secondary: #57534E (Stone 600 — 7.0:1)
  * Text Placeholder: #78716C (Stone 500 — 4.6:1)
  * Text On Dark Card Header: #F4F4F5 (Title), #D6D3D1 (Course Code)
  * Border Subtle: #E7E5E4 (Stone 200)
- Functional Feedback:
  * Urgent Deadline (<24h): Text #B91C1C, Background #FEF2F2, Border #FECACA
  * Upcoming Deadline: Text #B45309, Background #FFFBEB, Border #FDE68A
  * Completed: Text #15803D, Background #F0FDF4, Border #BBF7D0

3. TYPOGRAPHY MATRIX (Inter — Bookish Precision)
- Welcome Title (H1): Inter SemiBold 22px / Line-height 30px (#1C1917).
- Course Card Title (H2): Inter SemiBold 16px / Line-height 24px (#1C1917).
- Course Code Badge: Inter Medium 12px / Line-height 16px / Tracking 0.04em (#D6D3D1 trên nền #18181B).
- Body & Metadata: Inter Regular 13px / Line-height 20px (#57534E).
- Button & Link: Inter Medium 13px / Line-height 20px.

4. BỐ CỤC CHI TIẾT (DESKTOP 1440 x 900 px)
PHẦN 1: TOP NAVIGATION BAR (Chiều cao 56px)
- Tái sử dụng `Header/AppTopBar`: Logo BK `#18181B` + Tên hệ thống "CỔNG HỌC TẬP & KHẢO THÍ SỐ" + Dropdown chọn kỳ "Học kỳ 2026.1 (Hiện tại)" + Icon Chuông thông báo (kèm chấm đỏ `#B91C1C` báo 2 thông báo mới) + Avatar người dùng "TP" (`Phạm Xuân Tuấn • 20236010`).

PHẦN 2: BANNER TỔNG QUAN HỌC KỲ (Width 1280px, Card `#FFFFFF`, viền 1px `#E7E5E4`, bo góc 12px, Padding 20px 24px)
- Trái: H1 "Xin chào, Phạm Xuân Tuấn" (`#1C1917`) + Mô tả "Học kỳ 2026.1 • Bạn đang tham gia 04 lớp học phần và có 02 bài đánh giá sắp đến hạn trong tuần này." (`#57534E` 14px).
- Phải: Ô tìm kiếm nhanh lớp học (Rộng 280px, cao 40px, viền `#D6D3D1`, Placeholder "Tìm lớp học phần, mã môn...").

PHẦN 3: BỐ CỤC 2 CỘT (Width 1280px, Gap 32px)
CỘT TRÁI (880px): LƯỚI THẺ LỚP HỌC PHẦN (Grid 2 cột, Gap 20px)
- Mỗi Thẻ Lớp học phần (Nền `#FFFFFF`, viền 1px `#E7E5E4`, bo góc 12px, overflow hidden):
  * Dải Header Thẻ (Cao 76px, nền đen than chì `#18181B`, Padding 16px 20px):
    + Hàng trên: Badge mã lớp `LỚP 148290 • IT3080` (`#D6D3D1`, 12px Medium) + Pill nhỏ nền `rgba(255,255,255,0.08)` chữ `#F4F4F5` `3 Tín chỉ`.
    + Hàng dưới: Tên học phần "Cấu trúc Dữ liệu & Giải thuật" (`#F4F4F5`, 16px SemiBold).
  * Thân Thẻ (Padding 20px, Gap 14px):
    + Thông tin Giảng viên: Icon 'User' 16px `#78716C` + "Giảng viên: TS. Nguyễn Văn A" (`#57534E` 13px) + "Sĩ số: 58 SV".
    + Thanh Tiến độ Học tập: Label "Tiến độ hoàn thành lộ trình tuần: 68%" (`#1C1917` 12px Medium) + Thanh ngang cao 6px nền `#F5F5F4`, phần đạt màu `#18181B`.
    + Dải Thông báo trong lớp (Nền `#F5F5F4`, viền `#E7E5E4`, bo góc 6px, Padding 10px 12px): "05 học liệu PDF đã lập chỉ mục RAG • 01 bài tự luận đang mở nộp".
    + Chân Thẻ: Nút full-width "Vào Không gian Lớp học →" (Cao 38px, nền `#18181B`, chữ `#FFFFFF` 13px Medium, bo góc 6px).

CỘT PHẢI (368px): SIDEBAR HẠN CHÓT SẮP TỚI & THÔNG BÁO
- Card 1: "Hạn chót Học tập & Khảo thí" (Nền `#FFFFFF`, viền 1px `#E7E5E4`, bo góc 12px, Padding 20px, Gap 16px):
  * Mục 1 (Khẩn cấp): Khung nền `#FEF2F2` viền `#FECACA` bo góc 8px Padding 12px:
    + Badge `#B91C1C` "Còn 18 giờ • Hạn 23:59 30/11"
    + Tiêu đề: "Bài tự luận số 2: Phân tích cây cân bằng AVL" (`#1C1917` 13px SemiBold) • Lớp `148290`.
  * Mục 2 (Sắp tới): Khung nền `#FFFBEB` viền `#FDE68A` bo góc 8px Padding 12px:
    + Badge `#B45309` "Hạn 05/12/2026"
    + Tiêu đề: "Trắc nghiệm Kiểm chứng Năng lực Tuần 3" (`#1C1917` 13px SemiBold) • Lớp `148290`.
- Card 2: "Trạng thái Tài khoản & Hỗ trợ" (Nền `#F5F5F4`, viền 1px `#E7E5E4`, bo góc 10px, Padding 16px):
  * Text: "Hạn mức hỏi Trợ giảng AI hôm nay: Còn 18 / 20 lượt." (`#57534E` 12px).

5. FIGMA COMPONENT SET & TRẠNG THÁI (STATES)
- `State=Student-View`: Hiển thị tiến độ lộ trình cá nhân và hạn nộp bài của Sinh viên.
- `State=Lecturer-View`: Hiển thị số lượng bài nộp tự luận chờ duyệt chấm (`14 bài AI đã chấm chờ GV duyệt`) và số sinh viên có cờ cảnh báo trượt lộ trình (`02 SV cần trợ giúp`).
- `State=Empty-Semester`: Trạng thái đầu kỳ khi chưa có lớp học phần nào được phân công (hộp thông báo nền `#F5F5F4` viền `#E7E5E4` điềm đạm).

6. KIỂM ĐỊNH THIẾT KẾ (IMPECCABLE CRAFT FLOOR CHECKLIST)
- [x] Đồng bộ 100% bảng màu Warm Obsidian & Alabaster (#18181B / #FAFAF9 / #FFFFFF / #F5F5F4) với SCR-01.
- [x] Không dùng banner lớp học bảy sắc cầu vồng (xanh, tím, cam lòe loẹt) — thống nhất dùng Header Obsidian #18181B sang trọng.
- [x] Tái sử dụng Header/AppTopBar, Input Search và Button từ SCR-01.
```

---

## MÀN 3.2: `SCR-03` — KHÔNG GIAN LỚP HỌC 8 TAB & TAB 2 KHO HỌC LIỆU SỐ (`SCR-03-T2`)

```text
FIGMA DESIGN PROMPT: WARM OBSIDIAN & ALABASTER EDITION (HUST GR2 — SCR-03 & SCR-03-T2)

1. ART DIRECTION & PALETTE PHILOSOPHY
- Palette Theme: WARM OBSIDIAN & ALABASTER (Đen Than Chì & Giấy Ngà Ấm)
- Design Continuity & Asset Reuse (BẮT BUỘC): Kế thừa trực tiếp khung màn hình lớp học trong Figma (Node 9:1548) nhưng chuẩn hóa thành thanh điều hướng 8 Tab ngang chuẩn toàn dự án và áp dụng nghiêm ngặt bảng màu Warm Obsidian & Alabaster của SCR-01. Tái sử dụng Header/AppTopBar, Input Container, Button #18181B, Table Component và Status Pill.
- Screen Code: SCR-03 / SCR-03-T2 — Không Gian Lớp Học 8 Tab & Quản Lý Học Liệu Số Theo Chương
- Surface Mode: OPERATE / COURSE WORKSPACE (Tổ chức đề cương chương mục, tải lên học liệu PDF có lớp văn bản số hóa, kiểm tra điều kiện lập chỉ mục Vector RAG và xóa tài liệu an toàn 2 bước).
- Kích thước Frame:
  * Desktop (Primary): 1440 x 900 px (Topbar 56px + Class Banner & 8-Tab Navigation Bar 104px + Split Content 1280px: Cột trái 320px Cây Chương mục / Cột phải 936px Bảng Học liệu PDF).

2. COLOR PALETTE: OBSIDIAN & WARM STONE (WCAG 2.2 AAA / AA Compliant)
- Brand & Primary Action:
  * Primary Button / Active Tab / Selected Chapter: #18181B (Zinc 900 — Obsidian Black)
  * Primary Hover: #27272A (Zinc 800)
  * Focus Ring Token: 0 0 0 3px rgba(24, 24, 27, 0.15), Border: #18181B
- Warm Neutrals:
  * Page Global Background: #FAFAF9 (Stone 50)
  * Card / Panel Surface: #FFFFFF (Pure White)
  * Subtle Box / Table Header Surface: #F5F5F4 (Stone 100)
  * Text Primary: #1C1917 (Stone 900 — 16:1)
  * Text Secondary: #57534E (Stone 600 — 7.0:1)
  * Text Placeholder: #78716C (Stone 500 — 4.6:1)
  * Border Subtle: #E7E5E4 (Stone 200)
  * Border Input Default: #D6D3D1 (Stone 300)
- Functional Feedback:
  * Error / Scanned Image PDF (No Text Layer): Text #B91C1C, Background #FEF2F2, Border #FECACA
  * Warning / Indexing in Progress: Text #B45309, Background #FFFBEB, Border #FDE68A
  * Success / Text Layer Ready & Indexed: Text #15803D, Background #F0FDF4, Border #BBF7D0

3. TYPOGRAPHY MATRIX (Inter — Bookish Precision)
- Class Header Title (H1): Inter SemiBold 20px / Line-height 28px (#1C1917).
- Workspace Tab Item: Inter Medium 13px / Line-height 20px (Active: SemiBold #1C1917; Inactive: #57534E).
- Panel Title (H2): Inter SemiBold 16px / Line-height 24px (#1C1917).
- Chapter Item & Table Cell: Inter Medium 13px / Line-height 20px (#1C1917).
- Metadata / File Size: Inter Regular 12px / Line-height 16px (#57534E).

4. BỐ CỤC CHI TIẾT (DESKTOP 1440 x 900 px)
PHẦN 1: TOPBAR & THANH ĐIỀU HƯỚNG 8 TAB LỚP HỌC (MASTER COMPONENT `Navigation/WorkspaceTabs`)
- Topbar (56px): Tái sử dụng `Header/AppTopBar`, Breadcrumb: "CỔNG HỌC TẬP & KHẢO THÍ SỐ  /  Học kỳ 2026.1  /  Lớp 148290 (IT3080)".
- Class Header & 8-Tab Bar (Nền `#FFFFFF`, viền dưới 1px `#E7E5E4`, Padding ngang 80px):
  * Hàng thông tin lớp (Padding trên 16px): Tiêu đề "IT3080 — Cấu trúc Dữ liệu & Giải thuật (Lớp 148290)" (`#1C1917` 20px SemiBold) + Badge nền `#F5F5F4` viền `#E7E5E4` "Giảng viên: TS. Nguyễn Văn A • 58 Sinh viên".
  * Thanh 8 Tab ngang (Chiều cao 44px, Auto-layout Horizontal, Gap 24px):
    1. `1. Tổng quan & Thành viên` (`#57534E`)
    2. `2. Tài liệu học phần` (**Đang Active**: Chữ `#1C1917` SemiBold, gạch chân đáy 2px màu `#18181B`)
    3. `3. Chuẩn đầu ra (CLO)` (`#57534E`)
    4. `4. Trợ giảng AI` (`#57534E`)
    5. `5. Đề trắc nghiệm` (`#57534E`)
    6. `6. Bài tự luận` (`#57534E`)
    7. `7. Lộ trình học tập` (`#57534E`)
    8. `8. Báo cáo & FAQ` (`#57534E`)

PHẦN 2: NỘI DUNG TAB 2 — BỐ CỤC 2 CỘT (Width 1280px, Padding trên 24px, Gap 24px)
CỘT TRÁI (320px): DANH MỤC CHƯƠNG HỌC PHẦN (Card `#FFFFFF`, viền 1px `#E7E5E4`, bo góc 12px, Padding 16px)
- Header cột: "Cấu trúc Chương mục (05)" (`#1C1917` 15px SemiBold) + Nút nhỏ `+ Thêm chương` (`#1C1917` 12px Medium, viền `#D6D3D1`, bo góc 6px).
- Danh sách Chương (Auto-layout Vertical, Gap 8px):
  * Chương 1: Giới thiệu & Độ phức tạp thuật toán (02 tệp) — Nền `#FFFFFF`, chữ `#57534E`.
  * Chương 2: Danh sách liên kết & Mảng động (02 tệp) — Nền `#FFFFFF`, chữ `#57534E`.
  * Chương 3: Ngăn xếp, Hàng đợi & Đệ quy (01 tệp) — Nền `#FFFFFF`, chữ `#57534E`.
  * **Chương 4: Cây Nhị phân Tìm kiếm & Cây cân bằng AVL (03 tệp)** — **Đang chọn**: Nền đen than chì `#18181B`, chữ trắng ngà `#F4F4F5`, bo góc 8px, Padding 12px.
  * Chương 5: Đồ thị & Thuật toán đường đi ngắn nhất (02 tệp) — Nền `#FFFFFF`, chữ `#57534E`.

CỘT PHẢI (936px): KHO HỌC LIỆU SỐ CỦA CHƯƠNG 4 (Card `#FFFFFF`, viền 1px `#E7E5E4`, bo góc 12px)
- Header Kho học liệu (Padding 20px, viền dưới 1px `#E7E5E4`, Space-between):
  * Trái: H2 "Học liệu Chương 4: Cây Nhị phân Tìm kiếm & Cây cân bằng AVL" (`#1C1917`) + Phụ đề "Chỉ chấp nhận tệp PDF có lớp văn bản số hóa (Text-layer) ≤ 50MB để phục vụ trích dẫn Trợ giảng AI và Sinh đề." (`#57534E` 13px).
  * Phải: Nút Primary "+ Tải lên tài liệu PDF" (Cao 40px, nền `#18181B`, chữ `#FFFFFF`, bo góc 6px).
- Bảng Danh sách Tài liệu (4 dòng minh họa đầy đủ các trạng thái nghiệp vụ):
  * Dòng 1: `Slide_Chuong4_BST_AVL.pdf` (4.8 MB • 48 trang) — Kiểm tra Text-layer: Pill `#F0FDF4` chữ `#15803D` `✓ Text-layer hợp lệ` — Trạng thái RAG: `Đã lập chỉ mục (142 chunks)` — Thao tác: `[Xem PDF]` `[Thay thế bản mới]` `[Xóa (M3)]`.
  * Dòng 2: `Giao_trinh_CTDL_Chuong4_ChiTiet.pdf` (11.2 MB • 86 trang) — Pill `#F0FDF4` chữ `#15803D` `✓ Text-layer hợp lệ` — Trạng thái RAG: `Đã lập chỉ mục (218 chunks)` — Thao tác: `[Xem PDF]` `[Thay thế]` `[Xóa]`.
  * Dòng 3: `Bai_tap_Nang_cao_Xoay_Cay_AVL.pdf` (2.1 MB • 16 trang) — Pill `#FFFBEB` chữ `#B45309` `Đang bóc tách Vector (65%)` — Thao tác: `[Xem PDF]`.
  * Dòng 4 (Lỗi tệp scan ảnh): `Tai_lieu_Scan_Anh_Khong_OCR.pdf` (18.5 MB) — Nền dòng `#FEF2F2` — Pill `#FEF2F2` viền `#FECACA` chữ `#B91C1C` `✕ Lỗi [E-TR-04]: PDF thuần ảnh scan, thiếu lớp văn bản` — Thao tác: `[Tải lại bản có Text]` `[Gỡ bỏ]`.

5. FIGMA COMPONENT SET & TRẠNG THÁI (STATES & MODALS)
- `State=Tab1-Overview-Members`: Hiển thị thông tin đề cương tóm tắt và bảng danh sách 58 Sinh viên trong lớp.
- `State=Tab2-Materials-Default`: Hiển thị Cây chương mục và Bảng học liệu PDF như bố cục chính.
- `State=Modal-Delete-Document-2Step (SCR-03-M3)`: Modal xác nhận xóa học liệu 2 bước (rộng 460px):
  * Khung cảnh báo nền `#FEF2F2` viền `#FECACA` chữ `#B91C1C`: *"Xóa tệp Slide_Chuong4_BST_AVL.pdf sẽ đồng thời gỡ bỏ 142 đoạn vector khỏi Kho tri thức Trợ giảng AI. Các trích dẫn cũ của sinh viên sẽ tự động chuyển sang chế độ Lưu trữ văn bản tĩnh (Static Text Snapshot)."*
  * Nút bấm: Nút đỏ `#B91C1C` chữ trắng "Xác nhận xóa học liệu" và nút trắng viền `#D6D3D1` "Giữ lại".

6. KIỂM ĐỊNH THIẾT KẾ (IMPECCABLE CRAFT FLOOR CHECKLIST)
- [x] Chuẩn hóa thanh điều hướng lớp học thành 8 Tab đồng nhất toàn hệ thống.
- [x] Sử dụng đúng 100% bảng màu Warm Obsidian & Alabaster (#18181B / #FAFAF9 / #FFFFFF / #F5F5F4).
- [x] Không còn bất kỳ sắc tím, xanh công nghiệp hay đỏ rượu nào.
- [x] Hiển thị rõ ràng kiểm tra Text-layer PDF và lỗi tệp scan ảnh `E-TR-04`.
```

---

## MÀN 3.3: `SCR-03-T3` — QUẢN LÝ ĐỀ CƯƠNG & BỘ 3 BẢNG CHUẨN ĐẦU RA CLO

```text
FIGMA DESIGN PROMPT: WARM OBSIDIAN & ALABASTER EDITION (HUST GR2 — SCR-03-T3)

1. ART DIRECTION & PALETTE PHILOSOPHY
- Palette Theme: WARM OBSIDIAN & ALABASTER (Đen Than Chì & Giấy Ngà Ấm)
- Design Continuity & Asset Reuse (BẮT BUỘC): Kế thừa trực tiếp khung 8 Tab của màn SCR-03 (chuyển trạng thái Active sang Tab 3: `3. Chuẩn đầu ra (CLO)`). Tái sử dụng Header/AppTopBar, Navigation/WorkspaceTabs, Table Container #FFFFFF viền #E7E5E4, Input 40px và Primary Button #18181B.
- Screen Code: SCR-03-T3 — Thiết Lập Đề Cương & Bộ 3 Bảng Chuẩn Đầu Ra Học Phần (3-Table CLO Matrix)
- Surface Mode: OPERATE / ACADEMIC SYLLABUS MATRIX (Quản lý cấu trúc 3 bảng chuẩn đầu ra theo đúng mẫu đề cương đào tạo ĐHBK Hà Nội: Danh mục CLO, Ma trận ánh xạ CLO × Chương, và Ma trận trọng số đánh giá CLO).
- Kích thước Frame:
  * Desktop (Primary): 1440 x 1080 px (Topbar 56px + 8-Tab Bar 104px + Main Container 1280px chứa 3 Bảng chuẩn đầu ra xếp dọc, Gap 24px).

2. COLOR PALETTE: OBSIDIAN & WARM STONE (WCAG 2.2 AAA / AA Compliant)
- Brand & Primary Action:
  * Primary Button / Checked Matrix Cell: #18181B (Zinc 900 — Obsidian Black)
  * Primary Hover: #27272A (Zinc 800)
  * Focus Ring Token: 0 0 0 3px rgba(24, 24, 27, 0.15), Border: #18181B
- Warm Neutrals:
  * Page Global Background: #FAFAF9 (Stone 50)
  * Card / Table Surface: #FFFFFF (Pure White)
  * Table Header / Subtle Box Surface: #F5F5F4 (Stone 100)
  * Text Primary: #1C1917 (Stone 900 — 16:1)
  * Text Secondary: #57534E (Stone 600 — 7.0:1)
  * Border Subtle: #E7E5E4 (Stone 200)
  * Border Input Default: #D6D3D1 (Stone 300)
- Functional Feedback:
  * Error / Weight Mismatch (!= 100%): Text #B91C1C, Background #FEF2F2, Border #FECACA
  * Warning / Unmapped Chapter: Text #B45309, Background #FFFBEB, Border #FDE68A
  * Success / Valid 100% Matrix: Text #15803D, Background #F0FDF4, Border #BBF7D0

3. TYPOGRAPHY MATRIX (Inter — Bookish Precision)
- Section Title (H2): Inter SemiBold 16px / Line-height 24px (#1C1917).
- Table Header: Inter SemiBold 12px / Line-height 16px / Uppercase / Tracking 0.04em (#57534E).
- CLO Code: Inter SemiBold 13px / Line-height 20px (#1C1917).
- Table Body: Inter Regular 13px / Line-height 20px (#1C1917).

4. BỐ CỤC CHI TIẾT (DESKTOP 1440 x 1080 px)
PHẦN 1: HEADER TAB 3 & CÔNG CỤ BÓC TÁCH ĐỀ CƯƠNG (Width 1280px)
- Thanh 8 Tab: Tab `3. Chuẩn đầu ra (CLO)` đang Active (gạch chân 2px `#18181B`).
- Hàng Tiêu đề Tab:
  * Trái: H2 "Hệ thống Chuẩn đầu ra Học phần (Course Learning Outcomes — CLO)" (`#1C1917`) + Mô tả "Dữ liệu gốc bắt buộc để phân bổ câu hỏi Trắc nghiệm AI, chấm Barem Tự luận và theo dõi năng lực Lộ trình học tập." (`#57534E` 13px).
  * Phải (Gap 12px):
    + Nút Secondary: "Bóc tách CLO tự động từ PDF Đề cương (M1)" (Cao 40px, nền `#FFFFFF`, viền `#D6D3D1`, chữ `#1C1917`, Icon 'FileText' 16px `#57534E`).
    + Nút Primary: "+ Thêm chuẩn đầu ra CLO" (Cao 40px, nền `#18181B`, chữ `#FFFFFF`).

PHẦN 2: BẢNG 1 — DANH MỤC CHUẨN ĐẦU RA HỌC PHẦN (Card `#FFFFFF`, viền 1px `#E7E5E4`, bo góc 12px)
- Header Bảng 1 (Padding 16px 20px, nền `#F5F5F4`, viền dưới `#E7E5E4`): "BẢNG 1: DANH MỤC CHUẨN ĐẦU RA (CLO DEFINITIONS)" + Badge `#F0FDF4` chữ `#15803D` "03 CLO đã kích hoạt".
- Các cột: `Mã CLO (100px)` | `Mô tả năng lực cần đạt (680px)` | `Mức tư duy Bloom mục tiêu (220px)` | `Thao tác (140px)`:
  * `CLO1`: "Phân tích được độ phức tạp thời gian/không gian và cài đặt các cấu trúc dữ liệu tuyến tính." — Pill `#F5F5F4` viền `#D6D3D1` chữ `#1C1917` `Mức 2: Hiểu & Mức 3: Vận dụng`.
  * `CLO2`: "Thiết kế, cài đặt và cân bằng được các cấu trúc cây tìm kiếm nhị phân (BST, AVL) và bảng băm." — Pill `#F5F5F4` `Mức 3: Vận dụng & Mức 4: Phân tích`.
  * `CLO3`: "Vận dụng các thuật toán đồ thị để giải quyết bài toán tối ưu đường đi thực tế." — Pill `#F5F5F4` `Mức 4: Phân tích`.

PHẦN 3: BẢNG 2 & BẢNG 3 XẾP SONG SONG 2 CỘT (Width 1280px, Gap 24px)
- BẢNG 2 (Cột trái 628px — Card `#FFFFFF`, viền `#E7E5E4`, bo góc 12px): "BẢNG 2: MA TRẬN ÁNH XẠ CLO × CHƯƠNG HỌC PHẦN"
  * Bảng lưới: Hàng là `CLO1`, `CLO2`, `CLO3`; Cột là `Chương 1`, `Chương 2`, `Chương 3`, `Chương 4`, `Chương 5`.
  * Tại các ô giao điểm có ánh xạ: Hiển thị Checkbox vuông 18x18px nền đen `#18181B` có dấu tick trắng `✓` (tái sử dụng đúng Checkbox từ SCR-01). Chương 4 tick vào `CLO1` và `CLO2`.
- BẢNG 3 (Cột phải 628px — Card `#FFFFFF`, viền `#E7E5E4`, bo góc 12px): "BẢNG 3: TỶ TRỌNG ĐÁNH GIÁ THEO THÀNH PHẦN ĐIỂM"
  * Các cột: `Thành phần đánh giá` | `CLO1` | `CLO2` | `CLO3` | `Tổng trọng số`:
    + `Trắc nghiệm quá trình (30%)`: `10%` | `15%` | `5%` | `30%`
    + `Bài tập lớn Tự luận (30%)`: `5%` | `15%` | `10%` | `30%`
    + `Thi cuối kỳ (40%)`: `10%` | `15%` | `15%` | `40%`
  * Dòng Tổng cộng (Nền `#F5F5F4` chữ SemiBold `#1C1917`): `Tổng = 100%` (Kèm Pill `#F0FDF4` chữ `#15803D` `✓ Hợp lệ 100%`).

5. FIGMA COMPONENT SET & TRẠNG THÁI (STATES & MODALS)
- `State=Default`: Bộ 3 bảng CLO đầy đủ, tổng trọng số đạt 100%.
- `State=Modal-AI-Extract-Syllabus (SCR-03-M1)`: Modal cho phép tải lên file PDF Đề cương học phần, AI tự động gợi ý danh sách CLO1..CLOn dưới dạng bảng chỉnh sửa trước khi Giảng viên bấm "Lưu vào lớp học".
- `State=Modal-Confirm-CLO-Change (SCR-03-M2)`: Modal cảnh báo nền `#FFFBEB` viền `#FDE68A` chữ `#B45309` khi sửa CLO đang được gắn với câu hỏi trong Ngân hàng đề hoặc Barem tự luận.

6. KIỂM ĐỊNH THIẾT KẾ (IMPECCABLE CRAFT FLOOR CHECKLIST)
- [x] Giữ nguyên 100% bảng màu Warm Obsidian & Alabaster (#18181B / #FAFAF9 / #FFFFFF / #F5F5F4).
- [x] Không dùng bất kỳ sắc tím, xanh công nghiệp hay đỏ rượu nào (kể cả trên nút AI bóc tách đề cương — dùng nền trắng viền #D6D3D1 hoặc đen #18181B).
- [x] Thể hiện đầy đủ Bộ 3 Bảng CLO chuẩn học vụ ĐHBK Hà Nội.
```

---

# FLOW 04: TRỢ GIẢNG AI HỎI ĐÁP RAG & TRÍCH DẪN (`MD.TGAR`)

---

## MÀN 4.1: `SCR-TR-01` — KHÔNG GIAN HỎI ĐÁP TRỢ GIẢNG AI RAG & CHẾ ĐỘ SOCRATIC

```text
FIGMA DESIGN PROMPT: WARM OBSIDIAN & ALABASTER EDITION (HUST GR2 — SCR-TR-01)

1. ART DIRECTION & PALETTE PHILOSOPHY
- Palette Theme: WARM OBSIDIAN & ALABASTER (Đen Than Chì & Giấy Ngà Ấm)
- Design Continuity & Asset Reuse (BẮT BUỘC): Kế thừa trực tiếp Figma Node 10:333, khung 8 Tab của SCR-03 (Tab 4 `4. Trợ giảng AI` đang Active) và toàn bộ hệ thống màu của SCR-01. Tái sử dụng Header/AppTopBar, Navigation/WorkspaceTabs, Input Container 44px, Primary Button #18181B. Tuyệt đối KHÔNG dùng bong bóng chat xanh dương hay badge AI màu tím bóng bẩy — toàn bộ bong bóng chat của người dùng dùng màu đen than chì #18181B và thẻ trả lời AI dùng nền giấy trắng #FFFFFF viền đá ấm #E7E5E4 như trang sách học thuật.
- Screen Code: SCR-TR-01 — Không Gian Hỏi Đáp Trợ Giảng AI Theo Học Liệu Lớp (RAG Chat & Socratic Hinting)
- Surface Mode: OPERATE / ACADEMIC AI READING ROOM (Hỏi đáp bám sát học liệu PDF của lớp học phần, kèm thẻ trích dẫn số trang và chế độ gợi mở Socratic không giải hộ bài tập đang mở thi).
- Kích thước Frame:
  * Desktop (Primary): 1440 x 900 px (Topbar 56px + 8-Tab Bar 52px + Split Workspace 1440x792px: Cột trái 300px Lịch sử Phiên hỏi đáp & Quota / Cột phải 1140px Luồng Hội thoại Học thuật).

2. COLOR PALETTE: OBSIDIAN & WARM STONE (WCAG 2.2 AAA / AA Compliant)
- Brand & Primary Action:
  * User Message Bubble / Primary Button: #18181B (Zinc 900 — Obsidian Black)
  * Primary Hover: #27272A (Zinc 800)
  * Focus Ring Token: 0 0 0 3px rgba(24, 24, 27, 0.15), Border: #18181B
- Warm Neutrals:
  * Chat Stream Background: #FAFAF9 (Stone 50 — Trắng ngà ấm, đọc lâu không mỏi mắt)
  * AI Answer Card & Sidebar Surface: #FFFFFF (Pure White)
  * Citation Chip & Socratic Box Surface: #F5F5F4 (Stone 100)
  * Text Primary: #1C1917 (Stone 900 — 16:1)
  * Text Secondary: #57534E (Stone 600 — 7.0:1)
  * Text Placeholder: #78716C (Stone 500 — 4.6:1)
  * Text On User Bubble (#18181B): #F4F4F5 (Trắng ngà)
  * Border Subtle: #E7E5E4 (Stone 200)
  * Border Input Default: #D6D3D1 (Stone 300)
- Functional Feedback:
  * Error / Quota Exhausted: Text #B91C1C, Background #FEF2F2, Border #FECACA
  * Warning / Socratic Guardrail Notice: Text #B45309, Background #FFFBEB, Border #FDE68A
  * Success / Verified Citation: Text #15803D, Background #F0FDF4, Border #BBF7D0

3. TYPOGRAPHY MATRIX (Inter — Bookish Precision)
- Session Header Title: Inter SemiBold 16px / Line-height 24px (#1C1917).
- Message Body (AI & Student): Inter Regular 14px / Line-height 22px (#1C1917 trên nền sáng; #F4F4F5 trên nền #18181B).
- Citation Chip Text: Inter Medium 12px / Line-height 16px (#1C1917).
- Pedagogical Mode Tag: Inter SemiBold 11px / Line-height 16px / Uppercase / Tracking 0.04em.
- Helper / Quota Counter: Inter Regular 12px / Line-height 16px (#57534E).

4. BỐ CỤC CHI TIẾT (DESKTOP 1440 x 900 px)
PHẦN 1: SIDEBAR TRÁI — LỊCH SỬ PHIÊN HỎI ĐÁP & QUOTA (Width 300px, Nền `#FFFFFF`, viền phải 1px `#E7E5E4`, Padding 16px)
- Nút "+ Cuộc hội thoại mới" (Full-width 268px, cao 40px, nền `#18181B`, chữ `#FFFFFF` 13px Medium, bo góc 6px).
- Ô tìm kiếm phiên chat (Cao 36px, viền `#D6D3D1`, Placeholder "Tìm trong lịch sử hỏi đáp...").
- Danh sách phiên hội thoại (Auto-layout Vertical, Gap 6px):
  * Phiên đang chọn: Nền `#F5F5F4`, viền 1px `#18181B`, bo góc 8px, Padding 10px 12px:
    + Tiêu đề: "Cân bằng cây AVL & Phép xoay kép LR" (`#1C1917` 13px SemiBold).
    + Thời gian: "Hôm nay, 14:20 • Chương 4" (`#57534E` 11px) + Icon 'Edit-2' và 'Trash-2' 14px `#78716C`.
  * Các phiên trước: "Độ phức tạp thuật toán QuickSort", "Phân biệt Ngăn xếp và Hàng đợi" (`#57534E` 13px).
- Khung Hạn mức Hỏi đáp ở đáy Sidebar (Nền `#F5F5F4`, viền 1px `#E7E5E4`, bo góc 8px, Padding 12px):
  * Hàng chữ: "Hạn mức câu hỏi hôm nay" (`#57534E` 12px) • `Còn 18 / 20 câu` (`#1C1917` 12px SemiBold).
  * Thanh tiến độ mỏng 4px nền `#E7E5E4`, phần còn lại màu `#18181B`.
  * Ghi chú: "Tự động đặt lại lúc 00:00 mỗi ngày." (`#78716C` 11px).

PHẦN 2: KHU VỰC LUỒNG HỘI THOẠI CHÍNH (Width 1140px, Nền `#FAFAF9`)
- Thanh Header Phiên Chat (Cao 52px, nền `#FFFFFF`, viền dưới 1px `#E7E5E4`, Padding 0 28px, Space-between):
  * Trái: Tiêu đề "Cân bằng cây AVL & Phép xoay kép LR" (`#1C1917` 16px SemiBold) + Pill nền `#F5F5F4` viền `#D6D3D1` chữ `#44403C` "Phạm vi: 05 Học liệu PDF Lớp 148290".
  * Phải: Nút "Mở chế độ Đối chiếu PDF 2 Cột (SCR-TR-02) →" (Cao 34px, nền `#18181B`, chữ `#FFFFFF` 12px Medium, bo góc 6px).
- Luồng Tin nhắn (Max-width 840px căn giữa, Padding 24px 0, Gap 20px):
  * **Tin nhắn Sinh viên 1** (Căn phải, Max-width 560px): Bong bóng nền đen than chì `#18181B`, chữ trắng ngà `#F4F4F5`, bo góc 12px, Padding 14px 18px: *"Khi nào cây AVL cần thực hiện phép xoay kép Trái-Phải (LR) và độ phức tạp của thao tác này là bao nhiêu?"*
  * **Thẻ Trả lời của Trợ giảng AI 1** (Căn trái, Full-width 840px, Card nền `#FFFFFF`, viền 1px `#E7E5E4`, bo góc 12px, Padding 20px, Gap 14px):
    + Hàng Nhãn Sư phạm: Pill nền `#F0FDF4` viền `#BBF7D0` chữ `#15803D` `[GIẢI THÍCH LÝ THUYẾT • CÓ TRÍCH DẪN HỌC LIỆU]`.
    + Nội dung trả lời (`#1C1917` 14px, Line-height 22px): Giải thích điều kiện mất cân bằng `BF(node) = +2` và `BF(left_child) = -1`, thực hiện xoay trái tại nút con rồi xoay phải tại nút gốc với độ phức tạp thời gian `O(1)`.
    + Cụm Thẻ Trích dẫn Nguồn (Auto-layout ngang, Gap 8px):
      * Chip 1 (Nền `#F5F5F4`, viền 1px `#18181B`, bo góc 6px, Padding 6px 12px, chữ `#1C1917` 12px Medium): `[1] Slide_Chuong4_BST_AVL.pdf • Trang 18, Mục 4.3 (Bấm để mở trang PDF →)`
      * Chip 2 (Nền `#F5F5F4`, viền 1px `#D6D3D1`, bo góc 6px, Padding 6px 12px, chữ `#57534E` 12px): `[2] Giao_trinh_CTDL_Chuong4.pdf • Trang 42`
    + Thanh Đánh giá Phản hồi (`SCR-TR-01-FB` — Viền trên 1px `#E7E5E4`, Padding trên 12px, Space-between):
      * Trái: "Câu trả lời này có giúp bạn hiểu bài hơn không?" (`#57534E` 12px).
      * Phải: Nút `[Hữu ích]` và nút `[Chưa chính xác / Khó hiểu]` (Khi bấm mở khay 3 chip lý do: `Trích dẫn sai trang`, `Giải thích khó hiểu`, `Thiếu ý trọng tâm`).
  * **Thẻ Trả lời AI 2 — Chế độ Socratic (`BR-08`)**: Khi sinh viên chép nguyên câu hỏi trong Bài tập tự luận đang mở hạn nộp để nhờ giải hộ:
    + Card nền `#FFFFFF`, viền trái dày 4px màu `#B45309`, viền bao `#FDE68A`, bo góc 12px, Padding 18px:
    + Badge nền `#FFFBEB` viền `#FDE68A` chữ `#B45309`: `[CHẾ ĐỘ GỢI MỞ SOCRATIC — KHÔNG GIẢI HỘ BÀI KIỂM TRA ĐANG MỞ (BR-08)]`.
    + Nội dung: *"Câu hỏi này trùng với Bài tự luận số 2 đang trong thời gian mở nộp. Trợ giảng AI không cung cấp lời giải trực tiếp, nhưng gợi ý bạn xem lại công thức tính hệ số cân bằng tại Trang 18 và thử vẽ cây sau khi chèn khóa 25."*

PHẦN 3: KHUNG NHẬP CÂU HỎI Ở ĐÁY MÀN HÌNH (Nền `#FFFFFF`, viền trên 1px `#E7E5E4`, Padding 16px 28px)
- Khung Input trung tâm (Max-width 840px, chiều cao 52px, nền `#FFFFFF`, viền 1px `#D6D3D1`, focus `#18181B`, bo góc 8px, Padding 0 16px, Space-between):
  * Placeholder (`#78716C` 14px): "Đặt câu hỏi về bài giảng trong lớp (tối thiểu 5 ký tự, tối đa 1.000 ký tự)..."
  * Cụm Phải: Bộ đếm ký tự `68 / 1000` (`#78716C` 12px) + Nút "Gửi câu hỏi" (Cao 36px, Padding 0 16px, nền `#18181B`, chữ `#FFFFFF` 13px Medium, bo góc 6px).
  * *(Quy tắc nghiệp vụ bất biến `FC.TGAR.HDS.01`: Tuyệt đối KHÔNG có icon kẹp ghim đính kèm tệp và KHÔNG có icon `@mention`, vì hệ thống tự động truy vấn trên kho PDF của lớp).*

5. FIGMA COMPONENT SET & TRẠNG THÁI (STATES & MODALS)
- `State=Default`: Hiển thị hội thoại giải thích lý thuyết và hội thoại gợi mở Socratic.
- `State=Out-Of-Scope-Fallback`: Thẻ trả lời với nhãn nền `#F5F5F4` viền `#D6D3D1` chữ `#44403C` `[NGOÀI PHẠM VI TÀI LIỆU LỚP HỌC]` khi câu hỏi không nằm trong PDF của lớp.
- `State=Negative-Feedback-Expanded (SCR-TR-01-FB)`: Mở rộng 3 nút chọn lý do phản hồi tiêu cực (`Trích dẫn sai trang`, `Giải thích khó hiểu`, `Chưa đủ ý`) ngay dưới chân thẻ tin nhắn.
- `State=Quota-Exhausted (E-TR-03)`: Khung nhập câu hỏi chuyển sang trạng thái khóa nền `#F5F5F4`, hiển thị thông báo `#B91C1C`: "Bạn đã sử dụng hết 20/20 lượt hỏi trong ngày. Hạn mức sẽ mở lại vào 00:00 ngày mai."

6. KIỂM ĐỊNH THIẾT KẾ (IMPECCABLE CRAFT FLOOR CHECKLIST)
- [x] Đúng 100% bảng màu Warm Obsidian & Alabaster (#18181B / #FAFAF9 / #FFFFFF / #F5F5F4).
- [x] Loại bỏ hoàn toàn màu tím AI và xanh dương chat truyền thống.
- [x] Đã gỡ bỏ hoàn toàn icon đính kèm tệp và `@mention` ở thanh chat theo đúng SRS `FC.TGAR.HDS`.
- [x] Thể hiện đầy đủ 3 nhãn sư phạm (Có trích dẫn, Gợi mở Socratic, Ngoài phạm vi tài liệu) và đánh giá phản hồi 3 lý do.
```

---

## MÀN 4.2: `SCR-TR-02` — CHẾ ĐỘ ĐỐI CHIẾU SONG SONG 2 CỘT (DUAL-PANE CHAT & PDF VIEWER)

```text
FIGMA DESIGN PROMPT: WARM OBSIDIAN & ALABASTER EDITION (HUST GR2 — SCR-TR-02)

1. ART DIRECTION & PALETTE PHILOSOPHY
- Palette Theme: WARM OBSIDIAN & ALABASTER (Đen Than Chì & Giấy Ngà Ấm)
- Design Continuity & Asset Reuse (BẮT BUỘC): Kế thừa trực tiếp Figma Node 10:438 và màn SCR-TR-01. Tái sử dụng Header/AppTopBar, Chat Bubble #18181B, AI Card #FFFFFF, Input Container và Button. Cột phải là trình đọc trang sách PDF học thuật trên nền than chì #18181B với vùng đoạn văn trích dẫn được tô sáng màu hổ phách ấm (#FFFBEB viền #B45309).
- Screen Code: SCR-TR-02 — Không Gian Đối Chiếu Trích Dẫn PDF Song Song (50/50 Dual-Pane Citation Verifier)
- Surface Mode: OPERATE / ACADEMIC CITATION VERIFICATION (Mở tự động khi sinh viên bấm vào thẻ trích dẫn `[1]` ở màn SCR-TR-01; tự động cuộn tới đúng trang PDF, tô sáng đoạn văn bản gốc và cho phép bôi đen đoạn văn trên PDF để hỏi sâu thêm).
- Kích thước Frame:
  * Desktop (Primary): 1440 x 900 px (Topbar 56px + Split 2 cột: Cột trái 540px Luồng Chat Thu gọn / Cột phải 900px Trình đọc PDF Học thuật).

2. COLOR PALETTE: OBSIDIAN & WARM STONE (WCAG 2.2 AAA / AA Compliant)
- Brand & Primary Action:
  * Primary Button / PDF Toolbar / Floating Selection Popover: #18181B (Zinc 900 — Obsidian Black)
  * Primary Hover: #27272A (Zinc 800)
- Warm Neutrals:
  * Left Chat Background: #FAFAF9 (Stone 50)
  * PDF Canvas Well Background: #27272A (Zinc 800 — Nền khung đọc tài liệu trầm tĩnh)
  * PDF Page Sheet Surface: #FFFFFF (Pure White — Trang giấy tài liệu sắc nét)
  * Text Primary: #1C1917 (Stone 900 — 16:1)
  * Text Secondary: #57534E (Stone 600 — 7.0:1)
  * Border Subtle: #E7E5E4 (Stone 200)
- Functional Feedback & Citation Highlight:
  * Citation Highlight Box on PDF: Background #FFFBEB (Warm Amber Tint), Left Border 4px #B45309, Label Text #B45309
  * Warning / Static Text Snapshot Fallback: Background #FFFBEB, Border #FDE68A, Text #B45309

3. TYPOGRAPHY MATRIX (Inter — Bookish Precision)
- PDF Toolbar Filename: Inter Medium 13px / Line-height 20px (#F4F4F5).
- PDF Document Heading: Inter SemiBold 18px / Line-height 26px (#1C1917).
- PDF Document Body: Inter Regular 14px / Line-height 24px (#1C1917).
- Citation Match Tag: Inter SemiBold 11px / Line-height 16px / Uppercase (#B45309).

4. BỐ CỤC CHI TIẾT (DESKTOP 1440 x 900 px)
PHẦN 1: CỘT TRÁI — LUỒNG HỘI THOẠI ĐANG ĐỐI CHIẾU (Width 540px, Nền `#FAFAF9`, viền phải 1px `#E7E5E4`)
- Header cột trái (Cao 48px, nền `#FFFFFF`, viền dưới `#E7E5E4`, Padding 0 20px): Tiêu đề "Hội thoại đang đối chiếu" (`#1C1917` 14px SemiBold).
- Thẻ Trả lời AI (Card `#FFFFFF`, viền `#E7E5E4`, bo góc 10px, Padding 16px):
  * Thẻ trích dẫn `[1] Slide_Chuong4_BST_AVL.pdf • Trang 18, Mục 4.3` đang ở trạng thái **Active** (Nền `#18181B`, chữ `#F4F4F5`).
- Hộp Dự phòng Văn bản Tĩnh (`Static Text Snapshot` — Nền `#FFFBEB`, viền 1px `#FDE68A`, bo góc 8px, Padding 12px):
  * Tiêu đề nhỏ (`#B45309` 12px SemiBold): "Bản lưu đoạn trích gốc (Static Snapshot — Phòng khi tệp PDF bị giảng viên cập nhật/xóa)".
  * Nội dung trích nguyên văn chữ nghiêng `#44403C` 12px.
- Khung nhập câu hỏi tiếp theo ở đáy cột trái (Cao 52px, nền `#FFFFFF`, viền `#D6D3D1`).

PHẦN 2: CỘT PHẢI — TRÌNH XEM TÀI LIỆU PDF & TÔ SÁNG TRÍCH DẪN (Width 900px, Nền `#27272A`)
- Thanh Công cụ PDF (Cao 48px, nền `#18181B`, viền dưới `rgba(255,255,255,0.12)`, Padding 0 20px, Space-between):
  * Trái: Tên tệp `Slide_Chuong4_BST_AVL.pdf` (`#F4F4F5` 13px Medium) + Pill nhỏ nền `rgba(255,255,255,0.08)` chữ `#D6D3D1` `Đã xác thực Text-layer`.
  * Giữa: Cụm điều hướng trang `[◀]  Trang 18 / 48  [▶]` (`#F4F4F5` 13px) + `[- 100% +]`.
  * Phải: Nút "✕ Đóng chế độ đối chiếu" (Cao 30px, Padding 0 12px, nền `rgba(255,255,255,0.08)`, chữ `#F4F4F5` 12px, bo góc 6px).
- Trang Giấy PDF Số hóa (Width 740px căn giữa trên nền `#27272A`, nền trang giấy `#FFFFFF`, Padding 48px 56px, bo góc 4px):
  * Tiêu đề mục trong trang: "4.3. Các Phép Xoay Cân Bằng Cây AVL (Single & Double Rotations)" (`#1C1917` 18px SemiBold).
  * Đoạn văn 1 bình thường (`#44403C` 14px).
  * **Vùng Đoạn Văn Bản Được Trích Dẫn (Highlighted Evidence Block)**:
    + Khung nền `#FFFBEB`, viền trái dày 4px màu `#B45309`, viền bao 1px `#FDE68A`, bo góc phải 6px, Padding 14px 16px:
    + Nhãn đỉnh khung: `★ VÙNG TRÍCH DẪN [1] • TRANG 18 • ĐỘ TƯƠNG ĐỒNG NGỮ NGHĨA 0.94` (`#B45309` 11px SemiBold).
    + Nội dung đoạn văn gốc khớp với câu trả lời của AI (`#1C1917` 14px Medium).
  * **Popover Tương tác Khi Bôi Đen Văn Bản (`FC.TGAR.TDP.06`)**:
    + Ngay phía trên câu văn đang được sinh viên bôi đen chọn thêm, hiển thị thanh nổi nền đen than chì `#18181B` chữ `#F4F4F5` bo góc 6px Padding 6px 12px, bóng đổ nhẹ:
    + Nội dung nút: `Hỏi thêm Trợ giảng AI về đoạn văn đã chọn →`

5. FIGMA COMPONENT SET & TRẠNG THÁI (STATES)
- `State=Active-PDF-Highlight`: Cuộn tự động tới Trang 18 và tô sáng vùng trích dẫn màu `#FFFBEB` viền `#B45309`.
- `State=Text-Selection-Popover`: Hiển thị nút nổi `#18181B` "Hỏi thêm Trợ giảng AI về đoạn văn đã chọn" ngay trên vùng bôi đen.
- `State=Deleted-PDF-Snapshot-Fallback`: Khi tệp PDF gốc đã bị xóa, cột phải hiển thị bản lưu văn bản tĩnh (`Static Text Snapshot`) trên nền giấy `#FFFFFF` kèm thông báo `#B45309` để sinh viên không bị mất ngữ cảnh ôn tập.

6. KIỂM ĐỊNH THIẾT KẾ (IMPECCABLE CRAFT FLOOR CHECKLIST)
- [x] Đúng 100% bảng màu Warm Obsidian & Alabaster (#18181B / #27272A / #FAFAF9 / #FFFFFF / #FFFBEB).
- [x] Không dùng bất kỳ sắc xanh công nghiệp hay tím nào cho vùng highlight hoặc popover.
- [x] Đáp ứng trọn vẹn nghiệp vụ đối chiếu trích dẫn, bôi đen hỏi tiếp và dự phòng Static Text Snapshot.
```

---

## MÀN 4.3: `SCR-TR-03` & `SCR-TR-04` — QUẢN TRỊ KHO TRI THỨC RAG & THỐNG KÊ HỎI ĐÁP LỚP HỌC

```text
FIGMA DESIGN PROMPT: WARM OBSIDIAN & ALABASTER EDITION (HUST GR2 — SCR-TR-03 & SCR-TR-04)

1. ART DIRECTION & PALETTE PHILOSOPHY
- Palette Theme: WARM OBSIDIAN & ALABASTER (Đen Than Chì & Giấy Ngà Ấm)
- Design Continuity & Asset Reuse (BẮT BUỘC): Kế thừa trực tiếp Figma Node 46:490 (SCR-TR-03) và Node 53:506 (SCR-TR-04), đặt trong khung 8 Tab của lớp học SCR-03. Tái sử dụng 100% Header/AppTopBar, Navigation/WorkspaceTabs, Metric Cards, Table Component, Primary Button #18181B và Status Pill.
- Screen Code: SCR-TR-03 (Quản Trị Kho Tri Thức Vector RAG) & SCR-TR-04 (Thống Kê Chủ Đề Hỏi Đáp & FAQ Lớp Học)
- Surface Mode: OPERATE / LECTURER AI KNOWLEDGE & ANALYTICS WORKBENCH
- Kích thước Frame:
  * Desktop (Primary): 1440 x 900 px (Topbar 56px + 8-Tab Bar 104px + Main Container 1280px).

2. COLOR PALETTE: OBSIDIAN & WARM STONE (WCAG 2.2 AAA / AA Compliant)
- Brand & Primary Action:
  * Primary Button / Bar Chart Fill: #18181B (Zinc 900 — Obsidian Black)
  * Primary Hover: #27272A (Zinc 800)
- Warm Neutrals:
  * Page Global Background: #FAFAF9 (Stone 50)
  * Card / Table Surface: #FFFFFF (Pure White)
  * Subtle Box / Table Header Surface: #F5F5F4 (Stone 100)
  * Text Primary: #1C1917 (Stone 900 — 16:1)
  * Text Secondary: #57534E (Stone 600 — 7.0:1)
  * Border Subtle: #E7E5E4 (Stone 200)
- Functional Feedback:
  * Error / Scan Error E-TR-04: Text #B91C1C, Background #FEF2F2, Border #FECACA
  * Warning / High Dislike Topic: Text #B45309, Background #FFFBEB, Border #FDE68A
  * Success / Indexed Vector Ready: Text #15803D, Background #F0FDF4, Border #BBF7D0

3. TYPOGRAPHY MATRIX (Inter — Bookish Precision)
- Section Title (H1/H2): Inter SemiBold 18px / Line-height 26px (#1C1917).
- Metric Number: Inter SemiBold 24px / Line-height 32px (#1C1917).
- Table Header: Inter SemiBold 12px / Line-height 16px / Uppercase (#57534E).
- Table Cell & Chart Label: Inter Medium 13px / Line-height 20px (#1C1917).

4. BỐ CỤC CHI TIẾT (DESKTOP 1440 x 900 px)
KHỐI A (`SCR-TR-03`): QUẢN TRỊ KHO TRI THỨC VECTOR RAG CỦA LỚP (Card `#FFFFFF`, viền `#E7E5E4`, bo góc 12px, Padding 24px)
- Header Kho RAG:
  * Trái: H2 "Kho Tri thức Học liệu RAG — Lớp 148290" (`#1C1917`) + Pill `#F0FDF4` chữ `#15803D` "Sẵn sàng phục vụ • 360 Vector Chunks".
  * Phải: Nút "+ Bổ sung học liệu PDF vào RAG (M1)" (Cao 38px, nền `#18181B`, chữ `#FFFFFF`).
- Bảng Trạng thái Lập chỉ mục Học liệu:
  * Cột: `Tên tệp PDF` | `Chương` | `Dung lượng & Số trang` | `Số đoạn Vector (Chunks)` | `Trạng thái Chỉ mục RAG` | `Thao tác`:
    + Dòng 1: `Slide_Chuong4_BST_AVL.pdf` | `Chương 4` | `4.8 MB • 48 trang` | `142 chunks` | Pill `#F0FDF4` chữ `#15803D` `● Đã lập chỉ mục` | `[Cập nhật bản mới (M1)] [Gỡ chỉ mục (M2)]`.
    + Dòng 2: `Tai_lieu_Scan_Thieu_OCR.pdf` | `Chương 4` | `18.5 MB • 32 trang` | `0 chunks` | Pill `#FEF2F2` viền `#FECACA` chữ `#B91C1C` `✕ Lỗi [E-TR-04]: Tệp scan ảnh không có lớp văn bản` | `[Tải lại tệp chuẩn] [Xóa]`.

KHỐI B (`SCR-TR-04` — Tab 8 Báo cáo & FAQ): THỐNG KÊ HỎI ĐÁP ẨN DANH & NGÂN HÀNG FAQ LỚP HỌC (Grid 2 cột, Gap 24px)
- Cột Trái (628px — Card `#FFFFFF`, viền `#E7E5E4`, bo góc 12px, Padding 20px):
  * Tiêu đề: "Chủ đề Sinh viên Hỏi nhiều nhất trong Tuần (Tổng hợp Ẩn danh)" (`#1C1917` 16px SemiBold).
  * Biểu đồ thanh ngang tối giản (Thanh màu đen than chì `#18181B` trên nền `#F5F5F4`):
    1. `Chương 4: Phép xoay kép LR/RL cây AVL` — `84 lượt hỏi` (Kèm nhãn cảnh báo `#FFFBEB` chữ `#B45309`: `18% phản hồi "Khó hiểu"`).
    2. `Chương 4: Xóa nút có 2 con trên cây BST` — `52 lượt hỏi`.
    3. `Chương 3: Khử đệ quy bằng Ngăn xếp` — `31 lượt hỏi`.
- Cột Phải (628px — Card `#FFFFFF`, viền `#E7E5E4`, bo góc 12px, Padding 20px):
  * Header: "Ngân hàng Hỏi - Đáp Chuẩn của Lớp (Pinned FAQ)" + Badge `#F5F5F4` viền `#D6D3D1` chữ `#57534E` "Đang phát triển (Mở rộng GR3)".
  * Danh sách các câu trả lời mẫu đã được Giảng viên kiểm duyệt và ghim làm chuẩn tham khảo chung cho cả lớp.

5. FIGMA COMPONENT SET & TRẠNG THÁI (STATES & MODALS)
- `State=Modal-Replace-Vector-Doc (SCR-TR-03-M1)`: Modal xác nhận thay thế tệp PDF mới và tự động tái lập chỉ mục Vector ngầm qua RabbitMQ.
- `State=Modal-Remove-Vector-Doc (SCR-TR-03-M2)`: Modal xác nhận gỡ học liệu khỏi kho RAG (giữ nguyên các trích dẫn cũ dưới dạng Static Text Snapshot).

6. KIỂM ĐỊNH THIẾT KẾ (IMPECCABLE CRAFT FLOOR CHECKLIST)
- [x] Đúng 100% bảng màu Warm Obsidian & Alabaster (#18181B / #FAFAF9 / #FFFFFF / #F5F5F4).
- [x] Đã sửa mã lỗi tệp scan ảnh thành đúng `E-TR-04` theo SRS `FC.TGAR.KTK`.
- [x] Tái sử dụng toàn bộ Table, Badge và Modal Shell từ các màn trước.
```

---

# FLOW 05: SINH ĐỀ TRẮC NGHIỆM AI, NGÂN HÀNG CÂU HỎI & LÀM BÀI (`MD.QLTN`)

---

## MÀN 5.1: `SCR-QG-01` — CẤU HÌNH SINH CÂU HỎI TRẮC NGHIỆM AI (MA TRẬN BLOOM & KHỐI 2B CLO)

```text
FIGMA DESIGN PROMPT: WARM OBSIDIAN & ALABASTER EDITION (HUST GR2 — SCR-QG-01)

1. ART DIRECTION & PALETTE PHILOSOPHY
- Palette Theme: WARM OBSIDIAN & ALABASTER (Đen Than Chì & Giấy Ngà Ấm)
- Design Continuity & Asset Reuse (BẮT BUỘC): Kế thừa trực tiếp Figma Node 43:416, khung 8 Tab của lớp học SCR-03 (Tab 5 `5. Đề trắc nghiệm` đang Active) và toàn bộ hệ thống màu của SCR-01. Tái sử dụng Header/AppTopBar, Navigation/WorkspaceTabs, Input Container 44px, Primary Obsidian Button #18181B. Bổ sung đầy đủ Khối 2b (Phân bổ số câu theo Chuẩn đầu ra CLO) và Khay theo dõi tiến độ sinh đề ngầm (Background Job Drawer) bằng đúng bảng màu đá ấm #FAFAF9 / #18181B.
- Screen Code: SCR-QG-01 — Cấu Hình Sinh Bộ Câu Hỏi Trắc Nghiệm Tự Động Bằng AI
- Surface Mode: OPERATE / ASSESSMENT AUTHORING WORKBENCH (Thiết lập nguồn tài liệu PDF, ràng buộc kép Tổng câu Bloom = Tổng câu CLO = Tổng câu yêu cầu ≤ 30 câu theo BR-37, gửi tác vụ bất đồng bộ qua RabbitMQ).
- Kích thước Frame:
  * Desktop (Primary): 1440 x 960 px (Topbar 56px + 8-Tab Bar 104px + Split Layout 1280px: Cột chính 880px Form Cấu hình 3 Khối / Cột phải 376px Khay Tiến độ Sinh đề Ngầm `SCR-QG-01-D1`).

2. COLOR PALETTE: OBSIDIAN & WARM STONE (WCAG 2.2 AAA / AA Compliant)
- Brand & Primary Action:
  * Primary Button / Active Border / Progress Bar Fill: #18181B (Zinc 900 — Obsidian Black)
  * Primary Hover: #27272A (Zinc 800)
  * Focus Ring Token: 0 0 0 3px rgba(24, 24, 27, 0.15), Border: #18181B
- Warm Neutrals:
  * Page Global Background: #FAFAF9 (Stone 50)
  * Form Card & Drawer Surface: #FFFFFF (Pure White)
  * Subtle Box / Counter Surface: #F5F5F4 (Stone 100)
  * Text Primary: #1C1917 (Stone 900 — 16:1)
  * Text Secondary: #57534E (Stone 600 — 7.0:1)
  * Text Placeholder: #78716C (Stone 500 — 4.6:1)
  * Border Subtle: #E7E5E4 (Stone 200)
  * Border Input Default: #D6D3D1 (Stone 300)
- Functional Feedback:
  * Error / Sum Mismatch (Bloom != CLO): Text #B91C1C, Background #FEF2F2, Border #FECACA
  * Warning / Processing Job: Text #B45309, Background #FFFBEB, Border #FDE68A
  * Success / Balanced Matrix (15/15): Text #15803D, Background #F0FDF4, Border #BBF7D0

3. TYPOGRAPHY MATRIX (Inter — Bookish Precision)
- Workbench Title (H1): Inter SemiBold 20px / Line-height 28px (#1C1917).
- Block Title (H2): Inter SemiBold 15px / Line-height 22px (#1C1917).
- Input Label: Inter Medium 13px / Line-height 18px (#1C1917).
- Matrix Counter Badge: Inter SemiBold 12px / Line-height 16px.
- Helper Text: Inter Regular 12px / Line-height 16px (#57534E).

4. BỐ CỤC CHI TIẾT (DESKTOP 1440 x 960 px)
CỘT TRÁI (880px): FORM CẤU HÌNH SINH ĐỀ 3 KHỐI (Auto-layout Vertical, Gap 20px)
- KHỐI 1: NGUỒN HỌC LIỆU & THÔNG SỐ CƠ BẢN (Card `#FFFFFF`, viền 1px `#E7E5E4`, bo góc 12px, Padding 24px, Gap 16px):
  * Tiêu đề Khối 1: "1. Nguồn học liệu PDF & Phạm vi trích xuất" (`#1C1917` 15px SemiBold).
  * Khung Học liệu đã chọn (Nền `#F5F5F4`, viền 1px `#D6D3D1`, bo góc 8px, Padding 14px, Space-between):
    + Trái: Tên tệp `Slide_Chuong4_BST_AVL.pdf` (`#1C1917` 14px Medium) + Pill `#F0FDF4` chữ `#15803D` `✓ Đã xác thực Text-layer (48 trang)`.
    + Phải: Nút "Chọn tệp khác từ Kho lớp (M1)" (Cao 34px, nền `#FFFFFF`, viền `#D6D3D1`, chữ `#1C1917` 12px Medium).
  * Lưới 4 ô Input ngang (Cao 44px, viền `#D6D3D1`, tái sử dụng chuẩn Input SCR-01):
    1. `Chương mục*`: `Chương 4: Cây BST & AVL`
    2. `Giới hạn trang PDF`: `Trang 12 - 36`
    3. `Tổng số câu cần sinh* (Tối đa 30)`: `15 câu`
    4. `Ngôn ngữ câu hỏi*`: `Tiếng Việt`

- KHỐI 2A: MA TRẬN PHÂN BỔ THEO 4 MỨC TƯ DUY BLOOM (Card `#FFFFFF`, viền 1px `#E7E5E4`, bo góc 12px, Padding 24px):
  * Header Khối 2a (Space-between): Tiêu đề "2a. Phân bổ số lượng câu theo Thang tư duy Bloom" (`#1C1917` 15px SemiBold) + Pill `#F0FDF4` viền `#BBF7D0` chữ `#15803D` `✓ Tổng Bloom: 15 / 15 câu`.
  * Lưới 4 cột đều nhau (Gap 16px, mỗi cột là 1 hộp nền `#FAFAF9` viền `#E7E5E4` bo góc 8px Padding 14px):
    1. `Mức 1 — Nhớ (Remember)`: Input số `03` câu (20%)
    2. `Mức 2 — Hiểu (Understand)`: Input số `05` câu (33.3%)
    3. `Mức 3 — Vận dụng (Apply)`: Input số `05` câu (33.3%)
    4. `Mức 4 — Phân tích (Analyze)`: Input số `02` câu (13.4%)

- KHỐI 2B (BẮT BUỘC THEO `FC.QLTN.SDE.02` & `BR-37`): MA TRẬN PHÂN BỔ THEO CHUẨN ĐẦU RA CLO (Card `#FFFFFF`, viền 1px `#18181B`, bo góc 12px, Padding 24px):
  * Header Khối 2b (Space-between): Tiêu đề "2b. Phân bổ số lượng câu theo Chuẩn đầu ra Học phần (CLO Chương 4)" (`#1C1917` 15px SemiBold) + Pill `#F0FDF4` viền `#BBF7D0` chữ `#15803D` `✓ Tổng CLO: 15 / 15 câu (Khớp Tổng Bloom BR-37)`.
  * Bảng phân bổ 2 dòng (Mỗi dòng cao 48px, nền `#FAFAF9`, viền `#E7E5E4`, bo góc 8px, Padding 0 16px):
    + Dòng 1: `CLO1 — Phân tích độ phức tạp & cấu trúc dữ liệu cơ sở` | Input số lượng: `06` câu (40%)
    + Dòng 2: `CLO2 — Thiết kế, cài đặt và cân bằng cây tìm kiếm BST, AVL` | Input số lượng: `09` câu (60%)
  * Ô ghi chú định hướng sư phạm cho AI (Textarea cao 64px, viền `#D6D3D1`): Placeholder "Ghi chú thêm cho AI (Tùy chọn ≤ 500 ký tự): Tập trung vào các bài toán tính hệ số cân bằng BF và nhận diện phép xoay kép LR/RL...".
  * Nút Hành động chính ở chân form: "Bắt đầu Sinh Bộ Câu Hỏi AI (Xử lý ngầm) →" (Full-width, cao 44px, nền `#18181B`, hover `#27272A`, chữ `#FFFFFF` 14px Medium, bo góc 6px).

CỘT PHẢI (376px): KHAY TIẾN ĐỘ SINH ĐỀ NGẦM (`SCR-QG-01-D1` — Card `#FFFFFF`, viền 1px `#E7E5E4`, bo góc 12px, Padding 20px, Gap 16px)
- Header Khay: "Tiến độ Tác vụ Sinh đề AI (RabbitMQ)" (`#1C1917` 15px SemiBold) + Mô tả "Bạn có thể chuyển sang màn hình khác trong lúc hệ thống sinh câu hỏi." (`#57534E` 12px).
- Thẻ Tác vụ 1 (Đang chạy): Nền `#FFFBEB`, viền 1px `#FDE68A`, bo góc 8px, Padding 14px:
  * Hàng trên: `Job #QG-904 • Chương 4 AVL` (`#1C1917` 13px SemiBold) + Badge `#B45309` `Đang sinh (11/15 câu)`.
  * Thanh tiến độ ngang cao 6px nền `#FDE68A`, phần chạy 73% màu `#18181B`.
- Thẻ Tác vụ 2 (Đã hoàn tất): Nền `#F0FDF4`, viền 1px `#BBF7D0`, bo góc 8px, Padding 14px:
  * Hàng trên: `Job #QG-901 • Chương 3 Ngăn xếp` (`#1C1917` 13px SemiBold) + Badge `#15803D` `✓ Hoàn tất 15/15 câu`.
  * Nút bấm: "Mở màn Duyệt & Kiểm수 Bộ đề (SCR-QG-02) →" (Full-width, cao 34px, nền `#18181B`, chữ `#FFFFFF` 12px Medium, bo góc 6px).

5. FIGMA COMPONENT SET & TRẠNG THÁI (STATES & MODALS)
- `State=Default-Balanced`: Tổng Bloom = 15, Tổng CLO = 15, Tổng yêu cầu = 15 (Nút Primary `#18181B` sẵn sàng bấm).
- `State=Inline-Error-Mismatch (E-QG-02)`: Khi Tổng câu CLO (`12`) ≠ Tổng câu Bloom (`15`), viền Khối 2b chuyển đỏ `#B91C1C`, hiện thông báo nền `#FEF2F2`: *"Tổng số câu phân bổ theo CLO (12 câu) phải bằng chính xác Tổng số câu theo mức Bloom (15 câu)."*
- `State=Modal-Select-Document (SCR-QG-01-M1)`: Modal chọn tệp PDF từ kho học liệu của lớp (chỉ cho phép chọn tệp đã xác thực Text-layer).

6. KIỂM ĐỊNH THIẾT KẾ (IMPECCABLE CRAFT FLOOR CHECKLIST)
- [x] Đúng 100% bảng màu Warm Obsidian & Alabaster (#18181B / #FAFAF9 / #FFFFFF / #F5F5F4).
- [x] Không dùng bất kỳ sắc tím AI hay xanh công nghiệp nào.
- [x] Đã bổ sung đầy đủ Khối 2b (Ma trận phân bổ CLO) và Khay tiến độ xử lý ngầm `SCR-QG-01-D1` theo đúng SRS `FC.QLTN.SDE`.
```

---

## MÀN 5.2: `SCR-QG-02` — DUYỆT BỘ ĐỀ AI, GÁN CLO, CẢNH BÁO TRÙNG LẶP & KHÓA 15 PHÚT

```text
FIGMA DESIGN PROMPT: WARM OBSIDIAN & ALABASTER EDITION (HUST GR2 — SCR-QG-02)

1. ART DIRECTION & PALETTE PHILOSOPHY
- Palette Theme: WARM OBSIDIAN & ALABASTER (Đen Than Chì & Giấy Ngà Ấm)
- Design Continuity & Asset Reuse (BẮT BUỘC): Kế thừa trực tiếp Figma Node 43:328 và bảng màu SCR-01. Tái sử dụng Header/AppTopBar, Input Container, Dropdown, Checkbox 18x18px, Primary Obsidian Button #18181B và Modal Shell.
- Screen Code: SCR-QG-02 — Duyệt & Chỉnh Sửa Bộ Câu Hỏi AI Với Khóa Phiên Độc Quyền 15 Phút
- Surface Mode: OPERATE / EXCLUSIVE EDITING SESSION (Cấp khóa Redis TTL 15 phút để tránh 2 giảng viên sửa đè cùng một bộ đề nháp, kiểm tra trùng lặp ngữ nghĩa >85% với Ngân hàng câu hỏi và bắt buộc gán đủ 100% CLO trước khi lưu).
- Kích thước Frame:
  * Desktop (Primary): 1440 x 960 px (Topbar 56px + Sticky Lock Action Bar 64px + Question Cards List 1280px).

2. COLOR PALETTE: OBSIDIAN & WARM STONE (WCAG 2.2 AAA / AA Compliant)
- Brand & Primary Action:
  * Primary Button / Approved Check: #18181B (Zinc 900 — Obsidian Black)
  * Primary Hover: #27272A (Zinc 800)
- Warm Neutrals:
  * Page Global Background: #FAFAF9 (Stone 50)
  * Question Card Surface: #FFFFFF (Pure White)
  * Subtle Box / Option Row Surface: #F5F5F4 (Stone 100)
  * Text Primary: #1C1917 (Stone 900 — 16:1)
  * Text Secondary: #57534E (Stone 600 — 7.0:1)
  * Border Subtle: #E7E5E4 (Stone 200)
  * Border Input Default: #D6D3D1 (Stone 300)
- Functional Feedback:
  * Error / Missing CLO: Text #B91C1C, Background #FEF2F2, Border #FECACA
  * Warning / 15-Min Lock Timer & 92% Duplicate Warning: Text #B45309, Background #FFFBEB, Border #FDE68A
  * Success / Correct Answer Option & Approved Question: Text #15803D, Background #F0FDF4, Border #BBF7D0

3. TYPOGRAPHY MATRIX (Inter — Bookish Precision)
- Sticky Header Title: Inter SemiBold 18px / Line-height 26px (#1C1917).
- Question Stem Text: Inter Medium 14px / Line-height 22px (#1C1917).
- Option Text (A/B/C/D): Inter Regular 14px / Line-height 20px (#1C1917).
- Explanation Box Text: Inter Regular 13px / Line-height 20px (#44403C).
- Timer Badge: Inter SemiBold 13px / Line-height 18px (#B45309).

4. BỐ CỤC CHI TIẾT (DESKTOP 1440 x 960 px)
PHẦN 1: THANH KHÓA PHIÊN ĐỘC QUYỀN 15 PHÚT & ĐIỀU KHIỂN DUYỆT ĐỀ (Sticky Bar cao 64px, nền `#FFFFFF`, viền dưới 1px `#E7E5E4`, Padding 0 80px, Space-between)
- Cụm Trái (Gap 16px):
  * Tiêu đề: "Duyệt Bộ đề AI #QG-904 (Chương 4: Cây AVL)" (`#1C1917` 18px SemiBold).
  * Badge Khóa Phiên Độc Quyền (`BR-17` — Nền `#FFFBEB`, viền 1px `#FDE68A`, bo góc 6px, Padding 6px 12px):
    Text: `Khóa chỉnh sửa độc quyền: Còn 12:45 (Giảng viên: TS. Nguyễn Văn A)` (`#B45309` 13px SemiBold).
- Cụm Phải (Gap 10px):
  * Nút Secondary 1: "Gia hạn thêm 15 phút (M2)" (Cao 38px, nền `#FFFFFF`, viền `#D6D3D1`, chữ `#1C1917` 13px Medium).
  * Nút Secondary 2: "Lưu nháp & Giải phóng khóa (M3)" (Cao 38px, nền `#FFFFFF`, viền `#D6D3D1`, chữ `#57534E` 13px Medium).
  * Nút Primary: "Lưu 15 câu đã duyệt vào Ngân hàng (M4) →" (Cao 38px, nền `#18181B`, chữ `#FFFFFF` 13px Medium, bo góc 6px).

PHẦN 2: THANH LỌC NHANH & DANH SÁCH THẺ CÂU HỎI (Width 1280px, Padding trên 24px, Gap 20px)
- Thanh Lọc (Nền `#FFFFFF`, viền 1px `#E7E5E4`, bo góc 8px, Padding 12px 16px, Space-between):
  * Trái: Tiến độ duyệt `Đã duyệt: 14 / 15 câu • 100% câu hỏi đã gán CLO`.
  * Phải: Checkbox "Chỉ hiển thị câu có cảnh báo trùng lặp ngữ nghĩa >85% (01 câu)".

- THẺ CÂU HỎI 01 — TRẠNG THÁI HỢP LỆ & ĐÃ DUYỆT (Card `#FFFFFF`, viền 1px `#E7E5E4`, bo góc 12px, Padding 24px, Gap 16px):
  * Hàng Header Câu hỏi (Space-between):
    + Trái (Gap 10px): Nhãn `CÂU 01` (Nền `#18181B`, chữ `#F4F4F5` 12px SemiBold, bo góc 4px) + Dropdown Mức Bloom: `Mức 2: Hiểu` (Cao 32px, viền `#D6D3D1`) + Dropdown Chuẩn đầu ra: `CLO2 — Cây tìm kiếm & AVL` (Cao 32px, viền `#18181B`) + Tag nguồn: `Nguồn: AI suy luận từ Trang 18 • Slide_Chuong4_BST_AVL.pdf` (`#57534E` 12px).
    + Phải: Pill `#F0FDF4` viền `#BBF7D0` chữ `#15803D` `✓ Đã duyệt đưa vào Ngân hàng`.
  * Nội dung câu dẫn (Stem): *"Cho cây AVL đang cân bằng. Sau khi chèn thêm một nút mới vào cây con phải của cây con trái (trường hợp Left-Right), thứ tự phép xoay nào sau đây sẽ khôi phục trạng thái cân bằng?"* (`#1C1917` 14px Medium).
  * Lưới 4 Phương án lựa chọn (2x2 hoặc 4 hàng dọc, mỗi phương án cao 42px, bo góc 6px, Padding 0 14px):
    + Phương án A (Đáp án đúng): Nền `#F0FDF4`, viền 1px `#15803D`, chữ `#15803D` 14px Medium: `● A. Xoay trái tại nút con trái, sau đó xoay phải tại nút gốc mất cân bằng. (Đáp án đúng)`
    + Phương án B, C, D (Phương án nhiễu): Nền `#F5F5F4`, viền 1px `#E7E5E4`, chữ `#1C1917` 14px Regular.
  * Khung Giải thích Sư phạm (Nền `#FAFAF9`, viền 1px `#E7E5E4`, bo góc 6px, Padding 12px):
    + Label `Lời giải & Căn cứ học liệu:` (`#1C1917` 12px SemiBold) + Nội dung giải thích chi tiết theo Mục 4.3 Trang 18 (`#44403C` 13px).

- THẺ CÂU HỎI 04 — TRẠNG THÁI CẢNH BÁO TRÙNG LẶP NGỮ NGHĨA 92% (Card `#FFFFFF`, viền 2px `#B45309`, bo góc 12px, Padding 24px, Gap 16px):
  * Banner Cảnh báo Trùng lặp ở đỉnh thẻ (Nền `#FFFBEB`, viền 1px `#FDE68A`, bo góc 8px, Padding 12px 16px, Space-between):
    + Trái: Chữ `#B45309` 13px Medium: `Cảnh báo trùng lặp ngữ nghĩa (92% tương đồng) với câu hỏi #QB-108 đã có trong Ngân hàng câu hỏi lớp.`
    + Phải: Nút "So sánh 2 câu song song (M1)" (Cao 32px, nền `#18181B`, chữ `#FFFFFF` 12px Medium, bo góc 6px).

5. FIGMA COMPONENT SET & TRẠNG THÁI (4 MODALS CHUẨN SRS `FC.QLTN.SDE`)
- `State=Modal-Compare-Duplicate (SCR-QG-02-M1)`: Modal rộng 760px hiển thị 2 cột song song: Cột trái là Câu hỏi cũ `#QB-108` trong Ngân hàng; Cột phải là Câu hỏi AI mới sinh `#04`. Chân modal có đúng 3 nút quyết định:
  1. `Ghi đè lên câu cũ #QB-108` (Nền `#18181B`, chữ `#FFFFFF`)
  2. `Giữ lại cả hai câu` (Nền `#FFFFFF`, viền `#D6D3D1`, chữ `#1C1917`)
  3. `Loại bỏ câu mới sinh` (Nền `#FEF2F2`, viền `#FECACA`, chữ `#B91C1C`)
- `State=Modal-Extend-Lock (SCR-QG-02-M2)`: Modal cảnh báo nổi lên khi đồng hồ khóa 15 phút còn dưới 02:00, cho phép bấm "+ Gia hạn thêm 15 phút (Tối đa 3 lần)".
- `State=Modal-Exit-Release-Lock (SCR-QG-02-M3)`: Modal xác nhận lưu bản nháp và giải phóng khóa phiên độc quyền để giảng viên khác trong nhóm môn học có thể vào duyệt tiếp.
- `State=Modal-Commit-To-Bank (SCR-QG-02-M4)`: Modal chốt lưu 15 câu hỏi vào Ngân hàng câu hỏi chung của lớp học phần.

6. KIỂM ĐỊNH THIẾT KẾ (IMPECCABLE CRAFT FLOOR CHECKLIST)
- [x] Đúng 100% bảng màu Warm Obsidian & Alabaster (#18181B / #FAFAF9 / #FFFFFF / #F5F5F4).
- [x] Không có bất kỳ sắc tím, đỏ rượu hay xanh công nghiệp nào.
- [x] Phủ trọn vẹn khóa độc quyền 15 phút (`BR-17`), cảnh báo trùng ngữ nghĩa 92% và bộ 4 Modal duyệt đề.
```

---

## MÀN 5.3: `SCR-QG-03`, `SCR-QG-04` & `SCR-QG-05A/B` — NGÂN HÀNG CÂU HỎI, THIẾT LẬP BÀI THI & SINH VIÊN LÀM BÀI

```text
FIGMA DESIGN PROMPT: WARM OBSIDIAN & ALABASTER EDITION (HUST GR2 — SCR-QG-03, SCR-QG-04, SCR-QG-05A/B)

1. ART DIRECTION & PALETTE PHILOSOPHY
- Palette Theme: WARM OBSIDIAN & ALABASTER (Đen Than Chì & Giấy Ngà Ấm)
- Design Continuity & Asset Reuse (BẮT BUỘC): Kế thừa 100% bảng màu và Master Components từ SCR-01 và SCR-QG-02. Tái sử dụng Header/AppTopBar, Input Container 44px, Table Component, Primary Obsidian Button #18181B và Status Pill.
- Screen Code: SCR-QG-03 (Ngân Hàng Câu Hỏi), SCR-QG-04 (Ma Trận Độ Phủ CLO & Xuất Bản Đề Thi), SCR-QG-05A/B (Phòng Thi Trắc Nghiệm & Kết Quả 2 Chế Độ)
- Surface Mode: OPERATE / EXAM PUBLISHING & STUDENT TEST RUNNER
- Kích thước Frame:
  * Desktop (Primary): 1440 x 900 px cho từng màn hình.

2. COLOR PALETTE: OBSIDIAN & WARM STONE (WCAG 2.2 AAA / AA Compliant)
- Brand & Primary Action:
  * Primary Button / Current Question Node: #18181B (Zinc 900 — Obsidian Black)
  * Primary Hover: #27272A (Zinc 800)
- Warm Neutrals:
  * Page Global Background: #FAFAF9 (Stone 50)
  * Card Surface: #FFFFFF (Pure White)
  * Subtle Box / Unanswered Node Surface: #F5F5F4 (Stone 100)
  * Text Primary: #1C1917 (Stone 900 — 16:1)
  * Text Secondary: #57534E (Stone 600 — 7.0:1)
  * Border Subtle: #E7E5E4 (Stone 200)
  * Border Input Default: #D6D3D1 (Stone 300)
- Functional Feedback:
  * Error / Incorrect Option: Text #B91C1C, Background #FEF2F2, Border #FECACA
  * Warning / Uncovered CLO Warning (0%): Text #B45309, Background #FFFBEB, Border #FDE68A
  * Success / Answered Node & Passed Score: Text #15803D, Background #F0FDF4, Border #BBF7D0

3. TYPOGRAPHY MATRIX (Inter — Bookish Precision)
- Page Title (H1): Inter SemiBold 22px / Line-height 30px (#1C1917).
- Countdown Timer: Inter SemiBold 20px / Line-height 28px (#1C1917).
- Question Text: Inter Medium 15px / Line-height 24px (#1C1917).
- Option Label: Inter Regular 14px / Line-height 22px (#1C1917).

4. BỐ CỤC CHI TIẾT (DESKTOP 1440 x 900 px)
KHỐI A (`SCR-QG-04`): THIẾT LẬP BÀI KIỂM TRA & BẢNG ĐỘ PHỦ CHUẨN ĐẦU RA CLO (Split 2 cột 1280px)
- Cột Trái (620px — Card `#FFFFFF`, viền `#E7E5E4`, bo góc 12px, Padding 24px):
  * Tiêu đề: "Thông số Xuất bản Bài kiểm tra Trắc nghiệm" (`#1C1917` 16px SemiBold).
  * Input Tên bài thi: `Kiểm tra Giữa kỳ: Cấu trúc Cây BST & AVL` (Cao 44px, viền `#D6D3D1`).
  * Lựa chọn Chế độ Công bố Kết quả (`BR-21` — 2 Radio Card):
    + Chế độ A (`Đánh giá quá trình / Quiz ôn tập tuần`): Hiển thị điểm và lời giải sư phạm ngay sau khi sinh viên nộp bài.
    + Chế độ B (`Đề thi chính thức / Bảo mật đáp án` — Đang chọn, viền `#18181B` nền `#F5F5F4`): Giữ kín điểm số và đáp án cho tới khi qua thời điểm Đóng cổng bài thi (`Hard Cut-off`).
  * Các thông số: Thời gian làm bài `25 phút`, Hạn nộp chuẩn, Thời điểm đóng cổng, Checkbox `Đảo thứ tự câu hỏi & phương án A/B/C/D`.
- Cột Phải (636px — Card `#FFFFFF`, viền `#E7E5E4`, bo góc 12px, Padding 24px):
  * Tiêu đề: "Bảng Kiểm tra Độ phủ Chuẩn đầu ra (CLO Coverage Matrix)" (`#1C1917` 16px SemiBold).
  * Bảng 3 dòng:
    + `CLO1`: `08 câu (40%)` — Pill `#F0FDF4` chữ `#15803D` `✓ Đạt độ phủ`
    + `CLO2`: `12 câu (60%)` — Pill `#F0FDF4` chữ `#15803D` `✓ Đạt độ phủ`
    + `CLO3`: `00 câu (0%)` — Nền dòng `#FFFBEB` — Pill `#FFFBEB` viền `#FDE68A` chữ `#B45309` `Cảnh báo mềm (XBN.06): CLO3 chưa có câu hỏi trong đề này`
  * Nút Primary ở đáy: "Xuất bản & Đóng băng Snapshot Đề thi (M1) →" (Full-width, cao 44px, nền `#18181B`, chữ `#FFFFFF`).

KHỐI B (`SCR-QG-05A` & `SCR-QG-05B`): GIAO DIỆN SINH VIÊN LÀM BÀI & XEM KẾT QUẢ (1280px)
- Cột Trái (300px — Card `#FFFFFF`, viền `#E7E5E4`, bo góc 12px, Padding 20px):
  * Đồng hồ đếm ngược: Khung nền `#F5F5F4` viền `#D6D3D1` bo góc 8px Padding 14px căn giữa: `Thời gian còn lại: 18 : 42` (`#1C1917` 20px SemiBold) + Pill `#F0FDF4` chữ `#15803D` `● Đã tự động lưu đáp án`.
  * Bảng Bản đồ 20 Câu hỏi (Grid 5 cột x 4 hàng các ô vuông 40x40px bo góc 6px):
    + Câu đã chọn đáp án (01..08): Nền `#F0FDF4`, viền `#15803D`, chữ `#15803D` SemiBold.
    + Câu đang mở (09): Nền đen than chì `#18181B`, chữ trắng `#F4F4F5` SemiBold.
    + Câu chưa làm (10..20): Nền `#F5F5F4`, viền `#D6D3D1`, chữ `#57534E`.
  * Nút "Nộp bài kiểm tra (M1)" (Full-width, cao 42px, nền `#18181B`, chữ `#FFFFFF`).
- Cột Phải (956px — Card `#FFFFFF`, viền `#E7E5E4`, bo góc 12px, Padding 32px):
  * Nhãn `CÂU HỎI 09 / 20 • CHUẨN ĐẦU RA CLO2 • 0.5 ĐIỂM` (`#57534E` 12px SemiBold).
  * Nội dung câu hỏi (`#1C1917` 16px Medium) + 4 thẻ Radio lựa chọn A, B, C, D (mỗi thẻ cao 52px, bo góc 8px, viền `#D6D3D1`; thẻ đang chọn có viền dày 2px màu `#18181B` và nền `#F5F5F4`).

5. FIGMA COMPONENT SET & TRẠNG THÁI (STATES & MODALS)
- `State=Modal-Freeze-Publish (SCR-QG-04-M1)`: Modal xác nhận đóng băng Snapshot đề thi (mọi chỉnh sửa sau đó trong Ngân hàng câu hỏi không làm xáo trộn đề thi đã phát hành).
- `State=Modal-Submit-Early-Warning (SCR-QG-05A-M1)`: Modal cảnh báo nền `#FFFBEB` viền `#FDE68A` chữ `#B45309` khi sinh viên bấm nộp bài mà vẫn còn `11 câu chưa chọn đáp án`.
- `State=Result-Formative-vs-Summative (SCR-QG-05B)`:
  * Variant A (Quiz ôn tập): Hiển thị điểm `9.0 / 10.0`, thống kê tỷ lệ đạt theo từng CLO (`CLO1: 100%`, `CLO2: 83%`) và mở chi tiết lời giải từng câu.
  * Variant B (Đề thi chính thức đang mở cổng): Hiển thị hộp thông báo nền `#F5F5F4` viền `#E7E5E4` điềm đạm: *"Bài làm đã được ghi nhận lúc 14:38. Điểm số và đáp án chi tiết sẽ được công bố sau khi đóng cổng kỳ thi (23:59 ngày 05/12/2026) để đảm bảo tính công bằng."*

6. KIỂM ĐỊNH THIẾT KẾ (IMPECCABLE CRAFT FLOOR CHECKLIST)
- [x] Đúng 100% bảng màu Warm Obsidian & Alabaster (#18181B / #FAFAF9 / #FFFFFF / #F5F5F4).
- [x] Không dùng bất kỳ sắc tím, xanh công nghiệp hay đỏ rượu nào.
- [x] Bao phủ đầy đủ ma trận độ phủ CLO, đóng băng Snapshot và 2 chế độ bảo mật kết quả thi (`BR-21`).
```

---

# FLOW 06: CHẤM BÀI TỰ LUẬN AI THEO BAREM 10.0 & PHÚC KHẢO (`MD.CBTL`)

---

## MÀN 6.1: `SCR-EG-01` & `SCR-EG-02` — THIẾT LẬP BAREM TỰ LUẬN 10.0 & SINH VIÊN NỘP BÀI 2 BƯỚC

```text
FIGMA DESIGN PROMPT: WARM OBSIDIAN & ALABASTER EDITION (HUST GR2 — SCR-EG-01 & SCR-EG-02)

1. ART DIRECTION & PALETTE PHILOSOPHY
- Palette Theme: WARM OBSIDIAN & ALABASTER (Đen Than Chì & Giấy Ngà Ấm)
- Design Continuity & Asset Reuse (BẮT BUỘC): Kế thừa trực tiếp Figma Node 11:328 (SCR-EG-02), khung 8 Tab của lớp học SCR-03 (Tab 6 `6. Bài tự luận` đang Active) và toàn bộ hệ thống Token từ SCR-01. Tái sử dụng Header/AppTopBar, Navigation/WorkspaceTabs, Input Container 44px, Textarea, Primary Obsidian Button #18181B và Modal Shell.
- Screen Code: SCR-EG-01 (Giảng Viên Thiết Lập Đề Tự Luận & Barem 10.0) & SCR-EG-02 (Sinh Viên Làm Bài & Nộp Bài Tự Luận 2 Bước)
- Surface Mode: OPERATE / ESSAY RUBRIC & TWO-STEP IMMUTABLE SUBMISSION
- Kích thước Frame:
  * Desktop (Primary): 1440 x 960 px cho từng màn hình.

2. COLOR PALETTE: OBSIDIAN & WARM STONE (WCAG 2.2 AAA / AA Compliant)
- Brand & Primary Action:
  * Primary Button / Final Lock Action: #18181B (Zinc 900 — Obsidian Black)
  * Primary Hover: #27272A (Zinc 800)
  * Focus Ring Token: 0 0 0 3px rgba(24, 24, 27, 0.15), Border: #18181B
- Warm Neutrals:
  * Page Global Background: #FAFAF9 (Stone 50)
  * Card Surface: #FFFFFF (Pure White)
  * Subtle Box / Rubric Row Surface: #F5F5F4 (Stone 100)
  * Text Primary: #1C1917 (Stone 900 — 16:1)
  * Text Secondary: #57534E (Stone 600 — 7.0:1)
  * Text Placeholder: #78716C (Stone 500 — 4.6:1)
  * Border Subtle: #E7E5E4 (Stone 200)
  * Border Input Default: #D6D3D1 (Stone 300)
- Functional Feedback:
  * Error / Rubric Sum != 10.0 (E-EG-01): Text #B91C1C, Background #FEF2F2, Border #FECACA
  * Warning / Immutable Lock Notice (BR-24): Text #B45309, Background #FFFBEB, Border #FDE68A
  * Success / Valid 10.0 Rubric & Auto-saved Draft: Text #15803D, Background #F0FDF4, Border #BBF7D0

3. TYPOGRAPHY MATRIX (Inter — Bookish Precision)
- Page Title (H1): Inter SemiBold 20px / Line-height 28px (#1C1917).
- Block Title (H2): Inter SemiBold 16px / Line-height 24px (#1C1917).
- Essay Editor Text: Inter Regular 14px / Line-height 24px (#1C1917).
- Rubric Score Weight: Inter SemiBold 14px / Line-height 20px (#1C1917).

4. BỐ CỤC CHI TIẾT (DESKTOP 1440 x 960 px)
MÀN 6.1A (`SCR-EG-01`): GIẢNG VIÊN THIẾT LẬP ĐỀ TỰ LUẬN & BAREM 10.0 (Split 2 cột 1280px, Gap 24px)
- Cột Trái (580px — Card `#FFFFFF`, viền `#E7E5E4`, bo góc 12px, Padding 24px, Gap 16px):
  * Tiêu đề: "1. Nội dung Đề bài Tự luận & Đáp án Mẫu Chuẩn" (`#1C1917` 16px SemiBold).
  * Input Tiêu đề bài tập: `Bài tự luận số 2: Phân tích & Chứng minh Độ phức tạp Cây cân bằng AVL` (Cao 44px, viền `#D6D3D1`).
  * Textarea Yêu cầu đề bài (Cao 120px, viền `#D6D3D1`).
  * Textarea Đáp án mẫu chuẩn của Giảng viên (Cao 140px, nền `#FAFAF9`, viền `#D6D3D1`): Căn cứ học thuật gốc để AI đối chiếu khi chấm điểm từng tiêu chí.
  * Hàng Hạn nộp: `Hạn nộp chuẩn (Due Date): 30/11/2026 23:59` | `Hạn đóng cổng (Cut-off): 02/12/2026 23:59`.
- Cột Phải (676px — Card `#FFFFFF`, viền 1px `#18181B`, bo góc 12px, Padding 24px, Gap 16px):
  * Header Barem (Space-between):
    + Trái: "2. Bảng Tiêu chí Chấm điểm Barem (Thang 10.0 — Bước nhảy 0.1đ)" (`#1C1917` 16px SemiBold).
    + Phải: Pill `#F0FDF4` viền `#BBF7D0` chữ `#15803D` `✓ Tổng Barem: 10.0 / 10.0 điểm (Khớp BR-22)`.
  * Nút phụ trợ: "AI Gợi ý Barem từ Đáp án mẫu (M1)" (Cao 34px, nền `#F5F5F4`, viền `#D6D3D1`, chữ `#1C1917` 12px Medium).
  * Danh sách 3 Tiêu chí Barem (Mỗi tiêu chí là 1 hộp nền `#FAFAF9`, viền `#E7E5E4`, bo góc 8px, Padding 14px):
    1. `Tiêu chí C1.1`: "Trình bày định nghĩa hệ số cân bằng BF và điều kiện cân bằng AVL" | Dropdown CLO: `CLO1` | Trọng số: `2.5 điểm`
    2. `Tiêu chí C1.2`: "Phân tích đúng 4 trường hợp mất cân bằng (LL, RR, LR, RL) và phép xoay" | Dropdown CLO: `CLO2` | Trọng số: `4.5 điểm`
    3. `Tiêu chí C1.3`: "Chứng minh chiều cao cây AVL luôn bị chặn bởi O(log N)" | Dropdown CLO: `CLO2` | Trọng số: `3.0 điểm`
  * Khung Tóm tắt Tỷ trọng CLO (Nền `#F5F5F4`, bo góc 6px, Padding 10px 14px): `Phân bổ CLO bài tự luận: CLO1 = 2.5đ (25%) • CLO2 = 7.5đ (75%)`.
  * Nút Primary: "Xuất bản Đề bài Tự luận cho Lớp →" (Full-width, cao 44px, nền `#18181B`, chữ `#FFFFFF`).

MÀN 6.1B (`SCR-EG-02`): SINH VIÊN SOẠN THẢO & NỘP BÀI TỰ LUẬN 2 BƯỚC (Width 1280px)
- Thanh Barem Công khai ở đầu màn (Card `#FFFFFF`, viền `#E7E5E4`, bo góc 10px, Padding 16px): Hiển thị công khai 3 tiêu chí `C1.1 (2.5đ)`, `C1.2 (4.5đ)`, `C1.3 (3.0đ)` để sinh viên bám sát khi viết bài.
- Khung Soạn thảo Bài làm & Đính kèm Tệp (Card `#FFFFFF`, viền `#E7E5E4`, bo góc 12px, Padding 24px):
  * Header trình soạn thảo: Tiêu đề "Bài làm của sinh viên: Phạm Xuân Tuấn (20236010)" + Pill `#F0FDF4` chữ `#15803D` `● Đã tự động lưu nháp lúc 14:42:10` + Bộ đếm ký tự `3,420 / 50,000 ký tự`.
  * Khung Textarea nội dung bài viết học thuật (Cao 260px, viền `#D6D3D1`, nền `#FFFFFF`).
  * Khung Đính kèm Tệp PDF bài làm (Nền `#F5F5F4`, viền `#D6D3D1`, bo góc 8px, Padding 12px 16px): `Bai_lam_TuLuan2_20236010.pdf (1.8 MB • Đã kiểm tra Text-layer)`.
- Cụm Nút Quy trình Nộp bài 2 Bước ở chân màn hình (Auto-layout ngang căn phải, Gap 12px):
  * Nút Bước 1 (Secondary): "Lưu bài nộp tạm / Cập nhật bản nháp (M1)" (Cao 44px, Padding 0 20px, nền `#FFFFFF`, viền `#D6D3D1`, chữ `#1C1917` 14px Medium).
  * Nút Bước 2 (Primary Obsidian): "Nộp chính thức để Chấm & Khóa bài vĩnh viễn (M2) →" (Cao 44px, Padding 0 24px, nền `#18181B`, chữ `#FFFFFF` 14px Medium, bo góc 6px).

5. FIGMA COMPONENT SET & TRẠNG THÁI (STATES & MODALS)
- `State=Modal-Immutable-Lock-Confirm (SCR-EG-02-M2)`: Modal xác nhận khóa bài bất biến (`BR-24` — rộng 480px):
  * Khung cảnh báo nền `#FFFBEB` viền `#FDE68A` chữ `#B45309`: *"Sau khi xác nhận Nộp để chấm, bài làm của bạn sẽ được khóa vĩnh viễn (Immutable Lock) để đẩy vào hàng đợi AI chấm điểm. Bạn sẽ không thể chỉnh sửa hoặc nộp đè tệp khác."*
  * Nút bấm: Nút đen `#18181B` "Xác nhận Khóa bài & Gửi chấm" và nút trắng viền `#D6D3D1` "Quay lại kiểm tra".

6. KIỂM ĐỊNH THIẾT KẾ (IMPECCABLE CRAFT FLOOR CHECKLIST)
- [x] Đúng 100% bảng màu Warm Obsidian & Alabaster (#18181B / #FAFAF9 / #FFFFFF / #F5F5F4).
- [x] Không có bất kỳ sắc tím, đỏ rượu hay xanh công nghiệp nào.
- [x] Đảm bảo ràng buộc tổng Barem = 10.0 điểm (bước nhảy 0.1), ánh xạ CLO từng tiêu chí và quy trình nộp bài 2 bước khóa bất biến (`BR-24`).
```

---

## MÀN 6.2: `SCR-EG-03`, `SCR-EG-04` & `SCR-EG-05/06` — BẢNG TIẾN ĐỘ 10 TRẠNG THÁI, CHẤM BÀI 2 CỘT & KẾT QUẢ/PHÚC KHẢO

```text
FIGMA DESIGN PROMPT: WARM OBSIDIAN & ALABASTER EDITION (HUST GR2 — SCR-EG-03, SCR-EG-04, SCR-EG-05/06)

1. ART DIRECTION & PALETTE PHILOSOPHY
- Palette Theme: WARM OBSIDIAN & ALABASTER (Đen Than Chì & Giấy Ngà Ấm)
- Design Continuity & Asset Reuse (BẮT BUỘC): Kế thừa trực tiếp Figma Node 53:328 (SCR-EG-03) và Node 11:445 (SCR-EG-04), đồng bộ tuyệt đối với bảng màu Warm Obsidian & Alabaster của SCR-01. Tái sử dụng Header/AppTopBar, Table Component, Input Container, Primary Obsidian Button #18181B và Status Pill.
- Screen Code: SCR-EG-03 (Bảng Quản Lý Chấm 10 Trạng Thái), SCR-EG-04 (Không Gian Duyệt Chấm 2 Cột Song Song), SCR-EG-05/06 (Sinh Viên Xem Kết Quả Barem & Gửi Phúc Khảo)
- Surface Mode: OPERATE / ACADEMIC GRADING & EVIDENCE REVIEW WORKBENCH
- Kích thước Frame:
  * Desktop (Primary): 1440 x 960 px cho từng màn hình.

2. COLOR PALETTE: OBSIDIAN & WARM STONE (WCAG 2.2 AAA / AA Compliant)
- Brand & Primary Action:
  * Primary Button / Histogram Bar Fill: #18181B (Zinc 900 — Obsidian Black)
  * Primary Hover: #27272A (Zinc 800)
- Warm Neutrals:
  * Page Global Background: #FAFAF9 (Stone 50)
  * Card / Split Panel Surface: #FFFFFF (Pure White)
  * Subtle Box / Original AI Score Surface: #F5F5F4 (Stone 100)
  * Text Primary: #1C1917 (Stone 900 — 16:1)
  * Text Secondary: #57534E (Stone 600 — 7.0:1)
  * Border Subtle: #E7E5E4 (Stone 200)
  * Border Input Default: #D6D3D1 (Stone 300)
- Functional Feedback & Evidence Highlight:
  * Error / Adjusted Score Diff / Plagiarism Flag (>80%) / AI Error E-EG-06: Text #B91C1C, Background #FEF2F2, Border #FECACA
  * Warning / Evidence Highlight Block & Pending Appeal: Text #B45309, Background #FFFBEB, Border #FDE68A
  * Success / Approved & Published Grade: Text #15803D, Background #F0FDF4, Border #BBF7D0

3. TYPOGRAPHY MATRIX (Inter — Bookish Precision)
- Page Title (H1): Inter SemiBold 20px / Line-height 28px (#1C1917).
- Student Essay Text: Inter Regular 14px / Line-height 24px (#1C1917).
- Criterion Score Number: Inter SemiBold 16px / Line-height 24px (#1C1917; khi Giảng viên sửa điểm khác AI thì hiển thị màu đỏ `#B91C1C`).
- Table Cell & Badge: Inter Medium 13px / Line-height 20px.

4. BỐ CỤC CHI TIẾT (DESKTOP 1440 x 960 px)
KHỐI A (`SCR-EG-03`): BẢNG QUẢN LÝ TIẾN ĐỘ CHẤM 10 TRẠNG THÁI (Width 1280px)
- Header & Công cụ Hàng loạt:
  * Trái: H1 "Quản lý Chấm bài Tự luận số 2 — Lớp 148290 (54/58 đã nộp)" (`#1C1917`).
  * Phải: Nút "Xem Phổ điểm Lớp & Công bố Hàng loạt (M1) →" (Cao 40px, nền `#18181B`, chữ `#FFFFFF`, bo góc 6px).
- Bảng Danh sách Bài nộp (Minh họa rõ các trạng thái trong vòng đời 10 trạng thái và xử lý lỗi `FC.CBTL.QLC.07`):
  * Dòng 1 (`20236010 - Phạm Xuân Tuấn`): Nộp đúng hạn | Trạng thái: Pill `#FFFBEB` chữ `#B45309` `AI đã chấm nháp (8.0đ) • Chờ GV duyệt` | Cờ đạo văn: `Trùng 12% (An toàn)` | Thao tác: `[Mở chấm & Duyệt (SCR-EG-04)]`.
  * Dòng 2 (`20215311 - Trần Quốc Bảo`): Nộp muộn 02 giờ | Trạng thái: Pill `#F0FDF4` chữ `#15803D` `Đã duyệt (8.5đ - Đã sửa điểm)` | Cờ đạo văn: Pill `#FEF2F2` viền `#FECACA` chữ `#B91C1C` `Nghi vấn trùng 84% với 20215402` | Thao tác: `[So sánh đạo văn (M2)] [Xem chi tiết]`.
  * Dòng 3 (`20224109 - Lê Hoàng Nam` — Lỗi AI chấm `E-EG-06`): Trạng thái: Pill `#FEF2F2` chữ `#B91C1C` `✕ Lỗi kết nối AI [E-EG-06]` | Cột Thao tác **BẮT BUỘC hiển thị đồng thời 2 nút**:
    1. `[↻ Chấm lại bằng AI]` (Nền `#FFFFFF`, viền `#D6D3D1`, chữ `#1C1917`)
    2. `[Chấm thủ công]` (Nền `#18181B`, chữ `#FFFFFF`)

KHỐI B (`SCR-EG-04`): KHÔNG GIAN DUYỆT CHẤM BÀI 2 CỘT SONG SONG (Split 1280px: Cột trái 640px Bài làm SV / Cột phải 616px Barem Chấm điểm)
- CỘT TRÁI (640px — Card `#FFFFFF`, viền `#E7E5E4`, bo góc 12px, Padding 24px):
  * Header bài làm: "Bài làm Sinh viên: Phạm Xuân Tuấn (20236010)" + Nút chuyển nhanh `[◀ SV trước] [SV tiếp theo ▶]`.
  * Văn bản bài làm của sinh viên với các **Đoạn Bằng Chứng (Evidence Quotes)** được tô sáng trực tiếp trên bài:
    + Đoạn bằng chứng cho Tiêu chí C1.1: Khung nền `#F0FDF4`, viền trái 4px `#15803D`, nhãn đỉnh `[BẰNG CHỨNG TIÊU CHÍ C1.1 • ĐẠT 2.5/2.5Đ]`.
    + Đoạn bằng chứng cho Tiêu chí C1.2: Khung nền `#FFFBEB`, viền trái 4px `#B45309`, nhãn đỉnh `[BẰNG CHỨNG TIÊU CHÍ C1.2 • AI GỢI Ý 3.5/4.5Đ]`.
- CỘT PHẢI (616px — Card `#FFFFFF`, viền `#E7E5E4`, bo góc 12px, Padding 24px, Gap 16px):
  * Khung Đơn Phúc khảo của Sinh viên ở đầu cột (`SCR-EG-04-PK` — Nền `#FFFBEB`, viền 1px `#FDE68A`, bo góc 8px, Padding 14px):
    + Tiêu đề: "Đơn yêu cầu phúc khảo từ Sinh viên (Tiêu chí C1.2)" (`#B45309` 13px SemiBold).
    + Lý do SV gửi: *"Em đã chứng minh phép xoay kép LR ở cuối trang 2 bằng mã giả, kính mong thầy xem xét cộng thêm điểm tiêu chí C1.2."*
    + 2 Nút xử lý: `[Chấp nhận & Điều chỉnh điểm]` (Nền `#18181B`, chữ `#FFFFFF`) và `[Giữ nguyên điểm & Phản hồi]` (Nền `#FFFFFF`, viền `#D6D3D1`).
  * Thẻ Chấm điểm Tiêu chí C1.2 (`CLO2 • Tối đa 4.5 điểm` — Nền `#FAFAF9`, viền `#18181B`, bo góc 8px, Padding 16px):
    + Hàng Điểm số: Khung xám `#F5F5F4` `Điểm AI gợi ý: 3.5 / 4.5đ` → Mũi tên `→` → Ô Input `Điểm Giảng viên chốt: 4.0 / 4.5đ` (Hiển thị chữ màu đỏ `#B91C1C` SemiBold kèm nhãn `[Đã điều chỉnh +0.5đ so với AI]`).
    + Ô nhập Nhận xét & Lý do điều chỉnh điểm của Giảng viên (Bắt buộc nhập khi sửa điểm AI theo `BR-27`).
  * Chân cột phải: Tổng điểm chốt `8.5 / 10.0 điểm` + Nút Primary "Xác nhận Duyệt điểm & Lưu (Enter) →" (Cao 44px, nền `#18181B`, chữ `#FFFFFF`).

5. FIGMA COMPONENT SET & TRẠNG THÁI (STATES & MODALS)
- `State=Modal-Grade-Histogram-Publish (SCR-EG-03-M1)`: Modal hiển thị biểu đồ phân phối phổ điểm của cả lớp (các cột màu đen than chì `#18181B`), điểm trung bình lớp `7.8/10` và nút "Công bố điểm hàng loạt cho 54 Sinh viên".
- `State=Modal-Plagiarism-SideBySide (SCR-EG-03-M2)`: Modal đối chiếu 2 bài làm có độ tương đồng 84% đặt cạnh nhau, tô đỏ `#FEF2F2` chữ `#B91C1C` các đoạn văn trùng khớp.
- `State=Student-Result-View (SCR-EG-05)`: Màn hình sinh viên xem bảng điểm chi tiết từng tiêu chí Barem; tiêu chí nào được Giảng viên điều chỉnh sẽ hiển thị điểm cuối cùng màu đỏ `#B91C1C` kèm nhận xét chính thức của Giảng viên (`FC.CBTL.XKQ.03`).

6. KIỂM ĐỊNH THIẾT KẾ (IMPECCABLE CRAFT FLOOR CHECKLIST)
- [x] Đúng 100% bảng màu Warm Obsidian & Alabaster (#18181B / #FAFAF9 / #FFFFFF / #F5F5F4).
- [x] Không dùng bất kỳ sắc tím, xanh công nghiệp hay đỏ rượu nào.
- [x] Có đủ 2 nút "Chấm lại bằng AI" và "Chấm thủ công" khi gặp lỗi `E-EG-06`, tô sáng bằng chứng văn bản và hiển thị điểm điều chỉnh màu đỏ `#B91C1C`.
```

---

# FLOW 07: LỘ TRÌNH HỌC TẬP CÁ NHÂN HÓA AI & GIÁM SÁT LỚP (`MD.LTHT`)

---

## MÀN 7.1: `SCR-LP-01` & `SCR-LP-02` — KHỞI TẠO MỤC TIÊU & LỘ TRÌNH HỌC TẬP TUẦN (WEEKLY ROADMAP STEPPER)

```text
FIGMA DESIGN PROMPT: WARM OBSIDIAN & ALABASTER EDITION (HUST GR2 — SCR-LP-01 & SCR-LP-02)

1. ART DIRECTION & PALETTE PHILOSOPHY
- Palette Theme: WARM OBSIDIAN & ALABASTER (Đen Than Chì & Giấy Ngà Ấm)
- Design Continuity & Asset Reuse (BẮT BUỘC): Kế thừa trực tiếp Figma Node 46:328 (SCR-LP-02), khung 8 Tab của lớp học SCR-03 (Tab 7 `7. Lộ trình học tập` đang Active) và toàn bộ hệ thống Token từ SCR-01. Tái sử dụng Header/AppTopBar, Navigation/WorkspaceTabs, Input Container 44px, Primary Obsidian Button #18181B và Status Pill.
- Screen Code: SCR-LP-01 (Khởi Tạo Mục Tiêu Lộ Trình 3 Trạng Thái) & SCR-LP-02 (Bảng Điều Khiển Lộ Trình Tuần — Weekly Stepper)
- Surface Mode: OPERATE / ADAPTIVE ACADEMIC ROADMAP (Khởi tạo lộ trình học tập cá nhân hóa từ kết quả chẩn đoán đầu vào, giới hạn 3 lần tạo mới/kỳ, mở khóa tuần tự từng tuần khi đạt Mastery Test ≥ 70%).
- Kích thước Frame:
  * Desktop (Primary): 1440 x 960 px.

2. COLOR PALETTE: OBSIDIAN & WARM STONE (WCAG 2.2 AAA / AA Compliant)
- Brand & Primary Action:
  * Primary Button / Active Week Node & Card Border: #18181B (Zinc 900 — Obsidian Black)
  * Primary Hover: #27272A (Zinc 800)
  * Focus Ring Token: 0 0 0 3px rgba(24, 24, 27, 0.15), Border: #18181B
- Warm Neutrals:
  * Page Global Background: #FAFAF9 (Stone 50)
  * Card Surface: #FFFFFF (Pure White)
  * Locked Week Card / Subtle Box Surface: #F5F5F4 (Stone 100)
  * Text Primary: #1C1917 (Stone 900 — 16:1)
  * Text Secondary: #57534E (Stone 600 — 7.0:1)
  * Text Placeholder / Locked Text: #78716C (Stone 500 — 4.6:1)
  * Border Subtle: #E7E5E4 (Stone 200)
  * Border Input Default: #D6D3D1 (Stone 300)
- Functional Feedback:
  * Error / Missing Prerequisite E-LP-01: Text #B91C1C, Background #FEF2F2, Border #FECACA
  * Warning / Feasibility Warning & Re-read Required (<70%): Text #B45309, Background #FFFBEB, Border #FDE68A
  * Success / Completed Week (Mastery >=70%): Text #15803D, Background #F0FDF4, Border #BBF7D0

3. TYPOGRAPHY MATRIX (Inter — Bookish Precision)
- Page Title (H1): Inter SemiBold 20px / Line-height 28px (#1C1917).
- Week Node Title (H2): Inter SemiBold 16px / Line-height 24px (#1C1917).
- Task Item Text: Inter Medium 14px / Line-height 20px (#1C1917).
- Metadata & Quota Badge: Inter Regular 12px / Line-height 16px (#57534E).

4. BỐ CỤC CHI TIẾT (DESKTOP 1440 x 960 px)
KHỐI A (`SCR-LP-01`): FORM KHỞI TẠO MỤC TIÊU LỘ TRÌNH CÁ NHÂN HÓA (Card `#FFFFFF`, viền 1px `#E7E5E4`, bo góc 12px, Padding 28px, Width 840px căn giữa)
- Header Form (Space-between):
  * Trái: H1 "Thiết lập Mục tiêu Lộ trình Học tập Cá nhân hóa" (`#1C1917`).
  * Phải: Pill nền `#F5F5F4` viền `#D6D3D1` chữ `#1C1917` `Còn 03 / 03 lượt khởi tạo mới trong học kỳ (BR-35)`.
- Khung Dữ liệu Chẩn đoán Đầu vào (Nền `#F0FDF4`, viền `#BBF7D0`, bo góc 8px, Padding 12px 16px):
  * Text (`#15803D` 13px Medium): `✓ Đã đồng bộ kết quả Bài kiểm tra đầu vào: Điểm 6.5/10 • Cần củng cố trọng tâm CLO2 (Cây cân bằng AVL — Đạt 45%).`
- Lưới 3 Input cấu hình mục tiêu (Cao 44px, viền `#D6D3D1`, tái sử dụng chuẩn Input SCR-01):
  1. `Điểm tổng kết mục tiêu*`: `8.5 / 10.0 (Giỏi)`
  2. `Thời gian hoàn thành*`: `06 Tuần`
  3. `Quỹ thời gian tự học mỗi tuần*`: `06 Giờ / tuần`
- Hộp Cảnh báo Khả thi (`SCR-LP-01-M1` — Nền `#FFFBEB`, viền `#FDE68A`, bo góc 8px, Padding 12px 16px):
  * Text (`#B45309` 13px): *"Để nâng mức độ làm chủ CLO2 từ 45% lên mục tiêu 8.5 điểm trong 6 tuần, hệ thống khuyến nghị quỹ thời gian tối thiểu 6 giờ/tuần."*
- Nút Primary: "Khởi tạo Lộ trình Học tập Cá nhân hóa (Phiên bản v1) →" (Full-width, cao 44px, nền `#18181B`, chữ `#FFFFFF`).

KHỐI B (`SCR-LP-02`): BẢNG ĐIỀU KHIỂN LỘ TRÌNH TUẦN — WEEKLY STEPPER TIMELINE (Width 1280px)
- Thanh Tổng quan Tiến độ Lộ trình (Card `#FFFFFF`, viền `#E7E5E4`, bo góc 12px, Padding 20px 24px, Space-between):
  * Trái: "Lộ trình Cá nhân hóa — Phiên bản v1 (Mục tiêu: 8.5/10 • 6 Giờ/tuần)" (`#1C1917` 18px SemiBold) + Thanh tiến độ tổng `Hoàn thành 2 / 6 Tuần (33.3%)` màu `#18181B`.
  * Phải (Gap 10px): Nút Secondary "Xem lịch sử phiên bản cũ (SCR-LP-05)" + Nút Primary "Tái cân bằng lộ trình (M1)".
- Trục Timeline Stepper Dọc (Đường kẻ dọc 2px màu `#D6D3D1` bên trái, nối các Node tuần):
  * **NODE TUẦN 1 & TUẦN 2 — ĐÃ HOÀN THÀNH**:
    + Vòng tròn Node 32x32px nền `#F0FDF4` viền `#15803D` có dấu tick `✓`.
    + Card Tuần 2 (Nền `#FFFFFF`, viền 1px `#E7E5E4`, bo góc 10px, Padding 18px): Tiêu đề "Tuần 2: Cây Nhị phân Tìm kiếm Cơ sở (CLO1 • 5 Giờ)" + Pill `#F0FDF4` chữ `#15803D` `✓ Đã vượt qua Kiểm chứng Năng lực: 9.0 / 10 (Đạt ≥ 70%)`.
  * **NODE TUẦN 3 — ĐANG HỌC (ACTIVE WEEK)**:
    + Vòng tròn Node 32x32px nền đen than chì `#18181B` chữ trắng `03`.
    + Card Tuần 3 (Nền `#FFFFFF`, viền dày 2px `#18181B`, bo góc 12px, Padding 24px, Gap 16px):
      * Hàng Header Tuần 3: Tiêu đề "Tuần 3: Cân bằng Cây AVL & Phép xoay kép LR/RL (Trọng tâm CLO2 • 6 Giờ)" (`#1C1917` 16px SemiBold) + Pill `#FFFBEB` viền `#FDE68A` chữ `#B45309` `Cần ôn tập lại (Lần kiểm chứng trước: 6.0/10 < 7.0)`.
      * Danh sách Học liệu chỉ định đến tận trang:
        1. Checkbox đã tick nền `#18181B`: `Đọc Slide_Chuong4_BST_AVL.pdf (Trang 12 – 17: Khái niệm hệ số cân bằng BF)` — `Đã hoàn thành`.
        2. Checkbox chưa tick + Nhãn `#FFFBEB` chữ `#B45309` `[CẦN ĐỌC LẠI]`: `Đọc sâu Slide_Chuong4_BST_AVL.pdf (Trang 18 – 28: Thuật toán xoay kép LR và RL)` — Nút bên phải: `[Mở đọc ngay từ Trang 18 (Modal M0)]` (Cao 32px, nền `#18181B`, chữ `#FFFFFF` 12px).
      * Hàng Nút Hành động Chân Thẻ Tuần 3 (Space-between, viền trên 1px `#E7E5E4`, Padding trên 16px):
        + Trái: Nút Secondary "Hỏi Trợ giảng AI theo ngữ cảnh Tuần 3 (Drawer D1)".
        + Phải: Nút Primary "Làm Bài Kiểm chứng Năng lực Tuần 3 (SCR-LP-03) →" (Cao 40px, nền `#18181B`, chữ `#FFFFFF`, bo góc 6px).
  * **NODE TUẦN 4, 5, 6 — ĐANG KHÓA TUẦN TỰ (`BR-32`)**:
    + Vòng tròn Node 32x32px nền `#F5F5F4` viền `#D6D3D1` có Icon 'Lock' 14px `#78716C`.
    + Card Tuần 4 (Nền `#F5F5F4`, viền nét đứt 1px `#D6D3D1`, bo góc 10px, Padding 18px): Tiêu đề "Tuần 4: Bảng băm & Xử lý va chạm (CLO2 • 6 Giờ)" (`#78716C`) + Nhãn khóa: *"Khóa tuần tự (BR-32): Cần đạt tối thiểu 7.0/10 (70%) ở Bài kiểm chứng năng lực Tuần 3 để mở khóa."*

5. FIGMA COMPONENT SET & TRẠNG THÁI (STATES & MODALS)
- `State=Init-Missing-Prerequisite (E-LP-01)`: Trạng thái chặn khởi tạo khi sinh viên chưa có bài kiểm tra đầu vào, hiển thị thông báo `#FEF2F2` chữ `#B91C1C` kèm nút chuyển thẳng sang làm bài kiểm tra chẩn đoán.
- `State=Modal-PDF-DeepLink-Reader (SCR-LP-02-M0)`: Modal trình đọc PDF mở trực tiếp tại **Trang 18** khi sinh viên bấm vào nhiệm vụ đọc học liệu trong thẻ Tuần 3.
- `State=Modal-Rebalance-Confirm (SCR-LP-02-M1)`: Modal xác nhận tái cân bằng lộ trình (giữ nguyên các tuần đã hoàn thành, chỉ phân bổ lại các tuần còn lại và tạo phiên bản `v2` theo `BR-36`).

6. KIỂM ĐỊNH THIẾT KẾ (IMPECCABLE CRAFT FLOOR CHECKLIST)
- [x] Đúng 100% bảng màu Warm Obsidian & Alabaster (#18181B / #FAFAF9 / #FFFFFF / #F5F5F4).
- [x] Không dùng bất kỳ sắc tím, xanh công nghiệp hay đỏ rượu nào.
- [x] Thể hiện đầy đủ khóa mở tuần tự `BR-32`, giới hạn 3 lần khởi tạo `BR-35` và mở PDF đúng trang học liệu chỉ định.
```

---

## MÀN 7.2: `SCR-LP-03` & `SCR-LP-04` — BÀI KIỂM CHỨNG NĂNG LỰC (MASTERY TEST) & GIÁM SÁT LỚP HỌC (LECTURER HEATMAP)

```text
FIGMA DESIGN PROMPT: WARM OBSIDIAN & ALABASTER EDITION (HUST GR2 — SCR-LP-03 & SCR-LP-04)

1. ART DIRECTION & PALETTE PHILOSOPHY
- Palette Theme: WARM OBSIDIAN & ALABASTER (Đen Than Chì & Giấy Ngà Ấm)
- Design Continuity & Asset Reuse (BẮT BUỘC): Kế thừa trực tiếp Figma Node 46:422 (SCR-LP-03) và Node 53:506 (SCR-LP-04), đồng bộ 100% với bảng màu Warm Obsidian & Alabaster của SCR-01. Tái sử dụng Header/AppTopBar, Navigation/WorkspaceTabs, Metric Cards, Table Component, Primary Obsidian Button #18181B và Status Pill.
- Screen Code: SCR-LP-03 (Bài Kiểm Chứng Năng Lực Tuần — Mastery Test ≥ 70%) & SCR-LP-04 (Bảng Giám Sát Tiến Độ Lộ Trình Lớp Học Góc Nhìn Giảng Viên)
- Surface Mode: OPERATE / MASTERY VERIFICATION & CLASS PROGRESS MONITORING
- Kích thước Frame:
  * Desktop (Primary): 1440 x 960 px cho từng màn hình.

2. COLOR PALETTE: OBSIDIAN & WARM STONE (WCAG 2.2 AAA / AA Compliant)
- Brand & Primary Action:
  * Primary Button / Heatmap High Mastery Bar: #18181B (Zinc 900 — Obsidian Black)
  * Primary Hover: #27272A (Zinc 800)
- Warm Neutrals:
  * Page Global Background: #FAFAF9 (Stone 50)
  * Card Surface: #FFFFFF (Pure White)
  * Subtle Box / Table Header Surface: #F5F5F4 (Stone 100)
  * Text Primary: #1C1917 (Stone 900 — 16:1)
  * Text Secondary: #57534E (Stone 600 — 7.0:1)
  * Border Subtle: #E7E5E4 (Stone 200)
  * Border Input Default: #D6D3D1 (Stone 300)
- Functional Feedback:
  * Error / Failed Mastery (<70%) & At-Risk Flag (>=3 Fails BR-34): Text #B91C1C, Background #FEF2F2, Border #FECACA
  * Warning / Insufficient Question Pool Fallback E-LP-05 (<5 questions): Text #B45309, Background #FFFBEB, Border #FDE68A
  * Success / Passed Mastery (>=70%) & Flag Cleared: Text #15803D, Background #F0FDF4, Border #BBF7D0

3. TYPOGRAPHY MATRIX (Inter — Bookish Precision)
- Page Title (H1): Inter SemiBold 20px / Line-height 28px (#1C1917).
- Section Title (H2): Inter SemiBold 16px / Line-height 24px (#1C1917).
- Metric Value: Inter SemiBold 24px / Line-height 32px (#1C1917).
- Table Cell & Question Text: Inter Medium 14px / Line-height 22px (#1C1917).

4. BỐ CỤC CHI TIẾT (DESKTOP 1440 x 960 px)
KHỐI A (`SCR-LP-03`): BÀI KIỂM CHỨNG NĂNG LỰC TUẦN — MASTERY TEST (Width 1040px căn giữa)
- Header Bài Kiểm chứng (Card `#FFFFFF`, viền `#E7E5E4`, bo góc 12px, Padding 20px 24px, Space-between):
  * Trái: H1 "Bài Kiểm chứng Năng lực Tuần 3: Cây cân bằng AVL (10 Câu hỏi • CLO2)" (`#1C1917`).
  * Phải: Pill `#F5F5F4` viền `#18181B` chữ `#1C1917` `Ngưỡng đạt mở khóa Tuần 4: ≥ 7.0 / 10 (70%)` + Đồng hồ `11 : 45`.
- Khung Dự phòng Khi Chủ đề Thiếu Câu hỏi (`E-LP-05` — Nền `#FFFBEB`, viền 1px `#FDE68A`, bo góc 8px, Padding 14px 18px, Space-between):
  * Trái (`#B45309` 13px): *"Chế độ dự phòng [E-LP-05]: Khi ngân hàng câu hỏi của chủ đề có dưới 05 câu trắc nghiệm, sinh viên được phép xác nhận hoàn thành tự học tài liệu để không bị kẹt lộ trình."*
  * Phải: Nút "Xác nhận đã đọc & Nắm vững học liệu" (Cao 34px, nền `#18181B`, chữ `#FFFFFF` 12px).
- Modal Kết quả Kiểm chứng 2 Nhánh (`SCR-LP-03-M1` — Rộng 560px, nền `#FFFFFF`, bo góc 12px):
  * **Nhánh 1 (Đạt ≥ 70% — Ví dụ 8.0/10)**: Banner `#F0FDF4` viền `#BBF7D0` chữ `#15803D` *"Chúc mừng! Bạn đạt 8.0/10 (80%). Hệ thống đã chính thức mở khóa Tuần 4 và tự động gỡ cờ cảnh báo hỗ trợ trên bảng theo dõi của Giảng viên."*
  * **Nhánh 2 (Chưa đạt < 70% — Ví dụ 6.0/10, trượt lần thứ 3 liên tiếp `BR-34`)**:
    + Banner `#FEF2F2` viền `#FECACA` chữ `#B91C1C`: *"Kết quả: 6.0/10 (Chưa đạt ngưỡng 7.0/10). Tuần 3 được giữ nguyên để bạn củng cố kiến thức."*
    + Danh sách trang PDF cần đọc lại: `• Câu 4, Câu 7 (Sai về phép xoay kép LR) → Cần đọc lại Slide_Chuong4_BST_AVL.pdf [Trang 18 – 24]`.
    + Hộp Thông điệp Đồng hành Sư phạm (Nền `#FFFBEB`, viền `#FDE68A`, chữ `#B45309` 13px): *"Đừng nản lòng! Hệ thống đã gửi thông báo kết nối tới Giảng viên phụ trách lớp để hỗ trợ giải đáp trực tiếp cho bạn về chủ đề Cây AVL (BR-34)."*

KHỐI B (`SCR-LP-04`): BẢNG GIÁM SÁT TIẾN ĐỘ LỘ TRÌNH LỚP HỌC — GÓC NHÌN GIẢNG VIÊN (Width 1280px, Chế độ Read-only)
- Header Giám sát: H1 "Giám sát Tiến độ Lộ trình Học tập Lớp 148290 (IT3080)" + Pill `#F5F5F4` viền `#D6D3D1` chữ `#57534E` `Chế độ Chỉ xem (Read-only — Tôn trọng quyền tự chủ lộ trình của SV)`.
- Lưới 3 Thẻ Chỉ số KPI (Grid 3 cột, Gap 16px):
  1. `Sinh viên đã khởi tạo lộ trình`: `52 / 58 SV (89.6%)` (`#1C1917` 24px SemiBold).
  2. `Tiến độ hoàn thành tuần trung bình`: `64.2%` (Pill `#F0FDF4` chữ `#15803D` `Đúng tiến độ học kỳ`).
  3. `Sinh viên Cần trợ giúp (Trượt ≥ 3 lần liên tiếp BR-34)`: `02 Sinh viên` (Card viền `#FECACA` nền `#FEF2F2`, chữ `#B91C1C` 24px SemiBold).
- Hàng Giữa (Split 2 cột, Gap 24px):
  * Cột Trái (628px — Card `#FFFFFF`, viền `#E7E5E4`, bo góc 12px, Padding 20px): "Biểu đồ Tỷ lệ Trượt Kiểm chứng theo Chương (Bottleneck Heatmap)"
    + `Chương 1 & Chương 2`: Tỷ lệ trượt `8%` (Thanh `#15803D` thấp, ổn định).
    + `Chương 4: Cây cân bằng AVL`: Tỷ lệ trượt `42%` (Thanh `#B91C1C` cao, kèm cảnh báo `#FFFBEB` chữ `#B45309`: `Điểm nghẽn học thuật của lớp • Khuyến nghị bổ sung thêm câu hỏi ôn tập CLO2`).
  * Cột Phải (628px — Card `#FFFFFF`, viền `#E7E5E4`, bo góc 12px, Padding 20px): "Mức độ Làm chủ Chuẩn đầu ra (CLO Mastery trung bình lớp)"
    + `CLO1`: `88.5%` — Pill `#F0FDF4` chữ `#15803D` `Vững kiến thức`
    + `CLO2`: `57.4%` — Pill `#FFFBEB` chữ `#B45309` `Cần phụ đạo thêm trên lớp`
- Bảng Danh sách Sinh viên (Ưu tiên ghim Sinh viên có cờ đỏ `BR-34` lên đầu bảng):
  * Dòng 1 (Ghim đầu bảng — Nền `#FEF2F2`): `20215311 — Trần Quốc Bảo` | Mục tiêu: `8.0` | Đang ở: `Tuần 3 / 6` | Trạng thái: Pill `#FEF2F2` viền `#FECACA` chữ `#B91C1C` `Cần trợ giúp (Trượt Tuần 3 liên tiếp 3 lần - BR-34)` | Thao tác: `[Xem chi tiết lộ trình SV (Drawer D1)]`.
  * Dòng 2: `20236010 — Phạm Xuân Tuấn` | Mục tiêu: `8.5` | Đang ở: `Tuần 4 / 6` | Trạng thái: Pill `#F0FDF4` chữ `#15803D` `Đang học ổn định (Vừa vượt qua Tuần 3: 8.0/10)` | Thao tác: `[Xem chi tiết lộ trình SV]`.

5. FIGMA COMPONENT SET & TRẠNG THÁI (STATES & DRAWERS)
- `State=Drawer-Student-Roadmap-Detail (SCR-LP-04-D1)`: Khay trượt bên phải (rộng 520px, nền `#FFFFFF`, viền trái `#E7E5E4`) hiển thị chi tiết cây lộ trình 6 tuần và lịch sử các lần làm bài Kiểm chứng năng lực của sinh viên Trần Quốc Bảo ở chế độ Read-only để Giảng viên nắm bắt điểm yếu trước khi hỗ trợ.

6. KIỂM ĐỊNH THIẾT KẾ (IMPECCABLE CRAFT FLOOR CHECKLIST)
- [x] Đúng 100% bảng màu Warm Obsidian & Alabaster (#18181B / #FAFAF9 / #FFFFFF / #F5F5F4).
- [x] Không còn bất kỳ sắc tím, đỏ rượu hay xanh công nghiệp nào.
- [x] Tái sử dụng 100% Header, Table, Metric Card, Status Pill và Modal Shell từ SCR-01 và các màn trước.
- [x] Phản ánh chính xác dự phòng thiếu câu hỏi `E-LP-05`, cờ đỏ trượt 3 lần liên tiếp `BR-34` (tự động gỡ cờ khi SV thi đạt) và góc nhìn Giảng viên Read-only.
```
