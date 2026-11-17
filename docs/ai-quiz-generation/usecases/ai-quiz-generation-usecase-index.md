---
type: usecase-index
feature: ai-quiz-generation
status: draft
updated: 2026-11-15
links:
  - docs/ai-quiz-generation/srs/MD.QLTN.md
  - docs/ai-quiz-generation/srs/ai-quiz-generation-erd.md
  - docs/ai-quiz-generation/srs/ai-quiz-generation-userflow.md
  - docs/project-overview/usecases/uc-generate-publish-quiz.md
---

# Quản lý trắc nghiệm (QLTN) — Use Cases Index

## Use cases

| # | Slug | Level | Status | Actor primary | Covers FR | Screens | Errors (E-*) | OQ ref | Priority | Updated |
|---|------|-------|--------|---------------|-----------|---------|--------------|--------|----------|---------|
| 1 | [uc-generate-question-set](uc-generate-question-set.md) | sea | draft | Giảng viên | `FC.QLTN.TBG`, `FC.QLTN.TTD` | `SCR-QG-01`, `SCR-QG-01-D1` | E-QG-01, E-QG-02, E-QG-03, E-QG-04, E-QG-06 | — | P0 | 2026-11-15 |
| 2 | [uc-review-save-question-set](uc-review-save-question-set.md) | sea | draft | Giảng viên | `FC.QLTN.DUY`, `FC.QLTN.LNH` | `SCR-QG-02` | E-QG-05, E-QG-07 | — | P0 | 2026-11-15 |
| 3 | [uc-edit-bank-question](uc-edit-bank-question.md) | sea | draft | Giảng viên | `FC.QLTN.TKN`, `FC.QLTN.SCH` | `SCR-QG-03` | E-QG-07 | — | P1 | 2026-11-15 |
| 4 | [uc-publish-quiz-exam](uc-publish-quiz-exam.md) | sea | draft | Giảng viên | `FC.QLTN.TBK`, `FC.QLTN.XBN` | `SCR-QG-03`, `SCR-QG-04`, `SCR-QG-04-M1` | — | — | P0 | 2026-11-15 |
| 5 | [uc-take-quiz-exam](uc-take-quiz-exam.md) | sea | draft | Sinh viên | `FC.QLTN.LAM` | `SCR-QG-05A` | — | — | P0 | 2026-11-15 |
| 6 | [uc-view-quiz-result](uc-view-quiz-result.md) | sea | draft | Sinh viên | `FC.QLTN.KQ` | `SCR-QG-05B` | — | — | P0 | 2026-11-15 |
| 7 | [uc-regrade-published-exam](uc-regrade-published-exam.md) | sea | draft | Giảng viên | `FC.QLTN.XBN`, `FC.QLTN.KQ` | — | E-QG-07 | — | P1 | 2026-11-15 |
| 8 | [uc-close-exam-early](uc-close-exam-early.md) | sea | draft | Giảng viên | `FC.QLTN.XBN`, `FC.QLTN.LAM`, `FC.QLTN.KQ` | — | — | — | P1 | 2026-11-15 |

## CRUD matrix

| UC \ Entity | CourseMaterial | QuestionSet | EditLock | DraftQuestion | Question | QuestionVersion | QuizExam | ExamQuestion | QuizAttempt | AttemptAnswer |
|---|---|---|---|---|---|---|---|---|---|---|
| [uc-generate-question-set](uc-generate-question-set.md) | C, R | C, U | | C | R | | | | | |
| [uc-review-save-question-set](uc-review-save-question-set.md) | R | R, U | C, U | C, R, U, D | C, R | C | | | | |
| [uc-edit-bank-question](uc-edit-bank-question.md) | R | | | | R, U, D | C, R | | | | |
| [uc-publish-quiz-exam](uc-publish-quiz-exam.md) | | | | | R | R | C, U | C | | |
| [uc-take-quiz-exam](uc-take-quiz-exam.md) | | | | | | | R | R | C, U | C, U |
| [uc-view-quiz-result](uc-view-quiz-result.md) | | | | | R | | R | R | R | R |
| [uc-regrade-published-exam](uc-regrade-published-exam.md) | | | | | | | R | R, U | U | U |
| [uc-close-exam-early](uc-close-exam-early.md) | | | | | | | U | | U | |

## Actors

| Actor | Loại | Mô tả | Nguồn |
|---|---|---|---|
| Giảng viên | primary | Giảng viên phụ trách lớp: sinh đề bằng AI, duyệt và lưu ngân hàng, sửa câu hỏi của mình, xuất bản, chấm lại và đóng sớm bài kiểm tra | `MD.QLTN` Mục 5 |
| Sinh viên | primary | Sinh viên đang học trong lớp: làm bài kiểm tra và xem kết quả | `MD.QLTN` Mục 5 |
| Dịch vụ AI | system | Chạy ngầm: bóc tách văn bản tài liệu và soạn câu hỏi nháp | `MD.QLTN` Mục 5 |

## Diagram

<img src="ai-quiz-generation-usecase-diagram.svg" alt="Use case diagram: ai-quiz-generation">

## Nguồn dữ liệu

- Đặc tả module và chức năng: [MD.QLTN](../srs/MD.QLTN.md), [`srs/fc/`](../srs/fc/) (SRS theo chuẩn công ty, dùng thay `{feature}-spec.md`)
- Mô hình dữ liệu: [ai-quiz-generation-erd.md](../srs/ai-quiz-generation-erd.md)
- User flow: [ai-quiz-generation-userflow.md](../srs/ai-quiz-generation-userflow.md)
- Use case tổng quan cùng chủ đề ở mức hệ thống: [uc-generate-publish-quiz](../../project-overview/usecases/uc-generate-publish-quiz.md)
