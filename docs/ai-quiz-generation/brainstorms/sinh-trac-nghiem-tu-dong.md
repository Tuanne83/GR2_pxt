---
type: brainstorm
feature: ai-quiz-generation
status: draft
updated: 2026-11-15
links:
  - "docs/project-overview/brainstorms/gr2-ai-edtech-tong-quan.md"
  - "t_ng_quan_d_n_gr2.md"
---

# Tự động Sinh Đề Trắc nghiệm từ Tài liệu Bài giảng (Automated Quiz Generation from Lecture Documents)

## 1. Idea Seed

Bóc tách chi tiết phân hệ "Tự động sinh đề trắc nghiệm bằng AI" từ bản quy hoạch tổng quan của đồ án GR2. Tính năng cho phép giảng viên tải lên tài liệu bài giảng (PDF, Word, Text); thiết lập các tham số sinh đề nâng cao (số lượng câu hỏi 1–50, phân bổ tỷ lệ theo thang đo nhận thức Bloom Nhận biết/Thông hiểu/Vận dụng, chọn khoảng trang tài liệu cần trích xuất, chọn ngôn ngữ Tiếng Việt/Tiếng Anh); hệ thống xử lý bất đồng bộ qua RabbitMQ và đưa ra màn hình duyệt/chỉnh sửa trực quan trước khi lưu trữ vào Ngân hàng câu hỏi dùng chung cấp Bộ môn.

## 2. Context

- **Bối cảnh nghiệp vụ:**
  - Giảng viên đại học thường xuyên phải tạo các bài kiểm tra ngắn (quiz đánh giá quá trình) sau mỗi chương học để đo lường mức độ tiếp thu của sinh viên. Việc tự gõ tay 20–50 câu hỏi trắc nghiệm kèm 4–6 đáp án nhiễu và lời giải thích tốn từ 3–6 giờ cho mỗi chương.
  - Khi tự dùng các công cụ AI rời rạc bên ngoài (ChatGPT, Claude web), giảng viên phải copy từng đoạn văn bản, câu hỏi sinh ra dễ bị ảo giác (không sát slide đã dạy trên lớp), và không có cơ chế lưu trữ tập trung vào cơ sở dữ liệu chung của bộ môn.
- **Mục tiêu kỹ thuật & kiến trúc:**
  - Bóc tách văn bản trực tiếp từ file slide/giáo trình của môn học.
  - Ứng dụng kỹ thuật Prompt Engineering kết hợp **Structured Outputs (Pydantic / JSON Schema)** để ép LLM trả về đúng định dạng dữ liệu chuẩn (câu hỏi, danh sách lựa chọn, đáp án đúng, lời giải thích, độ khó).
  - Tách rời tác vụ đọc file nặng và gọi LLM sang **AI Content Service** (Python FastAPI) xử lý ngầm qua **RabbitMQ**, giữ cho Web Core LMS luôn phản hồi nhanh (< 200ms).

## 3. User Types (preliminary)

| User Type | Pain Point | Primary Need |
|---|---|---|
| **Giảng viên (Instructor)** | Tốn nhiều thời gian soạn đề trắc nghiệm; soạn câu hỏi dễ bị cạn ý tưởng hoặc đáp án nhiễu không chất lượng; khó khăn khi chia sẻ câu hỏi với đồng nghiệp cùng bộ môn. | Upload slide/tài liệu bài giảng, chọn số câu và tỷ lệ độ khó để AI sinh đề tự động; có giao diện trực quan để duyệt và sửa nhanh; lưu vào ngân hàng đề chung của bộ môn. |
| **Trưởng bộ môn / Giảng viên cùng môn** | Khó kiểm soát chất lượng câu hỏi thi giữa các lớp; tài nguyên đề thi bị phân mảnh ở máy tính cá nhân của từng thầy cô. | Ngân hàng câu hỏi tập trung dùng chung cấp Bộ môn; dễ dàng tái sử dụng và kiểm duyệt câu hỏi theo chương/môn học. |
| **Sinh viên (Student)** | Bài tập trắc nghiệm ít câu hỏi mới, câu hỏi lặp lại nhàm chán hoặc câu hỏi không bám sát nội dung slide giảng viên dạy trên lớp. | Được làm các bài kiểm tra đánh giá quá trình bám sát 100% nội dung bài giảng, có đáp án và giải thích chi tiết sau khi giảng viên công bố. |

