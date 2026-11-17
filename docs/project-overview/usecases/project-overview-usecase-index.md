---
type: usecase-index
feature: project-overview
status: draft
updated: 2026-11-15
links:
  - docs/project-overview/srs/MD.AUTH.md
  - docs/project-overview/srs/MD.LMSC.md
  - docs/project-overview/srs/project-overview-erd.md
  - docs/project-overview/srs/project-overview-userflow.md
  - docs/project-overview/brainstorms/gr2-ai-edtech-tong-quan.md
  - docs/_shared/project-profile.md
---

# Tổng Quan Hệ Thống (`project-overview`) — Use Cases Index

## Use cases

### Module Xác thực và Quản trị Tài khoản (`MD.AUTH`)

| # | Slug | Level | Status | Actor primary | Covers FR | Screens | Errors (E-*) | OQ ref | Priority | Updated |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | [uc-provision-user-account](uc-provision-user-account.md) | sea | draft | Admin | `FC.AUTH.CPT` | `SCR-AD-01`, `SCR-AD-01-M2` | E-AU-03, E-AU-05, E-AU-06 | — | P0 | 2026-11-15 |
| 2 | [uc-change-account-password](uc-change-account-password.md) | sea | draft | Sinh viên, Giảng viên, Admin | `FC.AUTH.DMK`, `FC.AUTH.DNH` | `SCR-01` | E-AU-01, E-AU-02, E-AU-03, E-AU-04, E-AU-08 | — | P0 | 2026-11-15 |
| 3 | [uc-reset-user-password](uc-reset-user-password.md) | sea | draft | Admin | `FC.AUTH.QLT` | `SCR-AD-01` | E-AU-03 | — | P0 | 2026-11-15 |
| 4 | [uc-lock-unlock-user-account](uc-lock-unlock-user-account.md) | sea | draft | Admin | `FC.AUTH.QLT` | `SCR-AD-01` | E-AU-07 | — | P1 | 2026-11-15 |

### Module Quản trị Học vụ, Lớp học phần và Cấu hình Hệ thống (`MD.LMSC`)

| # | Slug | Level | Status | Actor primary | Covers FR | Screens | Errors (E-*) | OQ ref | Priority | Updated |
|---|---|---|---|---|---|---|---|---|---|---|
| 5 | [uc-manage-academic-catalog](uc-manage-academic-catalog.md) | sea | draft | Admin | `FC.LMSC.DMH` | `SCR-AD-02` | E-LM-01, E-LM-02, E-LM-03 | — | P0 | 2026-11-15 |
| 6 | [uc-setup-course-class](uc-setup-course-class.md) | sea | draft | Admin | `FC.LMSC.MLH` | `SCR-AD-02`, `SCR-AD-02-M1` | E-LM-04, E-LM-05 | — | P0 | 2026-11-15 |
| 7 | [uc-change-class-instructor](uc-change-class-instructor.md) | sea | draft | Admin | `FC.LMSC.MLH` | `SCR-AD-02` | E-LM-05 | — | P1 | 2026-11-15 |
| 8 | [uc-end-course-class](uc-end-course-class.md) | sea | draft | Admin | `FC.LMSC.MLH` | `SCR-AD-02` | E-LM-03 | — | P1 | 2026-11-15 |
| 9 | [uc-enroll-students](uc-enroll-students.md) | sea | draft | Admin | `FC.LMSC.GDS` | `SCR-AD-02`, `SCR-AD-02-M1` | E-LM-06 | — | P0 | 2026-11-15 |
| 10 | [uc-access-course-workspace](uc-access-course-workspace.md) | sea | draft | Giảng viên, Sinh viên | `FC.LMSC.KGL` | `SCR-02`, `SCR-03` | E-LM-07, E-LM-09 | — | P0 | 2026-11-15 |
| 11 | [uc-configure-system-flags](uc-configure-system-flags.md) | sea | draft | Admin | `FC.LMSC.CHH` | `SCR-AD-03` | E-LM-08, E-LM-09 | — | P1 | 2026-11-15 |
| 12 | [uc-maintain-course-topics](uc-maintain-course-topics.md) | sea | draft | Giảng viên | `FC.LMSC.DMC` | `SCR-03` (tab Tài liệu học phần) | E-LM-03, E-LM-11, E-LM-12 | — | P1 | 2026-11-15 |
| 13 | [uc-manage-class-materials](uc-manage-class-materials.md) | sea | draft | Giảng viên | `FC.LMSC.TLH` | `SCR-03` (tab Tài liệu học phần) | E-LM-07, E-LM-10 | — | P0 | 2026-11-15 |

