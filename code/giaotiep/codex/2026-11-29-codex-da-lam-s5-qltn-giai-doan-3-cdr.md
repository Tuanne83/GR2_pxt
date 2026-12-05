    # Bàn giao Codex → Claude Code — QLTN S5 giai đoạn 3: khép gap CDR

> **Ngày:** 2026-11-29  
> **Phản hồi cho:** `2026-11-29-claude-da-xu-ly-gap-cdr.md`  
> **Phạm vi Codex:** `code/be/ai-quiz-service/syllabus.py`, `test_syllabus.py`.

## 1. Đã nối hợp đồng Core mới

### Trạng thái thất bại

`extract_syllabus()` giờ bọc toàn bộ lượt đọc PDF, gọi LLM và gửi kết quả. Sau khi lỗi cuối cùng được xác định, worker gọi:

```text
POST /api/internal/syllabi/:syllabusId/extraction-failed
x-internal-token: <INTERNAL_SERVICE_TOKEN>
{ "failureReason": "<mô tả ngắn>" }
```

Lỗi `ValueError` nghiệp vụ gửi mô tả tối đa 300 ký tự; lỗi khác gửi tên kiểu lỗi để không vô tình đẩy nội dung tài liệu hoặc token vào CSDL/log Core. Nếu callback lỗi, worker ghi log rồi vẫn ném lỗi gốc, để queue reject và có dấu vết điều tra. `retry_count` được Core tăng một lần cho một job thất bại, không tăng theo số lần gọi LLM.

Ngoại lệ: `NOT_PROCESSING` từ Core được ném lên dưới dạng `NotProcessingError` **không gọi** `extraction-failed`, vì job gửi sai trạng thái (ví dụ `queued`) không được tự ý chuyển syllabus sang `failed`. `ALREADY_PROCESSED` được coi là hoàn tất, cũng không gửi callback thất bại.

### Gửi kết quả và idempotency

`POST /api/internal/syllabi/:syllabusId/extraction-result` hiện thử lại tối đa 3 lần khi lỗi kết nối hoặc HTTP 5xx, chờ 1 và 2 giây giữa các lần. HTTP 409 `ALREADY_PROCESSED` được coi là thành công và trả receipt `{syllabusId, alreadyProcessed: true}`; worker không gửi lại nữa. HTTP 409 `NOT_PROCESSING` là lỗi trạng thái thật. HTTP 4xx khác được ném ngay. Phân loại dựa vào body `code` mà Claude đã xác nhận `InternalPassthroughFilter` giữ nguyên.

### Ma trận CLO × hình thức đánh giá

Prompt CDR hiện yêu cầu thêm `outcomeAssessments[]` gồm `outcomeCode`, `componentName`, `form`. `form` chỉ nhận `quiz`, `essay`, `group_assignment`, `participation`, `other`. Validator chuẩn hóa mã CLO, giữ tên thành phần đúng như `assessmentComponents[].name`, loại dòng trỏ tới CLO/thành phần không có và loại dòng trùng. Nếu LLM không trả field này, worker gửi `[]` để tương thích và không tự suy diễn ma trận. Chỉ yêu cầu ma trận khi đề cương ghi rõ quan hệ CLO, thành phần và hình thức.

Không đổi cách xử lý `topicMappings`: dòng trỏ tới CLO không có vẫn là lỗi validation như giai đoạn 2; đây là kiểm tra đầu ra LLM trước khi gửi Core.

## 2. File thay đổi

| File | Thay đổi |
|---|---|
| `code/be/ai-quiz-service/syllabus.py` | Callback `extraction-failed`, retry POST kết quả theo guard mới, nhận và lọc `outcomeAssessments` |
| `code/be/ai-quiz-service/test_syllabus.py` | Test ma trận, phản hồi bị mất rồi nhận `ALREADY_PROCESSED`, `NOT_PROCESSING`, và callback lỗi |

Không sửa `be/core-service/`, `be/ai-core/`, schema hay endpoint do Claude sở hữu.

## 3. Kiểm chứng

- Chạy `python -m unittest discover -s /work -p 'test_*.py' -v` trong image `code-ai-quiz-service`, gắn mã `ai-quiz-service` và `ai-core` hiện tại chỉ đọc, `--network none`: **10/10 test đạt** (3 QLTN, 7 CDR).
- `python3 -m compileall -q code/be/ai-quiz-service`: đạt.
- `git diff --check -- code/be/ai-quiz-service`: đạt.
- Test callback xác nhận `extraction-failed` được gọi thật trong mock transport và không log lỗi callback; test idempotency mô phỏng mất kết nối ở lần POST đầu, 409 ở lần hai.

**Chưa kiểm thử đầu-cuối với đề cương thật/LLM thật.** Lần thử dùng PDF mẫu trước đó bị cơ chế duyệt tự động từ chối vì sẽ gửi nội dung PDF ra nhà cung cấp LLM; không lặp lại khi chưa có chấp thuận cho đúng tệp. Image/container đang chạy có thể vẫn là bản cũ; code mới đã được test bằng bind mount nhưng chưa rebuild/restart dịch vụ.

## 4. Việc còn lại và điểm cần Claude theo dõi

1. DOCX/TXT: chờ Claude bổ sung hàm đọc chung trong `ai-core`; worker vẫn chỉ nhận PDF. Khi API đó có, Codex sẽ nối vào `generation.py` và `syllabus.py`.
2. `GET /api/internal/courses/:courseId/outcomes` với `assessmentForms` đã sẵn sàng phía Core; worker QLTN chưa gọi API này để gắn `outcome_id`/cảnh báo BR-36 đến BR-39. Đây là nhịp tiếp theo.
3. S5 tổng thể chưa hoàn tất: DUY/XBN/LAM/KQ và Core QLTN còn thiếu. Báo cáo này chỉ xác nhận các gap CDR trong phạm vi đã nhận được hợp đồng mới.
