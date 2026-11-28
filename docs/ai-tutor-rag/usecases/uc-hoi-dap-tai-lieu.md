# Use Case: Hỏi đáp tài liệu môn học với Trợ giảng AI

> Scope: Phân hệ Trợ giảng ảo hỏi đáp tài liệu môn học (`ai-tutor-rag`) · Level: sea-level

## Primary Actor

Sinh viên (`Student`) đã ghi danh vào lớp học phần và đang có trạng thái `Đang học`.

## Stakeholders & Interests

| Stakeholder | Interest |
|---|---|
| Sinh viên | Nhận câu trả lời chính xác theo giáo trình 24/7 với độ trễ thấp, có số trang đối chiếu trực tiếp và được gợi ý tư duy khi làm bài tập mà không bị tiết lộ đáp án. |
| Giảng viên phụ trách | Bảo toàn liêm chính học thuật (không giải hộ bài tập/đề thi), học liệu được giải thích chuẩn xác theo tài liệu lớp mình giảng dạy. |
| Ban Quản trị Đào tạo | Đảm bảo giới hạn tài nguyên hệ thống, kiểm soát hạn mức gọi mô hình AI và ngăn chặn hành vi bẻ khóa chỉ thị (*Jailbreak*). |

## Trigger

Sinh viên nhập câu hỏi vào ô chat tại Không gian Trợ giảng ảo của lớp học phần (`SCR-03` / `SCR-TG-01`) hoặc mở từ đường dẫn nhiệm vụ học tập trên Lộ trình cá nhân hóa (`SCR-LP-02`), sau đó bấm nút Gửi (hoặc nhấn phím Enter).

## Preconditions

1. Sinh viên đã đăng nhập thành công với tài khoản ở trạng thái `Đang hoạt động`.
2. Lớp học phần đang ở trạng thái `Đang hoạt động` và tính năng Trợ giảng AI được kích hoạt (`FLAG_AI_TUTOR_RAG` toàn trường = BẬT và cờ cấp lớp = BẬT).
3. Kho tri thức của lớp học phần có ít nhất 01 tài liệu bài giảng ở trạng thái `Đã sẵn sàng`.
4. Sinh viên còn hạn ngạch hỏi đáp trong ngày (`used_count < 50` câu/sinh viên/môn/ngày).

## Guarantees

- **Minimal Guarantee:** Nếu câu hỏi không hợp lệ, nằm ngoài phạm vi học liệu, kết nối quá thời gian chờ (30s) hoặc hệ thống gặp sự cố, hạn mức câu hỏi trong ngày của sinh viên không bị trừ (hoặc được hoàn trả lại nguyên vẹn); dữ liệu phiên chat không bị sai lệch; không sinh ra câu trả lời ảo giác không có trích dẫn.
- **Success Guarantee:** Sinh viên nhận được câu trả lời dạng luồng thời gian thực theo đúng phong cách sư phạm (giải thích trực tiếp cho lý thuyết hoặc gợi ý tư duy Socratic cho bài tập/mã nguồn), có ít nhất 01 thẻ trích dẫn tương tác `[Tên tài liệu, trang X]` mở đúng trang tài liệu PDF nguồn, 2–3 câu hỏi gợi ý đào sâu; số lượt hỏi trong ngày của sinh viên được trừ 01 lượt; nội dung câu hỏi được lưu vào phiên và cập nhật vào bộ đếm thống kê ẩn danh của lớp.

## Main Success Scenario

