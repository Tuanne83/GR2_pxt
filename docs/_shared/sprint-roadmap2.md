---
type: sprint-roadmap
project: GR2 — AI Learning Platform
status: draft
updated: 2026-11-18
links:
  - docs/_shared/sprint-roadmap.md
  - docs/_shared/project-profile.md
  - docs/project-overview/srs/MD.AUTH.md
---

# Thu hẹp GR2 khi phải giữ đủ 6 phân hệ

> **Ràng buộc bắt buộc (chốt 2026-11-18):** giáo viên hướng dẫn yêu cầu GR2 phải có **đủ sáu phân hệ** `AUTH`, `LMSC`, `TGAR`, `QLTN`, `CBTL`, `LTHT`, **triển khai thành đủ sáu dịch vụ riêng** đúng như sơ đồ trong roadmap cũ. Không được bỏ phân hệ nào sang ĐATN, cũng không được gộp bốn dịch vụ AI làm một.
>
> Tài liệu này **không thay thế** [sprint-roadmap.md](sprint-roadmap.md). Bản cũ giữ nguyên vai trò **bản thiết kế đầy đủ của sản phẩm** — đó là thứ chứng minh đề tài được phân tích trọn vẹn. Tài liệu này trả lời câu khác: *giữ đủ sáu phân hệ thì cắt ở đâu để một người làm được trong một học kỳ.*

---

## 0. Bảng chia việc GR2 ↔ GR3

**GR2 làm 28 chức năng · GR3 làm 18 chức năng · tổng 46.** Cả sáu phân hệ đều có mặt ở GR2.

| Phân hệ | Làm ở **GR2** | Để lại **GR3** | Mức độ sâu ở GR2 |
|---|---|---|---|
| **AUTH**<br>Xác thực &<br>quản trị tài khoản | • `DNH` Đăng nhập, đăng xuất, phân quyền ✅<br>• `DMK` Kích hoạt và đổi mật khẩu ✅<br>• `QLT` Tra cứu, đặt lại mật khẩu, khóa/mở khóa ✅<br>• `CPT` Cấp phát tài khoản — **chỉ tạo đơn lẻ** | • `CPT` phần **nhập hàng loạt từ Excel** | **A** — sản phẩm<br>*(đã xong)* |
| **LMSC**<br>Xương sống<br>học vụ | • `DMH` Danh mục Học kỳ, Khoa/Viện, Môn học<br>• `MLH` Mở lớp, phân công giảng viên<br>• `DMC` Danh mục chương môn học<br>• `CDR` **Chuẩn đầu ra môn học** — nhập tay + bóc tách đề cương bằng AI<br>• `TLH` Kho tài liệu học phần<br>• `KGL` Dashboard và không gian lớp<br>• `CHH` Công tắc AI + hạn mức — **một cấp** | • `GDS` **Ghi danh và quản lý danh sách sinh viên** — cả đơn lẻ lẫn nhập Excel<br>• `CHH` phần cấu hình **hai cấp** có ghi đè + màn **giám sát sức khỏe** dịch vụ | **B** — vận hành được |
| **TGAR**<br>Trợ giảng<br>ảo RAG | • `KTT` Lập chỉ mục tài liệu vào vector<br>• `HDS` Hỏi đáp dạng luồng, điều tiết phong cách<br>• `TDP` Bấm trích dẫn nhảy đúng trang PDF | • `QLP` Quản lý phiên trò chuyện đa chủ đề<br>• `DGP` Đánh giá câu trả lời + gợi ý câu hỏi tiếp<br>• `GHM` Ghim câu trả lời chuẩn của giảng viên<br>• `TKV` Thống kê chủ đề thắc mắc ẩn danh | **B** — vận hành được |
| **QLTN**<br>Sinh đề<br>trắc nghiệm | • `TBG` Tải bài giảng, cấu hình sinh đề 3 mức Bloom<br>• `TTD` Theo dõi tiến độ sinh đề qua hàng đợi<br>• `DUY` Duyệt và sửa bộ câu hỏi<br>• `XBN` Xuất bản thành bài kiểm tra<br>• `LAM` Sinh viên làm bài, chấm tự động<br>• `KQ` Xem kết quả và lời giải thích | **Toàn bộ tầng ngân hàng câu hỏi:**<br>• `LNH` Lưu câu hỏi vào ngân hàng<br>• `TKN` Tra cứu, lọc ngân hàng<br>• `SCH` Sửa câu hỏi theo phiên bản<br>• `TBK` Soạn đề từ ngân hàng | **B** luồng sinh đề<br>**C** luồng thi |
| **CBTL**<br>Chấm<br>tự luận | • `TDB` Đề bài tự luận + barem điểm<br>• `LNB` Sinh viên làm và nộp bài<br>• `CTD` AI chấm theo barem **kèm trích bằng chứng**<br>• `KGC` Giảng viên thẩm định trên không gian 2 cột<br>• `CBD` Phê duyệt và công bố điểm cả lớp | • `QLC` Bảng theo dõi tiến độ chấm<br>• `DCD` Đối chiếu nghi vấn đạo văn<br>• `XPK` Sinh viên xem bằng chứng + gửi phúc khảo<br>• `GPK` Giảng viên giải quyết phúc khảo | **C** — trình diễn |
| **LTHT**<br>Lộ trình<br>học tập | • `TMT` Khai mục tiêu, AI sinh lộ trình theo tuần<br>• `TDT` Theo dõi lộ trình, đánh dấu hoàn thành<br>• `HTG` Hỏi trợ giảng ngay từ nhiệm vụ lộ trình | • `KCN` Làm bài kiểm chứng năng lực<br>• `DGK` Đánh giá kiểm chứng, mở khóa chặng sau<br>• `TCB` Tái cân bằng lộ trình thích ứng<br>• `TLL` Tạo lại lộ trình, xem lịch sử<br>• `GSL` Giảng viên giám sát lộ trình cả lớp | **C** — trình diễn |

