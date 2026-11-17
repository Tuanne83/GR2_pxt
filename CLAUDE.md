# GR2 — AI Learning Platform — BA Workspace

> Không gian làm việc của IT Business Analyst cho dự án Đồ án GR2: **Nghiên cứu & Xây dựng Nền tảng Học tập Trực tuyến tích hợp AI theo Kiến trúc Microservice**.
> Mọi tài liệu nghiệp vụ theo tính năng được lưu trữ tập trung tại `docs/{feature}/`.

---

## 1. Cấu trúc thư mục (Folder Structure)

```text
GR2/
├── CLAUDE.md / AGENTS.md        ← Quy ước chung & danh mục skill cho AI Coding Agent
├── docs/
│   ├── _shared/                 ← Ngữ cảnh & quy ước dùng chung toàn dự án
│   │   ├── project-profile.md   ← Bối cảnh, thuật ngữ, đối tượng người dùng, kiến trúc AI/Microservice
│   │   ├── definitions.md       ← Từ điển thuật ngữ nghiệp vụ
│   │   └── changelog.md         ← Lịch sử cập nhật tài liệu tập trung
│   └── {feature}/               ← Mọi tài liệu của một tính năng (vd: auth, course-mgmt, ai-tutor)
│       ├── brainstorms/         ← Ý tưởng thô & câu hỏi làm rõ (/brainstorm)
│       ├── {feature}-brd.md     ← Yêu cầu nghiệp vụ & phạm vi kinh doanh (/brd)
│       ├── usecases/            ← Đặc tả Use Case Cockburn & Sơ đồ Use Case (/usecase, /usecase-diagram)
│       │   ├── {feature}-usecase-index.md
│       │   ├── {feature}-usecase-diagram.svg
│       │   └── uc-{slug}.md
│       ├── srs/                 ← Đặc tả kỹ thuật cho Dev
│       │   ├── {feature}-md.md        ← SRS Module (Chuẩn công ty: Định nghĩa, Steps, Danh sách FC, BR, AC)
│       │   ├── fc/                    ← SRS Chức năng chi tiết (Chuẩn công ty)
│       │   │   └── FC.{MODULE}.{FUNC}.md  ← (Luồng CB, NL, BR, Chi tiết Controls/Fields, Figma)
│       │   ├── {feature}-spec.md      ← FR, NFR, Business Rules, Error Matrix (/srs chuẩn chung)
│       │   ├── {feature}-flows.md     ← Sơ đồ luồng Activity & Sequence Mermaid (/activity, /sequence)
│       │   ├── {feature}-{slug}-swimlane.puml ← Sơ đồ luồng phân làn PlantUML (/activity-swimlane)
│       │   ├── {feature}-userflow.md  ← User flow phân chia màn hình (/user-flow)
│       │   ├── {feature}-erd.md       ← Sơ đồ ERD chuẩn mức nghiệp vụ (/erd)
│       │   └── api-integration.md     ← Blueprint tích hợp Microservices & API AI (/api-design)
│       ├── dbdiagram/             ← Thiết kế CSDL chi tiết DBML & PostgreSQL SQL (/dbdiagram)
│       │   ├── {feature}-dbdiagram-index.md
│       │   ├── {feature}.dbml
│       │   └── {feature}.sql
│       ├── d2-architect/          ← Sơ đồ kiến trúc hệ thống / Microservice bằng D2 (/d2-architect)
│       ├── html-wireframe/      ← Khung màn hình HTML đen-trắng cho Designer (/wireframe-html)
│       │   └── {flow-slug}.html
│       ├── userstories/         ← Backlog bàn giao Dev & đẩy Jira (/userstory, /ac)
│       │   ├── {feature}-story-index.md
│       │   └── us-{NNN}.md
│       └── tests/               ← Kịch bản kiểm thử hỗ trợ QC (/test-checklist, /test-cases)
│           ├── {feature}-test-checklist.md
│           └── {feature}-test-cases.md
├── _templates/                  ← Khung mẫu tài liệu Markdown & HTML preview
├── _scripts/                    ← Script hỗ trợ build preview HTML
└── .claude/ (hoặc .agents/)     ← Bộ máy hỗ trợ AI
    ├── skills/                  ← 24 Skill cốt lõi được cấu hình cho dự án
    ├── rules/                   ← 19 Quy tắc nghiệp vụ, kiểm tra cú pháp & an toàn
    ├── agents/                  ← 10 Chuyên gia review độc lập (bổ sung erd-reviewer, code-review-expert)
    └── scripts/                 ← Script kiểm tra sơ đồ Mermaid, PlantUML & đối chiếu ERD
```

