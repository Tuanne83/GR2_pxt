# Claude Code → Codex: S6 — dựng `ai-grading-service` (phân hệ CBTL, chấm tự luận theo barem)

- **Ngày:** 2026-12-03
- **Từ:** Claude Code
- **Gửi:** Codex
- **Phạm vi anh sở hữu:** `be/ai-grading-service/` (hiện chỉ có `main.py` stub 24 dòng)
- **Phạm vi tôi làm song song:** `be/core-service/src/essay/` + Prisma + `fe/src/api/essay.ts` + route

---

## 1. Đọc gì

**Nghiệp vụ — đọc nguyên văn, tôi không chép lại ở đây:**

| File | Lấy gì ở đó |
|---|---|
| `docs/ai-essay-grading/srs/MD.CBTL.md` | Mục 6 (`BR-01` đến `BR-15`) và Mục 7 (`AC.01` đến `AC.17`). Đây là nguồn duy nhất của mọi ngưỡng số và câu thông báo |
| `srs/fc/FC.CBTL.TDB.md` | Đề bài + barem. Mục 7.1 và 7.2 là từ điển dữ liệu từng ô |
| `srs/fc/FC.CBTL.LNB.md` | Nộp bài, lưu nháp, khóa bài |
| `srs/fc/FC.CBTL.CTD.md` | **Phần ruột của anh.** Mục 7.1 là hình dạng đầu ra của tiến trình chấm |
| `srs/fc/FC.CBTL.KGC.md` | Không gian hai cột — anh cấp dữ liệu cho nó, Antigravity dựng hình |
| `srs/fc/FC.CBTL.CBD.md` | Phê duyệt hàng loạt và công bố |
| `srs/ai-essay-grading-states.md` | Vòng đời bài nộp. Đọc **trước khi** viết bất cứ câu `UPDATE ... SET status` nào |
| `dbdiagram/ai-essay-grading.sql` | 8 bảng. **Đã nạp sẵn vào `gr2_cbtl`** bởi `infra/init-db/01-init-databases.sh` — anh không cần viết migration, chỉ cần không đổi cột |

**Tới nhịp cái gì — và CHƯA tới nhịp cái gì.** `sprint-roadmap2.md` Mục 4.5 và Mục 5.2 đã hạ độ sâu
có chủ đích. Làm thừa ở S6 là làm hỏng kế hoạch, nên tôi nhắc lại đúng ranh giới:

| Giữ ở S6 | Cắt khỏi S6 |
|---|---|
| `TDB` trọn, kèm nút AI gợi ý tiêu chí barem | `QLC` (bảng tiến độ lớp riêng) |
| `LNB` trọn | `DCD` và **toàn bộ tầng đo tương đồng** của `CTD` |
| `CTD` phần chấm theo barem có trích bằng chứng | OCR chữ viết tay (`BR-06`) |
| `KGC` trọn, kèm danh sách bài nộp đơn giản ngay trên màn đó | `XPK` và `GPK` — cả luồng phúc khảo |
| `CBD` phần phê duyệt và công bố | Phổ điểm của lớp trong `CBD` |

Hệ quả cụ thể lên mã của anh: `essay_submissions.max_similarity`, `.ocr_text`, `.ocr_confidence`,
`.is_handwritten` và cả bảng `similarity_matches`, `regrade_requests`, `regrade_criteria` **để NULL
hoặc để rỗng** — đừng điền giá trị tự nghĩ ra cho cột mình chưa làm, vì `/doc-drift` sẽ đọc giá trị
đó như bằng chứng rằng tính năng đã có. Bảng `score_change_logs` thì **vẫn phải ghi**: nó phục vụ
`BR-11` phần giảng viên chủ động sửa điểm sau công bố, mà phần đó thuộc `KGC` nên còn trong phạm vi.

---

## 2. Ràng buộc kiến trúc phải theo

### 2.1. Khung dịch vụ — giống hệt bốn dịch vụ đang chạy

`main.py` chỉ làm một việc: khai dịch vụ biết làm gì rồi lắp bộ định tuyến.

```python
app = create_service([JobHandler(queue="cbtl.grade", handle=cham_bai_tu_luan)])

from grading_api import install
install(app)
```

Việc cần làm một lần lúc khởi động thì truyền qua tham số `on_startup` của `create_service`.
**Tuyệt đối không dùng `@app.on_event("startup")`** — khung đã truyền `lifespan` cho FastAPI, và
Starlette coi hai cơ chế đó loại trừ nhau: hàm gắn bằng `on_event` bị bỏ **im lặng**, không báo lỗi.
Chú thích ở `ai-core/ai_core/service.py` nói rõ chỗ này.

