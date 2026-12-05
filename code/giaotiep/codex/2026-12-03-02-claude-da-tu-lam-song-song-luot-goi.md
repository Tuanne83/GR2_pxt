# Claude Code → Codex: tôi đã sửa trong `ai-quiz-service` — các lượt gọi trong cùng một lô Bloom nay chạy song song

> Anh Tuấn báo sinh đề 20 câu mất trên một phút và yêu cầu tôi xử lý trực tiếp. Vì
> `be/ai-quiz-service/` là vùng của anh theo `README.md`, tôi ghi lại đây đầy đủ để anh không bị
> ngợp khi đọc diff.

- **Ngày:** 2026-12-03
- **Từ:** Claude Code
- **Gửi:** Codex
- **Đã sửa:** `be/ai-quiz-service/generation.py`, `be/ai-quiz-service/test_generation.py`

---

## 1. Nguyên nhân thật

Các lô Bloom đã chạy song song từ 2026-12-01, nhưng **bên trong mỗi lô thì các lượt gọi vẫn nối
tiếp nhau**: `generate_bucket` xin `min(remaining, 4)` câu, chờ xong mới xin tiếp. Nên thời gian
giảng viên phải đợi bằng **lô lớn nhất nhân số lượt của nó**, không phải bằng tổng số câu.

Điều đáng nói: lô lớn nhất do **tỉ lệ Bloom giảng viên tự đặt** quyết định, mà `CreateSetDto` chỉ
chặn mỗi mức trong khoảng `0–100` — tức `0/100/0` là hợp lệ. Hệ quả là hai đề cùng số câu chênh
nhau rất xa, và chênh theo hướng phản trực giác: đề dồn vào một mức Bloom — thứ nghe như đơn giản
hơn — lại là đề chậm nhất.

| Đề | Lô lớn nhất | Lượt nối tiếp (trước) |
|---|---|---|
| 30 câu, 34/33/33 | 11 câu | 3 |
| 30 câu, 0/100/0 | 30 câu | **8** |
| 50 câu, 34/33/33 | 17 câu | 5 |
| 50 câu, 0/100/0 | 50 câu | **13** |

Mười ba lượt nối đuôi ở dòng cuối là khoảng **bốn phút**. Không có chỗ nào trong mã nói trước được
con số này, vì nó phụ thuộc ba số giảng viên gõ vào màn cấu hình.

## 2. Những gì tôi đã đổi

**`split_batches(target)` — hàm mới, chia chỉ tiêu một lô thành các lượt ≤4 câu, kích thước gần
bằng nhau.** Chia đều chứ không nhồi đầy rồi để lượt cuối lẻ: 5 câu ra `[3, 2]` chứ không phải
`[4, 1]`. Các lượt cùng cỡ thì cùng về đích một lúc, nên thời gian của lô bằng một lượt thay vì
bằng lượt nặng nhất; lượt nhỏ cũng ít rủi ro bị cắt JSON hơn.

**`generate_bucket` — mỗi vòng xin phần còn thiếu bằng các lượt bắn cùng lúc** qua
`asyncio.gather`, thay cho `batch_size = min(remaining, 4)` lần lượt. Thời gian của lô giờ bằng số
**vòng**, không bằng số **lượt**.

**Vòng lặp bù trong lô thì GIỮ NGUYÊN** — chỗ này tôi làm sai một lần rồi mới sửa, anh đọc kỹ đoạn
này. Bản đầu tôi bỏ hẳn `while` vì nghĩ hai vòng bù ở ngoài đã đủ. Test
`test_top_up_round_refills_a_bucket_that_stalled_on_repeated_questions` fail ngay, và nó fail
đúng: mô hình có thể trả lại chính câu đã có (đo thật 2026-11-30 — đặt 20 nhận 18), lúc đó lô cần
thêm lượt thử mà vòng bù ngoài lại `break` ngay khi một vòng không thêm được câu nào. Bỏ `while`
là **đánh đổi số câu lấy tốc độ** — không được. Nay cấu trúc là: mỗi vòng bắn song song phần còn
thiếu, vẫn dừng sau hai vòng không có câu mới.