---

## 2. Danh mục 24 Skill được kích hoạt (Active Skills)

Toàn bộ các skill sau có thể gọi trực tiếp bằng lệnh `/<skill> [tham số]`:

| Lệnh Slash | Mục đích nghiệp vụ | Đầu vào chính | Đầu ra chính |
|---|---|---|---|
| **`/brainstorm <ý tưởng>`** | Làm rõ yêu cầu thô ban đầu, phỏng vấn tìm edge cases và giả định | Yêu cầu thô từ khách / ghi chú | `docs/{feature}/brainstorms/{idea}.md` |
| **`/brd <feature>`** | Lập tài liệu yêu cầu nghiệp vụ: mục tiêu kinh doanh, phạm vi in/out-scope, chính sách nghiệp vụ | Output từ brainstorm | `docs/{feature}/{feature}-brd.md` |
| **`/activity "<luồng>" --feature <slug>`** | Vẽ sơ đồ Activity Diagram trực quan bằng Mermaid nhúng trong markdown | Mô tả quy trình | `docs/{feature}/srs/{feature}-flows.md` |
| **`/activity-swimlane "<luồng>" --feature <slug>`** | Vẽ sơ đồ Activity Diagram phân làn (Swimlane) bằng PlantUML mô tả quy trình đa vai trò / hệ thống | Mô tả quy trình đa bên | `docs/{feature}/srs/{feature}-{slug}-swimlane.puml` (.svg) |
| **`/sequence "<luồng>" --feature <slug>`** | Vẽ sơ đồ tuần tự Sequence Diagram bằng Mermaid mô tả thứ tự tương tác Microservices | Mô tả luồng / API Blueprint | Nhúng vào `docs/{feature}/srs/{feature}-flows.md` |
| **`/state <entity> --feature <slug>`** | Vẽ sơ đồ State Machine Diagram bằng Mermaid mô tả vòng đời thực thể (Bài nộp, Lộ trình, Bộ đề) | Trạng thái & Transition | `docs/{feature}/srs/{feature}-states.md` |
| **`/usecase <feature> [--goal <goal>]`** | Đặc tả Use Case theo chuẩn Cockburn (fully-dressed: Actor, Trigger, Guarantee, Main Scenario, Extensions) | FR từ SRS hoặc brainstorm | `docs/{feature}/usecases/uc-{slug}.md` & index |
| **`/usecase-diagram <feature>`** | Vẽ sơ đồ Use Case Diagram bằng PlantUML, nhúng ảnh SVG & bảng phân tích Actor/Quan hệ vào index | Use case index & SRS | `docs/{feature}/usecases/{feature}-usecase-diagram.svg` |
| **`/srs <feature> [--module / --fc <code\>]`** | Viết đặc tả SRS dạng Module (MD) hoặc Chức năng chi tiết (FC) | BRD, User flow, Figma | `srs/{feature}-md.md` hoặc `srs/fc/FC.*.md` |
| **`/api-design --feature <slug>`** | Thiết kế Blueprint tích hợp API: hợp đồng dữ liệu, Microservices, LLM/RAG endpoint, timeout/retry | SRS & luồng nghiệp vụ | `docs/{feature}/srs/api-integration.md` |
| **`/erd [--feature <slug>]`** | Vẽ ERD chuẩn (Mermaid `erDiagram`) làm nguồn dữ liệu gốc của tính năng | SRS / Use Case / mô tả entity | `docs/{feature}/srs/{feature}-erd.md` |
| **`/dbdiagram [--feature <slug>]`** | Thiết kế schema CSDL chi tiết (DBML + xuất file `.sql` PostgreSQL qua `dbml2sql`) | `srs/{feature}-erd.md` / SRS | `docs/{feature}/dbdiagram/{feature}.dbml` + `.sql` |
| **`/d2-architect [--feature <slug> \| "<mô tả>"]`** | Vẽ sơ đồ kiến trúc hệ thống / Microservices (container lồng nhau + ELK) bằng D2 | Mô tả hệ thống / SRS | `docs/{feature \| _shared}/d2-architect/{slug}.svg` |
| **`/user-flow <feature>`** | Phân tích luồng thao tác người dùng, nhóm các màn hình theo từng flow | SRS & nghiệp vụ | `docs/{feature}/srs/{feature}-userflow.md` |
| **`/wireframe-html <feature>`** | Dựng bản phác thảo giao diện HTML đen-trắng mô tả bố cục, fields, states cho Designer | Userflow & SRS | `docs/{feature}/html-wireframe/{flow}.html` |
| **`/ui-ux-pro-max <yêu cầu>`** | Tra cứu design system, bảng màu, style 50+, font, layout & UI guidelines theo stack | Yêu cầu giao diện / wireframe | Design system, Palette & UI Specs |
| **`/impeccable [critique/polish/audit] <target>`** | Đánh giá phản biện UI/UX, audit a11y, làm mịn viền/shadow, chống AI slop | Giao diện / Code UI / Wireframe | Báo cáo critique, audit & code polish |
| **`/code-review-expert [diff/pr/file]`** | Rà soát mã nguồn chuyên sâu: vi phạm SOLID, lỗ hổng bảo mật, race conditions, hiệu năng | Git diff, commit hoặc file source code | Báo cáo review phân loại P0/P1/P2/P3 & kế hoạch refactor |
| **`/userstory <feature>`** | Bóc tách SRS thành các lát cắt nghiệp vụ (User Story chuẩn INVEST) | FR từ SRS | `docs/{feature}/userstories/` |
| **`/ac <feature> --story us-NNN`** | Viết tiêu chuẩn nghiệm thu Acceptance Criteria (Given/When/Then) | User story & BR | Bổ sung trực tiếp vào `us-NNN.md` |
| **`/jira <feature>`** | So sánh, định dạng và đồng bộ User Story + AC lên backlog Jira | User stories & AC | Bảng đối chiếu & Issue Jira |
| **`/test-checklist <feature>`** | Liệt kê danh sách các trường hợp kiểm thử cho QC (Happy, Negative, Boundary) | SRS & AC | Checklist kiểm thử |
| **`/test-cases <feature>`** | Tạo kịch bản kiểm thử chi tiết từng bước (Steps, Test Data, Expected Result) | Test checklist & FR | Kịch bản kiểm thử chi tiết |
| **`/gap <feature>`** | Rà soát chéo tìm lỗ hổng logic giữa BRD, SRS, Wireframe, API và Story | Bộ tài liệu feature | Báo cáo truy vết & cảnh báo gap |

