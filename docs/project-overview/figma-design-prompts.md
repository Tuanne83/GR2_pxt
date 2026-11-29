# BỘ PROMPT THIẾT KẾ FIGMA TOÀN DỰ ÁN — WARM OBSIDIAN & ALABASTER EDITION (HUST GR2)
> **Dự án:** Nghiên cứu & Xây dựng Nền tảng Học tập Trực tuyến tích hợp AI theo Kiến trúc Microservice (GR2)  
> **Figma File Gốc (Base):** [`GR2 - PXT` (Key: `7dg586TbNk80UwW1zUFFYd`)](https://www.figma.com/design/7dg586TbNk80UwW1zUFFYd/GR2---PXT?node-id=0-1)  
> **Mã nguồn Frontend Base đối chiếu 1:1:** `code/fe/src/` (React + Tailwind CSS + Vite)  
> **Nguyên tắc sống còn:** Lấy **100% các màn hình và Master Components đang có sẵn trên Figma (`7dg586TbNk80UwW1zUFFYd`) và trong `code/fe/src/` làm BASE gốc**. Chỉ bổ sung các vùng/nút còn thiếu hoặc sửa lỗi nghiệp vụ ngay trên khung Base đó; tuyệt đối không tự bịa ra hệ thống Header, Card hay màu sắc khác lệch khỏi các màn đã dựng.

---

## PHẦN 0: DANH MỤC MASTER COMPONENTS & BASE LAYOUTS ĐANG CÓ TRÊN FIGMA / CODE FE (BẮT BUỘC LẤY LÀM BASE)

Khi prompt hoặc dựng bất kỳ màn hình nào, bắt buộc dùng đúng **4 bộ Khung Điều Hướng (Navigation Base)** và **5 Master Components** đã có sẵn trên Figma và `code/fe/src/`:

1. **Base Header 1 — `AdminTopNav` (Figma Nodes `53:610`, `53:1197`, `60:329` / Code `AdminTopNav.tsx`):**
   * Chiều cao `56px` (`1440 x 56 px`), nền `#FFFFFF`, viền dưới `1px solid #E7E5E4`, Padding ngang `32px`.
   * **Cụm Trái:** Ô vuông đen `16x16px` (`#18181B`) + Chữ `"AI Learning Platform"` (`14px` SemiBold `#1C1917`) + Vạch ngăn dọc `1x16px` (`#E7E5E4`) + Huy hiệu đen `"ADMIN CONSOLE"` (Nền `#18181B`, chữ trắng `11px` Bold, `px-2 py-0.5 rounded`) + **3 Tab điều hướng chính** cao `56px`: `Người dùng & Tài khoản` | `Danh mục & Lớp học` | `Cấu hình AI & Hệ thống` (Tab active chữ `#18181B` SemiBold có gạch chân đáy `2px #18181B`).
   * **Cụm Phải:** Chấm tròn xanh `8x8px` (`#15803D`) + `"Hệ thống: Bình thường"` (`12px` `#15803D`) + Avatar tròn `32x32px` nền `#18181B` chữ trắng `"AD"` + `"Quản trị viên Hệ thống"` (`13px` Medium `#1C1917`) + Chevron `12px`.

2. **Base Header 2 — `AppTopNav` (Figma Nodes `9:806`, `9:813` / Code `AppTopNav.tsx` — dùng cho `SCR-02`):**
   * Chiều cao `56px` (`1440 x 56 px`), nền `#FFFFFF`, viền dưới `1px solid #E7E5E4`, Padding ngang `32px`.
   * **Cụm Trái:** Logo `HUST • Official monochrome wordmark` (`142 x 28 px`, đơn sắc `#1C1917`) + `"HỌC TẬP & KHẢO THÍ SỐ"` (`13px` SemiBold, tracking `0.65px`, `#1C1917`) + Vạch dọc `1x16px` + Nút chọn học kỳ `"Học kỳ 2025.2 ▾"` (Cao `28px`, nền `#F5F5F4`).
   * **Cụm Giữa:** Ô tìm kiếm toàn cục `Global command search` (`380 x 34 px`, nền `#FAFAF9`, viền `1px #E7E5E4`, bo góc `6px`): Icon Search `15px` + Placeholder `"Tìm kiếm môn học, mã lớp, tài liệu..."` (`12px` `#78716C`) + Phím tắt `"⌘K"` (`31 x 22 px`, viền `#E7E5E4`).
   * **Cụm Phải:** Nút chuông `NotificationBell` `34x34px` (kèm badge số đỏ `#B91C1C`) + Nút `UserMenu (variant="pill")` bo tròn `rounded-full` cao `34px`, nền `#FAFAF9`, viền `#E7E5E4` (Avatar tròn `26x26px` `#18181B` + `"Tên - Mã số"` `12px` Medium + Vai trò `"Sinh viên"`/`"Giảng viên"` `11px` `#57534E` + Chevron).

3. **Base Header 3 — `CourseHeader` 3 Tầng (Figma Node `9:1548` / Code `CourseHeader.tsx` & `ClassWorkspacePage.tsx` — dùng cho không gian lớp học `SCR-03`):**
   * **Tầng 1 (`Global navigation`, `1440 x 56 px`, Padding ngang `40px`, nền `#FFFFFF`, viền dưới `#E7E5E4`):** Ô vuông đen `16x16px` (`#18181B`) có icon sách trắng `11px` + `"AI Learning Platform"` (`14px` SemiBold) + Vạch dọc `1x16px` + Breadcrumb `"Lớp học phần  /  CS101: Cấu trúc Dữ liệu & Giải thuật"` (`13px` Medium `#57534E`). Bên phải: Chuông thông báo `32x32px` + Avatar tròn `32x32px` `"TP"` + `"Tuấn Phạm ▾"`.
   * **Tầng 2 (`Course header`, `1440 x 80 px`, Padding ngang `40px`, nền `#FFFFFF`, viền dưới `#E7E5E4`):** Trái gồm hàng nhãn (Badge `"Học kỳ 2025.2"` nền `#F5F5F4` cao `20px` + `"Mã lớp: 148290"` `12px` `#78716C`) và tiêu đề lớn `"CS101 — Cấu trúc Dữ liệu & Giải thuật"` (`20px` Bold `#1C1917`). Phải gồm `"Tiến độ học tập: 68%"` (`12px` `#57534E`) + Thanh tiến độ `120 x 6 px` (Nền `#F5F5F4`, thanh fill `#18181B`).
   * **Tầng 3 (`Course navigation tabs`, `1440 x 48 px`, Padding ngang `40px`, nền `#FFFFFF`, viền dưới `#E7E5E4`, Gap `32px`):** Các tab cao `48px` có icon SVG `16x16px` bên trái, tab active có gạch chân đáy `2px #18181B` và chữ SemiBold `#18181B`.

4. **Base Header 4 — `Focused Sub-Screen Topbar` (Figma Nodes `10:334`, `11:329`, `43:417`, `46:329`, `46:491`, `53:329`, `53:507`):**
   * Chiều cao `56px` (`1440 x 56 px`), nền `#FFFFFF`, viền dưới `1px solid #E7E5E4`, Padding ngang `32px`.
   * **Cụm Trái:** Brand `"AI Learning Platform"` (`162 x 20 px`, ô vuông đen `#18181B` + tên) + Vạch dọc `1x16px` + Nút `"← Quay lại môn học"` (`139 x 32 px`, nền `#FFFFFF`, viền `1px #E7E5E4`, bo góc `6px`, chữ `12px` Medium `#1C1917`) + Breadcrumb ngữ cảnh (`"CS101 / ..."` `12px` `#78716C`).
   * **Cụm Phải:** Trạng thái/Hạn mức hoặc cụm nút hành động + Avatar tròn `30x30px` / `32x32px` `"TP"` + Tên người dùng.

5. **5 Master Components Dùng Chung (`admin-primitives.tsx`, `modal-shell.tsx`, `CourseCard.tsx`):**
   * `Metric Card`: Cao `108px` (`332 x 108 px` trong lưới 4 cột `1376px`, Gap `16px`), nền `#FFFFFF`, viền `1px #E7E5E4`, bo góc `8px`, Padding `16px 20px`.
   * `CourseCard`: Rộng `430px`, cao `286px` (Sinh viên) hoặc `314px` (Giảng viên), nền `#FFFFFF` tuyền (không dùng header đen), viền `1px #E7E5E4`, chia 3 phần (Header mã môn monospace + badge tín chỉ `#F5F5F4` + tên môn; Body lịch học + thanh tiến độ `4px` `#18181B` + hộp cảnh báo; Footer icon bot + nút `"Vào lớp học →"` `h-8 bg-[#18181B]`).
   * `ModalShell`: Nền phủ `rgba(24, 24, 27, 0.55)`, hộp thoại nền `#FFFFFF`, viền `1px #E7E5E4`, bo góc `12px`, Header cao `56px`–`68px` nền `#FCFCFB` viền dưới `#E7E5E4` có nút đóng `30x30px`, Footer nền `#FAFAF9` viền trên `#E7E5E4`.

---

# FLOW 01: XÁC THỰC & VÒNG ĐỜI TÀI KHOẢN (`MD.AUTH`)

---

## MÀN 1.1: `SCR-01` — CỔNG ĐĂNG NHẬP NỘI BỘ (BASE FIGMA NODE `8:15`, `8:205`, `8:275` & `LoginPage.tsx`)

```text
FIGMA DESIGN PROMPT: WARM OBSIDIAN & ALABASTER EDITION (HUST GR2 — SCR-01)

1. ART DIRECTION & PALETTE PHILOSOPHY
Palette Theme: WARM OBSIDIAN & ALABASTER (Đen Than Chì & Giấy Ngà Ấm)
Tone of Voice: Điềm đạm, trí thức, mang đậm chất thư viện học thuật hiện đại. Triệt tiêu hoàn toàn cảm giác "xanh công nghiệp", "tím bóng bẩy" hay "đỏ rượu".
Screen Code: SCR-01 — Cổng Đăng Nhập Nội Bộ (Admin-Provisioned Login)
Base Figma Node: Frame `8:15` (SCR-01 • Desktop — Warm Obsidian), Component Set `8:205` (5 States), Frame `8:275` (First-time password activation) & Code `code/fe/src/pages/auth/LoginPage.tsx`.
Surface Mode: OPERATE (Môi trường khép kín, tài khoản do Admin cấp, không đăng ký tự do, không SSO thứ ba).
Kích thước Frame:
* Desktop (Primary): 1440 x 900 px (Split-column: 42% Visual Panel 605px / 58% Form Container 835px).
* Mobile: 375 x 812 px (Single Column card, nền giấy ngà).

2. COLOR PALETTE: OBSIDIAN & WARM STONE (WCAG 2.2 AAA / AA Compliant)
Brand & Primary Action (Đen than chì sang trọng):
* Primary Button / Action: #18181B (Zinc 900 — Obsidian Black tuyền sắc sảo)
* Primary Hover: #27272A (Zinc 800)
* Focus Ring Token: 0 0 0 3px rgba(24, 24, 27, 0.15), Border: #18181B
* Caret Color: #18181B
Warm Neutrals (Loại bỏ ánh xanh lạnh):
* Left Panel Background: #18181B (Zinc 900 — Đen than chì trầm tĩnh)
* Page Global Background: #FAFAF9 (Stone 50 — Trắng ngà ấm áp, dễ chịu cho mắt)
* Form Card Surface: #FFFFFF (Pure White)
* Text Primary: #1C1917 (Stone 900 — Đen mực in, tương phản 16:1)
* Text Secondary: #57534E (Stone 600 — Xám đá ấm, tương phản 7.0:1)
* Text Placeholder: #78716C (Stone 500 — Tương phản 4.6:1, ĐẠT chuẩn WCAG AA)
* Border Subtle: #E7E5E4 (Stone 200 — Mỏng 1px sắc gọn)
* Border Input Focus: #18181B (Zinc 900)
Functional Feedback:
* Error: Text #B91C1C, Background #FEF2F2, Border #FECACA
* Warning / At-risk: Text #B45309 (Warm Amber), Background #FFFBEB, Border #FDE68A
* Success: Text #15803D, Background #F0FDF4, Border #BBF7D0

3. TYPOGRAPHY MATRIX (Inter — Bookish Precision)
Headline Editorial (Cột trái): Inter SemiBold 30px / Line-height 38px / Tracking -0.02em (#F4F4F5 trắng ngà).
Form Title (H1): Inter SemiBold 24px / Line-height 32px (#1C1917, mực in sắc nét, không gradient).
Form Body: Inter Regular 14px / Line-height 20px (#57534E).
Input Label: Inter Medium 13px / Line-height 18px (#1C1917).
Input Text & Button: Inter Medium 14px / Line-height 22px.
Helper / Metadata: Inter Regular 12px / Line-height 16px.

4. BỐ CỤC CHI TIẾT (DESKTOP 1440 x 900 px — KHỚP 1:1 NODE `8:15`)
CỘT TRÁI (42% — 605px, Node `8:16` `Institutional editorial`): EDITORIAL & INSTITUTIONAL TRUST
* Nền: Đen than chì `#18181B`, bề mặt nhám mờ tối giản, không màu mè.
* Padding: 64px 48px, Auto-layout Vertical, căn lề trên (Top-aligned), Gap: 48px.
* Cụm Header (`8:19`):
  - Logo HUST tối giản (`8:20` `HUST • Official monochrome wordmark`, 154x30.4px, đơn sắc trắng ngà #F4F4F5).
  - Tên phân hệ (`8:26`): "CỔNG HỌC TẬP & KHẢO THÍ SỐ" (#E7E5E4, 14px Medium, tracking 0.05em).
* Cụm Nội dung chính (`8:27` `Academic platform introduction`):
  - Tiêu đề (`8:28`): "Nền tảng Tích hợp AI theo Kiến trúc Microservice" (Inter SemiBold 28px, #F4F4F5).
  - Đoạn mô tả (`8:29`): "Hệ thống quản lý học phần, hỗ trợ giảng viên biên soạn - chấm điểm tự động và đồng hành cá nhân hóa lộ trình học tập cho sinh viên." (#A8A29E, 14px, Line-height 22px).
  - Operational Status Badge (`8:30`, 271x30px): Viền 1px `rgba(255, 255, 255, 0.12)`, padding 6px 14px, bo góc 6px, nền `rgba(255, 255, 255, 0.04)`:
    Text: "Học kỳ 2026.1 • Hệ thống thử nghiệm GR2" (#D6D3D1, 12px). *(Đã loại bỏ dòng Footer đơn vị chủ quản)*

CỘT PHẢI (58% — 835px, Node `8:17` `Authentication workbench`): AUTHENTICATION WORKBENCH
* Bố cục: Nền giấy ngà `#FAFAF9`, Form Frame (`8:206`, 400x570px) nổi bật ở giữa (`x=217.5, y=165`) với nền trắng `#FFFFFF`, bo góc 12px, viền 1px `#E7E5E4`, Box-shadow cực nhẹ `0 1px 3px rgba(0,0,0,0.04)`, Max-width: 400px, Padding: 36px 32px, Gap: 24px.
* Form Header:
  - H1: "Đăng nhập hệ thống" (Inter SemiBold 24px, #1C1917).
  - Phụ đề: "Sử dụng tài khoản nội bộ do Quản trị viên (Admin) cấp để truy cập." (#57534E, 14px).
* Input 1: Tên đăng nhập / Mã số:
  - Label: "Tên đăng nhập hoặc Mã số" (Inter Medium 13px, #1C1917, có `*`).
  - Input Container: Chiều cao 44px, bo góc 6px, viền 1px `#D6D3D1`, padding 0 14px, nền `#FFFFFF`.
  - Prefix Icon: Icon 'User' SVG 18px màu `#78716C`.
  - Placeholder: "vd: 20236010, CB1024 hoặc admin" (#78716C — tương phản 4.6:1).
* Input 2: Mật khẩu:
  - Label hàng ngang: Trái "Mật khẩu *" (Inter Medium 13px, #1C1917); Phải "Quên mật khẩu?" (Inter Medium 13px, gạch chân nhẹ, màu #1C1917, vùng click 44x44px — mở popover hướng dẫn liên hệ Admin cấp lại mật khẩu tạm).
  - Input Container: Chiều cao 44px, bo góc 6px, viền 1px `#D6D3D1`, padding 0 14px.
  - Prefix Icon: Icon 'Lock' SVG 18px màu `#78716C`. Value: `••••••••••••`. Suffix Icon: Icon 'Eye' / 'EyeOff' SVG 18px màu `#78716C`.
* Tùy chọn bổ sung (Options Row):
  - Checkbox hình vuông 18x18px bo góc 4px, viền `#A8A29E`. Khi check: nền đen `#18181B` kèm icon tick trắng.
  - Text: "Duy trì đăng nhập trong 30 ngày" (Inter Regular 13px, #44403C).
* Nút Đăng nhập chính (Primary Action Button):
  - Nút "Đăng nhập" (Full-width 336px, Chiều cao 44px, Bo góc 6px, Nền `#18181B`, Text trắng Inter Medium 14px, Hover `#27272A`).
* Footer Form:
  - Khung thông báo nhỏ: Nền `#F5F5F4`, viền 1px `#E7E5E4`, bo góc 6px, padding 12px:
    Text: "Chưa nhận được tài khoản hoặc cần cấp lại mật khẩu? Vui lòng liên hệ Quản trị viên (Admin) của bộ môn." (#57534E, 12px, căn giữa).

5. FIGMA COMPONENT SET & TRẠNG THÁI (5 STATES — NODE `8:205` & `FirstLoginDialog.tsx`)
* `State=Default` (`8:32`): Viền input `#D6D3D1`, placeholder `#78716C`, nút đen `#18181B` sắc nét.
* `State=Focus-Visible` (`8:66`): Viền input chuyển đen `#18181B`, Focus Ring khói `0 0 0 3px rgba(24, 24, 27, 0.15)`.
* `State=Inline-Error` (`8:101`): Viền input chuyển đỏ `#B91C1C`. Text lỗi ngay dưới ô: *"Tên đăng nhập hoặc mật khẩu không chính xác. Vui lòng kiểm tra lại thông tin được cấp."*
* `State=Loading` (`8:136`): Nút đăng nhập mờ 70%, hiển thị Spinner SVG xoay tròn trắng kèm chữ *"Đang xác thực..."*.
* `State=First-Time-Password-Change` (`8:174` & Frame `8:275` / Code `FirstLoginDialog.tsx`):
  - Modal trung tâm (`400 x 422 px`, Padding `36px 32px`, bo góc `12px`, nền `#FFFFFF`, viền `#E7E5E4`) đặt trên lớp phủ `Modal backdrop` (`8:292`, `1440 x 900 px`).
  - Tiêu đề: "Đổi mật khẩu lần đầu" (24px SemiBold `#1C1917`).
  - Mô tả: "Tài khoản của bạn đang sử dụng mật khẩu mặc định từ Quản trị viên. Vui lòng đặt mật khẩu mới để kích hoạt tài khoản." (14px `#57534E`).
  - 2 trường `IconField` cao 44px có icon 'Lock' và nút ẩn/hiện con mắt: `Mật khẩu mới` & `Xác nhận mật khẩu` (9–64 ký tự, không khoảng trắng).
  - Nút bấm full-width cao 44px nền `#18181B`: "Kích hoạt & Tiếp tục".

6. KIỂM ĐỊNH THIẾT KẾ (IMPECCABLE CRAFT FLOOR CHECKLIST)
- [x] Khớp 1:1 với Figma Node `8:15`, `8:205`, `8:275` và `LoginPage.tsx` / `FirstLoginDialog.tsx`.
- [x] Không còn bất kỳ sắc tím, đỏ rượu hay xanh công nghiệp.
- [x] Áp dụng chuẩn phong cách Warm Obsidian & Alabaster (#18181B / #FAFAF9).
```

---

## MÀN 1.2: `SCR-AD-01` — QUẢN TRỊ TÀI KHOẢN & PHÂN QUYỀN NGƯỜI DÙNG (BASE FIGMA NODE `53:609`, `53:881` & `AdminUsersPage.tsx`)

```text
FIGMA DESIGN PROMPT: WARM OBSIDIAN & ALABASTER EDITION (HUST GR2 — SCR-AD-01 & SCR-AD-01-M2)

1. ART DIRECTION & PALETTE PHILOSOPHY
Palette Theme: WARM OBSIDIAN & ALABASTER (Đen Than Chì & Giấy Ngà Ấm)
Tone of Voice: Bảng điều khiển học vụ chính xác, điềm đạm, rõ ràng.
Screen Code: SCR-AD-01 — Quản Trị Tài Khoản & Phân Quyền Người Dùng (Admin User Provisioning & Account Management)
Base Figma Node & Code (BẮT BUỘC LẤY LÀM BASE):
* Figma Frame `53:609` (`SCR-AD-01 — Admin User Provisioning & Account Management`, `1440 x 960 px`)
* Figma Frame `53:881` (`SCR-AD-01-M2 — Add User & Account Provisioning Modal (Overlay)`, `1440 x 960 px`, Dialog `53:1131` `600 x 624 px`)
* Code FE: `code/fe/src/pages/admin/AdminUsersPage.tsx`, `AddUserDialog.tsx`, `UserActionDialogs.tsx`.
Kích thước Frame: Desktop `1440 x 960 px` (Top Navigation `56px` + Main Content `1376px` căn giữa với lề trái/phải `32px`).

2. COLOR PALETTE: OBSIDIAN & WARM STONE (WCAG 2.2 AAA / AA Compliant)
Brand & Primary Action:
* Primary Button / Active Tab / Checkbox Checked: #18181B (Zinc 900)
* Primary Hover: #27272A (Zinc 800)
* Focus Ring Token: 0 0 0 3px rgba(24, 24, 27, 0.15), Border: #18181B
Warm Neutrals:
* Page Global Background: #FAFAF9 (Stone 50)
* Card / Table / Modal Surface: #FFFFFF (Pure White)
* Modal Header Surface: #FCFCFB
* Table Header & Subtle Pill Surface: #F5F5F4 (Stone 100)
* Text Primary: #1C1917 (Stone 900 — 16:1)
* Text Secondary: #57534E (Stone 600 — 7.0:1)
* Text Placeholder: #78716C (Stone 500 — 4.6:1)
* Border Subtle: #E7E5E4 (Stone 200)
* Border Input Default: #D6D3D1 (Stone 300)
Functional Feedback:
* Error / Locked Account: Text #B91C1C, Background #FEF2F2, Border #FECACA
* Warning / Pending First Password Change: Text #B45309, Background #FFFBEB, Border #FDE68A
* Success / Active Account: Text #15803D, Background #F0FDF4, Border #BBF7D0

3. TYPOGRAPHY MATRIX (Inter & Monospace — Bookish Precision)
Page Title (H1): Inter Bold 20px / Line-height 24px / Tracking -0.4px (#1C1917).
Page Subtitle: Inter Regular 12px / Line-height 16px (#57534E).
Metric Card Value: Inter Bold 22px / Line-height 28px (#1C1917; thẻ Active Students màu #15803D; thẻ Chờ đổi MK màu #B45309).
Table Column Header: Inter SemiBold 11px / Line-height 16px / Uppercase (#78716C).
User Full Name: Inter SemiBold 13px / Line-height 20px (#1C1917).
Monospace Code (MSSV / Username / Temp Password): Monospace 12px / Line-height 16px (#1C1917).

4. BỐ CỤC CHI TIẾT (DESKTOP 1440 x 960 px — LẤY NGUYÊN BASE FIGMA NODE `53:609` & `AdminUsersPage.tsx`)
KHU VỰC 1: GLOBAL ADMIN NAVIGATION (`53:610`, `1440 x 56 px`, Tái sử dụng Master `AdminTopNav`)
* Nền `#FFFFFF`, viền dưới `1px #E7E5E4`, Padding ngang `32px`.
* Trái (`53:625`): Ô vuông đen `16x16px` (`#18181B`) + `"AI Learning Platform"` (`14px` SemiBold) + Vạch dọc `1x16px` + Badge `"ADMIN CONSOLE"` (Nền `#18181B`, chữ trắng `11px` Bold) + 3 Tab:
  1. `Người dùng & Tài khoản` (**Đang Active**: Chữ `#18181B` SemiBold `13px`, gạch chân đáy `2px #18181B`)
  2. `Danh mục & Lớp học` (`#57534E` Medium `13px`)
  3. `Cấu hình AI & Hệ thống` (`#57534E` Medium `13px`)
* Phải (`53:640`): Chấm tròn xanh `8x8px` + `"Hệ thống: Bình thường"` (`12px` `#15803D`) + Avatar tròn `32x32px` nền `#18181B` chữ `"AD"` + `"Quản trị viên Hệ thống"` (`13px` Medium `#1C1917`).

KHU VỰC 2: HEADER TRANG & NÚT HÀNH ĐỘNG (`53:611`, `x=32, y=80, width=1376, height=44`)
* Trái (`53:648`):
  - H1 (`53:649`): `"Quản trị Tài khoản & Phân quyền Người dùng"` (`20px` Bold `#1C1917`).
  - Mô tả (`53:650`): `"Cấp phát tài khoản tập trung, quản lý vai trò và trạng thái kích hoạt đổi mật khẩu lần đầu."` (`12px` `#57534E`).
* Phải (`53:651`, Gap `8px`, cao `36px`):
  - *(Theo Figma `53:652` & `53:654`)*: Nút Secondary `"Tải file mẫu Excel"` (`129 x 36 px`) + Nút Secondary `"Nhập danh sách từ Excel/CSV"` (`208 x 36 px`, viền `#D6D3D1`, nền `#FFFFFF`).
  - Nút Primary (`53:656`): `"+ Thêm người dùng mới"` (`170 x 36 px`, nền `#18181B`, chữ trắng `12px` SemiBold, bo góc `6px`).

KHU VỰC 3: DẢI 4 THẺ METRIC (`53:612`, `x=32, y=140, width=1376, height=108`, 4 thẻ `332 x 108 px`, Gap `16px`)
* Thẻ 1 (`53:613` — Nền `#FFFFFF`, viền `#E7E5E4`): Label `"Tổng số tài khoản"` (`11px` `#78716C`) • Giá trị `"1,420"` (`22px` Bold `#1C1917`) • Note `"Toàn bộ hệ thống GR2"` (`11px` `#57534E`).
* Thẻ 2 (`53:614` — Nền `#FFFFFF`, viền `#E7E5E4`): Label `"Sinh viên đang hoạt động"` • Giá trị `"1,340"` (`22px` Bold `#15803D`) • Note `"Đã kích hoạt mật khẩu"` (`11px` `#15803D`).
* Thẻ 3 (`53:615` — Nền `#FFFFFF`, viền `#E7E5E4`): Label `"Giảng viên phụ trách"` • Giá trị `"68"` (`22px` Bold `#1C1917`) • Note `"14 bộ môn chuyên ngành"` (`11px` `#57534E`).
* Thẻ 4 (`53:616` — Nền `#FFFBEB`, viền `#FDE68A`): Label `"Chờ đổi mật khẩu lần đầu"` (`11px` Bold `#B45309`) • Giá trị `"12 tài khoản"` (`22px` Bold `#B45309`) • Note `"Cần nhắc nhở kích hoạt"` (`11px` `#B45309`).

KHU VỰC 4: BẢNG QUẢN LÝ NGƯỜI DÙNG (`53:617`, `x=32, y=264, width=1376`, Nền `#FFFFFF`, viền `1px #E7E5E4`, bo góc `8px`)
* Thanh Tìm kiếm & Bộ lọc (`53:618`, cao `52px`, Padding ngang `20px`, viền dưới `1px #E7E5E4`):
  - Trái (`53:670`, Gap `12px`):
    + Ô tìm kiếm (`320 x 32 px`, viền `#D6D3D1`, bo góc `6px`): Icon Search `14px` + Placeholder `"Tìm theo tên, email hoặc MSSV..."` (`12px` `#78716C`).
    + Dropdown 1 (`FilterSelect` cao `32px`): `"Tất cả vai trò (SV, GV, Admin)"`.
    + Dropdown 2 (`FilterSelect` cao `32px`): `"Tất cả trạng thái"`.
  - Phải (`53:684`): `"Đã chọn: 0 người dùng"` (`12px` `#78716C`).
* Header Bảng (`53:619`, cao `40px`, nền `#FAFAF9`, viền dưới `1px #E7E5E4`, Padding ngang `20px`, khớp `AdminUsersPage.tsx`):
  - Cột 1 (`w-10`): Checkbox chọn tất cả (`14x14px`, bo góc `3px`).
  - Cột 2 (`w-[270px]`): `HỌ VÀ TÊN & MÃ ĐỊNH DANH`
  - Cột 3 (`w-[140px]`): `TÊN ĐĂNG NHẬP`
  - Cột 4 (`w-[170px]`): `MẬT KHẨU` (Hiển thị `••••••••••`, nếu đang ở trạng thái chờ kích hoạt thì bấm vào xem được mật khẩu khởi tạo tạm thời theo `PasswordCell` trong `AdminUsersPage.tsx`).
  - Cột 5 (`w-[250px]`): `EMAIL HỆ THỐNG`
  - Cột 6 (`w-[150px]`): `VAI TRÒ (ROLE)`
  - Cột 7 (`w-[180px]`): `KHOA / LỚP HỌC PHẦN`
  - Cột 8 (`w-[200px]`): `TRẠNG THÁI TÀI KHOẢN`
  - Cột 9 (`w-[246px]`, căn phải): `THAO TÁC`
* 4 Dòng Dữ liệu Mẫu (Mỗi dòng cao `58px`, viền dưới `1px #E7E5E4`, khớp Figma `53:620`..`53:623`):
  1. Dòng 1 (`53:620` — Sinh viên đang hoạt động): Avatar tròn `28x28px` nền `#F5F5F4` chữ `"XT"` + `"Phạm Xuân Tuấn"` (`13px` SemiBold) & `"• MSSV: 20210001"` (`12px` `#78716C`) | Username `20210001` | Password `••••••••••` | Email `tuan.px210001@sis.hust.edu.vn` | RoleBadge `"Sinh viên"` (Nền `#F5F5F4`, viền `#E7E5E4`) | Khoa `"Trường CNTT & Truyền thông"` | StatusBadge `"✓ Đang hoạt động"` (Nền `#F0FDF4`, viền `#BBF7D0`, chữ `#15803D`) | Cột Thao tác: 3 nút `IconButton` vuông `28x28px` (`Sửa Họ tên & Khoa`, `Đặt lại mật khẩu tạm`, `Khóa tài khoản`).
  2. Dòng 2 (`53:621` — Giảng viên phụ trách): Avatar `"VA"` + `"TS. Nguyễn Văn An"` & `"• MSGV: GV0012"` | RoleBadge `"Giảng viên"` | StatusBadge `"✓ Đang hoạt động"`.
  3. Dòng 3 (`53:622` — Chờ đổi MK lần đầu): Avatar `"TK"` + `"Lê Tuấn Kiệt"` & `"• MSSV: 20236045"` | StatusBadge `"⏳ Chờ đổi MK lần đầu"` (Nền `#FFFBEB`, viền `#FDE68A`, chữ `#B45309`).
  4. Dòng 4 (`53:623` — Tài khoản đã khóa): Avatar `"VV"` + `"Ngô Văn Vĩnh"` & `"• MSSV: 20204112"` | StatusBadge `"✕ Đã khóa tài khoản"` (Nền `#FEF2F2`, viền `#FECACA`, chữ `#B91C1C`) | Nút thao tác thứ 3 đổi sang icon `Mở khóa`.
* Thanh Phân trang (`53:624`, cao `48px`, Padding ngang `20px`, Space-between):
  - Trái (`53:699`): `"Hiển thị 1–25 trong tổng số 1,420 tài khoản"` (`12px` `#78716C`).
  - Phải (`53:700`): Các nút vuông `28x28px` (`[‹] [1 - nền #18181B chữ trắng] [2] [3] … [57] [›]`).

5. FIGMA COMPONENT SET & TRẠNG THÁI (MODALS TRÊN BASE `53:881`, `AddUserDialog.tsx` & `UserActionDialogs.tsx`)
* `State=Modal-Add-User (SCR-AD-01-M2 — Figma Frame 53:881, Dialog 53:1131 600x624px)`:
  - Lớp phủ `Obsidian backdrop • 45%` (`53:1130`), hộp thoại trung tâm `600 x 624 px`, nền `#FFFFFF`, bo góc `12px`.
  - Header (`53:1132`, cao `68px`, Padding ngang `28px`, viền dưới `#E7E5E4`): Tiêu đề `"Thêm người dùng mới"` (`18px` Bold `#1C1917`), mô tả `"Cấp phát tài khoản định danh cá nhân vào hệ thống LMS."`, nút đóng `28x28px`.
  - Body (`53:1133`, Padding `24px 28px`, Gap `18px`):
    1. Thanh chọn `VAI TRÒ TÀI KHOẢN (ROLE)` dạng Segmented 3 nút (`53:1141`, cao `36px`, nền `#FAFAF9`, viền `#E7E5E4`): `[Sinh viên (Student) - Active nền trắng viền #18181B]` | `[Giảng viên (Instructor)]` | `[Quản trị viên (Admin)]`.
    2. Hàng 2 cột (`53:1150`): `Họ và tên *` (Input cao `40px`) & `Mã số sinh viên (MSSV) *` (Input cao `40px`).
    3. `Email tổ chức / trường học *` (`53:1159`, Input cao `40px` + hint `"Tài khoản đăng nhập sẽ sử dụng địa chỉ email này."`).
    4. `Mật khẩu` (`53:1171`, Input cao `40px`, tự động sinh chuỗi 12 ký tự như `Hust@2026!7xK`, cho phép Admin sửa/sao chép).
    5. `Khoa / Viện đào tạo *` (`53:1165`, Select cao `40px`: `"Trường Công nghệ Thông tin & Truyền thông"`).
    6. Checkbox (`53:1181`): `"Gửi thông tin tài khoản và mật khẩu tạm thời đến email của người dùng ngay sau khi tạo."`
  - Footer (`53:1134`, cao `68px`, nền `#FAFAF9`, viền trên `#E7E5E4`, Padding ngang `28px`, Space-between): Nút `"Hủy bỏ"` (`h-9`) và nút Primary `"Tạo tài khoản & Cấp phát →"` (`h-9 bg-[#18181B] text-white`).
* `State=Modal-Reset-Temp-Password (ResetPasswordDialog.tsx — rộng 480px)`:
  - Khung cảnh báo nền `#FFFBEB` viền `#FDE68A` chữ `#B45309`: *"Lưu ý hiệu lực tức thì (BR.QLT.01): Tài khoản sẽ chuyển về trạng thái Chờ kích hoạt (hiệu lực 30 ngày) và mọi phiên đăng nhập đang mở của người dùng này sẽ bị thu hồi ngay lập tức."*
  - Ô input mật khẩu tạm mới kèm 2 nút `"Sinh lại"` và `"Sao chép"`.
* `State=Modal-Lock-Unlock (LockUnlockDialog.tsx — rộng 460px)`:
  - Xác nhận khóa tài khoản kèm ô nhập `"Lý do khóa tài khoản (tùy chọn, tối đa 350 ký tự)"`.
* `State=Modal-Edit-User (EditUserDialog.tsx — rộng 460px)`:
  - Hiển thị khối chỉ đọc `Mã định danh` + `Vai trò hệ thống` (nền `#FAFAF9`), chỉ cho phép sửa `Họ và tên *` và `Khoa / Viện trực thuộc *` (`BR.QLT.02`).

6. KIỂM ĐỊNH THIẾT KẾ (IMPECCABLE CRAFT FLOOR CHECKLIST)
- [x] Lấy đúng 100% Base từ Figma Frame `53:609`, `53:881` và code `AdminUsersPage.tsx` / `AddUserDialog.tsx` / `UserActionDialogs.tsx`.
- [x] Giữ nguyên bảng màu Warm Obsidian & Alabaster (#18181B / #FAFAF9 / #FFFFFF / #F5F5F4).
- [x] Tuyệt đối không có nút xóa cứng người dùng trên bảng (chỉ có 3 nút IconButton 28x28px: Sửa, Đặt lại MK, Khóa/Mở khóa).
```

---

# FLOW 02: QUẢN TRỊ HỌC VỤ & CẤU HÌNH HỆ THỐNG (`MD.LMSC` ADMIN)

---

## MÀN 2.1: `SCR-AD-02` — DANH MỤC HỌC PHẦN & PHÂN LỚP THEO HỌC KỲ (BASE FIGMA NODE `53:1196`, `53:1464` & `AdminCatalogPage.tsx`)

```text
FIGMA DESIGN PROMPT: WARM OBSIDIAN & ALABASTER EDITION (HUST GR2 — SCR-AD-02 & SCR-AD-02-M1)

1. ART DIRECTION & PALETTE PHILOSOPHY
Palette Theme: WARM OBSIDIAN & ALABASTER (Đen Than Chì & Giấy Ngà Ấm)
Screen Code: SCR-AD-02 — Danh Mục Học Phần & Phân Lớp Theo Học Kỳ (Academic Catalog & Class Term Management)
Base Figma Node & Code (BẮT BUỘC LẤY LÀM BASE):
* Figma Frame `53:1196` (`SCR-AD-02 — Academic Catalog & Class Term Management`, `1440 x 960 px`)
* Figma Frame `53:1464` (`SCR-AD-02-M1 — Open Course Class Section Modal (Overlay)`, Dialog `53:1727` `660 x 860 px`)
* Code FE: `code/fe/src/pages/admin/AdminCatalogPage.tsx`, `OpenCourseClassDialog.tsx`, `CatalogManageDialogs.tsx`.
Kích thước Frame: Desktop `1440 x 960 px` (AdminTopNav `56px` + Main Content `1376px` căn giữa, lề `32px`).

2. COLOR PALETTE: OBSIDIAN & WARM STONE (WCAG 2.2 AAA / AA Compliant)
* Giữ nguyên 100% bảng màu Warm Obsidian & Alabaster từ `SCR-01` và `SCR-AD-01`:
  - Primary Action / Active Tab / Checkbox Checked: `#18181B` (Hover `#27272A`)
  - Canvas: `#FAFAF9`, Surface: `#FFFFFF`, Modal Header: `#FCFCFB`, Subtle Badge: `#F5F5F4`
  - Text Primary: `#1C1917`, Secondary: `#57534E`, Placeholder: `#78716C`
  - Borders: `#E7E5E4` (Subtle), `#D6D3D1` (Input/Line)
  - Feedback: Success `#15803D` / `#F0FDF4` / `#BBF7D0`; Warning `#B45309` / `#FFFBEB` / `#FDE68A`; Error `#B91C1C` / `#FEF2F2` / `#FECACA`.

3. TYPOGRAPHY MATRIX (Inter — Bookish Precision)
* Page Title (H1): Inter Bold 20px / Line-height 24px / Tracking -0.4px (#1C1917).
* KPI Card Value: Inter Bold 18px–20px / Line-height 24px (#1C1917; thẻ Full 4 AI màu #15803D).
* Sub-Tab Label: Inter SemiBold 12px (#1C1917 khi active, #57534E khi inactive).
* Table Header: Inter SemiBold 11px / Uppercase (#78716C).
* Course Row Title: Inter Bold 13px / Line-height 20px (#1C1917).

4. BỐ CỤC CHI TIẾT (DESKTOP 1440 x 960 px — KHỚP 1:1 BASE FIGMA NODE `53:1196` & `AdminCatalogPage.tsx`)
KHU VỰC 1: GLOBAL ADMIN NAVIGATION (`53:1197`, `1440 x 56 px`, Tái sử dụng Master `AdminTopNav`)
* Tab thứ 2 `Danh mục & Lớp học` đang **Active** (chữ `#18181B` SemiBold, gạch chân đáy `2px #18181B`).

KHU VỰC 2: HEADER TRANG & BỘ CHỌN HỌC KỲ (`53:1222`, `x=32, y=80, width=1376, height=44`)
* Trái (`53:1234`):
  - H1 (`53:1235`): `"Danh mục Học phần & Phân lớp theo Học kỳ"` (`20px` Bold `#1C1917`).
  - Mô tả (`53:1236`): `"Quản lý mã học phần, gán giảng viên phụ trách lớp và kích hoạt không gian học tập tích hợp AI."` (`12px` `#57534E`).
* Phải (`53:1237`, Gap `8px`):
  - Select học kỳ (`53:1238`, `268 x 36 px`, nền `#FFFFFF`, viền `#D6D3D1`, bo góc `6px`): `"Chọn học kỳ: Học kỳ 2025.2 (Hiện tại) ▾"`.
  - Nút Primary (`53:1242`, `164 x 36 px`, nền `#18181B`, chữ trắng `12px` SemiBold, bo góc `6px`): `"+ Mở lớp học phần mới"`.

KHU VỰC 3: 4 THẺ KPI THỐNG KÊ HỌC KỲ (`53:1223`, `x=32, y=140, width=1376, height=108`, 4 thẻ `332 x 108 px`, Gap `16px`)
* Thẻ 1 (`53:1224`): `"Học kỳ đang diễn ra"` • `"Học kỳ 2025.2"` (`18px` Bold `#1C1917`) • `"Bắt đầu: 15/02/2026 • Kết thúc: 30/06/2026"`.
* Thẻ 2 (`53:1225`): `"Số lớp học phần đang mở"` • `"24 lớp"` (`20px` Bold `#1C1917`) • `"Bao gồm 8 môn chuyên ngành"`.
* Thẻ 3 (`53:1226`): `"Lớp đã kích hoạt đầy đủ 4 AI"` • `"24 / 24 lớp (100%)"` (`18px` Bold `#15803D`) • `"RAG, Barem, Quiz, Roadmap"` (`#15803D`).
* Thẻ 4 (`53:1227`): `"Tổng lượt đăng ký sinh viên"` • `"1,340 lượt"` (`20px` Bold `#1C1917`) • `"Trung bình 56 SV / lớp"`.

KHU VỰC 4: THANH 4 SUB-TABS DANH MỤC HỌC VỤ (Khớp `AdminCatalogPage.tsx` dòng 542–606, cao `40px`, viền dưới `1px #E7E5E4`, Gap `24px`)
1. `Phân lớp học phần` + Badge số lượng `24` (**Đang Active**: gạch chân `2px #18181B`, chữ `#1C1917` SemiBold)
2. `Danh mục Môn học gốc` + Badge `8` (Khi chọn hiện nút `"+ Thêm Môn học mới"` bên phải)
3. `Danh mục Học kỳ đào tạo` + Badge `3` (Khi chọn hiện nút `"+ Thêm Học kỳ mới"` bên phải)
4. `Danh mục Khoa / Viện` + Badge `4` (Khi chọn hiện nút `"+ Thêm Khoa / Viện"` bên phải)

KHU VỰC 5: BẢNG PHÂN LỚP HỌC PHẦN (`53:1228`, `x=32, width=1376`, nền `#FFFFFF`, viền `1px #E7E5E4`, bo góc `8px`)
* Thanh Tìm kiếm & Lọc (`53:1229`, cao `52px`, Padding ngang `20px`, viền dưới `#E7E5E4`):
  - Trái: Ô tìm kiếm `360 x 32 px` (`"Tìm kiếm môn học, mã lớp hoặc giảng viên..."`).
  - Phải: Dropdown `"Tất cả Khoa / Viện ▾"` + Checkbox đang tích đen `#18181B` `"Chỉ xem lớp đang mở"`.
* Header 6 Cột (`53:1230`, cao `40px`, nền `#FAFAF9`, viền dưới `#E7E5E4`, đúng độ rộng chuẩn Figma):
  1. `MÃ HỌC PHẦN & TÊN MÔN HỌC` (`w-[330px]`)
  2. `MÃ LỚP KỲ` (`w-[120px]`)
  3. `GIẢNG VIÊN PHỤ TRÁCH` (`w-[230px]`)
  4. `SĨ SỐ SINH VIÊN` (`w-[140px]`)
  5. `MÔ-ĐUN AI ĐANG KÍCH HOẠT` (`w-[250px]`)
  6. `QUẢN LÝ LỚP HỌC` (`w-[266px]`, căn phải)
* Các Dòng Dữ liệu Lớp học (`53:1231`..`53:1233`, mỗi dòng cao `62px`, viền dưới `#E7E5E4`):
  - Dòng 1 (`53:1231`): Icon quyển sách `20px` + `"CS101 — Cấu trúc Dữ liệu & Giải thuật"` (`13px` Bold) & `"(3 tín chỉ)"` (`11px` `#78716C`) | Badge `"Mã: 148290"` (Nền `#F5F5F4`, chữ Bold `#1C1917`) | Avatar tròn `28px` `"VA"` + `"TS. Nguyễn Văn An"` & `"Khoa KHMT"` | `"58 / 60 sinh viên"` | Cụm 4 icon AI (`ai-rag.svg`, `ai-barem.svg`, `ai-quiz.svg`, `ai-roadmap.svg` kèm dấu tích xanh nhỏ) + `"Full 4 AI"` (`11px` `#15803D`) | Cột Quản lý lớp học: Nút chữ `"Xem danh sách SV"` + Nút viền đen `"Vào Không gian Lớp"` (`h-7 rounded border border-[#18181B] bg-white px-2.5 text-[11px] font-semibold text-[#18181B]`).
  - Dòng 2 (`53:1232`): `"IT3080 — Mạng máy tính"` (`3 tín chỉ`) | `"Mã: 148291"` | `"PGS. Trần Thị Mai"` | `"60 / 60 sinh viên"` | `"Full 4 AI"`.
  - Dòng 3 (`53:1233`): `"IT4440 — Kiến trúc phần mềm"` (`4 tín chỉ`) | `"Mã: 148292"` | `"TS. Vũ Đình Tuấn"` | `"45 / 60 sinh viên"` | `"Full 4 AI"`.

5. FIGMA COMPONENT SET & TRẠNG THÁI (MODAL MỞ LỚP `53:1464` / `OpenCourseClassDialog.tsx` & 3 SUB-TABS DANH MỤC)
* `State=Modal-Open-Course-Class (SCR-AD-02-M1 — Figma Frame 53:1464, Dialog 53:1727 660x860px / Code 720px)`:
  - Lớp phủ `Obsidian backdrop • 55%` (`53:1726`), hộp thoại `660 x 860 px` nền `#FFFFFF`, bo góc `12px`.
  - Header (`53:1728`, cao `56px`–`68px`, nền `#FCFCFB`, viền dưới `#E7E5E4`): `"Mở lớp học phần mới & Phân công giảng viên"`, nút đóng `30x30px`.
  - Body (`53:1729`, Padding `16px 24px`, Gap `12px`):
    + Hàng 1 (Grid 2 cột): `Học kỳ đào tạo *` (`Học kỳ 2025.2`) & `Khoa / Viện quản lý` (Chỉ đọc, nền `#F5F5F4`: `Trường Công nghệ Thông tin & TT (SoICT)`).
    + Hàng 2 (Grid 2 cột): `Môn học / Học phần trong Danh mục *` (`IT4010 — Mạng máy tính (3 tín chỉ)`) & `Giảng viên phụ trách chính *` (`TS. Nguyễn Văn Hùng • hung.nv@hust.edu.vn`).
    + Hàng 3 (Grid 2 cột): `Mã lớp học phần *` (Tự động gợi ý mã chưa dùng `IT4010-01`) & `Tên hiển thị lớp học *` (`Lớp Mạng máy tính — Thứ 2 Kíp 2`).
    + Hàng 4 (Grid 3 cột): `Lịch học` (`Thứ 2 (Tiết 3-5)`), `Phòng học` (`D9-401`), `Sĩ số tối đa` (`60` — biên 1..300).
    + Hàng 5 (`Phương thức thêm danh sách sinh viên` — Grid 2 thẻ Radio): Thẻ 1 đang chọn (viền `#18181B` nền `#FAFAF9`): `"Thêm sinh viên sau (Khởi tạo lớp trống)"`; Thẻ 2 làm mờ 60% kèm badge `"Sẽ có ở GR3"`: `"Tải lên file danh sách sinh viên Excel (.xlsx / .csv)"`.
    + Hàng 6 (`Kích hoạt các Module AI cho lớp học này` — Grid 2x2 trên nền `#F4F4F5`): 4 thẻ Checkbox đang tích đen `#18181B`: `Trợ giảng RAG Tri thức`, `Chấm Tự luận theo Rubric`, `Sinh đề thi Trắc nghiệm`, `Đánh giá Năng lực & Lộ trình`.
  - Footer (`53:1731`, cao `56px`, nền `#FAFAF9`, viền trên `#E7E5E4`): Nút `"Hủy bỏ"` và nút Primary `"+ Mở lớp học phần & Cấp phát không gian"` (`bg-[#18181B] text-white`).
* `State=SubTabs-Courses-Semesters-Departments (CatalogManageDialogs.tsx)`:
  - Bảng và hộp thoại Thêm/Sửa/Xóa cho `Môn học gốc` (Mã môn, Tên môn, Số tín chỉ 1–10, Khoa/Viện), `Học kỳ đào tạo` (Mã kỳ, Tên kỳ, Ngày bắt đầu, Ngày kết thúc, Checkbox nguyên tử `Đặt làm học kỳ hiện tại`), và `Khoa / Viện` (chặn xóa `E-LM-03` khi `referenceCount > 0`).

6. KIỂM ĐỊNH THIẾT KẾ (IMPECCABLE CRAFT FLOOR CHECKLIST)
- [x] Lấy nguyên Base từ Figma Frame `53:1196`, `53:1464` và code `AdminCatalogPage.tsx` / `OpenCourseClassDialog.tsx`.
- [x] Bổ sung thanh 4 Sub-tabs học vụ ngay phía trên bảng dữ liệu đúng như code `AdminCatalogPage.tsx`.
- [x] Giữ nguyên 100% bảng màu Warm Obsidian & Alabaster (#18181B / #FAFAF9 / #FFFFFF / #F5F5F4).
```

---

## MÀN 2.2: `SCR-AD-03` — CẤU HÌNH CHỨC NĂNG HỆ THỐNG (FEATURE FLAGS) & GIÁM SÁT MICROSERVICES (BASE FIGMA NODE `60:328` & `AdminConfigPage.tsx`)

```text
FIGMA DESIGN PROMPT: WARM OBSIDIAN & ALABASTER EDITION (HUST GR2 — SCR-AD-03)

1. ART DIRECTION & PALETTE PHILOSOPHY
Palette Theme: WARM OBSIDIAN & ALABASTER (Đen Than Chì & Giấy Ngà Ấm)
Screen Code: SCR-AD-03 — Cấu Hình AI, Hạn Mức Vận Hành & Giám Sát Hệ Thống
Base Figma Node & Code (BẮT BUỘC LẤY LÀM BASE):
* Figma Frame `60:328` (`SCR-AD-03 — Cấu hình Chức năng Hệ thống (Feature Flags) & Giám sát Microservices`, `1440 x 960 px`)
* Code FE: `code/fe/src/pages/admin/AdminConfigPage.tsx`.
Kích thước Frame: Desktop `1440 x 960 px` (AdminTopNav `56px` + Main Content `1376px` căn giữa, lề `32px`).

2. COLOR PALETTE: OBSIDIAN & WARM STONE (WCAG 2.2 AAA / AA Compliant)
* Giữ nguyên 100% bảng màu Warm Obsidian & Alabaster (đồng bộ các chip phạm vi lớp học sang tone Warm Stone `#FAFAF9` viền `#D6D3D1` chữ `#1C1917` như trong `AdminConfigPage.tsx` dòng 299 để loại bỏ hoàn toàn ánh xanh công nghiệp):
  - Primary Button / Switch Toggle ON: `#18181B`
  - Switch Toggle OFF: `#D6D3D1`
  - Page Background: `#FAFAF9`, Card Surface: `#FFFFFF`, Card Header Surface: `#FCFCFB`
  - Audit Terminal Surface (Figma `60:560`): `#18181B` chữ `#D6D3D1` (hoặc danh sách nền trắng viền `#F5F5F4` như `AdminConfigPage.tsx`).

3. TYPOGRAPHY MATRIX (Inter & Monospace — Bookish Precision)
* Page Title (H1): Inter Bold 20px / Line-height 24px / Tracking -0.4px (#1C1917).
* Card Header Title (H2): Inter SemiBold 14px / Line-height 20px (#1C1917).
* Feature Flag Name: Inter SemiBold 13px–14px / Line-height 20px (#1C1917).
* Feature Flag Key & Service Name: Monospace 11px–12px (#78716C / #1C1917).

4. BỐ CỤC CHI TIẾT (DESKTOP 1440 x 960 px — KHỚP 1:1 BASE FIGMA NODE `60:328` & `AdminConfigPage.tsx`)
KHU VỰC 1: GLOBAL ADMIN NAVIGATION (`60:329`, `1440 x 56 px`, Tái sử dụng Master `AdminTopNav`)
* Tab thứ 3 `Cấu hình AI & Hệ thống` đang **Active** (chữ `#18181B` SemiBold, gạch chân đáy `2px #18181B`).

KHU VỰC 2: HEADER TRANG & 2 NÚT ĐIỀU KHIỂN (`60:330`, `x=32, y=80, width=1376`)
* Trái:
  - H1 (`60:362`): `"Cấu hình AI & Giám sát Hệ thống"` (`20px` Bold `#1C1917`).
  - Mô tả (`60:363`): `"Bật/tắt phân hệ AI, đặt hạn mức vận hành và theo dõi sức khỏe các dịch vụ."` (`12px` `#57534E`).
* Phải (Gap `8px`):
  - Nút Secondary (`60:364`, cao `36px`, nền `#FFFFFF`, viền `#D6D3D1`, bo góc `6px`): `"Kiểm tra kết nối"`.
  - Nút Primary (`60:368`, cao `36px`, nền `#18181B`, chữ trắng `12px` SemiBold, bo góc `6px`): `"Lưu thay đổi cấu hình"`.

KHU VỰC 3: 4 THẺ METRIC GIÁM SÁT (`60:331`, `x=32, y=174, width=1376, height=108`, 4 thẻ `332 x 108 px`, Gap `16px`)
1. Thẻ 1 (`60:372`): `"Nút dịch vụ trực tuyến"` • `"9/9 Online"` (`22px` Bold `#15803D`) • `"Mọi dịch vụ đang hoạt động"` (`#15803D`).
2. Thẻ 2 (`60:378`): `"Độ trễ trung bình"` • `"42 ms"` (`22px` Bold `#1C1917`) • `"Của lần thăm dò hiện tại"`.
3. Thẻ 3 (`60:384`): `"Hàng đợi RabbitMQ"` • `"14 jobs"` (`22px` Bold `#1C1917`) • `"4 Chấm bài • 1 Sinh đề • 9 Lộ trình"`.
4. Thẻ 4 (`60:390`): `"Điểm vector (Qdrant)"` • `"1,248,500"` (`22px` Bold `#1C1917`) • `"Đoạn tri thức đã lập chỉ mục"`.

KHU VỰC 4: LƯỚI 2 CỘT CHÍNH (`x=32, y=310, width=1376`, Gap `24px`: Cột Trái `820px` / Cột Phải `528px`)
CỘT TRÁI (`820px` — Gồm 2 Card xếp dọc, Gap `16px`):
* **CARD 1 (`60:332` — `820 x 382 px`): `"Công tắc phân hệ AI"`** (Header nền `#FCFCFB` cao `48px` viền dưới `#E7E5E4`, kèm badge `"4 Modules"` nền `#F5F5F4`):
  - 4 dòng cấu hình phân hệ AI (Mỗi dòng Padding `16px 20px`, viền dưới `#F5F5F4`):
    1. `Trợ giảng RAG Tri thức Lớp học` (`FLAG_AI_TUTOR_RAG`) — Phải: Nhãn `"Đang bật"` (`#15803D`) + Switch `36x20px` nền `#18181B` — Hàng dưới: `Phạm vi áp dụng:` Select `"Toàn trường — Tất cả môn học"`.
    2. `Chấm điểm Tự luận OCR & Rubric` (`FLAG_AI_ESSAY_GRADING`) — Switch `#18181B` `"Đang bật"` — `Phạm vi áp dụng:` Select `"Chỉ các lớp thử nghiệm"` + Các thẻ Chip lớp học nền `#FAFAF9` viền `#D6D3D1` chữ monospace `#1C1917`: `[IT4010 ×]` `[IT3080 ×]` + Select viền nét đứt `"+ Thêm lớp thử nghiệm"`.
    3. `Sinh đề thi Trắc nghiệm chuẩn Bloom` (`FLAG_AI_QUIZ_GEN`) — Switch `#18181B` `"Đang bật"` — `Phạm vi áp dụng:` `"Toàn trường — Tất cả môn học"`.
    4. `Đánh giá Năng lực & Lộ trình Thích ứng` (`FLAG_AI_LEARNING_PATH`) — Switch `#18181B` `"Đang bật"` — `Phạm vi áp dụng:` `"Chỉ các lớp thử nghiệm"` + `[IT4010 ×]` + `"+ Thêm lớp thử nghiệm"`.
* **CARD 2 (`60:333` — `820 x 228 px`): `"Hạn mức vận hành"`** (Header nền `#FCFCFB` cao `48px` viền dưới `#E7E5E4`):
  - Lưới 2x2 (Padding `20px`, Gap `16px`, mỗi ô gồm Label `12px` SemiBold, Input số cao `36px` viền `#D6D3D1` kèm đơn vị bên phải, và dòng chú thích biên `Từ min đến max • mặc định ...`):
    1. `Hạn ngạch RAG mỗi Sinh viên`: `50` `câu/ngày` (`Từ 1 đến 200 câu/ngày • mặc định 50`)
    2. `Kích thước file Bài nộp Tự luận (SV)`: `20` `MB/file` (`Từ 1 đến 50 MB/file • mặc định 20`)
    3. `Kích thước Giáo trình RAG (GV)`: `50` `MB/file` (`Từ 5 đến 100 MB/file • mặc định 50`)
    4. `Số lần Thử lại tối đa (Worker Retry)`: `3` `lần thử` (`Từ 1 đến 10 lần thử • mặc định 3`)

CỘT PHẢI (`528px` — Gồm 2 Card xếp dọc, Gap `16px`):
* **CARD 3 (`60:334` — `528 x 408 px`): `"Sức khỏe 9 nút dịch vụ"`** (Header nền `#FCFCFB` cao `48px` viền dưới `#E7E5E4`):
  - Danh sách 9 dòng dịch vụ (Mỗi dòng cao `33px`–`40px`, Padding ngang `20px`, viền dưới `#F5F5F4`, gồm chấm tròn xanh `6x6px` `#15803D`, tên service monospace, cổng `:8001`..`:9000` trong pill `#F5F5F4`, thông số Ping/Queue và trạng thái `"Hoạt động"` `#15803D`):
    1. `auth-service` (`:8001` • `Ping: 16ms` • `RAM: 210MB`)
    2. `course-service` (`:8002` • `Ping: 24ms` • `DB: 18/50 conn`)
    3. `ai-tutor-rag` (`:8003` • `Ping: 110ms` • `Active: 86 sess`)
    4. `ai-essay-worker` (`:8004` • `Queue: 4 jobs` • `OCR: 1.8s`)
    5. `ai-quiz-worker` (`:8005` • `Queue: 1 job` • `LLM: 2.1s`)
    6. `ai-learning-path` (`:8006` • `Ping: 38ms` • `Cache: 89% hit`)
    7. `RabbitMQ Broker` (`:5672` • `Queues: 3` • `Ack: 35 m/s`)
    8. `Qdrant Vector DB` (`:6333` • `Vecs: 1.2M` • `RAM: 4.8GB`)
    9. `MinIO S3 Storage` (`:9000` • `Used: 86.4GB` • `I/O: 8.5M/s`)
* **CARD 4 (`60:335` — `528 x 194 px`): `"Nhật ký Cấu hình Gần nhất (Audit Trail)"`**:
  - Hiển thị 4 bản ghi kiểm toán gần nhất với mã hành động monospace, tên quản trị viên và thời gian thực hiện.

5. FIGMA COMPONENT SET & TRẠNG THÁI
* `State=Default`: Toàn bộ 9 nút dịch vụ trực tuyến, nút `"Lưu thay đổi cấu hình"` mờ 40% khi chưa có thay đổi (`!dirty`).
* `State=Dirty-Unsaved & Field-Error (E-LM-08)`: Khi nhập hạn mức ngoài biên (vd `500` câu/ngày > `200`), viền ô input chuyển đỏ `#B91C1C` và hiện banner cảnh báo nền `#FEF2F2` viền `#FECACA` chữ `#B91C1C` ở đầu trang.

6. KIỂM ĐỊNH THIẾT KẾ (IMPECCABLE CRAFT FLOOR CHECKLIST)
- [x] Khớp 1:1 với Figma Frame `60:328` và code `AdminConfigPage.tsx`.
- [x] Các thẻ chip lớp học thử nghiệm dùng đúng nền `#FAFAF9` viền `#D6D3D1` chữ `#1C1917` (không dùng xanh dương).
```

---

# FLOW 03: KHÔNG GIAN LỚP HỌC, HỌC LIỆU & ĐỀ CƯƠNG CLO (`MD.LMSC` WORKSPACE)

---

## MÀN 3.1: `SCR-02` — DASHBOARD LỚP HỌC PHẦN SINH VIÊN & GIẢNG VIÊN (BASE FIGMA NODE `9:805`, `9:812`, `9:1175`, `9:1194` & `CourseDashboard.tsx`)

```text
FIGMA DESIGN PROMPT: WARM OBSIDIAN & ALABASTER EDITION (HUST GR2 — SCR-02)

1. ART DIRECTION & PALETTE PHILOSOPHY
Palette Theme: WARM OBSIDIAN & ALABASTER (Đen Than Chì & Giấy Ngà Ấm)
Screen Code: SCR-02 — Dashboard Lớp Học Phần (Student & Instructor Course Dashboard)
Base Figma Node & Code (BẮT BUỘC LẤY LÀM BASE):
* Figma Frame `9:805` (`SCR-02 • Student — Course dashboard`, `1440 x 960 px`)
* Figma Frame `9:812` (`SCR-02 • Instructor — Course dashboard`, `1440 x 960 px`)
* Figma Component Set `9:1175` (`CourseCard` — 12 Variants, rộng `430px`, cao `286px` cho Student / `314px` cho Instructor)
* Figma Component Set `9:1194` (`DeadlineItem` — 3 Variants `Urgent`, `Upcoming`, `Later`, `300 x 106 px`)
* Code FE: `code/fe/src/components/dashboard/CourseDashboard.tsx`, `CourseCard.tsx`, `DashboardSidebar.tsx`, `AppTopNav.tsx`.
Kích thước Frame: Desktop `1440 x 960 px` (`Global navigation` `56px` + `Academic workspace` `1240 x 832 px` tại `x=100, y=88`).

2. COLOR PALETTE: OBSIDIAN & WARM STONE (WCAG 2.2 AAA / AA Compliant)
* Giữ nguyên 100% bảng màu Warm Obsidian & Alabaster từ `SCR-01`:
  - Primary Button / Progress Bar Fill: `#18181B`
  - Page Global Background: `#FAFAF9`
  - CourseCard & Sidebar Surface: `#FFFFFF` (TUYỆT ĐỐI KHÔNG dùng header thẻ màu đen — toàn bộ thẻ `CourseCard` có nền `#FFFFFF` tuyền, phân tách bằng đường kẻ mảnh `1px #F5F5F4` đúng như Figma `9:1175` và `CourseCard.tsx`)
  - Credits Pill & AI Quick Box Surface: `#F5F5F4` / `#FAFAF9`
  - Text Primary: `#1C1917`, Secondary: `#57534E`, Placeholder: `#78716C`
  - Border Subtle: `#E7E5E4`, Hover Border: `#A8A29E`
  - Alert / Deadline Feedback: Urgent Error `#B91C1C` / `#FEF2F2` / `#FECACA`; Soon Warning `#B45309` / `#FFFBEB` / `#FDE68A`; Later Neutral `#57534E` / `#F5F5F4`.

3. TYPOGRAPHY MATRIX (Inter & Monospace — Bookish Precision)
* Page Title (`Lớp học phần`): Inter SemiBold 22px / Line-height 28px (#1C1917).
* Operational Summary: Inter Regular 13px / Line-height 18px (#57534E).
* Course Code on Card (`IT3070`, `IT3080`): Monospace Medium 12px / Line-height 16px (#57534E).
* Course Title on Card: Inter SemiBold 16px / Line-height 22px (#1C1917).
* Sidebar Heading: Inter SemiBold 14px / Line-height 20px (#1C1917).
* Deadline Kind Label (`BÀI TỰ LUẬN`, `QUIZ TUẦN`): Inter Medium 10px / Uppercase / Tracking 0.4px (#78716C).

4. BỐ CỤC CHI TIẾT (DESKTOP 1440 x 960 px — KHỚP 1:1 BASE FIGMA NODE `9:805`, `9:812` & `CourseDashboard.tsx`)
KHU VỰC 1: GLOBAL NAVIGATION (`9:806` / `AppTopNav.tsx`, `1440 x 56 px`, nền `#FFFFFF`, viền dưới `1px #E7E5E4`, Padding ngang `32px`)
* Cụm Trái (`9:1198`):
  - Logo `HUST • Official monochrome wordmark` (`142 x 28 px`, đơn sắc `#1C1917`).
  - Tên cổng (`9:1205`): `"HỌC TẬP & KHẢO THÍ SỐ"` (`13px` SemiBold, tracking `0.65px`, `#1C1917`).
  - Vạch dọc `1x16px` (`#E7E5E4`) + Nút chọn kỳ (`9:1207`, `121 x 28 px`, nền `#F5F5F4`, bo góc `4px`): `"Học kỳ 2025.2 ▾"`.
* Cụm Giữa (`9:1253` `Global command search`, `380 x 34 px`, nền `#FAFAF9`, viền `1px #E7E5E4`, bo góc `6px`, Padding ngang `12px`):
  - Icon Search `15px` + Placeholder `"Tìm kiếm môn học, mã lớp, tài liệu..."` (`12px` `#78716C`) + Phím tắt `<kbd>` `"⌘K"` (`31 x 22 px`, viền `#E7E5E4`, chữ `11px` `#78716C`).
* Cụm Phải (`9:1260`):
  - Nút chuông `NotificationBell` (`34 x 34 px`) có chấm số đỏ `#B91C1C` góc trên phải (khi bấm mở hộp thoại thả xuống `380 x 460 px` có nút `"Đánh dấu tất cả đã đọc"`).
  - Nút `UserMenu (variant="pill")` (`236 x 34 px`, bo tròn `rounded-full`, nền `#FAFAF9`, viền `#E7E5E4`): Avatar tròn `26x26px` nền `#18181B` chữ trắng `"T"` + `"Tuấn Phạm - 20236010"` (`12px` Medium `#1C1917`) + `"Sinh viên"` (`11px` `#57534E`) + Chevron `12px`.

KHU VỰC 2: ACADEMIC WORKSPACE HEADER (`9:807`, `x=100, y=88, width=1240`)
* Hàng Tiêu đề (`height=40px`, Space-between):
  - Trái: H1 `"Lớp học phần"` (`22px` SemiBold `#1C1917`).
  - Phải: Nhãn `"Học kỳ đào tạo"` (`12px` `#57534E`) + `FilterSelect` (`min-w-[180px] h-8`): `"Học kỳ 2025.2 (Hiện tại)"` (hoặc bộ lọc trạng thái lớp).
* Dòng Tóm tắt Vận hành (`9:1239`, `y=52`):
  - Bản Sinh viên (`9:805`): `"Học kỳ 2025.2 • Bạn đang theo học 4 lớp học phần • 2 nhiệm vụ sắp đến hạn trong 48 giờ tới."` (`13px` `#57534E`).
  - Bản Giảng viên (`9:812`): `"Học kỳ 2025.2 • Phụ trách 3 lớp học phần • 18 bài tự luận AI đã chấm chờ phê duyệt."` (`13px` `#57534E`).

KHU VỰC 3: LƯỚI 2 CỘT CHÍNH (`y=100, width=1240`, Gap `20px`: Trái `Course grid` `880px` / Phải `Urgent operational sidebar` `340px`)
CỘT TRÁI (`9:810` — `880px`, Grid 2 cột x 2 hàng các thẻ `CourseCard` `430px`, Gap `20px`):
* Cấu trúc chuẩn 1 Thẻ `CourseCard` (`9:1175` & `CourseCard.tsx` — Rộng `430px`, cao `286px` cho SV / `314px` cho GV, nền `#FFFFFF`, bo góc `8px`, viền `1px #E7E5E4` hoặc viền `#FECACA` khi có cảnh báo đỏ / `#FDE68A` khi có cảnh báo vàng):
  - **Phần Header Thẻ (`border-b border-[#F5F5F4] px-5 pt-4 pb-3 gap-2`):**
    + Hàng 1 (`h-[22px]`): Trái là Mã môn học monospace (`IT3070`, `IT3080`, `IT4440`, `IT3090` — `12px` Medium `#57534E`); Phải là Badge tín chỉ (`"3 Tín chỉ"` — cao `22px`, nền `#F5F5F4`, chữ `11px` Medium `#1C1917`, bo góc `4px`).
    + Hàng 2: Tên môn học (`"Hệ điều hành"`, `"Mạng máy tính"`, `"Kiến trúc Phần mềm"`, `"Cơ sở dữ liệu"` — `16px` SemiBold `#1C1917`).
    + Hàng 3: Dòng meta (`"Mã lớp: 148290 • GV: TS. Nguyễn Văn An"` cho SV, hoặc `"Mã lớp: 148290 • Sĩ số: 58/60 sinh viên"` cho GV — `12px` `#78716C`).
  - **Phần Thân Thẻ (`flex-1 px-5 py-3.5 gap-2.5`):**
    + Dòng lịch học: Icon lịch `14px` + `"Thứ 3 (Tiết 1-3) • Phòng D9-401"` (`12px` `#57534E`).
    + Thanh tiến độ lộ trình (Bản SV): `"Tiến độ lộ trình AI: Tuần 3/8 (68%)"` (`12px` `#57534E`) + Thanh ngang mỏng `4px` (`h-1 bg-[#E7E5E4]`, phần fill `bg-[#18181B]`).
    + Hộp Cảnh báo Việc cần làm (`course.alert`):
      * Trạng thái `UrgentDeadline` (Đỏ): Nền `#FEF2F2`, viền `#FECACA`, chữ `#B91C1C` `12px` SemiBold (`"Hạn nộp Bài tự luận số 2: Hôm nay, 23:59"`).
      * Trạng thái `PendingGrading` (Vàng hổ phách): Nền `#FFFBEB`, viền `#FDE68A`, chữ `#B45309` `12px` SemiBold (`"14 bài tự luận AI đã chấm • Chờ giảng viên duyệt"`).
    + Danh sách Huy hiệu Phân hệ AI đang bật (`aiBadges`): Các pill cao `22px` nền `#F5F5F4` viền `#D6D3D1` chữ `#1C1917` `11px` Medium (`[Trợ giảng RAG]`, `[Chấm Barem]`, `[Trắc nghiệm AI]`, `[Lộ trình]`).
  - **Phần Chân Thẻ (`h-[60px] px-5 pt-3 pb-4 flex items-center justify-between`):**
    + Trái: Icon `bot.svg` `13px` + `"Trợ giảng RAG • 4 tài liệu đã đồng bộ"` (`12px` `#57534E`).
    + Phải: Nút `"Vào lớp học →"` (`h-8 / 32px`, nền `#18181B`, chữ trắng `12px` Medium, bo góc `4px`, kèm icon mũi tên `12px`).

CỘT PHẢI (`9:811` / `DashboardSidebar.tsx` — `340 x 532 px`, Card `#FFFFFF`, viền `1px #E7E5E4`, bo góc `8px`, Padding `20px`, Gap `24px`):
* Tiêu đề Sidebar (`9:1492`): `"Nhiệm vụ sắp đến hạn"` (SV) hoặc `"Công việc giảng dạy cần xử lý"` (GV) (`14px` SemiBold `#1C1917`).
* Danh sách 3 mục `DeadlineItem` (`9:1493`, mỗi mục Padding dưới `18px`, Gap `6px`):
  1. Mục 1 (`Urgent <24h`): Nhãn `"BÀI TỰ LUẬN"` (`10px` Uppercase `#78716C`) • `"Phân tích & Cài đặt Cây cân bằng AVL"` (`13px` Medium `#1C1917`) • `"IT3070 — Cấu trúc Dữ liệu & GT"` (`12px` `#57534E`) • Pill hạn `"Hôm nay, 23:59"` (Cao `22px`, nền `#FEF2F2`, chữ `#B91C1C` `11px` Medium).
  2. Mục 2 (`Upcoming <48h`): Nhãn `"MASTERY TEST"` • `"Kiểm chứng năng lực Tuần 3"` • Pill hạn `"Ngày mai, 18:00"` (Nền `#FFFBEB`, chữ `#B45309`).
  3. Mục 3 (`Later`): Nhãn `"QUIZ ÔN TẬP"` • `"Trắc nghiệm Chương 4"` • Pill hạn `"05/12/2026"` (Nền `#F5F5F4`, chữ `#57534E`).
* Hộp Lối tắt Trợ giảng AI (`9:1512`, `298 x 104 px`, nền `#FAFAF9`, viền `1px #E7E5E4`, bo góc `6px`, Padding `14px`, Gap `10px`):
  - Hàng đầu: Icon `sparkles.svg` `14px` + `"Trợ giảng AI môn học"` (`12px` Medium `#1C1917`).
  - Câu gợi ý chữ nghiêng (`12px` Italic `#57534E`): `"“Vì sao thao tác xoay kép LR trên cây AVL có độ phức tạp O(1)?”"`.
  - Link gạch chân (`12px` Medium `#1C1917`): `"Tiếp tục trò chuyện"`.

5. FIGMA COMPONENT SET & TRẠNG THÁI
* `Frame 9:805`: `SCR-02 • Student — Course dashboard` (4 thẻ `CourseCard` cao `286px`).
* `Frame 9:812`: `SCR-02 • Instructor — Course dashboard` (3 thẻ `CourseCard` cao `314px` có cờ cảnh báo duyệt điểm & sinh viên cần trợ giúp).
* `Component Set 9:1175`: 12 Variants của `CourseCard` (`Role=Student/Instructor` × `AlertState=None/UrgentDeadline/PendingGrading` × `Hover=False/True`).
* `Symbol 9:1195`: `EmptyState` (`880 x 400 px`) khi học kỳ chưa có lớp học phần nào.

6. KIỂM ĐỊNH THIẾT KẾ (IMPECCABLE CRAFT FLOOR CHECKLIST)
- [x] Khớp 1:1 tới từng pixel với Figma Frame `9:805`, `9:812`, `9:1175`, `9:1194` và code `CourseDashboard.tsx` / `CourseCard.tsx` / `DashboardSidebar.tsx`.
- [x] Thẻ `CourseCard` giữ nguyên nền trắng `#FFFFFF` thanh lịch của Figma gốc, không tự ý tô đen phần header thẻ.
```

---

## MÀN 3.2: `SCR-03` — KHÔNG GIAN LỚP HỌC PHẦN, TỔNG QUAN, KHO TÀI LIỆU, DANH MỤC CHƯƠNG & CHUẨN ĐẦU RA CLO (BASE FIGMA NODE `9:1548` & `ClassWorkspacePage.tsx`)

```text
FIGMA DESIGN PROMPT: WARM OBSIDIAN & ALABASTER EDITION (HUST GR2 — SCR-03 WORKSPACE PANELS)

1. ART DIRECTION & PALETTE PHILOSOPHY
Palette Theme: WARM OBSIDIAN & ALABASTER (Đen Than Chì & Giấy Ngà Ấm)
Screen Code: SCR-03 — Không Gian Lớp Học Phần (Class Workspace Shell & 4 Core Academic Panels: Tổng quan, Tài liệu, Danh mục Chương, Chuẩn đầu ra CLO)
Base Figma Node & Code (BẮT BUỘC LẤY LÀM BASE):
* Figma Frame `9:1548` (`CS101 • AI Tutor workspace — Desktop 1440`, `1440 x 960 px` — Khung Header 3 tầng chuẩn của Lớp học phần)
* Code FE (Đã dựng hoàn chỉnh):
  - `code/fe/src/components/course/CourseHeader.tsx` (Khung Header 3 tầng `56px + 80px + 48px`)
  - `code/fe/src/pages/course/ClassWorkspacePage.tsx` (Khung điều phối các Tab động của lớp)
  - `code/fe/src/components/course/ClassOverviewPanel.tsx` (Tab `Tổng quan & Thành viên`)
  - `code/fe/src/components/course/MaterialsPanel.tsx` & `MaterialDialogs.tsx` (Tab `Tài liệu học phần` — Chế độ xem `Tài liệu`)
  - `code/fe/src/components/course/CourseTopicsPanel.tsx` (Tab `Tài liệu học phần` — Chế độ xem `Danh mục chương` kéo-thả)
  - `code/fe/src/components/course/OutcomesPanel.tsx` (Tab `Chuẩn đầu ra môn học` CLO)
Kích thước Frame: Desktop `1440 x 960 px` (Header 3 tầng cao tổng `184px` + Main Workspace `1240px` căn giữa, Padding `24px 40px`).

2. COLOR PALETTE: OBSIDIAN & WARM STONE (WCAG 2.2 AAA / AA Compliant)
* Giữ nguyên 100% bảng màu Warm Obsidian & Alabaster từ `SCR-01`:
  - Primary Button / Active Tab Border / Segmented Active Button: `#18181B`
  - Page Background: `#FAFAF9`, Panel Card Surface: `#FFFFFF`, Table/Group Header Surface: `#FCFCFB`
  - Subtle Pill & Avatar Surface: `#F5F5F4`
  - Text Primary: `#1C1917`, Secondary: `#57534E`, Placeholder: `#78716C`
  - Borders: `#E7E5E4` (Card/Row), `#D6D3D1` (Input/Line)
  - Status Feedback: Success `#15803D` / `#F0FDF4` / `#BBF7D0`; Warning `#B45309` / `#FFFBEB` / `#FDE68A`; Error `#B91C1C` / `#FEF2F2` / `#FECACA`.

3. TYPOGRAPHY MATRIX (Inter & Monospace — Bookish Precision)
* Course Banner Title (H1): Inter Bold 20px / Line-height 28px / Tracking -0.4px (#1C1917).
* Navigation Tab Label: Inter Regular/SemiBold 14px / Line-height 20px (#18181B khi active, #57534E khi inactive).
* Panel Section Heading (H2): Inter SemiBold 16px / Line-height 24px (#1C1917).
* Topic/CLO Code (`C01`, `G1.1`, `CLO1`): Monospace Bold/Medium 12px (#1C1917).

4. BỐ CỤC CHI TIẾT (DESKTOP 1440 x 960 px — KHỚP 1:1 BASE FIGMA `9:1548` & 4 PANELS TRONG `code/fe/src/components/course/`)
KHUNG HEADER 3 TẦNG DÙNG CHUNG (`CourseHeader.tsx` — Tổng chiều cao `184px`):
* **Tầng 1 — Global Navigation (`9:1549`, `1440 x 56 px`, nền `#FFFFFF`, viền dưới `#E7E5E4`, Padding ngang `40px`):**
  - Trái (`9:1555`): Ô vuông đen `16x16px` (`#18181B`) chứa icon sách trắng `11px` + `"AI Learning Platform"` (`14px` SemiBold) + Vạch dọc `1x16px` + Breadcrumb `"Lớp học phần  /  CS101: Cấu trúc Dữ liệu & Giải thuật"` (`13px` Medium `#57534E`).
  - Phải (`9:1566`): Nút chuông thông báo `32x32px` + Avatar tròn `32x32px` nền `#18181B` chữ trắng `"TP"` + `"Tuấn Phạm ▾"`.
* **Tầng 2 — Course Header (`9:1550`, `1440 x 80 px`, nền `#FFFFFF`, viền dưới `#E7E5E4`, Padding ngang `40px`):**
  - Trái (`9:1576`): Hàng trên gồm Badge `"Học kỳ 2025.2"` (Cao `20px`, nền `#F5F5F4`, chữ `11px` SemiBold `#57534E`) + `"Mã lớp: 148290"` (`12px` `#78716C`); Hàng dưới là H1 `"CS101 — Cấu trúc Dữ liệu & Giải thuật"` (`20px` Bold `#1C1917`).
  - Phải (`9:1582`): `"Tiến độ học tập: 68%"` (`12px` Medium `#57534E`) + Thanh tiến độ `120 x 6 px` (Nền `#F5F5F4`, thanh fill `#18181B`).
* **Tầng 3 — Course Navigation Tabs (`9:1551` & `ClassWorkspacePage.tsx`, `1440 x 48 px`, nền `#FFFFFF`, viền dưới `#E7E5E4`, Padding ngang `40px`, Gap `32px`):**
  - Các tab có icon `16x16px` đi kèm: `Tổng quan & Thành viên` (`pin.svg`) | `Tài liệu học phần` (`folder.svg`) | `Chuẩn đầu ra môn học` (`check.svg`) | `Trợ giảng AI (RAG)` (`bot-tab.svg`) | `Đề trắc nghiệm AI` (`test.svg`) | `Chấm tự luận Barem` (`pen.svg` + badge `"2 bài cần nộp"`) | `Lộ trình cá nhân hóa` (`target.svg`) | `Báo cáo & FAQ` (`active.svg`). *(Tab nào bị Admin tắt Feature Flag vẫn hiển thị kèm nhãn `"Tạm ngưng / Bảo trì"` nền `#FFFBEB` chữ `#B45309` theo đúng `FC.LMSC.KGL.NL.02`)*.

4 BIẾN THỂ NỘI DUNG THÂN TRANG (`main`, `max-w-[1240px]` căn giữa, Padding `24px 40px`):
* **PANEL A — TAB `Tổng quan & Thành viên` (`ClassOverviewPanel.tsx`, Grid 2 cột `360px` + `1fr`, Gap `24px`):**
  - Cột Trái (`360px`, Card `#FFFFFF`, viền `#E7E5E4`, bo góc `8px`, Padding `20px`): Tiêu đề `"Thông tin lớp học phần"`, lưới 2 cột hiển thị 8 cặp thông tin (`Môn học`, `Số tín chỉ`, `Khoa / Viện`, `Học kỳ`, `Lịch học`, `Phòng học`, `Sĩ số`, `Trạng thái`), bên dưới là danh sách `"Phân hệ AI của lớp"` với 4 dòng trạng thái `"Đang bật"` (`#F0FDF4` chữ `#15803D`) hoặc `"Tạm ngưng"` (`#F5F5F4` chữ `#78716C`).
  - Cột Phải (`1fr`, Card `#FFFFFF`, viền `#E7E5E4`, bo góc `8px`): Header cao `48px` `"Thành viên lớp"` (`"1 giảng viên • 58 sinh viên"`), bên dưới là danh sách từng dòng thành viên (Avatar tròn `32x32px`, Họ tên, Email, Badge `"Giảng viên phụ trách"`, Mã định danh monospace).

* **PANEL B — TAB `Tài liệu học phần` • Chế độ 1: `Tài liệu` (`MaterialsPanel.tsx` & `MaterialDialogs.tsx`):**
  - Đầu trang có bộ nút chuyển chế độ xem dạng Segmented (`bg-white border border-[#E7E5E4] p-1 rounded-md`): `[Tài liệu - Active nền #18181B chữ trắng]` | `[Danh mục chương]`.
  - Hàng tiêu đề: Trái `"Tài liệu học phần"` + `"5 tài liệu đang dùng • Mỗi tệp tối đa 50 MB • PDF, Word, Text"`; Phải là nút Primary `"+ Tải tài liệu lên"` (`h-9 bg-[#18181B] text-white`).
  - Danh sách các Khối Chương (Mỗi chương là 1 Card `#FFFFFF` viền `#E7E5E4` bo góc `8px`; Header chương cao `40px` nền `#FCFCFB` gồm mã chương monospace `C04`, tên chương `"Cây Nhị phân Tìm kiếm & Cây cân bằng AVL"`, số lượng `"3 tài liệu"`):
    + Mỗi dòng tài liệu gồm: Ô vuông `36x36px` hiển thị loại tệp (`PDF` nền `#FEF2F2` chữ `#B91C1C`, `TXT`/`DOCX` nền `#F5F5F4` chữ `#57534E`), Tiêu đề tài liệu + Tag phiên bản `v1`, các Tag cảnh báo (`"Không dùng được cho AI"` nền `#FFFBEB` chữ `#B45309` nếu thiếu Text-layer; `"Chờ lập chỉ mục"` nếu đang đợi worker), dòng meta (`Slide_Chuong4_BST.pdf • 48 trang • 4.8 MB • TS. Nguyễn Văn An — 20/11/2026`), và 4 nút `IconButton` `28x28px` bên phải (`Tải xuống`, `Sửa thông tin`, `Thay phiên bản mới`, `Gỡ tài liệu`).
  - Bộ 4 Hộp thoại (`MaterialDialogs.tsx` dùng chung `ModalShell` `520px`): `Tải tài liệu lên`, `Sửa thông tin tài liệu`, `Thay phiên bản mới`, và `Gỡ tài liệu khỏi lớp` (hiển thị 3 thẻ `ImpactStat` báo số `Câu trả lời của Trợ giảng`, `Chặng lộ trình`, `Câu hỏi trắc nghiệm` bị ảnh hưởng trước khi bấm `"Xác nhận gỡ"`).

* **PANEL C — TAB `Tài liệu học phần` • Chế độ 2: `Danh mục chương` (`CourseTopicsPanel.tsx`):**
  - Segmented switch đang chọn `[Danh mục chương - Active nền #18181B chữ trắng]`.
  - Card `#FFFFFF` viền `#E7E5E4` bo góc `8px` Padding `24px`:
    + Header: Icon thư mục trong ô vuông `36x36px` nền `#F5F5F4` + Tiêu đề `"Danh mục chương môn học (CS101 — Cấu trúc Dữ liệu & Giải thuật)"` + Badge `"4/50 chương"` + Nút Primary `"+ Thêm chương"`.
    + Biểu mẫu Thêm/Sửa chương mở inline ngay trên bảng (Nền `#FAFAF9`, viền `#D6D3D1`, bo góc `8px`, Padding `16px`, Grid 3 cột: `Mã chương *` tối đa 10 ký tự tự viết hoa, `Tên chương / chủ đề *` tối đa 150 ký tự, cụm nút `Hủy` / `Lưu chương`).
    + Bảng Danh sách Chương Kéo-Thả (6 cột: `THỨ TỰ` có icon `GripVertical` + `#1`, `MÃ CHƯƠNG` badge monospace `C01`, `TÊN CHƯƠNG / CHỦ ĐỀ`, `DỮ LIỆU ĐANG GẮN` `"4 học liệu / câu hỏi"`, `TRẠNG THÁI` pill `"Đang dùng"` xanh lá hoặc `"Đã ẩn"` xám mờ 60%, `THAO TÁC` gồm 5 nút `IconButton` `28x28px`: `Lên ↑`, `Xuống ↓`, `Sửa`, `Ẩn/Hiện con mắt`, `Xóa` — nút Xóa tự động làm mờ khi chương đã có dữ liệu gắn `referenceCount > 0` theo `E-LM-03`).

* **PANEL D — TAB `Chuẩn đầu ra môn học` (`OutcomesPanel.tsx`):**
  - Header: Trái `"Chuẩn đầu ra — CS101 Cấu trúc Dữ liệu & Giải thuật"` + `"4/30 chuẩn • Dùng chung cho mọi lớp của môn học"`; Phải là nút Primary `"+ Thêm chuẩn đầu ra"` (và nút `"Bóc tách từ đề cương PDF"` ở nhịp mở rộng).
  - Bảng Chuẩn đầu ra (8 cột trên Card `#FFFFFF` viền `#E7E5E4` bo góc `8px`, Header nền `#FCFCFB` cao `40px`):
    `MÃ` (`G1.1`, `G1.2`, `G2.1`) | `PHÁT BIỂU` (Tiếng Việt chữ chính `#1C1917` + Tiếng Anh chữ nghiêng `#57534E` bên dưới) | `PLO` (`PLO3`) | `ĐÓNG GÓP` (`I — Giới thiệu`, `R — Củng cố`, `M — Thành thạo`) | `BLOOM` (`Thông hiểu`, `Vận dụng`, `Phân tích`) | `THAM CHIẾU` (`12`) | `TRẠNG THÁI` (`Đang dùng` / `Đã ẩn`) | `THAO TÁC` (3 nút `IconButton`: `Sửa`, `Ẩn/Hiện`, `Xóa`).
  - Hộp thoại `Thêm / Sửa chuẩn đầu ra` (`ModalShell` rộng `640px`): Gồm `Mã chuẩn *` + `PLO liên kết`, `Phát biểu tiếng Việt *` (kèm bộ đếm `0/500`), `Phát biểu tiếng Anh`, `Mức độ đóng góp *` và `Mức Bloom *`.

5. KIỂM ĐỊNH THIẾT KẾ (IMPECCABLE CRAFT FLOOR CHECKLIST)
- [x] Khớp 1:1 với Figma Frame `9:1548` và toàn bộ 5 file component thực tế trong `code/fe/src/components/course/`.
- [x] Giữ nguyên 100% bảng màu Warm Obsidian & Alabaster (#18181B / #FAFAF9 / #FFFFFF / #FCFCFB / #F5F5F4).
```

---

# FLOW 04: TRỢ GIẢNG AI HỎI ĐÁP RAG & TRÍCH DẪN (`MD.TGAR`)

---

## MÀN 4.1: `SCR-TR-01` — KHÔNG GIAN HỎI ĐÁP TRỢ GIẢNG AI RAG (BASE FIGMA NODE `9:1548`, `10:333` & `AiTutorWorkspace.tsx` / `TutorChatPanel.tsx`)

```text
FIGMA DESIGN PROMPT: WARM OBSIDIAN & ALABASTER EDITION (HUST GR2 — SCR-TR-01)

1. ART DIRECTION & PALETTE PHILOSOPHY
Palette Theme: WARM OBSIDIAN & ALABASTER (Đen Than Chì & Giấy Ngà Ấm)
Screen Code: SCR-TR-01 — Không Gian Hỏi Đáp Trợ Giảng AI Theo Học Liệu Lớp (RAG Chat & Multi-session Workspace)
Base Figma Node & Code (BẮT BUỘC LẤY LÀM BASE):
* Figma Frame `9:1548` (`CS101 • AI Tutor workspace — Desktop 1440` — Bản nhúng trong Tab `Trợ giảng AI (RAG)` của lớp học, trùng khớp 1:1 với `AiTutorWorkspace.tsx`, `LessonMaterialsCard.tsx`, `TutorChatPanel.tsx`)
* Figma Frame `10:333` (`SCR-TR-01 — Virtual AI Tutor Chat (Multi-session)`, `1440 x 960 px` — Bản mở rộng quản lý nhiều phiên hội thoại `Session manager` `280px` + `Active tutor conversation` `1160px`)
Kích thước Frame: Desktop `1440 x 960 px`.

2. COLOR PALETTE: OBSIDIAN & WARM STONE (WCAG 2.2 AAA / AA Compliant)
* BẮT BUỘC tuân thủ đúng cách phối màu tinh tế của `TutorChatPanel.tsx` & `LessonMaterialsCard.tsx`:
  - Primary Action / Send Button / Active Doc Left Border: `#18181B`
  - Page Background: `#FAFAF9`
  - **Student Question Bubble (`TutorChatPanel.tsx` dòng 144):** Nền trắng `#FFFFFF`, viền `1px solid #E7E5E4`, chữ `#1C1917`, bo góc `8px` (`w-[500px]` căn phải) — **KHÔNG tô đen bong bóng sinh viên**, giữ mặt giấy học thuật thanh lịch đúng như Figma `9:1653` và code FE!
  - **AI Grounded Response Card (`TutorChatPanel.tsx` dòng 151):** Nền giấy ngà `#FAFAF9`, viền `1px solid #E7E5E4`, bo góc `8px`, Padding `16px`; các thẻ Huy hiệu sư phạm (`[Giải thích lý thuyết]`, `[Gợi ý tư duy Socratic]`) và nút Trích dẫn (`Nguồn: Slide_Chuong4_BST.pdf [Trang 18, Mục 4.3]`) bên trong có nền `#FFFFFF`, viền `1px solid #D6D3D1`, chữ `#18181B`.
  - **Active Document Row (`LessonMaterialsCard.tsx` dòng 42):** Nền `#F5F5F4`, viền trái dày `2px solid #18181B`, chữ `#18181B` Medium.

3. TYPOGRAPHY MATRIX (Inter — Bookish Precision)
* Card & Session Header Title: Inter SemiBold 14px / Line-height 20px (#1C1917).
* Chat Message Text (Student & AI): Inter Regular 13px / Line-height 20px (#1C1917).
* AI Sender Header (`AI Tutor • Dựa trên Slide_Chuong4_BST.pdf`): Inter SemiBold 11px / Line-height 16px (#78716C).
* Pedagogical Mode Badge: Inter SemiBold 10px / Line-height 16px (#18181B).
* Citation Chip Button: Inter Medium 11px / Line-height 16px (#18181B).

4. BỐ CỤC CHI TIẾT (DESKTOP 1440 x 960 px — KHỚP 1:1 BASE FIGMA `9:1548`, `10:333` & `TutorChatPanel.tsx`)
BỐ CỤC CHUẨN TRONG KHÔNG GIAN LỚP HỌC (`9:1548` & `AiTutorWorkspace.tsx` — Dưới `CourseHeader` 3 tầng `184px`, vùng `main` cao `776px`, Padding `24px 40px`, Gap `24px`):
* **CỘT TRÁI (`9:1553` — `360px`): THẺ NỘI DUNG BÀI HỌC & QUẢN LÝ PHIÊN HỎI ĐÁP**
  - Khối 1 (`LessonMaterialsCard.tsx` / Figma `9:1617`, rộng `360px`, nền `#FFFFFF`, viền `1px #E7E5E4`, bo góc `8px`, Padding `20px`, Gap `20px`):
    + Header: `"Nội dung bài học"` (`14px` SemiBold `#1C1917`) + `"Chương 4: Cây nhị phân tìm kiếm (BST)"` (`12px` `#78716C`).
    + Danh sách 3 tài liệu tham chiếu của chương (`gap-2`):
      1. `Slide_Chuong4_BST.pdf` (`Trang 12–28`) — **Đang chọn**: Nền `#F5F5F4`, viền trái `2px #18181B`, icon `pdf1.svg` `18px`, chữ `#18181B` `13px` Medium.
      2. `Giao_trinh_CTDL_GT_Chuong4.pdf` (`Trang 45–60`) — Icon `pdf2.svg` `18px`, chữ `#57534E` `13px`.
      3. `Vi_du_AVL_Tree.cpp` — Icon `code.svg` `18px`, chữ `#57534E` `13px`.
    + Hộp trạng thái đồng bộ RAG (`9:1639`, nền `#FAFAF9`, viền `1px #E7E5E4`, bo góc `6px`, Padding `10px 12px`): Chấm tròn xanh `6x6px` (`check.svg`) + `"Dữ liệu RAG đồng bộ: 3/3 tài liệu đã index vector"` (`11px` Medium `#57534E`).
  - Khối 2 (Kế thừa `Session manager` từ Figma `10:336` ngay dưới thẻ tài liệu):
    + Nút `"+ Cuộc hội thoại mới"` (Full-width, cao `36px`, nền `#18181B`, chữ trắng `12px` SemiBold, bo góc `6px`) + Ô tìm kiếm phiên hỏi đáp + Danh sách các phiên hỏi đáp gần đây (có nút đổi tên phiên & xóa mềm).

* **CỘT PHẢI (`9:1554` / `TutorChatPanel.tsx` — `976 x 728 px`, Card nền `#FFFFFF`, viền `1px #E7E5E4`, bo góc `8px`, shadow `0 1px 3px rgba(0,0,0,0.04)`):**
  - **Header Phiên Hội thoại (`9:1643`, cao `52px`, viền dưới `1px #E7E5E4`, Padding ngang `20px`, Space-between):**
    + Trái: Chấm tròn xanh `8x8px` (`active.svg`) + Tiêu đề `"Phiên hỏi đáp: Độ phức tạp thao tác xoay cây AVL"` (`14px` SemiBold `#1C1917`).
    + Phải (`gap-3`): Nhãn hạn mức `"Còn 18/20 lượt"` (`12px` Medium `#57534E`) + Nút `"Mở rộng 2 cột trích dẫn PDF"` (`h-7 / 28px`, nền `#FFFFFF`, viền `1px #E7E5E4`, bo góc `4px`, chữ `12px` Medium `#18181B`).
  - **Luồng Tin nhắn Hội thoại (`9:1652`, Padding `20px`, Gap `20px`):**
    + **Tin nhắn Sinh viên (`9:1653`, căn phải):** Hộp rộng `500px`, nền `#FFFFFF`, viền `1px #E7E5E4`, bo góc `8px`, Padding `12px 14px`, chữ `13px` `#1C1917`: *"Vì sao thao tác xoay cây AVL có độ phức tạp O(1)?"*
    + **Thẻ Phản hồi của AI Tutor (`9:1656`, full-width `934px`, nền `#FAFAF9`, viền `1px #E7E5E4`, bo góc `8px`, Padding `16px`, Gap `12px`):**
      * Hàng đầu: Icon `bot.svg` `14px` + `"AI Tutor • Dựa trên Slide_Chuong4_BST.pdf"` (`11px` SemiBold `#78716C`) + Huy hiệu chế độ sư phạm căn phải: `[Giải thích lý thuyết]` (Nền `#FFFFFF`, viền `1px #D6D3D1`, chữ `10px` SemiBold `#18181B`, bo góc `4px`).
      * Nội dung trả lời (`13px` `#1C1917`, Line-height `20px`): *"Thao tác xoay cây trong AVL Tree (xoay đơn LL/RR hoặc xoay kép LR/RL) luôn có độ phức tạp thời gian là O(1) vì chỉ cập nhật lại 3 liên kết con trỏ..."*
      * Hàng Nút Trích dẫn & Đánh giá:
        - Nút trích dẫn (`h-6 / 24px`, nền `#FFFFFF`, viền `1px #D6D3D1`, bo góc `4px`, Padding `3px 8px`, chữ `11px` Medium `#18181B`): Icon `pin.svg` `12px` + `"Nguồn: Slide_Chuong4_BST.pdf [Trang 18, Mục 4.3]"`.
        - Cụm nút đánh giá phản hồi ở góc phải (`SCR-TR-01-FB`): Nút `[👍 Hữu ích]` và `[👎 Chưa chính xác]` (khi bấm mở 3 chip lý do: `Trích dẫn sai trang`, `Giải thích khó hiểu`, `Chưa đủ ý`).
  - **Khung Nhập Câu Hỏi Ghim Đáy (`9:1669`, viền trên `1px #E7E5E4`, Padding `16px 20px`):**
    + Hộp Input (`9:1670`, cao `48px`, nền `#FAFAF9`, viền `1px #D6D3D1`, focus `#18181B`, bo góc `6px`, Padding trái `14px`, phải `8px`, Gap `14px`):
      * Placeholder (`13px` `#78716C`): `"Hỏi AI về bài giảng, thuật toán hoặc công thức trong chương này..."`
      * Nút Gửi vuông `32x32px` (`bg-[#18181B] rounded`) có icon `send.svg` trắng `17px` ở bên phải.
      * *(Tuyệt đối KHÔNG có nút đính kèm file hay `@mention` đúng theo code `TutorChatPanel.tsx` dòng 225–262).*

5. FIGMA COMPONENT SET & TRẠNG THÁI (STATES TRONG `TutorChatPanel.tsx`)
* `State=Default`: Hiển thị hội thoại có trích dẫn `[Giải thích lý thuyết]`.
* `State=Socratic-Mode`: Huy hiệu `[Gợi ý tư duy Socratic]` khi sinh viên hỏi bài kiểm tra đang mở.
* `State=Streaming`: Hiện con trỏ nhấp nháy `2x14px` `#18181B` cuối dòng chữ và nút `"Dừng phản hồi"` (`h-8 border border-[#D6D3D1] bg-white px-2.5 text-xs font-medium text-[#18181B]`) thay cho nút Gửi.
* `State=Out-Of-Scope-Refusal (E-TR-03)`: Khung thông báo trung tính nền `#FFFFFF` viền `#D6D3D1` chữ `#57534E` (không tô đỏ vì đây là phản hồi đúng quy tắc khi câu hỏi ngoài phạm vi tài liệu lớp).
* `State=Quota-Exhausted (E-TR-02)`: Ô input khóa (`disabled`), placeholder `"Đã hết lượt hỏi hôm nay"`, dòng cảnh báo đỏ `#B91C1C` bên dưới.

6. KIỂM ĐỊNH THIẾT KẾ (IMPECCABLE CRAFT FLOOR CHECKLIST)
- [x] Khớp 1:1 với Figma Frame `9:1548`, `10:333` và code `AiTutorWorkspace.tsx` / `LessonMaterialsCard.tsx` / `TutorChatPanel.tsx`.
- [x] Giữ đúng bong bóng câu hỏi sinh viên nền trắng `#FFFFFF` viền `#E7E5E4` và thẻ AI nền `#FAFAF9` viền `#E7E5E4`.
```

---

## MÀN 4.2: `SCR-TR-02` — CHẾ ĐỘ ĐỐI CHIẾU TRÍCH DẪN PDF 2 CỘT (BASE FIGMA NODE `10:438`)

```text
FIGMA DESIGN PROMPT: WARM OBSIDIAN & ALABASTER EDITION (HUST GR2 — SCR-TR-02)

1. ART DIRECTION & PALETTE PHILOSOPHY
Palette Theme: WARM OBSIDIAN & ALABASTER (Đen Than Chì & Giấy Ngà Ấm)
Screen Code: SCR-TR-02 — Chế Độ Đối Chiếu Trích Dẫn & Trình Xem PDF Song Song (Dual-Pane Citation & PDF Viewer)
Base Figma Node (BẮT BUỘC LẤY LÀM BASE):
* Figma Frame `10:438` (`SCR-TR-02 — Dual-Pane Citation & PDF Viewer`, `1440 x 960 px`):
  - `Global navigation` (`10:439`, `1440 x 56 px`)
  - `Dual-pane citation workspace` (`10:454`, `1440 x 904 px`): Chia chính xác 2 cột theo tỷ lệ Figma gốc: Cột trái `Compact chat panel` (`10:455`, rộng `792px`) và Cột phải `Integrated PDF viewer` (`10:459`, rộng `648px`).
Kích thước Frame: Desktop `1440 x 960 px`.

2. COLOR PALETTE: OBSIDIAN & WARM STONE (WCAG 2.2 AAA / AA Compliant)
* Giữ nguyên 100% bảng màu Warm Obsidian & Alabaster từ `SCR-01` và `SCR-TR-01`:
  - Primary Action / Active Citation Pill / Selection Popover: `#18181B`
  - Left Chat Panel Background: `#FAFAF9`, Surface: `#FFFFFF`
  - Right PDF Viewer Toolbar: `#FFFFFF` viền `#E7E5E4` (hoặc `#18181B` chữ `#F4F4F5`), PDF Canvas Well: `#F5F5F4` / `#27272A`, Trang giấy PDF: `#FFFFFF`
  - Vùng Tô sáng Đoạn trích dẫn trên trang PDF: Nền `#FFFBEB` (Warm Amber), viền trái `4px solid #B45309`, chữ `#1C1917`.

3. TYPOGRAPHY MATRIX (Inter — Bookish Precision)
* Đồng bộ 1:1 với `SCR-TR-01`: Chat body `13px/20px`, Citation chip `11px/16px`, PDF Document Title `16px/24px` SemiBold, PDF Body `13px/22px`.

4. BỐ CỤC CHI TIẾT (DESKTOP 1440 x 960 px — KHỚP 1:1 BASE FIGMA NODE `10:438`)
KHU VỰC 1: GLOBAL NAVIGATION (`10:439`, `1440 x 56 px`, nền `#FFFFFF`, viền dưới `1px #E7E5E4`, Padding ngang `32px`)
* Trái (`10:440`): Brand `"AI Learning Platform"` (`162 x 32 px`) + Vạch dọc `1x16px` + Nút `"← Quay lại môn học"` + Breadcrumb `"CS101 / Trợ giảng AI — Đối chiếu học liệu"`.
* Phải (`10:449`): Pill hạn mức `"Hạn mức hỏi hôm nay: Còn 18/20 lượt"` (`193 x 30 px`, nền `#F5F5F4`, viền `#E7E5E4`) + Avatar tròn `32x32px` `"TP"`.

KHU VỰC 2: DUAL-PANE CITATION WORKSPACE (`10:454`, `1440 x 904 px`)
* **CỘT TRÁI — COMPACT CHAT PANEL (`10:455`, rộng `792px`, cao `904px`, viền phải `1px #E7E5E4`):**
  - Header phiên chat (`10:456`, `792 x 52 px`, nền `#FFFFFF`, viền dưới `#E7E5E4`, Padding ngang `24px`): Tiêu đề phiên hỏi đáp + Badge `"Đang đối chiếu Trang 18"`.
  - Luồng hội thoại thu gọn (`10:457`, `792 x 780 px`, Padding `24px`):
    + Câu hỏi của sinh viên (`bg-white border border-[#E7E5E4] rounded-lg`).
    + Thẻ trả lời của AI Tutor (`bg-[#FAFAF9] border border-[#E7E5E4] rounded-lg p-4`): Nút trích dẫn `[1] Nguồn: Slide_Chuong4_BST.pdf [Trang 18, Mục 4.3]` đang ở trạng thái **Active** (viền dày `2px #18181B`, nền `#FFFFFF`).
  - Khung nhập câu hỏi ghim đáy (`10:458`, `744 x 48 px` tại `x=24, y=832`, nền `#FAFAF9`, viền `#D6D3D1`, bo góc `6px`).

* **CỘT PHẢI — INTEGRATED PDF VIEWER (`10:459`, rộng `648px`, cao `904px` tại `x=792`):**
  - Thanh công cụ PDF (`10:460`, `648 x 52 px`, nền `#FFFFFF`, viền dưới `1px #E7E5E4`, Padding ngang `20px`, Space-between):
    + Trái: Icon PDF + Tên tệp `"Slide_Chuong4_BST.pdf"` (`13px` SemiBold `#1C1917`).
    + Giữa: Cụm điều hướng trang `[‹]  Trang 18 / 42  [›]` + `[- 100% +]`.
    + Phải: Nút `"✕ Đóng PDF"` (`h-7 px-2.5 rounded border border-[#E7E5E4] text-xs text-[#57534E]`).
  - Khung hiển thị trang giấy PDF (`10:461`, `648 x 852 px`, nền `#F5F5F4`, Padding `24px`):
    + Trang giấy trắng `#FFFFFF` (`600 x 800 px`, viền `#E7E5E4`, shadow nhẹ, Padding `36px`):
      * Tiêu đề slide/trang sách: `"4.3. Thao tác Xoay cân bằng trên Cây AVL (Tree Rotations)"`.
      * **Khối Đoạn Văn Bản Trích Dẫn Được Tô Sáng (Highlighted Citation Block):** Nền `#FFFBEB`, viền trái `4px solid #B45309`, viền bao `1px #FDE68A`, bo góc `6px`, Padding `12px 14px`, phía trên có nhãn `"TRÍCH DẪN [1] • TRANG 18, MỤC 4.3"` (`10px` Bold `#B45309`).
      * **Popover Hỏi tiếp khi bôi đen đoạn văn trên PDF (`FC.TGAR.TDP.06`):** Thanh nổi nhỏ nền `#18181B` chữ trắng `#FFFFFF` bo góc `6px` Padding `6px 12px` đặt ngay trên câu văn được bôi đen: `"Hỏi thêm AI về đoạn đã chọn →"`.

5. FIGMA COMPONENT SET & TRẠNG THÁI
* `State=Active-Citation-Page`: Mở đúng Trang 18 và cuộn tới khung highlight `#FFFBEB`.
* `State=Static-Snapshot-Fallback (FC.TGAR.TDP.07)`: Khi tệp PDF đã bị giảng viên gỡ/thay thế, khung bên phải hiển thị hộp `"Bản lưu đoạn trích gốc (Static Text Snapshot)"` trên nền `#FFFFFF` viền `#FDE68A` để sinh viên vẫn đọc được nguyên văn đoạn trích tại thời điểm AI trả lời.

6. KIỂM ĐỊNH THIẾT KẾ (IMPECCABLE CRAFT FLOOR CHECKLIST)
- [x] Khớp 1:1 với kích thước và cấu trúc Figma Frame `10:438` (`792px` Chat + `648px` PDF Viewer).
- [x] Giữ nguyên 100% bảng màu Warm Obsidian & Alabaster (#18181B / #FAFAF9 / #FFFFFF / #FFFBEB).
```

---

## MÀN 4.3: `SCR-TR-03` & `SCR-TR-04` — KHO TRI THỨC RAG & BÁO CÁO PHÂN TÍCH LỖ HỔNG KIẾN THỨC / FAQ (BASE FIGMA NODE `46:490` & `53:506`)

```text
FIGMA DESIGN PROMPT: WARM OBSIDIAN & ALABASTER EDITION (HUST GR2 — SCR-TR-03 & SCR-TR-04)

1. ART DIRECTION & PALETTE PHILOSOPHY
Palette Theme: WARM OBSIDIAN & ALABASTER (Đen Than Chì & Giấy Ngà Ấm)
Screen Code:
* `SCR-TR-03` — Kho Tri Thức & Đồng Bộ Dữ Liệu RAG Môn Học (Classroom Knowledge Base — Base Figma Frame `46:490`)
* `SCR-TR-04` — Báo Cáo Giám Sát Học Vụ, Phân Tích Lỗ Hổng Kiến Thức & Ghim FAQ (Learning Analytics & Pinned FAQ — Base Figma Frame `53:506`)
Kích thước Frame: Desktop `1440 x 960 px` cho từng màn hình (`Top navigation` `56px` + Main Content `1376px` tại `x=32`).

2. COLOR PALETTE: OBSIDIAN & WARM STONE (WCAG 2.2 AAA / AA Compliant)
* Giữ nguyên 100% bảng màu Warm Obsidian & Alabaster từ `SCR-01`:
  - Primary Action / Progress Fill: `#18181B`
  - Page Background: `#FAFAF9`, Card & Table Surface: `#FFFFFF`, Table Header: `#FAFAF9` / `#F5F5F4`
  - Text Primary: `#1C1917`, Secondary: `#57534E`, Placeholder: `#78716C`
  - Feedback: Indexed/Healthy `#15803D` / `#F0FDF4` / `#BBF7D0`; Processing/Warning `#B45309` / `#FFFBEB` / `#FDE68A`; Scan Error `E-TR-04` & At-Risk Student `#B91C1C` / `#FEF2F2` / `#FECACA`.

3. TYPOGRAPHY MATRIX (Inter & Monospace — Bookish Precision)
* Page Title (H1): Inter Bold 20px / Line-height 24px (#1C1917).
* KPI Card Value: Inter Bold 22px / Line-height 28px (#1C1917).
* Table Header: Inter SemiBold 11px / Uppercase (#78716C).
* Document Name & Topic Title: Inter SemiBold 13px / Line-height 20px (#1C1917).

4. BỐ CỤC CHI TIẾT (DESKTOP 1440 x 960 px — KHỚP 1:1 BASE FIGMA NODE `46:490` & `53:506`)
MÀN 4.3A (`SCR-TR-03` — BASE FIGMA FRAME `46:490`):
* **Top Navigation (`46:491`, `1440 x 56 px`):** Trái gồm Brand `"AI Learning Platform"` + Vạch dọc + Nút `"← Quay lại môn học"` (`139 x 32 px`) + Breadcrumb `"CS101 / Quản lý Kho tri thức RAG"`; Phải gồm `"Vai trò: Giảng viên"` + Avatar tròn `32x32px` `"TP"`.
* **Header Trang (`46:492`, `x=32, y=80, width=1376, height=44`):**
  - Trái: H1 `"Kho Tri thức & Đồng bộ Dữ liệu RAG môn học"` (`20px` Bold `#1C1917`) + Mô tả `"Quản lý tài liệu bài giảng số hóa, bóc tách chunks và đồng bộ embeddings vào Qdrant Vector DB của lớp."` (`12px` `#57534E`).
  - Phải: Nút Primary `"+ Tải lên tài liệu PDF mới"` (`173 x 36 px`, nền `#18181B`, chữ trắng `12px` SemiBold, bo góc `6px`).
* **4 Thẻ Metric Kho Vector (`46:493`, `x=32, y=140, width=1376, height=104`, 4 thẻ `332 x 104 px`, Gap `16px`):**
  1. Thẻ 1 (`46:494`): `"Tài liệu đang kích hoạt"` • `"4 / 5 tài liệu"` (`20px` Bold `#1C1917`) • `"1 tệp bị lỗi lớp text"` (`12px` `#B91C1C`).
  2. Thẻ 2 (`46:495`): `"Số Chunks đã nạp Vector"` • `"1,248 chunks"` (`20px` Bold `#1C1917`) • `"Kích thước chunk: 300–500 từ"`.
  3. Thẻ 3 (`46:496`): `"Trạng thái Qdrant Cluster"` • `"Healthy"` (`20px` Bold `#15803D`) • `"Độ trễ trung bình: 18ms"`.
  4. Thẻ 4 (`46:497`): `"Dung lượng Vector lưu trữ"` • `"142 MB / 1 GB"` • Thanh tiến độ ngang mỏng `4px` (`14%` fill `#18181B`).
* **Bảng Tài liệu Kho Tri thức (`46:498`, `x=32, y=260, width=1376`, Card `#FFFFFF`, viền `1px #E7E5E4`, bo góc `8px`):**
  - Thanh tìm kiếm (`46:499`, cao `52px`): Ô tìm kiếm `320 x 32 px` + Bộ lọc chương & trạng thái vector bên phải.
  - Header 6 cột (`46:500`, cao `40px`, nền `#FAFAF9`): `TÊN TÀI LIỆU & ĐỊNH DẠNG (400px)` | `SỐ TRANG (120px)` | `DUNG LƯỢNG (120px)` | `TRẠNG THÁI VECTOR QDRANT (220px)` | `NGÀY ĐỒNG BỘ (180px)` | `THAO TÁC (256px)`.
  - 4 Dòng tài liệu (`46:501`..`46:504`, cao `60px`):
    + Dòng 1 (`46:501`): `Slide_Chuong4_BST_AVL.pdf` | `42 trang` | `4.8 MB` | Pill `#F0FDF4` chữ `#15803D` `✓ Đã đồng bộ (312 chunks)` | `20/11/2026 14:30` | `[Đồng bộ lại] [Gỡ khỏi RAG]`.
    + Dòng 2 (`46:502`): `Giao_trinh_CTDL_GT_Chuong4.pdf` | `68 trang` | `11.2 MB` | Pill `#F0FDF4` chữ `#15803D` `✓ Đã đồng bộ (540 chunks)`.
    + Dòng 3 (`46:503`): `Slide_Chuong5_DoThi.pdf` | `38 trang` | `3.9 MB` | Pill `#FFFBEB` chữ `#B45309` `⏳ Đang bóc tách Vector (65%)`.
    + Dòng 4 (`46:504` — Lỗi tệp scan ảnh): `Tai_lieu_scan_bai_tap_cu.pdf` | `24 trang` | `18.5 MB` | Pill `#FEF2F2` viền `#FECACA` chữ `#B91C1C` `✕ Lỗi [E-TR-04]: Thiếu lớp văn bản (Scanned PDF)` | `[Tải bản có Text] [Xóa]`.
* **Dòng Quy chuẩn nạp RAG (`46:505`, `x=32, y=604`):** `"• Quy chuẩn nạp RAG: Hệ thống chỉ chấp nhận tệp PDF có văn bản số (Text Layer) để đảm bảo độ chính xác trích dẫn. Các tệp scan thuần ảnh sẽ bị từ chối bóc tách."` (`12px` `#57534E`).

MÀN 4.3B (`SCR-TR-04` — BASE FIGMA FRAME `53:506`):
* **Top Navigation (`53:507`, `1440 x 56 px`):** Brand + `"← Quay lại môn học"` + Breadcrumb `"CS101 / Báo cáo Giám sát Học vụ & FAQ"`.
* **Header Trang (`53:508`, `x=32, y=80, width=1376, height=44`):**
  - Trái: H1 `"Báo cáo Giám sát Học vụ & Phân tích Lỗ hổng Kiến thức"` (`20px` Bold `#1C1917`) + Mô tả `"Tổng hợp từ 412 câu hỏi RAG tuần qua (Ẩn danh 100%) và kết quả kiểm chứng Mastery Learning của lớp CS101."` (`12px` `#57534E`).
  - Phải: Badge `"Học kỳ 2025.2 • 64 Sinh viên"` (`194 x 30 px`, nền `#FFFFFF`, viền `#E7E5E4`).
* **4 Thẻ KPI Giám sát (`53:509`, `x=32, y=140, width=1376, height=108`, 4 thẻ `332 x 108 px`, Gap `16px`):**
  1. `"Câu hỏi RAG tuần này"` • `"412 câu"` • `"↑ +18% so với tuần 2"`.
  2. `"Tỷ lệ Đạt Mastery Test Tuần 3"` • `"76.5%"` (`#15803D`) • `"49 / 64 sinh viên đạt ≥ 70%"`.
  3. `"Sinh viên có cờ Cần trợ giúp"` • `"3 sinh viên"` (`#B91C1C`) • `"Trượt test ≥ 3 lần liên tiếp"`.
  4. `"Câu trả lời Chuẩn đã Ghim"` • `"6 câu FAQ"` • `"AI ưu tiên phản hồi mẫu GV"`.
* **Lưới 2 Cột Phân tích & Can thiệp (`53:514`, `x=32, y=264, width=1376, height=486`, Gap `20px`):**
  - **Cột Trái (`53:515`, `856 x 486 px`, Card `#FFFFFF`, viền `#E7E5E4`, bo góc `8px`, Padding `24px`):**
    + Tiêu đề: `"Top 5 Chủ đề Sinh viên Thắc mắc Nhiều nhất & Ngân hàng FAQ đã Ghim"`.
    + Mục Top 1 (`53:553`, `806 x 118 px`, nền `#FFFBEB`, viền `#FDE68A`, bo góc `8px`, Padding `14px`): `"1. Phép xoay kép Trái-Phải (LR) và Phải-Trái (RL) trên cây AVL"` (`142 lượt hỏi • 24% phản hồi chưa rõ`) + Nút `"+ Soạn & Ghim câu trả lời chuẩn của Giảng viên"` (`bg-[#18181B] text-white h-7 px-3 rounded text-xs`).
    + Mục Top 2 (`53:565`, `806 x 76 px`, nền `#F0FDF4`, viền `#BBF7D0`): `"2. Cách tính hệ số cân bằng Balance Factor (BF)"` + Badge `"✓ Đã ghim FAQ chuẩn của GV"`.
    + Mục Top 3, 4, 5 (`53:574`..`53:579`, mỗi mục cao `50px`, nền `#FAFAF9`, viền `#E7E5E4`).
  - **Cột Phải (`53:516`, `500 x 430 px`, Card `#FFFFFF`, viền `#E7E5E4`, bo góc `8px`, Padding `24px`):**
    + Tiêu đề: `"Danh sách Sinh viên Cần Trợ giúp (Trượt Mastery Test ≥ 3 lần - BR-34)"`.
    + 3 Thẻ Sinh viên (`53:588` `Đỗ Văn Hùng`, `53:599` `Phạm Mai Lan`, `53:607` `Vũ Quốc Tuấn`) hiển thị số lần trượt liên tiếp, chủ đề đang vướng và nút `"Xem lộ trình chi tiết (Read-only)"`.

5. KIỂM ĐỊNH THIẾT KẾ (IMPECCABLE CRAFT FLOOR CHECKLIST)
- [x] Khớp 1:1 với Figma Frame `46:490` (`SCR-TR-03`) và `53:506` (`SCR-TR-04`).
- [x] Chuẩn hóa mã lỗi tệp scan thuần ảnh thành `E-TR-04` đúng theo SRS `FC.TGAR.KTK`.
```

---

# FLOW 05: SINH ĐỀ TRẮC NGHIỆM AI, NGÂN HÀNG CÂU HỎI & LÀM BÀI (`MD.QLTN`)

---

## MÀN 5.1: `SCR-QG-01` — CẤU HÌNH SINH BỘ CÂU HỎI TRẮC NGHIỆM BẰNG AI (BASE FIGMA NODE `43:416` & `scr-qg-01.html`)

```text
FIGMA DESIGN PROMPT: WARM OBSIDIAN & ALABASTER EDITION (HUST GR2 — SCR-QG-01)

1. ART DIRECTION & PALETTE PHILOSOPHY
Palette Theme: WARM OBSIDIAN & ALABASTER (Đen Than Chì & Giấy Ngà Ấm)
Screen Code: SCR-QG-01 — Cấu Hình Tự Động Sinh Bộ Câu Hỏi Trắc Nghiệm Bằng AI (AI Quiz Generation Configuration)
Base Figma Node & Code (BẮT BUỘC LẤY LÀM BASE):
* Figma Frame `43:416` (`SCR-QG-01 — AI Quiz Generation Configuration`, `1440 x 960 px`):
  - `Top navigation` (`43:417`, `1440 x 56 px`)
  - `Page heading` (`43:418`, `x=240, y=80, width=960, height=54`)
  - `Quiz generation configuration` (`43:419`, `x=240, y=158, width=960`, Card `#FFFFFF` viền `#E7E5E4` bo góc `8px` Padding `32px`)
  - `Configuration actions` (`43:423`, `x=240, width=960, height=40`)
* File Base gốc: `docs/project-overview/html-wireframe/scr-qg-01.html`.
* Bổ sung nghiệp vụ bắt buộc ngay trên Card `960px` của Base `43:419`: Thêm **Mục 2b: Phân bổ theo Chuẩn đầu ra Học phần (CLO)** ngay dưới Mục 2 Bloom (`BR-37`: Tổng câu Bloom = Tổng câu CLO = Tổng số câu cần tạo) và đổi thẻ Bloom sang đúng bảng màu Warm Obsidian & Alabaster.

2. COLOR PALETTE: OBSIDIAN & WARM STONE (WCAG 2.2 AAA / AA Compliant)
* Giữ nguyên 100% bảng màu Warm Obsidian & Alabaster từ `SCR-01`:
  - Primary Action / Bloom Segment 1: `#18181B`
  - Page Global Background: `#FAFAF9`, Main Configuration Card (`960px`): `#FFFFFF`
  - Source Doc Pill & Bloom Cards: `#FAFAF9` viền `#E7E5E4`, `#FFFBEB` viền `#FDE68A` chữ `#B45309`, `#F0FDF4` viền `#BBF7D0` chữ `#15803D` (loại bỏ thẻ màu xanh dương `#F0F9FF`, thay bằng Warm Stone `#F5F5F4` / Warm Amber `#FFFBEB`).
  - Text Primary: `#1C1917`, Secondary: `#57534E`, Faint Section Tag: `#78716C`.

3. TYPOGRAPHY MATRIX (Inter — Bookish Precision)
* Page Title (`43:441`): Inter Bold 22px / Line-height 28px / Tracking -0.02em (#1C1917).
* Page Subtitle (`43:442`): Inter Regular 13px / Line-height 18px (#57534E).
* Section Tag (`1. TÀI LIỆU NGUỒN TRÍCH XUẤT`, `2A. SỐ LƯỢNG & PHÂN BỔ THANG ĐO BLOOM`, `2B. PHÂN BỔ CHUẨN ĐẦU RA CLO`, `3. RÀNG BUỘC SƯ PHẠM`): Inter SemiBold 11px / Uppercase / Tracking 0.05em (#78716C).
* Bloom Card Count (`6 câu`, `8 câu`): Inter Bold 18px / Line-height 24px.

4. BỐ CỤC CHI TIẾT (DESKTOP 1440 x 960 px — KHỚP 1:1 BASE FIGMA NODE `43:416` + BỔ SUNG MỤC 2B CLO)
KHU VỰC 1: TOP NAVIGATION (`43:417`, `1440 x 56 px`, nền `#FFFFFF`, viền dưới `1px #E7E5E4`, Padding ngang `32px`)
* Trái (`43:424`): Ô vuông đen `18x18px` chữ `"AI"` + `"AI Learning Platform"` (`14px` SemiBold) + Vạch dọc `1x18px` + Nút `"← Quay lại môn học"` (`139 x 32 px`, nền `#FFFFFF`, viền `#E7E5E4`, bo góc `6px`) + Breadcrumb `"CS101 / Ngân hàng đề trắc nghiệm"` (`12px` `#78716C`).
* Phải (`43:437`): `"Vai trò: Giảng viên phụ trách"` (`12px` `#57534E`) + Avatar tròn `32x32px` nền `#E7E5E4` chữ `"TP"`.

KHU VỰC 2: PAGE HEADING (`43:418`, `x=240, y=80, width=960`)
* H1 (`43:441`): `"Tự động sinh bộ câu hỏi trắc nghiệm bằng AI"` (`22px` Bold `#1C1917`).
* Mô tả (`43:442`): `"Bóc tách tự động từ bài giảng số, phân rã theo thang đo nhận thức Bloom, ánh xạ Chuẩn đầu ra (CLO) và chuẩn hóa JSON Schema."` (`13px` `#57534E`).

KHU VỰC 3: CARD CẤU HÌNH TRUNG TÂM (`43:419`, `x=240, y=158, width=960`, nền `#FFFFFF`, viền `1px #E7E5E4`, bo góc `8px`, Padding `32px`, shadow `0 1px 3px rgba(0,0,0,0.04)`)
* **MỤC 1 (`43:420`, `width=894`): `1. TÀI LIỆU NGUỒN TRÍCH XUẤT`**
  - Hộp `Selected source PDF` (`43:444`, `894 x 50 px`, nền `#FAFAF9`, viền `1px #E7E5E4`, bo góc `6px`, Padding `14px 18px`, Space-between):
    + Trái: Icon tài liệu + `"Slide_Chuong4_BST_AVL.pdf"` (`13px` Bold `#1C1917`) + `"• 42 trang • Đã bóc tách Text Layer"` (`12px` `#15803D`).
    + Phải: Nút chữ `"Đổi tệp khác"` (`13px` `#57534E` — mở modal chọn từ kho tài liệu lớp `SCR-QG-01-M1`).
  - Hàng chọn khoảng trang (`43:452`, `y=90, height=36px`, Gap `12px`):
    + `"Khoảng trang trích xuất: Từ trang"` + Input `"12"` (`64 x 36 px`, viền `#D6D3D1`, bo góc `4px`, căn giữa Bold) + `"đến"` + Input `"28"` (`64 x 36 px`) + `"(17 trang — Chương 4: Cây AVL & Phép xoay)"` (`13px` `#78716C`).
* Đường kẻ ngang phân cách (`width=894, height=1px, bg=#E7E5E4`).

* **MỤC 2A (`43:421`, `width=894`): `2A. SỐ LƯỢNG & PHÂN BỔ THANG ĐO BLOOM`**
  - Hàng Tổng số câu (`43:461`, Space-between): Trái `"Tổng số câu hỏi cần tạo (Tối đa 30 câu/lần):"` (`13px` Medium); Phải là bộ đếm bước nhảy `[-  20 câu  +]` (viền `#D6D3D1`, bo góc `4px`, Padding `4px 10px`).
  - Lưới Thẻ Bloom (`43:469`, Grid 3 hoặc 4 cột, Gap `16px`):
    1. Thẻ `Nhận biết (30%)`: Nền `#FAFAF9`, viền `#E7E5E4`, chữ `#1C1917` — `"6 câu"` (`18px` Bold).
    2. Thẻ `Thông hiểu (40%)`: Nền `#F5F5F4`, viền `#D6D3D1`, chữ `#1C1917` — `"8 câu"` (`18px` Bold).
    3. Thẻ `Vận dụng & Phân tích (30%)`: Nền `#F0FDF4`, viền `#BBF7D0`, chữ `#15803D` — `"6 câu"` (`18px` Bold).
  - Thanh phân bổ tỷ lệ (`43:482`, cao `8px`, bo góc `4px`): `30% #18181B` | `40% #78716C` | `30% #15803D` + Dòng xác nhận `"✓ Tổng phân bổ Bloom đạt đúng 100% (20/20 câu)"` (`11px` SemiBold `#15803D`).
* Đường kẻ ngang phân cách (`1px #E7E5E4`).

* **MỤC 2B (BỔ SUNG BẮT BUỘC THEO `FC.QLTN.SDE.02` & `BR-37` NGAY TRÊN CARD `894px`): `2B. PHÂN BỔ SỐ CÂU THEO CHUẨN ĐẦU RA (CLO CHƯƠNG 4)`**
  - Lưới 2 thẻ CLO ngang (`width=894`, Gap `16px`):
    1. Thẻ `CLO1 — Phân tích độ phức tạp & cấu trúc dữ liệu cơ sở`: Nền `#FAFAF9`, viền `#D6D3D1`, Padding `12px 16px`, Space-between: Tên CLO bên trái | Bộ đếm `[-  8 câu (40%)  +]` bên phải.
    2. Thẻ `CLO2 — Thiết kế, cài đặt & cân bằng cây tìm kiếm BST, AVL`: Nền `#FAFAF9`, viền `#18181B`, Padding `12px 16px`, Space-between: Tên CLO bên trái | Bộ đếm `[-  12 câu (60%)  +]` bên phải.
  - Dòng xác nhận ràng buộc kép (`BR-37`): `"✓ Tổng câu CLO (20 câu) = Tổng câu Bloom (20 câu) = Tổng số câu yêu cầu"` (`11px` SemiBold `#15803D`).
* Đường kẻ ngang phân cách (`1px #E7E5E4`).

* **MỤC 3 (`43:422`, `width=894`): `3. RÀNG BUỘC SƯ PHẠM & ĐỊNH DẠNG`**
  - 2 dòng Checkbox (`43:489`, tích đen `#18181B`, chữ `13px` `#1C1917`):
    + `☑ Tự động sinh kèm Lời giải chi tiết & Trích dẫn số trang đối chiếu`
    + `☑ Quét trùng lặp ngữ nghĩa ≥ 85% với Ngân hàng đề hiện có`
  - Ô ghi chú định hướng AI (`43:500`, `894 x 64 px`, nền `#FAFAF9`, viền `#D6D3D1`, bo góc `6px`, Padding `10px 14px`): Placeholder `"Ghi chú trọng tâm cho AI (tùy chọn ≤ 500 ký tự): Tập trung vào các trường hợp xoay kép LR/RL..."`.

* **HÀNG NÚT HÀNH ĐỘNG CHÂN CARD (`43:423`, Space-between, margin-top `24px`):**
  - Trái (`43:504`): Nút chữ `"Hủy thao tác"` (`13px` `#57534E`).
  - Phải (`43:506`): Nút Primary `"Bắt đầu sinh 20 câu hỏi bằng AI →"` (`253 x 40 px`, nền `#18181B`, hover `#27272A`, chữ trắng `13px` SemiBold, bo góc `6px`).

5. FIGMA COMPONENT SET & TRẠNG THÁI
* `State=Default`: Khớp 1:1 khung `43:416` kèm Mục 2b CLO đạt cân bằng 20/20 câu.
* `State=Background-Job-Drawer (SCR-QG-01-D1)`: Khay thông báo tiến độ sinh đề ngầm qua RabbitMQ (`"Đang sinh ngầm: 14/20 câu..."`) giúp giảng viên không bị khóa màn hình chờ.

6. KIỂM ĐỊNH THIẾT KẾ (IMPECCABLE CRAFT FLOOR CHECKLIST)
- [x] Lấy nguyên Base từ Figma Frame `43:416` (`960px` centered card) và `scr-qg-01.html`.
- [x] Bổ sung Mục 2b CLO ngay bên trong cùng một Card `960px` theo đúng phong cách của Mục 2a Bloom.
- [x] Loại bỏ hoàn toàn màu xanh dương `#F0F9FF`/`#0284C7` trong thẻ Bloom, thay bằng đúng bảng màu Warm Obsidian & Alabaster.
```

---

## MÀN 5.2: `SCR-QG-02` — BIÊN TẬP, DUYỆT ĐỀ TRẮC NGHIỆM AI & KHÓA ĐỘC QUYỀN 15 PHÚT (BASE FIGMA NODE `43:328` & `scr-qg-02.html`)

```text
FIGMA DESIGN PROMPT: WARM OBSIDIAN & ALABASTER EDITION (HUST GR2 — SCR-QG-02)

1. ART DIRECTION & PALETTE PHILOSOPHY
Palette Theme: WARM OBSIDIAN & ALABASTER (Đen Than Chì & Giấy Ngà Ấm)
Screen Code: SCR-QG-02 — Biên Tập Bộ Câu Hỏi AI & Khóa Chỉnh Sửa Độc Quyền 15 Phút (Quiz Review Editor & Exclusive Lock)
Base Figma Node & Code (BẮT BUỘC LẤY LÀM BASE):
* Figma Frame `43:328` (`SCR-QG-02 — Quiz Review Editor & Exclusive Lock`, `1440 x 960 px`):
  - `Top navigation` (`43:329`, `1440 x 56 px`)
  - `Exclusive editing lock` (`43:330`, `x=240, y=72, width=960, height=48`)
  - `Review summary` (`43:331`, `x=240, y=132, width=960, height=28`)
  - `Question review list` (`43:332`, `x=240, y=172, width=960`, gồm `Question 1 • Active editor` `43:333` có viền đen `2px #18181B` và `Question 2 • Collapsed` `43:334` cao `54px`)
* File Base gốc: `docs/project-overview/html-wireframe/scr-qg-02.html`.
* Bổ sung nghiệp vụ bắt buộc ngay trên Base `43:333`: Thêm badge/dropdown chọn **Chuẩn đầu ra `CLO2`** cạnh badge mức Bloom `Vận dụng` trên thanh metadata câu hỏi (`43:360`), và thêm biến thể thẻ câu hỏi có cảnh báo trùng lặp ngữ nghĩa kèm Modal so sánh 2 cột (`SCR-QG-02-M1`).

2. COLOR PALETTE: OBSIDIAN & WARM STONE (WCAG 2.2 AAA / AA Compliant)
* Giữ nguyên 100% bảng màu Warm Obsidian & Alabaster của `scr-qg-02.html`:
  - Primary Action / Active Editable Card Border (`2px`) / Question Number Badge: `#18181B`
  - Page Global Background: `#FAFAF9`, Question Card Surface: `#FFFFFF`
  - Exclusive Lock Banner (`43:330`): Background `#FFFBEB`, Border `#FDE68A`, Text `#B45309`, Timer Box `#FFFFFF` chữ `#B45309`
  - Correct Answer Option Row: Background `#F0FDF4`, Border `#BBF7D0`, Text `#15803D`.

3. TYPOGRAPHY MATRIX (Inter & Monospace — Bookish Precision)
* Topbar Title (`43:339`): Inter Bold 13px / Line-height 20px (#1C1917).
* Lock Countdown Timer (`13:42`): Monospace Bold 13px (#B45309).
* Question Stem (`43:386`): Inter Medium 14px / Line-height 22px (#1C1917).
* Option Text (`43:388`): Inter Regular/Medium 13px / Line-height 20px.
* Explanation Box (`43:403`): Heading Inter SemiBold 11px Uppercase (#57534E); Body Inter Regular 12px / Line-height 18px (#57534E).

4. BỐ CỤC CHI TIẾT (DESKTOP 1440 x 960 px — KHỚP 1:1 BASE FIGMA NODE `43:328` & `scr-qg-02.html`)
KHU VỰC 1: TOP NAVIGATION (`43:329`, `1440 x 56 px`, nền `#FFFFFF`, viền dưới `1px #E7E5E4`, Padding ngang `32px`)
* Trái (`43:335`, Gap `14px`): Nút `"← Quay lại cấu hình"` (`139 x 32 px`, viền `#E7E5E4`, bo góc `6px`) + Vạch dọc `1x16px` + Tiêu đề `"Biên tập bộ câu hỏi: Cây AVL (20 câu)"` (`13px` Bold `#1C1917`).
* Phải (`43:340`, Gap `10px`): Nút Secondary `"Lưu bản nháp"` (`105 x 32 px`, nền `#FFFFFF`, viền `#E7E5E4`, bo góc `6px`, chữ `12px`) + Nút Primary `"Lưu vào Ngân hàng đề Bộ môn →"` (`225 x 32 px`, nền `#18181B`, chữ trắng `12px` SemiBold, bo góc `6px`).

KHU VỰC 2: BANNER KHÓA BIÊN SOẠN ĐỘC QUYỀN 15 PHÚT (`43:330`, `x=240, y=72, width=960, height=48`, nền `#FFFBEB`, viền `1px #FDE68A`, bo góc `8px`, Padding `12px 20px`, Space-between)
* Trái (`43:346`): Icon ổ khóa `16px` + `"Đang giữ quyền biên soạn độc quyền — Khóa tự động giải phóng sau:"` (`12px` Medium `#B45309`) + Hộp đếm ngược `"13:42"` (`48 x 22 px`, nền `#FFFFFF`, viền `#FDE68A`, chữ monospace Bold `13px` `#B45309`, bo góc `4px`).
* Phải (`43:353`): Nút `"+ Gia hạn thêm 15 phút"` (`141 x 26 px`, nền `#FFFFFF`, viền `1px #B45309`, chữ `#B45309` `11px` SemiBold, bo góc `4px`).

KHU VỰC 3: DÒNG TÓM TẮT DANH SÁCH (`43:331`, `x=240, y=132, width=960, height=28`, Space-between)
* Trái (`43:355`): `"Danh sách 20 câu hỏi đã sinh ngầm thành công • "` (`13px` SemiBold `#1C1917`) + `"1 câu cảnh báo trùng lặp"` (`#B45309`) / `"0 câu trùng lặp"` (`#15803D`).
* Phải (`43:358`): Nút chữ `"+ Thêm câu hỏi thủ công"` (`12px` SemiBold `#18181B`).

KHU VỰC 4: DANH SÁCH THẺ CÂU HỎI (`43:332`, `x=240, y=172, width=960`, Gap `16px`)
* **THẺ 1 — ĐANG MỞ BIÊN TẬP (`43:333` `Question 1 • Active editor`, `960 x 414 px`, nền `#FFFFFF`, viền dày `2px solid #18181B`, bo góc `8px`, Padding `24px`, shadow `0 4px 14px rgba(0,0,0,0.06)`):**
  - Hàng Metadata & Thao tác (`43:360`, Space-between):
    + Trái (Gap `8px`): Badge `"Câu 1 / 20"` (Nền `#18181B`, chữ trắng `11px` Bold, bo góc `4px`) + Badge Bloom `"Vận dụng"` (Nền `#F0FDF4`, viền `#BBF7D0`, chữ `#15803D` `11px` SemiBold) + **Badge Chuẩn đầu ra `"CLO2 ▾"`** (Nền `#F5F5F4`, viền `#18181B`, chữ `#1C1917` `11px` SemiBold) + Trích dẫn nguồn `"Slide_Chuong4_BST.pdf (Trang 18, Mục 4.3)"` (`11px` `#78716C`).
    + Phải: 2 nút icon `Sao chép câu hỏi` & `Xóa câu hỏi`.
  - Câu dẫn (`43:386`): *"Cho cây AVL ban đầu rỗng, lần lượt chèn các khóa 10, 20, 30. Thao tác xoay nào sau đây sẽ được thực hiện để tái cân bằng cây?"* (`14px` Medium `#1C1917`).
  - 4 Hàng Phương án (`43:388`, mỗi hàng cao `40px`, bo góc `6px`, Padding `10px 16px`, margin-top `8px`):
    + Phương án A, C, D: Viền `1px #E7E5E4`, nền `#FFFFFF`, Radio chưa chọn + Nội dung phương án (`13px` `#1C1917`).
    + **Phương án B (Đáp án đúng):** Nền `#F0FDF4`, viền `1px #BBF7D0`, Radio đang chọn + `"B. Xoay đơn sang trái (Left Rotation) tại nút 10"` (`13px` Medium `#15803D`) + Nhãn phải `"✓ Đáp án đúng"` (`11px` Bold `#15803D`).
  - Hộp Giải thích Đáp án & Căn cứ Học vụ (`43:403`, `910 x 78 px`, nền `#FAFAF9`, viền `1px #E7E5E4`, bo góc `6px`, Padding `12px 14px`):
    + Tiêu đề: `"GIẢI THÍCH ĐÁP ÁN & CĂN CỨ HỌC VỤ:"` (`11px` SemiBold `#57534E`).
    + Nội dung: *"Khi chèn 10 -> 20 -> 30, hệ số cân bằng tại nút gốc 10 là -2 (lệch hoàn toàn sang phải, trường hợp Right-Right). Do đó cần thực hiện phép xoay đơn sang trái tại nút 10 để nút 20 lên làm gốc mới."* (`12px` `#57534E`).
* **THẺ 2 — ĐANG THU GỌN (`43:334` `Question 2 • Collapsed`, `960 x 54 px`, nền `#FFFFFF`, viền `1px #E7E5E4`, bo góc `8px`, Padding `0 20px`, Space-between):**
  - Trái (`43:407`, Gap `8px`): `"Câu 2 / 20"` (`12px` Bold) + Badge `"Nhận biết"` (`#F5F5F4`) + Badge `"CLO1"` (`#F5F5F4`) + `"Độ phức tạp thời gian khi tìm kiếm một phần tử trên cây AVL có N nút là bao nhiêu?"` (`13px` `#1C1917`).
  - Phải (`43:412`): `"Đáp án: B (O(log N))"` (`12px` SemiBold `#15803D`).

5. FIGMA COMPONENT SET & TRẠNG THÁI (4 MODALS CHUẨN SRS)
* `State=Modal-Compare-Duplicate (SCR-QG-02-M1)`: Modal so sánh song song 2 cột khi câu hỏi trùng ngữ nghĩa ≥ 85% với câu cũ trong Ngân hàng, có 3 nút: `Ghi đè câu cũ`, `Giữ cả hai`, `Loại bỏ câu mới`.
* `State=Modal-Extend-Lock (SCR-QG-02-M2)` & `State=Modal-Commit-Bank (SCR-QG-02-M4)`: Modal gia hạn khóa 15 phút và modal xác nhận lưu bộ câu hỏi vào Ngân hàng đề của lớp.

6. KIỂM ĐỊNH THIẾT KẾ (IMPECCABLE CRAFT FLOOR CHECKLIST)
- [x] Khớp 1:1 với Figma Frame `43:328` và `scr-qg-02.html`.
- [x] Bổ sung nhãn chọn `CLO` ngay trên thanh header của từng thẻ câu hỏi mà không phá vỡ bố cục `960px` gốc.
```

---

## MÀN 5.3: `SCR-QG-03`, `SCR-QG-04` & `SCR-QG-05A/B` — NGÂN HÀNG CÂU HỎI, XUẤT BẢN BÀI THI & LÀM BÀI TRẮC NGHIỆM (KẾ THỪA BASE `43:328` & `46:422`)

```text
FIGMA DESIGN PROMPT: WARM OBSIDIAN & ALABASTER EDITION (HUST GR2 — SCR-QG-03, SCR-QG-04, SCR-QG-05A/B)

1. ART DIRECTION & PALETTE PHILOSOPHY
Palette Theme: WARM OBSIDIAN & ALABASTER (Đen Than Chì & Giấy Ngà Ấm)
Screen Code:
* `SCR-QG-03` — Ngân Hàng Câu Hỏi Lớp Học Phần (Kế thừa trực tiếp khung Bảng dữ liệu `1376px` của `SCR-TR-03` `46:498` và thẻ câu hỏi thu gọn `43:334`)
* `SCR-QG-04` — Thiết Lập Bài Kiểm Tra, Kiểm Tra Độ Phủ CLO & Đóng Băng Đề Thi (Kế thừa trực tiếp khung Card `960px` của `SCR-QG-01` `43:419`)
* `SCR-QG-05A/B` — Sinh Viên Làm Bài Thi Trắc Nghiệm Có Đếm Ngược & Xem Kết Quả (Kế thừa trực tiếp 100% khung `SCR-LP-03` Figma Frame `46:422` & `scr-lp-03.html`!)
Kích thước Frame: Desktop `1440 x 960 px`.

2. COLOR PALETTE: OBSIDIAN & WARM STONE (WCAG 2.2 AAA / AA Compliant)
* Giữ nguyên 100% bảng màu Warm Obsidian & Alabaster (`#18181B`, `#FAFAF9`, `#FFFFFF`, `#F5F5F4`, `#FFFBEB` / `#B45309`, `#F0FDF4` / `#15803D`, `#FEF2F2` / `#B91C1C`).

3. TYPOGRAPHY MATRIX (Inter & Monospace — Bookish Precision)
* Đồng bộ 1:1 với `SCR-QG-01` (`43:416`), `SCR-QG-02` (`43:328`) và `SCR-LP-03` (`46:422`).

4. BỐ CỤC CHI TIẾT (DESKTOP 1440 x 960 px — KẾ THỪA 100% KHUNG BASE CÓ SẴN)
* **MÀN `SCR-QG-04` (Kế thừa khung Card trung tâm `960px` tại `x=240` của `SCR-QG-01` `43:416`):**
  - Topbar (`1440 x 56 px`): Brand `"AI Learning Platform"` + `"← Quay lại môn học"` + Breadcrumb `"CS101 / Thiết lập & Xuất bản Đề kiểm tra"`.
  - Card trung tâm (`960px`, nền `#FFFFFF`, viền `1px #E7E5E4`, bo góc `8px`, Padding `32px`):
    1. `1. THÔNG SỐ BÀI KIỂM TRA & CHẾ ĐỘ CÔNG BỐ (BR-21)`: Tên bài thi, Thời gian làm bài (`25 phút`), Hạn mở/đóng cổng, và 2 thẻ Radio chọn chế độ công bố: `Chế độ A: Đánh giá quá trình (Hiện điểm & lời giải ngay sau khi nộp)` vs `Chế độ B: Đề thi chính thức (Bảo mật điểm & đáp án tới sau thời điểm đóng cổng)`.
    2. `2. BẢNG KIỂM TRA ĐỘ PHỦ CHUẨN ĐẦU RA (CLO COVERAGE MATRIX)`: Bảng 3 dòng kiểm tra số câu hỏi của đề theo từng CLO của lớp (`CLO1: 8 câu - 40% ✓`, `CLO2: 12 câu - 60% ✓`, `CLO3: 0 câu - 0%` kèm badge cảnh báo mềm nền `#FFFBEB` chữ `#B45309` `"Cảnh báo mềm (XBN.06): CLO3 chưa có câu hỏi trong đề này"`).
    3. Chân Card: Nút Primary `"Xuất bản & Đóng băng Snapshot Đề thi →"` (`h-10 bg-[#18181B] text-white`).

* **MÀN `SCR-QG-05A` (Lấy nguyên 100% Base Figma Frame `46:422` `SCR-LP-03` & `scr-lp-03.html`):**
  - **Topbar (`46:423`, `1440 x 56 px`, nền `#FFFFFF`, viền dưới `#E7E5E4`, Padding ngang `32px`):**
    + Trái (`46:427`): Nút `"← Thoát bài kiểm tra"` (`138 x 32 px`) + Vạch dọc + Tiêu đề `"Bài kiểm tra Giữa kỳ: Cây BST & AVL (20 câu)"` (`13px` Bold).
    + Phải: Hộp đồng hồ đếm ngược (`46:432`, nền `#FFFBEB`, viền `#FDE68A`, bo góc `6px`, Padding `5px 12px`, chữ monospace Bold `13px` `#B45309`: `"⏱ Thời gian còn lại: 18:42"`) + Nút Primary `"Nộp bài kiểm tra"` (`148 x 36 px`, nền `#18181B`, chữ trắng `12px` SemiBold).
  - **Thanh Tiến độ & Bản đồ Câu hỏi tròn (`46:424`, `x=240, y=76, width=960, height=56`, Card `#FFFFFF`, viền `#E7E5E4`, bo góc `8px`, Padding `14px 20px`, Space-between):**
    + Trái: `"Tiến độ: 8/20 câu đã chọn"` (`12px` SemiBold).
    + Giữa (`palette-box`): Dãy các nút tròn `28x28px` (`Câu đã chọn`: nền đen `#18181B` chữ trắng; `Câu đang mở`: nền `#FFFFFF` viền dày `2px #18181B` chữ `#18181B` Bold; `Câu chưa chọn`: nền `#F5F5F4` viền `#E7E5E4` chữ `#78716C`).
    + Phải: `"Đã tự động lưu nháp"` (`11px` SemiBold `#15803D`).
  - **Card Câu hỏi Trắc nghiệm (`46:425`, `x=240, y=148, width=960`, Card `#FFFFFF`, viền `#E7E5E4`, bo góc `8px`, Padding `32px`):**
    + Badge `"CÂU HỎI 9 / 20 • CLO2"` (Nền `#F5F5F4`, chữ `#57534E` `11px` Bold, bo góc `4px`).
    + Nội dung câu hỏi (`15px` Medium `#1C1917`, Line-height `24px`).
    + 4 Hàng phương án Radio (`46px` cao, bo góc `6px`, viền `#E7E5E4`; phương án đang được sinh viên chọn có nền `#F5F5F4`, viền dày `2px solid #18181B` và chữ SemiBold `#1C1917`).
    + Hàng nút điều hướng dưới cùng (`46:426`, Space-between): Trái `"← Câu trước"` (`112 x 40 px`, Secondary); Phải gồm `"Đánh dấu xem lại"` (`162 x 40 px`, Secondary) + `"Câu tiếp theo →"` (`140 x 40 px`, Primary `#18181B`).

5. KIỂM ĐỊNH THIẾT KẾ (IMPECCABLE CRAFT FLOOR CHECKLIST)
- [x] Tái sử dụng 100% khung `960px` centered layout và `palette-num` tròn `28x28px` từ Figma Frame `43:416` và `46:422`.
- [x] Không tạo ra bất kỳ kiểu layout phòng thi xa lạ nào khác với `SCR-LP-03` (`46:422`).
```

---

# FLOW 06: CHẤM BÀI TỰ LUẬN AI THEO BAREM 10.0 & PHÚC KHẢO (`MD.CBTL`)

---

## MÀN 6.1: `SCR-EG-01` & `SCR-EG-02` — THIẾT LẬP BAREM TỰ LUẬN 10.0 & SINH VIÊN NỘP BÀI TỰ LUẬN (BASE FIGMA NODE `11:328`)

```text
FIGMA DESIGN PROMPT: WARM OBSIDIAN & ALABASTER EDITION (HUST GR2 — SCR-EG-01 & SCR-EG-02)

1. ART DIRECTION & PALETTE PHILOSOPHY
Palette Theme: WARM OBSIDIAN & ALABASTER (Đen Than Chì & Giấy Ngà Ấm)
Screen Code:
* `SCR-EG-02` — Sinh Viên Làm Bài, Tải Ảnh Viết Tay & Nộp Bài Tự Luận 2 Bước (Base Figma Frame `11:328` `SCR-EG-02 — Essay Submission & Handwriting Upload`, `1440 x 960 px`)
* `SCR-EG-01` — Giảng Viên Thiết Lập Đề Tự Luận & Barem Chấm Điểm 10.0 (Kế thừa trực tiếp khung `Centered submission layout` `960px` của `11:328` và `43:416`)
Kích thước Frame: Desktop `1440 x 960 px`.

2. COLOR PALETTE: OBSIDIAN & WARM STONE (WCAG 2.2 AAA / AA Compliant)
* Giữ nguyên 100% bảng màu Warm Obsidian & Alabaster từ `SCR-01`:
  - Primary Action / Final Lock Submit Button: `#18181B`
  - Page Background: `#FAFAF9`, Card Surface: `#FFFFFF`, Subtle Rubric Box: `#F5F5F4`
  - Text Primary: `#1C1917`, Secondary: `#57534E`, Placeholder: `#78716C`
  - Feedback: Autosave & Valid 10.0 Rubric `#15803D` / `#F0FDF4` / `#BBF7D0`; Immutable Lock Warning `#B45309` / `#FFFBEB` / `#FDE68A`; Error `#B91C1C` / `#FEF2F2` / `#FECACA`.

3. TYPOGRAPHY MATRIX (Inter & Monospace — Bookish Precision)
* Assignment Title (`11:358`): Inter Bold 22px / Line-height 30px (#1C1917).
* Metadata & Autosave Status: Inter Medium 12px / Line-height 16px (#57534E / #15803D).
* Essay Editor Text: Inter Regular 14px / Line-height 22px (#1C1917).

4. BỐ CỤC CHI TIẾT (DESKTOP 1440 x 960 px — KHỚP 1:1 BASE FIGMA NODE `11:328`)
MÀN 6.1A (`SCR-EG-02` — BASE FIGMA FRAME `11:328` `SCR-EG-02 — Essay Submission & Handwriting Upload`):
* **KHU VỰC 1: GLOBAL NAVIGATION WITH COURSE RETURN (`11:329`, `1440 x 56 px`, nền `#FFFFFF`, viền dưới `1px #E7E5E4`, Padding ngang `32px`):**
  - Trái (`11:339`, `605 x 32 px`): Brand `"AI Learning Platform"` (`162 x 32 px`) + Vạch dọc `1x16px` + Nút `"← Quay lại môn học"` (`11:344`, `145 x 32 px`, viền `#E7E5E4`, bo góc `6px`) + Breadcrumb `"CS101 / Bài tự luận số 2"` (`11:348`).
  - Phải (`11:352`, `221 x 32 px`): Pill trạng thái tự lưu nháp (`11:353`, `173 x 32 px`, nền `#F0FDF4`, viền `#BBF7D0`, chữ `#15803D` `12px` Medium: `"● Đã tự lưu nháp (30s)"`) + Avatar tròn `32x32px` `"TP"` (`11:356`).
* **KHU VỰC 2: CENTERED SUBMISSION LAYOUT (`11:330`, `1440 x 904 px`, Khối nội dung `960px` căn giữa tại `x=240`):**
  - **Header Bài tập (`11:331`, `x=240, y=24, width=960, height=66`):**
    + Tiêu đề (`11:358`): `"Bài tập tự luận 02: Phân tích & Chứng minh Độ phức tạp Cây cân bằng AVL"` (`22px` Bold `#1C1917`).
    + Hàng thông tin hạn nộp & Barem công khai (`11:359`, `y=40, height=26px`, Gap `12px`): Badge `"Hạn nộp: 23:59 05/12/2026 (Còn 2 ngày)"` (Nền `#FFFBEB`, chữ `#B45309`) + `"Thang điểm Barem công khai: 10.0 điểm (3 tiêu chí: C1.1 Khái niệm 2.5đ [CLO1] • C1.2 Phép xoay 4.5đ [CLO2] • C1.3 Chứng minh O(log N) 3.0đ [CLO2])"` (`12px` `#57534E`).
  - **Card Không gian Làm bài & Tải tệp (`11:333`, `x=240, y=114, width=960, height=562`, nền `#FFFFFF`, viền `1px #E7E5E4`, bo góc `8px`, Padding `28px`, Gap `20px`):**
    + Khung soạn thảo văn bản bài làm trực tuyến (Textarea cao `260px`, viền `#D6D3D1`, bo góc `6px`, Padding `14px`, kèm bộ đếm ký tự `"3,420 / 50,000 ký tự"` ở góc trên phải).
    + Khung tải tệp PDF bài làm / ảnh chụp bài viết tay OCR (Nền `#FAFAF9`, viền nét đứt `1px dashed #D6D3D1`, bo góc `8px`, Padding `18px`, hiển thị tệp đã đính kèm `Bai_lam_AVL_20236010.pdf • 1.8 MB` kèm nút `"Thay tệp khác"`).
  - **Hàng Nút Nộp bài 2 Bước ở Chân Khung (`11:338`, `x=240, y=692, width=960, height=40`, Space-between):**
    + Trái: Nút Secondary `"Lưu bản nháp / Nộp tạm (Bước 1)"` (Cao `40px`, Padding `0 18px`, nền `#FFFFFF`, viền `#D6D3D1`, chữ `#1C1917` `13px` Medium, bo góc `6px`).
    + Phải: Nút Primary `"Nộp chính thức để Chấm & Khóa bài (Bước 2) →"` (Cao `40px`, Padding `0 22px`, nền `#18181B`, chữ trắng `13px` SemiBold, bo góc `6px` — mở Modal xác nhận khóa bất biến `SCR-EG-02-M2` theo `BR-24`).

MÀN 6.1B (`SCR-EG-01` — GIẢNG VIÊN THIẾT LẬP ĐỀ & BAREM 10.0 TRÊN CÙNG KHUNG `960px` CỦA `11:328`):
* Dùng chung `Top navigation` (`11:329`) và khung Card trung tâm `960px`:
  - Khối 1: Nhập `Tiêu đề bài tập *`, `Nội dung đề bài *`, `Đáp án mẫu chuẩn của Giảng viên` (căn cứ cho AI chấm) và `Hạn nộp chuẩn` / `Hạn đóng cổng`.
  - Khối 2: `Bảng Tiêu chí Chấm điểm Barem (Tổng bắt buộc = 10.0 điểm, bước nhảy 0.1đ - BR-22)` kèm cột chọn `Chuẩn đầu ra CLO` cho từng tiêu chí (`C1.1: 2.5đ - CLO1`, `C1.2: 4.5đ - CLO2`, `C1.3: 3.0đ - CLO2`), nút `"AI Gợi ý Barem từ Đáp án mẫu"` và nút Primary `"Xuất bản Đề bài Tự luận cho Lớp →"`.

5. KIỂM ĐỊNH THIẾT KẾ (IMPECCABLE CRAFT FLOOR CHECKLIST)
- [x] Khớp 1:1 với Figma Frame `11:328` (`Centered submission layout` `960px` tại `x=240`).
- [x] Thể hiện rõ quy trình nộp bài 2 bước kèm Modal xác nhận khóa bài vĩnh viễn (`BR-24`).
```

---

## MÀN 6.2: `SCR-EG-03` & `SCR-EG-04` — BẢNG QUẢN LÝ BÀI NỘP LỚP HỌC & KHÔNG GIAN CHẤM BÀI 2 CỘT (BASE FIGMA NODE `53:328` & `11:445`)

```text
FIGMA DESIGN PROMPT: WARM OBSIDIAN & ALABASTER EDITION (HUST GR2 — SCR-EG-03 & SCR-EG-04)

1. ART DIRECTION & PALETTE PHILOSOPHY
Palette Theme: WARM OBSIDIAN & ALABASTER (Đen Than Chì & Giấy Ngà Ấm)
Screen Code:
* `SCR-EG-03` — Bảng Quản Lý Bài Nộp & Tiến Độ Chấm Tự Động Lớp Học (Base Figma Frame `53:328` `SCR-EG-03 — Class Submissions & Grading Dashboard`, `1440 x 960 px`)
* `SCR-EG-04` — Không Gian Giảng Viên Chấm Bài & Duyệt Barem 2 Cột (Base Figma Frame `11:445` `SCR-EG-04 — Instructor 2-Column Grading Workspace`, `1440 x 960 px`)
Kích thước Frame: Desktop `1440 x 960 px` cho từng màn hình.

2. COLOR PALETTE: OBSIDIAN & WARM STONE (WCAG 2.2 AAA / AA Compliant)
* Giữ nguyên 100% bảng màu Warm Obsidian & Alabaster từ `SCR-01`:
  - Primary Action / Progress Bar Fill / Approve Button: `#18181B`
  - Page Background: `#FAFAF9`, Card & Split Panel Surface: `#FFFFFF`
  - Feedback:
    + Approved / Safe Integrity: Text `#15803D`, Background `#F0FDF4`, Border `#BBF7D0`
    + AI Draft Pending Review / OCR Evidence Highlight: Text `#B45309`, Background `#FFFBEB`, Border `#FDE68A`
    + Plagiarism Alert (≥80%) / AI Score Override Diff / Grading Error `E-EG-06`: Text `#B91C1C`, Background `#FEF2F2`, Border `#FECACA`.

3. TYPOGRAPHY MATRIX (Inter & Monospace — Bookish Precision)
* Page Title (H1): Inter Bold 20px / Line-height 24px (#1C1917).
* Table Header: Inter SemiBold 11px / Uppercase (#78716C).
* Student Name & Criterion Title: Inter SemiBold 13px / Line-height 20px (#1C1917).
* Score Value (`8.5 / 10.0`): Monospace Bold 14px–16px (#1C1917; điểm Giảng viên sửa khác AI hiển thị màu đỏ `#B91C1C`).

4. BỐ CỤC CHI TIẾT (DESKTOP 1440 x 960 px — KHỚP 1:1 BASE FIGMA NODE `53:328` & `11:445`)
MÀN 6.2A (`SCR-EG-03` — BASE FIGMA FRAME `53:328` `Class Submissions & Grading Dashboard`):
* **KHU VỰC 1: TOP NAVIGATION (`53:329`, `1440 x 56 px`, nền `#FFFFFF`, viền dưới `#E7E5E4`, Padding ngang `32px`):**
  - Trái (`53:338`): Brand `"AI Learning Platform"` + Vạch dọc + Nút `"← Quay lại môn học"` (`139 x 32 px`) + Breadcrumb `"CS101 / Bài tự luận 02 — Quản lý chấm điểm"`.
  - Phải (`53:351`): Avatar tròn `30x30px` `"TP"` + `"Tuấn Phạm"`.
* **KHU VỰC 2: TÓM TẮT BÀI TẬP & TIẾN ĐỘ HÀNG ĐỢI RABBITMQ (`53:330`, `x=32, y=80, width=1376, height=134`, Card `#FFFFFF`, viền `1px #E7E5E4`, bo góc `8px`, Padding `20px 24px`):**
  - Hàng trên (`53:356`, cao `44px`, Space-between):
    + Trái (`53:357`): Tiêu đề `"Bài tự luận 02: Phân tích & Cài đặt Cây cân bằng AVL"` (`18px` Bold `#1C1917`) + `"Hạn nộp: 05/12/2026 • Đã nộp: 48/50 sinh viên"`.
    + Phải (`53:360`): Nút Primary `"Duyệt tất cả & Công bố điểm (45 bài) →"` (`265 x 36 px`, nền `#18181B`, chữ trắng `12px` SemiBold, bo góc `6px` — mở Modal phổ điểm lớp `SCR-EG-03-M1`).
  - Hàng dưới (`53:362`, `1326 x 38 px` tại `y=77`, nền `#FAFAF9`, viền `1px #E7E5E4`, bo góc `6px`, Padding `0 16px`, Space-between):
    + Trái (`53:363`): `"Tiến độ chấm tự động RabbitMQ Worker: Đã chấm xong 45/48 bài (94%)"` (`12px` Medium `#1C1917`).
    + Giữa (`53:371`): Thanh tiến độ `240 x 6 px` (Nền `#E7E5E4`, thanh fill `94%` màu `#18181B`).
    + Phải (`53:373`): `"3 bài đang đợi chấm • 1 bài lỗi retry [E-EG-06]"` (`12px` `#57534E`).
* **KHU VỰC 3: BẢNG DANH SÁCH BÀI NỘP LỚP HỌC (`53:331`, `x=32, y=230, width=1376`, Card `#FFFFFF`, viền `1px #E7E5E4`, bo góc `8px`):**
  - Thanh Tab Lọc Trạng thái & Tìm kiếm (`53:332`, cao `52px`, Padding ngang `20px`, viền dưới `#E7E5E4`, Space-between):
    + Trái (`53:374`): Các pill lọc nhanh `Tất cả (48)` | `Chờ GV duyệt (42)` | `Nghi vấn đạo văn (2)` | `Có phúc khảo (1)` | `Lỗi AI chấm (1)`.
    + Phải (`53:383`): Ô tìm kiếm `260 x 32 px` (`"Tìm tên hoặc MSSV..."`).
  - Header 7 Cột (`53:333`, cao `40px`, nền `#FAFAF9`, đúng độ rộng chuẩn Figma):
    `SINH VIÊN & MSSV (280px)` | `THỜI GIAN NỘP (160px)` | `ĐỊNH DẠNG BÀI LÀM (180px)` | `ĐIỂM AI ĐỀ XUẤT (140px)` | `CẢNH BÁO / ĐẠO VĂN (260px)` | `TRẠNG THÁI (140px)` | `THAO TÁC (176px)`
  - Các Dòng Bài nộp Mẫu (`53:334`..`53:337`, cao `60px`–`64px`, viền dưới `#E7E5E4`):
    1. Dòng 1 (`53:334` — Chờ duyệt): `"Nguyễn Văn An"` (`• MSSV: 20210001`) | `"05/12 21:14 (Đúng hạn)"` | `"Văn bản + PDF (2 trang)"` | `"8.5 / 10.0"` (Monospace Bold) | Pill `#F0FDF4` chữ `#15803D` `"✓ Hợp lệ (Trùng 8%)"` | Pill `#FFFBEB` chữ `#B45309` `"Chờ GV duyệt"` | Nút `"Chấm & Duyệt →"` (`h-7 bg-[#18181B] text-white px-3 rounded text-xs`).
    2. Dòng 2 (`53:335` — Cảnh báo đạo văn): `"Lê Tuấn Kiệt"` (`• MSSV: 20236045`) | `"05/12 22:40"` | `"Ảnh viết tay OCR (3 ảnh)"` | `"7.0 / 10.0"` | Pill `#FEF2F2` viền `#FECACA` chữ `#B91C1C` `"🚩 Trùng lặp 84% với 20215402"` | `"Chờ GV duyệt"` | Nút `"So sánh & Chấm"` (mở Modal đối chiếu đạo văn `SCR-EG-03-M2` hoặc `SCR-EG-04`).
    3. Dòng 3 (`53:336` — Lỗi AI chấm `E-EG-06` theo `FC.CBTL.QLC.07`): `"Trần Thị Bình"` (`• MSSV: 20224109`) | `"05/12 23:50 (Nộp muộn)"` | `"PDF (4 trang)"` | `"— / 10.0"` | `"Chưa phân tích"` | Pill `#FEF2F2` chữ `#B91C1C` `"✕ Lỗi AI [E-EG-06]"` | **Bắt buộc hiển thị đồng thời 2 nút**: `[↻ Chấm lại]` (Secondary) + `[Chấm thủ công]` (Primary `#18181B`).
    4. Dòng 4 (`53:337` — Đã duyệt): `"Hoàng Minh Đức"` | `"9.0 / 10.0"` | Pill `#F0FDF4` chữ `#15803D` `"✓ Đã duyệt điểm"`.

MÀN 6.2B (`SCR-EG-04` — BASE FIGMA FRAME `11:445` `Instructor 2-Column Grading Workspace`):
* **KHU VỰC 1: GRADING NAVIGATION & STUDENT SWITCHER (`11:446`, `1440 x 56 px`, nền `#FFFFFF`, viền dưới `1px #E7E5E4`, Padding ngang `24px`, Space-between):**
  - Cụm Trái (`11:455`, `336 x 32 px`): Nút `"← Quay lại danh sách bài nộp"` (`200 x 32 px`, viền `#E7E5E4`, bo góc `6px`) + Vạch dọc `1x16px` + `"Bài tự luận 02"` (`13px` SemiBold).
  - Cụm Giữa (`11:462` `Student switcher`, `457 x 32 px`): Nút vuông `[‹]` (`28x28px`) + `"SV 12/48: Nguyễn Văn An (20210001)"` (`13px` SemiBold `#1C1917`) + Pill `"Chờ GV duyệt"` (`85 x 20 px`, nền `#FFFBEB`, chữ `#B45309`) + Nút vuông `[›]` (`28x28px`).
  - Cụm Phải (`11:472`, `315 x 32 px`): Nút chữ `"Đặt lại điểm AI"` (`12px` `#57534E`) + Nút Primary `"Lưu & Duyệt bài tiếp theo →"` (`192 x 32 px`, nền `#18181B`, chữ trắng `12px` SemiBold, bo góc `6px`).
* **KHU VỰC 2: DUAL-PANE GRADING WORKSPACE (`11:447`, `1440 x 904 px`, Chia đúng 2 cột 50/50 theo Figma gốc: Trái `720px` / Phải `720px`):**
  - **CỘT TRÁI — STUDENT SUBMISSION & OCR VIEWER (`11:448`, `720 x 904 px`, viền phải `1px #E7E5E4`):**
    + Thanh chuyển chế độ xem bài làm (`11:449`, `720 x 48 px`, nền `#FFFFFF`, viền dưới `#E7E5E4`, Padding ngang `24px`, Space-between): Segmented switch `[Văn bản đã trích xuất & Tô sáng bằng chứng]` | `[Ảnh chụp bài viết tay gốc (OCR Confidence: 94%)]`.
    + Vùng nội dung bài làm (`11:450`, `720 x 856 px`, nền `#FAFAF9`, Padding `24px`):
      * Trang giấy bài làm nền `#FFFFFF` viền `#E7E5E4` bo góc `8px` Padding `28px`: Các đoạn câu văn sinh viên viết khớp với tiêu chí Barem được **tô sáng (Highlight)** bằng khung nền `#FFFBEB` viền trái `4px #B45309` kèm nhãn `"BẰNG CHỨNG TIÊU CHÍ C1.1"` / `"BẰNG CHỨNG TIÊU CHÍ C1.2"`.
  - **CỘT PHẢI — AI RUBRIC & SCORE OVERRIDE (`11:451`, `720 x 904 px` tại `x=720`, nền `#FFFFFF`):**
    + Thanh Tổng kết Điểm Barem (`11:452`, `720 x 68 px`, nền `#FCFCFB`, viền dưới `#E7E5E4`, Padding ngang `24px`, Space-between):
      * Trái: `"Tổng điểm AI đề xuất: 8.5 / 10.0"` (`13px` `#57534E`).
      * Phải: `"Điểm Giảng viên chốt: 9.0 / 10.0"` (`16px` Bold `#B91C1C` — đổi màu đỏ khi Giảng viên điều chỉnh khác điểm AI, kèm nhãn `"+0.5đ so với AI"`).
    + Danh sách Thẻ Tiêu chí Barem (`11:453`, `720 x 670 px`, Padding `24px`, Gap `16px`, overflow-y auto):
      * Nếu bài có đơn phúc khảo từ sinh viên (`SCR-EG-04-PK`): Ghim hộp `"Yêu cầu phúc khảo từ Sinh viên"` (Nền `#FFFBEB`, viền `#FDE68A`, Padding `14px`) ở đầu danh sách kèm 2 nút `[Chấp nhận điều chỉnh]` / `[Từ chối phúc khảo]`.
      * Mỗi Thẻ Tiêu chí (`C1.1 • CLO1 • Tối đa 2.5đ`, `C1.2 • CLO2 • Tối đa 4.5đ`, `C1.3 • CLO2 • Tối đa 3.0đ` — Nền `#FAFAF9`, viền `1px #E7E5E4` hoặc `#18181B` khi đang sửa, bo góc `8px`, Padding `16px`):
        - Hàng đầu: Mã & Tên tiêu chí + Badge `"CLO2"` + Cụm ô điểm bên phải: `AI gợi ý: 3.5đ` → Ô input `Điểm GV chốt: [ 4.0 ] / 4.5đ` (chữ đỏ `#B91C1C` Bold khi sửa).
        - Nhận xét chi tiết của AI + Ô input `"Lý do điều chỉnh / Nhận xét của Giảng viên"`.
    + Khung Nhận xét Tổng quát & Phê duyệt ở Đáy Cột Phải (`11:454`, `720 x 166 px` tại `y=738`, viền trên `1px #E7E5E4`, Padding `16px 24px`):
      * Textarea `"Nhận xét tổng quát gửi sinh viên..."` + Nút Primary `"Phê duyệt kết quả chấm & Chuyển bài tiếp theo →"` (`bg-[#18181B] text-white h-10 px-5 rounded-md`).

5. KIỂM ĐỊNH THIẾT KẾ (IMPECCABLE CRAFT FLOOR CHECKLIST)
- [x] Khớp 1:1 với Figma Frame `53:328` (`SCR-EG-03`) và `11:445` (`SCR-EG-04` chia 2 cột `720px + 720px`).
- [x] Đảm bảo dòng lỗi `E-EG-06` trên `SCR-EG-03` có đủ 2 nút `"Chấm lại"` và `"Chấm thủ công"`.
```

---

# FLOW 07: LỘ TRÌNH HỌC TẬP CÁ NHÂN HÓA AI & GIÁM SÁT LỚP (`MD.LTHT`)

---

## MÀN 7.1: `SCR-LP-01` & `SCR-LP-02` — KHỞI TẠO MỤC TIÊU & LỘ TRÌNH HỌC TẬP TUẦN (BASE FIGMA NODE `46:328` & `scr-lp-02.html`)

```text
FIGMA DESIGN PROMPT: WARM OBSIDIAN & ALABASTER EDITION (HUST GR2 — SCR-LP-01 & SCR-LP-02)

1. ART DIRECTION & PALETTE PHILOSOPHY
Palette Theme: WARM OBSIDIAN & ALABASTER (Đen Than Chì & Giấy Ngà Ấm)
Screen Code:
* `SCR-LP-02` — Lộ Trình Học Tập Cá Nhân Hóa Theo Tuần (Base Figma Frame `46:328` `SCR-LP-02 — Weekly Personalized Learning Pathway`, `1440 x 960 px` & `scr-lp-02.html`)
* `SCR-LP-01` — Thiết Lập Mục Tiêu & Khởi Tạo Lộ Trình Cá Nhân Hóa (Kế thừa trực tiếp khung `960px` tại `x=240` của `46:328`)
Kích thước Frame: Desktop `1440 x 960 px`.

2. COLOR PALETTE: OBSIDIAN & WARM STONE (WCAG 2.2 AAA / AA Compliant)
* Giữ nguyên 100% bảng màu Warm Obsidian & Alabaster từ `SCR-01` và `scr-lp-02.html`:
  - Primary Action / Current Week Node (`●`) / Current Week Card Border (`2px`) / Progress Bar Fill: `#18181B`
  - Completed Week Node (`✓`): Background `#15803D`, Text `#FFFFFF`
  - Completed Mastery Badge: Background `#F0FDF4`, Border `#BBF7D0`, Text `#15803D`
  - Locked Week Node (`🔒`) & Dashed Card: Background `#F5F5F4` / `#FAFAF9`, Border `1px dashed #D6D3D1`, Text `#78716C`
  - Deadline / Remediation Notice: Text `#B45309`, Background `#FFFBEB`, Border `#FDE68A`.

3. TYPOGRAPHY MATRIX (Inter — Bookish Precision)
* Target Banner Title (`46:355`): Inter Bold 16px / Line-height 24px (#1C1917).
* Active Week Title (`Tuần 3: Cây nhị phân tìm kiếm (BST) & Cây cân bằng AVL`): Inter Bold 16px / Line-height 24px (#1C1917).
* Completed/Locked Week Title: Inter Bold/Regular 13px / Line-height 20px.
* Task Item Text: Inter Regular 13px / Line-height 20px.

4. BỐ CỤC CHI TIẾT (DESKTOP 1440 x 960 px — KHỚP 1:1 BASE FIGMA NODE `46:328` & `scr-lp-02.html`)
KHU VỰC 1: TOP NAVIGATION (`46:329`, `1440 x 56 px`, nền `#FFFFFF`, viền dưới `1px #E7E5E4`, Padding ngang `32px`)
* Trái (`46:336`, `557 x 32 px`): Ô vuông đen `18x18px` `"AI"` + `"AI Learning Platform"` (`14px` SemiBold) + Vạch dọc `1x16px` + Nút `"← Quay lại môn học"` (`139 x 32 px`, viền `#E7E5E4`, bo góc `6px`) + Breadcrumb `"CS101 / Lộ trình học tập thích ứng"` (`12px` `#78716C`).
* Phải (`46:349`): Avatar tròn `30x30px` nền `#E7E5E4` chữ `"TP"` + `"Tuấn Phạm"` (`13px` Medium `#1C1917`).

KHU VỰC 2: BANNER MỤC TIÊU & TIẾN ĐỘ LỘ TRÌNH (`46:330`, `x=240, y=80, width=960, height=112`, Card `#FFFFFF`, viền `1px #E7E5E4`, bo góc `8px`, Padding `20px 24px`, Space-between)
* Trái (`46:354`):
  - Tiêu đề (`46:355`): `"Lộ trình mục tiêu: Điểm số 8.5 / 10.0"` (`16px` Bold `#1C1917`) + Pill nhỏ `"Phiên bản v1 • Còn 2/3 lượt tạo mới (BR-35)"` (Nền `#F5F5F4`, chữ `11px` `#57534E`).
  - Mô tả (`46:356`): `"Thời lượng: 8 tuần • Đã hoàn thành 2/8 tuần (25%) • 6h học/tuần"` (`12px` `#57534E`).
  - Thanh tiến độ tổng (`46:357`, `280 x 6 px`, nền `#F5F5F4`, bo góc `3px`, phần fill `25%` màu `#18181B`).
* Phải (`46:359` + Nút lịch sử): Nút Secondary `"Lịch sử phiên bản (SCR-LP-05)"` + Nút Secondary `"Tái cân bằng lộ trình"` (`142 x 32 px`, nền `#FFFFFF`, viền `#E7E5E4`, bo góc `6px`, chữ `12px` Medium `#1C1917`).

KHU VỰC 3: STEPPER TIMELINE LỘ TRÌNH TUẦN (`46:331`, `x=240, y=212, width=960`, Trục dọc bên trái tại `x=14` nối các Node tròn `28x28px`, các Card tuần rộng `880px` đặt tại `x=44`)
* **STEP 1 — TUẦN 1 ĐÃ HOÀN THÀNH (`46:332`, `height=84px`):**
  - Node tròn `28x28px` (`46:367`): Nền xanh lá `#15803D`, chữ trắng `"✓"`, đường nối dọc màu xanh lá xuống Tuần 2 (`46:419`).
  - Card Tuần 1 (`46:361`, `880 x 70 px`, nền `#FFFFFF`, viền `1px #E7E5E4`, bo góc `6px`, Padding `14px 18px`, Space-between):
    + Trái: `"Tuần 1: Tổng quan CTDL & Phân tích thuật toán O(N) [CLO1]"` (`13px` Bold `#1C1917`) + `"Hoàn thành 02/11/2026"` (`11px` `#78716C`).
    + Phải: Badge `"✓ Đạt Mastery Test: 90%"` (Nền `#F0FDF4`, viền `#BBF7D0`, chữ `#15803D` `11px` Bold, bo góc `4px`).
* **STEP 2 — TUẦN 2 ĐÃ HOÀN THÀNH (`46:333`, `height=68px`):**
  - Node tròn `28x28px` (`46:374`): Nền `#15803D`, chữ trắng `"✓"`.
  - Card Tuần 2 (`46:370`, `880 x 54 px`, nền `#FFFFFF`, viền `1px #E7E5E4`, bo góc `6px`, Padding `14px 18px`, Space-between):
    + Trái: `"Tuần 2: Danh sách liên kết, Ngăn xếp & Hàng đợi [CLO1]"` + `"Hoàn thành 09/11/2026"`.
    + Phải: Badge `"✓ Đạt Mastery Test: 80%"` (`#F0FDF4` / `#15803D`).
* **STEP 3 — TUẦN 3 ĐANG HỌC (`46:334`, `height=262px`):**
  - Node tròn `28x28px` (`46:406`): Nền đen than chì `#18181B`, chữ trắng `"●"`, đường nối nét đứt xuống Tuần 4 (`46:421`).
  - Card Tuần 3 (`46:377`, `880 x 242 px`, nền `#FFFFFF`, viền dày `2px solid #18181B`, bo góc `8px`, Padding `20px`, shadow `0 4px 12px rgba(0,0,0,0.06)`):
    + Hàng đầu (Space-between): Badge `"TUẦN HIỆN TẠI (ĐANG HỌC) • CLO2"` (Nền `#18181B`, chữ trắng `11px` Bold, bo góc `4px`) + `"Hạn hoàn thành: 23:59 Chủ Nhật (17/11)"` (`12px` Medium `#B45309`).
    + Tiêu đề tuần: `"Tuần 3: Cây nhị phân tìm kiếm (BST) & Cây cân bằng AVL"` (`16px` Bold `#1C1917`).
    + Danh sách Nhiệm vụ học tập (Có nút bấm mở thẳng trình đọc PDF tại trang chỉ định `Modal M0` và mở khay Trợ giảng AI `Drawer D1`):
      1. `"☑ Nhiệm vụ 1: Đọc Slide bài giảng: Slide_Chuong4_BST.pdf (Trang 12–28)"` + Nút nhỏ `[Mở đọc Trang 12 →]` (`h-6 px-2 border border-[#D6D3D1] rounded text-[11px]`).
      2. `"☑ Nhiệm vụ 2: Hỏi Trợ giảng AI: 2 câu hỏi làm rõ thao tác xoay cây"` + Nút nhỏ `[Mở Trợ giảng AI theo ngữ cảnh Tuần 3 →]`.
    + **Hộp Cổng Kiểm chứng Năng lực (`GATEWAY TEST`, nền `#FAFAF9`, viền `1px solid #18181B`, bo góc `6px`, Padding `14px 18px`, margin-top `14px`, Space-between):**
      * Trái: `"Bài kiểm chứng năng lực (Mastery Test Tuần 3)"` (`13px` Bold `#1C1917`) + `"10 câu trắc nghiệm • 15 phút • Điều kiện vượt qua: Đạt ≥ 70% (7/10 câu)"` (`12px` `#57534E`).
      * Phải: Nút Primary `"Bắt đầu kiểm chứng năng lực →"` (`h-9 / 36px`, nền `#18181B`, chữ trắng `12px` SemiBold, bo góc `6px`).
* **STEP 4 — TUẦN 4 ĐANG KHÓA (`46:335`, `height=64px`):**
  - Node tròn `28x28px` (`46:415`): Nền `#F5F5F4`, viền `1px #E7E5E4`, icon ổ khóa `#78716C`.
  - Card Tuần 4 (`46:408`, `880 x 50 px`, nền `#FAFAF9`, viền nét đứt `1px dashed #D6D3D1`, bo góc `6px`, Padding `14px 18px`, Space-between, opacity `70%`):
    + Trái: `"Tuần 4: Bảng băm (Hash Table) & Thuật toán xử lý đụng độ"` (`13px` `#78716C`).
    + Phải: `"🔒 Khóa: Yêu cầu hoàn thành Mastery Test Tuần 3 (≥ 70% - BR-32)"` (`11px` `#78716C`).

5. FIGMA COMPONENT SET & TRẠNG THÁI
* `State=Init-Form (SCR-LP-01)`: Card `960px` tại `x=240` hiển thị biểu mẫu chọn `Điểm mục tiêu (8.5/10)`, `Thời lượng (8 tuần)`, `Quỹ giờ học (6h/tuần)`, hộp cảnh báo tính khả thi (`SCR-LP-01-M1` nền `#FFFBEB` chữ `#B45309`) và trạng thái chặn `E-LP-01` khi chưa có bài kiểm tra đầu vào.
* `State=Roadmap-Stepper (SCR-LP-02)`: Khớp 1:1 Figma Frame `46:328` như mô tả trên.
* `State=Remediation-Mode (<70%)`: Khi sinh viên thi Mastery Test đạt `< 70%`, Thẻ Tuần 3 hiển thị hộp `"Học liệu cần đọc lại: Slide_Chuong4_BST.pdf [Trang 18–24]"` nền `#FFFBEB` viền `#FDE68A`.

6. KIỂM ĐỊNH THIẾT KẾ (IMPECCABLE CRAFT FLOOR CHECKLIST)
- [x] Khớp 1:1 tới từng tọa độ với Figma Frame `46:328` và `scr-lp-02.html`.
- [x] Giữ nguyên 100% bảng màu Warm Obsidian & Alabaster (#18181B / #FAFAF9 / #FFFFFF / #15803D / #B45309).
```

---

## MÀN 7.2: `SCR-LP-03` & `SCR-LP-04` — BÀI KIỂM CHỨNG NĂNG LỰC (MASTERY TEST ≥ 70%) & GIÁM SÁT TIẾN ĐỘ LỚP (BASE FIGMA NODE `46:422` & `53:506`)

```text
FIGMA DESIGN PROMPT: WARM OBSIDIAN & ALABASTER EDITION (HUST GR2 — SCR-LP-03 & SCR-LP-04)

1. ART DIRECTION & PALETTE PHILOSOPHY
Palette Theme: WARM OBSIDIAN & ALABASTER (Đen Than Chì & Giấy Ngà Ấm)
Screen Code:
* `SCR-LP-03` — Bài Kiểm Chứng Năng Lực Mở Khóa Tuần Tiếp Theo (Base Figma Frame `46:422` `SCR-LP-03 — Mastery Verification Test`, `1440 x 960 px` & `scr-lp-03.html`)
* `SCR-LP-04` — Bảng Giám Sát Tiến Độ Lộ Trình & Điểm Nghẽn Lớp Học Góc Nhìn Giảng Viên (Kế thừa trực tiếp khung `1376px` của Base Figma Frame `53:506`)
Kích thước Frame: Desktop `1440 x 960 px`.

2. COLOR PALETTE: OBSIDIAN & WARM STONE (WCAG 2.2 AAA / AA Compliant)
* Giữ nguyên 100% bảng màu Warm Obsidian & Alabaster của `46:422` và `scr-lp-03.html`:
  - Primary Action / Answered Palette Dot / Selected Radio Row Border (`2px`): `#18181B`
  - Page Global Background: `#FAFAF9`, Card Surface: `#FFFFFF`
  - Countdown Timer Pill (`46:432`): Background `#FEFCE8` / `#FFFBEB`, Border `#FEF08A` / `#FDE68A`, Text `#854D0E` / `#B45309`
  - Selected Option Row (`46:474`): Background `#F5F5F4`, Border `2px solid #18181B`, Text `#1C1917` SemiBold
  - Unanswered Palette Dot: Background `#F5F5F4`, Border `1px solid #E7E5E4`, Text `#78716C`
  - Passing Threshold Label (`≥ 7/10 câu (70%)`): Text `#15803D`.

3. TYPOGRAPHY MATRIX (Inter & Monospace — Bookish Precision)
* Test Bar Title (`46:431`): Inter Bold 13px / Line-height 20px (#1C1917).
* Countdown Timer (`09:24`): Monospace Bold 13px (#854D0E / #B45309).
* Question Stem (`46:466`): Inter Medium 15px / Line-height 24px (#1C1917).
* Option Row Text: Inter Regular/SemiBold 13px / Line-height 20px (#1C1917).

4. BỐ CỤC CHI TIẾT (DESKTOP 1440 x 960 px — KHỚP 1:1 BASE FIGMA NODE `46:422` & `scr-lp-03.html`)
KHU VỰC 1: TEST BAR & COUNTDOWN (`46:423`, `1440 x 56 px`, nền `#FFFFFF`, viền dưới `1px #E7E5E4`, Padding ngang `32px`, Space-between)
* Trái (`46:427`, Gap `14px`): Nút `"← Thoát về Lộ trình"` (`138 x 32 px`, nền `#FFFFFF`, viền `#E7E5E4`, bo góc `6px`, chữ `12px`) + Vạch dọc `1x16px` + Tiêu đề `"Mastery Test Tuần 3: Cây BST & AVL"` (`13px` Bold `#1C1917`).
* Giữa / Phải (`46:432` & `46:438`, Gap `12px`):
  - Hộp đếm ngược (`46:432`, nền `#FFFBEB`, viền `1px #FDE68A`, bo góc `6px`, Padding `5px 12px`, Gap `6px`): `"⏱ Thời gian còn lại:"` (`12px` `#B45309`) + `"09:24"` (`13px` Monospace Bold `#B45309`).
  - Nút Primary (`46:438`): `"Nộp bài kiểm chứng"` (`148 x 36 px`, nền `#18181B`, chữ trắng `12px` SemiBold, bo góc `6px`).

KHU VỰC 2: QUESTION PROGRESS & NAVIGATION BAR (`46:424`, `x=240, y=76, width=960, height=56`, Card `#FFFFFF`, viền `1px #E7E5E4`, bo góc `8px`, Padding `14px 20px`, Space-between)
* Trái (`46:440`): `"Tiến độ: 5/10 câu đã chọn"` (`12px` SemiBold `#1C1917`).
* Giữa (`46:441` `Question navigator • 1 to 10`, `352 x 28 px`, Gap `8px` giữa 10 hình tròn `28x28px` / `30x30px`):
  - Câu `1`, `2`, `3`, `4` (`Answered`): Hình tròn nền đen `#18181B`, chữ trắng `12px` SemiBold.
  - Câu `5` (`Current`): Hình tròn nền `#FFFFFF`, viền dày `2px solid #18181B`, chữ `#18181B` `12px` Bold.
  - Câu `6`, `7`, `8`, `9`, `10` (`Unanswered`): Hình tròn nền `#F5F5F4`, viền `1px #E7E5E4`, chữ `#78716C` `12px` SemiBold.
* Phải (`46:462`): `"Chuẩn đạt: ≥ 7/10 câu (70%)"` (`11px` SemiBold `#15803D`).

KHU VỰC 3: QUESTION 5 CARD (`46:425`, `x=240, y=148, width=960, height=382`, Card `#FFFFFF`, viền `1px #E7E5E4`, bo góc `8px`, Padding `32px`, shadow `0 1px 3px rgba(0,0,0,0.04)`)
* Badge số thứ tự câu (`46:464`, `91 x 20 px`, nền `#F5F5F4`, bo góc `4px`, Padding `2px 8px`): `"CÂU HỎI 5 / 10"` (`11px` Bold `#57534E`).
* Nội dung câu hỏi (`46:466`, `width=894`, margin-top `12px`, margin-bottom `20px`):
  *"Trong cây AVL, tại một nút bất kỳ, nếu hiệu số chiều cao giữa cây con trái và cây con phải (Balance Factor) là +2 và cây con trái có Balance Factor là -1, thì đây là trường hợp mất cân bằng loại nào và cần xử lý bằng phép xoay nào?"* (`15px` Medium `#1C1917`, Line-height `24px`).
* Danh sách 4 Phương án Trả lời (`46:467`, `width=894`, Gap `10px`):
  - `Option A` (`46:468`, `894 x 46 px`, nền `#FFFFFF`, viền `1px #E7E5E4`, bo góc `6px`, Padding `12px 16px`): Radio chưa chọn + `"A. Lệch Trái - Trái (LL): Xoay đơn sang phải tại nút gốc."` (`13px` `#1C1917`).
  - `Option B` (`46:471`, `894 x 46 px`, nền `#FFFFFF`, viền `1px #E7E5E4`, bo góc `6px`, Padding `12px 16px`): Radio chưa chọn + `"B. Lệch Phải - Phải (RR): Xoay đơn sang trái tại nút gốc."`
  - **`Option C • Selected` (`46:474`, `894 x 48 px`, nền `#F5F5F4`, viền dày `2px solid #18181B`, bo góc `6px`, Padding `12px 16px`):** Radio đang tích đen `#18181B` + `"C. Lệch Trái - Phải (LR): Xoay kép (xoay trái tại nút con trái, sau đó xoay phải tại nút gốc)."` (`13px` SemiBold `#1C1917`).
  - `Option D` (`46:478`, `894 x 46 px`, nền `#FFFFFF`, viền `1px #E7E5E4`, bo góc `6px`, Padding `12px 16px`): Radio chưa chọn + `"D. Lệch Phải - Trái (RL): Xoay kép (xoay phải tại nút con phải, sau đó xoay trái tại nút gốc)."`

KHU VỰC 4: QUESTION NAVIGATION CONTROLS (`46:426`, `x=240, y=546, width=960, height=40`, Space-between)
* Trái (`46:481`): Nút Secondary `"← Câu trước"` (`112 x 40 px`, nền `#FFFFFF`, viền `#E7E5E4`, bo góc `6px`, chữ `13px`).
* Phải (`46:483`, Gap `10px`):
  - Nút Secondary (`46:484`): `"Đánh dấu xem lại"` (`162 x 40 px`, nền `#FFFFFF`, viền `#E7E5E4`, bo góc `6px`, chữ `13px`).
  - Nút Primary (`46:486`): `"Câu tiếp theo →"` (`140 x 40 px`, nền `#18181B`, chữ trắng `13px` SemiBold, bo góc `6px`).

5. FIGMA COMPONENT SET & TRẠNG THÁI (MODALS & FALLBACKS)
* `State=Modal-Mastery-Result-2Branches (SCR-LP-03-M1)`:
  - **Nhánh Đạt (`≥ 70%`, vd `8/10 câu - 80%`):** Hộp thông báo `#F0FDF4` viền `#BBF7D0` chữ `#15803D`, mở khóa ngay Tuần 4 và tự động gỡ cờ đỏ `"Cần trợ giúp"` trên bảng giảng viên.
  - **Nhánh Chưa đạt (`< 70%`, vd `6/10 câu - 60%`):** Hộp thông báo `#FEF2F2` viền `#FECACA` chữ `#B91C1C`, chỉ định chính xác trang PDF cần đọc lại (`Slide_Chuong4_BST.pdf [Trang 18–24]`). Khi trượt liên tiếp lần thứ 3 (`BR-34`), hiện hộp thông điệp khích lệ nền `#FFFBEB` chữ `#B45309` thông báo đã kết nối Giảng viên phụ trách hỗ trợ.
* `State=Insufficient-Questions-Fallback (E-LP-05)`: Khi chủ đề tuần có `< 5 câu hỏi` trong ngân hàng, hiển thị khung dự phòng nền `#FFFBEB` viền `#FDE68A` cho phép sinh viên bấm `"✓ Xác nhận đã đọc và nắm vững tài liệu"` để mở khóa tuần tiếp theo mà không bị kẹt lộ trình.
* `State=Class-Monitoring-Dashboard (SCR-LP-04 — Kế thừa khung 1376px của Figma Frame 53:506)`: Bảng giám sát tiến độ lộ trình lớp học ở chế độ chỉ đọc (Read-only) cho Giảng viên, gồm 4 thẻ KPI (`1376 x 108 px`), biểu đồ tỷ lệ trượt theo Chương/CLO và danh sách sinh viên ưu tiên ghim các sinh viên có cờ đỏ `"Cần trợ giúp (Trượt ≥ 3 lần - BR-34)"` lên đầu bảng kèm khay trượt `SCR-LP-04-D1` xem chi tiết lộ trình của sinh viên đó.

6. KIỂM ĐỊNH THIẾT KẾ (IMPECCABLE CRAFT FLOOR CHECKLIST)
- [x] Khớp 1:1 tới từng pixel với Figma Frame `46:422` (`SCR-LP-03`), `53:506` (`SCR-TR-04`/`SCR-LP-04`) và `scr-lp-03.html`.
- [x] Giữ nguyên 100% bảng màu Warm Obsidian & Alabaster (#18181B / #FAFAF9 / #FFFFFF / #F5F5F4 / #FFFBEB / #F0FDF4).
```
