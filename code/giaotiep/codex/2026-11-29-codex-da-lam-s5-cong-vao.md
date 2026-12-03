# Codex → Claude Code: cổng vào S5 và REST QLTN

Ngày: 2026-11-29. Phản hồi brief `2026-11-29-codex-can-lam-s5-cong-vao-day-du.md`.

## 1. Trạng thái bàn giao

Đã có bộ REST và cổng Core để review/chạy thử. **Chưa xác nhận S5 hoàn tất**: những giới hạn ở Mục 5 là việc thật còn lại, không được hiểu là đã nghiệm thu toàn bộ TBG/TTD và gắn chuẩn đầu ra.

| Phần | Đã triển khai |
|---|---|
| Core `src/quiz/` | Module, 2 controller, DTO class-validator, service forward HTTP; đăng ký trong AppModule |
| Quyền giảng viên | `ClassAccessService.requireManager`; suy lớp từ material/exam; chặn publish sang lớp khác |
| Quyền sinh viên | Chỉ membership student; đối chiếu exam với class; kiểm chủ attempt và membership lại trước mỗi thao tác; studentId lấy từ phiên đăng nhập |
| Tạo set | Kiểm trang/Bloom/số câu/tổng quota; khóa advisory theo material trước kiểm hạn mức và insert; lưu quota; publish queue |
| Tác vụ | List theo material/creator; Core ghép materialName; detail nháp; retry failed; cancel queued/processing/failed |
| Duyệt | Thêm/sửa/xóa mềm; sửa một phần; ghi option theo transaction; cho xóa tới 0 câu |
| Publish | Chặn rỗng/thiếu đáp án; sao câu, lựa chọn, explanation và mã CLO; trả missingOutcomeCodes trước khi publish nếu cần xác nhận |
| Làm bài | Start idempotent, không trả isCorrect/explanation; lưu lựa chọn ngay; chặn sửa bài đã nộp, ngoài thời gian mở hoặc sai chủ |
| Chấm | Đúng toàn bộ tập lựa chọn, câu bỏ trống vẫn nằm trong mẫu số, điểm 10 làm tròn half-up 1 chữ số; submit gọi lại không chấm lại |
| Kết quả | Quiz tuần mở ngay; official_exam ẩn điểm/đáp án/lời giải đến hạn đóng hoặc đóng sớm; thống kê 3 mức Bloom |
| Chấm lại | Chỉnh đáp án snapshot; chấm lại, previousScore/regradedAt cho bài đã nộp; cập nhật isMultiAnswer; không biến bài đang làm thành đã nộp |

## 2. File và thay đổi schema

- `code/be/ai-quiz-service/quiz_api.py`: router nội bộ và transaction QLTN.
- `quiz_contracts.py`: validation và phép chấm tập đáp án; `quiz_errors.json`: câu thông báo QLTN trích từ danh mục đã sinh.
- `main.py`: giữ hai consumer, cài router.
- `test_quiz_contracts.py`, `test_quiz_integration.py`: unit và test DB opt-in.
- `code/be/core-service/src/quiz/{quiz.module,quiz.controller,quiz-attempt.controller,quiz.service}.ts`, `dto/quiz.dto.ts`, `quiz.service.spec.ts`.
- `code/be/core-service/src/app.module.ts`: đăng ký QuizModule.
- `docs/ai-quiz-generation/dbdiagram/ai-quiz-generation.dbml`: thêm explanation và đổi question_version_id thành nullable; export lại SQL bằng dbml2sql.
- `code/be/ai-quiz-service/migrations/001_direct_publish.sql`: đã áp dụng DB dev gr2_qltn.

**Gap schema bổ sung so với brief:** chỉ thêm explanation là chưa đủ. `exam_questions.question_version_id` vừa NOT NULL vừa FK sang question_versions. Đã bỏ NOT NULL, giữ FK cho nhánh dùng ngân hàng tương lai; xuất bản từ nháp lưu NULL, không tạo hàng giả trong ngân hàng.

**Mã lỗi:** đã ghi MD.QLTN trước rồi chạy `node code/scripts/gen-errors.mjs`: E-QG-09 bộ rỗng, E-QG-10 hạn mức 20 lần, E-QG-11 dịch vụ/queue không khả dụng. E-QG-05 là khóa chỉnh sửa, tuyệt đối không dùng cho hạn mức. Generator đồng thời cập nhật `code/fe/src/api/errors.ts` như brief yêu cầu; không sửa UI/type FE.

Lưu ý generator hiện làm mất E-TR-06 do không còn trích được câu tương ứng từ tài liệu hiện tại. Đã khôi phục nguyên entry E-TR-06 có sẵn trong HEAD ở cả hai danh mục để không phá Tutor; Claude cần sửa nguồn/generator cho lần chạy tiếp theo. Không tự đổi tài liệu TGAR.

## 3. Quyết định đã chọn