**Ba mức độ sâu** (chi tiết ở Mục 2): **A** đủ ma trận lỗi, ghi vết, phép thử tự động · **B** luồng chính và các nhánh lỗi chính · **C** luồng chính chạy thật, nhánh phụ chưa làm.

> **Cắt `GDS` thì dữ liệu ghi danh phải lấy từ script seed.** Mọi màn hình phía sinh viên đều cần biết sinh viên thuộc lớp nào: không gian lớp, hỏi trợ giảng, làm bài thi, nộp tự luận, lộ trình học. Không có màn hình ghi danh thì bảng `class_enrollments` phải được script `npm run seed` đổ sẵn, nếu không toàn bộ phía sinh viên sẽ trống. Cái để lại GR3 là **màn hình quản lý danh sách**, không phải dữ liệu.

**Quy tắc chọn:** mỗi phân hệ ở GR2 phải đi hết **một vòng người dùng nhìn thấy được**. Vì thế `QLTN` giữ cả `LAM` và `KQ` (sinh đề xong phải có người làm bài và xem điểm), `CBTL` giữ `CBD` (chấm xong sinh viên phải thấy điểm). Cái bị cắt là các nhánh phụ và các tầng chỉ có ý nghĩa khi dùng thật ở quy mô lớn.

---

## 1. Hệ quả trực tiếp của ràng buộc

Giữ đủ sáu phân hệ thì **không còn cắt được theo chiều rộng**. Chỗ cắt duy nhất còn lại là **chiều sâu**: mỗi phân hệ chỉ làm luồng xương sống, các nhánh phụ để dành.

Điều này phải nói thẳng ngay từ đầu, vì nó quyết định cách viết báo cáo: **đủ sáu phân hệ và đều sâu như nhau là hai thứ không cùng có được** trong phạm vi một người một học kỳ. Phải chọn: hoặc sáu phân hệ với độ sâu không đều và khai báo rõ ràng, hoặc ít phân hệ hơn mà đều sâu. Thầy đã chọn vế đầu, nên phần còn lại của tài liệu này đi theo vế đó.

### 1.1. Khối lượng thật, đo trên chính repo

Phần `AUTH` đã làm xong 3 trong 4 chức năng, nên có số liệu thật để suy ra phần còn lại.

| Đã đo | Con số |
|---|---|
| Mã nguồn backend cho 3 chức năng `AUTH` | **2.652 dòng** TypeScript, 39 tệp |
| Phép thử cho 3 chức năng đó | 106 phép thử HTTP + 14 phép thử đơn vị |
| Bình quân mỗi chức năng | **≈ 880 dòng backend**, chưa tính giao diện |
| Số màn hình các FC tham chiếu | **27 màn** (hiện có 8 bản phác thảo, 0 màn hoàn thiện) |

`AUTH` là phân hệ **đơn giản nhất**: không gọi mô hình ngôn ngữ, không hàng đợi, không vector, không PDF. Nhân con số đó cho 46 chức năng ra khoảng **40.000 dòng backend**, cộng 27 màn React, cộng bốn dịch vụ Python, cộng năm CSDL. Bản roadmap cũ đặt khối lượng đó vào 14 tuần, tức **3,3 chức năng mỗi tuần** liên tục, một người, song song các môn khác, và còn phải viết quyển báo cáo.

**Vấn đề không phải anh làm chậm.** 106 phép thử cho 3 chức năng là mức kỹ lưỡng của luận văn; chính mức kỹ lưỡng đó là thứ không nhân lên được cho 46 chức năng.

---

## 2. Ba mức độ sâu — khái niệm then chốt của tài liệu này

Vì không cắt được phân hệ, phải định nghĩa rõ **làm đến đâu thì gọi là xong**. Dùng ba mức:

| Mức | Nghĩa là gì | Dấu hiệu nhận biết |
|---|---|---|
| **A — Sản phẩm** | Đủ ma trận lỗi, ghi vết kiểm toán, phép thử tự động cho từng nhánh, xử lý biên | Bấm lệch đường vẫn trả đúng mã lỗi nghiệp vụ; có phép thử hồi quy |
| **B — Vận hành được** | Luồng chính và các nhánh lỗi chính; ghi vết các thao tác quan trọng; phép thử theo luồng | Người dùng thật dùng được; chưa phủ hết biên, chưa chịu tải |
| **C — Trình diễn** | Luồng chính chạy thật với dữ liệu thật; nhánh phụ chưa làm; giới hạn ghi rõ trong báo cáo | Bấm đúng đường thì chạy; bấm lệch thì trả lỗi chung `E-SYS-*` |

Phân bổ mức cho sáu phân hệ, theo đúng thứ tự phụ thuộc — càng nằm sâu ở nền thì càng phải chắc:

| Phân hệ | Mức | Vì sao mức đó |
|---|---|---|
| `AUTH` | **A** | Đã xong ở mức này. Là nền của mọi phân hệ khác, lỗi ở đây làm sai mọi thứ phía trên |
| `LMSC` | **B** | Cung cấp lớp học, chương, tài liệu cho cả bốn phân hệ AI. Sai dữ liệu nền thì bốn phân hệ AI đều sai theo |
| `TGAR` | **B** | Trục AI được chọn làm trục trình bày chính khi bảo vệ, và là nơi viết lần đầu phần lõi AI dùng chung |
| `QLTN` | **B** cho luồng sinh đề · **C** cho luồng thi | Phần sinh đề mang luận điểm AI; phần thi là nghiệp vụ CRUD, và còn bị `LTHT` dùng lại nên phải chạy được |
| `CBTL` | **C** | Luận điểm "giữ người trong vòng lặp" thể hiện được ngay ở luồng chính |
| `LTHT` | **C** | Nằm cuối chuỗi phụ thuộc, tiêu thụ đầu ra của ba phân hệ kia |

**Bảng này là thứ phải đưa vào quyển báo cáo.** Khai báo trước độ sâu từng phân hệ là trung thực học thuật, và nó chặn trước câu hỏi khó nhất của hội đồng: *"chỗ này sao bấm vào lại lỗi?"*