## 4. Capabilities Breakdown

### P0 — Must Have (Phạm vi cốt lõi)
- **Tải lên tài liệu bài giảng:** Hỗ trợ định dạng `.pdf`, `.docx`, `.txt`; dung lượng tối đa 20 MB; không giới hạn tổng số trang.
- **Cấu hình sinh đề nâng cao (Generation Config):**
  - *Số lượng câu hỏi:* Cho phép chọn từ 1 đến 50 câu.
  - *Phân bổ theo thang đo nhận thức Bloom:* Nhập tỷ lệ % theo 3 mức (Nhận biết / Thông hiểu / Vận dụng), tổng tỷ lệ bắt buộc = 100%.
  - *Ghi chú trọng tâm cho AI (tùy chọn):* Giảng viên nhập tự do một đoạn văn bản ngắn mô tả nội dung muốn AI tập trung khai thác sâu hơn trong khoảng trang đã chọn.
  - *Khoảng trang trích xuất:* Cho phép chọn khoảng trang cụ thể (từ trang X đến trang Y) để AI chỉ tập trung sinh đề cho đúng 1 chương/phần bài học, tránh quét toàn bộ file.
  - *Ngôn ngữ đầu ra:* Lựa chọn Tiếng Việt hoặc Tiếng Anh.
- **Xử lý bất đồng bộ qua RabbitMQ:** Đẩy job vào `quiz_generation_queue`, hiển thị trạng thái `Đang xử lý` và thông báo in-app khi hoàn thành.
- **Trình duyệt & chỉnh sửa câu hỏi (Review Editor):**
  - Xem danh sách câu hỏi AI vừa sinh.
  - Sửa trực tiếp nội dung câu hỏi, danh sách đáp án (4–6 lựa chọn), tích chọn lại đáp án đúng (hỗ trợ câu đơn hoặc đa đáp án đúng), sửa lời giải thích.
  - Xóa bỏ câu hỏi không đạt chất lượng.
  - Bổ sung câu hỏi mới thủ công bằng tay.
- **Lưu trữ vào Ngân hàng câu hỏi dùng chung (Shared Pool):** Gắn nhãn phân loại tự động (`Môn học` + `Chương/Chủ đề` + `Mức độ khó` + `Mục đích: Quiz tuần / Thi chính thức`) và lưu vào kho câu hỏi chung của Bộ môn để đồng nghiệp cùng môn có thể lấy dùng ngay (GR2; cơ chế duyệt 2 cấp qua Trưởng bộ môn quy hoạch cho GR3).
- **Cơ chế đóng băng đề thi (Snapshot / Versioning):** Khi bài kiểm tra được xuất bản cho lớp, nội dung các câu hỏi được snapshot độc lập; chỉnh sửa câu hỏi trong kho đề chỉ tạo phiên bản mới (`v2`), tuyệt đối không làm sai lệch bài thi cũ hay kết quả thi của sinh viên.
- **Cơ chế khóa chỉnh sửa đồng thời:** Tại một thời điểm chỉ cho phép 1 giảng viên chỉnh sửa 1 bộ câu hỏi đang tạo để tránh xung đột dữ liệu.

### P1 — Should Have (Nâng cao năng suất)
- **Tạo bài kiểm tra từ Ngân hàng câu hỏi:** Giảng viên tạo bài thi cho lớp học bằng cách bốc câu hỏi từ ngân hàng đề theo bộ lọc (chọn số câu theo từng mức Nhận biết/Thông hiểu/Vận dụng thuộc chương mong muốn).
- **Phát hiện câu hỏi trùng lặp:** Cảnh báo giảng viên nếu câu hỏi AI vừa sinh có nội dung tương đồng ngữ nghĩa (> 90%) với câu hỏi đã có sẵn trong ngân hàng đề.
- **Tự động giải phóng khóa:** Tự động mở khóa bộ câu hỏi nếu giảng viên không có thao tác gì trên màn hình duyệt sau 15 phút.

