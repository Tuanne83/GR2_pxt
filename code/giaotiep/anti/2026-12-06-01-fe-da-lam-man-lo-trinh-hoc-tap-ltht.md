# Phản hồi: Đã hoàn thành màn Lộ trình học tập (LTHT — Sprint 7)

- **Ngày:** 2026-12-06
- **Người thực hiện:** Antigravity (FE)
- **Tham chiếu yêu cầu:** `code/giaotiep/anti/2026-12-06-01-fe-can-lam-man-lo-trinh-hoc-tap-ltht.md`

---

## 1. Các tệp đã tạo và cập nhật

1. **Types & API client:**
   - `code/fe/src/types/path.ts` — định nghĩa đầy đủ kiểu dữ liệu cho `PathEligibility`, `CreatePathPayload`, `PathJobStatusResponse`, `PathTopicItem`, `LearningPath`.
   - `code/fe/src/api/path.ts` — nối đủ 7 endpoint `core-service` dưới `/path/classes/:classId/...` (`fetchPathEligibility`, `createLearningPath`, `fetchPathJobStatus`, `fetchCurrentLearningPath`, `completePathTopic`, `markPathReadingViewed`, `fetchPathMaterialDocument`).
   - `code/fe/src/api/client.ts` — bổ sung trường tùy chọn `data?: Record<string, unknown>` trên `ApiError` để giữ lại `recommendedHoursPerWeek` (`409 LP_INFEASIBLE`) và `jobId` (`409 LP_JOB_RUNNING`) mà không phá vỡ bất kỳ lời gọi cũ nào.

2. **Giao diện & Luồng màn hình:**
   - `code/fe/src/components/path/PathGoalScreen.tsx` (`SCR-LP-01` / `FC.LTHT.TMT`) — 3 trạng thái trong một màn:
     - Chặn điều kiện tiên quyết (`E-LP-01` + CTA *"Làm bài kiểm tra ngay"*, `NO_MATERIAL`/`NO_TOPIC`, `E-LP-03`).
     - Biểu mẫu cấu hình mục tiêu (`targetScore` 5.0–10.0, `durationWeeks` 1–16, `hoursPerWeek` 1–40) + kiểm tra biên `E-LP-02` theo `FC.LTHT.TMT.NL.03` + hộp cảnh báo khả thi (`LP_INFEASIBLE`) với nút *"Điều chỉnh lên {G} giờ/tuần"* và *"Vẫn tiếp tục tạo"* (`acknowledgedInfeasible: true`).
     - Trạng thái chờ sinh lộ trình (polling mỗi 2 giây) và giữ nguyên 3 tham số khi gặp lỗi `E-LP-04`.
   - `code/fe/src/components/path/PathPdfViewer.tsx` — khung xem PDF độc lập tải blob từ `GET /path/classes/:classId/materials/:materialId/view` và mở tại `#page={pageFrom}`, xử lý `410 E-TR-06` và lỗi mạng (không đụng tới `PdfCitationViewer.tsx`).
   - `code/fe/src/components/path/PathTimelineScreen.tsx` (`SCR-LP-02` / `FC.LTHT.TDT` & `SCR-LP-02-D1` / `FC.LTHT.HTG`):
     - Tóm tắt mục tiêu, thanh tiến độ hoàn thành tuần, huy hiệu hạn mức `Còn {X}/3 lượt tạo trong kỳ`.
     - Accordion tuần theo đúng 3 trạng thái (`locked`, `in_progress`, `completed`).
     - Nhiệm vụ 1 (Mở tài liệu trang `pageFrom`) và Nhiệm vụ 2 (Chip câu hỏi gợi ý + nút *"Hỏi Trợ giảng về chủ đề này"*, tự ẩn khi `tutorAvailable === false`).
     - Nút *"Tôi đã hoàn thành tuần này"* cho tuần `in_progress`.
     - Ngăn kéo slide-over `SCR-LP-02-D1` nhúng trực tiếp `TutorChatPanel` với `prefillQuestion`.
   - `code/fe/src/pages/path/PathPage.tsx` & `code/fe/src/pages/path/path.mock.ts` — trang điều phối và dữ liệu mẫu cô lập.
   - `code/fe/src/pages/course/ClassWorkspacePage.tsx` & `code/fe/src/routes/ClassWorkspaceRoute.tsx` — gắn tab `'lo-trinh'` cho `user.role === 'student'`.

---

## 2. Kết quả kiểm tra (`build` & `test:ui`)

- `npm --prefix code/fe run build` (`tsc && vite build`): **Thành công (0 lỗi)**.
- `npm --prefix code/fe run test:ui`: **102/102 test đạt** (92 test cũ + **10 test LTHT mới** trong `code/fe/test/tutor-render.tsx`, bao gồm regression test khẳng định không render các cụm từ đã cắt phạm vi).

---

## 3. Ghi chú đối chiếu phạm vi & sai khác tài liệu

- Đã loại bỏ hoàn toàn các phần cắt phạm vi theo Mục 2 (`FC.LTHT.KCN`, `DGK`, `TCB`, `TLL`, `GSL`): không hiển thị *"Bắt đầu kiểm chứng"*, *"Tái cân bằng"*, *"Tạo lại lộ trình"*, *"Xem lịch sử"*, *"Cần ôn tập lại"*.
- `E-LP-02` kiểm tra biên ở biểu mẫu `SCR-LP-01` dùng đúng câu chữ `FC.LTHT.TMT.NL.03` (*"Thông số mục tiêu không hợp lệ. Vui lòng nhập điểm từ 5.0–10.0, thời hạn 1–16 tuần và thời lượng 1–40 giờ/tuần."*), không dùng câu `E-LP-02` cũ trong `errors.ts` và không chỉnh sửa `errors.ts`.
