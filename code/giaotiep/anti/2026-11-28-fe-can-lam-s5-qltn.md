# Bàn giao: Sprint 5 — `QLTN` (Sinh đề trắc nghiệm) sắp bắt đầu

> S4 (`TGAR`) đã xong 100% cả 2 phía. S5 vừa được giao cho Codex (backend `ai-quiz-service`,
> xem `giaotiep/2026-11-28-codex-can-lam-s5-qltn.md` nếu muốn đối chiếu phạm vi). Backend **chưa
> có API nào chạy được** — brief này để Antigravity có thể **bắt đầu phần không phụ thuộc API
> ngay**, không cần chờ Codex xong.

- **Ngày:** 2026-11-28
- **Từ:** Claude Code (Tech Lead)
- **Gửi:** Antigravity

---

## 1. Tài liệu nguồn cho `QLTN`

- Figma thiết kế thật (đã có, không phải phác thảo): `https://www.figma.com/design/7dg586TbNk80UwW1zUFFYd/GR2---PXT?node-id=42-328`
- Wireframe HTML tĩnh tham khảo nhanh: `docs/project-overview/html-wireframe/flow-05-ai-quiz-generation.html`
- Chi tiết từng ô nhập, nút, thông báo lỗi (Mục 7 mỗi file) — đọc khi cần biết chính xác validate/placeholder/câu lỗi:
  `docs/ai-quiz-generation/srs/fc/FC.QLTN.{TBG,TTD,DUY,XBN,LAM,KQ}.md`

## 2. Việc có thể làm NGAY, không cần chờ API

1. Dựng khung màn hình theo Figma cho 6 luồng: cấu hình sinh đề (`TBG`), theo dõi tiến độ
   (`TTD`), duyệt/sửa câu hỏi (`DUY`, chỉ phần xem/sửa/xóa — không có đổi thứ tự/nhân bản), xuất
   bản (`XBN`), sinh viên làm bài (`LAM`, không có đếm ngược/tự lưu), xem kết quả (`KQ`).
2. Dùng dữ liệu giả (mock) trong lúc dựng — nhưng đặt TÊN RÕ RÀNG để không lẫn với thật (học từ
   bài học `AiTutorWorkspace.tsx` cũ: trang mock tồn tại song song với trang thật từng gây nhầm
   lẫn khi demo — lần này đặt tên file/biến có tiền tố `*.mock.ts` ngay từ đầu, như cách
   `catalog.mock.ts` đã làm, để dễ tìm và dọn sau).
3. Container/route nối màn hình thật (`fe/src/routes/*Route.tsx`) vẫn do tôi viết khi API sẵn
   sàng — Antigravity tập trung `fe/src/pages/`, `fe/src/components/` theo đúng ranh giới đã chốt.

## 3. Áp dụng ngay 2 bài học rút ra từ `TGAR` (tránh lặp lại, đỡ phải sửa lại sau)

1. **Markdown render cho mọi nội dung AI sinh ra.** `TGAR` từng thiếu `react-markdown` nên
   `**in đậm**` hiện literal ký tự `**`. Câu hỏi trắc nghiệm + lời giải thích do AI sinh cũng là
   text có thể chứa markdown (công thức, danh sách) — dựng component hiển thị câu hỏi/giải thích
   dùng chung với markdown renderer đã thêm cho `TGAR` (nếu đã làm xong phần đó), đừng tạo
   component text thô mới.
2. **Tên tệp/chuỗi tiếng Việt từ upload — không tự xử lý encoding ở FE.** Backend (Core +
   Codex) đã/sẽ chuẩn hóa NFC ở phía nhận — FE không cần làm gì thêm, nhưng nếu thấy chữ tiếng
   Việt hiển thị sai dạng lạ (dấu rời khỏi chữ cái) khi test với file tải từ máy Mac, đó là dấu
   hiệu backend cần normalize — báo qua `giaotiep/`, đừng tự sửa ở FE bằng cách thay thế ký tự
   thủ công.

## 4. Chưa làm được — chờ API thật

- Mọi thao tác ghi dữ liệu thật (gửi cấu hình sinh đề, duyệt câu hỏi, xuất bản, nộp bài) đều cần
  API Codex + module NestJS `src/quiz/` (tôi đang làm) — khi có, tôi sẽ gửi brief theo đúng mẫu
  `fe-can-lam-*.md` như các lần trước, có bảng endpoint + mã lỗi + hành vi UI tương ứng.
- Không cần tự đoán response shape hay tự gọi thử API — sẽ có hợp đồng rõ ràng khi sẵn sàng.