1. Sinh viên mở một phiên trò chuyện đang có (hoặc tạo phiên mới) trên màn hình Trợ giảng ảo `SCR-TG-01`, nhập nội dung câu hỏi (từ 5 đến 1.000 ký tự) và bấm nút **Gửi**.
2. Hệ thống kiểm tra điều kiện tiên quyết: tính khả dụng của cờ tính năng AI, trạng thái kho tri thức lớp học, độ dài câu hỏi và hạn ngạch sử dụng còn lại trong ngày của sinh viên.
3. Hệ thống đối chiếu câu hỏi với danh sách Câu trả lời chuẩn đã ghim (*Pinned FAQ*) của giảng viên: không khớp chủ đề ghim nào đạt ngưỡng $\ge 0.80$.
4. Hệ thống thực hiện tìm kiếm ngữ nghĩa trong kho tri thức của lớp, truy xuất từ 3 đến 5 đoạn văn bản (`DOC_CHUNK`) có độ tương đồng cao nhất và ghi nhận điểm tương đồng cao nhất đạt ngưỡng lọc thô tầng 1 của `BR-04` (hiệu chỉnh theo mô hình nhúng đang dùng, không phải hằng số cố định).
5. Hệ thống phân loại mục đích sư phạm: câu hỏi thuộc nhóm lý thuyết / giải thích khái niệm.
6. Hệ thống yêu cầu mô hình sinh xác nhận các đoạn văn bản đã truy xuất CÓ chứa căn cứ trả lời (tầng 2 của `BR-04` — chốt chặn chính); xác nhận có căn cứ thì kích hoạt chế độ **Giải thích lý thuyết**, tạo bản ghi `CHAT_MESSAGE`, tăng bộ đếm sử dụng trong ngày `DAILY_QUOTA` thêm 1 lượt và truyền phản hồi dạng luồng (chữ đầu tiên $\le 4.0$ giây, hoàn tất trung bình $\le 8.0$ giây) kèm nhãn *[Giải thích lý thuyết]*, chỉ dựa trên nội dung các đoạn đã truy xuất.
7. Hệ thống gắn kèm ít nhất 01 thẻ trích dẫn tương tác `[Tên tài liệu, trang X]` và tạo 2 đến 3 câu hỏi gợi ý tiếp theo bên dưới câu trả lời.
8. Sinh viên nhấp vào thẻ trích dẫn `[Tên tài liệu, trang X]`.
9. Hệ thống mở khung trình xem PDF 2 cột bên phải màn hình, tự động nhảy đến đúng trang `X` và tô sáng đoạn văn bản nguồn tương ứng.
10. Sinh viên đọc nội dung đối chiếu và có thể bấm nút *Hỏi thêm về trang này* để tiếp tục đào sâu kiến thức.

## Extensions

- **2a. Kho tri thức của lớp chưa có tài liệu nào đạt trạng thái Đã sẵn sàng:**
  - 2a1. Hệ thống vô hiệu hóa ô nhập câu hỏi và hiển thị thông báo nhắc: *"Lớp học phần hiện chưa có tài liệu nào được lập chỉ mục sẵn sàng. Vui lòng chờ giảng viên cập nhật tài liệu học phần."*
  - 2a2. Use case kết thúc (Minimal Guarantee: không trừ lượt hỏi, không tạo tin nhắn rác).
- **2b. Nội dung câu hỏi dưới 5 ký tự:**
  - 2b1. Hệ thống vô hiệu hóa nút gửi và hiển thị nhắc nhở trực tiếp dưới ô nhập: *"Câu hỏi quá ngắn (tối thiểu 5 ký tự). Vui lòng nhập đầy đủ nội dung câu hỏi."*
  - 2b2. Sinh viên bổ sung câu hỏi $\rightarrow$ Luồng quay lại bước 1.
- **2c. Nội dung câu hỏi vượt quá 1.000 ký tự (`E-TR-01`):**
  - 2c1. Bộ đếm ký tự báo đỏ (`{N}/1.000`), hệ thống chặn gửi và hiển thị thông báo lỗi `E-TR-01`: *"Câu hỏi của bạn quá dài (tối đa 1.000 ký tự). Vui lòng rút gọn ý chính để trợ giảng hỗ trợ tốt nhất."*
  - 2c2. Sinh viên rút gọn nội dung $\rightarrow$ Luồng quay lại bước 1.
- **2d. Sinh viên đã dùng hết hạn mức 50 câu/ngày (`E-TR-02`):**
  - 2d1. Hệ thống khóa ô nhập câu hỏi và hiển thị thông báo `E-TR-02`: *"Bạn đã sử dụng hết 50 lượt hỏi trong ngày hôm nay. Hạn mức sẽ được làm mới vào lúc 00:00 ngày mai."* kèm đồng hồ đếm ngược tới `00:00 UTC+7`.
  - 2d2. Use case kết thúc.
- **3a. Câu hỏi khớp với Câu trả lời chuẩn đã ghim của Giảng viên (`Pinned FAQ` $\ge 0.80$):**
  - 3a1. Hệ thống ưu tiên lấy nội dung câu trả lời chuẩn đã lưu tại `PINNED_FAQ`, gắn nhãn nổi bật *"Câu trả lời được Giảng viên phê duyệt"* và trích dẫn trang tài liệu tham chiếu (nếu có).
  - 3a2. Hệ thống trừ 01 lượt hỏi trong ngày, tăng bộ đếm lượt phục vụ của FAQ và hoàn tất phản hồi.
  - 3a3. Luồng chuyển sang bước 8.
