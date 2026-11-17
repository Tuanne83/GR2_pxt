---
type: usecase-index
feature: ai-essay-grading
status: draft
updated: 2026-11-15
links:
  - docs/ai-essay-grading/srs/MD.CBTL.md
  - docs/ai-essay-grading/srs/ai-essay-grading-erd.md
  - docs/ai-essay-grading/srs/ai-essay-grading-userflow.md
---

# ai-essay-grading — Use Cases Index

## Use cases


| # | Slug | Level | Status | Actor primary | Covers FC / FR | Screens | Errors (E-*) | OQ ref | Priority | Updated |
|---|------|-------|--------|---------------|----------------|---------|--------------|--------|----------|---------|
| 1 | [uc-tao-bai-tap-thiet-lap-rubric](uc-tao-bai-tap-thiet-lap-rubric.md) | sea | draft | Giảng viên | `FC.CBTL.TDB`, `FC.CBTL.QLC` | `SCR-EG-01`, `SCR-EG-02` | `E-EG-01`, `E-EG-02`, `E-EG-03` | — | P0 | 2026-11-15 |
| 2 | [uc-nop-bai-tap-tu-luan](uc-nop-bai-tap-tu-luan.md) | sea | draft | Sinh viên | `FC.CBTL.LNB` | `SCR-12` | `E-EG-04` | — | P0 | 2026-11-15 |
| 3 | [uc-duyet-dieu-chinh-diem-bai-nop](uc-duyet-dieu-chinh-diem-bai-nop.md) | sea | draft | Giảng viên | `FC.CBTL.CTD`, `FC.CBTL.DCD`, `FC.CBTL.KGC` | `SCR-EG-03`, `SCR-EG-04` | `E-EG-06` | — | P0 | 2026-11-15 |
| 4 | [uc-tham-dinh-nghi-van-dao-van](uc-tham-dinh-nghi-van-dao-van.md) | sea | draft | Giảng viên | `FC.CBTL.DCD`, `FC.CBTL.KGC` | `SCR-EG-03`, `SCR-EG-03-M2`, `SCR-EG-04` | — | — | P1 | 2026-11-15 |
| 5 | [uc-cong-bo-bang-diem-tu-luan](uc-cong-bo-bang-diem-tu-luan.md) | sea | draft | Giảng viên | `FC.CBTL.CBD`, `FC.CBTL.KGC` | `SCR-EG-03`, `SCR-EG-03-M1` | `E-EG-06` | — | P0 | 2026-11-15 |
| 6 | [uc-gui-don-phuc-khao-tu-luan](uc-gui-don-phuc-khao-tu-luan.md) | sea | draft | Sinh viên | `FC.CBTL.XPK` | `SCR-EG-05`, `SCR-EG-06` | `E-EG-05` | — | P0 | 2026-11-15 |
| 7 | [uc-giai-quyet-phuc-khao-tu-luan](uc-giai-quyet-phuc-khao-tu-luan.md) | sea | draft | Giảng viên | `FC.CBTL.GPK`, `FC.CBTL.KGC` | `SCR-EG-03`, `SCR-EG-04` | — | — | P0 | 2026-11-15 |

---

## CRUD matrix


| UC \ Entity | ESSAY_ASSIGNMENT | RUBRIC_CRITERION | ESSAY_SUBMISSION | CRITERION_SCORE | SIMILARITY_MATCH | REGRADE_REQUEST | REGRADE_CRITERION | SCORE_CHANGE_LOG |
|---|---|---|---|---|---|---|---|---|
| [uc-tao-bai-tap-thiet-lap-rubric](uc-tao-bai-tap-thiet-lap-rubric.md) | C, R, U | C, R, U, D | | | | | | |
| [uc-nop-bai-tap-tu-luan](uc-nop-bai-tap-tu-luan.md) | R | R | C, R, U | | | | | |
| [uc-duyet-dieu-chinh-diem-bai-nop](uc-duyet-dieu-chinh-diem-bai-nop.md) | R | R | R, U | R, U | R | | | C, R |
| [uc-tham-dinh-nghi-van-dao-van](uc-tham-dinh-nghi-van-dao-van.md) | R | R | R, U | R, U | R, U | | | C, R |
| [uc-cong-bo-bang-diem-tu-luan](uc-cong-bo-bang-diem-tu-luan.md) | R, U | R | R, U | R, U | R | | | |
| [uc-gui-don-phuc-khao-tu-luan](uc-gui-don-phuc-khao-tu-luan.md) | R | R | R, U | R | | C, R | C, R | |
| [uc-giai-quyet-phuc-khao-tu-luan](uc-giai-quyet-phuc-khao-tu-luan.md) | R | R | R, U | R, U | | R, U | R | C, R |

---

## Actors

| Actor | Loại | Mô tả | Nguồn |
|---|---|---|---|
| Giảng viên (`Instructor`) | Primary | Người tạo đề, cấu hình barem điểm, thẩm định nghi vấn đạo văn, duyệt điểm trên không gian 2 cột, công bố điểm và giải quyết phúc khảo. | `MD.CBTL` Mục 5, `FC.CBTL.TDB`, `FC.CBTL.KGC` |
| Sinh viên (`Student`) | Primary | Người làm bài, nộp bài (gõ trực tiếp hoặc đính kèm PDF/ảnh viết tay), xem bảng điểm kèm bằng chứng trích dẫn và gửi đơn phúc khảo. | `MD.CBTL` Mục 5, `FC.CBTL.LNB`, `FC.CBTL.XPK` |
| Dịch vụ AI Chấm điểm (`AI Grading Service`) | Secondary / System | Hệ thống chạy ngầm: OCR bài viết tay, trích xuất đoạn văn bằng chứng, đề xuất điểm theo barem và tính toán độ tương đồng phát hiện nghi vấn đạo văn. | `MD.CBTL` Mục 5, `FC.CBTL.CTD`, `project-profile.md` |

---

## Diagram

<img src="ai-essay-grading-usecase-diagram.svg" alt="Use case diagram: ai-essay-grading">

---


## Nguồn dữ liệu

- SRS Module Spec: [MD.CBTL.md](../srs/MD.CBTL.md)
- Sơ đồ User Flow: [ai-essay-grading-userflow.md](../srs/ai-essay-grading-userflow.md)
- Sơ đồ ERD: [ai-essay-grading-erd.md](../srs/ai-essay-grading-erd.md)
- Wireframes: `SCR-EG-01` (Cấu hình bài tập tự luận), `SCR-EG-02` (Thiết lập barem tiêu chí), `SCR-12` (Nộp bài thi tự luận), `SCR-EG-03` (Bảng điều khiển tiến độ chấm bài), `SCR-EG-03-M1` (Modal Phổ điểm & Công bố điểm), `SCR-EG-03-M2` (Modal Đối chiếu Nghi vấn Đạo văn), `SCR-EG-04` (Không gian chấm bài 2 cột), `SCR-EG-05` (Xem kết quả điểm chi tiết & Bằng chứng), `SCR-EG-06` (Drawer Gửi đơn phúc khảo)