---

## 3. Năm đòn tiết kiệm không cắt bất kỳ chức năng nào

Đây là phần quan trọng nhất của tài liệu. Năm việc dưới đây giảm khối lượng rất nhiều mà **không bỏ một chức năng nào** khỏi phạm vi. Đòn thứ nhất là cách trả giá thấp nhất cho ràng buộc sáu dịch vụ; bốn đòn còn lại là tiết kiệm thuần.

### 3.1. Sáu dịch vụ là ràng buộc — đây là cách trả giá thấp nhất

**Thầy yêu cầu đủ sáu dịch vụ triển khai riêng** (chốt 2026-11-18), nghĩa là bốn dịch vụ Python tách rời đúng như roadmap cũ:

```
frontend              ── giao diện React
core-service  (Node)  ── AUTH + LMSC
ai-tutor-service      ── TGAR
ai-quiz-service       ── QLTN
ai-grading-service    ── CBTL
ai-path-service       ── LTHT
```

Gộp bốn dịch vụ AI thành một là **không còn là lựa chọn**. Nhưng cái đắt của việc tách không nằm ở chức năng — chức năng y nguyên — mà nằm ở chỗ **nhân bản bốn lần phần khung**. Và phần khung đó nhân bản được **gần như miễn phí** nếu làm đúng năm việc sau.

| Việc | Làm một lần ở đâu | Mỗi dịch vụ còn phải viết |
|---|---|---|
| **Thư viện nội bộ `ai-core`** — đọc PDF, chia đoạn, khách gọi mô hình, kiểm định đầu ra, khung tiêu thụ hàng đợi (Mục 3.2) | Một gói Python thật trong `code/be/ai-core/` | Không gì. Cài bằng `pip install -e ../ai-core` khi phát triển |
| **Ảnh nền dùng chung** `gr2-ai-base` — Python, phụ thuộc nặng, `ai-core` đã cài sẵn | Một `Dockerfile` cho ảnh nền | `Dockerfile` **4 đến 5 dòng**: `FROM gr2-ai-base`, sao mã riêng, đặt lệnh khởi động |
| **Khuôn khởi tạo dịch vụ** — hàm `create_service(handlers=[...])` lo nạp cấu hình, ghi log, điểm cuối `/health`, nối CSDL, nối hàng đợi | Trong `ai-core` | `main.py` khoảng **10 dòng**: khai báo bộ xử lý của riêng phân hệ mình |
| **Khối cấu hình chung trong `docker-compose.yml`** — dùng mỏ neo YAML `x-ai-service: &ai-service` cho biến môi trường, `depends_on`, `healthcheck`, `restart` | Một khối trong compose | **4 đến 5 dòng**: `<<: *ai-service`, tên, cổng, tên hàng đợi |
| **CSDL riêng cho từng dịch vụ** | **Đã làm xong** — `infra/init-db` đã tạo sẵn `gr2_core`, `gr2_tgar`, `gr2_qltn`, `gr2_cbtl`, `gr2_ltht` | Không gì |

Làm theo cách này thì chi phí thật của ràng buộc sáu dịch vụ là: **khoảng hai đến ba ngày dựng ảnh nền cộng `ai-core`, rồi nửa ngày cho mỗi dịch vụ thêm vào.** Tổng cộng **khoảng một tuần**, không phải hai đến ba tuần.

Cách làm sai — và là cách đắt gấp ba — là dựng bốn thư mục Python độc lập rồi **sao chép** phần khung sang từng cái. Lúc đó sửa một lỗi trong phần đọc PDF phải sửa bốn nơi, và chúng sẽ lệch nhau.

> **Hai điều phải quyết sớm, trước khi dựng dịch vụ AI thứ hai:**
>
> 1. **Mỗi dịch vụ AI chạy cả phần đáp ứng đồng bộ lẫn phần tiêu thụ hàng đợi trong một tiến trình.** Ví dụ `ai-tutor-service` vừa có điểm cuối hỏi đáp dạng luồng (`TGAR.HDS`) vừa có bộ tiêu thụ việc lập chỉ mục (`TGAR.KTT`). FastAPI lo phần HTTP, một tác vụ nền trong cùng vòng lặp sự kiện lo phần hàng đợi. Tách thành hai tiến trình nữa thì thành tám dịch vụ, không ai yêu cầu thế.
> 2. **Chỉ `ai-tutor-service` nạp mô hình nhúng vector.** Bốn tiến trình Python mỗi cái nạp một mô hình nhúng cục bộ sẽ ăn hết bộ nhớ máy demo. Ba dịch vụ còn lại chỉ gọi mô hình ngôn ngữ qua mạng, không cần nhúng. Nếu dùng nhúng qua API thì vấn đề này biến mất hoàn toàn.

**Lợi thế đi kèm cho báo cáo:** sơ đồ triển khai thực tế **khớp đúng** sơ đồ thiết kế trong roadmap cũ, nên không phải viết mục giải trình vì sao số đơn vị triển khai ít hơn thiết kế.

### 3.2. Một lõi AI dùng chung, bốn bộ chuyển đổi mỏng

Bốn phân hệ AI dùng chung rất nhiều thứ. Viết một lần trong `ai-service/core/`:

| Thành phần dùng chung | Phân hệ nào dùng |
|---|---|
| Trích xuất text từ PDF kèm số trang | `TGAR` lập chỉ mục · `QLTN` đọc bài giảng · `CBTL` đọc bài nộp PDF |
| Chia đoạn theo cấu trúc tài liệu | `TGAR` · `QLTN` |
| Khách gọi mô hình ngôn ngữ: thử lại, đếm token, chặn hạn mức, hết thời gian | Cả bốn |
| Kiểm định đầu ra JSON theo lược đồ và xử lý khi mô hình trả sai định dạng | Cả bốn |
| Bộ tiêu thụ hàng đợi: nhận việc, báo tiến độ, ghi lỗi, thử lại | `TGAR` · `QLTN` · `CBTL` |
| Nhúng vector và truy vấn Qdrant | `TGAR` · `CBTL` (đo tương đồng) |

