# Việc giao diện cần làm — Nhịp 4, phần Trợ giảng ảo (`FC.TGAR.HDS`)

> **ĐÃ BỊ THAY THẾ** bởi `2026-11-28-fe-da-tich-hop-s4-tgar.md` (cùng ngày, muộn hơn).
> Phần "cần làm" trong file này đã được Claude Code làm xong. Giữ lại vì **Mục 2
> (thứ tự sự kiện SSE)** và **Mục 3 (hạn mức lượt hỏi)** vẫn là mô tả hợp đồng
> đúng và hữu ích khi đọc mã.

> Bàn giao từ backend. Phần này dựng màn `SCR-TR-01` — tab *Trợ giảng ảo* trong
> Không gian lớp học (`SCR-03`). Backend đã xong và đã kiểm; giao diện chưa có gì.
>
> Tầng API đã viết sẵn ở `fe/src/api/tutor.ts` — **dùng nó, đừng tự gọi `fetch`**.
> Phần hỏi đáp là luồng SSE, không phải JSON thường, và có mấy cái bẫy về thứ tự
> sự kiện đã xử lý sẵn trong đó.

---

## 0. Một màn, một luồng

Tab *Trợ giảng ảo* chỉ có đúng một việc: sinh viên gõ câu hỏi, câu trả lời hiện
dần từng cụm từ, kết thúc bằng các thẻ trích dẫn trang tài liệu.

```
┌──────────────────────────────────────────────┐
│ Trợ giảng ảo                   Còn 48/50 lượt│
├──────────────────────────────────────────────┤
│  [Sinh viên] Mô hình OSI gồm những tầng nào? │
│                                               │
│  [Giải thích lý thuyết]                       │
│  Mô hình OSI gồm 7 tầng: Vật lý, Liên kết…    │
│                                               │
│  📄 mang-may-tinh.pdf, trang 7                │
├──────────────────────────────────────────────┤
│ [ Nhập câu hỏi…                   ] [Gửi]    │
│                                   12/1.000   │
└──────────────────────────────────────────────┘
```

---

## 1. Hai lời gọi, hết

```ts
import { ask, fetchQuota } from '../api/tutor';

// Lúc mở tab: hiện nhãn "Còn X/50 lượt".
const { remaining, limit } = await fetchQuota(classId);

// Lúc bấm Gửi: trả về hàm DỪNG (không phải Promise).
const dung = ask(classId, { question, sessionId }, {
  onSession:   (d) => { /* d.sessionId, d.messageId, d.remaining */ },
  onMode:      (d) => { /* d.badge: "[Giải thích lý thuyết]" | "[Gợi ý tư duy Socratic]" */ },
  onDelta:     (t) => { /* nối t vào bong bóng đang hiện */ },
  onCitations: (c) => { /* đính thẻ trích dẫn, mở lại ô nhập */ },
  onRefusal:   (d) => { /* E-TR-03: hiện d.message, KHÔNG hiện bong bóng trả lời */ },
  onError:     (d) => { /* E-TR-02 hoặc E-TR-05: hiện d.message */ },
  onQuota:     (d) => { /* cập nhật lại nhãn Còn X/50 sau khi được hoàn lượt */ },
});

// Bấm Dừng phản hồi, rời tab, hoặc gửi câu khác:
dung();
```

---

## 2. Thứ tự sự kiện — thứ này quyết định cách dựng giao diện

Backend **bảo đảm** thứ tự sau, và giao diện nên dựa vào nó:

```
onSession  →  onMode  →  onDelta (nhiều lần)  →  onCitations     (trong phạm vi)
onSession  →  onRefusal  →  onQuota                              (ngoài phạm vi)
onSession  →  onError    →  onQuota                              (lỗi / quá hạn)
```

**Điều quan trọng nhất:** `onRefusal` và `onError` **không bao giờ** tới sau
`onDelta` đầu tiên. Backend chốt phán quyết "có trả lời được hay không" **trước**
khi phát chữ đầu tiên. Nghĩa là:

- Nhận `onDelta` đầu tiên → cứ mở bong bóng và vẽ, **không phải lo** sẽ phải xoá.
- Chưa có `onDelta` nào → đừng vẽ bong bóng rỗng, vì có thể sẽ là từ chối.