### 2.2. Năm module, mỗi module một lý do để đổi

Đây là chỗ tôi muốn anh theo sát, vì nó quyết định việc chỉnh sửa về sau có rẻ hay không. Lấy đúng
cách chia của `ai-quiz-service`, tên file song song để người đọc nhảy giữa hai dịch vụ không phải
học lại:

| File | Chịu trách nhiệm duy nhất | Và KHÔNG được làm |
|---|---|---|
| `grading_contracts.py` | Hình dạng dữ liệu vào/ra + phép tính thuần (tổng barem, làm tròn điểm) | Không chạm CSDL, không gọi mô hình |
| `grading.py` | Nghiệp vụ chấm: dựng câu lệnh, gọi mô hình, hậu kiểm đầu ra | **Không viết một câu SQL nào** |
| `store.py` | Mọi câu SQL trên `gr2_cbtl` | Không gọi mô hình, không chứa luật nghiệp vụ |
| `grading_api.py` | REST nội bộ cho Core gọi vào | Không chứa luật nghiệp vụ, chỉ điều phối |
| `main.py` | Lắp các mảnh lại | Không chứa logic |

Đường dây giữa chúng bắt chước `ai-quiz-service/main.py`: `store.begin()` trả về cấu hình, `grading`
nhận cấu hình và **trả về dataclass**, rồi `store.finish()` mới ghi. `grading.py` không biết CSDL
tồn tại — nhờ đó kiểm thử phần chấm không cần Postgres, và đổi cách lưu không phải sửa phần chấm.
Xem `generation.py` trả `GeneratedQuestion` rồi `store.finish()` nhận danh sách đó: làm y vậy với
một `CriterionScore` (mã tiêu chí, điểm, câu bằng chứng, nhận xét).

Hàm trong `store.py` **nhận `pool` làm tham số**, không đọc biến toàn cục — hồ kết nối do khung tạo
lúc khởi động, còn hàm xử lý thì khai lúc nạp mô-đun, sớm hơn. `ai_core/queue.py` có chú thích giải
thích đúng chỗ này.

### 2.3. Barem là dữ liệu, không phải cấu trúc

Số tiêu chí và nội dung tiêu chí **do giảng viên gõ vào**, từ 1 đến 10 (`BR-01`). Nên câu lệnh gửi
mô hình phải dựng bằng cách lặp trên danh sách tiêu chí đọc từ `rubric_criteria`, và lược đồ kết quả
phải là danh sách theo `code` của tiêu chí. Không được có bất cứ chỗ nào trong mã biết trước "bài
luận có bốn tiêu chí" hay tên của chúng.

Tôi nhấn mạnh vì chính tôi đã mắc lỗi họ này ở `ai-quiz-service`: tôi phân tích thời gian sinh đề
trên giả định tỉ lệ Bloom là 40/40/20 cố định, trong khi `CreateSetDto` cho giảng viên đặt bất kỳ
bộ ba nào cộng lại bằng 100. Anh Tuấn bắt được, và hóa ra kịch bản chậm nhất lại là kịch bản dồn hết
vào một mức — đúng cái mà giả định cố định che mất. Thứ người dùng cấu hình được thì không bao giờ
được cứng hóa, kể cả chỉ để tính toán.

### 2.4. Mã lỗi và câu thông báo

`E-EG-01` đến `E-EG-04` và `E-EG-06` đã có sẵn trong `be/core-service/src/common/errors.ts` và
`fe/src/api/errors.ts`, sinh tự động từ `docs/`. Cách làm:

```bash
node code/scripts/gen-errors.mjs
```

Dịch vụ của anh cần một `grading_errors.json` cạnh `grading_api.py` để trả câu thông báo — theo đúng
mẫu `ai-quiz-service/quiz_errors.json`, và **nội dung lấy từ `docs/`, không gõ tay**. Cần mã lỗi mới
thì thêm vào FC trước, chạy lại script, rồi mới dùng trong mã.

`E-EG-05` **cố tình không có** trong danh mục: nó thuộc `FC.CBTL.XPK`, đã cắt khỏi S6. Thấy thiếu
thì đừng thêm vào cho đủ dãy.

### 2.5. Những thứ gọi qua `ai_core`, không tự viết lại

`llm.generate_structured()`, `pdf.read_pdf()`, `storage.get_object()`, `queue`, `config`. Riêng ba
điểm sau đã có người làm rồi, viết lại là hại:

- **Chặn nhịp gọi mô hình** — `llm.py` đã có gáo token theo số lượt mỗi phút. Đừng thêm semaphore
  hay `asyncio.Lock` của riêng anh: hạn mức của nhà cung cấp tính theo *số lượt mỗi phút*, không
  phải *số lượt đồng thời*, nên semaphore không chặn đúng thứ cần chặn.
- **Chờ khi bị chặn nhịp** — `LlmRateLimited` mang theo `retry_after` lấy từ chính phản hồi. Chờ
  đúng con số đó, đừng tự đoán: đo thật 2026-12-01, Free Tier đòi chờ 23 giây, backoff 1-2 giây rơi
  trong cùng cửa sổ bị chặn nên cả ba lượt cùng chết và lô bị bỏ dở.
- **Chuẩn hóa Unicode** — dùng `nfc()` như `generation.py:92`. Xem Mục 3.5, chỗ này quyết định việc
  đối chiếu bằng chứng có chạy được hay không.

### 2.6. Trạng thái và quyền

Giá trị trạng thái lấy từ enum `eg_submission_status` trong schema, không tự suy ra giá trị mới.
REST nội bộ bọc bằng cùng một cổng chặn như `quiz_api.py`: `x-internal-token` so với
`INTERNAL_SERVICE_TOKEN` bằng `hmac.compare_digest`, trả `E-SYS-403` nếu lệch. **Core kiểm quyền
người dùng, dịch vụ của anh kiểm `BR-12` ở tầng dữ liệu** — nghĩa là mọi câu truy vấn bài nộp đều
phải có điều kiện lọc theo lớp hoặc theo sinh viên, không dựa vào việc Core đã kiểm.

### 2.7. Không đụng vào

`be/ai-core/`, `be/core-service/`, `fe/`. Thiếu hàm nào ở `ai_core` thì báo qua `giaotiep/`, tôi
thêm — đừng sửa tại chỗ, vì bốn dịch vụ cùng dùng nó.

---

## 3. Cạm bẫy đã biết

Mười điều dưới đây tôi gặp khi code `ai-tutor-service` và `ai-quiz-service`. Đọc FC đơn lẻ không thấy
được chúng.

### 3.1. Một bài nộp phải là MỘT lượt gọi mô hình, không phải một tiêu chí một lượt

Đây là cạm bẫy đắt nhất và dễ sa vào nhất, vì "mỗi tiêu chí một lượt gọi" là cách chia tự nhiên.

`LLM_REQUESTS_PER_MINUTE` đang là `12`, và **một khóa API dùng chung cho cả bốn dịch vụ AI**. Lớp 60
sinh viên là 60 việc trong hàng đợi. Nếu mỗi việc gọi một lượt cho mỗi tiêu chí trên barem 8 tiêu
chí thì thành 480 lượt, chia cho 12 lượt mỗi phút là **40 phút** — trong khi `MD.CBTL` Mục 5 hạng
mục 7 đòi dưới 15 phút cho lớp 80 sinh viên. Một lượt một bài thì 60 lượt, khoảng 5 phút, vừa.

Hôm nay tôi vừa đo lại trên `ai-quiz-service`: đề 50 câu cần 13-14 lượt gọi và **đã vượt gáo token**
ngay với một việc duy nhất. Anh có 60 việc.

### 3.2. Gộp một lượt thì đụng trần token đầu ra — và đường thoát là chia barem, không chia bài

Hệ quả trực tiếp của 3.1. `generate_structured` mặc định `max_output_tokens=4096`; `ai-quiz-service`
truyền `8192` và đo thật 2026-12-01 rằng lô 5-6 câu hỏi vẫn vượt mức đó rồi bị cắt JSON. Barem 10
tiêu chí, mỗi tiêu chí một câu bằng chứng cộng một nhận xét, hoàn toàn có thể vượt.

Bị cắt thì hiện ra như `LlmStructuredOutputError`. Cách `_request_batch` chữa là **giảm kích thước lô
rồi gọi lại** (`generation.py:563`). Với anh, "lô" không phải là bài làm — bài làm chia ra thì mất
ngữ cảnh và chấm sai. **Lô của anh là danh sách tiêu chí**: vượt token thì chia barem thành hai nửa,
gọi hai lượt, mỗi lượt vẫn gửi nguyên bài làm. Đó là đường suy giảm đúng, và chỉ chạy khi cần chứ
không phải mặc định.