Sau khi có lõi này, mỗi phân hệ AI còn lại chỉ là **một câu lệnh cho mô hình, một lược đồ kết quả, một bộ xử lý**. Đây là thứ biến "bốn phân hệ AI" thành "một lõi và bốn bộ chuyển đổi mỏng".

**Hệ quả cho lộ trình:** phân hệ AI làm **đầu tiên** đắt gấp nhiều lần ba phân hệ sau. Vì vậy Sprint của `TGAR` được cấp ba tuần, còn `CBTL` và `LTHT` mỗi phân hệ chỉ một đến hai tuần.

### 3.3. Bộ thành phần giao diện dùng chung, dựng trước khi dựng màn

27 màn hình nhưng chúng chia sẻ bảy thành phần:

khung bố cục và điều hướng theo vai trò · bảng dữ liệu có phân trang và bộ lọc · biểu mẫu có hiển thị lỗi theo mã `E-*` · hộp thoại xác nhận · trình xem PDF có nhảy trang · khung hội thoại dạng luồng · thẻ thống kê.

Dựng bảy thành phần đó cho chắc ở hai Sprint đầu thì các màn về sau chủ yếu là lắp ghép. **Màn thứ 10 đến 27 rẻ hơn màn thứ 1 đến 9 rất nhiều** — nhưng chỉ khi bảy thành phần kia được làm tử tế từ đầu, không vá dần.

### 3.4. Ngân sách kiểm thử theo mức, không kiểm đều tay

`AUTH` hiện có 106 phép thử HTTP. Không thể làm thế cho 28 chức năng.

| Phạm vi | Mức kiểm thử |
|---|---|
| `AUTH` | Giữ nguyên bộ hiện có (đã viết, không phải làm lại) |
| `LMSC` | Smoke test theo luồng: tạo được, sửa được, xóa được, phân quyền đúng |
| Mỗi phân hệ AI | **Một** luồng chính, cộng ba nhánh lỗi gọi mô hình: hết hạn mức, mô hình trả sai định dạng, quá thời gian chờ |
| Phần CRUD còn lại | Kiểm tay theo bảng danh mục, ghi lại kết quả |

Ba nhánh lỗi gọi mô hình là bắt buộc không được cắt — chúng là chỗ hệ thống AI vỡ trong thực tế, và là chỗ hội đồng hỏi.

### 3.5. Dùng lại luồng giữa các phân hệ, vừa rẻ vừa là bằng chứng tích hợp

| Chỗ dùng lại | Tiết kiệm được gì |
|---|---|
| `LTHT.KCN` (kiểm chứng năng lực) dùng lại luồng làm bài của `QLTN.LAM` | Không viết lại đồng hồ, tự lưu, chấm tự động |
| `LTHT.HTG` (hỏi trợ giảng từ nhiệm vụ) dùng lại `TGAR.HDS` | Chỉ thêm việc truyền ngữ cảnh chương |
| `QLTN` và `CBTL` dùng chung kho tài liệu `LMSC.TLH` | Không có kho tệp riêng cho từng phân hệ |
| `TGAR` và `QLTN` dùng chung pipeline đọc PDF | Xem Mục 3.2 |

Những chỗ nối chéo này **chính là bằng chứng tích hợp liên phân hệ** mà hội đồng muốn thấy ở một đề tài microservice. Chúng vừa rẻ vừa đáng khoe, nên tuyệt đối không cắt.

---

## 4. Phạm vi đề xuất: 28 chức năng, đủ sáu phân hệ

| Phân hệ | Giữ | Để dành ĐATN | Mức |
|---|---|---|---|
| `AUTH` | 4 (3 đã xong) | 0 | A |
| `LMSC` | 7 | 1 | B |
| `TGAR` | 3 | 4 | B |
| `QLTN` | 6 | 4 | B / C |
| `CBTL` | 5 | 4 | C |
| `LTHT` | 3 | 5 | C |
| **Tổng** | **28** | **18** | |

**Còn 25 chức năng phải làm** (3 đã xong). Cắt 18 trong 46, giữ nguyên cả sáu phân hệ.

### 4.1. `AUTH` — giữ cả 4

| Mã FC | Quyết định |
|---|---|
| `FC.AUTH.DNH` · `FC.AUTH.DMK` · `FC.AUTH.QLT` | **Đã xong** |
| `FC.AUTH.CPT` | **Giữ phần tạo đơn lẻ** · cắt nhập hàng loạt từ Excel (script seed đã lo việc dựng dữ liệu mẫu; mã lỗi `E-AU-06` tạm chưa có nơi dùng, ghi rõ là phạm vi mở rộng) |

### 4.2. `LMSC` — giữ 7, cắt 1

| Mã FC | Quyết định | Lý do |
|---|---|---|
| `FC.LMSC.DMH` | **Giữ trọn** | Không có môn học thì không mở được lớp |
| `FC.LMSC.MLH` | **Giữ trọn** | Lớp học là đơn vị phân quyền của mọi tính năng AI |
| `FC.LMSC.GDS` | **Cắt toàn bộ sang GR3** | Dữ liệu ghi danh vẫn bắt buộc phải có, lấy từ script seed — xem ghi chú ở Mục 0. Thứ để lại GR3 là màn hình quản lý danh sách sinh viên |
| `FC.LMSC.DMC` | **Giữ trọn** | Cả ba phân hệ `TGAR`, `QLTN`, `LTHT` đều lọc theo chương |
| `FC.LMSC.TLH` | **Giữ trọn** | Đầu vào của `TGAR` và `QLTN`. Phần kiểm `has_text_layer` phải giữ vì nó quyết định tài liệu có lập chỉ mục được không |
| `FC.LMSC.KGL` | **Giữ trọn** | Cửa vào của người dùng |
| `FC.LMSC.CHH` | **Giữ công tắc AI một cấp và hạn mức ngày** · cắt cấu hình hai cấp có ghi đè cấp lớp, cắt màn giám sát sức khỏe | Cần công tắc để demo bật/tắt AI và cần hạn mức để chặn tràn chi phí gọi mô hình. Vẫn làm điểm cuối `/health` cho mỗi dịch vụ vì Docker Compose cần, chỉ cắt **màn hình** giám sát |
| `FC.LMSC.CDR` | **Giữ trọn** — bắt buộc theo yêu cầu | Làm **hai nhịp**: S3 nhập và duyệt chuẩn đầu ra **bằng tay**, S5 thêm tải đề cương PDF và **bóc tách bằng AI**. Tách vì phần bóc tách cần `ai-core` (chỉ có từ S4) và chạy trong `ai-quiz-service` — chuẩn đầu ra vốn sinh ra để đối chiếu với đề thi. Nhập tay luôn là đường lùi khi AI bóc tách sai |

