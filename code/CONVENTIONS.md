# Quy ước viết mã — GR2

Tài liệu này dành cho **mọi người và mọi công cụ AI** làm việc trong `code/`. Đọc hết trước khi viết dòng đầu tiên.

Nguyên tắc bao trùm: **quyết định nghiệp vụ sống trong `docs/`, không sống trong mã nguồn.** Cần biết một ràng buộc, một con số, một câu thông báo thì tra tài liệu. Không tự đặt ra.

---

## 1. Tra đặc tả ở đâu

| Cần biết | Đọc |
|---|---|
| Một chức năng làm gì, các bước, nhánh lỗi | `docs/{phân-hệ}/srs/fc/FC.*.md` |
| Từng ô nhập: kiểu điều khiển, độ dài, bắt buộc, chữ gợi ý, **câu báo lỗi** | Mục 7 của chính file `FC.*.md` đó |
| Quy tắc nghiệp vụ, điều kiện nghiệm thu, bảng mã lỗi | `docs/{phân-hệ}/srs/MD.*.md` |
| Bảng, cột, kiểu dữ liệu, ràng buộc | `docs/{phân-hệ}/dbdiagram/{phân-hệ}.sql` |
| Vòng đời trạng thái và chuyển tiếp bị cấm | `docs/{phân-hệ}/srs/*-states.md` |
| Thứ tự gọi giữa các dịch vụ | `docs/{phân-hệ}/srs/*-flows.md` |
| Bố cục màn hình | `docs/project-overview/html-wireframe/*.html` |
| Làm chức năng nào trước | `docs/_shared/sprint-roadmap.md` |

Ví dụ: cần dựng màn đăng nhập thì mở `FC.AUTH.DNH.md`, Mục 7.1 có đủ 6 thành phần giao diện kèm độ dài, chữ gợi ý và hành vi.

---

## 2. Mã lỗi và câu thông báo

**Không ai gõ tay câu thông báo.** Toàn bộ 46 mã lỗi và câu chữ nguyên văn nằm trong danh mục **sinh tự động** từ tài liệu:

```
code/be/src/common/errors.ts
code/fe/src/api/errors.ts      ← hai file giống hệt nhau
```

Sinh lại khi tài liệu đổi:

```bash
node code/scripts/gen-errors.mjs
```

Hai file này có dòng `TỆP SINH TỰ ĐỘNG — KHÔNG SỬA TAY` ở đầu. Sửa tay sẽ bị ghi đè lần chạy sau. Muốn đổi câu chữ thì sửa trong `docs/` rồi chạy lại.

### Backend trả lỗi theo đúng hình dạng này

```jsonc
{
  "code": "E-AU-01",
  "message": "Thông tin đăng nhập hoặc mật khẩu không chính xác. Vui lòng kiểm tra lại.",
  "field": "password"   // tùy chọn — ô nhập cần bôi đỏ trên giao diện
}
```

`message` gửi kèm để tiện gỡ lỗi và xem log. **Giao diện KHÔNG dùng trường này** — giao diện tra câu chữ từ danh mục theo `code`:

```ts
import { errorMessage } from '@/api/errors';
setError(errorMessage(res.code));
```

Lý do: giao diện còn có lỗi tự kiểm tại chỗ, chưa gửi lên server bao giờ (ví dụ `FC.AUTH.DNH.NL.01` chặn khi để trống ô). Dùng chung một danh mục thì cả hai loại lỗi xử lý giống nhau, không phải chia hai đường.

### Mã lỗi tầng hệ thống — ngoài danh mục đặc tả

Tài liệu chỉ định nghĩa mã cho những nhánh lỗi đã được phân tích. Nó không có mã chung cho
"đầu vào không hợp lệ" hay "lỗi hệ thống", và cũng không nên có.

Vì vậy backend dùng tiền tố riêng `E-SYS-*` (`be/core-service/src/common/system-errors.ts`,
viết tay) cho những lỗi chưa gắn mã nghiệp vụ. **Tuyệt đối không chiếm dụng một mã nghiệp vụ
đang mang nghĩa khác** — ví dụ `E-LM-01` là "trùng mã danh mục", không phải "đầu vào sai".

Thấy `E-SYS-*` trong log nghĩa là có nhánh lỗi chưa gắn mã. Cách xử lý đúng: bổ sung mã vào
FC tương ứng rồi ném `AppException` với mã đó, chứ không để rơi vào mã hệ thống.

### Mã trạng thái HTTP

| Tình huống | Mã |
|---|---|
| Dữ liệu đầu vào sai, vi phạm ràng buộc | `400` |
| Chưa đăng nhập hoặc phiên hết hiệu lực | `401` |
| Đã đăng nhập nhưng không đủ quyền | `403` |
| Không tìm thấy đối tượng | `404` |
| Trùng lặp, xung đột trạng thái | `409` |
| Lỗi hệ thống hoặc dịch vụ phụ thuộc | `500` |

---

## 3. Ranh giới giữa hai bên

