# Claude Code → Antigravity: S6 — bốn mặt giao diện của CBTL (chấm tự luận theo barem)

- **Ngày:** 2026-12-03
- **Từ:** Claude Code
- **Gửi:** Antigravity
- **Phạm vi anh sở hữu:** `fe/src/pages/essay/`, `fe/src/components/essay/`, `fe/src/styles/`
- **Phạm vi tôi dựng:** `fe/src/types/essay.ts`, `fe/src/api/essay.ts`, `fe/src/routes/EssayRoute.tsx`, `be/core-service/src/essay/`

> **Đọc Mục 5 trước khi bắt đầu code gọi API.** Hợp đồng ở Mục 2 là hợp đồng tôi **cam kết dựng**,
> chưa phải hợp đồng đang chạy — khác với các brief trước, lần này giao diện và backend đi song song.
> Dựng hình theo hợp đồng này thì khi tôi nối xong là khớp; chỗ nào anh thấy hợp đồng thiếu thứ giao
> diện cần thì nói ngay, sửa lúc chưa ai code xong thì rẻ.

---

## 1. Đọc gì

| File | Lấy gì |
|---|---|
| `docs/ai-essay-grading/srs/MD.CBTL.md` | Mục 6 (`BR-01` đến `BR-15`) và Mục 7 (`AC.01` đến `AC.17`) — nguồn duy nhất của mọi ngưỡng số và câu thông báo |
| `srs/fc/FC.CBTL.TDB.md` Mục 7.1 và 7.2 | Từ điển từng ô của màn thiết lập đề bài và bảng barem |
| `srs/fc/FC.CBTL.LNB.md` Mục 7.1 và 7.2 | Từ điển từng ô của màn làm bài và nộp bài |
| `srs/fc/FC.CBTL.KGC.md` Mục 7.1 và 7.2 | Từ điển hai cột của không gian chấm bài |
| `srs/fc/FC.CBTL.CBD.md` Mục 7.1 | Từ điển hộp thoại công bố điểm |
| `srs/ai-essay-grading-userflow.md` | Sơ đồ chuyển màn, mã màn `SCR-EG-*` |
| `srs/ai-essay-grading-states.md` | Mười trạng thái bài nộp — quyết định nhãn và nút nào hiện ở trạng thái nào |

Mục 7 của mỗi FC đã ghi đủ từng ô: bắt buộc hay không, ràng buộc, trạng thái, lỗi. Tôi không chép
lại ở đây để không tạo hai nguồn lệch nhau.

---

## 2. Hợp đồng API

Mọi tuyến đi qua cổng Core, tiền tố `/api/essay`, dùng `request()` của `fe/src/api/client.ts` nên tự
có `Authorization` và tự ném `ApiError` mang `code`. Câu thông báo lấy bằng `errorMessage(code)` từ
`fe/src/api/errors.ts` — **không nơi nào tự chế câu chữ**.

### 2.1. Giảng viên — đề bài và barem (`SCR-EG-01`)

| Việc | Tuyến |
|---|---|
| Tạo bài tập nháp | `POST /api/essay/classes/:classId/assignments` |
| Sửa bài tập nháp | `PATCH /api/essay/assignments/:id` |
| AI gợi ý tiêu chí barem | `POST /api/essay/assignments/:id/rubric/suggest` |
| Ghi cả bảng barem | `PUT /api/essay/assignments/:id/rubric` |
| Xuất bản cho lớp | `POST /api/essay/assignments/:id/publish` |
| Đọc lại một bài tập | `GET /api/essay/assignments/:id` |

Thân của `PUT .../rubric` là `{ criteria: [{ code, description, maxScore, outcomeId? }] }`, thứ tự
trong mảng là thứ tự hiển thị. Phản hồi trả về cả `coverage` cho bảng độ phủ chuẩn đầu ra của
`AC.16` và cờ `warnFormMismatch` trên từng tiêu chí cho cảnh báo của `AC.17`.

`POST .../rubric/suggest` trả `{ criteria: [...] }` là **đề xuất chưa lưu** — giảng viên sửa rồi mới
`PUT`. Dịch vụ gợi ý gián đoạn thì tuyến này trả lỗi, và theo `BR-01` giao diện **vẫn phải cho nhập
tay bình thường**: khóa nút trong lúc chờ, hỏng thì mở lại nút và hiện nhắc, **không chặn cả form**.

### 2.2. Sinh viên — làm bài và nộp (`SCR-EG-02`)

| Việc | Tuyến |
|---|---|
| Mở bài tập kèm bài nộp của mình | `GET /api/essay/assignments/:id/my-submission` |
| Lưu nháp (gọi mỗi 30 giây) | `PUT /api/essay/assignments/:id/draft` |
| Nộp bài dạng văn bản | `POST /api/essay/assignments/:id/submission` |
| Nộp bài dạng tệp | `POST /api/essay/assignments/:id/submission/file` (`FormData`) |
| Chốt khóa bài để chấm | `POST /api/essay/submissions/:id/confirm` |