### 4.3. `TGAR` — giữ 3, cắt 4

| Mã FC | Quyết định | Lý do |
|---|---|---|
| `FC.TGAR.KTT` | **Giữ trọn** | Lõi kỹ thuật. Chạy qua RabbitMQ để chứng minh mẫu xử lý bất đồng bộ |
| `FC.TGAR.HDS` | **Giữ trọn** | Lõi nghiệp vụ |
| `FC.TGAR.TDP` | **Giữ trọn** | Bấm trích dẫn nhảy đúng số trang là **bằng chứng AI không bịa** — điều phân biệt hệ RAG thật với chatbot gắn nhãn AI. Đây là phần thuyết phục nhất khi bảo vệ |
| `FC.TGAR.QLP` | **Cắt** | Mỗi sinh viên một phiên hội thoại cho mỗi lớp là đủ để demo; quản lý đa phiên, đổi tên, ẩn danh hóa là tiện ích |
| `FC.TGAR.DGP` | **Cắt** | Xem ghi chú dưới đây |
| `FC.TGAR.GHM` · `FC.TGAR.TKV` | **Cắt** | Chỉ có giá trị khi đã có lượng hội thoại lớn |

> **Nút Thích / Không thích (`DGP`) là thứ đầu tiên nên thêm lại nếu còn thời gian.** Nó rất rẻ để làm nhưng sinh ra **số liệu thật cho chương đánh giá** của báo cáo, đúng chữ *Nghiên cứu* trong tên đề tài.

### 4.4. `QLTN` — giữ 6, cắt 4

Cắt hẳn **tầng ngân hàng câu hỏi**. Luồng rút gọn: sinh đề, duyệt, xuất bản chính bộ câu hỏi vừa duyệt thành bài kiểm tra, sinh viên làm, xem kết quả.

| Mã FC | Quyết định | Lý do |
|---|---|---|
| `FC.QLTN.TBG` | **Giữ trọn** | Cấu hình sinh đề ba mức Bloom — luận điểm AI của phân hệ |
| `FC.QLTN.TTD` | **Giữ trọn** | Theo dõi tiến độ qua hàng đợi — mẫu kiến trúc đáng khoe |
| `FC.QLTN.DUY` | **Giữ phần duyệt và sửa** · cắt cơ chế `EditLock` độc quyền | `EditLock` chống hai giảng viên sửa cùng lúc; phạm vi demo một người thì chưa cần |
| `FC.QLTN.XBN` | **Giữ, rút gọn** | Xuất bản trực tiếp bộ câu hỏi đã duyệt thành bài kiểm tra, không qua ngân hàng |
| `FC.QLTN.LAM` | **Giữ trọn** | Bắt buộc giữ: `LTHT.KCN` dùng lại luồng này |
| `FC.QLTN.KQ` | **Giữ trọn** | Không có kết quả thì luồng thi vô nghĩa |
| `FC.QLTN.LNH` · `TKN` · `SCH` · `TBK` | **Cắt** | Toàn bộ tầng ngân hàng câu hỏi: lưu vào ngân hàng, tra cứu lọc, sửa theo phiên bản, soạn đề từ ngân hàng. `SCH` là chức năng khó nhất của phân hệ (chuỗi phiên bản cộng cô lập bản chụp đề thi) và chỉ có ý nghĩa khi tái dùng câu hỏi qua nhiều kỳ |

### 4.5. `CBTL` — giữ 5, cắt 4

| Mã FC | Quyết định | Lý do |
|---|---|---|
| `FC.CBTL.TDB` | **Giữ trọn** | Đề bài và barem là đầu vào của việc chấm |
| `FC.CBTL.LNB` | **Giữ trọn** | Không có bài nộp thì không có gì để chấm |
| `FC.CBTL.CTD` | **Giữ phần chấm theo barem có trích bằng chứng** · cắt phần đo tương đồng ngữ nghĩa | Trích bằng chứng là luận điểm chính; đo tương đồng chỉ phục vụ `DCD` đã bị cắt |
| `FC.CBTL.KGC` | **Giữ trọn**, kèm danh sách bài nộp đơn giản ngay trên màn này | Không gian chấm hai cột là nơi thể hiện **giữ người trong vòng lặp** — điểm AI luôn chờ giảng viên duyệt |
| `FC.CBTL.CBD` | **Giữ phần phê duyệt và công bố** · cắt phổ điểm | Không công bố thì sinh viên không thấy điểm |
| `FC.CBTL.QLC` | **Cắt** | Bảng theo dõi tiến độ chấm riêng; danh sách đơn giản trong `KGC` đã đủ |
| `FC.CBTL.DCD` | **Cắt** | Đối chiếu đạo văn song song — cần tầng đo tương đồng đã cắt |
| `FC.CBTL.XPK` · `GPK` | **Cắt** | Toàn bộ luồng phúc khảo. Sinh viên vẫn thấy điểm và nhận xét qua `CBD`, chỉ chưa xem được bằng chứng chi tiết và chưa gửi được đơn |

> **`XPK` (sinh viên xem điểm kèm bằng chứng) là thứ thứ hai nên thêm lại nếu còn thời gian** — nó làm tròn luận điểm "AI chấm có căn cứ" từ phía người học.

