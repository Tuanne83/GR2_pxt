---
title: "User Flow Tổng Thể — Nền tảng Học tập Trực tuyến Tích hợp AI (6 Phân hệ • 46 Chức năng)"
feature: "project-overview"
type: "user-flow"
version: "2.0"
status: "approved"
created: "2026-11-09"
updated: "2026-11-28"
author: "@pxt"
sources:
  - "docs/auth/srs/MD.AUTH.md (4 FCs: DNH, DMK, CPT, QLT)"
  - "docs/lms-core/srs/MD.LMSC.md (8 FCs: DMH, MLH, GDS, KGL, CHH, DMC, CDR, TLH)"
  - "docs/ai-tutor-rag/srs/MD.TGAR.md (7 FCs: KTT, QLP, HDS, TDP, DGP, TKV, GHM)"
  - "docs/ai-quiz-generation/srs/MD.QLTN.md (10 FCs: TBG, TTD, DUY, LNH, TKN, SCH, TBK, XBN, LAM, KQ)"
  - "docs/ai-essay-grading/srs/MD.CBTL.md (9 FCs: TDB, LNB, CTD, QLC, DCD, KGC, CBD, XPK, GPK)"
  - "docs/ai-learning-path/srs/MD.LTHT.md (8 FCs: TMT, TDT, HTG, KCN, DGK, TCB, TLL, GSL)"
  - "docs/_shared/sprint-roadmap2.md"
related_flows:
  - "docs/ai-tutor-rag/srs/ai-tutor-rag-userflow.md"
  - "docs/ai-quiz-generation/srs/ai-quiz-generation-userflow.md"
  - "docs/ai-essay-grading/srs/ai-essay-grading-userflow.md"
  - "docs/ai-learning-path/srs/ai-learning-path-userflow.md"
---

# User Flow Tổng Thể — Nền tảng Học tập Trực tuyến Tích hợp AI (LMS AI)

> **Phạm vi tài liệu (Version 2.0 — Chuẩn hóa theo 6 `MD.*.md` & 46 `FC.*.*.md`):**
> Tài liệu này là **bản thiết kế luồng điều hướng người dùng tổng thể (End-to-End Master User Flow)** của toàn bộ hệ thống LMS tích hợp AI theo kiến trúc Microservice, bao phủ **100% (6/6) phân hệ** và **100% (46/46) chức năng nghiệp vụ**, toàn bộ **25 màn hình chính (`SCR-*`)**, **38 Hộp thoại Xác thực / Xác nhận / Cảnh báo (`-M*`) & Ngăn kéo (`-D*`)**, và **47 mã ngoại lệ (`E-AU-01..08`, `E-LM-01..15`, `E-TR-01..05`, `E-QG-01..08`, `E-EG-01..06`, `E-LP-01..05`)**.
>
> **Quy ước hiển thị trên Giao diện (UI) & Thiết kế Figma:**
> - **🟢 Đã phát triển (28 FCs — Trọng tâm GR2):** Đã có đầy đủ giao diện và xử lý nghiệp vụ Backend thực tế.
> - **🚧 UI Placeholder `"Đang phát triển"` (18 FCs — Mở rộng GR3):** Vẫn được thiết kế đầy đủ nút bấm, tab, thẻ lối vào và bố cục màn hình trên Figma/Frontend để hoàn chỉnh bức tranh sản phẩm; khi người dùng nhấp vào nút/tab chưa nối Backend, giao diện hiển thị Toast / Popover / Khung trạng thái: *"🚧 Tính năng [Tên chức năng] đang được phát triển trong giai đoạn tiếp theo."*

---

## 1. Kiến trúc Điều hướng Tổng quan & Ánh xạ 8 Tab Không gian Lớp học (`SCR-03`)

Toàn bộ trải nghiệm của **Giảng viên** và **Sinh viên** hội tụ tại **Không gian Lớp học phần (`SCR-03` — `/classes/:classId`)** gồm **8 Tab chức năng**, được kiểm soát bởi quyền thành viên lớp (`E-LM-07`), trạng thái vòng đời lớp (*Đang mở* vs *Đã lưu trữ* Read-only `FC.LMSC.MLH.TD.02`) và giao của **2 tầng Cờ tính năng AI** (Cờ toàn cục trên `SCR-AD-03` $\cap$ Cờ cấp lớp trên `SCR-AD-02-M1`; khi tắt hiển thị huy hiệu *"Tạm ngưng / Bảo trì"* `E-LM-09` thay vì ẩn tab):

| Thứ tự Tab trên `SCR-03` | Mã Tab / Slug | Tên hiển thị trên UI | Phân hệ & Mã FC phục vụ | Màn hình đích ánh xạ (Giảng viên / Sinh viên) |
| :--- | :--- | :--- | :--- | :--- |
| **Tab 1** | `tong-quan` (`SCR-03-T1`) | **Tổng quan & Thành viên** | `MD.LMSC` (`FC.LMSC.KGL`) | Hiển thị thông tin lớp, lịch học, giảng viên, trạng thái 4 công cụ AI & danh sách thành viên ngay tại `SCR-03`. |
| **Tab 2** | `tai-lieu` (`SCR-03-T2`) | **Tài liệu học phần** | `MD.LMSC` (`FC.LMSC.DMC`, `FC.LMSC.TLH`) | Quản lý Danh mục Chương/Chủ đề cấp Môn học ($\le 50$ chương) & Kho Tài liệu lớp ($\le 50$ MB, tự kiểm tra Text Layer & đẩy sang RAG). |
| **Tab 3** | `chuan-dau-ra` (`SCR-03-T3`) | **Chuẩn đầu ra môn học** | `MD.LMSC` (`FC.LMSC.CDR`) | Tải đề cương `.pdf/.docx` $\rightarrow$ AI bóc tách ngầm **3 bảng** (CLO song ngữ, Ánh xạ Chương-CLO, Ma trận đánh giá 100%) & Duyệt/Sửa thủ công ($\le 20$ CLO). |
| **Tab 4** | `tro-giang` | **Trợ giảng AI** | `MD.TGAR` (7 FCs) | • **Sinh viên:** `SCR-TR-01` (Chat đa phiên), `SCR-TR-02` (Đối chiếu PDF 2 cột), `SCR-TR-01-FB` (`🚧 DGP`).<br/>• **Giảng viên:** `SCR-TR-03` (Kho tri thức PDF), `SCR-TR-04` (`🚧 TKV & GHM`). |
| **Tab 5** | `de-trac-nghiem` | **Đề trắc nghiệm** | `MD.QLTN` (10 FCs) | • **Giảng viên:** `SCR-QG-03` (Ngân hàng đề), `SCR-QG-01` (Cấu hình sinh AI), `SCR-QG-01-D1` (Tiến độ ngầm), `SCR-QG-02` (Duyệt khóa 15p), `SCR-QG-04` (Lập & Xuất bản đề).<br/>• **Sinh viên:** `SCR-QG-05A` (Làm bài tính giờ), `SCR-QG-05B` (Xem kết quả). |
| **Tab 6** | `bai-tu-luan` | **Bài tự luận** | `MD.CBTL` (9 FCs) | • **Giảng viên:** `SCR-EG-01` (Tạo đề & Barem 10.0), `SCR-EG-03` (Tiến độ chấm 10 trạng thái), `SCR-EG-04` (Chấm 2 cột & `🚧 Phúc khảo`).<br/>• **Sinh viên:** `SCR-EG-02` (Làm bài auto-save 30s & Nộp 2 bước), `SCR-EG-05` (Xem điểm & bằng chứng), `SCR-EG-06` (`🚧 Gửi phúc khảo`). |
| **Tab 7** | `lo-trinh` | **Lộ trình học tập** | `MD.LTHT` (7 FCs SV) | • **Sinh viên:** `SCR-LP-01` (Thiết lập mục tiêu), `SCR-LP-02` (Timeline tuần & `🚧 Tái cân bằng`), `SCR-LP-02-D1` (`🚧 Drawer Trợ giảng`), `SCR-LP-03` (Mastery Test $\ge 70\%$), `SCR-LP-05` (`🚧 Lịch sử v1, v2`). |
| **Tab 8** | `bao-cao` | **Báo cáo & Giám sát** | `MD.LTHT` (`FC.LTHT.GSL`) | • **Giảng viên:** `SCR-LP-04` (`🚧 Giám sát lộ trình lớp học, Heatmap chủ đề yếu, Bảng làm chủ CLO & Cờ đỏ Cần trợ giúp`). |

---

## 2. Danh mục Đầy đủ Màn hình Chính (`SCR-*`) & 38 Modal/Drawer (`-M*`, `-D*`)

### 2.1. Phân hệ Xác thực (`MD.AUTH` — 4 FCs) & Quản trị Học vụ - Không gian Lớp học (`MD.LMSC` — 8 FCs)

| Mã định danh | Tên Màn hình / Hộp thoại Xác thực / Xác nhận | Loại UI | Vai trò | Mã FC ánh xạ | Trạng thái |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`SCR-01`** | Đăng nhập Hệ thống (Email trường hoặc Mã định danh `MSSV`/`MGV`/`ADMIN` + Mật khẩu) | Screen | Tất cả | `FC.AUTH.DNH` | 🟢 Đã phát triển |
| **`SCR-01-M0`** | Modal Hướng dẫn Quên mật khẩu (Liên hệ Quản trị viên cấp lại mật khẩu tạm thời) | Info Modal | Tất cả | `FC.AUTH.DNH.TD.03` | 🟢 Đã phát triển |
| **`SCR-01-M1`** | Modal / Cổng **Xác thực & Đổi mật khẩu bắt buộc lần đầu** kích hoạt tài khoản (`pending_activation` $\rightarrow$ `active`, chặn bypass URL `NL.03`, `9–64` ký tự không khoảng trắng) | Auth Gate Modal | Tất cả | `FC.AUTH.DMK` | 🟢 Đã phát triển |
| **`SCR-00-M1`** | Dropdown `UserMenu` (Hồ sơ, Vai trò, Khoa/Viện, Đăng xuất) & Modal **Xác thực mật khẩu hiện tại để Đổi mật khẩu định kỳ** (Thu hồi phiên thiết bị khác, giữ phiên hiện tại `BR.DMK.03`) | Dropdown & Auth Modal | Tất cả | `FC.AUTH.DMK.TD.01`, `FC.AUTH.DNH` | 🟢 Đã phát triển |
| **`SCR-AD-01`** | Quản lý Tài khoản Người dùng (4 thẻ KPI, tìm kiếm, lọc theo Vai trò / Khoa / Trạng thái) | Screen | Quản trị viên | `FC.AUTH.QLT` | 🟢 Đã phát triển |
| **`SCR-AD-01-M1`** | Modal **Xác nhận Đặt lại mật khẩu tạm thời** (Đưa tài khoản về `pending_activation` TTL 30 ngày & thu hồi mọi phiên đăng nhập tức thì) | Confirm & Result Modal | Quản trị viên | `FC.AUTH.QLT.CB.05` | 🟢 Đã phát triển |
| **`SCR-AD-01-M2`** | Modal Cấp phát tài khoản đơn lẻ (Sinh mật khẩu tạm 12 ký tự, sao chép, tùy chọn gửi thông báo chào mừng) | Form Modal | Quản trị viên | `FC.AUTH.CPT` | 🟢 Đã phát triển |
| **`SCR-AD-01-M3`** | Modal Nhập danh sách tài khoản hàng loạt qua Excel/CSV ($\le 10$ MB, $1–500$ dòng, bảng xem trước dòng hợp lệ/lỗi, **Xác nhận tạo nguyên tử** & Tải file mật khẩu 1 lần) | Preview & Confirm Modal | Quản trị viên | `FC.AUTH.CPT.TD.01` | 🟢 Đã phát triển |
| **`SCR-AD-01-M4`** | Modal **Xác nhận Khóa / Mở khóa tài khoản** (Kiểm tra chặn tự khóa chính mình & chặn khóa GV đang phụ trách lớp mở `E-AU-07`) | Confirm Modal | Quản trị viên | `FC.AUTH.QLT.TD.01..02` | 🟢 Đã phát triển |
| **`SCR-AD-01-M5`** | Modal Chỉnh sửa thông tin cơ bản của tài khoản (Họ và tên, Khoa/Viện trực thuộc) | Form Modal | Quản trị viên | `FC.AUTH.QLT.TD.03` | 🟢 Đã phát triển |
| **`SCR-AD-02`** | Quản trị Học vụ: 4 Sub-tabs (Khoa/Viện, Học kỳ, Học phần gốc `1–10` tín chỉ, Lớp học phần) | Screen | Quản trị viên | `FC.LMSC.DMH`, `FC.LMSC.MLH` | 🟢 Đã phát triển |
| **`SCR-AD-02-M0`** | Modal Thêm/Sửa Khoa-Viện, Học kỳ (**Xác nhận chuyển học kỳ hiện hành `isCurrent` nguyên tử**), Học phần gốc & **Modal Xác nhận Xóa danh mục** (Chặn xóa nếu đã có dữ liệu `E-LM-03`) | Form & Confirm Modal | Quản trị viên | `FC.LMSC.DMH` | 🟢 Đã phát triển |
| **`SCR-AD-02-M1`** | Modal Mở mới / Cập nhật Lớp học phần (Sĩ số `1–300`, phân công 01 GV, bật/tắt 4 cờ AI cấp lớp) & **Xác nhận Bàn giao Giảng viên giữa kỳ** (Chuyển quyền & giải phóng khóa 15p `TD.01`) | Form & Confirm Modal | Quản trị viên | `FC.LMSC.MLH` | 🟢 Đã phát triển |
| **`SCR-AD-02-M2`** | Modal Ghi danh Sinh viên vào lớp (Nhập Excel/CSV $\le 5$ MB khử trùng MSSV, kiểm tra trần sĩ số nguyên tử `E-LM-06`, khôi phục SV `withdrawn` $\rightarrow$ `studying` & Tìm thêm lẻ 1 SV `TD.01`) | Preview & Form Modal | Quản trị viên | `FC.LMSC.GDS` | 🟢 Đã phát triển |
| **`SCR-AD-02-M3`** | Modal **Xác nhận Kết thúc & Lưu trữ Lớp học phần** (Cảnh báo đóng băng toàn bộ hoạt động học vụ sang chế độ Chỉ xem `TD.02`) | Confirm Modal | Quản trị viên | `FC.LMSC.MLH.TD.02` | 🟢 Đã phát triển |
| **`SCR-AD-02-M4`** | Modal **Xác nhận Rút tên / Hủy ghi danh Sinh viên khỏi lớp** (Tự động xóa cứng nếu chưa có dữ liệu học tập, hoặc chuyển sang `withdrawn` bảo toàn điểm nếu đã có bài làm `TD.02`) | Confirm Modal | Quản trị viên | `FC.LMSC.GDS.TD.02` | 🟢 Đã phát triển |
| **`SCR-AD-03`** | Cấu hình Tham số Hệ thống (4 Thẻ Telemetry, 4 Cờ AI toàn cục `ALL`/Danh sách lớp, 4 Hạn mức hệ thống, Kiểm tra sức khỏe 9 nút hạ tầng `TD.01`, Nhật ký kiểm toán `TD.03`) | Screen | Quản trị viên | `FC.LMSC.CHH` | 🟢 Đã phát triển |
| **`SCR-AD-03-M1`** | Modal **Xác nhận Lưu nguyên tử Cấu hình Hệ thống & Cờ AI toàn cục** | Confirm Modal | Quản trị viên | `FC.LMSC.CHH.CB.05` | 🟢 Đã phát triển |
| **`SCR-02`** | Bảng điều khiển Lớp học của tôi (Lọc học kỳ, tìm kiếm, thẻ lớp kèm badge AI, Dropdown Chuông thông báo `NotificationBell` `TD.02`) | Screen & Popover | Giảng viên, Sinh viên | `FC.LMSC.KGL` | 🟢 Đã phát triển |
| **`SCR-03`** | Không gian Lớp học phần (`/classes/:classId` — 8 Tabs, kiểm tra thành viên `E-LM-07`, giao 2 tầng cờ AI `E-LM-09`, Tab 1 Tổng quan & Thành viên) | Screen (8 Tabs) | Giảng viên, Sinh viên | `FC.LMSC.KGL` | 🟢 Đã phát triển |
| **`SCR-03-T2-M1`** | Modal Thêm / Sửa Chương-Chủ đề cấp Môn học ($\le 50$ chương) & **Modal Xác nhận Ẩn / Xóa Chương** (Gợi ý chuyển sang *Ẩn* nếu chương đã có tài liệu/câu hỏi `E-LM-03`) | Form & Confirm Modal | Giảng viên | `FC.LMSC.DMC` | 🟢 Đã phát triển |
| **`SCR-03-T2-M2`** | Modal Tải lên Tài liệu học phần mới ($\le 50$ MB) / Thay thế phiên bản mới (kích hoạt gợi ý tái cân bằng lộ trình) / Sửa thông tin & Gắn chương | Form Modal | Giảng viên | `FC.LMSC.TLH` | 🟢 Đã phát triển |
| **`SCR-03-T2-M3`** | Modal **Xác nhận Gỡ tài liệu 2 bước có cảnh báo phạm vi ảnh hưởng** (Hiển thị rõ số câu hỏi trắc nghiệm, số tuần lộ trình, số đoạn chỉ mục RAG đang tham chiếu trước khi gỡ `TD.04`) | 2-Step Confirm Modal | Giảng viên | `FC.LMSC.TLH.TD.04` | 🟢 Đã phát triển |
| **`SCR-03-T3-M1`** | Modal Tải đề cương môn học (`.pdf/.docx` $\le 20$ MB `E-LM-13`) & **Hộp thoại Cổng giải quyết Chương lệch tên (`NL.07`)** (Chọn *Ghép vào chương đã có* / *Tạo chương mới* / *Bỏ qua*) | Upload & Gate Modal | Giảng viên | `FC.LMSC.CDR.NL.07` | 🟢 Đã phát triển |
| **`SCR-03-T3-M2`** | Modal **Xác nhận Phê duyệt 3 bảng Chuẩn đầu ra (CLO)** sang trạng thái `Đang dùng` (Kiểm tra tổng trọng số ma trận đánh giá = `100%` `E-LM-14`) | Confirm Modal | Giảng viên | `FC.LMSC.CDR.CB.07` | 🟢 Đã phát triển |
| **`SCR-03-T3-M3`** | Modal Thêm / Sửa thủ công Chuẩn đầu ra ($\le 20$ CLO/môn) & **Modal Xác nhận Ẩn / Xóa CLO** (CLO đã gắn câu hỏi/barem chỉ cho phép *Ẩn* `E-LM-03`) | Form & Confirm Modal | Giảng viên | `FC.LMSC.CDR.TD.01..06` | 🟢 Đã phát triển |