### Use case tổng quan các phân hệ AI (mức hệ thống)

> Các UC này mô tả hành trình xuyên phân hệ ở mức tổng quan từ đợt discovery 2026-11-11. Use case chi tiết của từng phân hệ nằm trong folder `usecases/` của phân hệ đó (QLTN: [ai-quiz-generation](../../ai-quiz-generation/usecases/ai-quiz-generation-usecase-index.md), CBTL: [ai-essay-grading](../../ai-essay-grading/usecases/ai-essay-grading-usecase-index.md), LTHT: [ai-learning-path](../../ai-learning-path/usecases/ai-learning-path-usecase-index.md), TGAR: [ai-tutor-rag](../../ai-tutor-rag/usecases/ai-tutor-rag-usecase-index.md)).

| # | Slug | Level | Status | Actor primary | Covers FR | Screens | Errors (E-*) | OQ ref | Priority | Updated |
|---|---|---|---|---|---|---|---|---|---|---|
| 14 | [uc-generate-publish-quiz](uc-generate-publish-quiz.md) | sea | draft | Giảng viên | — | `SCR-04`, `SCR-05`, `SCR-06` | — | discovery: chi tiết theo [MD.QLTN](../../ai-quiz-generation/srs/MD.QLTN.md) | P0 | 2026-11-11 |
| 15 | [uc-grade-publish-essay](uc-grade-publish-essay.md) | sea | draft | Giảng viên | — | `SCR-10`, `SCR-12`, `SCR-14` | — | discovery: chi tiết theo [MD.CBTL](../../ai-essay-grading/srs/MD.CBTL.md) | P0 | 2026-11-11 |
| 16 | [uc-complete-assessments-regrade](uc-complete-assessments-regrade.md) | sea | draft | Sinh viên | — | `SCR-07`, `SCR-11`, `SCR-13` | — | discovery: chi tiết theo [MD.CBTL](../../ai-essay-grading/srs/MD.CBTL.md) | P0 | 2026-11-11 |
| 17 | [uc-ask-rag-tutor](uc-ask-rag-tutor.md) | sea | draft | Sinh viên | — | `SCR-09`, `SCR-14` | — | discovery: chi tiết theo [MD.TGAR](../../ai-tutor-rag/srs/MD.TGAR.md) | P0 | 2026-11-11 |
| 18 | [uc-follow-learning-pathway](uc-follow-learning-pathway.md) | sea | draft | Sinh viên | — | `SCR-07`, `SCR-08`, `SCR-14` | — | discovery: chi tiết theo [MD.LTHT](../../ai-learning-path/srs/MD.LTHT.md) | P1 | 2026-11-11 |

## CRUD matrix

| UC \ Entity | Department | UserAccount | UserSession | Semester | Course | CourseTopic | CourseClass | ClassEnrollment | CourseMaterial | Notification | SystemConfig | AuditLog |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| [uc-provision-user-account](uc-provision-user-account.md) | R | C, R | | | | | | | | C | | C |
| [uc-change-account-password](uc-change-account-password.md) | | R, U | C, U | | | | | | | | | C |
| [uc-reset-user-password](uc-reset-user-password.md) | R | R, U | U | | | | | | | | | C |
| [uc-lock-unlock-user-account](uc-lock-unlock-user-account.md) | | R, U | U | | | | R | | | | | C |
| [uc-manage-academic-catalog](uc-manage-academic-catalog.md) | C, R, U, D | | | C, R, U, D | C, R, U, D | | R | | | | | C |
| [uc-setup-course-class](uc-setup-course-class.md) | R | R | | R | R | | C | | | C | | C |
| [uc-change-class-instructor](uc-change-class-instructor.md) | | R | | | | | R, U | R | | C | | C |
| [uc-end-course-class](uc-end-course-class.md) | | | | | | | U, D | R | | | | C |
| [uc-enroll-students](uc-enroll-students.md) | | R | | | | | R, U | C, R, U, D | | C | | C |
| [uc-access-course-workspace](uc-access-course-workspace.md) | | R | | R | R | R | R | R | R | R, U | R | |
| [uc-configure-system-flags](uc-configure-system-flags.md) | | | | | | | R | | | | R, U | C, R |
| [uc-maintain-course-topics](uc-maintain-course-topics.md) | | | | | R | C, R, U, D | R | | | | | C |
| [uc-manage-class-materials](uc-manage-class-materials.md) | | | | | | R | R | R | C, R, U | | R | C |