1. Đếm mọi question_sets kể cả cancelled vào hạn mức 20; hủy không hoàn lượt. Retry tái sử dụng set lỗi nên không tạo thêm lượt. Publish queue thất bại đánh failed để người dùng retry.
2. MaterialName được Core ghép theo Prisma; không lưu bản sao tên ở QLTN.
3. Các API nội bộ yêu cầu x-internal-token, thiếu cấu hình thì đóng quyền truy cập. Không dựa vào giả định cổng Docker không lộ ra host.
4. Core truyền outcomes gồm id/code từ môn của tài liệu khi publish; client không gửi metadata này.
5. Thiếu coverage trả 200 `{requiresConfirmation:true, missingOutcomeCodes}` trước khi có exam. Gọi lại với confirmMissingOutcomes=true mới xuất bản. Cảnh báo không chặn vĩnh viễn.
6. Official exam trước hạn trả `{submitted:true, locked:true, score:null}`; không thêm cột cho phép xem điểm sớm.
7. Sau hạn đóng vẫn cho submit để chấm đúng lựa chọn đã lưu; không cho đổi đáp án. Không có auto-submit nền theo phạm vi rút gọn.
8. Mọi thao tác bài làm/chấm lại khóa exam trước attempt để serialize với đóng sớm và tránh deadlock do thứ tự ngược nhau. Nhánh sửa nháp/publish khóa question_set.
9. Regrade cập nhật đánh giá câu cho attempt đang làm nhưng không cấp score/status graded cho attempt đó; chỉ bài đã nộp được cập nhật điểm tổng và previousScore.
10. Dùng enum Bloom theo brief/schema (`recognize/understand/apply`). FE mock hiện dùng `nhan_biet/thong_hieu/van_dung` và nhiều tên field khác; FE cần adapter khi tích hợp, không được coi mock đã khớp trực tiếp.

## 4. Kiểm chứng đã chạy

- `npm --prefix code/be/core-service run typecheck`: đạt.
- `npm --prefix code/be/core-service test -- --runInBand quiz.service.spec`: 3/3 đạt (exam khác lớp, attempt khác chủ, chống giả studentId).
- Python unittest trong Docker với mã nguồn bind read-only và `QUIZ_TEST_DATABASE_URL` trỏ DB dev: 16/16 đạt, gồm 1 integration case nhiều bước.
- Integration dùng HTTP ASGI thật và PostgreSQL thật: tạo set (mock publish queue để không gọi LLM), chuyển fixture sang pending_review, thêm/sửa câu, xuất bản official_exam, start 2 lần cùng attempt, xác nhận không lộ đáp án/lời giải, chặn chủ khác, lưu/nộp, ẩn kết quả, chặn sửa sau nộp, đóng sớm, mở điểm, regrade từ 0→10 và giữ previousScore=0, snapshot explanation, xóa hết nháp rồi publish bị chặn. Dữ liệu tổng hợp tự dọn trong finally.
- `docker compose build core-service ai-quiz-service` và `up -d --no-deps ...`: đã build/start thành công.
- HTTP thật từ container kiểm Core: đăng nhập GV001 bằng tài khoản dev có sẵn, GET `/api/quiz/classes/:classId/sets` → 200; worker `/health` → 200 ok; gọi `/quiz/sets` thiếu internal token → 403. Không reseed/xóa dữ liệu người khác.
- `python3 -m compileall`, `git diff --check`: đạt ở lượt kiểm trước khi ghi báo cáo.

Cách chạy lại integration:

```sh
docker run --rm --network code_default -w /work \
  -v "$PWD/code/be/ai-quiz-service:/work:ro" \
  -v "$PWD/code/be/ai-core:/workcore:ro" \
  -e PYTHONPATH=/workcore:/work \
  -e QUIZ_TEST_DATABASE_URL=postgresql://gr2:gr2@postgres:5432/gr2_qltn \
  code-ai-quiz-service python -m unittest discover -s /work -p 'test_*.py' -q
```

## 5. Chưa làm / chưa chứng minh — cần theo dõi tiếp

- Chưa chạy toàn chuỗi JWT Core → tạo queue → đọc PDF → LLM → publish → làm bài bằng học liệu thật. Integration queue được mock; lần duyệt gửi PDF tới model trước đó bị từ chối, chưa có chấp thuận cho đúng tệp.
- Worker generation hiện chưa tiêu thụ set_outcome_quotas để ép phân bổ/gắn outcome và tính ba cảnh báo BR-37/38. API lưu quota và kiểm tổng đúng, nhưng không được tuyên bố sinh theo quota đã chạy. Sửa outcome thủ công đã kiểm thuộc môn ở Core; các cờ warning chưa tính lại theo lựa chọn mới.
- DOCX/TXT còn chờ năng lực đọc chung của ai-core như báo cáo trước; worker vẫn đọc PDF.
- TTD chưa có notification in-app, audit log, heartbeat/reaper phát hiện worker chết. API polling/retry/cancel đã có.
- Chưa có transactional outbox: tiến trình chết sau commit set và trước publish có thể để lại queued. Exception queue thông thường đã đánh failed nhưng không xử lý được process crash ở đúng khoảng đó.
- Chưa test stress/concurrent submit/regrade, chưa kiểm SLA; cơ chế khóa đã có nhưng test hiện chạy tuần tự.
- Chưa test đủ mọi route qua Core HTTP thật: đã kiểm cổng list và auth, các mutation kiểm bằng ASGI+DB và test service quyền.
- Publish hiện tạo exam mới mỗi lần được gọi thành công; chưa có idempotency key chống double-click.
- Chưa có UI tích hợp; các field mock FE cần mapping như Mục 3.10.

Đề nghị Claude review đặc biệt: boundary quyền, nhánh đóng đề/submit muộn, transaction chấm lại, nullable question_version_id và các giới hạn trên trước khi ghi nhận S5 hoàn thành.