### P2 — Nice to Have (Mở rộng cho GR3)
- **Hỗ trợ công thức toán học/tin học (LaTeX):** Tự động nhận diện và hiển thị các công thức toán, cấu trúc dữ liệu, khối code bằng LaTeX / Markdown trong nội dung câu hỏi và đáp án.
- **Trích xuất hình ảnh minh họa:** Bóc tách cả hình ảnh/sơ đồ trong slide gắn vào câu hỏi trắc nghiệm tương ứng.

## 5. Core Flows (Happy Path)

### 5.1 Luồng 1: Upload Tài liệu & Thiết lập Cấu hình Sinh Đề
1. Giảng viên vào môn học, chọn mục "Ngân hàng câu hỏi" ➔ Bấm nút "Sinh câu hỏi bằng AI".
2. Giảng viên kéo thả file bài giảng (PDF/Docx/Txt ≤ 20MB) vào khu vực tải lên.
3. Hệ thống kiểm tra sơ bộ: đếm tổng số trang tài liệu và xác thực file có chứa văn bản hợp lệ.
4. Giảng viên thiết lập các thông số:
   - Số lượng câu hỏi: ví dụ 25 câu.
   - Phân bổ theo thang Bloom: Nhận biết 40% (10 câu), Thông hiểu 40% (10 câu), Vận dụng 20% (5 câu).
   - Khoảng trang tài liệu: từ trang 15 đến trang 42 (Chương 2).
   - Ngôn ngữ: Tiếng Việt.
5. Giảng viên bấm "Bắt đầu sinh câu hỏi".
6. Core LMS tạo bản ghi ở trạng thái `Đang xử lý`, gửi message vào RabbitMQ `quiz_generation_queue` và hiển thị thông báo chờ.

```
┌────────────┐ Upload file + Cấu hình ┌──────────┐ Job ┌──────────┐ Worker ┌────────────┐
│ Giảng viên │ ─────────────────────► │ Core LMS │ ──► │ RabbitMQ │ ────► │ AI Service │
└────────────┘                        └──────────┘     └──────────┘       └────────────┘
      │                                    │                                    │
      │ Đóng modal, làm việc khác          ▼ Báo "Đang xử lý"                   │ Trích xuất text
      │                                    │                                    │ Cắt đoạn & Prompt
      ▼ Nhận thông báo In-app ◄────────────┴────────── Kết quả JSON ◄───────────┘
```

### 5.2 Luồng 2: Duyệt & Chỉnh sửa Câu hỏi (Review Editor)
1. Giảng viên nhận thông báo in-app: *"Đã tạo thành công 25 câu hỏi từ tài liệu {ten_file}"*.
2. Giảng viên bấm vào thông báo để mở màn hình "Duyệt bộ câu hỏi". Hệ thống kích hoạt khóa chỉnh sửa (Resource Lock) cho giảng viên này.
3. Màn hình hiển thị danh sách 25 câu hỏi dưới dạng các thẻ (cards):
   - Giảng viên đọc qua từng câu: phát hiện câu số 4 có đáp án diễn đạt hơi dài ➔ Bấm vào ô text để sửa lại ngắn gọn hơn.
   - Câu số 8 có 2 đáp án đúng ➔ Giảng viên tích chọn cả đáp án A và C (hệ thống tự chuyển sang dạng câu hỏi đa đáp án).
   - Câu số 12 nội dung chưa ưng ý ➔ Giảng viên bấm icon thùng rác để xóa bỏ.
   - Giảng viên muốn bổ sung thêm 1 câu hỏi thực tế ➔ Bấm nút "Thêm câu hỏi thủ công" ở cuối danh sách.
4. Giảng viên chọn Chương/Chủ đề muốn gắn cho bộ câu hỏi này (ví dụ: *Chương 2: Tầng Giao vận - TCP/UDP*).
5. Giảng viên bấm "Lưu vào Ngân hàng câu hỏi".
6. Hệ thống lưu toàn bộ các câu hỏi hợp lệ vào kho chung của Bộ môn, giải phóng khóa chỉnh sửa và chuyển trạng thái bộ câu hỏi sang `Đã duyệt`.