| Thư mục | Ai sửa |
|---|---|
| `be/` | Claude Code |
| `fe/src/api/` | Claude Code — kiểu dữ liệu sinh từ OpenAPI, hook gọi API, danh mục lỗi |
| `fe/src/pages/`, `fe/src/components/`, `fe/src/styles/` | Antigravity |
| `docs/` | **Không ai sửa khi đang viết code** |

Giao diện lấy kiểu dữ liệu từ `fe/src/api`. Dùng sai tên trường hoặc sai kiểu thì TypeScript báo lỗi ngay — đó là cách hai bên giữ đúng hợp đồng, không cần rà soát tay.

---

## 4. Cấu trúc thư mục

### Backend — `be/core-service/`

```
prisma/schema.prisma  sinh từ CSDL thật bằng `npm run prisma:pull` — KHÔNG sửa tay
src/
├── common/           errors.ts (sinh tự động), system-errors.ts, AppException, bộ lọc ngoại lệ
├── prisma/           PrismaService
├── auth/             FC.AUTH.DNH · DMK · CPT · QLT
├── academic/         FC.LMSC.DMH — học kỳ, khoa viện, môn học
├── classes/          FC.LMSC.MLH · GDS — lớp học phần, ghi danh
├── topics/           FC.LMSC.DMC — danh mục chương
├── outcomes/         FC.LMSC.CDR — chuẩn đầu ra, đề cương
├── materials/        FC.LMSC.TLH — kho tài liệu
├── workspace/        FC.LMSC.KGL — dashboard, không gian lớp
└── config/           FC.LMSC.CHH — cấu hình AI, hạn mức, giám sát
```

Mỗi module theo chuẩn NestJS: `*.module.ts`, `*.controller.ts`, `*.service.ts`, `dto/`.

**Mỗi controller mở đầu bằng chú thích mã chức năng** để tra ngược được:

```ts
/** FC.AUTH.DNH — Đăng nhập, đăng xuất và điều hướng phân quyền */
@Controller('auth')
export class AuthController {}
```

### Giao diện — `fe/`

```
src/
├── api/              Claude Code sở hữu: kiểu dữ liệu, hook, errors.ts
├── components/       Thành phần dùng lại
├── pages/
│   ├── auth/         SCR-01
│   ├── admin/        SCR-AD-01 · AD-02 · AD-03
│   ├── instructor/
│   └── student/      SCR-02 · SCR-03
└── styles/
```

**Mỗi màn hình mở đầu bằng chú thích mã màn** khớp wireframe:

```tsx
/** SCR-01 — Màn hình Đăng nhập (FC.AUTH.DNH) */
export default function LoginPage() {}
```

---

## 5. Đặt tên

| Loại | Quy ước | Ví dụ |
|---|---|---|
| Thư mục | chữ thường, gạch ngang | `course-materials/` |
| File TypeScript backend | gạch ngang, hậu tố theo vai trò | `auth.controller.ts` |
| Thành phần React | PascalCase | `LoginForm.tsx` |
| Biến, hàm | camelCase | `getCurrentUser` |
| Hằng số | CHỮ_HOA_GẠCH_DƯỚI | `MAX_UPLOAD_MB` |
| Bảng và cột CSDL | snake_case số nhiều | `course_materials.storage_key` |

Tên bảng và cột **lấy đúng từ file `.sql`**, không đổi sang dạng khác.

---

## 6. Thông điệp commit

```
<loại>(<phân hệ>): <mô tả ngắn>
```

Loại: `feat` · `fix` · `refactor` · `test` · `docs` · `chore`
Phân hệ: `auth` · `lmsc` · `qltn` · `cbtl` · `lpht` · `tgar` · `infra` · `fe`

```
feat(auth): FC.AUTH.DNH đăng nhập JWT và điều hướng theo vai trò
fix(lmsc): chặn trùng mã lớp trong cùng học kỳ theo E-LM-04
```

Nhắc mã chức năng trong mô tả khi commit gắn với một `FC.*` cụ thể.

---

## 7. Những điều KHÔNG được làm

- **Tự nghĩ câu thông báo lỗi.** Tài liệu đã ghi nguyên văn tiếng Việt từng câu.
- **Tự đặt con số nghiệp vụ** — thời hạn, ngưỡng, giới hạn, sĩ số. Mọi con số đều có trong tài liệu, kèm quy tắc giải thích.
- **Sửa file có dòng `TỆP SINH TỰ ĐỘNG`.**
- **Sửa `docs/` trong lúc viết code.** Thấy tài liệu sai hoặc thiếu thì báo lại, đừng tự sửa — tài liệu có quy trình duyệt riêng.
- **Đụng vào vùng của bên kia** theo bảng ở Mục 3.
- **Khóa tài khoản khi đăng nhập sai nhiều lần.** `BR-05` của `MD.AUTH` cấm việc này, có nêu lý do.
- **Commit secret.** Giá trị thật nằm trong `.env`, file này đã bị `.gitignore` chặn. Chỉ commit `.env.example`.