---

### 2.2. Phân hệ Trợ giảng ảo Hỏi đáp Học liệu (`MD.TGAR` — 7 FCs)

| Mã định danh | Tên Màn hình / Hộp thoại Xác nhận / Thành phần | Loại UI | Vai trò | Mã FC ánh xạ | Trạng thái |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`SCR-TR-01`** | Không gian Trợ giảng ảo Đa phiên: Sidebar phiên theo chủ đề (nhớ 5 lượt/phiên, đổi tên inline `1–100` ký tự, chống trùng phiên rỗng) + Luồng hội thoại SSE Streaming (`5–1.000` ký tự, hạn mức `50` câu/môn/ngày, cổng chặn ảo giác 2 tầng `BR-04`, huy hiệu `[Giải thích lý thuyết]` / `[Gợi ý tư duy Socratic]` / `[GV phê duyệt]`) | Screen | Sinh viên | `FC.TGAR.QLP`, `FC.TGAR.HDS` | 🟢 Đã phát triển |
| **`SCR-TR-01-M1`** | Modal **Xác nhận Xóa mềm & Ẩn danh cuộc trò chuyện** (*"Bạn có chắc chắn muốn xóa cuộc trò chuyện '{Tên phiên}' khỏi danh sách cá nhân không? Thao tác này không thể hoàn tác."* `AC.09`) | Confirm Modal | Sinh viên | `FC.TGAR.QLP.TD.03` | 🟢 Đã phát triển |
| **`SCR-TR-01-FB`** | Cụm nút Đánh giá câu trả lời (`👍 Hữu ích` / `👎 Chưa hữu ích` + Popover chọn 3 thẻ lý do `Trích dẫn sai trang`, `Giải thích khó hiểu`, `Thông tin chưa đủ` + góp ý 200 ký tự) & `2–3` Thẻ câu hỏi gợi ý tiếp theo (`10–150` ký tự) | Inline & Popover | Sinh viên | `FC.TGAR.DGP` | 🚧 UI Placeholder `"Đang phát triển"` |
| **`SCR-TR-02`** | Không gian Đối chiếu Trích dẫn & Trình xem PDF 2 cột (50% Chat : 50% PDF Viewer nhảy tới trang `X` `< 1.5s`, tô sáng đoạn trích dẫn, Popover *Hỏi thêm về trang này* khi bôi chọn văn bản `TD.02`, Khung dự phòng bản chụp văn bản tĩnh khi PDF gốc đã xóa/thay thế `NL.01`) | Split View (50/50) | Sinh viên | `FC.TGAR.TDP` | 🟢 Đang hoàn thiện UI S4 |
| **`SCR-TR-03`** | Quản lý Kho tri thức Lớp học (Tải lên `.pdf` $\le 50$ MB có lớp văn bản UTF-8 $\ge 20$ ký tự/trang, cắt đoạn `300–500` từ gối đầu `50` từ gắn số trang, trạng thái *Đang tải lên $\rightarrow$ Đang xử lý $\rightarrow$ Đã sẵn sàng / Lỗi xử lý / Đã hủy*) | Sub-tab / Screen | Giảng viên | `FC.TGAR.KTT` | 🟢 Đã phát triển |
| **`SCR-TR-03-M1`** | Modal **Xác nhận Thay thế phiên bản tài liệu PDF mới** (Thông báo duy trì nguyên vẹn chỉ mục bản cũ phục vụ SV trong lúc chờ hoán đổi nguyên tử `TD.02`) | Upload & Confirm Modal | Giảng viên | `FC.TGAR.KTT.TD.02` | 🟢 Đã phát triển |
| **`SCR-TR-03-M2`** | Modal **Xác nhận Xóa tài liệu khỏi Kho tri thức** (Cảnh báo thu hồi chỉ mục tìm kiếm, tạm ngưng Pinned FAQ liên quan và tạm khóa cổng chat nếu lớp còn 0 tài liệu `TD.01`) | Confirm Modal | Giảng viên | `FC.TGAR.KTT.TD.01` | 🟢 Đã phát triển |
| **`SCR-TR-04`** | Bảng điều khiển Thống kê Chủ đề Thắc mắc Ẩn danh 100% (4 thẻ KPI, Top 5 chủ đề, Xu hướng ngày, Popover phân rã 3 lý do Chưa hữu ích `TD.01`) & Quản lý Câu trả lời chuẩn đã ghim (*Pinned FAQ* $\ge 0.80$) | Sub-tab / Screen | Giảng viên | `FC.TGAR.TKV`, `FC.TGAR.GHM` | 🚧 UI Placeholder `"Đang phát triển"` |
| **`SCR-TR-04-M1`** | Modal Biên soạn / Chỉnh sửa Câu trả lời chuẩn đã ghim (Câu hỏi mẫu `5–500` ký tự, trả lời chuẩn `10–5.000` ký tự, đính kèm PDF & số trang + bản chụp trang, cảnh báo trùng ngữ nghĩa $\ge 0.90$ `NL.02`) | Form & Warning Modal | Giảng viên | `FC.TGAR.GHM` | 🚧 UI Placeholder `"Đang phát triển"` |
| **`SCR-TR-04-M2`** | Modal **Xác nhận Gỡ ghim / Xóa vĩnh viễn Câu trả lời chuẩn** (`TD.02`) | Confirm Modal | Giảng viên | `FC.TGAR.GHM.TD.02` | 🚧 UI Placeholder `"Đang phát triển"` |

---

### 2.3. Phân hệ Sinh & Quản lý Câu hỏi Trắc nghiệm (`MD.QLTN` — 10 FCs)

| Mã định danh | Tên Màn hình / Hộp thoại Xác nhận / Ngăn kéo | Loại UI | Vai trò | Mã FC ánh xạ | Trạng thái |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`SCR-QG-01`** | Tải bài giảng ($\le 20$ MB) & Cấu hình sinh đề AI (Khoảng trang $\le 100$ trang `E-QG-03`, `1–50` câu, Tổng 3 mức Bloom = `100%` `E-QG-04`, Bảng phân bổ số câu theo CLO `BR-37`, giới hạn 20 lần/tài liệu) | Screen | Giảng viên | `FC.QLTN.TBG` | 🟢 Đã phát triển |
| **`SCR-QG-01-M1`** | Modal Chọn tài liệu có sẵn từ Kho tài liệu học phần của lớp (`TBG.TT.01`) | Picker Modal | Giảng viên | `FC.QLTN.TBG.TT.01` | 🟢 Đã phát triển |
| **`SCR-QG-01-D1`** | Ngăn kéo (Drawer) Theo dõi tiến độ sinh đề ngầm (*Đang xử lý $\rightarrow$ Chờ duyệt / Lỗi sinh đề* sau 3 lần retry, thông báo in-app, nút *Mở duyệt / Thử lại / Hủy*) | Right Drawer | Giảng viên | `FC.QLTN.TTD` | 🟢 Đã phát triển |
| **`SCR-QG-02`** | Trình duyệt & Chỉnh sửa Bộ câu hỏi (Khóa độc quyền 15 phút `E-QG-05`, sửa câu hỏi/4–6 đáp án/giải thích/Bloom/CLO + nhãn căn cứ gán chuẩn + 3 cảnh báo gắn chuẩn, đổi thứ tự, nhân bản, xóa, thêm câu thủ công, nút *Lưu bản nháp*) | Screen | Giảng viên | `FC.QLTN.DUY`, `FC.QLTN.LNH` | 🟢 Đã phát triển |
| **`SCR-QG-02-M1`** | Modal **So sánh & Xử lý câu hỏi trùng lặp ngữ nghĩa $\ge 90\%$ với Ngân hàng đề** (*Ghi đè câu cũ* / *Giữ cả hai* / *Xóa câu mới*) | Comparison Modal | Giảng viên | `FC.QLTN.DUY.TT.02` | 🟢 Đã phát triển |
| **`SCR-QG-02-M2`** | Modal **Cảnh báo sắp hết khóa chỉnh sửa 15 phút** (Khi đồng hồ còn `02:00`, cho phép bấm *+ Gia hạn thêm 15 phút* tối đa 3 lần liên tiếp; hết giờ tự động lưu nháp & về Read-only) | Timer Confirm Modal | Giảng viên | `FC.QLTN.DUY.NL.02..04` | 🟢 Đã phát triển |
| **`SCR-QG-02-M3`** | Modal **Xác nhận Thoát màn duyệt khi còn thay đổi chưa lưu** (Tự động lưu nháp toàn bộ thay đổi và giải phóng khóa 15p trước khi thoát `DUY.NL.05`) | Confirm Modal | Giảng viên | `FC.QLTN.DUY.NL.05` | 🟢 Đã phát triển |
| **`SCR-QG-02-M4`** | Modal / Khối **Xác nhận Gắn nhãn Chương/Chủ đề, Mục đích sử dụng (*Quiz tuần* / *Đề thi chính thức*) & Tóm tắt phân bổ CLO** trước khi lưu vào Ngân hàng Bộ môn (`E-QG-07`, `E-QG-08`) | Tagging & Confirm Modal | Giảng viên | `FC.QLTN.LNH` | 🟢 Đã phát triển |
| **`SCR-QG-03`** | Ngân hàng Câu hỏi dùng chung cấp Bộ môn (Lọc theo Chương, mức Bloom, Mục đích sử dụng, Chuẩn đầu ra CLO [kể cả *Chưa gắn chuẩn*]) | Screen | Giảng viên | `FC.QLTN.TKN` | 🟢 Đã phát triển |
| **`SCR-QG-03-D1`** | Ngăn kéo Xem chi tiết câu hỏi, nguồn trích dẫn & Timeline lịch sử phiên bản (`v1, v2...`) | Right Drawer | Giảng viên | `FC.QLTN.TKN.CB.05..06` | 🟢 Đã phát triển |
| **`SCR-QG-03-M1`** | Modal Sửa câu hỏi trong Ngân hàng (Chỉ người tạo được sửa `BR-19`; đổi nội dung/đáp án sinh version `v{n+1}`, chỉ đổi lời giải thích thì cập nhật tại chỗ `BR-21..23`) | Edit Modal | Giảng viên | `FC.QLTN.SCH` | 🚧 UI Placeholder `"Đang phát triển"` |
| **`SCR-QG-04`** | Thiết lập Bài kiểm tra cho lớp (Tên bài thi, Thời gian làm bài, Hạn nộp, Hạn đóng `>= Hạn nộp`, Bảng cơ cấu Chương/Bloom, Bảng độ phủ CLO & Bộ lọc bổ sung câu theo CLO) | Screen | Giảng viên | `FC.QLTN.TBK` | 🟢 Đã phát triển |
| **`SCR-QG-04-M1`** | Modal **Cảnh báo Đóng băng Snapshot & Xác nhận Xuất bản bài kiểm tra** (Sao chép câu hỏi + đáp án + mã CLO sang bản chụp riêng; cảnh báo nếu có CLO `0` câu với 2 nút *Vẫn xuất bản* / *Quay lại bổ sung câu*) | Confirm Modal | Giảng viên | `FC.QLTN.XBN` | 🟢 Đã phát triển |
| **`SCR-QG-04-M2`** | Modal **Xác nhận Đóng đề kiểm tra sớm hơn Hạn đóng** (Chặn làm bài mới và mở kết quả ngay cho cả lớp `XBN.TT.01`) | Confirm Modal | Giảng viên | `FC.QLTN.XBN.TT.01` | 🚧 UI Placeholder `"Đang phát triển"` |
| **`SCR-QG-04-M3`** | Modal **Sửa đáp án đúng trên Bản chụp (Snapshot) & Xác nhận Chấm lại toàn bộ bài đã nộp** (Không ảnh hưởng ngân hàng gốc `XBN.NL.02`) | Edit & Confirm Modal | Giảng viên | `FC.QLTN.XBN.NL.02` | 🚧 UI Placeholder `"Đang phát triển"` |
| **`SCR-QG-05A`** | Giao diện Làm bài Trắc nghiệm tính giờ (Đọc từ snapshot, đồng hồ đếm ngược không dừng khi mất mạng, bảng câu hỏi Palette, lưu đáp án liên tục, tự nộp khi về `00:00`) | Screen | Sinh viên | `FC.QLTN.LAM` | 🟢 Đã phát triển |
| **`SCR-QG-05A-M1`** | Modal **Xác nhận Nộp bài trắc nghiệm** của Sinh viên | Confirm Modal | Sinh viên | `FC.QLTN.LAM.CB.06` | 🟢 Đã phát triển |
| **`SCR-QG-05B`** | Giao diện Xem Kết quả & Lời giải thích (*Quiz tuần* mở ngay điểm + thống kê Bloom + đáp án + lời giải thích mới nhất; *Đề thi chính thức* giữ kín tới khi qua Hạn đóng hoặc GV đóng đề sớm) | Screen | Sinh viên | `FC.QLTN.KQ` | 🟢 Đã phát triển |