```
┌────────────────────────────────────────────────────────────────────────┐
│ MÀN HÌNH DUYỆT CÂU HỎI (REVIEW EDITOR) - Khóa: Giảng viên A đang sửa   │
├────────────────────────────────────────────────────────────────────────┤
│ Câu 1 [Nhận biết] [1 đáp án đúng]                       [Xóa] [Sửa]    │
│ Nguồn: Slide_Chuong3.pdf (Trang 12, Mục 3.1)                           │
│ Câu hỏi: Giao thức nào hoạt động ở tầng Giao vận và có cơ chế bắt tay? │
│   ○ A. IP                                                              │
│   ● B. TCP  (Đáp án đúng)                                              │
│   ○ C. HTTP                                                            │
│   ○ D. ICMP                                                            │
│ Giải thích: TCP thiết lập kết nối tin cậy thông qua bắt tay 3 bước...  │
├────────────────────────────────────────────────────────────────────────┤
│ Câu 2 [Vận dụng] [Nhiều đáp án đúng]                    [Xóa] [Sửa]    │
│ ...                                                                    │
├────────────────────────────────────────────────────────────────────────┤
│ [+ Thêm câu hỏi thủ công]       [Lưu bản nháp] [Lưu vào ngân hàng]     │
└────────────────────────────────────────────────────────────────────────┘
```

### 5.3 Luồng 3: Tạo Bài kiểm tra cho Lớp học từ Ngân hàng câu hỏi
1. Giảng viên vào lớp học cụ thể, chọn "Tạo bài kiểm tra trắc nghiệm".
2. Giảng viên chọn phương thức: "Bốc câu hỏi từ Ngân hàng đề bộ môn".
3. Giảng viên lọc: Môn học ➔ Chọn Chương 2 ➔ Chọn 10 câu Nhận biết, 10 câu Thông hiểu, 5 câu Vận dụng.
4. Hệ thống hiển thị danh sách câu hỏi phù hợp, giảng viên chọn và xác nhận bộ đề.
5. Giảng viên cài đặt thời gian làm bài (ví dụ 30 phút), hạn nộp (Deadline) và hạn đóng (Close date) ➔ Bấm "Xuất bản bài thi cho lớp".

## 6. System Behavior Deep Dive

### 6.1 Decision Points

| ID | Flow | Khi nào | YES (Nhánh chấp nhận) | NO (Nhánh từ chối) |
|---|---|---|---|---|
| D1 | Tải file tài liệu | Giảng viên tải file lên | Nếu dung lượng ≤ 20MB và đúng đuôi .pdf, .docx, .txt → Cho phép tải | Dung lượng > 20MB hoặc sai định dạng → Báo lỗi E-QG-01, chặn tải |
| D2 | Kiểm tra lớp văn bản (Text layer) | Server đọc cấu trúc PDF | Nếu PDF có chứa text layer đọc được → Cho phép sang bước cấu hình | File PDF là ảnh scan thuần (không có chữ) → Báo lỗi E-QG-02, yêu cầu dùng file có text |
| D3 | Kiểm tra khoảng trang | Giảng viên nhập số trang bắt đầu & kết thúc | Nếu `1 ≤ trang_bat_dau ≤ trang_ket_thuc ≤ tong_so_trang` → Hợp lệ | Số trang nhập sai hoặc vượt quá tổng số trang của file → Báo lỗi E-QG-03 |
| D4 | Kiểm tra tỷ lệ phân bổ theo thang Bloom | Giảng viên nhập tỷ lệ % | Nếu `%Nhận_biết + %Thông_hiểu + %Vận_dụng = 100%` → Hợp lệ, tính ra số lượng câu tương ứng | Tổng tỷ lệ ≠ 100% → Báo lỗi E-QG-04, yêu cầu chỉnh lại |
| D5 | Truy cập màn hình duyệt | Giảng viên mở bộ câu hỏi vừa sinh | Nếu bộ câu hỏi chưa có ai mở HOẶC khóa trước đó đã hết hạn (> 15p) → Cấp quyền sửa, gán khóa | Đang có giảng viên khác mở sửa → Chuyển chế độ chỉ xem (Read-only), báo lỗi E-QG-05 |

### 6.2 Scenario Matrix (Định dạng & Trích xuất)