Cách dựng đúng: sau `onSession` hiện ba chấm *đang suy nghĩ*; `onDelta` đầu
tiên thì thay ba chấm bằng bong bóng; `onRefusal`/`onError` thì thay ba chấm
bằng khung thông báo.

---

## 3. Hạn mức lượt hỏi — đừng tự tính

`50` lượt mỗi môn mỗi ngày, làm mới lúc `00:00` giờ Việt Nam (`BR-03`).

**Luật:** nhãn *Còn X/50* chỉ đổi khi backend nói. Có đúng ba chỗ cho con số đó:

| Nguồn | Khi nào |
|---|---|
| `fetchQuota()` | mở tab, hoặc tải lại màn |
| `onSession(d).remaining` | ngay khi gửi — backend đã tạm giữ 01 lượt |
| `onQuota(d).remaining` | sau khi backend **hoàn trả** lượt |

**Đừng tự trừ 1 ở phía giao diện.** Có ba nhánh được hoàn lượt (ngoài phạm vi,
quá hạn 30 giây, dừng trước khi có chữ) và một nhánh không được hoàn (dừng sau
khi đã có chữ). Tự tính là sai ở ít nhất một nhánh.

Hết lượt → `onError` với `code: 'E-TR-02'`. Lúc đó khoá ô nhập và hiện đồng hồ
đếm ngược tới `00:00` giờ Việt Nam.

---

## 4. Hai chế độ sư phạm — chỉ việc hiện huy hiệu

`onMode` cho sẵn `badge`, hiện đúng chuỗi đó:

| `mode` | `badge` | Nghĩa |
|---|---|---|
| `theory` | `[Giải thích lý thuyết]` | câu hỏi lý thuyết, trả lời trực tiếp |
| `socratic` | `[Gợi ý tư duy Socratic]` | câu hỏi bài tập / xin mã nguồn — chỉ gợi mở |

Huy hiệu Socratic nên có màu tím theo `FC.TGAR.HDS.TD.01`. **Giao diện không tự
phân loại** — backend đã phân loại, tự đoán lại sẽ lệch.

---

## 5. Thẻ trích dẫn

`onCitations` trả về danh sách:

```ts
{ materialId, fileName, pageNumber, label, quotedText }
```

- `label` đã ghép sẵn (`"mang-may-tinh.pdf, trang 7"`) — hiện thẳng.
- Mỗi cặp (tài liệu, trang) chỉ có **một** thẻ, backend đã gộp trùng.
- `quotedText` là nguyên văn đoạn đã dùng, giữ lại từ lúc trả lời. Dùng cho
  tooltip, và cho trường hợp tài liệu gốc đã bị thay (`BR-06`).
- Nhấp vào thẻ để mở trình xem PDF đúng trang là `FC.TGAR.TDP` — **nhịp sau**,
  chưa có backend. Nhịp này cứ hiện thẻ ở dạng tĩnh.

---

## 6. Nút *Dừng phản hồi* (`TD.03`)

Trong lúc đang chảy chữ, hiện nút *Dừng*. Bấm thì gọi hàm `dung()` mà `ask` trả
về. Việc hủy truyền ngược tới dịch vụ AI, nên tiến trình sinh **dừng thật**.

Phải gọi `dung()` ở cả ba chỗ: nút *Dừng*, rời tab (dọn dẹp khi component bị
tháo), và gửi câu hỏi mới khi câu cũ còn đang chảy. `BR-08` chỉ cho **một** luồng
đang chảy mỗi sinh viên.

---

## 7. Ô nhập câu hỏi

| Ràng buộc | Nguồn |
|---|---|
| `5`–`1.000` ký tự (sau khi cắt khoảng trắng) | `BR.HDS.01` |
| `0` ký tự → nút Gửi khoá, **không** hiện cảnh báo | `NL.01`(a) |
| `1`–`4` ký tự → khoá Gửi + nhắc *"Câu hỏi quá ngắn (tối thiểu 5 ký tự)…"* | `NL.01`(a) |
| `> 1.000` → bộ đếm `{N}/1.000` chuyển đỏ + khoá Gửi | `NL.01`(b) |