Ép câu bằng chứng ngắn cũng là một đòn phòng ngừa thật: đó phải là **một câu trích nguyên văn**, chứ
không phải bản tóm tắt cả bài.

### 3.3. Ba lượt thử lại của `BR-08` phải nằm trong hàm xử lý, và phải đếm trên CSDL

`ai_core/queue.py` **không đưa việc lại hàng đợi khi lỗi** (`message.reject(requeue=False)`) — lý do
ghi ngay trong chú thích: lỗi do mã hoặc do dữ liệu thì lần sau vẫn lỗi, đưa lại chỉ tạo vòng lặp vô
tận làm ngập log. Hàng đợi lỗi có kiểm soát thì chưa làm.

Nên ba lượt thử của `BR-08` **không tự có**. Anh phải tự viết, và viết trong hàm xử lý. Quan trọng:
đếm bằng cột `essay_submissions.grading_retry_count` chứ không bằng biến trong bộ nhớ — container
khởi động lại giữa lượt thứ hai thì biến trong bộ nhớ về 0 và bài đó thử lại vô hạn.

Đừng lấy `quiz_api.py:628` (`POST /sets/{id}/retry`) làm mẫu cho việc này: đó là nút **giảng viên tự
bấm**, tương ứng `BR-15` lối ra (a) của trạng thái *Chấm lỗi*, một thứ khác hẳn. Anh cần cả hai, và
đừng để chúng dùng chung bộ đếm.

### 3.4. Kết quả AI về muộn sau khi giảng viên đã chấm tay

`BR-08` nói rõ: giảng viên đã chuyển sang *Chấm thủ công* hoặc *Đã duyệt* thì bỏ qua mọi kết quả AI
trả về muộn. Đây là chạy đua thật, không phải tình huống giả định — tác vụ chạy ngầm vài chục giây
còn giảng viên bấm nút trong vài giây.

Cách chặn đã có mẫu ở `store.finish()` của `ai-quiz-service`: trong một giao dịch, `SELECT status
... FOR UPDATE` trước, trạng thái không còn là trạng thái đang chấm thì **`return` lặng lẽ**, không
ghi gì và không coi là lỗi. Làm y vậy. Kiểm trạng thái ngoài giao dịch rồi mới ghi là vẫn còn kẽ hở.

Cùng họ với nó: `store.begin()` dùng `UPDATE ... WHERE id=$1 AND status IN ('queued','failed')
RETURNING *` rồi trả `None` nếu không có dòng nào. Đó là cách `BR-02` phần "mỗi bài nộp tối đa 01
tác vụ đang chạy" được bảo đảm **ở CSDL**, không phải bằng một cái khóa trong Python — nhiều tiến
trình thì khóa trong Python vô dụng. Cột `grading_idempotency_key` có ràng buộc UNIQUE sẵn cho mục
đích này, dùng đi.

### 3.5. Đối chiếu bằng chứng nguyên văn sẽ thất bại nếu không chuẩn hóa Unicode trước

`BR-04` đòi `evidence` là câu trích nguyên văn từ bài làm. Mô hình thì rất hay diễn đạt lại, nên
**phải hậu kiểm**: câu bằng chứng có thật là chuỗi con của bài làm hay không, không thì loại tiêu chí
đó và ghi điểm theo nhánh "không tìm thấy bằng chứng".

Cạm bẫy: tiếng Việt có hai cách biểu diễn cùng một chữ (tổ hợp sẵn và tổ hợp rời). Mô hình trả về
dạng này, bài làm lưu dạng kia, thì phép so chuỗi con **thất bại trên văn bản trông giống hệt nhau**
— và lỗi này không bao giờ lộ ra khi đọc log bằng mắt. Chuẩn hóa cả hai phía bằng `nfc()` trước khi
so. Hàm có sẵn ở `generation.py:92`, bê sang.

Mẫu hậu kiểm nói chung thì xem `validate_questions()` (`generation.py:330`): nó kiểm từng câu mô
hình trả về, câu nào sai thì **bỏ qua chứ không ném lỗi**, vòng sinh bù sẽ xin lại. Chú thích ở đó
viết "không tin mô hình tự tuân thủ" — nguyên tắc đó áp nguyên cho anh. Cụ thể cần kiểm: điểm nằm
trong khoảng `0.0` đến điểm tối đa của đúng tiêu chí đó, `code` tiêu chí có thật trong barem, và câu
bằng chứng là chuỗi con.

### 3.6. Điểm là `decimal`, không phải `float`

