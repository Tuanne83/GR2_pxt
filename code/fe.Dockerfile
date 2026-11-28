# Giao diện React. Dockerfile đặt NGOÀI thư mục fe/ có chủ đích: thư mục đó
# đang được công cụ khác sửa song song, nên phần đóng gói giữ tách ra để hai
# bên không giẫm lên nhau.
#
# Danh sách bỏ qua khi chép nguồn nằm ở fe.Dockerfile.dockerignore (BuildKit
# tự tìm tệp cùng tên Dockerfile kèm đuôi .dockerignore).

FROM node:22-slim AS build
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Vite nhúng biến môi trường vào mã LÚC DỰNG, không đọc lúc chạy. Vì vậy địa
# chỉ backend phải truyền vào đây chứ không đặt trong compose environment.
ARG VITE_API_BASE_URL=http://localhost:3000
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html

# Ứng dụng một trang: mọi đường dẫn đều phải trả index.html, để bộ định tuyến
# phía trình duyệt tự xử lý. Thiếu dòng này thì tải lại trang con sẽ ra 404.
RUN printf 'server {\n  listen 80;\n  root /usr/share/nginx/html;\n  location / {\n    try_files $uri $uri/ /index.html;\n  }\n}\n' > /etc/nginx/conf.d/default.conf

EXPOSE 80
# Dùng 127.0.0.1 chứ KHÔNG phải localhost: trong container, `localhost` phân
# giải ra ::1 trước, mà nginx với `listen 80` chỉ nghe trên IPv4 — kiểm bằng tên
# sẽ luôn báo "connection refused" dù dịch vụ hoàn toàn bình thường.
HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
    CMD wget -q --spider http://127.0.0.1/ || exit 1