---

### 2.4. Phân hệ Chấm Bài Tự luận theo Barem Điểm (`MD.CBTL` — 9 FCs)

| Mã định danh | Tên Màn hình / Hộp thoại Xác nhận / Ngăn kéo | Loại UI | Vai trò | Mã FC ánh xạ | Trạng thái |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`SCR-EG-01`** | Thiết lập Đề bài Tự luận & Cấu hình Barem điểm (Hạn nộp, Hạn đóng `>= Hạn nộp`, hạn phúc khảo `1–30` ngày, công tắc OCR viết tay, nút *AI gợi ý tiêu chí barem*, bảng `1–10` tiêu chí `C1.1..` bước nhảy `0.1` tổng đúng `10.0` `E-EG-01`, gắn CLO từng tiêu chí + bảng độ phủ CLO `/10.0`, khóa barem khi có $\ge 1$ bài nộp) | Screen | Giảng viên | `FC.CBTL.TDB` | 🟢 Đã phát triển |
| **`SCR-EG-01-M1`** | Modal **Xác nhận trước khi AI gợi ý tiêu chí barem ghi đè** lên các tiêu chí giảng viên đã nhập tay trên bảng (`CB.05`) | Confirm Modal | Giảng viên | `FC.CBTL.TDB.CB.05` | 🟢 Đã phát triển |
| **`SCR-EG-02`** | Không gian Làm bài & Nộp bài Tự luận (Soạn văn bản $\le 50.000$ ký tự auto-save `30s` + Banner khôi phục/bỏ qua nháp `TD.01`, hoặc tải tệp $\le 20$ MB `E-EG-04`; nộp bài 2 bước) | Screen | Sinh viên | `FC.CBTL.LNB` | 🟢 Đã phát triển |
| **`SCR-EG-02-M1`** | Modal **Cảnh báo Ghi đè hoàn toàn bài nộp cũ** khi sinh viên bấm *Nộp lại bài* trước khi khóa (`Đồng ý ghi đè` / `Hủy` `TD.02`) | Confirm Modal | Sinh viên | `FC.CBTL.LNB.TD.02` | 🟢 Đã phát triển |
| **`SCR-EG-02-M2`** | Modal **Xác nhận Khóa bài vĩnh viễn để chuyển sang chấm điểm** khi sinh viên bấm *Xác nhận nộp để chấm* (`Đồng ý khóa bài` / `Hủy` `CB.07..08`) | Confirm Modal | Sinh viên | `FC.CBTL.LNB.CB.07` | 🟢 Đã phát triển |
| **`SCR-EG-03`** | Bảng điều khiển Tiến độ chấm thời gian thực & Danh sách bài nộp của lớp (Quản lý `10` trạng thái vòng đời bài nộp, lọc cờ đỏ `🚩 Nghi vấn đạo văn ≥80%`, cờ vàng `⚠️ OCR <80%`, dòng bài *Chấm lỗi* `E-EG-06` có 2 nút *Chấm lại bằng AI* & *Chấm thủ công*, điểm sửa sau công bố bôi đỏ) | Screen | Giảng viên | `FC.CBTL.QLC`, `FC.CBTL.CTD` | 🟢 Đã phát triển |
| **`SCR-EG-03-M1`** | Modal **Phổ điểm lớp học (Điểm TB, Max, Min, Histogram 5 dải điểm) & Xác nhận Công bố điểm hàng loạt** (Tự động giữ lại `{K}` bài *Chấm lỗi/Đang chấm*, cảnh báo bài còn cờ Đạo văn/OCR chưa thẩm định, công bố `{N}` bài hợp lệ) | Analytics & Confirm Modal | Giảng viên | `FC.CBTL.CBD` | 🟢 Đã phát triển |
| **`SCR-EG-03-M2`** | Modal **Đối chiếu Nghi vấn Đạo văn song song 2 cột ($\ge 80\%$)** (So sánh Bài A $\leftrightarrow$ Bài B, bôi đỏ đoạn trùng lặp cuộn đồng bộ, dấu thời gian nộp, nút *Mở chấm & Điều chỉnh điểm* hoặc *Đánh dấu đã thẩm định*) | Comparison Modal | Giảng viên | `FC.CBTL.DCD` | 🚧 UI Placeholder `"Đang phát triển"` |
| **`SCR-EG-04`** | Không gian Chấm bài 2 cột: Cột trái văn bản bài làm tô màu câu bằng chứng `evidence` (hoặc `🚧 Khung soi ảnh viết tay OCR gốc Phóng to/Thu nhỏ/Xoay`) + Cột phải thẻ tiêu chí barem, điểm AI đề xuất, điểm GV chốt, nhận xét; hỗ trợ *Chấm thủ công* bài lỗi + *Sửa điểm sau công bố* (nhập lý do $\ge 10$ ký tự, bôi đỏ điểm mới) | Screen (Dual-Pane) | Giảng viên | `FC.CBTL.KGC` | 🟢 Đã phát triển (Khung soi ảnh OCR viết tay `🚧 GR3`) |
| **`SCR-EG-04-PK`** | Không gian Chấm bài 2 cột — **Chế độ Xét duyệt Phúc khảo** (Ghim *Thẻ đơn phúc khảo của SV* đầu cột phải, chọn *Chấp nhận sửa điểm* [bắt buộc $\ge 1$ tiêu chí đổi điểm, tự động bôi đỏ điểm mới] hoặc *Từ chối giữ nguyên điểm*, bắt buộc nhập phản hồi $\ge 10$ ký tự $\rightarrow$ *Đã công bố lại*) | Screen Mode | Giảng viên | `FC.CBTL.GPK` | 🚧 UI Placeholder `"Đang phát triển"` |
| **`SCR-EG-04-M1`** | Modal **Xác nhận Lưu hoặc Bỏ qua khi bấm chuyển Bài trước / Bài tiếp theo / Quay lại** mà đang có thay đổi điểm hoặc nhận xét chưa lưu (`KGC.NL.04`, `GPK.NL.05`) | Confirm Modal | Giảng viên | `FC.CBTL.KGC.NL.04` | 🟢 Đã phát triển |
| **`SCR-EG-05`** | Xem Kết quả Điểm chi tiết & Bằng chứng trích dẫn (Tổng điểm `/10.0`, điểm từng tiêu chí [bôi đỏ nếu sửa sau công bố], câu bằng chứng tô sáng trên bài làm, khung phản hồi phúc khảo của GV, nút *Gửi yêu cầu phúc khảo* kèm đồng hồ đếm ngược hạn 7 ngày) | Screen | Sinh viên | `FC.CBTL.XPK` | 🟢 Đã phát triển |
| **`SCR-EG-06`** | Ngăn kéo (Drawer) **Gửi đơn Phúc khảo trực tuyến** (Kiểm tra hạn 7 ngày & tối đa 01 lần/bài `E-EG-05`; tích chọn $\ge 1$ tiêu chí barem + nhập giải trình `20–1.000` ký tự $\rightarrow$ chuyển sang *Đang phúc khảo*) | Right Drawer | Sinh viên | `FC.CBTL.XPK` | 🚧 UI Placeholder `"Đang phát triển"` |

---

### 2.5. Phân hệ Lộ trình Học tập Cá nhân hóa (`MD.LTHT` — 8 FCs)

| Mã định danh | Tên Màn hình / Hộp thoại Xác nhận / Ngăn kéo | Loại UI | Vai trò | Mã FC ánh xạ | Trạng thái |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`SCR-LP-01`** | Thiết lập Mục tiêu & Khởi tạo Lộ trình (3 trạng thái: [1] Cổng điều kiện tiên quyết $\ge 1$ bài quiz có điểm `E-LP-01` & có tài liệu số hóa `NL.07` & hạn mức `X/3` `E-LP-03`; [2] Form Điểm mục tiêu `5.0–10.0`, Thời hạn `1–16` tuần, Quỹ giờ `1–40h/tuần` `E-LP-02`; [3] Trạng thái chờ xử lý ngầm `~15s`, lỗi `E-LP-04` không trừ lượt) | Screen | Sinh viên | `FC.LTHT.TMT` | 🟢 Đã phát triển |
| **`SCR-LP-01-M1`** | Modal / Hộp **Cảnh báo tính khả thi của mục tiêu** khi quỹ giờ `< Thời lượng ôn tối thiểu` (Khuyến nghị tối thiểu `{G}h/tuần` kèm 2 nút *Điều chỉnh lại mục tiêu* / *Vẫn tiếp tục tạo lộ trình* `TD.01..02`) | Warning Confirm Modal | Sinh viên | `FC.LTHT.TMT.TD.01..02` | 🟢 Đã phát triển |
| **`SCR-LP-02`** | Bảng điều khiển Lộ trình Học tập theo Tuần (Timeline Accordion 4 trạng thái: *Hoàn thành*, *Đang học*, *Cần ôn tập lại*, *Khóa* `🔒`; trong tuần đang mở gồm Nhiệm vụ 1 đọc PDF, Nhiệm vụ 2 câu hỏi gợi ý Trợ giảng AI, Nhiệm vụ 3 hộp bắt đầu Mastery Test; kèm Banner *Tái cân bằng lộ trình* & nút *Tạo lại lộ trình mới* / *Xem lịch sử*) | Screen | Sinh viên | `FC.LTHT.TDT`, `FC.LTHT.TCB` | 🟢 Đã phát triển (`TDT`); Nút *Tái cân bằng* (`TCB`) hiển thị 🚧 `"Đang phát triển"` |
| **`SCR-LP-02-M0`** | Modal / Khung Trình xem PDF nhảy thẳng tới trang bắt đầu `X` (`Trang X–Y`) & tự động đánh dấu `☑ Đã xem` cho Nhiệm vụ 1 (`CB.05`) | PDF Viewer Modal | Sinh viên | `FC.LTHT.TDT.CB.05` | 🟢 Đã phát triển |
| **`SCR-LP-02-D1`** | Ngăn kéo (Drawer) **Trợ giảng AI theo ngữ cảnh tuần** (Ghim sẵn Chủ đề tuần & khoảng trang PDF `Trang X–Y`, điền sẵn câu hỏi định hướng, chế độ Socratic không giải hộ đề kiểm chứng) | Right Drawer | Sinh viên | `FC.LTHT.HTG` | 🚧 UI Placeholder `"Đang phát triển"` |
| **`SCR-LP-02-M1`** | Modal **Xác nhận Tạo lại Lộ trình mới** (Cảnh báo lưu trữ bản cũ và số lượt `X/3` còn lại; chỉ chuyển bản cũ sang *Đã lưu trữ* & trừ 1 lượt sau khi bản mới `v2/v3` sinh thành công `BR.TLL.02`) | Confirm Modal | Sinh viên | `FC.LTHT.TLL` | 🚧 UI Placeholder `"Đang phát triển"` |
| **`SCR-LP-02-M2`** | Modal **Gia hạn thêm số tuần (`1..16 - Số tuần hiện tại`)** khi bấm *Tái cân bằng lộ trình* mà tổng số tuần ban đầu đã hết hạn (Nếu chạm trần 16 tuần thì thông báo gom vào 1 tuần ôn tập tổng hợp `TCB.TD.01`) | Confirm Modal | Sinh viên | `FC.LTHT.TCB.TD.01` | 🚧 UI Placeholder `"Đang phát triển"` |
| **`SCR-LP-03`** | Giao diện Làm bài Kiểm tra Kiểm chứng Năng lực — *Mastery Test* (Bốc ngẫu nhiên `5–10` câu hỏi *Đánh giá quá trình* từ `MD.QLTN`, cách ly tuyệt đối câu hỏi *Đề thi chính thức*; thời gian `15:00` phút; auto-save & khôi phục phiên đang chạy; nếu kho đề `< 5` câu hiển thị hộp dự phòng `E-LP-05` cho phép *Tự xác nhận hoàn thành*) | Screen | Sinh viên | `FC.LTHT.KCN` | 🟢 Đã phát triển |
| **`SCR-LP-03-M0`** | Modal **Xác nhận Nộp bài kiểm chứng sớm khi còn câu bỏ trống** hoặc khi bấm *← Thoát về Lộ trình* giữa giờ (*Quay lại làm tiếp* / *Vẫn nộp bài* `TD.02`, `NL.03`) | Confirm Modal | Sinh viên | `FC.LTHT.KCN.TD.02, NL.03` | 🟢 Đã phát triển |
| **`SCR-LP-03-M1`** | Modal **Kết quả Kiểm chứng & Hướng dẫn Ôn tập** (Đạt $\ge 7.0/10$ [`>= 70%`] $\rightarrow$ *Hoàn thành*, reset số lần trượt về `0`, gỡ cờ *Cần trợ giúp*, mở khóa tuần kế tiếp; Chưa đạt `< 7.0/10` $\rightarrow$ *Cần ôn tập lại* `E-LP-02`, chỉ dẫn chính xác trang PDF từng câu sai; trượt liên tiếp $\ge 3$ lần tự động gắn cờ đỏ *Cần trợ giúp* & hiện thông báo trấn an) | Result & Remediation Modal | Sinh viên | `FC.LTHT.DGK` | 🟢 Đã phát triển |
| **`SCR-LP-04`** | Bảng điều khiển Giám sát Lộ trình Lớp học — *Read-only* (3 thẻ KPI, Biểu đồ nhiệt *Heatmap* tỷ lệ trượt theo chủ đề + cảnh báo kho đề `< 15` / `< 5` câu, Bảng mức làm chủ theo CLO `BR.GSL.04`, Bảng danh sách SV ưu tiên cờ đỏ `🚩 Cần trợ giúp`) | Screen | Giảng viên | `FC.LTHT.GSL` | 🚧 UI Placeholder `"Đang phát triển"` |
| **`SCR-LP-04-D1`** | Ngăn kéo Xem chi tiết lộ trình từng tuần và câu hỏi làm sai của một Sinh viên ở chế độ *Chỉ xem (Read-only)* (`FC.LTHT.GSL.09`) | Right Drawer | Giảng viên | `FC.LTHT.GSL.CB.06` | 🚧 UI Placeholder `"Đang phát triển"` |
| **`SCR-LP-05`** | Ngăn kéo Lịch sử Lộ trình đã lưu trữ (Xem lại các phiên bản `v1, v2` ở trạng thái *Đã lưu trữ* chế độ Read-only `FC.LTHT.TLL.04..07`) | Right Drawer | Sinh viên | `FC.LTHT.TLL.CB.07..08` | 🚧 UI Placeholder `"Đang phát triển"` |