### 4.6. `LTHT` — giữ 3, cắt 5

| Mã FC | Quyết định | Lý do |
|---|---|---|
| `FC.LTHT.TMT` | **Giữ trọn** | Khảo sát mục tiêu và sinh lộ trình — luận điểm AI của phân hệ. Chỉ một lượt gọi mô hình trên danh mục chương, nhẹ hơn RAG nhiều |
| `FC.LTHT.TDT` | **Giữ trọn** | Bảng lộ trình theo tuần và đánh dấu hoàn thành |
| `FC.LTHT.HTG` | **Giữ trọn** | Hỏi trợ giảng ngay từ nhiệm vụ lộ trình. Dùng lại `TGAR.HDS` nên rất rẻ, và là **bằng chứng tích hợp liên phân hệ** rõ nhất của cả hệ thống |
| `FC.LTHT.KCN` · `DGK` | **Cắt, nhưng là ứng viên số một để thêm lại** | Vòng kiểm chứng năng lực cuối chặng. Dùng lại `QLTN.LAM` nên rẻ hơn vẻ ngoài; thêm được thì `LTHT` hết cảnh "chỉ sinh ra một kế hoạch tĩnh" |
| `FC.LTHT.TCB` | **Cắt** | Tái cân bằng thích ứng — chức năng khó nhất của phân hệ, và cần `DGK` làm đầu vào |
| `FC.LTHT.TLL` · `GSL` | **Cắt** | Lịch sử lộ trình và giám sát lớp |

### 4.7. Thứ tự thêm lại khi còn thời gian

> **Bù độ sâu trước, thêm chức năng sau.** Mục 5.2 liệt kê những phần bị hạ độ sâu trong các chức năng **đã nằm trong phạm vi** — bù lại chúng rẻ hơn và đáng hơn là thêm chức năng mới. Chỉ khi đã bù xong Mục 5.2 mới tính tới danh sách dưới đây.

Nếu vẫn còn thời gian, thêm lại theo đúng thứ tự này:

1. `FC.TGAR.DGP` — nút Thích / Không thích, **sinh số liệu cho chương đánh giá** (rẻ nhất, lợi nhất cho báo cáo)
2. `FC.LTHT.KCN` và `DGK` — đóng vòng kiểm chứng của `LTHT` (dùng lại luồng thi đã có)
3. `FC.CBTL.XPK` — sinh viên xem bằng chứng chấm
4. `FC.TGAR.QLP` — quản lý đa phiên hội thoại
5. `FC.LMSC.CHH` phần cấu hình hai cấp — nếu muốn khoe cấu hình AI phân tầng

---

## 5. Lộ trình 14 tuần

> **Mốc nộp chốt ngày 2026-11-19: còn 14 tuần.** Kế hoạch dưới đây giữ **đủ 28 chức năng và đủ sáu vòng lặp người dùng**, nhưng trả giá bằng **độ sâu** đúng như Mục 2 đã đặt ra. Mục 5.2 liệt kê chính xác những gì bị lược.
>
> **14 tuần là chặt và không có đệm.** Trượt một tuần ở bất kỳ đâu là phải hy sinh theo thứ tự ở Mục 5.3, không phải dồn sang tuần sau.

| Sprint | Tuần | Nội dung | Kết quả nghiệm thu |
|---|---|---|---|
| **S1** | 1 – 2 | **Hạ tầng sáu dịch vụ**: ảnh nền `gr2-ai-base`, thư viện `ai-core`, **bốn khung dịch vụ AI rỗng** (có `/health` và bộ tiêu thụ hàng đợi chỉ ghi log), `docker-compose` đủ sáu đơn vị · `FC.AUTH.CPT` đơn lẻ | `docker compose up` dựng **đủ sáu đơn vị**; bốn dịch vụ AI đều trả `/health`; đẩy một tín hiệu thử vào hàng đợi thì **đúng dịch vụ** nhận được |
| **S2** | 3 – 4 | **Bảy thành phần giao diện dùng chung** · `LMSC`: `DMH`, `MLH`, `DMC` | Tạo được tài khoản, mở được lớp, khai được chương trên giao diện thật |
| **S3** | 5 – 6 | `LMSC`: `CDR` **phần nhập tay**, `TLH`, `KGL`, `CHH` rút gọn · **seed dữ liệu ghi danh** | Xong nền học vụ. Tải PDF lên lớp được, khai được chuẩn đầu ra; sinh viên đã nằm trong lớp; dữ liệu sẵn sàng cấp cho bốn phân hệ AI |
| **S4** | 7 – 9 | `TGAR` trọn ba chức năng, **cộng phần ruột của `ai-core`** (đọc PDF, chia đoạn, khách gọi mô hình, kiểm định đầu ra, nhúng và truy vấn vector) | Hỏi một câu về nội dung slide và nhận câu trả lời đúng, có trích dẫn, chữ hiện dần, bấm trích dẫn nhảy đúng trang |
| **S5** | 10 – 11 | `QLTN` sáu chức năng, **luồng thi ở mức C tối giản** · `CDR` **phần bóc tách đề cương bằng AI** (chạy trong `ai-quiz-service`) | Giảng viên cấu hình sinh đề ba mức Bloom, theo dõi tiến độ qua hàng đợi, duyệt, xuất bản; sinh viên làm bài và xem điểm. Tải đề cương PDF thì AI đề xuất danh sách chuẩn đầu ra để giảng viên duyệt |
| **S6** | 12 – 13 | `CBTL` năm chức năng ở mức C | Giảng viên ra đề kèm barem; sinh viên nộp; AI đề xuất điểm kèm bằng chứng; giảng viên duyệt trên không gian hai cột rồi công bố |
| **S7** | 14 (nửa đầu) | `LTHT` ba chức năng | Sinh viên khai mục tiêu, nhận lộ trình theo tuần, bấm hỏi trợ giảng ngay từ nhiệm vụ |
| **S8** | 14 (nửa sau) | Tích hợp đầu-cuối · đo số liệu · kịch bản demo | Toàn hệ chạy một lệnh; có bảng số liệu đo thật |