> Các UC tổng quan AI (#14–#18) không có hàng CRUD ở đây; thao tác dữ liệu của chúng xem ERD và index của từng phân hệ.

## Actors

| Actor | Loại | Mô tả | Nguồn |
|---|---|---|---|
| Quản trị viên (Admin) | primary | Cấp phát và quản lý tài khoản; quản lý danh mục học vụ; mở, sửa, kết thúc lớp; ghi danh sinh viên; cấu hình AI, hạn mức và giám sát hệ thống | `MD.AUTH`, `MD.LMSC` Mục 5 |
| Giảng viên (Instructor) | primary | Kích hoạt tài khoản; truy cập lớp phụ trách; duy trì danh mục chương của môn; quản lý tài liệu học phần; dùng các phân hệ AI giảng dạy | `MD.AUTH`, `MD.LMSC` Mục 5 |
| Sinh viên (Student) | primary | Kích hoạt tài khoản; truy cập lớp đã ghi danh; xem tài liệu; dùng các phân hệ AI học tập | `MD.AUTH`, `MD.LMSC` Mục 5 |
| Dịch vụ AI (LLM API) | system | Dịch vụ suy luận phía sau 4 phân hệ AI; trạng thái được giám sát và bật/tắt từ `SCR-AD-03` | `gr2-ai-edtech-tong-quan.md`, `MD.LMSC` |

## Diagram

### Tổng quan toàn hệ thống (System Overview)

<img src="project-overview-usecase-diagram.svg" alt="Use case diagram: project-overview — System Overview">

### AUTH — Xác thực và Quản trị Tài khoản

<img src="project-overview-auth-usecase-diagram.svg" alt="Use case diagram: project-overview — AUTH">

### LMSC — Học vụ, Lớp học phần và Cấu hình

<img src="project-overview-lmsc-usecase-diagram.svg" alt="Use case diagram: project-overview — LMSC">

## Relationships

| Type | From | To | Rationale |
|---|---|---|---|
| extend | [uc-enroll-students](uc-enroll-students.md) | [uc-setup-course-class](uc-setup-course-class.md) | Khi Quản trị viên chọn tải danh sách sinh viên ngay lúc mở lớp (Extension 5a), luồng ghi danh chèn vào sau khi lớp được tạo; mở lớp vẫn hoàn tất nếu khởi tạo lớp trống |

## Ghi chú phạm vi

- Đăng nhập/đăng xuất là bước con (fish-level), nằm trong [uc-change-account-password](uc-change-account-password.md) và [uc-access-course-workspace](uc-access-course-workspace.md), không thành UC riêng.
- Quản trị viên sửa họ tên hoặc Khoa/Viện của tài khoản (`FC.AUTH.QLT` TD.03) là thao tác sửa đơn lẻ, chỉ ghi nhật ký, không thành UC riêng.

## Nguồn dữ liệu

- Đặc tả module và chức năng: [MD.AUTH](../srs/MD.AUTH.md), [MD.LMSC](../srs/MD.LMSC.md), [`srs/fc/`](../srs/fc/) (SRS theo chuẩn công ty, dùng thay `{feature}-spec.md`)
- Mô hình dữ liệu: [project-overview-erd.md](../srs/project-overview-erd.md)
- User Flow tổng quan: [project-overview-userflow.md](../srs/project-overview-userflow.md)
- Wireframes HTML: [scr-ad-01-modal.html](../html-wireframe/scr-ad-01-modal.html), [scr-ad-02-modal.html](../html-wireframe/scr-ad-02-modal.html), [scr-ad-03.html](../html-wireframe/scr-ad-03.html)