| Định dạng file tải lên | Cấu trúc nội dung | Xử lý của Hệ thống | Kết quả |
|---|---|---|---|
| PDF slide bài giảng | Văn bản + tiêu đề slide rõ ràng | Bóc tách text theo đúng khoảng trang đã chọn, gửi context cho LLM | Sinh đề thành công, đúng trọng tâm chương |
| PDF scan (ảnh chụp sách) | Không có text layer | Thư viện PDF trả về chuỗi rỗng | Báo lỗi file scan, không tốn chi phí gọi LLM |
| Word (.docx) / Text (.txt) | Văn bản thông thường | Bóc tách trực tiếp toàn bộ hoặc theo số lượng từ | Sinh đề thành công |
| PDF có font chữ bị lỗi mã hóa | Ký tự trả về dạng ô vuông / ký tự rác | Kiểm tra tỷ lệ ký tự rác > 30% | Cảnh báo lỗi mã hóa font tài liệu (E-QG-06) |

### 6.3 State Transitions

```
Bộ câu hỏi:   Đang tải lên → Đang sinh (Queue) → Chờ duyệt → Đã duyệt (Vào Ngân hàng)
                                              ↘ Đã hủy / Lỗi xử lý
```

| Thực thể (Entity) | Từ trạng thái | Sang trạng thái | Tác nhân / Sự kiện kích hoạt | Quay lại được không? |
|---|---|---|---|---|
| Bộ câu hỏi AI | Đang tải lên | Đang sinh (Queue) | Upload thành công, job đẩy vào RabbitMQ | Không |
| Bộ câu hỏi AI | Đang sinh (Queue) | Chờ duyệt | AI Service xử lý thành công trả về JSON | Không |
| Bộ câu hỏi AI | Đang sinh (Queue) | Đã hủy / Lỗi xử lý | Tắt trình duyệt giữa chừng HOẶC lỗi gọi LLM | Phải thực hiện lại |
| Bộ câu hỏi AI | Chờ duyệt | Đã duyệt | Giảng viên bấm "Lưu vào Ngân hàng câu hỏi" | Không (đã vào ngân hàng) |
| Khóa chỉnh sửa | Mở (Unlocked) | Khóa (Locked) | Giảng viên bắt đầu mở màn hình Review Editor | Tự mở sau 15p không hoạt động |
| Khóa chỉnh sửa | Khóa (Locked) | Mở (Unlocked) | Giảng viên bấm Lưu, Hủy hoặc hết thời gian khóa | Có |

### 6.4 Interrupted Transactions

| Tình huống gián đoạn | Hệ thống còn lại gì | Cơ chế phục hồi (Resume) | Cơ chế dọn dẹp (Cleanup) |
|---|---|---|---|
| Giảng viên tắt trình duyệt khi file đang upload hoặc đang sinh | Bản ghi dở dang trên server | Không chạy tiếp; khi giảng viên đăng nhập lại hiển thị trạng thái `Đã hủy / Lỗi` | Tự động xóa file tạm và message rác khỏi RabbitMQ |
| AI Service bị lỗi hoặc quá tải (LLM rate limit / timeout) | Message nằm trong `quiz_generation_queue` | RabbitMQ kích hoạt cơ chế retry tối đa 3 lần với khoảng cách thời gian tăng dần | Sau 3 lần vẫn lỗi → Chuyển sang `Lỗi sinh đề`, gửi thông báo in-app cho GV kèm nút "Thử lại" |
| Giảng viên chủ động đóng tab / bấm Quay lại khi đang có thay đổi chưa lưu | Các chỉnh sửa chưa bấm Lưu | Hệ thống hiển thị modal xác nhận và tự động lưu nháp toàn bộ thay đổi trước khi thoát | Khóa chỉnh sửa được giải phóng ngay; bản nháp đã chỉnh sửa (không chỉ bản AI gốc) được giữ ở trạng thái `Chờ duyệt` — **không mất dữ liệu** |
| Giảng viên bị mất mạng / tắt máy đột ngột (không qua thao tác đóng tab chủ động) | Các chỉnh sửa chưa kịp tự động lưu từ lần lưu nháp gần nhất | Khóa chỉnh sửa tự động giải phóng sau 15 phút để giảng viên khác có thể vào làm việc | Chỉ bản nháp tại lần lưu tự động gần nhất (hoặc bản AI gốc nếu chưa có lần lưu nào) được giữ nguyên trạng thái `Chờ duyệt`; các thay đổi sau lần lưu cuối có thể mất |