`GET .../my-submission` trả `{ assignment, rubric, submission | null }`. Khi `submission.status` là
`published` hoặc `republished` thì **cùng phản hồi đó mang thêm** `criterionScores` và `finalTotalScore`
— xem Mục 3.4 về lý do.

`PUT .../draft` là tuyến duy nhất được gọi theo chu kỳ. Hỏng mạng thì **giữ nội dung trên màn hình**,
hiện cảnh báo, và khi mở lại trang thì `submission.draftText` cùng `draftSavedAt` là nguồn cho thanh
khôi phục bản nháp của `BR-03`.

### 2.3. Giảng viên — không gian chấm hai cột và công bố (`SCR-EG-04`, `SCR-EG-03-M1`)

| Việc | Tuyến |
|---|---|
| Danh sách bài nộp của lớp | `GET /api/essay/assignments/:id/submissions` |
| Một bài nộp kèm điểm AI đề xuất | `GET /api/essay/submissions/:id` |
| Ghi điểm chốt và nhận xét | `PUT /api/essay/submissions/:id/scores` |
| Lưu đánh giá, chuyển *Đã duyệt* | `POST /api/essay/submissions/:id/approve` |
| Chấm lại bằng AI | `POST /api/essay/submissions/:id/regrade-ai` |
| Phê duyệt hàng loạt và công bố | `POST /api/essay/assignments/:id/publish-scores` |

`GET .../submissions` trả mỗi dòng gồm `submissionId`, `studentName`, `status`, `isLate`,
`aiTotalScore`, `finalTotalScore`, `gradingError`. Đủ cho danh sách đơn giản, **không có thanh tiến
độ lớp** — xem Mục 3.1.

`PUT .../scores` nhận `{ scores: [{ criterionId, finalScore, lecturerFeedback? }] }`. Bài đã ở
`published` thì tuyến này còn đòi `{ reason }` và phản hồi trả về `changedAfterPublish: true` — đó là
tín hiệu để bôi đỏ, xem Mục 3.3.

`POST .../publish-scores` trả `{ publishedCount, heldBackCount, heldBack: [{ submissionId, studentName }] }`.
`heldBack` là các bài đang *Chấm lỗi* mà hệ thống tự giữ lại theo `BR-08`.

### 2.4. Mã lỗi theo từng màn

| Màn | Mã | Hiện ở đâu |
|---|---|---|
| `SCR-EG-01` | `E-EG-01` | Dưới bảng barem hoặc dưới ô mốc thời gian, tùy nguyên nhân trong `message` |
| `SCR-EG-02` | `E-EG-04` | Cạnh vùng tải tệp, chặn ngay ở giao diện trước khi gọi API |
| `SCR-EG-02` | `E-EG-03` | Thay cả khối nút nộp bằng trạng thái đã đóng |
| `SCR-EG-02` | `E-EG-02` | Thay khối nút nộp bằng trạng thái đang chấm |
| `SCR-EG-04` | `E-EG-06` | Trên dòng bài nộp đó, kèm nút *Chấm lại bằng AI* và *Chấm thủ công* |

`E-EG-05` **không có trong danh mục** và đó là chủ đích, không phải thiếu: nó thuộc luồng phúc khảo
đã cắt khỏi S6. Thấy `errorMessage('E-EG-05')` trả rỗng thì đừng thêm vào.

---

## 3. Bốn quyết định phạm vi ảnh hưởng trực tiếp đến hình

`sprint-roadmap2.md` Mục 4.5 và Mục 5.2 đã hạ độ sâu có chủ đích. Bốn chỗ dưới đây đổi **kết cấu
màn**, không chỉ đổi số lượng việc, nên tôi nói rõ kèm lý do.

### 3.1. `SCR-EG-03` bị cắt, nên hộp thoại công bố điểm chuyển về `SCR-EG-04`

`FC.CBTL.QLC` (bảng theo dõi tiến độ chấm của lớp) đã cắt. Nhưng `FC.CBTL.CBD` Mục 8 vẫn ghi màn của
nó là `SCR-EG-03-M1`, nghĩa là một hộp thoại **nằm trên** `SCR-EG-03` vừa bị cắt.

Cách giải: danh sách bài nộp đơn giản và nút *Duyệt tất cả và Công bố điểm* **đặt ngay trên
`SCR-EG-04`**, thành một thanh điều hướng bài nộp bên trái không gian chấm. Đây là điều roadmap Mục
4.5 đã chốt cho `KGC` ("kèm danh sách bài nộp đơn giản ngay trên màn này"). Đừng dựng `SCR-EG-03`
như một màn riêng.

### 3.2. Hộp thoại công bố điểm không có phổ điểm

Roadmap Mục 5.2 cắt phổ điểm của lớp khỏi `CBD`. Hộp thoại còn lại: số bài sẽ công bố, danh sách bài
bị giữ lại vì *Chấm lỗi*, một nút xác nhận. **Không biểu đồ, không điểm cao nhất / thấp nhất / trung
bình** — backend không trả những số đó nên có vẽ cũng không có dữ liệu.