---

## 3. Phân nhóm Luồng Nghiệp vụ Chuẩn (`flow-slug` — Đầu vào cho `/wireframe-html` & Figma)

| STT | Mã `flow-slug` | Phân hệ & Số FC | Danh sách Màn hình & Modal/Drawer thuộc Flow | Mục tiêu nghiệp vụ cốt lõi |
| :---: | :--- | :--- | :--- | :--- |
| **1** | `flow-01-auth-and-account-lifecycle` | `MD.AUTH` (4 FCs: `DNH`, `DMK`, `CPT`, `QLT`) | `SCR-01`, `SCR-01-M0`, `SCR-01-M1`, `SCR-00-M1`, `SCR-AD-01`, `SCR-AD-01-M1..M5` | Đăng nhập, kích hoạt mật khẩu lần đầu, đổi mật khẩu định kỳ, cấp phát tài khoản lẻ/Excel và quản lý vòng đời tài khoản. |
| **2** | `flow-02-admin-academic-and-system-config` | `MD.LMSC` Khối Admin (4 FCs: `DMH`, `MLH`, `GDS`, `CHH`) | `SCR-AD-02`, `SCR-AD-02-M0..M4`, `SCR-AD-03`, `SCR-AD-03-M1` | Quản trị Khoa/Học kỳ/Học phần, Mở lớp & phân công/bàn giao GV, Ghi danh SV Excel/lẻ và Cấu hình cờ AI/hạn mức/giám sát 9 nút hạ tầng. |
| **3** | `flow-03-class-workspace-syllabus-and-materials` | `MD.LMSC` Khối Lớp học (4 FCs: `KGL`, `DMC`, `CDR`, `TLH`) | `SCR-02`, `SCR-03` (8 Tabs), `SCR-03-T2-M1..M3`, `SCR-03-T3-M1..M3` | Dashboard lớp học, Chuông thông báo, Không gian lớp học 8 tab, Danh mục chương, Bóc tách & duyệt 3 bảng CLO từ đề cương bằng AI, Kho tài liệu lớp dùng chung. |
| **4** | `flow-04-ai-tutor-rag` | `MD.TGAR` (7 FCs: `KTT`, `QLP`, `HDS`, `TDP`, `DGP`, `TKV`, `GHM`) | `SCR-TR-01`, `SCR-TR-01-M1`, `SCR-TR-01-FB`, `SCR-TR-02`, `SCR-TR-03`, `SCR-TR-03-M1..M2`, `SCR-TR-04`, `SCR-TR-04-M1..M2` | Quản lý kho tri thức PDF của lớp, Đa phiên chat & xóa mềm ẩn danh, Hỏi đáp SSE với cổng chặn ảo giác 2 tầng & Socratic, Đối chiếu PDF 2 cột, Đánh giá/Gợi ý & Thống kê ẩn danh/Pinned FAQ. |
| **5** | `flow-05-ai-quiz-generation` | `MD.QLTN` (10 FCs: `TBG`, `TTD`, `DUY`, `LNH`, `TKN`, `SCH`, `TBK`, `XBN`, `LAM`, `KQ`) | `SCR-QG-01`, `SCR-QG-01-M1`, `SCR-QG-01-D1`, `SCR-QG-02`, `SCR-QG-02-M1..M4`, `SCR-QG-03`, `SCR-QG-03-D1`, `SCR-QG-03-M1`, `SCR-QG-04`, `SCR-QG-04-M1..M3`, `SCR-QG-05A`, `SCR-QG-05A-M1`, `SCR-QG-05B` | Cấu hình sinh đề AI theo Bloom + CLO, Hàng đợi sinh ngầm, Duyệt câu hỏi khóa 15p & quét trùng $\ge 90\%$, Lưu ngân hàng bộ môn, Lập & xuất bản đóng băng snapshot đề thi, SV làm bài tính giờ & xem kết quả. |
| **6** | `flow-06-ai-essay-grading` | `MD.CBTL` (9 FCs: `TDB`, `LNB`, `CTD`, `QLC`, `DCD`, `KGC`, `CBD`, `XPK`, `GPK`) | `SCR-EG-01`, `SCR-EG-01-M1`, `SCR-EG-02`, `SCR-EG-02-M1..M2`, `SCR-EG-03`, `SCR-EG-03-M1..M2`, `SCR-EG-04`, `SCR-EG-04-PK`, `SCR-EG-04-M1`, `SCR-EG-05`, `SCR-EG-06` | Tạo đề & barem 10.0 gắn CLO (AI gợi ý barem), SV làm bài auto-save 30s & nộp 2 bước, AI chấm ngầm trích xuất bằng chứng + OCR + đạo văn $\ge 80\%$, Chấm 2 cột, Công bố điểm kèm phổ điểm, SV xem điểm & phúc khảo. |
| **7** | `flow-07-ai-learning-path` | `MD.LTHT` (8 FCs: `TMT`, `TDT`, `HTG`, `KCN`, `DGK`, `TCB`, `TLL`, `GSL`) | `SCR-LP-01`, `SCR-LP-01-M1`, `SCR-LP-02`, `SCR-LP-02-M0..M2`, `SCR-LP-02-D1`, `SCR-LP-03`, `SCR-LP-03-M0..M1`, `SCR-LP-04`, `SCR-LP-04-D1`, `SCR-LP-05` | Thiết lập mục tiêu khởi tạo lộ trình, Timeline tuần & đọc PDF tại trang chỉ định, Drawer Trợ giảng theo tuần, Mastery Test $\ge 70\%$ & chỉ dẫn trang sai / cờ Cần trợ giúp $\ge 3$ lần trượt, Tái cân bằng, Tạo lại/Lịch sử & Giám sát lớp. |

---

## 4. Sơ đồ Mermaid User Flow Chi tiết Toàn Dự Án (5 Sơ đồ • 46 FCs)

### 4.1. Sơ đồ 1 — Luồng Xác thực, Quản trị Học vụ & Không gian Lớp học Trung tâm (`MD.AUTH` + `MD.LMSC` — 12 FCs)