### 6.5 Other Edge Cases
- **Tài liệu ngắn không đủ nội dung để sinh số câu hỏi yêu cầu:** Giảng viên chọn sinh 50 câu nhưng tài liệu chỉ có 2 trang slide ngắn. AI sẽ sinh tối đa số câu chất lượng có thể (ví dụ 12 câu) và hiển thị thông báo: *"Tài liệu trong khoảng trang đã chọn chỉ đủ để tạo {so_cau} câu hỏi chất lượng"*.
- **Giảng viên xóa hết câu hỏi trong màn hình duyệt:** Nút "Lưu vào Ngân hàng câu hỏi" sẽ bị vô hiệu hóa (Disabled) nếu danh sách câu hỏi duyệt còn 0 câu.

## 7. Validation, Limits & Wording

### 7.1 Validation Rules

| Trường / Dữ liệu | Quy tắc kiểm tra (Validation Rules) |
|---|---|
| File tải lên | Định dạng: `.pdf, .docx, .txt`. Dung lượng: ≤ 20 MB. Bắt buộc có lớp văn bản (text layer). |
| Số lượng câu hỏi sinh | Bắt buộc. Kiểu số nguyên từ 1 đến 50. |
| Khoảng trang trích xuất | Bắt buộc nếu là file PDF. Số trang bắt đầu ≥ 1; Số trang kết thúc ≤ Tổng số trang; Trang bắt đầu ≤ Trang kết thúc. |
| Phân bổ theo thang Bloom | Tổng tỷ lệ `%Nhận_biết + %Thông_hiểu + %Vận_dụng` bắt buộc phải bằng chính xác 100%. |
| Nguồn trích dẫn mỗi câu hỏi | AI phải gắn kèm vị trí trích dẫn trong tài liệu nguồn (tên tệp, số trang, mục) cho mỗi câu hỏi sinh ra. |
| Ghi chú trọng tâm cho AI | Tùy chọn, không bắt buộc. Không giới hạn ký tự cụ thể, chỉ dùng để định hướng nội dung AI khai thác. |
| Nội dung câu hỏi duyệt | Câu hỏi không được để trống (tối thiểu 10 ký tự). Mỗi câu phải có từ 4 đến 6 đáp án. |
| Đáp án đúng | Bắt buộc phải có ít nhất 1 đáp án được chọn là Đúng. Hỗ trợ chọn nhiều đáp án đúng. |
| Lời giải thích | Bắt buộc không được để trống (tối thiểu 10 ký tự). |

### 7.2 Limits & Quotas (Exact Values)

| Tham số | Giá trị cụ thể | Phạm vi (Window) | Hành vi khi vượt quá |
|---|---|---|---|
| Dung lượng file tài liệu | 20 MB | Mỗi file upload | Chặn tải lên, báo lỗi kích thước |
| Số câu hỏi sinh tối đa | 50 câu | 1 lần yêu cầu | Chặn nhập số > 50 |
| Số lựa chọn đáp án/câu | 4 đến 6 lựa chọn | Mỗi câu hỏi | Chặn xóa khi còn 4 đáp án; chặn thêm khi đã có 6 |
| Thời gian khóa chỉnh sửa | 15 phút | Mỗi phiên mở Review Editor | Tự động mở khóa cho người khác nếu không thao tác |
| Số lần retry khi AI lỗi | 3 lần | Mỗi tác vụ sinh đề | Chuyển sang trạng thái `Lỗi sinh đề` |

### 7.3 Wording Samples (Exact Strings)

