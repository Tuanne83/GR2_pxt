# ai-tutor-service — phân hệ TGAR (Trợ giảng ảo RAG)

Python 3.12 + FastAPI, dùng chung thư viện khung `be/ai-core`.

Hai chức năng:

| Mã | Việc | Cách gọi |
|---|---|---|
| `FC.TGAR.KTT` | Lập chỉ mục kho tri thức: đọc PDF theo trang, chia đoạn, nhúng vector, ghi Qdrant | hàng đợi `tgar.index`, `tgar.revoke` |
| `FC.TGAR.HDS` | Hỏi đáp dạng luồng, cổng chặn ảo giác hai tầng | `POST /qa/stream` (SSE), `GET /qa/quota` |

Dịch vụ này sở hữu CSDL `gr2_tgar`: kho tri thức (`knowledge_docs`, `doc_chunks`),
hạn mức lượt hỏi (`daily_quotas`), phiên và lượt hỏi đáp (`chat_sessions`,
`chat_messages`, `message_citations`). Core LMS **không** đọc ghi các bảng này —
nó chỉ xác thực, kiểm quyền thành viên lớp, kiểm cờ bật Trợ giảng rồi chuyển
tiếp luồng (xem `core-service/src/tutor/`).

## Chạy

```bash
cd ../..                              # về code/
docker compose up -d ai-tutor-service # http://localhost:3101
```

Cần `LLM_API_KEY` và `LLM_MODEL` trong `code/.env` cho phần hỏi đáp. Thiếu khóa
thì phần lập chỉ mục vẫn chạy bình thường, chỉ phần hỏi đáp trả `E-TR-05`.

Ảnh Docker **nướng sẵn mô hình nhúng** (`intfloat/multilingual-e5-large`) vào
lớp dùng chung, nên ảnh nặng khoảng 4 GB và lần dựng đầu mất khá lâu. Đổi lại:
lần nhúng đầu tiên không phải tải mô hình, nên câu hỏi thật đầu tiên của sinh
viên không bị cộng thêm vài giây.

## Hai tầng chống ảo giác (`BR-04` của `MD.TGAR`)

| Tầng | Ở đâu | Chặn gì |
|---|---|---|
| 1 — lọc thô | `qa.py`, ngưỡng `TGAR_RETRIEVAL_FLOOR` (mặc định `0.60`) | kho tri thức không có gì liên quan chút nào |
| 2 — xác nhận khi sinh | `prompts.py` + `ai_core/llm.py` | **chốt chặn chính**: mô hình tự xác nhận các đoạn đã truy xuất có chứa căn cứ hay không |

Vì sao tầng 1 cố ý để ngưỡng **thấp**, đo thật ngày 2026-11-28 trên giáo trình
Mạng máy tính:

| Câu hỏi | Điểm tương đồng cao nhất | Thực tế |
|---|---|---|
| *Mô hình OSI gồm những tầng nào?* | `0.789` | trong phạm vi |
| *Cách nấu phở bò Hà Nội ngon nhất?* | `0.745` | **ngoài** phạm vi |
| *Giải hộ em bài tập 3 trang 42 về checksum* | `0.810` | **ngoài** phạm vi |

Câu ngoài phạm vi ghi điểm **cao hơn** câu hợp lệ. Không có ngưỡng tuyệt đối nào
tách được hai nhóm này — nên tầng 1 chỉ là bộ lọc thô tiết kiệm một lượt gọi mô
hình, còn phán quyết thuộc tầng 2. Cả hai câu ngoài phạm vi ở trên đều bị tầng 2
từ chối và **hoàn lại 01 lượt hỏi**.

## Kiểm chứng

```bash
# Hồ kết nối: cần Postgres ở cổng 5433 (docker compose up -d postgres)
TGAR_DATABASE_URL=postgresql://gr2:gr2@localhost:5433/gr2_tgar python test_store.py
python test_qa_endpoint.py
python test_hds.py              # thuần logic, không gọi mạng
python test_hds.py --live       # gọi mô hình thật, cần LLM_API_KEY
```

| Bộ | Số phép thử | Phủ |
|---|---|---|
| `test_store.py` | 28 | Hạn mức trên CSDL **thật**: ngày hiệu lực `UTC+7` (không phải giờ máy chủ), hoàn trả đúng ô ngày gửi và **chỉ một lần**, và 5 yêu cầu song song ở sát trần thì **đúng 1** được nhận |
| `test_qa_endpoint.py` | 43 | Ghép nối truy xuất ↔ sinh ↔ ghi nhận; cả ba kết cục (`E-TR-03` tầng 1, `E-TR-03` tầng 2, `E-TR-05`); hình dạng sự kiện SSE |
| `test_hds.py` | 28 (+7 với `--live`) | Cổng đệm tầng 2 (dấu hiệu từ chối bị cắt thành nhiều mảnh vẫn nhận ra, **không mảnh nào lọt ra màn hình**), phân loại sư phạm, bao bọc chống bẻ khóa chỉ thị |

Phần Core đảm nhiệm kiểm riêng: `cd ../core-service && npm run test:smoke:tutor`.

## Tốc độ phản hồi (`BR-08`)

| Mốc | Yêu cầu | Đo thật 2026-11-28 |
|---|---|---|
| Chữ đầu tiên | `<= 4,0` giây | `2,5–3,6` giây |
| Hoàn tất trung bình | `<= 8,0` giây | `4,8–5,5` giây |
| Tự ngắt kết nối | `30` giây | — |

Mốc chữ đầu **ban đầu là `2,0` giây và không đạt được**: mô hình luôn chạy một
bước suy luận nội bộ trước khi sinh chữ, và API **không cho tắt** bước đó — các
giá trị `thinking_level` nhận được chỉ gồm `minimal`, `low`, `medium`, `high`,
`xhigh`; `thinking_budget: 0` bị trả `400`. Dịch vụ đã đặt mức thấp nhất
(`minimal`). Mốc đã được chỉnh lên `4,0` giây theo số đo — xem Ghi chú của
`BR-08` trong `MD.TGAR`.

**Đổi mô hình sinh thì phải đo lại cả hai mốc**, vì con số hiện tại gắn với
đúng mô hình này.

## Chưa làm

> `FC.TGAR.TDP` (trích dẫn mở đúng trang PDF) đã xong — KHÔNG thuộc danh sách
> dưới đây. Phần của dịch vụ này chỉ là trả `materialId` đúng trong mỗi thẻ
> trích dẫn của `/qa/stream` (đã có từ `FC.TGAR.HDS`, xem `qa.py::Citation`);
> phần mở tệp + trình xem `SCR-TR-02` nằm ở `core-service/src/tutor/` (route
> `GET /tutor/classes/:classId/materials/:materialId/view`) và FE
> `components/tutor/PdfCitationViewer.tsx`.

| Chức năng | Mã |
|---|---|
| Ghim câu trả lời chuẩn (Pinned FAQ) | `FC.TGAR.GHM` |
| Thống kê thắc mắc cho giảng viên | `FC.TGAR.TKV` |
| Câu hỏi gợi ý tiếp theo | `FC.TGAR.DGP` |
| Đánh giá hữu ích / chưa hữu ích | bảng `answer_feedbacks` đã có, API chưa có |