```mermaid
flowchart TD
    START(["Người dùng truy cập Hệ thống LMS AI"]) --> DEC_HAS_SESSION{"Còn phiên đăng nhập<br/>hợp lệ? (TD.04)"}
    DEC_HAS_SESSION -->|"Không"| SCR_01["SCR-01: Màn hình Đăng nhập (FC.AUTH.DNH)<br/>Nhập Email trường hoặc Mã đăng nhập + Mật khẩu"]
    SCR_01 -->|"Bấm Quên mật khẩu"| SCR_01_M0["SCR-01-M0: Modal Hướng dẫn liên hệ<br/>Quản trị viên cấp lại mật khẩu tạm (TD.03)"]
    SCR_01_M0 --> SCR_01
    SCR_01 --> DEC_AUTH{"Kiểm tra thông tin<br/>và trạng thái tài khoản"}
    DEC_AUTH -->|"Sai thông tin"| ERR_AU_01["E-AU-01: Tên đăng nhập hoặc mật khẩu<br/>không chính xác (Không khóa tự động)"]
    ERR_AU_01 --> SCR_01
    DEC_AUTH -->|"Đã khóa hoặc mật khẩu tạm<br/>quá hạn > 30 ngày"| ERR_AU_02["E-AU-02: Tài khoản bị khóa hoặc<br/>mật khẩu tạm đã hết hạn 30 ngày"]
    ERR_AU_02 --> SCR_01
    DEC_AUTH -->|"Trạng thái pending_activation<br/>(Đăng nhập lần đầu / Vừa reset)"| SCR_01_M1["SCR-01-M1: Modal Xác thực & Đổi mật khẩu bắt buộc lần đầu (FC.AUTH.DMK)<br/>Chặn bypass URL (NL.03) • Ràng buộc 9-64 ký tự không khoảng trắng"]
    SCR_01_M1 -->|"Vi phạm độ dài / trùng MK tạm"| ERR_AU_03["E-AU-03: Mật khẩu mới phải từ 9-64 ký tự,<br/>không chứa khoảng trắng và khác mật khẩu hiện tại"]
    ERR_AU_03 --> SCR_01_M1
    SCR_01_M1 -->|"Hợp lệ -> Kích hoạt active"| DEC_ROLE

    DEC_HAS_SESSION -->|"Có"| DEC_ROLE{"Phân luồng theo<br/>Vai trò (BR.DNH.02)"}
    DEC_AUTH -->|"Trạng thái active"| DEC_ROLE
    DEC_ROLE -->|"Truy cập URL trái vai trò"| ERR_AU_08["E-AU-08: Bạn không có quyền truy cập<br/>khu vực chức năng này -> Điều hướng về trang chủ"]

    subgraph SUB_ADMIN ["1. KHÔNG GIAN QUẢN TRỊ VIÊN (ADMIN CONSOLE — MD.AUTH & MD.LMSC)"]
        DEC_ROLE -->|"Quản trị viên (Admin)"| SCR_AD_01["SCR-AD-01: Quản lý Tài khoản Người dùng (FC.AUTH.QLT)<br/>4 Thẻ KPI • Tìm kiếm & Lọc Vai trò / Khoa / Trạng thái • Sửa thông tin (SCR-AD-01-M5)"]
        SCR_AD_01 -->|"Cấp tài khoản lẻ"| SCR_AD_01_M2["SCR-AD-01-M2: Modal Cấp phát tài khoản đơn lẻ (FC.AUTH.CPT)<br/>Sinh mật khẩu tạm 12 ký tự • Kiểm tra trùng mã/email (E-AU-05)"]
        SCR_AD_01_M2 -->|"Lưu / Đóng"| SCR_AD_01
        SCR_AD_01 -->|"Nhập hàng loạt Excel/CSV"| SCR_AD_01_M3["SCR-AD-01-M3: Modal Nhập tài khoản hàng loạt & Xác nhận tạo (FC.AUTH.CPT.TD.01)<br/>File <= 10MB, 1-500 dòng (E-AU-06) • Xem trước hợp lệ/lỗi • Tải file MK 1 lần"]
        SCR_AD_01_M3 -->|"Xác nhận tạo / Đóng"| SCR_AD_01
        SCR_AD_01 -->|"Đặt lại mật khẩu tạm"| SCR_AD_01_M1["SCR-AD-01-M1: Modal Xác nhận Đặt lại mật khẩu tạm thời (FC.AUTH.QLT)<br/>Chuyển về pending_activation (TTL 30 ngày) • Thu hồi mọi phiên ngay lập tức"]
        SCR_AD_01_M1 -->|"Xác nhận / Đóng"| SCR_AD_01
        SCR_AD_01 -->|"Bấm Khóa / Mở khóa -> Mở SCR-AD-01-M4"| DEC_LOCK_USER{"SCR-AD-01-M4: Xác nhận Khóa TK<br/>Tự khóa chính mình hoặc<br/>GV đang dạy lớp Đang mở?"}
        DEC_LOCK_USER -->|"Vi phạm"| ERR_AU_07["E-AU-07: Không thể khóa tài khoản đang phụ trách lớp<br/>(Yêu cầu bàn giao lớp tại SCR-AD-02 trước)"]
        ERR_AU_07 --> SCR_AD_01
        DEC_LOCK_USER -->|"Hợp lệ"| ACT_LOCK_OK["Khóa tài khoản & Thu hồi phiên tức thì<br/>Ghi nhật ký kiểm toán (Audit Log)"]
        ACT_LOCK_OK --> SCR_AD_01

        SCR_AD_01 -->|"Chuyển tab Quản trị Học vụ"| SCR_AD_02["SCR-AD-02: Quản trị Học vụ (FC.LMSC.DMH & FC.LMSC.MLH)<br/>Tab Khoa/Viện • Học kỳ (1 kỳ hiện hành) • Học phần gốc (1-10 TC) • Lớp học phần<br/>Modal Thêm/Sửa/Xác nhận xóa & Chuyển kỳ hiện hành (SCR-AD-02-M0)"]
        SCR_AD_02 -->|"Trùng mã / Sai ngày / Đang tham chiếu"| ERR_LM_01_03["E-LM-01: Mã đã tồn tại • E-LM-02: Ngày kỳ/Số tín chỉ sai<br/>E-LM-03: Không thể xóa danh mục đã phát sinh dữ liệu"]
        ERR_LM_01_03 --> SCR_AD_02
        SCR_AD_02 -->|"Mở lớp / Sửa lớp / Bàn giao GV / Lưu trữ"| SCR_AD_02_M1["SCR-AD-02-M1 & M3: Modal Mở/Sửa Lớp, Bàn giao GV & Xác nhận Lưu trữ (FC.LMSC.MLH)<br/>Mã lớp duy nhất trong kỳ (E-LM-04) • Sĩ số 1-300 (E-LM-05)<br/>Bàn giao GV giải phóng khóa 15p (TD.01) • Xác nhận Lưu trữ lớp Read-only (SCR-AD-02-M3)"]
        SCR_AD_02_M1 -->|"Lưu / Đóng"| SCR_AD_02
        SCR_AD_02 -->|"Quản lý danh sách SV lớp"| SCR_AD_02_M2["SCR-AD-02-M2 & M4: Modal Ghi danh & Xác nhận Rút tên SV (FC.LMSC.GDS)<br/>Nhập Excel/CSV <= 5MB khử trùng MSSV • Kiểm tra trần sĩ số nguyên tử (E-LM-06)<br/>Thêm lẻ 1 SV (TD.01) • Modal Xác nhận Rút tên: Xóa cứng / Withdrawn (SCR-AD-02-M4)"]
        SCR_AD_02_M2 -->|"Hoàn tất / Đóng"| SCR_AD_02

        SCR_AD_02 -->|"Chuyển tab Cấu hình & Giám sát"| SCR_AD_03_END["SCR-AD-03 & SCR-AD-03-M1: Cấu hình Hệ thống & Modal Xác nhận Lưu nguyên tử (FC.LMSC.CHH)<br/>4 Thẻ Telemetry • 4 Cờ AI toàn cục (ALL / Danh sách lớp)<br/>4 Hạn mức (RAG 50/ngày, Bài nộp 20MB, Giáo trình 50MB, Retry 3 lần)<br/>Kiểm tra sức khỏe 9 nút hạ tầng (TD.01) • Nhật ký kiểm toán (TD.03) • Lưu nguyên tử (E-LM-08)"]
    end

    subgraph SUB_WORKSPACE ["2. KHÔNG GIAN LỚP HỌC PHẦN TRUNG TÂM (SCR-02 & SCR-03 — MD.LMSC)"]
        DEC_ROLE -->|"Giảng viên / Sinh viên"| SCR_02["SCR-02: Bảng điều khiển Lớp học của tôi (FC.LMSC.KGL)<br/>Lọc theo Học kỳ (Mặc định kỳ hiện hành) • Tìm kiếm lớp • Thẻ lớp kèm Badge AI<br/>Chuông thông báo NotificationBell (TD.02) • Menu UserMenu & Modal Đổi MK định kỳ (SCR-00-M1 / E-AU-04)"]
        ERR_AU_08 --> SCR_02
        SCR_02 -->|"Chọn 1 Lớp học phần"| DEC_CLASS_ACCESS{"Kiểm tra quyền thành viên<br/>lớp học phần (BR.KGL.01)"}
        DEC_CLASS_ACCESS -->|"Không thuộc lớp / Đã rút tên"| ERR_LM_07["E-LM-07: Bạn không thuộc danh sách lớp học phần này<br/>Điều hướng quay lại SCR-02"]
        ERR_LM_07 --> SCR_02
        DEC_CLASS_ACCESS -->|"Hợp lệ"| SCR_03["SCR-03: Không gian Lớp học phần (/classes/:classId — FC.LMSC.KGL)<br/>Giao quyền Cờ AI 2 tầng (Hệ thống ∩ Lớp học): Nếu tắt gắn badge 'Tạm ngưng / Bảo trì' (E-LM-09)<br/>Nếu lớp Đã lưu trữ: Toàn bộ các tab mở ở chế độ Chỉ xem (Read-only)"]

        SCR_03 --> TAB_OVERVIEW_END["Tab 1 (SCR-03-T1): Tổng quan & Thành viên (FC.LMSC.KGL)<br/>Thông tin lớp, giảng viên, lịch học, trạng thái 4 công cụ AI & danh sách thành viên"]
        SCR_03 --> TAB_MATERIALS_END["Tab 2 (SCR-03-T2): Tài liệu học phần (FC.LMSC.DMC & FC.LMSC.TLH)<br/>• Modal Thêm/Sửa/Xác nhận Ẩn-Xóa Chương cấp Môn học (SCR-03-T2-M1 • <= 50 chương — E-LM-11, E-LM-12)<br/>• Modal Tải lên/Thay thế/Sửa Tài liệu lớp (SCR-03-T2-M2 • <= 50MB — E-LM-10): Tự đếm trang & kiểm tra Text Layer<br/>(PDF scan gắn nhãn 'Không dùng được cho AI' NL.04) • Tự đẩy PDF số sang Kho tri thức RAG (CB.06)<br/>• Modal Xác nhận Gỡ tài liệu 2 bước có cảnh báo số câu hỏi/lộ trình/chỉ mục bị ảnh hưởng (SCR-03-T2-M3)"]
        SCR_03 --> TAB_CLOS_END["Tab 3 (SCR-03-T3): Chuẩn đầu ra môn học - CLO (FC.LMSC.CDR)<br/>• Modal Tải đề cương .pdf/.docx <= 20MB (E-LM-13) & Cổng giải quyết chương lệch tên (SCR-03-T3-M1 / NL.07)<br/>• AI bóc tách ngầm 3 bảng: (1) CLO song ngữ + PLO + I/R/M + Bloom; (2) Ánh xạ Chương-CLO; (3) Ma trận đánh giá = 100%<br/>• Modal Xác nhận Phê duyệt sang 'Đang dùng' (SCR-03-T3-M2 / E-LM-14, E-LM-15) & Modal Thêm/Sửa/Ẩn-Xóa CLO (SCR-03-T3-M3)"]
        SCR_03 --> TAB_AI_MODULES_END["Các Tab Phân hệ AI Chuyên sâu (Kiểm tra Cờ AI 2 tầng E-LM-09):<br/>• Tab 4: Trợ giảng AI (MD.TGAR — 7 FCs)<br/>• Tab 5: Đề trắc nghiệm (MD.QLTN — 10 FCs)<br/>• Tab 6: Bài tự luận (MD.CBTL — 9 FCs)<br/>• Tab 7 & 8: Lộ trình học tập & Báo cáo giám sát (MD.LTHT — 8 FCs)"]
    end

    classDef errorNode fill:#fef2f2,stroke:#dc2626,stroke-width:2px,color:#991b1b;
    class ERR_AU_01,ERR_AU_02,ERR_AU_03,ERR_AU_07,ERR_AU_08,ERR_LM_01_03,ERR_LM_07 errorNode;
```

---

### 4.2. Sơ đồ 2 — Luồng Phân hệ Trợ giảng ảo Hỏi đáp Học liệu (`MD.TGAR` — 7 FCs)