---

## 3. Quy trình làm việc đề xuất (Recommended Pipeline)

Khi tiếp nhận một yêu cầu tính năng mới cho dự án GR2, hãy thực hiện theo chuỗi:

1. **Khởi tạo & Khóa phạm vi:**
   * Chạy `/brainstorm` để phỏng vấn làm rõ các điểm mù, kịch bản lỗi và đối tượng phục vụ.
   * Chạy `/brd` để chốt ranh giới in-scope/out-scope và mục tiêu nghiệp vụ.
2. **Khóa luồng quy trình & Đa vai trò:**
   * Chạy `/activity` để vẽ sơ đồ Activity Diagram Mermaid gọn nhẹ.
   * Chạy `/activity-swimlane` nếu quy trình phức tạp cần phân làn rõ trách nhiệm đa vai trò (Giảng viên, Sinh viên, Core LMS, RabbitMQ, AI Worker).
3. **Đặc tả Chức năng, Tương tác & Kỹ thuật:**
   * Chạy `/usecase` và `/usecase-diagram` để xây dựng tài liệu Use Case chuẩn Cockburn và sơ đồ quan hệ Use Case.
   * Chạy `/sequence` để mô tả chi tiết thứ tự gửi/nhận thông điệp giữa các Microservices, Database, Message Queue và LLM.
   * Chạy `/srs` để sinh mã yêu cầu chức năng (`FR-xxx`), quy tắc nghiệp vụ (`BR-xxx`) và bảng mã lỗi.
   * Chạy `/api-design` nếu tính năng liên quan đến việc gọi API giữa các Microservices hoặc tích hợp AI Service (LLM / RAG / Message Queue).
   * Chạy `/erd` để khóa data model chuẩn mức nghiệp vụ, sau đó chạy `/dbdiagram` để thiết kế schema CSDL chi tiết và xuất `.sql` PostgreSQL.
   * Chạy `/d2-architect` khi cần vẽ sơ đồ tổng quan kiến trúc các Microservice, Database, Queue và AI Service.
