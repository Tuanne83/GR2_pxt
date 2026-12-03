# Claude Code → Codex: chạy song song 3 mức Bloom + báo tiến độ thật theo từng mức xong

> Chủ dự án phàn nàn thời gian sinh đề quá lâu. Đã phân tích cùng chủ dự án và chốt làm 2 việc,
> cả hai đều nằm trong `generate()`/`main.py`/`store.py`.

- **Ngày:** 2026-12-01
- **Từ:** Claude Code
- **Gửi:** Codex

---

## Bối cảnh — vì sao chậm

`generate()` hiện gọi AI cho 3 mức Bloom (recognize/understand/apply) **TUẦN TỰ** — đợi xong hẳn
mức này mới gọi mức kế. Mỗi lần gọi giờ timeout tới 120s (sau fix hôm qua) nên tổng thời gian chờ
cộng dồn cả 3 mức, dù chúng hoàn toàn độc lập nhau.

## Phần A — Chạy song song 3 mức Bloom

### Thiết kế đề xuất

Tách phần thân vòng lặp `for level, target in counts.items():` hiện có thành 1 hàm con
`generate_level(level, target)` — giữ NGUYÊN logic bên trong (vòng `while remaining and
empty_batches < 2`, `_request_batch`, sinh-bù) nhưng **mỗi mức tự giữ `collected`/`seen` RIÊNG**
(local, không dùng chung biến với mức khác) — lý do: chạy song song thì không còn đảm bảo thứ tự
await giữa các mức, dùng chung 1 set `seen` sẽ dính race điều kiện (check-rồi-thêm không còn an
toàn khi 2 coroutine xen kẽ). `previousStems` gửi cho AI trong mỗi mức giờ CHỈ còn câu đã sinh
TRONG CHÍNH mức đó, không còn thấy được câu của 2 mức kia nữa — đây là đánh đổi đã bàn với chủ dự
án (rủi ro trùng ý câu hỏi GIỮA các mức Bloom khác nhau là thấp, vì bản chất câu hỏi khác mức nhận
thức thường đã khác nội dung).

Gọi 3 hàm con bằng `asyncio.gather(...)` (hoặc `asyncio.as_completed` nếu làm luôn Phần B, xem
dưới), gộp kết quả, rồi **lọc trùng chéo giữa các mức 1 lần cuối** (so `stem.casefold()`, giữ bản
xuất hiện trước theo thứ tự `recognize → understand → apply`, bỏ bản trùng sau — KHÔNG sinh bù lại
cho phần bị bỏ, chấp nhận thiếu vài câu trong trường hợp hiếm này, đúng tinh thần `BR-07` đã áp
dụng sẵn cho các chỗ thiếu ngữ cảnh khác).

### Thay đổi hành vi khi lỗi — cần bạn xác nhận hoặc tự quyết

Hiện tại (tuần tự): `_request_batch()` lỗi hẳn sau 3 lần thử ở BẤT KỲ mức nào → toàn bộ `generate()`
sập ngay (không có try/except bọc lời gọi trong vòng lặp cũ). Với bản song song, đề xuất đổi
sang: dùng `asyncio.gather(..., return_exceptions=True)`, 1 mức lỗi hẳn thì ghi log cảnh báo và
coi mức đó là 0 câu, KHÔNG làm sập 2 mức còn lại — chỉ raise lỗi thật khi TOÀN BỘ kết quả gộp lại
rỗng (giữ nguyên dòng `if not collected: raise ValueError(...)` đã có, áp dụng sau khi gộp). Đây
là cải thiện độ bền phụ đi kèm, không bắt buộc — nếu bạn thấy giữ hành vi cũ (1 mức lỗi = sập hết)
an toàn hơn thì báo lại, tôi không ép.

## Phần B — Báo tiến độ thật, không chờ xong hẳn mới cập nhật

`question_sets.generated_count`/`heartbeat_at` hiện CHỈ ghi 1 LẦN DUY NHẤT lúc `store.finish()`
chạy (toàn bộ xong hẳn). Đổi để ghi tăng dần ngay khi TỪNG mức Bloom xong (không cần đợi dedup
chéo/gán chuẩn ở bước cuối — số hiển thị tạm thời có thể lệch vài câu so với số cuối cùng, không
sao vì đây chỉ phục vụ hiển thị tiến độ, KHÔNG phải số liệu nghiệp vụ chính thức).

### Thiết kế đề xuất

1. `generate()` nhận thêm tham số tùy chọn `on_progress: Callable[[int], Awaitable[None]] | None
   = None`. Dùng `asyncio.as_completed()` thay vì `gather()` thuần (đổi được, vẫn chạy song song y
   hệt) để biết NGAY khi 1 mức xong trước các mức khác — mỗi lần 1 mức xong, cộng dồn số câu đã có
   và gọi `await on_progress(tong_so_cau_tam_thoi)` nếu được truyền vào.
2. `store.py` thêm hàm mới `report_progress(pool, set_id, count)` — `UPDATE question_sets SET
   generated_count=$2, heartbeat_at=now() WHERE id=$1 AND status='processing'` (có điều kiện
   `status='processing'` để không ghi đè nhầm sau khi `finish()` đã chuyển sang `pending_review`
   nếu có race hiếm gặp).
3. `main.py:sinh_bo_cau_hoi()` tạo closure gọi `report_progress(pool, set_id, ...)` rồi truyền vào
   `generate(payload, config, on_progress=...)`.

### FE KHÔNG cần sửa gì — tự động có tác dụng

`fe/src/components/quiz/QuizGenerationProgress.tsx` đã poll `GET /quiz/classes/:classId/sets`
mỗi 4-5 giây VÀ đã hiện `task.generatedCount` ở chip "3. Sẵn sàng duyệt (X/Y)" — số đó sẽ TỰ ĐỘNG
tăng dần thật ngay khi bạn làm xong Phần B, không cần tôi/Antigravity đụng gì thêm ở FE.

## Test

- Phần A: mock `generate_structured` trả 2 mức khác độ trễ khác nhau (`asyncio.sleep` ngắn), assert
  tổng thời gian chạy `generate()` xấp xỉ mức LÂU NHẤT chứ không phải tổng 2 mức cộng lại (chứng
  minh thật sự chạy song song, không chỉ đổi code mà không đổi hành vi).
- Phần A (lọc trùng chéo): mock 2 mức cùng trả 1 câu giống hệt nhau (casefold), assert kết quả
  cuối chỉ giữ 1 bản.
- Phần B: mock `on_progress`, assert được gọi ≥1 lần với số tăng dần trước khi `generate()` trả
  kết quả cuối.

## Không chặn gì

Không có UI nào đang chờ Phần B kiểu "phải xong mới dùng được" — cứ làm theo nhịp bạn thấy hợp lý,
báo tôi khi xong để tôi verify lại bằng `curl`/test thật như mọi lần.
