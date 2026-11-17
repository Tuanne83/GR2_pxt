---
type: usecase-index
feature: ai-learning-path
status: draft
updated: 2026-11-15
links:
  - docs/ai-learning-path/srs/MD.LTHT.md
  - docs/ai-learning-path/srs/ai-learning-path-erd.md
  - docs/ai-learning-path/srs/ai-learning-path-userflow.md
---

# ai-learning-path — Use Cases Index

## Use cases


| # | Slug | Level | Status | Actor primary | Covers FC / FR | Screens | Errors (E-*) | OQ ref | Priority | Updated |
|---|------|-------|--------|---------------|----------------|---------|--------------|--------|----------|---------|
| 1 | [uc-thiet-lap-khoi-tao-lo-trinh](uc-thiet-lap-khoi-tao-lo-trinh.md) | sea | draft | Sinh viên | `FC.LTHT.TMT` | `SCR-LP-01` | `E-LP-01`, `E-LP-02`, `E-LP-03`, `E-LP-04` | — | P0 | 2026-11-15 |
| 2 | [uc-theo-doi-thuc-hien-lo-trinh](uc-theo-doi-thuc-hien-lo-trinh.md) | sea | draft | Sinh viên | `FC.LTHT.TDT`, `FC.LTHT.HTG` | `SCR-LP-02` | `E-LP-02` | — | P0 | 2026-11-15 |
| 3 | [uc-kiem-chung-nang-luc-chang](uc-kiem-chung-nang-luc-chang.md) | sea | draft | Sinh viên | `FC.LTHT.KCN`, `FC.LTHT.DGK` | `SCR-LP-02`, `SCR-LP-03` | `E-LP-02`, `E-LP-05`, `E-LP-06` | — | P0 | 2026-11-15 |
| 4 | [uc-tai-can-bang-lo-trinh](uc-tai-can-bang-lo-trinh.md) | sea | draft | Sinh viên | `FC.LTHT.TCB` | `SCR-LP-02` | `E-LP-02`, `E-LP-04` | — | P1 | 2026-11-15 |
| 5 | [uc-tao-lai-lo-trinh-moi](uc-tao-lai-lo-trinh-moi.md) | sea | draft | Sinh viên | `FC.LTHT.TLL` | `SCR-LP-02` | `E-LP-03`, `E-LP-04` | — | P1 | 2026-11-15 |
| 6 | [uc-giam-sat-lo-trinh-lop-hoc](uc-giam-sat-lo-trinh-lop-hoc.md) | sea | draft | Giảng viên | `FC.LTHT.GSL` | `SCR-14` | — | — | P1 | 2026-11-15 |

---

## CRUD matrix


| UC \ Entity | LEARNING_PATH | PATH_JOB | PATH_TOPIC | MASTERY_ATTEMPT | MASTERY_ANSWER |
|---|---|---|---|---|---|
| [uc-thiet-lap-khoi-tao-lo-trinh](uc-thiet-lap-khoi-tao-lo-trinh.md) | C, R | C, R, U | C, R | | |
| [uc-theo-doi-thuc-hien-lo-trinh](uc-theo-doi-thuc-hien-lo-trinh.md) | R | | R, U | R | |
| [uc-kiem-chung-nang-luc-chang](uc-kiem-chung-nang-luc-chang.md) | R, U | | R, U | C, R, U | C, R |
| [uc-tai-can-bang-lo-trinh](uc-tai-can-bang-lo-trinh.md) | R, U | C, R, U | R, U | R | |
| [uc-tao-lai-lo-trinh-moi](uc-tao-lai-lo-trinh-moi.md) | C, R, U (Archive) | C, R, U | C, R | R | |
| [uc-giam-sat-lo-trinh-lop-hoc](uc-giam-sat-lo-trinh-lop-hoc.md) | R | | R | R | R |

---

## Actors

| Actor | Loại | Mô tả | Nguồn |
|---|---|---|---|
| Sinh viên (`Student`) | Primary | Người học thiết lập mục tiêu, học theo tuần, đọc bài giảng, làm bài kiểm chứng năng lực và tái cân bằng lộ trình. | `MD.LTHT` Mục 5, `FC.LTHT.TMT`, `FC.LTHT.TDT` |
| Giảng viên (`Instructor`) | Primary | Giảng viên phụ trách chính của lớp; theo dõi tiến độ toàn lớp, lọc sinh viên có cờ đỏ Cần trợ giúp và xem biểu đồ nhiệt. | `MD.LTHT` Mục 5, `FC.LTHT.GSL` |
| Dịch vụ AI Worker (`System / AI Service`) | Secondary / System | Hệ thống chạy ngầm: phân tích câu trắc nghiệm sai, đối chiếu giáo trình và sinh/tái cân bằng chặng tuần thích ứng. | `MD.LTHT` Mục 5, `project-profile.md` |

---

## Diagram

<img src="ai-learning-path-usecase-diagram.svg" alt="Use case diagram: ai-learning-path">

---


## Nguồn dữ liệu

- SRS Module Spec: [MD.LTHT.md](../srs/MD.LTHT.md)
- Sơ đồ User Flow: [ai-learning-path-userflow.md](../srs/ai-learning-path-userflow.md)
- Sơ đồ ERD: [ai-learning-path-erd.md](../srs/ai-learning-path-erd.md)
- Wireframes: `SCR-LP-01` (Thiết lập mục tiêu), `SCR-LP-02` (Bảng điều khiển lộ trình theo tuần), `SCR-LP-03` (Làm bài kiểm chứng năng lực), `SCR-14` (Dashboard Giám sát lớp học)