### 5.1. Bốn điều quyết định kế hoạch này có vỡ hay không

1. **Viết báo cáo song song từ S4, không để dồn vào cuối.** Với 14 tuần thì S8 chỉ còn **nửa tuần**, không đủ để vừa tích hợp vừa viết quyển. Xong sprint nào thì viết ngay chương tương ứng, lúc chi tiết còn trong đầu. Để dồn là hỏng cả hai.
2. **S1 đến S4 không được cắt.** Đó là hạ tầng sáu dịch vụ, nền học vụ và `ai-core`. Cắt vào đó thì ba phân hệ AI phía sau không có chỗ dựa, và mỗi tuần tiết kiệm ở đây phải trả lại gấp đôi ở S5 đến S7.
3. **S5 và S6 chỉ khả thi nếu `ai-core` ở S4 làm tử tế.** `QLTN` sáu chức năng trong hai tuần và `CBTL` năm chức năng trong hai tuần chỉ đúng khi phần sinh đề và phần chấm bài **mỗi cái chỉ còn là một câu lệnh gửi mô hình cộng một lược đồ kết quả**. Nếu S4 để lại nợ kỹ thuật thì S5 và S6 vỡ chắc chắn.
4. **Thứ tự bốn phân hệ AI không đổi được.** `TGAR` phải trước vì nó sinh ra `ai-core`; `LTHT` sau cùng vì nó tiêu thụ đầu ra của `TGAR`.

### 5.2. Những gì bị lược để vừa 14 tuần

Không bỏ chức năng nào khỏi Mục 4 — chỉ hạ độ sâu. Liệt kê chính xác để lúc viết báo cáo khai báo đúng:

| Chức năng | Lược phần nào | Giữ lại phần nào |
|---|---|---|
| `FC.QLTN.DUY` | Đổi thứ tự câu hỏi, nhân bản câu hỏi | Xem, sửa nội dung, xóa câu hỏi trong bộ vừa sinh |
| `FC.QLTN.LAM` | **Đồng hồ đếm ngược và tự lưu định kỳ** | Làm bài, nộp một lần, chấm tự động |
| `FC.QLTN.KQ` | Mở kết quả theo hạn đóng đề | Hiện điểm, đáp án đúng và lời giải thích ngay sau khi nộp |
| `FC.CBTL.KGC` | Tô màu bằng chứng tương tác trên bài làm | Hai cột, hiện trích dẫn bằng chứng dạng văn bản, ghi đè điểm và nhận xét |
| `FC.CBTL.CBD` | Phổ điểm của lớp | Một nút phê duyệt hàng loạt và công bố |
| `FC.LMSC.KGL` | Thẻ thống kê phong phú trên dashboard | Danh sách lớp theo vai trò và lối vào không gian lớp |

Phần `LAM` bị lược là đáng tiếc nhất: đồng hồ đếm ngược và tự lưu là thứ hội đồng dễ hỏi. Nếu S5 chạy nhanh hơn dự kiến thì đây là chỗ đầu tiên nên bù lại.

### 5.3. Nếu trượt tiến độ, hy sinh theo đúng thứ tự này

Trượt một tuần thì bỏ mục 1 và 2; trượt hai tuần thì bỏ tới mục 3.

| | Hy sinh | Mất gì |
|---|---|---|
| 1 | `FC.LTHT.TDT` chỉ hiển thị lộ trình, bỏ đánh dấu hoàn thành | Lộ trình thành bảng tĩnh, vẫn demo được |
| 2 | `FC.QLTN.KQ` chỉ hiện điểm, bỏ đáp án và lời giải thích | Mất phần "AI giải thích vì sao sai" |
| 3 | `FC.CBTL.CBD` bỏ hẳn, giảng viên xem điểm ngay trong `KGC` | **Vòng lặp `CBTL` không còn tới được sinh viên** — chấp nhận là mất một phần demo |
| 4 | `FC.LTHT.HTG` bỏ hẳn | Mất bằng chứng tích hợp liên phân hệ rõ nhất; cân nhắc rất kỹ trước khi bỏ |

**Tuyệt đối không hy sinh:** phần ghi đè điểm của `FC.CBTL.KGC` (mất luận điểm giữ người trong vòng lặp), phần trích dẫn của `FC.TGAR.TDP` (mất bằng chứng AI không bịa), và nửa tuần S8 (không tích hợp thì không biết cái gì đang hỏng).

## 6. Điều phải nói thẳng trong quyển báo cáo

Khai báo trước thì hội đồng đánh giá là trung thực; để hội đồng tự phát hiện thì thành điểm yếu.

1. **Ranh giới sáu dịch vụ vạch theo phân hệ nghiệp vụ, không theo kiểu tương tác.** Hệ triển khai đúng sáu đơn vị như thiết kế, nhưng hệ quả là bốn dịch vụ AI gần giống nhau về cấu trúc và cùng dựa trên thư viện `ai-core`; chúng khác nhau chủ yếu ở câu lệnh gửi cho mô hình và lược đồ kết quả. Nên nêu thẳng điều này rồi bàn phương án vạch ranh giới theo **kiểu tương tác** (một dịch vụ đáp ứng đồng bộ, một dịch vụ chạy việc nền) như hướng phát triển — đây là thảo luận kiến trúc có chiều sâu, tốt hơn là để hội đồng tự đặt câu hỏi.
2. **Bốn CSDL của bốn dịch vụ AI nằm trên cùng một thực thể PostgreSQL.** Tách CSDL theo dịch vụ ở mức lược đồ logic (`gr2_tgar`, `gr2_qltn`, `gr2_cbtl`, `gr2_ltht`), chưa tách ở mức thực thể vật lý. Đây là lựa chọn thực dụng phổ biến, nhưng phải nói rõ.
3. **Độ sâu không đều giữa các phân hệ** — đưa nguyên bảng mức A/B/C ở Mục 2 vào báo cáo.
4. **Danh mục 18 chức năng chưa làm**, nhóm theo chủ đề để thấy đó là lựa chọn có chủ đích chứ không phải bỏ sót: tầng ngân hàng câu hỏi có phiên bản · đối chiếu đạo văn và luồng phúc khảo · tái cân bằng lộ trình thích ứng và giám sát lớp · chuẩn đầu ra môn học · nhập dữ liệu hàng loạt · thống kê và FAQ của trợ giảng.
5. **Chưa kiểm ở quy mô nhiều lớp dùng đồng thời**, và **chưa đánh giá chất lượng AI có đối chứng** (chưa so sánh chiến lược chia đoạn, chưa so sánh mô hình, chưa đo mức đồng thuận giữa điểm AI và điểm giảng viên). Đây chính là phần mở đầu tự nhiên của ĐATN.