#### Error Messages
| Mã | Tình huống | Câu thông báo chính xác (Wording) |
|---|---|---|
| E-QG-01 | File sai định dạng / quá dung lượng | "Tệp không hợp lệ. Vui lòng chọn tệp định dạng PDF, Word (.docx) hoặc Text (.txt) với dung lượng ≤ 20 MB." |
| E-QG-02 | File scan không có text layer | "Tệp PDF không chứa dữ liệu văn bản đọc được (tệp scan thuần ảnh). Vui lòng sử dụng tệp văn bản số hóa." |
| E-QG-03 | Khoảng trang không hợp lệ | "Khoảng trang không hợp lệ. Trang bắt đầu và trang kết thúc phải nằm trong phạm vi từ 1 đến {tong_so_trang}." |
| E-QG-04 | Tổng tỷ lệ độ khó sai | "Tổng tỷ lệ độ khó phải bằng chính xác 100% (Hiện tại: {tong_phan_tram}%)." |
| E-QG-05 | Bị khóa chỉnh sửa đồng thời | "Bộ câu hỏi này đang được {ten_giang_vien} chỉnh sửa. Vui lòng quay lại sau." |
| E-QG-06 | Tệp lỗi font mã hóa (>30% ký tự rác) | "Tệp tài liệu có dấu hiệu lỗi font mã hóa (ký tự hiển thị sai/rác vượt 30%). Vui lòng kiểm tra lại tệp gốc hoặc chuyển đổi sang định dạng Word." |
| E-QG-07 | Thiếu đáp án đúng | "Câu hỏi số {so_thu_tu} chưa được chọn đáp án đúng. Vui lòng chọn ít nhất 1 đáp án đúng." |

#### Success Messages
| Tình huống | Câu thông báo chính xác (Wording) |
|---|---|
| AI sinh đề hoàn tất | "Đã tạo thành công {so_cau} câu hỏi từ tài liệu {ten_tai_lieu}. Vui lòng kiểm tra và duyệt nội dung." |
| Lưu ngân hàng đề thành công | "Đã lưu thành công {so_cau} câu hỏi vào Ngân hàng câu hỏi của bộ môn." |

#### Info / Neutral Messages
| Tình huống | Câu thông báo chính xác (Wording) |
|---|---|
| Đang xử lý tài liệu ngầm | "Hệ thống đang bóc tách tài liệu và sinh câu hỏi trắc nghiệm. Quá trình này có thể mất 1–2 phút..." |
| Tài liệu ngắn thiếu câu | "Nội dung tài liệu trong khoảng trang đã chọn chỉ đủ để tạo {so_cau} câu hỏi chất lượng." |

## 8. Assumptions

1. Giảng viên sử dụng tài liệu bài giảng số hóa chính thống (slide PPT xuất sang PDF, giáo trình Word/PDF số) có text layer tiếng Việt chuẩn UTF-8.
2. Mô hình Ngân hàng câu hỏi được tổ chức phân quyền theo cấp Bộ môn: giảng viên được phân công giảng dạy môn học nào thì có toàn quyền xem và lấy câu hỏi của môn học đó.
3. Việc sinh câu hỏi trắc nghiệm diễn ra trước thời điểm tổ chức thi; không hỗ trợ sinh câu hỏi trực tiếp (real-time) trong khi sinh viên đang làm bài.

## 9. Risks

| Rủi ro nghiệp vụ | Khả năng | Hậu quả nghiệp vụ | Cách phòng ngừa & giảm thiểu |
|---|---|---|---|
| **Lỗi giải mã font tiếng Việt trong file PDF** (Data/Quality) | Thường | Text trích xuất từ PDF bị lỗi dấu (font VNI, TCVN3 hoặc mã hóa lạ), khiến AI sinh câu hỏi sai lệch hoặc vô nghĩa. | Khuyến nghị giảng viên dùng file Word hoặc kiểm tra text layer trước; tích hợp bộ lọc kiểm tra tỷ lệ ký tự rác trước khi gửi sang LLM. |
| **Câu hỏi trắc nghiệm bị ảo giác / đáp án sai** (Quality) | Thường | AI đưa ra đáp án sai hoặc câu hỏi mơ hồ, nếu giảng viên không duyệt kỹ sẽ gây tranh cãi khi thi. | Áp dụng triệt để nguyên tắc duyệt thủ công của Giảng viên (Teacher-in-the-loop); bắt buộc AI phải trích dẫn giải thích lý do vì sao đáp án đó đúng. |
| **Trùng lặp câu hỏi trong Ngân hàng đề bộ môn** (Data/Process) | Thỉnh thoảng | Nhiều giảng viên cùng tải lên slide tương tự nhau dẫn tới câu hỏi trong ngân hàng đề bị trùng lặp nhiều lần. | Xây dựng thuật toán kiểm tra độ tương đồng ngữ nghĩa khi lưu vào ngân hàng đề và cảnh báo câu hỏi trùng lặp cho giảng viên. |
| **Quá tải hàng đợi RabbitMQ khi nhiều GV cùng tạo đề** (Performance) | Hiếm | Tác vụ bị nghẽn làm giảng viên chờ lâu. | Thiết lập giới hạn tối đa 50 câu/lần; điều phối worker AI theo cơ chế hàng đợi ưu tiên. |