```mermaid
flowchart TD
    ENTRY_TR(["Từ SCR-03: Chọn Tab 4 - Trợ giảng AI"]) --> DEC_ROLE_TR{"Vai trò người dùng<br/>trong lớp học phần?"}

    subgraph SUB_TR_TEACHER ["1. LUỒNG GIẢNG VIÊN — KHO TRI THỨC, THỐNG KÊ ẨN DANH & GHIM FAQ"]
        DEC_ROLE_TR -->|"Giảng viên phụ trách lớp"| SCR_TR_03["SCR-TR-03: Quản lý Kho tri thức Lớp học (FC.TGAR.KTT)<br/>Đồng bộ với Kho tài liệu lớp (FC.LMSC.TLH) • Banner trạng thái cổng chat của lớp"]
        SCR_TR_03 -->|"Tải lên mới hoặc Modal Thay thế bản mới (SCR-TR-03-M1)"| DEC_PDF_VALID{"Kiểm tra PDF <= 50MB,<br/>không mật khẩu, có lớp<br/>văn bản UTF-8 >= 20 ký tự/trang?"}
        DEC_PDF_VALID -->|"Sai định dạng / > 50MB /<br/>File scan thuần ảnh"| ERR_TR_04["E-TR-04: File tài liệu không hợp lệ.<br/>Vui lòng tải lên file PDF có chứa văn bản (dưới 50MB)<br/>(Nếu đang thay thế TD.02 thì giữ nguyên chỉ mục bản cũ)"]
        ERR_TR_04 --> SCR_TR_03
        DEC_PDF_VALID -->|"Hợp lệ"| PROC_INDEX[["Xử lý ngầm: Cắt đoạn 300-500 từ (gối đầu 50 từ)<br/>gắn số trang nguồn & lập chỉ mục ngữ nghĩa cô lập theo lớp"]]
        PROC_INDEX -->|"Lỗi dịch vụ sau 3 lần retry"| ACT_INDEX_ERR["Trạng thái: Lỗi xử lý (NL.03)<br/>Bảo toàn bản cũ • Hiển thị nút 'Thử lại' (TD.04) / 'Hủy xử lý' (TD.03)"]
        ACT_INDEX_ERR -->|"Thử lại / Hủy"| SCR_TR_03
        PROC_INDEX -->|"Hoàn tất 100% nguyên tử"| ACT_INDEX_READY["Trạng thái: Đã sẵn sàng (CB.07)<br/>Mở khóa cổng chat SV • Nếu là bản thay thế TD.02: Hoán đổi nguyên tử,<br/>gắn nhãn 'Tài liệu gốc đã thay đổi' & chuyển Pinned FAQ lệch trang sang Tạm ngưng"]
        ACT_INDEX_READY --> SCR_TR_03
        SCR_TR_03 -->|"Bấm Xóa -> Mở Modal SCR-TR-03-M2"| ACT_DELETE_DOC["SCR-TR-03-M2: Modal Xác nhận Xóa tài liệu (TD.01)<br/>Thu hồi chỉ mục tìm kiếm • Giữ bản chụp trích dẫn lịch sử<br/>Chuyển Pinned FAQ liên quan sang Tạm ngưng • Khóa cổng chat nếu còn 0 tài liệu"]
        ACT_DELETE_DOC --> SCR_TR_03

        SCR_TR_03 -->|"Chuyển sub-tab Thống kê & Ghim FAQ"| SCR_TR_04["🚧 SCR-TR-04: Thống kê Chủ đề Thắc mắc Ẩn danh & Pinned FAQ<br/>(FC.TGAR.TKV & FC.TGAR.GHM — Hiển thị UI; thao tác nâng cao báo 'Đang phát triển')<br/>• Lọc 7 ngày / 30 ngày / Toàn kỳ • 4 Thẻ KPI (Tổng lượt, Hữu ích %, Ngoài phạm vi %, Đã ghim)<br/>• Biểu đồ Top 5 chủ đề & Xu hướng ngày • Popover phân rã 3 lý do Chưa hữu ích (TD.01)<br/>• Bảng cụm câu hỏi phổ biến ẩn danh 100% PII (Tính cả phiên SV đã xóa mềm)"]
        SCR_TR_04 -->|"Bấm Soạn & Ghim FAQ / Gỡ ghim"| SCR_TR_04_M1_END["🚧 SCR-TR-04-M1 & M2: Modal Biên soạn & Xác nhận Gỡ/Xóa Pinned FAQ (FC.TGAR.GHM)<br/>Câu hỏi mẫu 5-500 ký tự • Trả lời chuẩn 10-5.000 ký tự • Đính kèm PDF & số trang + bản chụp trang<br/>Cảnh báo trùng ngữ nghĩa >= 0.90 (NL.02) • Modal Xác nhận Xóa/Gỡ ghim tức thì (SCR-TR-04-M2)"]
    end

    subgraph SUB_TR_STUDENT ["2. LUỒNG SINH VIÊN — ĐA PHIÊN, HỎI ĐÁP STREAMING & ĐỐI CHIẾU PDF 2 CỘT"]
        DEC_ROLE_TR -->|"Sinh viên trong lớp"| SCR_TR_01["SCR-TR-01: Không gian Trợ giảng ảo Đa phiên (FC.TGAR.QLP & FC.TGAR.HDS)<br/>• Cột trái: Danh sách phiên theo chủ đề (Nhớ tối đa 5 lượt/phiên, chống tạo trùng phiên rỗng CB.05,<br/>tự đặt tên từ câu hỏi đầu CB.06, Đổi tên inline 1-100 ký tự TD.02)<br/>• Modal Xác nhận Xóa mềm & Ẩn danh cuộc trò chuyện (SCR-TR-01-M1 / TD.03)<br/>• Vùng giữa: Luồng hội thoại & Khung nhập câu hỏi kèm bộ đếm Còn X/50 lượt hỏi hôm nay"]
        SCR_TR_01 --> DEC_KB_READY{"Lớp có >= 1 tài liệu<br/>Đã sẵn sàng? (BR-01)"}
        DEC_KB_READY -->|"0 tài liệu"| ACT_KB_LOCKED_END["Khóa tạm ô nhập câu hỏi mới (NL.01)<br/>Vẫn cho xem lịch sử phiên cũ"]
        DEC_KB_READY -->|"Đã sẵn sàng"| DEC_QUOTA_LEN{"Kiểm tra Hạn mức ngày (> 0/50)<br/>& Độ dài câu hỏi (5-1.000 ký tự)"}
        DEC_QUOTA_LEN -->|"Hết 50/50 lượt"| ERR_TR_02_END["E-TR-02: Đã sử dụng hết 50 lượt hỏi hôm nay.<br/>Làm mới lúc 00:00 UTC+7 ngày mai (Khóa ô nhập)"]
        DEC_QUOTA_LEN -->|"< 5 hoặc > 1.000 ký tự"| ERR_TR_01["E-TR-01: Câu hỏi quá ngắn (< 5) hoặc quá dài (> 1.000 ký tự).<br/>Không trừ lượt hỏi"]
        ERR_TR_01 --> SCR_TR_01
        DEC_QUOTA_LEN -->|"Hợp lệ -> Tạm giữ 1 lượt"| PROC_RAG[["Cách ly câu hỏi chống Prompt Injection (BR-11)<br/>1. Đối chiếu Pinned FAQ (>= 0.80)<br/>2. Truy xuất 3-5 đoạn tài liệu & Kiểm tra Cổng chặn ảo giác 2 tầng (BR-04)"]]

        PROC_RAG -->|"Quá 30s / Lỗi mạng"| ERR_TR_05["E-TR-05: Hệ thống phản hồi chậm do quá tải mạng.<br/>Hoàn trả ngay 01 lượt hỏi • Hiển thị nút 'Thử lại câu hỏi này' (NL.04)"]
        ERR_TR_05 --> SCR_TR_01
        PROC_RAG -->|"Không qua cổng chặn 2 tầng<br/>(Ngoài phạm vi tài liệu lớp)"| ERR_TR_03["E-TR-03: Câu hỏi nằm ngoài tài liệu của lớp.<br/>Hoàn trả ngay 01 lượt hỏi • Ghi nhận thống kê ngoài phạm vi (NL.03)"]
        ERR_TR_03 --> SCR_TR_01
        PROC_RAG -->|"Khớp Pinned FAQ >= 0.80"| ACT_ANS_PINNED["Hiển thị nguyên văn câu trả lời của Giảng viên (TD.02)<br/>Huy hiệu: 'Câu trả lời được Giảng viên phê duyệt' + Thẻ trích dẫn trang"]
        PROC_RAG -->|"Có căn cứ trong học liệu"| DEC_PEDAGOGY{"Phân loại mục đích<br/>sư phạm (BR-05)"}
        DEC_PEDAGOGY -->|"Hỏi lý thuyết / Khái niệm"| ACT_ANS_DIRECT["Truyền phản hồi SSE (Chữ đầu <= 4.0s, hoàn tất <= 8.0s)<br/>Huy hiệu: '[Giải thích lý thuyết]' + Thẻ trích dẫn 📄 [Tên_file.pdf, trang X]"]
        DEC_PEDAGOGY -->|"Bài tập / Xin code / Đề thi"| ACT_ANS_SOCRATIC["Truyền phản hồi SSE không giải hộ đáp án (TD.01 / TD.04)<br/>Huy hiệu: '[Gợi ý tư duy Socratic]' + Trích dẫn định lý & Câu hỏi dẫn dắt"]

        ACT_ANS_PINNED --> SCR_TR_01_FB_END
        ACT_ANS_DIRECT --> SCR_TR_01_FB_END
        ACT_ANS_SOCRATIC --> SCR_TR_01_FB_END["🚧 SCR-TR-01-FB: Cụm Đánh giá & Câu hỏi gợi ý tiếp theo (FC.TGAR.DGP)<br/>• Nút 👍 Hữu ích / 👎 Chưa hữu ích (Popover 3 thẻ lý do + góp ý 200 ký tự)<br/>• 2-3 Thẻ câu hỏi gợi ý tiếp theo (10-150 ký tự) — Chưa có BE bấm hiện 'Đang phát triển'"]
        ACT_ANS_PINNED -->|"Nhấp thẻ trích dẫn"| SCR_TR_02_END
        ACT_ANS_DIRECT -->|"Nhấp thẻ trích dẫn"| SCR_TR_02_END
        ACT_ANS_SOCRATIC -->|"Nhấp thẻ trích dẫn 📄 [Tên_file.pdf, trang X]"| SCR_TR_02_END["SCR-TR-02: Không gian Đối chiếu Trích dẫn & Trình xem PDF 2 cột (FC.TGAR.TDP)<br/>Mở khung PDF 50% bên phải nhảy tới trang X (< 1.5s) & Tô sáng đoạn văn bản gốc<br/>• Bôi chọn văn bản mở Popover 'Hỏi thêm về trang này' (TD.02)<br/>• Dự phòng: Hiển thị bản chụp văn bản tĩnh nếu PDF gốc đã xóa/thay thế hoặc lỗi mạng (NL.01/02)"]
    end

    classDef errorNode fill:#fef2f2,stroke:#dc2626,stroke-width:2px,color:#991b1b;
    classDef devNode fill:#fffbeb,stroke:#d97706,stroke-width:2px,stroke-dasharray: 5 5,color:#92400e;
    class ERR_TR_01,ERR_TR_02_END,ERR_TR_03,ERR_TR_04,ERR_TR_05 errorNode;
    class SCR_TR_04,SCR_TR_04_M1_END,SCR_TR_01_FB_END devNode;
```

---

### 4.3. Sơ đồ 3 — Luồng Phân hệ Sinh & Quản lý Câu hỏi Trắc nghiệm (`MD.QLTN` — 10 FCs)

```mermaid
flowchart TD
    ENTRY_QG(["Từ SCR-03: Chọn Tab 5 - Đề trắc nghiệm"]) --> DEC_ROLE_QG{"Vai trò người dùng?"}

    subgraph SUB_QG_TEACHER ["1. LUỒNG GIẢNG VIÊN — SINH ĐỀ AI, DUYỆT KHÓA 15 PHÚT, NGÂN HÀNG ĐỀ & XUẤT BẢN"]
        DEC_ROLE_QG -->|"Giảng viên"| SCR_QG_03["SCR-QG-03 & SCR-QG-03-D1: Ngân hàng Câu hỏi dùng chung cấp Bộ môn (FC.QLTN.TKN)<br/>Lọc theo Chương/Chủ đề • Mức Bloom • Mục đích sử dụng • Chuẩn đầu ra CLO (kể cả 'Chưa gắn chuẩn')<br/>Drawer Xem chi tiết câu hỏi, nguồn trích dẫn & lịch sử phiên bản v1, v2... (SCR-QG-03-D1)"]
        SCR_QG_03 -->|"Mở câu hỏi do mình tạo -> Bấm Sửa"| SCR_QG_03_M1["🚧 SCR-QG-03-M1: Modal Sửa câu hỏi trong Ngân hàng (FC.QLTN.SCH)<br/>(Hiển thị nút Sửa trên UI; khi bấm hiện 'Đang phát triển' trong GR2)<br/>Đổi nội dung/đáp án -> Tạo version mới v2, v3... • Chỉ đổi lời giải thích -> Cập nhật tại chỗ"]
        SCR_QG_03_M1 -->|"Lưu / Đóng"| SCR_QG_03

        SCR_QG_03 -->|"Bấm Sinh câu hỏi bằng AI"| SCR_QG_01["SCR-QG-01 & SCR-QG-01-M1: Tải bài giảng & Cấu hình sinh đề AI (FC.QLTN.TBG)<br/>• Tải file mới (.pdf/.docx/.txt <= 20MB) hoặc Modal Chọn từ Kho tài liệu lớp (SCR-QG-01-M1 / TT.01)<br/>• Nhập khoảng trang (<= 100 trang), Số câu (1-50), Tỷ lệ 3 mức Bloom (= 100%)<br/>• Bảng phân bổ số câu theo Chuẩn đầu ra CLO (BR-37, tổng bằng số câu yêu cầu)"]
        SCR_QG_01 --> DEC_QG_CONFIG{"Kiểm tra tệp &<br/>ràng buộc cấu hình"}
        DEC_QG_CONFIG -->|"Vi phạm"| ERR_QG_INPUT["E-QG-01: Sai định dạng / > 20MB • E-QG-02: PDF scan không có lớp văn bản<br/>E-QG-06: Lỗi font mã hóa > 30% • E-QG-03: Khoảng trang sai / > 100 trang<br/>E-QG-04: Tổng tỷ lệ Bloom != 100% • Hoặc vượt 20 lần sinh/tài liệu (NL.06)"]
        ERR_QG_INPUT --> SCR_QG_01

        DEC_QG_CONFIG -->|"Hợp lệ -> Đẩy vào hàng đợi"| SCR_QG_01_D1[["SCR-QG-01-D1: Ngăn kéo Theo dõi tiến độ sinh đề ngầm (FC.QLTN.TTD)<br/>Chạy bất đồng bộ (Tự retry tối đa 3 lần) • Sinh số câu tối đa nếu tài liệu ngắn (TT.01)<br/>• Lỗi sau 3 lần: Trạng thái 'Lỗi sinh đề' -> Nút 'Thử lại (Retry)' hoặc 'Hủy / Đổi file'<br/>• Thành công: Trạng thái 'Chờ duyệt' + Gửi thông báo in-app"]]

        SCR_QG_01_D1 -->|"Bấm Mở duyệt"| DEC_LOCK_15M{"Kiểm tra khóa chỉnh sửa<br/>độc quyền 15 phút"}
        DEC_LOCK_15M -->|"Đang có GV khác sửa"| ERR_QG_05["E-QG-05: Bộ câu hỏi đang được giảng viên khác chỉnh sửa.<br/>Mở ở chế độ Chỉ xem"]
        ERR_QG_05 --> SCR_QG_03
        DEC_LOCK_15M -->|"Cấp khóa 15:00 phút"| SCR_QG_02["SCR-QG-02: Duyệt & Chỉnh sửa Bộ câu hỏi (FC.QLTN.DUY & FC.QLTN.LNH)<br/>• Đồng hồ 15:00 • Modal Cảnh báo ở 02:00 & Gia hạn +15p tối đa 3 lần (SCR-QG-02-M2)<br/>• Modal Xác nhận thoát & tự lưu nháp khi còn thay đổi chưa lưu (SCR-QG-02-M3)<br/>• Sửa nội dung, 4-6 đáp án, lời giải thích, mức Bloom, Hộp chọn CLO + Nhãn căn cứ + 3 Cảnh báo gắn chuẩn"]
        SCR_QG_02 -->|"Câu trùng >= 90% ngân hàng"| SCR_QG_02_M1["SCR-QG-02-M1: Modal So sánh câu trùng lặp >= 90% (DUY.TT.02)<br/>Chọn: Ghi đè câu cũ / Giữ cả hai / Xóa câu mới"]
        SCR_QG_02_M1 -->|"Xác nhận xử lý"| SCR_QG_02
        SCR_QG_02 -->|"Mở SCR-QG-02-M4: Chọn Chương + Mục đích<br/>-> Bấm Lưu vào Ngân hàng đề"| DEC_SAVE_BANK{"SCR-QG-02-M4: Kiểm tra >= 1 câu,<br/>đủ đáp án đúng & đủ CLO?"}
        DEC_SAVE_BANK -->|"Thiếu đáp án đúng / Thiếu CLO"| ERR_QG_07_08["E-QG-07: Câu hỏi chưa chọn đáp án đúng<br/>E-QG-08: Câu hỏi chưa gắn chuẩn đầu ra (ở môn đã khai CLO)"]
        ERR_QG_07_08 --> SCR_QG_02
        DEC_SAVE_BANK -->|"Hợp lệ"| ACT_SAVED_BANK["Ghi vào Ngân hàng Bộ môn phiên bản v1 (FC.QLTN.LNH)<br/>Giải phóng khóa 15 phút • Chuyển trạng thái 'Đã duyệt'"]
        ACT_SAVED_BANK --> SCR_QG_03

        SCR_QG_03 -->|"Chọn câu hỏi -> Tạo bài kiểm tra"| SCR_QG_04["SCR-QG-04: Thiết lập Bài kiểm tra cho lớp (FC.QLTN.TBK)<br/>Nhập Tên bài thi, Thời gian làm bài (phút), Hạn nộp (Deadline), Hạn đóng (Close date >= Hạn nộp)<br/>Bảng cơ cấu đề theo Chương & Bloom • Bảng độ phủ CLO & Bộ lọc bổ sung câu theo CLO (BR-39)"]
        SCR_QG_04 -->|"Bấm Xuất bản bài thi"| SCR_QG_04_M1_END["SCR-QG-04-M1..M3: Modal Cảnh báo Đóng băng Snapshot & Xuất bản (FC.QLTN.XBN)<br/>Sao chép độc lập câu hỏi + đáp án + mã CLO sang bản chụp riêng của bài thi<br/>• Cảnh báo nếu có CLO 0 câu (Nút 'Vẫn xuất bản' / 'Quay lại bổ sung câu')<br/>• Sau xuất bản: Modal Đóng đề sớm (🚧 SCR-QG-04-M2) & Modal Sửa đáp án trên bản chụp (🚧 SCR-QG-04-M3)"]
    end

    subgraph SUB_QG_STUDENT ["2. LUỒNG SINH VIÊN — LÀM BÀI TÍNH GIỜ & XEM KẾT QUẢ THEO LOẠI ĐỀ"]
        DEC_ROLE_QG -->|"Sinh viên (Bài thi Đã xuất bản<br/>& Chưa qua Hạn đóng)"| SCR_QG_05A["SCR-QG-05A & SCR-QG-05A-M1: Làm bài Trắc nghiệm tính giờ & Modal Xác nhận Nộp (FC.QLTN.LAM)<br/>Đọc đề từ bản chụp Snapshot • Đồng hồ đếm ngược (Không dừng khi mất mạng BR-29)<br/>Bảng điều hướng câu hỏi Palette • Lưu đáp án tự động sau mỗi lần chọn"]
        SCR_QG_05A -->|"Xác nhận Nộp bài (SCR-QG-05A-M1)<br/>hoặc Hết giờ 00:00 tự động nộp"| PROC_GRADE_QUIZ[["Chấm điểm tự động (FC.QLTN.KQ — BR-27):<br/>Chỉ tính đúng khi chọn đủ và chỉ đúng toàn bộ tập đáp án đúng"]]
        PROC_GRADE_QUIZ --> DEC_QUIZ_TYPE{"Loại đề thi?<br/>(BR-30)"}
        DEC_QUIZ_TYPE -->|"Đánh giá quá trình (Quiz tuần)<br/>Hoặc Đề chính thức đã qua Hạn đóng"| SCR_QG_05B_OPEN_END["SCR-QG-05B: Xem Kết quả & Lời giải thích chi tiết (FC.QLTN.KQ)<br/>Hiển thị Điểm tổng kết, Số câu đúng theo mức Bloom, Đáp án đúng (highlight xanh)<br/>& Lời giải thích chi tiết (Đọc bản mới nhất từ ngân hàng BR-23)"]
        DEC_QUIZ_TYPE -->|"Đề thi chính thức<br/>& Chưa qua Hạn đóng"| SCR_QG_05B_LOCKED_END["SCR-QG-05B (Chế độ Bảo mật Đề thi chính thức — KQ.TT.01):<br/>Xác nhận đã nộp bài thành công • Giữ kín đáp án đúng và lời giải thích<br/>cho tới khi qua Hạn đóng của cả lớp hoặc Giảng viên đóng đề sớm"]
    end

    classDef errorNode fill:#fef2f2,stroke:#dc2626,stroke-width:2px,color:#991b1b;
    classDef devNode fill:#fffbeb,stroke:#d97706,stroke-width:2px,stroke-dasharray: 5 5,color:#92400e;
    class ERR_QG_INPUT,ERR_QG_05,ERR_QG_07_08 errorNode;
    class SCR_QG_03_M1 devNode;
```