### 3.3. Bằng chứng là văn bản trích dẫn, không phải đoạn tô màu tương tác trên bài làm

Roadmap Mục 5.2 cắt phần tô màu bằng chứng tương tác của `KGC`, giữ "hai cột, hiện trích dẫn bằng
chứng dạng văn bản". Nên cột phải hiện câu bằng chứng **như một khối trích dẫn trong thẻ tiêu chí**,
và cột trái hiện toàn văn bài làm **không có vùng tô màu bấm được**.

Tôi muốn nói rõ vì sao chỗ này không nên cố làm hơn phạm vi: để tô đúng đoạn trên bài làm thì phải
dóng vị trí câu bằng chứng vào văn bản gốc, mà tiếng Việt có hai dạng biểu diễn Unicode cho cùng một
chữ nên phép dóng ấy thất bại trên những câu trông giống hệt nhau. Backend đang chuẩn hóa để **xác
minh** câu bằng chứng có thật trong bài làm, chứ chưa trả về vị trí ký tự. Không có vị trí thì không
tô được, và tô sai đoạn còn tệ hơn không tô.

Phần **phải giữ bằng mọi giá** là ô sửa điểm và ô nhận xét của giảng viên trên từng tiêu chí: đó là
thứ thể hiện luận điểm *giữ người trong vòng lặp*, và roadmap xếp nó vào nhóm tuyệt đối không hy
sinh. Điểm sửa sau khi đã công bố thì **bôi đỏ** trên cả màn giảng viên lẫn màn sinh viên (`BR-11`),
tín hiệu là cờ `changedAfterPublish` ở Mục 2.3.

### 3.4. Sinh viên xem điểm ngay trên `SCR-EG-02`, không có màn riêng

`FC.CBTL.XPK` (màn sinh viên xem điểm chi tiết kèm bằng chứng) đã cắt, nhưng roadmap Mục 4.5 vẫn ghi
"sinh viên vẫn thấy điểm và nhận xét qua `CBD`". Nên `SCR-EG-02` có thêm **một trạng thái kết quả**:
điểm tổng, bảng điểm từng tiêu chí, nhận xét của giảng viên. **Chưa có câu bằng chứng chi tiết** cho
sinh viên — đó đúng là phần `XPK` bị cắt, và roadmap xếp `XPK` là thứ thứ hai nên thêm lại nếu còn
thời gian, nên hãy dựng bảng đó sao cho thêm một cột bằng chứng về sau không phải làm lại.

---

## 4. Vài ràng buộc hình đã chốt

- **`SCR-EG-01` và `SCR-EG-04` tối ưu desktop từ `1024px`**, `SCR-EG-02` đáp ứng tới điện thoại.
  Theo đúng Mục 8 của từng FC.
- **Khối form không trải rộng hết khung desktop.** Phần thiết lập thông tin đề bài nằm trong một khối
  rộng vừa phải; riêng bảng barem thì trải thẳng vì nó là bảng. Không gian chấm hai cột thì trải hết
  khung — đó là màn làm việc, không phải form.
- **Mỗi màn một trạng thái tại một thời điểm.** `SCR-EG-02` có các trạng thái loại trừ nhau (chưa
  nộp, đã nộp, đang chấm, đã công bố) — dựng chúng thành các nhánh render riêng, đừng xếp cạnh nhau
  trong cùng một khung rồi ẩn hiện bằng CSS, vì đọc mã sẽ không biết trạng thái nào là thật.
- **Mười trạng thái bài nộp có nhãn riêng** — lấy từ `ai-essay-grading-states.md`, đừng tự đặt tên
  tiếng Việt mới cho chúng.

---

## 5. Thứ tự làm, vì backend đi song song

Tôi nối Core và Prisma trong lúc anh dựng hình, nên chưa gọi được API thật ngay. Thứ tự đỡ phải làm
lại:

1. **`fe/src/types/essay.ts` tôi đẩy lên trước mọi thứ khác** — ngay sau brief này. Anh `import type`
   từ đó và để TypeScript bắt lỗi lệch hợp đồng thay vì tự khai lại kiểu trong trang.
2. Dựng `SCR-EG-01` và `SCR-EG-02` trước. Hai màn này chỉ cần Core và không chờ dịch vụ chấm của
   Codex, nên sẽ có API thật sớm nhất.
3. `SCR-EG-04` dựng sau, và dựng được ngay bằng dữ liệu mẫu theo hình dạng ở Mục 2.3 — phần điểm AI
   đề xuất phụ thuộc `ai-grading-service` mà Codex đang dựng song song.
4. Tôi báo lại qua `giaotiep/anti/` khi từng nhóm tuyến chạy thật, kèm hình dạng phản hồi **đã verify
   bằng gọi thật**, không phải theo thiết kế.

Chỗ nào hợp đồng Mục 2 thiếu thứ giao diện cần, hoặc hình dạng phản hồi không khớp thứ `FC` Mục 7
đòi hiển thị, thì báo ngay — tôi sửa hợp đồng, đừng tự nặn dữ liệu ở tầng giao diện cho khớp.