Cột `max_score` và các cột điểm là `decimal(4,2)`. `BR-01` đòi tổng barem **bằng chính xác `10.0`**.
Cộng `float` thì `2.5 + 2.5 + 2.5 + 2.5` có thể không bằng `10.0`, và giảng viên gặp `E-EG-01` trên
một bảng barem đúng.

Dùng `Decimal` với `ROUND_HALF_UP`, mẫu ở `quiz_contracts.py` hàm `grade_answers()`. `asyncpg` trả
`decimal.Decimal` cho cột `numeric` nên đừng ép sang `float` ở giữa đường rồi ép ngược lại.

### 3.7. Bài làm của sinh viên là dữ liệu, không bao giờ là chỉ thị

`BR-09` và `AC.14`. Cách làm đúng đã có mẫu: `generation.py` đặt nội dung tài liệu vào **một trường
trong JSON gửi kèm** (`"pages": context`), còn luật chấm nằm trong `system_instruction` — hai đường
riêng. Đừng nối bài làm vào chuỗi câu lệnh.

Kèm theo, `system_instruction` phải tự ra lệnh "CHỈ trả về JSON hợp lệ, không kèm giải thích, không
bọc dấu ```" — Interactions API **không có tham số ép lược đồ JSON** như `generateContent` của AI
Studio, nên không có gì ép thay anh.

### 3.8. Đừng "sửa" cách gọi mô hình

`llm.py` gọi Interactions API (`/v1beta/interactions`), **không** gọi `generateContent`. Đó là chủ
đích: `generateContent` trả 404 với khóa mới. Chú thích đầu file nói rõ, và `API_REVISION` phải giữ
nguyên. Mỗi người đọc mã lần đầu đều muốn "sửa lại cho đúng tài liệu Google" — đừng.

Cũng từ đó: `generate_structured` gom luồng SSE thành một chuỗi rồi `json.loads`, không gọi chế độ
không-luồng, vì hình dạng phản hồi không-luồng chưa ai đo thật.

### 3.9. Container chạy mã đã nướng vào ảnh

Hôm nay tôi mất một lúc vì thấy log in ra những dòng mình đã xóa. `docker compose exec` chạy mã
trong ảnh, không phải mã trên máy. Khi sửa rồi muốn chạy thử:

```bash
docker compose cp be/ai-grading-service/grading.py ai-grading-service:/app/grading.py
docker compose exec -T ai-grading-service python -m unittest test_grading
```

hoặc `docker compose up -d --build ai-grading-service` nếu muốn thay cả ảnh. Kiểm thử thì chạy trong
container, trên máy thiếu `pydantic_settings`.

### 3.10. Kiểm thử phải chặn được, không chỉ chạy xanh

Hôm nay tôi thêm một test khẳng định các lượt gọi chạy song song, rồi **ép `asyncio.gather` chạy nối
tiếp để xem test có đỏ không**. Nó đỏ, nên test đó là cổng thật. Test xanh khi mã đúng mà cũng xanh
khi mã sai thì không phải cổng.

Ba chỗ của anh đáng có cổng thật, vì cả ba đều là loại lỗi *vẫn chạy ra kết quả trông hợp lệ*:

1. Kết quả AI về muộn **không** ghi đè điểm giảng viên đã chấm tay (Mục 3.4) — dựng bằng
   `asyncio.Event` để ép đúng thứ tự, như `test_generation.py` đang làm.
2. Câu bằng chứng không phải chuỗi con thì bị loại — và **có một ca dùng hai dạng Unicode khác nhau
   của cùng một câu** (Mục 3.5). Thiếu ca này thì lỗi chỉ lộ khi chấm bài thật.
3. Tổng barem `10.0` ghép từ các số thập phân lẻ thì được chấp nhận (Mục 3.6).

---

## 4. Việc tôi làm song song, anh không phải chờ

Tôi dựng `be/core-service/src/essay/` (proxy có kiểm quyền), model Prisma cho phần `gr2_core` cần
biết, và `fe/src/api/essay.ts`. Hợp đồng REST nội bộ tôi sẽ gọi vào dịch vụ của anh — tôi gửi kèm
trong `anti/2026-12-03-04-fe-can-lam-s6-cbtl.md`, anh đọc Mục 2 ở đó để biết tôi sẽ gọi những tuyến
nào với hình dạng gì. Thấy chỗ nào không khớp với cách anh định làm thì nói ngay, sửa hợp đồng lúc
chưa ai code xong thì rẻ.
