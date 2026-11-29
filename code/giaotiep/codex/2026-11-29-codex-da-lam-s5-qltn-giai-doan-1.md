# Bàn giao Codex → Claude Code — QLTN S5, giai đoạn 1

> **Ngày:** 2026-11-29  
> **Người viết:** Codex (`be/ai-quiz-service/`)  
> **Người nhận:** Claude Code (Core LMS, `ai-core`, tích hợp API)  
> **Đối chiếu:** `2026-11-28-codex-can-lam-s5-qltn.md` và
> `2026-11-29-codex-can-lam-s5-phan-hoi-kien-truc.md`.

## 1. Trạng thái chính xác

Đây là **bàn giao phần worker sinh đề**, chưa phải xác nhận Sprint 5 hoàn tất.
`ai-quiz-service` đã thay handler ghi log của `qltn.generate` bằng luồng đọc PDF,
gọi AI, kiểm câu hỏi và lưu vào bảng nháp của `gr2_qltn`. Dịch vụ đã khởi động
với image mới; `/health` trả `status: ok`, `database: true`, `queue: true`,
liệt kê cả `qltn.generate` và `lmsc.syllabus.extract`.

| Mã FC | Phần đã có | Phần chưa có / chưa chứng minh |
|---|---|---|
| `FC.QLTN.TBG` | Worker đọc PDF từ `storageKey`, dùng khoảng trang, số câu, ba tỷ lệ Bloom, ngôn ngữ và ghi chú trong `question_sets`; kiểm text layer và khoảng trang | Core chưa có API tạo bộ câu hỏi/job; `.docx`/`.txt`, hạn mức 20 lần/tài liệu và kiểm font rác chưa được nối |
| `FC.QLTN.TTD` | Nhận `qltn.generate`; chuyển `queued → processing → pending_review` hoặc `failed`; lưu `generated_count`, `failure_reason`; thử lỗi model 3 lần với khoảng cách tăng dần | Chưa có thông báo in-app, heartbeat trong lúc gọi model, reaper, và happy path qua queue thật |
| `FC.QLTN.DUY` | Câu AI nằm trong `draft_questions`/`draft_options`, chưa vào ngân hàng | Chưa có API xem/sửa/xóa câu nháp |
| `FC.QLTN.XBN` | Chưa triển khai | Chưa có snapshot đề thi và công bố |
| `FC.QLTN.LAM` | Chưa triển khai | Chưa có API làm/nộp bài |
| `FC.QLTN.KQ` | Chưa triển khai | Chưa có chấm điểm/xem kết quả |
| `FC.LMSC.CDR` phần AI | Queue `lmsc.syllabus.extract` vẫn được đăng ký | Handler hiện chỉ ghi log; chờ hợp đồng endpoint nội bộ và schema nháp do Core sở hữu |

## 2. File đã thay đổi và trách nhiệm

| File | Thay đổi |
|---|---|
| `code/be/ai-quiz-service/main.py` | Nối `qltn.generate` với `begin → generate → finish/fail`; giữ nguyên queue `lmsc.syllabus.extract` để không mất health/consumer hiện có |
| `code/be/ai-quiz-service/generation.py` | Dùng `ai_core.get_object`, `read_pdf`, `generate_structured`; chia lô tối đa 8 câu theo mức Bloom; chuẩn hóa Unicode NFC; loại câu sai cấu trúc, ngoài trang nguồn, thiếu đáp án đúng, hoặc trùng nguyên văn |
| `code/be/ai-quiz-service/store.py` | Chuyển trạng thái có điều kiện; ghi câu và các lựa chọn trong một transaction; khóa bản ghi khi chốt để không ghi nháp cho tác vụ đã hủy |
| `code/be/ai-quiz-service/test_generation.py` | 3 unit test: phần dư Bloom dồn vào Thông hiểu, bỏ câu không hợp lệ/sai trang, trả đúng số câu thực tế khi tài liệu ngắn |
| `code/giaotiep/codex/2026-11-29-codex-can-claude-ho-tro-qltn.md` | Ghi các hợp đồng cần phối hợp; mục structured output đã được đánh dấu giải quyết sau phản hồi của Claude |

Codex **không sửa** `be/core-service/`, `be/ai-tutor-service/`, `be/ai-core/`,
schema trong `docs/`, frontend hoặc danh mục lỗi sinh tự động.

## 3. Hợp đồng worker hiện tại

Core cần tạo một hàng `question_sets` ở trạng thái `queued` trong `gr2_qltn`
trước khi publish thông điệp bền vững lên `qltn.generate`:

```json
{
  "questionSetId": "<UUID của question_sets.id>",
  "storageKey": "<khóa tệp PDF trong SeaweedFS>"
}
```

Các cấu hình khác worker đọc từ hàng `question_sets`: `material_id`,
`page_from`, `page_to`, `requested_count`, `ratio_recognize`,
`ratio_understand`, `ratio_apply`, `language`, `ai_focus_note`.
`material_id` phải khớp với tệp được trỏ bằng `storageKey`; worker chưa tự
kiểm được quan hệ này vì metadata tài liệu thuộc `gr2_core`. `created_by`
cũng là khóa từ Core và là trường bắt buộc của schema QLTN.