---

### 4.4. Sơ đồ 4 — Luồng Phân hệ Chấm Bài Tự luận theo Barem Điểm (`MD.CBTL` — 9 FCs)

```mermaid
flowchart TD
    ENTRY_EG(["Từ SCR-03: Chọn Tab 6 - Bài tự luận"]) --> DEC_ROLE_EG{"Vai trò người dùng?"}

    subgraph SUB_EG_SETUP ["1. GIẢNG VIÊN THIẾT LẬP ĐỀ BÀI & BAREM ĐIỂM 10.0 GẮN CLO"]
        DEC_ROLE_EG -->|"Giảng viên: Tạo / Sửa bài tập"| SCR_EG_01["SCR-EG-01 & SCR-EG-01-M1: Thiết lập Đề bài & Cấu hình Barem điểm (FC.CBTL.TDB)<br/>• Nhập Tiêu đề, Nội dung đề bài, Đáp án mẫu, Hạn nộp, Hạn đóng (>= Hạn nộp), Hạn phúc khảo (1-30 ngày)<br/>• Công tắc Cho phép nộp ảnh bài viết tay OCR (TD.03) • Nút 'AI gợi ý tiêu chí barem' + Modal Xác nhận ghi đè (SCR-EG-01-M1)<br/>• Bảng 1-10 tiêu chí phân cấp (C1.1, C1.2...) bước nhảy 0.1 + Gắn CLO từng tiêu chí + Bảng độ phủ CLO /10.0<br/>• Lưu bản nháp (TD.02) • Tự động khóa sửa cấu trúc barem khi đã có >= 1 bài nộp (TD.04)"]
        SCR_EG_01 -->|"Bấm Xuất bản bài tập"| DEC_RUBRIC_VALID{"Tổng điểm barem = 10.0,<br/>1-10 tiêu chí & Hạn đóng >= Hạn nộp?"}
        DEC_RUBRIC_VALID -->|"Vi phạm"| ERR_EG_01["E-EG-01: Tổng điểm các tiêu chí phải bằng chính xác 10.0,<br/>từ 1-10 tiêu chí và mốc thời gian Hạn nộp / Hạn đóng hợp lệ"]
        ERR_EG_01 --> SCR_EG_01
        DEC_RUBRIC_VALID -->|"Hợp lệ"| ACT_EG_PUBLISHED["Bài tập Đã xuất bản -> Mở cổng nhận bài cho Sinh viên"]
    end

    subgraph SUB_EG_SUBMIT ["2. SINH VIÊN LÀM BÀI (AUTO-SAVE 30S) & NỘP BÀI 2 BƯỚC"]
        DEC_ROLE_EG -->|"Sinh viên: Mở bài tập"| SCR_EG_02["SCR-EG-02: Làm bài & Nộp bài Tự luận (FC.CBTL.LNB)<br/>Hiển thị đề bài & Barem công khai • Banner khôi phục bản nháp tự lưu 30s (TD.01)<br/>• Soạn văn bản trực tiếp (<= 50.000 ký tự, auto-save 30s) hoặc Tải tệp đính kèm (<= 20MB)"]
        SCR_EG_02 -->|"Tệp > 20MB / Sai định dạng"| ERR_EG_04["E-EG-04: Tệp vượt quá 20 MB hoặc không đúng định dạng cho phép"]
        ERR_EG_04 --> SCR_EG_02
        SCR_EG_02 -->|"Đã qua Hạn đóng / Đã khóa chấm"| ERR_EG_02_03_END["E-EG-03: Bài tập đã đóng nhận bài • E-EG-02: Bài đang/đã chấm không thể nộp lại"]
        SCR_EG_02 -->|"Bước 1: Bấm Nộp bài làm<br/>(Trước Hạn đóng, không rỗng)"| ACT_SUBMITTED["Trạng thái: Đã nộp (Phản hồi < 200ms)<br/>Gắn nhãn cam 'Nộp trễ' nếu nộp sau Hạn nộp nhưng trước Hạn đóng<br/>Cho phép bấm 'Nộp lại bài' qua Modal Xác nhận ghi đè bài cũ (SCR-EG-02-M1 / TD.02)"]
        ACT_SUBMITTED -->|"Bước 2: Modal Xác nhận khóa bài (SCR-EG-02-M2)<br/>hoặc Chạm mốc Hạn đóng (TD.03)"| PROC_AI_GRADE[["Khóa bài vĩnh viễn -> Trạng thái: Đang chấm (FC.CBTL.CTD)<br/>(SV chưa nộp khi qua Hạn đóng chuyển sang 'Không nộp bài' = 0.0đ)<br/>1. Nếu bài viết tay: Chạy OCR tiếng Việt (Gắn cờ vàng nếu OCR < 80% TD.01)<br/>2. Quét tương đồng nội bộ lớp (Gắn cờ đỏ 2 chiều nếu >= 80% TD.02)<br/>3. Cách ly chống Prompt Injection • Chấm từng tiêu chí kèm Bằng chứng (Evidence) & Nhận xét"]]
    end

    subgraph SUB_EG_GRADE ["3. GIẢNG VIÊN QUẢN LÝ TIẾN ĐỘ, THẨM ĐỊNH 2 CỘT, CÔNG BỐ & PHÚC KHẢO"]
        DEC_ROLE_EG -->|"Giảng viên: Quản lý bài nộp"| SCR_EG_03
        ACT_EG_PUBLISHED --> SCR_EG_03
        PROC_AI_GRADE -->|"Thành công -> Chờ GV duyệt<br/>Lỗi sau 3 lần retry -> Chấm lỗi (E-EG-06)"| SCR_EG_03["SCR-EG-03: Bảng điều khiển Tiến độ chấm & Danh sách bài nộp (FC.CBTL.QLC)<br/>• Thanh tiến độ chấm thời gian thực • Bộ lọc 10 trạng thái vòng đời & Cờ cảnh báo<br/>• Dòng bài 'Chấm lỗi' (E-EG-06): Nút 'Chấm lại bằng AI' (TD.01) & Nút 'Chấm thủ công' (TD.02)<br/>• Điểm sửa sau công bố được tự động BÔI ĐỎ kèm điểm cũ"]

        SCR_EG_03 -->|"Nhấp cờ đỏ 🚩 Nghi vấn đạo văn >= 80%"| SCR_EG_03_M2["🚧 SCR-EG-03-M2: Modal Đối chiếu Nghi vấn Đạo văn 2 cột (FC.CBTL.DCD)<br/>(Hiển thị cờ cảnh báo trên UI; bấm mở đối chiếu hiện 'Đang phát triển' trong GR2)<br/>So sánh song song Bài A ↔ Bài B, bôi đỏ đoạn trùng lặp, đánh dấu 'Đã thẩm định đạo văn'"]
        SCR_EG_03_M2 -->|"Mở chấm / Đã thẩm định"| SCR_EG_03

        SCR_EG_03 -->|"Chọn bài nộp để thẩm định /<br/>Chấm thủ công / Sửa điểm"| SCR_EG_04["SCR-EG-04 & SCR-EG-04-M1: Không gian Chấm bài 2 cột (FC.CBTL.KGC)<br/>• Cột trái: Văn bản bài làm tô màu câu bằng chứng cuộn đồng bộ theo tiêu chí C1.1, C1.2...<br/>(🚧 Khung soi ảnh quét viết tay OCR gốc Phóng to/Thu nhỏ/Xoay khi OCR < 80% — TD.01)<br/>• Cột phải: Thẻ tiêu chí barem, Điểm AI đề xuất, Hộp trích dẫn bằng chứng, Ô điểm GV chốt & Nhận xét<br/>• Modal Xác nhận khi chuyển bài trước/sau mà chưa lưu (SCR-EG-04-M1 / NL.04)<br/>• Lưu đánh giá -> 'Đã duyệt' (Hoặc sửa bài Đã công bố: Nhập lý do >= 10 ký tự -> Bôi đỏ điểm mới TD.03)"]
        SCR_EG_04 -->|"Lưu đánh giá & Quay lại"| SCR_EG_03

        SCR_EG_03 -->|"Bấm Duyệt tất cả & Công bố điểm"| SCR_EG_03_M1["SCR-EG-03-M1: Modal Phổ điểm & Xác nhận Công bố điểm (FC.CBTL.CBD)<br/>• Thống kê Điểm TB, Cao nhất, Thấp nhất & Biểu đồ Histogram 5 dải điểm<br/>• Tự động tách riêng & giữ lại các bài đang 'Chấm lỗi' / 'Đang chấm' để xử lý sau (TD.01)<br/>• Công bố các bài hợp lệ -> Chuyển sang 'Đã công bố', mở hạn phúc khảo 7 ngày & gửi thông báo SV"]
    end

    subgraph SUB_EG_RESULT ["4. SINH VIÊN XEM ĐIỂM KÈM BẰNG CHỨNG & LUỒNG PHÚC KHẢO"]
        SCR_EG_03_M1 -->|"Thông báo công bố điểm"| SCR_EG_05_END["SCR-EG-05: Xem Kết quả Điểm chi tiết & Bằng chứng trích dẫn (FC.CBTL.XPK)<br/>Hiển thị Tổng điểm /10.0, Điểm từng tiêu chí (Bôi đỏ nếu sửa sau công bố),<br/>Câu văn bằng chứng tô sáng trực tiếp trên bài làm & Nhận xét chi tiết từng tiêu chí"]
        SCR_EG_05_END -->|"Bấm Gửi yêu cầu phúc khảo<br/>(Quá hạn 7 ngày hoặc đã gửi 1 lần -> E-EG-05)"| SCR_EG_06["🚧 SCR-EG-06: Ngăn kéo Gửi đơn Phúc khảo trực tuyến (FC.CBTL.XPK)<br/>(Hiển thị nút Phúc khảo trên SCR-EG-05; bấm vào hiện 'Đang phát triển' trong GR2)<br/>Tích chọn >= 1 tiêu chí barem + Nhập giải trình 20-1.000 ký tự -> Chuyển sang 'Đang phúc khảo'"]
        SCR_EG_06 -->|"GV mở bài Đang phúc khảo"| SCR_EG_04_PK["🚧 SCR-EG-04-PK (Chế độ Xét duyệt Phúc khảo — FC.CBTL.GPK)<br/>Ghim Thẻ đơn phúc khảo đầu cột phải • GV chọn 'Chấp nhận sửa điểm' (Bôi đỏ điểm mới)<br/>hoặc 'Từ chối giữ nguyên điểm' + Nhập phản hồi >= 10 ký tự -> Chuyển sang 'Đã công bố lại'"]
        SCR_EG_04_PK --> SCR_EG_05_END
    end

    classDef errorNode fill:#fef2f2,stroke:#dc2626,stroke-width:2px,color:#991b1b;
    classDef devNode fill:#fffbeb,stroke:#d97706,stroke-width:2px,stroke-dasharray: 5 5,color:#92400e;
    class ERR_EG_01,ERR_EG_04,ERR_EG_02_03_END errorNode;
    class SCR_EG_03_M2,SCR_EG_06,SCR_EG_04_PK devNode;
```

---

### 4.5. Sơ đồ 5 — Luồng Phân hệ Lộ trình Học tập Cá nhân hóa (`MD.LTHT` — 8 FCs)

