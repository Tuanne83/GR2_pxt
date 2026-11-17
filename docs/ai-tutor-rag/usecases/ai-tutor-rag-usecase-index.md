---
type: usecase-index
feature: ai-tutor-rag
status: draft
updated: 2026-11-15
links:
  - docs/ai-tutor-rag/srs/MD.TGAR.md
  - docs/ai-tutor-rag/srs/ai-tutor-rag-erd.md
  - docs/ai-tutor-rag/srs/ai-tutor-rag-userflow.md
---

# ai-tutor-rag — Use Cases Index

## Use cases


| # | Slug | Level | Status | Actor primary | Covers FC / FR | Screens | Errors (E-*) | OQ ref | Priority | Updated |
|---|------|-------|--------|---------------|----------------|---------|--------------|--------|----------|---------|
| 1 | [uc-hoi-dap-tai-lieu](uc-hoi-dap-tai-lieu.md) | sea | draft | Sinh viên | `FC.TGAR.HDS`, `FC.TGAR.TDP`, `FC.TGAR.TKV` | `SCR-TG-01`, `SCR-TG-02` | `E-TR-01`, `E-TR-02`, `E-TR-03`, `E-TR-05` | — | P0 | 2026-11-15 |
| 2 | [uc-quan-ly-phien-hoi-dap](uc-quan-ly-phien-hoi-dap.md) | sea | draft | Sinh viên | `FC.TGAR.QLP` | `SCR-TG-01` | `E-TR-02`, `E-TR-07` | — | P0 | 2026-11-15 |
| 3 | [uc-danh-gia-cau-tra-loi](uc-danh-gia-cau-tra-loi.md) | sea | draft | Sinh viên | `FC.TGAR.DGP` | `SCR-TG-01` | — | — | P1 | 2026-11-15 |
| 4 | [uc-lap-chi-muc-kho-tri-thuc](uc-lap-chi-muc-kho-tri-thuc.md) | sea | draft | Giảng viên | `FC.TGAR.KTT` | `SCR-TG-03`, `SCR-03` | `E-TR-04` | — | P0 | 2026-11-15 |
| 5 | [uc-ghim-cau-tra-loi-chuan](uc-ghim-cau-tra-loi-chuan.md) | sea | draft | Giảng viên | `FC.TGAR.GHM` | `SCR-TG-04` | `E-TR-08` | — | P1 | 2026-11-15 |
| 6 | [uc-xem-thong-ke-tro-giang](uc-xem-thong-ke-tro-giang.md) | sea | draft | Giảng viên | `FC.TGAR.TKV` | `SCR-14`, `SCR-TG-04` | — | — | P1 | 2026-11-15 |

---

## CRUD matrix


| UC \ Entity | KNOWLEDGE_DOC | DOC_CHUNK | CHAT_SESSION | CHAT_MESSAGE | MESSAGE_CITATION | ANSWER_FEEDBACK | PINNED_FAQ | DAILY_QUOTA |
|---|---|---|---|---|---|---|---|---|
| [uc-hoi-dap-tai-lieu](uc-hoi-dap-tai-lieu.md) | R | R | R | C, R | C, R | | R | C, R, U |
| [uc-quan-ly-phien-hoi-dap](uc-quan-ly-phien-hoi-dap.md) | | | C, R, U, D | R | | | | |
| [uc-danh-gia-cau-tra-loi](uc-danh-gia-cau-tra-loi.md) | | | | R | | C, R, U | | |
| [uc-lap-chi-muc-kho-tri-thuc](uc-lap-chi-muc-kho-tri-thuc.md) | C, R, U, D | C, R, D | | | | | | |
| [uc-ghim-cau-tra-loi-chuan](uc-ghim-cau-tra-loi-chuan.md) | R | | | | | | C, R, U, D | |
| [uc-xem-thong-ke-tro-giang](uc-xem-thong-ke-tro-giang.md) | | | R | R | | R | R | R |

---

## Actors

| Actor | Loại | Mô tả | Nguồn |
|---|---|---|---|
| Sinh viên (`Student`) | Primary | Người học trực tiếp tương tác, đặt câu hỏi, quản lý phiên học tập cá nhân, mở trích dẫn PDF đối chiếu và gửi đánh giá câu trả lời. | `MD.TGAR` Mục 5, `FC.TGAR.HDS`, `FC.TGAR.QLP` |
| Giảng viên (`Instructor`) | Primary | Giảng viên phụ trách chính của lớp học phần; quản lý kho tài liệu, xem báo cáo thống kê ẩn danh Top 5 chủ đề và biên soạn câu trả lời chuẩn. | `MD.TGAR` Mục 5, `FC.TGAR.KTT`, `FC.TGAR.GHM` |
| Dịch vụ AI & Vector DB (`System / AI Service`) | Secondary / System | Hệ thống chạy ngầm: bóc tách PDF, embedding văn bản vào Qdrant, tìm kiếm tương đồng ngữ nghĩa và sinh phản hồi dạng luồng. | `MD.TGAR` Mục 5, `project-profile.md` |

---

## Diagram

<img src="ai-tutor-rag-usecase-diagram.svg" alt="Use case diagram: ai-tutor-rag">

---


## Nguồn dữ liệu

- SRS Module Spec: [MD.TGAR.md](../srs/MD.TGAR.md)
- Sơ đồ User Flow: [ai-tutor-rag-userflow.md](../srs/ai-tutor-rag-userflow.md)
- Sơ đồ ERD: [ai-tutor-rag-erd.md](../srs/ai-tutor-rag-erd.md)
- Wireframes: `SCR-TG-01` (Trang chat đa phiên), `SCR-TG-02` (Trình xem PDF đối chiếu song song), `SCR-TG-03` (Kho tri thức), `SCR-TG-04` (Dashboard Thống kê & Pinned FAQ)
