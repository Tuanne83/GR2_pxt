# Core LMS

Dịch vụ cốt lõi: xác thực, học vụ, lớp học phần, danh mục chương, chuẩn đầu ra, kho tài liệu,
không gian lớp và cấu hình AI. Tương ứng hai phân hệ `AUTH` và `LMSC` trong tài liệu.

NestJS 11 + Prisma 6 + PostgreSQL 16.

## Chạy

```bash
cd ../..                 # về code/
docker compose up -d     # cần Postgres chạy trước
cd be/core-service
npm install
npm run prisma:generate
npm run dev              # http://localhost:3000/api
```

Đặc tả OpenAPI: http://localhost:3000/api/docs

Biến môi trường nạp từ `code/.env` (một nguồn duy nhất cho cả backend và giao diện) — các
script đã bọc `dotenv -e ../../.env` nên không cần `.env` riêng ở đây.

## Lệnh

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy chế độ phát triển, tự khởi động lại khi sửa mã |
| `npm run build` | Dịch sang `dist/` |
| `npm run typecheck` | Kiểm kiểu, không xuất file |
| `npm run prisma:pull` | Đọc lại cấu trúc từ CSDL thật vào `prisma/schema.prisma` |
| `npm run prisma:generate` | Sinh Prisma Client từ schema |
| `npm run errors:gen` | Sinh lại danh mục mã lỗi từ `docs/` |
| `npm run seed` | Dựng tài khoản mẫu cho môi trường phát triển |
| `npm test` | Kiểm thử đơn vị (Jest) |
| `npm run test:smoke` | Thử toàn bộ nhánh đăng nhập qua HTTP — cần dịch vụ đang chạy |

## Mô hình dữ liệu

`prisma/schema.prisma` **sinh từ CSDL thật**, không viết tay. Chiều phụ thuộc:

```
ERD nghiệp vụ  →  .dbml  →  .sql  →  CSDL  →  prisma db pull  →  schema.prisma
```

Muốn đổi một bảng thì sửa ở đầu chuỗi (ERD trong `docs/`), không sửa `schema.prisma` rồi
migrate ngược — làm vậy tài liệu và CSDL sẽ lệch nhau.

Tên model và cột giữ nguyên dạng `snake_case` số nhiều của CSDL (`user_accounts`,
`course_classes`). Hơi lạ mắt với TypeScript, nhưng đổi sang dạng khác là tạo thêm một lớp
ánh xạ phải bảo trì, và làm `.sql` không còn tra ngược trực tiếp được.

## Lỗi

Mọi lỗi ra ngoài đều cùng một hình dạng:

```jsonc
{ "code": "E-AU-01", "message": "...", "field": "password" }
```

Ném lỗi nghiệp vụ bằng `AppException` với mã lấy từ FC — câu thông báo tự tra từ danh mục
sinh tự động, không truyền tay:

```ts
throw new AppException('E-AU-01', HttpStatus.UNAUTHORIZED, 'password');
```

Chi tiết và mã `E-SYS-*` dùng khi nào: [../../CONVENTIONS.md](../../CONVENTIONS.md) Mục 2.

## Thêm module nghiệp vụ

Theo thứ tự trong `docs/_shared/sprint-roadmap.md`. Mỗi module một thư mục dưới `src/`, mở
đầu controller bằng chú thích mã chức năng:

```ts
/** FC.AUTH.DNH — Đăng nhập, đăng xuất và điều hướng phân quyền */
@Controller('auth')
export class AuthController {}
```

## Chức năng đã làm

### FC.AUTH.DNH — Đăng nhập, đăng xuất và điều hướng phân quyền

| Điểm cuối | Việc |
|---|---|
| `POST /api/auth/login` | Xác thực bằng Email tổ chức hoặc Mã định danh, cấp phiên và trả mã màn hình kế tiếp |
| `POST /api/auth/logout` | Thu hồi hiệu lực phiên hiện tại |
| `GET /api/auth/me` | Thông tin phiên hiện tại — giao diện gọi khi mở lại `SCR-01` để không bắt nhập lại mật khẩu |

Phiên làm việc là JWT mang `jti` trùng khóa chính bản ghi `user_sessions`. Mỗi yêu cầu đều tra
bản ghi đó, nên thu hồi phiên có hiệu lực **ngay** — đúng `BR-06` và `BR-10`. JWT đứng một mình
không làm được việc này.

Hai guard đăng ký ở mức ứng dụng, **mặc định mọi điểm cuối đều phải đăng nhập**; muốn mở thì gắn
`@Public()`. Giới hạn vai trò bằng `@Roles('admin')` — vi phạm trả `E-AU-08`.

Tài khoản *Chờ kích hoạt* còn trong hạn 30 ngày nhận phiên tạm `password_change_only`, chỉ đi qua
được điểm cuối có gắn `@AllowPasswordChangeSession()`.

### Tài khoản mẫu

`npm run seed` dựng 6 tài khoản, mật khẩu chung `MatKhau@2026`:

| Mã định danh | Vai trò | Trạng thái | Dùng để thử |
|---|---|---|---|
| `ADMIN01` | Quản trị viên | Đang hoạt động | điều hướng tới `SCR-AD-01` |
| `GV001` | Giảng viên | Đang hoạt động | điều hướng tới `SCR-02` |
| `20210001` | Sinh viên | Đang hoạt động | điều hướng tới `SCR-02`, chặn truy cập trái vai trò |
| `20210002` | Sinh viên | Chờ kích hoạt, còn hạn | phiên tạm đổi mật khẩu lần đầu (`TD.01`) |
| `20210003` | Sinh viên | Chờ kích hoạt, quá hạn | `E-AU-02` |
| `20210004` | Sinh viên | Đã khóa | `E-AU-02` |

### Điều chưa kiểm đầu-cuối

`E-AU-08` khi gõ thẳng đường dẫn trái vai trò hiện chỉ được kiểm ở mức đơn vị
(`roles.guard.spec.ts`), vì chưa có điểm cuối nghiệp vụ nào giới hạn vai trò. Khi làm
`FC.AUTH.QLT` thì bổ sung phép thử qua HTTP.