Nên khoá nút Gửi tại giao diện thay vì để backend trả lỗi: backend **có** kiểm
(trả `E-SYS-400`) và **không** trừ lượt, nhưng để sinh viên chờ một vòng gọi mới
biết câu hỏi quá ngắn thì phí.

---

## 8. Khi tab bị tắt

Tab *Trợ giảng ảo* trong `SCR-03` có thể đang tạm ngưng: `workspace` trả về tab
kèm `unavailableMessage` (`E-LM-09`) khi Quản trị viên tắt phân hệ, hoặc giảng
viên tắt cho lớp. Giữ nguyên cách đã làm ở nhịp 3 — hiện tab mờ kèm câu đó,
**đừng** ẩn tab.

Gọi `fetchQuota` lúc tab đang tắt sẽ nhận `E-LM-09` (HTTP 409).

Giảng viên và Quản trị viên **không** đi cửa này — nhận HTTP 403 với mã
`E-SYS-403` và câu chung *"Bạn không có quyền thực hiện chức năng này."* (dùng
mã chung là quyết định đã chốt, không có mã `E-TR` riêng cho nhánh này). Trợ
giảng phục vụ sinh viên đang học lớp; giảng viên xem thống kê thắc mắc ở
`FC.TGAR.TKV`, nhịp sau.

---

## 9. Chạy thử tại máy

```bash
# 1. Hạ tầng + bốn dịch vụ AI
cd code && docker compose up -d

# 2. Core LMS (cổng 3000)
cd be/core-service && npm run seed && npm run dev

# 3. Giao diện
cd ../../fe && npm run dev
```

Đăng nhập `20236010` / `MatKhau@2026`, mở lớp `IT3080-01`, vào tab *Trợ giảng ảo*.

**Lưu ý quan trọng khi thử:** lớp mẫu **chưa có tài liệu nào được lập chỉ mục**,
nên mọi câu hỏi đều trả về `E-TR-03` (ngoài phạm vi) và hoàn lại lượt. Đó là
hành vi ĐÚNG — không có học liệu thì không được đoán. Muốn thử nhánh trả lời
thật thì tải một tệp PDF có chữ lên tab *Tài liệu học phần* trước, chờ trạng
thái *Đã sẵn sàng*, rồi hỏi về nội dung trong tệp đó.

Kiểm hợp đồng tầng API: `cd code/fe && npm run test:api`.

---

## 10. Những chỗ nhịp này CHƯA làm — đừng dựng giao diện cho chúng

| Chức năng | Mã | Vì sao chưa |
|---|---|---|
| Nhấp thẻ trích dẫn mở PDF đúng trang | `FC.TGAR.TDP` | chưa có backend |
| Ghim câu trả lời chuẩn (Pinned FAQ) | `FC.TGAR.GHM` | chưa có backend |
| Thống kê thắc mắc cho giảng viên | `FC.TGAR.TKV` | chưa có backend |
| Câu hỏi gợi ý tiếp theo | `FC.TGAR.DGP` | chưa có backend |
| Đánh giá hữu ích / chưa hữu ích | bảng `answer_feedbacks` | bảng có, API chưa có |
| Danh sách phiên trò chuyện cũ | — | API chưa có; nhịp này mỗi lần mở tab là một phiên mới |

---

## 11. Tốc độ phản hồi — giao diện cần biết để làm phần *đang suy nghĩ*

Đo thật trên mô hình đang dùng (`gemini-3.5-flash-lite`, mạng tại Việt Nam):
chữ đầu tiên **2,5–3,6 giây**, hoàn tất **4,8–5,5 giây**. `BR-08` đã được chỉnh
theo số đo này (chữ đầu `<= 4,0` giây, hoàn tất `<= 8,0` giây), nên backend đang
**trong mốc**.

Nhưng ba giây vẫn là ba giây: phần *đang suy nghĩ* phải làm cho tử tế — hiện ba
chấm hoặc khung xương **ngay sau `onSession`**, đừng để màn hình đứng im chờ
`onDelta` đầu tiên.
