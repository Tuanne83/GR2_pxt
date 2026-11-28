# core-service (NestJS) — phân hệ AUTH và LMSC.
#
# Một tầng chứ không hai: ảnh to hơn nhưng Prisma Client sinh ra nằm rải trong
# node_modules (.prisma và @prisma), chép qua tầng khác rất dễ sót và lỗi chỉ
# lộ lúc chạy. Với một đồ án chạy trên máy cá nhân thì đổi vài trăm MB lấy sự
# chắc chắn là đáng.

FROM node:22-slim

# Prisma cần OpenSSL để nối CSDL; ảnh slim không có sẵn.
RUN apt-get update && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./
RUN npm ci

# Sinh Prisma Client trước khi chép toàn bộ mã: schema đổi ít hơn mã nguồn
# nhiều, nên lớp này được dùng lại qua phần lớn các lần dựng.
COPY prisma/ ./prisma/
RUN npx prisma generate

COPY . .
RUN npm run build

ENV NODE_ENV=production
EXPOSE 3000

HEALTHCHECK --interval=15s --timeout=5s --start-period=25s --retries=5 \
    CMD node -e "require('http').get('http://localhost:3000/api/health',r=>process.exit(r.statusCode===200?0:1)).on('error',()=>process.exit(1))"

# KHÔNG dùng `npm run start:prod`: script đó bọc `dotenv -e ../../.env`, mà
# trong container không có tệp đó — biến môi trường do compose cấp thẳng.
CMD ["node", "dist/main"]