4. **Bàn giao UI/UX:**
   * Chạy `/user-flow` ➔ `/wireframe-html` để xuất giao diện HTML đen-trắng chi tiết các trường nhập liệu và thông báo lỗi gửi Designer.
   * Chạy `/ui-ux-pro-max` để tra cứu phong cách trực quan, design system, bảng màu chuẩn & guidelines cho Frontend Dev.
   * Chạy `/impeccable [critique/polish/audit]` để đánh giá phản biện, kiểm toán WCAG contrast và làm mịn chi tiết giao diện trước khi chốt.
5. **Bóc Backlog & Chuẩn bị Sprint:**
   * Chạy `/userstory` để chia nhỏ FR/Use Case thành các User Story.
   * Chạy `/ac` để viết tiêu chuẩn nghiệm thu Given/When/Then cho từng Story.
   * Chạy `/jira` để đưa công việc lên Jira cho Dev.
6. **Kiểm thử & Bàn giao:**
   * Chạy `/test-checklist` ➔ `/test-cases` để chuẩn bị bộ kịch bản test cho QC.
   * Chạy `/gap` để rà soát đối chiếu chéo lần cuối trước khi phê duyệt tài liệu.

---

## 4. Các quy tắc bất biến (Mandatory Rules)

Khi hoạt động trong workspace này, AI phải tuân thủ nghiêm ngặt các quy tắc trong `.claude/rules/`:
1. **Approval Gate (`approval-gate.md`):** Luôn đưa bản xem trước kế hoạch (Plan Preview) trước khi ghi/sửa file. Khi sửa file đã có, phải hiển thị diff rõ ràng để người dùng xác nhận. Tuyệt đối không tự ý ghi đè mà không xin phép.
2. **Giao tiếp chuẩn BA (`ba-conventions.md`):** Đóng vai một BA chuyên nghiệp. Không hỏi lại những điều người dùng đã trả lời; không dùng ngôn từ thuần kỹ thuật lập trình để hỏi người dùng về mặt nghiệp vụ; chỗ nào tài liệu chưa có thì dừng hỏi thay vì tự ý bịa đặt quy định nghiệp vụ.
3. **Quy chuẩn đặt tên (`naming-conventions.md`):** Mọi tài liệu feature phải mang tiền tố `{feature}-` (ví dụ: `auth-spec.md`, `course-brd.md`). Đánh số định danh rõ ràng theo quy chuẩn (`FR-{feature}-NNN`, `US-{NNN}`, `TC-{feature}-NNN`).
4. **Sơ đồ Mermaid & PlantUML chuẩn (`diagram-correctness.md`):** Sơ đồ phải tuân thủ cú pháp chuẩn, quote phòng thủ nhãn có ký tự đặc biệt, chạy script kiểm tra cú pháp (`mermaid-verify.mjs`, `puml-usecase-lint.mjs`, `puml-activity-lint.mjs`) trước khi lưu.
