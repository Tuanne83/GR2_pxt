#!/bin/bash
# Kiểm hợp đồng giữa lớp API của giao diện (fe/src/api) và backend đang chạy.
#
# Chạy:  cd code/fe && npm run test:api
#
# Khác `npm test` của backend ở chỗ: bài này chạy CHÍNH mã mà trình duyệt sẽ
# chạy — gói bằng esbuild rồi nạp trên Node với vỏ bọc localStorage. Nó bắt
# được loại lỗi mà bộ thử backend không thấy: ghép sai đường dẫn, quên gắn mã
# phiên, quên thay mã sau khi nâng phiên, đọc sai tên trường trong phản hồi.
#
# Cần: backend đang chạy ở http://localhost:3000.
set -e
cd "$(dirname "$0")/.."

# Dựng lại dữ liệu mẫu trước mỗi lần chạy. Bài thử có TẠO tài khoản, không đặt
# lại thì lần chạy thứ hai báo trùng mã định danh — giống hệt cách hai bộ thử
# của backend đang làm.
(cd ../be/core-service && npm run seed --silent >/dev/null)
npx esbuild test/entry.ts --bundle --format=esm --platform=neutral \
  --outfile=test/.build/api.mjs \
  --define:import.meta.env.VITE_API_BASE_URL='"http://localhost:3000"' >/dev/null
node test/api-contract.mjs