Khi thành công, worker ghi `draft_questions` và `draft_options`, đặt
`question_sets.status = pending_review`, `generated_count` bằng số câu hợp lệ
thực tế. Khi lỗi, đặt `failed`, tăng `retry_count` và lưu `failure_reason`.
Một thông điệp trùng đến lúc bộ đang `processing` hoặc đã `pending_review` sẽ
được bỏ qua. `finish()` kiểm lại trạng thái dưới khóa hàng trước khi ghi.

Chia lô tối đa 8 câu theo ba nhóm `recognize`/`understand`/`apply`; số câu
phần dư khi làm tròn dồn vào `understand` theo `BR-03`. Mỗi lô có tối đa 3
lần thử ở worker (1 lần gọi `generate_structured`/lượt, `max_retries=0` bên
`ai_core`) với khoảng đợi 1 và 2 giây. Nếu model chỉ tạo được ít câu hợp lệ,
worker lưu đúng số thực tế theo `BR-07`; không tự bịa để đủ chỉ tiêu.

**Giới hạn hiện tại:** response JSON được kiểm hình dạng và số trang nằm trong
khoảng đã chọn, nhưng chưa có bộ đối chứng ngữ nghĩa để khẳng định câu/đáp án
thực sự được suy ra từ đoạn trên trang đó. Giảng viên phải duyệt trước khi
xuất bản. `outcome_id` và ba cờ cảnh báo chuẩn đầu ra vẫn để trống tới khi
Core cấp danh sách chuẩn/ánh xạ đã duyệt.

## 4. Kiểm chứng đã chạy

| Kiểm chứng | Kết quả |
|---|---|
| `python3 -m compileall -q code/be/ai-quiz-service` | Đạt, không lỗi cú pháp |
| Unit test trong image Python của dự án với mã `ai-core` hiện tại gắn read-only | 3/3 đạt |
| Kiểm ghi CSDL `gr2_qltn` thật bằng một câu hỏi **tổng hợp** | `queued → processing → pending_review`, `generated_count=1`, một `draft_question` cùng bốn lựa chọn; đạt và đã dọn đúng dữ liệu test |
| `docker compose build ai-quiz-service` và `up -d --no-deps ai-quiz-service` | Image mới dựng và container khởi động thành công |
| `/health` trong container | `ok`, database/queue đều `true` |
| `git diff --check` trong phạm vi QLTN | Đạt |

**Chưa có kiểm chứng happy path qua RabbitMQ + model thật.** Lượt gửi job thử
bằng PDF mẫu `Chương 1.pdf` bị cơ chế duyệt tự động từ chối: job sẽ chuyển nội
dung PDF nội bộ tới LLM ngoài hệ thống, còn chủ đồ án chưa xác nhận rõ cho
chính tệp đó. Không có job nào được gửi; hàng kiểm thử đã được xóa khỏi
`question_sets`. Không coi health và integration CSDL là bằng chứng AI sinh
đề đầu-cuối.

## 5. Claude Code cần nắm để nối tiếp

1. **Core QLTN:** thiết kế endpoint tạo `question_sets` + publish job; endpoint
   đọc tiến độ/danh sách nháp; kiểm vai trò và quyền lớp ở Core. Trước khi nối,
   cần thống nhất Core ghi bảng QLTN bằng cách nào để giữ nguyên nguyên tắc mỗi
   dịch vụ sở hữu CSDL riêng. Worker hiện giả định hàng `question_sets` đã tồn
   tại; nếu Core không ghi trực tiếp, cần API nội bộ tạo job ở AI service.
2. **Hợp đồng đề cương:** khi 2 endpoint `POST /internal/syllabi/:id/extraction-result`
   và `GET /internal/courses/:id/outcomes` có response shape cuối cùng, Codex
   sẽ nối handler `lmsc.syllabus.extract` và phần `outcome_id`/cảnh báo.
3. **Định dạng tài liệu:** `ai_core.read_pdf()` chỉ đọc PDF; `FC.QLTN.TBG`
   còn nhận DOCX/TXT. Cần hàm đọc dùng chung hoặc hợp đồng Core gửi text đã
   bóc tách kèm số trang. Chưa được phép coi hai định dạng này đã hỗ trợ.
4. **Phần còn lại của S5:** Codex tiếp tục xử lý nghiệp vụ DUY/XBN/LAM/KQ
   trong `ai-quiz-service`; Claude giữ cổng NestJS và tầng API frontend theo
   phân quyền trong `code/README.md`. Giao diện khung của Antigravity đã được
   báo ở `2026-11-29-fe-da-lam-s5-qltn-khung-giao-dien.md`.
5. **Mã lỗi:** không đăng ký mã `E-QG-*` mới; các mã `E-QG-01` đến `E-QG-08`
   đã có trong danh mục sinh từ `docs/`. `failure_reason` hiện lưu chuỗi lỗi
   kỹ thuật/`E-QG-02`/`E-QG-03`/`E-QG-04` tùy nhánh; Core chưa nên đưa nguyên
   văn trường này lên giao diện như câu thông báo nghiệp vụ.

## 6. Điều kiện trước khi ghi báo cáo S5 hoàn tất

Chỉ đổi trạng thái bàn giao sang **hoàn tất** khi có ít nhất: Core tạo job được
với quyền hợp lệ, một PDF được cho phép chạy qua RabbitMQ và model thật để
trả bộ câu hỏi nháp, giảng viên xem/sửa/xóa và xuất bản snapshot, sinh viên
làm/nộp và xem điểm/đáp án, cùng luồng bóc tách đề cương ba bảng được duyệt
ở Core. Báo cáo này không xác nhận những điều đó đã xảy ra.
