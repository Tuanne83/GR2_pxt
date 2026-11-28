# Dockerfile DÙNG CHUNG cho cả bốn dịch vụ AI.
#
# Bốn dịch vụ khác nhau đúng một thứ: thư mục mã nguồn riêng, truyền vào qua
# tham số SERVICE_DIR. Nhờ vậy không có bốn bản Dockerfile để lệch nhau, và
# các lớp nặng (Python, phụ thuộc, ai-core) được Docker dùng lại nguyên vẹn
# cho cả bốn — dịch vụ thứ hai trở đi gần như dựng tức thì.
#
# Dựng tay một dịch vụ:
#   docker build -f ai-service.Dockerfile --build-arg SERVICE_DIR=ai-tutor-service -t gr2-ai-tutor ./be

FROM python:3.12-slim

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /app

# Cài khung dùng chung TRƯỚC khi chép mã riêng: phần này giống hệt nhau ở cả
# bốn dịch vụ nên Docker chỉ dựng một lần rồi dùng lại.
COPY ai-core/ /app/ai-core/
RUN pip install --no-cache-dir ./ai-core

# Nung sẵn mô hình nhúng vào ảnh (khoảng 2,2 GB).
#
# Vì sao nung vào ảnh thay vì để tải lúc chạy: `fastembed` mặc định tải mô hình
# về bộ đệm ở lần dùng đầu tiên. Nếu để vậy thì lần lập chỉ mục đầu tiên phải
# tải 2,2 GB qua mạng — đúng lúc demo mà mạng chậm hoặc chặn là coi như không
# chạy được. Nung vào ảnh đổi thời gian dựng lấy sự chắc chắn khi trình bày.
#
# Lớp này nằm TRƯỚC khi chép mã riêng nên cả bốn dịch vụ dùng chung đúng một
# bản — tốn chỗ một lần, không phải bốn lần.
ENV HF_HOME=/opt/models \
    FASTEMBED_CACHE_PATH=/opt/models/fastembed
RUN python -c "from ai_core.embed import warm_up; warm_up()"


ARG SERVICE_DIR
COPY ${SERVICE_DIR}/ /app/

# Phụ thuộc riêng của từng phân hệ (chưa có ở Sprint 1, sẽ có từ Sprint 4).
RUN if [ -f /app/requirements.txt ]; then pip install --no-cache-dir -r /app/requirements.txt; fi

EXPOSE 8000

# Ảnh slim không có curl, nên tự kiểm bằng Python cho khỏi cài thêm gói.
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=5 \
    CMD python -c "import urllib.request,sys; sys.exit(0 if urllib.request.urlopen('http://localhost:8000/health').status == 200 else 1)"

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