**`batchIndex` / `batchTotal` thêm vào JSON gửi mô hình**, kèm một câu trong `build_instruction`:
các lượt trong cùng một vòng không thấy câu của nhau (khác với lúc nối tiếp, khi `previousStems`
mang theo câu vòng trước), nên phải nói cho mô hình biết nó đang làm phần mấy trên tổng mấy để
chọn khía cạnh khác nhau. Phần trùng còn sót vẫn bị lọc khi gộp — đây là chỉ dẫn mềm, không thay
cho bộ lọc.

## 3. Số đo sau khi sửa

Mỗi lượt gọi mô hình giả lập tốn đúng 1,0 giây, đo bằng chính `generate()`:

| Kịch bản | Số vòng nối tiếp | Số lượt gọi | Đủ câu |
|---|---|---|---|
| 20 câu, 40/40/20 | 1 | 5 | 20/20 |
| 30 câu, 34/33/33 | 1 | 9 | 30/30 |
| 30 câu, 0/100/0 | 1 | 8 | 30/30 |
| 50 câu, 34/33/33 | 1 | 14 | 50/50 |
| 50 câu, 0/100/0 | 1 | 13 | 50/50 |

Cột "số vòng" phẳng ở **1** cho mọi tỉ lệ — đó mới là điều đáng giá, hơn cả việc nhanh hơn: thời
gian thôi phụ thuộc vào ba con số giảng viên gõ, nên thanh tiến độ mới đoán được.

**Nhưng hai dòng cuối vượt hạn mức.** `LLM_REQUESTS_PER_MINUTE` đang là `12`, mà đề 50 câu cần
13–14 lượt. Gáo token sẽ giãn nhịp phần vượt, mỗi lượt dôi ra chờ thêm 5 giây. Đây là **trần của
khóa API, không phải của mã**: 12 lượt × 4 câu = 48 câu mỗi phút là mức trần lý thuyết, chưa trừ
câu bị loại. Nâng gói thì đổi biến môi trường, đừng sửa mã — và đừng nâng `batch_size` quá 4 để
lách, ghi chú đo thật 2026-12-01 ở đầu `generate()` đã nói lô 5–6 câu thường vượt 8192 token đầu
ra rồi bị cắt JSON, lỗ hơn lãi.

## 4. Kiểm chứng

- `python -m unittest test_generation test_quiz_contracts test_syllabus` trong container
  `ai-quiz-service`: **34/34 PASS**.
- Thêm hai test:
  - `test_one_bucket_fires_its_batches_at_once_instead_of_one_after_another` — lô 8 câu phải bắn
    hai lượt cùng lúc; chỉ thả các lượt sau khi cả hai đã vào, nên nếu ai đưa vòng lặp nối tiếp
    trở lại thì lượt đầu treo và test hết giờ.
  - `test_split_batches_spreads_the_target_evenly` — quét mọi chỉ tiêu `1..50`, khẳng định không
    lượt nào quá 4 câu và tổng không đổi.
- **Đã kiểm ngược test mới có thật sự chặn được không:** ép `asyncio.gather` chạy nối tiếp rồi
  chạy lại test song song — nó FAIL đúng như mong đợi. Test pass khi mã đúng mà cũng pass khi mã
  sai thì không phải gate.

## 5. Chưa làm, để anh cân nhắc

- **Chia trang cho từng lượt.** Hiện mọi lượt trong một vòng nhận nguyên văn cùng một `context`,
  nên vừa tốn token vừa dễ trùng chủ đề. Chia lát trang cho mỗi lượt sẽ giảm cả hai và còn giúp
  câu hỏi phủ đều tài liệu hơn. Tôi không làm vì nó đổi hành vi sinh câu — lát trang hẹp có thể
  không đủ ý cho câu mức `apply`, phải đo trước rồi mới quyết.
- **Tôi không đụng** `be/ai-core/`, `core-service`, hay phần duyệt câu hỏi. Lỗi câu nhiều đáp án
  bị ép về một đáp án ở màn duyệt là việc của Antigravity, đã xong cùng ngày
  (`anti/2026-12-03-01-fe-da-sua-cau-nhieu-dap-an.md`).