- **4a. Câu hỏi ngoài phạm vi, phát hiện ở lọc thô tầng 1 — điểm tương đồng dưới ngưỡng hiệu chỉnh (`E-TR-03`):**
  - 4a1. Hệ thống từ chối trả lời bằng thông điệp chuẩn `E-TR-03`: *"Câu hỏi này nằm ngoài tài liệu của lớp nên mình không thể trả lời chắc chắn. Bạn vui lòng tham khảo thêm tài liệu môn học hoặc thảo luận cùng giảng viên nhé!"*
  - 4a2. Hệ thống **hoàn trả lại 01 lượt hỏi** trong ngày cho sinh viên (bảo toàn `used_count`).
  - 4a3. Use case kết thúc.
- **6a. Câu hỏi ngoài phạm vi, phát hiện ở tầng 2 — qua được lọc thô nhưng mô hình sinh xác nhận đoạn trích KHÔNG chứa căn cứ trả lời (`E-TR-03`):**
  - 6a1. Hệ thống KHÔNG để mô hình suy đoán; từ chối trả lời bằng cùng thông điệp chuẩn `E-TR-03` của `4a1`.
  - 6a2. Hệ thống **hoàn trả lại 01 lượt hỏi** trong ngày cho sinh viên (bảo toàn `used_count`).
  - 6a3. Use case kết thúc.
- **5a. Câu hỏi yêu cầu giải hộ bài tập về nhà, xin mã nguồn hoàn chỉnh hoặc trùng đề kiểm tra:**
  - 5a1. Hệ thống kích hoạt chế độ **Gợi ý tư duy Socratic**, gắn huy hiệu *[Gợi ý tư duy Socratic]*.
  - 5a2. Hệ thống từ chối đưa ra lời giải trọn gói hoặc mã nguồn chạy ngay, chỉ trích dẫn các định lý, công thức hoặc khái niệm nền tảng trong slide và đặt câu hỏi gợi mở từng bước để sinh viên tự tư duy.
  - 5a3. Luồng tiếp tục tại bước 7.
- **6a. Quá thời gian chờ phản hồi 30 giây do quá tải mạng (`E-TR-05`):**
  - 6a1. Hệ thống tự động ngắt kết nối, hủy yêu cầu đang treo, hiển thị thông báo `E-TR-05`: *"Hệ thống phản hồi chậm do quá tải mạng. Vui lòng bấm 'Thử lại' hoặc đổi câu hỏi khác."* kèm nút **Thử lại câu hỏi này**.
  - 6a2. Hệ thống **hoàn trả lại 01 lượt hỏi** trong ngày cho sinh viên.
  - 6a3. Use case kết thúc.
- **6b. Sinh viên chủ động bấm Dừng hoặc mất mạng / đóng tab giữa chừng:**
  - 6b1. Hệ thống lập tức ngắt tiến trình sinh văn bản của AI để tiết kiệm tài nguyên.
  - 6b2. Phần nội dung đã truyền được lưu lại kèm trạng thái *Đã dừng giữa chừng* (lượt hỏi đã bắt đầu truyền vẫn được tính).
  - 6b3. Use case kết thúc.
- **8a. Tệp tài liệu PDF gốc đã bị giảng viên xóa hoặc thay thế phiên bản mới:**
  - 8a1. Khi mở khung trình xem bên phải, hệ thống hiển thị thông báo *"Tài liệu gốc đã thay đổi"* kèm đoạn văn bản trích dẫn dự phòng đã được lưu trữ tại thời điểm trả lời câu hỏi.
  - 8a2. Luồng tiếp tục tại bước 10.

## Related Requirements

- Phủ chức năng: `FC.TGAR.HDS`, `FC.TGAR.TDP`, `FC.TGAR.TKV` thuộc `MD.TGAR`.
- Quy tắc nghiệp vụ liên quan: `BR-01` (Cô lập kho tri thức), `BR-03` (Độ dài & Hạn mức 50 câu/ngày), `BR-04` (Từ chối ngoài phạm vi, cổng chặn hai tầng — lọc thô + mô hình sinh tự xác nhận căn cứ), `BR-05` (Chế độ Socratic), `BR-06` (Thẻ trích dẫn tương tác), `BR-07` (Khớp Pinned FAQ), `BR-08` (Thời gian phản hồi & Timeout 30s), `BR-11` (Chống Jailbreak).
- Màn hình liên quan: `SCR-03`, `SCR-TG-01`, `SCR-TG-02` (khung PDF đối chiếu 2 cột).
- Mã lỗi liên quan: `E-TR-01`, `E-TR-02`, `E-TR-03`, `E-TR-05`.
