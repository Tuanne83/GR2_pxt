#!/bin/bash
# Kết xuất khung Trợ giảng ảo phía máy chủ rồi kiểm các chuỗi nghiệp vụ.
#
# Chạy: cd code/fe && npm run test:ui
#
# KHÔNG cần backend đang chạy — bài này chỉ dựng khung với dữ liệu truyền vào,
# nên nó kiểm giao diện, không kiểm hợp đồng API (việc đó ở `npm run test:api`).
set -e
cd "$(dirname "$0")/.."
npx esbuild test/tutor-render.tsx --bundle --format=cjs --platform=node \
  --outfile=test/.build/tutor-render.cjs --jsx=automatic \
  --external:react --external:react-dom --external:react-dom/server \
  --loader:.svg=text \
  --define:import.meta.env.VITE_API_BASE_URL='"http://localhost:3000"' >/dev/null
node test/.build/tutor-render.cjs