## 10. Success Criteria (preliminary)

- **Tỷ lệ câu hỏi sử dụng được:** Ít nhất 75% số câu hỏi AI sinh ra được giảng viên giữ lại sử dụng (sau khi chỉnh sửa nhẹ hoặc giữ nguyên) mà không bị xóa bỏ hoàn toàn.
- **Thời gian xử lý sinh đề:** Thời gian từ lúc bấm "Bắt đầu sinh câu hỏi" đến khi nhận thông báo duyệt không quá 60 giây đối với tệp tài liệu dưới 30 trang.
- **Độ chính xác cấu trúc dữ liệu:** 100% dữ liệu câu hỏi trả về từ AI Service tuân thủ đúng định dạng JSON Schema, không xảy ra lỗi parse dữ liệu tại Core LMS.

## 11. Open Questions

- [x] **OQ-QG-1:** Có cần cơ chế duyệt cấp Bộ môn (ví dụ Trưởng bộ môn duyệt lại trước khi câu hỏi chính thức được dùng chung cho các lớp khác) hay giảng viên tạo xong là tự động dùng chung luôn? ➔ *Đã giải quyết trong BRD (BR-QG-04): Trong đồ án GR2, câu hỏi sau khi GV duyệt được đưa ngay vào Kho dùng chung Bộ môn (Shared Pool) để giảm thủ tục hành chính; quy trình duyệt 2 cấp qua Trưởng bộ môn xếp vào lộ trình GR3.*
- [x] **OQ-QG-2:** Khi một giảng viên sửa một câu hỏi đã lưu trong Ngân hàng đề thì các bài thi cũ đã dùng câu hỏi đó có bị ảnh hưởng không (đề xuất: đánh version câu hỏi `v1, v2` để tránh sửa đè bài thi cũ)? ➔ *Đã giải quyết trong BRD (BR-QG-05): Áp dụng cơ chế Snapshot/Versioning; bài thi đã xuất bản được đóng băng độc lập, sửa câu hỏi trong ngân hàng sinh bản v2, không làm sai lệch bài thi cũ.*
- [ ] **OQ-QG-3:** Có cần tính năng export bộ câu hỏi đã duyệt ra file Word/Excel để giảng viên in đề thi giấy truyền thống không?
- [ ] **OQ-QG-4:** Kích thước đoạn cắt văn bản (Chunk size) tối ưu khi gửi tài liệu slide vào prompt là bao nhiêu để câu hỏi không bị thiếu bối cảnh giữa các slide?
- [x] **OQ-QG-5:** Giảng viên có quyền đánh dấu "Câu hỏi bảo mật / Chỉ dùng cho thi cuối kỳ" trong ngân hàng đề không? ➔ *Đã giải quyết trong BRD (BR-QG-06): Bắt buộc phân loại mục đích: "Đánh giá quá trình (Quiz tuần)" hoặc "Đề thi chính thức" để bảo mật câu hỏi thi.*

## 12. Next Steps

Sau khi hoàn tất bước Brainstorm tính năng `ai-quiz-generation`:
- `/user-flow ai-quiz-generation`: Vẽ sơ đồ luồng thao tác màn hình từ upload ➔ cấu hình ➔ duyệt câu hỏi ➔ lưu ngân hàng đề ➔ tạo bài kiểm tra cho lớp.
- `/wireframe-html ai-quiz-generation`: Dựng khung giao diện HTML màn hình cấu hình nâng cao và Trình duyệt câu hỏi (Review Editor).
- `/srs ai-quiz-generation --module`: Viết tài liệu đặc tả SRS Module và Function chi tiết theo mẫu công ty.