---

## 7. Cách trình bày với giáo viên hướng dẫn

Không nói "em làm bớt đi". Nói "em giữ đủ sáu phân hệ, và khai báo rõ độ sâu từng phân hệ".

Bốn điểm, theo thứ tự:

1. **Đủ sáu phân hệ trên đúng sáu dịch vụ như thiết kế**, mỗi phân hệ có một luồng xương sống chạy thật trên dữ liệu thật — không có phân hệ nào chỉ là màn hình trống hay dữ liệu giả, và không có dịch vụ nào chỉ tồn tại trên sơ đồ.
2. **Độ sâu được phân mức có chủ đích theo thứ tự phụ thuộc**: phân hệ nằm ở nền làm chắc hơn phân hệ ở ngọn, vì lỗi ở nền lan lên toàn hệ.
3. **Các luồng nối chéo liên phân hệ đều chạy** — tải tài liệu dẫn tới lập chỉ mục, nhiệm vụ lộ trình gọi trợ giảng, kiểm chứng năng lực dùng luồng thi, công tắc AI chặn được cả bốn phân hệ. Đây là thứ chứng minh kiến trúc, không chỉ chứng minh tính năng.
4. **Bộ tài liệu thiết kế vẫn phủ đủ 46 chức năng** — [sprint-roadmap.md](sprint-roadmap.md) và các tệp FC giữ nguyên, cho thấy đề tài được phân tích trọn vẹn chứ không làm tới đâu nghĩ tới đó.

Nếu thầy yêu cầu thêm **độ sâu đồng đều ở cả sáu phân hệ**, thì không còn đòn tiết kiệm nào nữa: ràng buộc sáu dịch vụ đã lấy đi đòn lớn nhất, bốn đòn còn lại ở Mục 3 đều đã dùng hết, và phần dư chỉ có thể đổi bằng thời gian hoặc bằng người. Lúc đó đưa số liệu Mục 1.1 ra bàn.

---

## 8. Những điều cần anh chốt

**Đã chốt:** thầy yêu cầu đủ **sáu dịch vụ triển khai riêng**, không chỉ sáu phân hệ nghiệp vụ (2026-11-18) · **mốc nộp còn 14 tuần** (2026-11-19). Kế hoạch đã cập nhật theo cả hai — xem Mục 3.1 và Mục 5.

| | Câu hỏi | Ảnh hưởng |
|---|---|---|
| 1 | Thầy có yêu cầu độ sâu đồng đều giữa các phân hệ không? | Nếu có thì phạm vi 28 chức năng không khả thi, phải thương lượng lại bằng số liệu Mục 1.1 |
| 2 | Bảng mức A/B/C ở Mục 2 có đưa vào quyển báo cáo không? | Quyết định cách viết chương hiện thực và chương kết luận |
| 3 | Giao diện 27 màn hiện mới có 8 bản phác thảo. Chạy `/wireframe-html` cho các màn còn thiếu trước khi lập trình không? | Rủi ro phải làm lại giao diện giữa Sprint |
| 4 | Phần bóc tách đề cương của `CDR` chạy trong `ai-quiz-service` có hợp lý không? | Đây là chức năng của `LMSC` nhưng cần AI, mà bốn dịch vụ AI không có cái nào mang tên `LMSC`. Đặt ở `ai-quiz-service` vì chuẩn đầu ra dùng để đối chiếu với đề thi |
| 5 | Dùng nhúng vector qua API hay mô hình cục bộ? | Mô hình cục bộ trên bốn tiến trình Python sẽ ăn hết bộ nhớ máy demo — xem ghi chú ở Mục 3.1 |

---

## 9. Việc nên làm ngay sau khi chốt

1. **Dựng ảnh nền `gr2-ai-base` và thư viện `ai-core` TRƯỚC, rồi mới nhân ra bốn khung dịch vụ** — làm ngược lại (dựng dịch vụ đầu tiên rồi sao chép sang ba cái sau) là cách đắt gấp ba, và ba bản sao sẽ lệch nhau. Đây là rủi ro kỹ thuật lớn nhất của cả đồ án, phải chạm vào trong tuần đầu.
2. **Đưa đủ sáu đơn vị vào `docker-compose.yml` ngay ở S1**, kể cả khi bốn dịch vụ AI còn rỗng — để có sơ đồ triển khai thật từ tuần 2 và biết sớm hàng đợi có nối đúng dịch vụ hay không.
3. **Bổ sung dữ liệu ghi danh vào script seed** — mỗi lớp mẫu phải có sẵn sinh viên, nếu không mọi màn phía sinh viên đều trống khi demo.
4. Cập nhật `status` của 18 chức năng ngoài phạm vi thành `deferred-datn` trong các tệp FC, để `/gap` và `/dashboard` không báo chúng là việc còn nợ của GR2.
5. Chạy `/wireframe-html` cho các màn thuộc phạm vi GR2 còn thiếu bản phác thảo, ưu tiên các màn của `TGAR` và `QLTN`.
6. Dựng bảy thành phần giao diện dùng chung ở Mục 3.3 **trước khi** dựng màn thứ ba — làm sau thì phải sửa lại các màn đã có.