```mermaid
flowchart TD
    ENTRY_LP(["Từ SCR-03: Chọn Tab 7 (Lộ trình học) / Tab 8 (Báo cáo)"]) --> DEC_ROLE_LP{"Vai trò người dùng?"}

    subgraph SUB_LP_STUDENT ["1. LUỒNG SINH VIÊN — KHỞI TẠO MỤC TIÊU, TIMELINE TUẦN & KIỂM CHỨNG NĂNG LỰC (>= 70%)"]
        DEC_ROLE_LP -->|"Sinh viên"| DEC_HAS_PATH{"Đã có lộ trình<br/>Đang thực hiện?"}
        DEC_HAS_PATH -->|"Chưa có (Hoặc tạo lại từ SCR-LP-02-M1)"| DEC_PREREQ{"Kiểm tra điều kiện tiên quyết:<br/>1. Có >= 1 bài Quiz có điểm?<br/>2. Có tài liệu PDF số hóa?<br/>3. Còn lượt tạo X/3 > 0?"}
        DEC_PREREQ -->|"Chưa làm Quiz / Chưa có PDF"| ERR_LP_01_END["E-LP-01: Cần hoàn thành ít nhất 1 bài kiểm tra trắc nghiệm<br/>(Hoặc chờ GV cập nhật tài liệu số hóa NL.07) • Nút 'Đi đến danh sách bài kiểm tra'"]
        DEC_PREREQ -->|"Hết 0/3 lượt tạo trong kỳ"| ERR_LP_03["E-LP-03: Đã sử dụng hết số lần tạo lại lộ trình (Tối đa 3 lần/kỳ).<br/>Quay lại lộ trình hiện tại để dùng Tái cân bằng"]
        ERR_LP_03 --> SCR_LP_02
        DEC_PREREQ -->|"Đạt điều kiện"| SCR_LP_01["SCR-LP-01: Thiết lập Mục tiêu & Khởi tạo Lộ trình (FC.LTHT.TMT)<br/>Nhập Điểm mục tiêu (5.0-10.0, bước 0.5), Thời hạn (1-16 tuần), Quỹ giờ (1-40h/tuần)<br/>(Ngoài biên -> Báo lỗi E-LP-02)"]
        SCR_LP_01 --> DEC_FEASIBLE{"Kiểm tra tính khả thi:<br/>Số tuần × Số giờ >= Thời lượng<br/>ôn tập tối thiểu?"}
        DEC_FEASIBLE -->|"Thấp hơn ngưỡng"| ACT_WARN_FEASIBLE["SCR-LP-01-M1: Modal Cảnh báo tính khả thi (TD.01 / TD.02)<br/>Khuyến nghị tăng số giờ học mỗi tuần<br/>Chọn: 'Điều chỉnh lại mục tiêu' hoặc 'Vẫn tiếp tục tạo lộ trình'"]
        ACT_WARN_FEASIBLE -->|"Điều chỉnh lại"| SCR_LP_01
        ACT_WARN_FEASIBLE -->|"Vẫn tiếp tục"| PROC_GEN_LP
        DEC_FEASIBLE -->|"Khả thi"| PROC_GEN_LP[["Xử lý ngầm (~15 giây — CB.06..08):<br/>Phân tích câu hỏi làm sai đối chiếu trang tài liệu PDF -> Sinh lộ trình tuần<br/>• Lỗi sau 3 lần retry: Báo E-LP-04 kèm nút 'Thử lại' (Không trừ lượt X/3)<br/>• Thành công: Mở khóa Tuần 1 'Đang học', khóa Tuần 2+, lưu trữ bản cũ & trừ 1 lượt"]]

        PROC_GEN_LP --> SCR_LP_02
        DEC_HAS_PATH -->|"Đã có lộ trình"| SCR_LP_02["SCR-LP-02: Bảng điều khiển Lộ trình Học tập theo Tuần (FC.LTHT.TDT)<br/>• Header: Mục tiêu, Thanh tiến độ %, Nhãn Còn X/3 lượt tạo mới<br/>• Accordion Tuần học (4 trạng thái: Hoàn thành, Đang học, Cần ôn tập lại, Khóa 🔒)<br/>(Nhấp tuần đang Khóa -> Nhắc hoàn thành tuần hiện tại >= 70% NL.01)"]

        SCR_LP_02 -->|"Nhiệm vụ 1: Bấm thẻ Đọc tài liệu"| ACT_READ_PDF["SCR-LP-02-M0: Modal Trình xem PDF nhảy thẳng tới Trang bắt đầu X (Trang X-Y)<br/>Tự động đánh dấu '☑ Đã xem' cho Nhiệm vụ 1 (CB.05)"]
        ACT_READ_PDF -->|"Đóng PDF"| SCR_LP_02
        SCR_LP_02 -->|"Nhiệm vụ 2: Bấm câu hỏi gợi ý"| SCR_LP_02_D1["🚧 SCR-LP-02-D1: Ngăn kéo Trợ giảng AI theo ngữ cảnh tuần (FC.LTHT.HTG)<br/>(Hiển thị thẻ câu hỏi gợi ý trên UI; bấm vào hiện 'Đang phát triển' trong GR2)<br/>Ghim sẵn Chủ đề tuần & Trang X-Y • Chế độ Socratic không giải hộ đề kiểm chứng"]
        SCR_LP_02_D1 -->|"Đóng ngăn kéo"| SCR_LP_02
        SCR_LP_02 -->|"Bấm Tái cân bằng lộ trình<br/>(Khi trễ hạn tuần / Có tài liệu mới)"| ACT_REBALANCE["🚧 SCR-LP-02-M2: Tái cân bằng lộ trình thích ứng & Modal Gia hạn tuần (FC.LTHT.TCB)<br/>(Hiển thị Banner/Nút trên SCR-LP-02; bấm vào hiện 'Đang phát triển' trong GR2)<br/>Giữ nguyên tuần Hoàn thành & số lần trượt, phân bổ lại tuần còn lại, KHÔNG trừ lượt X/3"]
        ACT_REBALANCE --> SCR_LP_02
        SCR_LP_02 -->|"Bấm Tạo lại lộ trình mới /<br/>Xem lịch sử lộ trình cũ"| SCR_LP_02_M1_05["🚧 SCR-LP-02-M1 & SCR-LP-05: Modal Xác nhận Tạo lại & Ngăn kéo Lịch sử v1, v2 (FC.LTHT.TLL)<br/>(Hiển thị nút trên SCR-LP-02; bấm vào hiện 'Đang phát triển' trong GR2)<br/>Chỉ lưu trữ bản cũ và trừ 1 lượt sau khi bản mới v2/v3 sinh thành công (BR.TLL.02)"]
        SCR_LP_02_M1_05 --> SCR_LP_02

        SCR_LP_02 -->|"Nhiệm vụ 3: Bấm Bắt đầu<br/>kiểm chứng năng lực"| DEC_POOL_COUNT{"Đếm câu hỏi 'Đánh giá quá trình'<br/>của chủ đề trong MD.QLTN<br/>(Cách ly đề thi chính thức)"}
        DEC_POOL_COUNT -->|"< 5 câu hỏi"| ERR_LP_05["E-LP-05: Ngân hàng câu hỏi chủ đề chưa đủ 5 câu (NL.01)<br/>Bật nút dự phòng 'Tôi xác nhận đã đọc và nắm vững tài liệu'<br/>-> Đánh dấu Hoàn thành (Tự xác nhận), gỡ cờ Cần trợ giúp & mở khóa tuần kế tiếp"]
        ERR_LP_05 --> SCR_LP_02
        DEC_POOL_COUNT -->|">= 5 câu (Bốc ngẫu nhiên 5-10 câu)"| SCR_LP_03["SCR-LP-03 & SCR-LP-03-M0: Làm bài Kiểm chứng Năng lực & Modal Xác nhận Nộp/Thoát (FC.LTHT.KCN)<br/>Thời gian 15:00 phút • Lưu đáp án liên tục • Khôi phục phiên đang chạy nếu tải lại trang (NL.02)<br/>Tự động thu bài khi hết giờ 00:00 (TD.01)"]

        SCR_LP_03 -->|"Nộp bài kiểm chứng"| SCR_LP_03_M1["SCR-LP-03-M1: Modal Kết quả Kiểm chứng & Hướng dẫn Ôn tập (FC.LTHT.DGK)<br/>Chấm tự động thang 10 làm tròn ROUND_HALF_UP (Chuẩn đạt: >= 7.0/10 tức >= 70%)"]
        SCR_LP_03_M1 -->|"Đạt >= 7.0/10 (>= 70%)"| ACT_PASS_MASTERY["Chuyển chủ đề sang 'Hoàn thành' • Reset số lần trượt liên tiếp về 0<br/>Tự động gỡ cờ đỏ 'Cần trợ giúp' (nếu có) • Mở khóa tuần kế tiếp sang 'Đang học'"]
        SCR_LP_03_M1 -->|"Chưa đạt < 7.0/10 (< 70%)"| ACT_FAIL_MASTERY["E-LP-02: Chuyển chủ đề sang 'Cần ôn tập lại' • Giữ khóa tuần tiếp theo<br/>Chỉ dẫn chính xác tệp PDF & số trang cần đọc lại cho từng câu làm sai (NL.01)<br/>• Nếu trượt liên tiếp >= 3 lần: Tự động gắn cờ đỏ '🚩 Cần trợ giúp' gửi GV & hiện thông báo trấn an (NL.02)"]
        ACT_PASS_MASTERY --> SCR_LP_02
        ACT_FAIL_MASTERY --> SCR_LP_02
    end

    subgraph SUB_LP_TEACHER ["2. LUỒNG GIẢNG VIÊN — GIÁM SÁT LỘ TRÌNH LỚP HỌC & BIỂU ĐỒ NHIỆT (READ-ONLY)"]
        DEC_ROLE_LP -->|"Giảng viên phụ trách lớp"| SCR_LP_04_END["🚧 SCR-LP-04 & SCR-LP-04-D1: Bảng Giám sát Lộ trình Lớp & Drawer Chi tiết SV - Read-only (FC.LTHT.GSL)<br/>(Hiển thị giao diện trên UI; thao tác chuyên sâu báo 'Đang phát triển' trong GR2)<br/>• 3 Thẻ KPI: Số SV đã tạo lộ trình, Tiến độ hoàn thành TB, Số SV Cần trợ giúp (At-risk)<br/>• Biểu đồ nhiệt (Heatmap) tỷ lệ trượt theo chủ đề + Cảnh báo kho đề < 15 câu / < 5 câu (E-LP-05)<br/>• Bảng mức làm chủ theo Chuẩn đầu ra CLO của lớp (BR.GSL.04)<br/>• Bảng danh sách SV (Ưu tiên cờ đỏ 🚩 Cần trợ giúp lên đầu) + Drawer xem chi tiết lộ trình SV (SCR-LP-04-D1)<br/>• Empty state tích cực khi 0 SV bị kẹt: 'Tuyệt vời! Hiện không có sinh viên nào cần hỗ trợ'"]
    end

    classDef errorNode fill:#fef2f2,stroke:#dc2626,stroke-width:2px,color:#991b1b;
    classDef devNode fill:#fffbeb,stroke:#d97706,stroke-width:2px,stroke-dasharray: 5 5,color:#92400e;
    class ERR_LP_01_END,ERR_LP_03,ERR_LP_05,ACT_FAIL_MASTERY errorNode;
    class SCR_LP_02_D1,ACT_REBALANCE,SCR_LP_02_M1_05,SCR_LP_04_END devNode;
```

---

## 5. Ma trận Truy vết 100% Chức năng (46/46 FCs) & 47 Mã Ngoại lệ (`E-*`)

| Phân hệ | Số FC | Danh sách Mã FC đã phủ trong User Flow | Danh sách Mã lỗi (`E-*`) đã phủ trong User Flow |
| :--- | :---: | :--- | :--- |
| **`MD.AUTH`** | **4/4** | `FC.AUTH.DNH`, `FC.AUTH.DMK`, `FC.AUTH.CPT`, `FC.AUTH.QLT` | `E-AU-01`, `E-AU-02`, `E-AU-03`, `E-AU-04`, `E-AU-05`, `E-AU-06`, `E-AU-07`, `E-AU-08` (8 mã) |
| **`MD.LMSC`** | **8/8** | `FC.LMSC.DMH`, `FC.LMSC.MLH`, `FC.LMSC.GDS`, `FC.LMSC.KGL`, `FC.LMSC.CHH`, `FC.LMSC.DMC`, `FC.LMSC.CDR`, `FC.LMSC.TLH` | `E-LM-01` .. `E-LM-15` (15 mã) |
| **`MD.TGAR`** | **7/7** | `FC.TGAR.KTT`, `FC.TGAR.QLP`, `FC.TGAR.HDS`, `FC.TGAR.TDP`, `FC.TGAR.DGP` (`🚧`), `FC.TGAR.TKV` (`🚧`), `FC.TGAR.GHM` (`🚧`) | `E-TR-01`, `E-TR-02`, `E-TR-03`, `E-TR-04`, `E-TR-05` (5 mã) |
| **`MD.QLTN`** | **10/10** | `FC.QLTN.TBG`, `FC.QLTN.TTD`, `FC.QLTN.DUY`, `FC.QLTN.LNH`, `FC.QLTN.TKN`, `FC.QLTN.SCH` (`🚧`), `FC.QLTN.TBK`, `FC.QLTN.XBN`, `FC.QLTN.LAM`, `FC.QLTN.KQ` | `E-QG-01`, `E-QG-02`, `E-QG-03`, `E-QG-04`, `E-QG-05`, `E-QG-06`, `E-QG-07`, `E-QG-08` (8 mã) |
| **`MD.CBTL`** | **9/9** | `FC.CBTL.TDB`, `FC.CBTL.LNB`, `FC.CBTL.CTD`, `FC.CBTL.QLC`, `FC.CBTL.DCD` (`🚧`), `FC.CBTL.KGC`, `FC.CBTL.CBD`, `FC.CBTL.XPK`, `FC.CBTL.GPK` (`🚧`) | `E-EG-01`, `E-EG-02`, `E-EG-03`, `E-EG-04`, `E-EG-05`, `E-EG-06` (6 mã) |
| **`MD.LTHT`** | **8/8** | `FC.LTHT.TMT`, `FC.LTHT.TDT`, `FC.LTHT.HTG` (`🚧`), `FC.LTHT.KCN`, `FC.LTHT.DGK`, `FC.LTHT.TCB` (`🚧`), `FC.LTHT.TLL` (`🚧`), `FC.LTHT.GSL` (`🚧`) | `E-LP-01`, `E-LP-02`, `E-LP-03`, `E-LP-04`, `E-LP-05` (5 mã) |
| **TỔNG CỘNG** | **46/46** | **100% Chức năng (28 FC Đã phát triển + 18 FC hiển thị UI `"Đang phát triển"`)** | **47/47 Mã lỗi nghiệp vụ** |
