# Core LMS

Dịch vụ cốt lõi: xác thực, học vụ, lớp học phần, danh mục chương, chuẩn đầu ra, kho tài liệu,
không gian lớp và cấu hình AI. Tương ứng hai phân hệ `AUTH` và `LMSC` trong tài liệu, cộng
**cổng vào** phân hệ `TGAR` (xác thực + kiểm quyền rồi chuyển tiếp sang `ai-tutor-service`,
xem `src/tutor/`).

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
| `npm run test:smoke` | `FC.AUTH.DNH` + `FC.AUTH.DMK` qua HTTP — cần dịch vụ đang chạy; tự dựng lại dữ liệu mẫu |
| `npm run test:smoke:admin` | `FC.AUTH.QLT` + `FC.AUTH.CPT` — cùng điều kiện trên |
| `npm run test:smoke:catalog` | `FC.LMSC.DMH` — danh mục Khoa/Viện, Học kỳ, Môn học gốc |
| `npm run test:smoke:classes` | `FC.LMSC.MLH` — mở lớp học phần, phân công và bàn giao giảng viên |
| `npm run test:smoke:topics` | `FC.LMSC.DMC` — danh mục chương môn học |
| `npm run test:smoke:config` | `FC.LMSC.CHH` — công tắc AI, hạn mức, giám sát 9 nút dịch vụ |
| `npm run test:smoke:materials` | `FC.LMSC.TLH` — kho tài liệu; tự dựng cả tệp PDF/TXT mẫu |
| `npm run test:smoke:workspace` | `FC.LMSC.KGL` — Dashboard, không gian lớp, thông báo nội bộ |
| `npm run test:smoke:outcomes` | `FC.LMSC.CDR` — chuẩn đầu ra môn học (phần nhập tay) |
| `npm run test:smoke:tutor` | `FC.TGAR.HDS` phần Core đảm nhiệm — ba cửa chặn trước khi cho hỏi; cần cả `ai-tutor-service` ở cổng 3101 |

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

### FC.AUTH.DMK — Kích hoạt tài khoản lần đầu và đổi mật khẩu cá nhân

| Điểm cuối | Việc |
|---|---|
| `POST /api/auth/activate` | Kích hoạt lần đầu bằng phiên tạm. Không cần nhập lại mật khẩu khởi tạo |
| `PATCH /api/auth/password` | Tự đổi mật khẩu định kỳ. Cần phiên đầy đủ và mật khẩu hiện tại |

Hai luồng khác nhau ở chỗ xử lý phiên:

- **Kích hoạt lần đầu** nâng phiên tạm thành phiên chính thức. Mã phiên làm việc (`jti`) giữ
  nguyên nên vẫn là một phiên, nhưng **mã thông hành được ký lại** vì phạm vi quyền nằm trong
  chuỗi đã ký, không sửa tại chỗ được. Giao diện phải thay mã cũ bằng `accessToken` trả về; mã
  cũ mất hiệu lực ngay. Thời điểm hết hạn không được gia hạn thêm — đổi mật khẩu không phải lý
  do để phiên sống dài hơn.
- **Đổi định kỳ** giữ nguyên cả mã phiên lẫn mã thông hành trên thiết bị hiện tại, chỉ ngắt các
  thiết bị khác (`BR-10`). Phản hồi không có `accessToken`.

Đổi mật khẩu và ghi nhật ký kiểm toán nằm trong **một giao dịch nguyên tử** (`CB.04`). Việc thu
hồi phiên thiết bị khác để ngoài giao dịch có chủ đích: thu hồi lỗi thì việc đổi mật khẩu vẫn
phải đứng và thử lại được.

Phiên làm việc là JWT mang `jti` trùng khóa chính bản ghi `user_sessions`. Mỗi yêu cầu đều tra
bản ghi đó, nên thu hồi phiên có hiệu lực **ngay** — đúng `BR-06` và `BR-10`. JWT đứng một mình
không làm được việc này.

Hai guard đăng ký ở mức ứng dụng, **mặc định mọi điểm cuối đều phải đăng nhập**; muốn mở thì gắn
`@Public()`. Giới hạn vai trò bằng `@Roles('admin')` — vi phạm trả `E-AU-08`.

Tài khoản *Chờ kích hoạt* còn trong hạn 30 ngày nhận phiên tạm `password_change_only`, chỉ đi qua
được điểm cuối có gắn `@AllowPasswordChangeSession()`.

### FC.AUTH.CPT — Cấp phát tài khoản người dùng

| Điểm cuối | Việc |
|---|---|
| `POST /api/admin/accounts` | Cấp phát tài khoản đơn lẻ |
| `GET /api/admin/accounts/departments` | Danh mục Khoa / Viện cho hộp chọn của biểu mẫu |

- **Tài khoản mới LUÔN ở trạng thái *Chờ kích hoạt*** kèm hạn 30 ngày và cờ bắt buộc đổi mật
  khẩu. Không có đường nào tạo ra một tài khoản dùng được ngay mà chưa qua đổi mật khẩu
  (`BR.CPT.02`), nên lần đăng nhập đầu tiên luôn rơi vào luồng `FC.AUTH.DMK`.
- **Mã định danh và Email đối chiếu không phân biệt hoa thường.** Lúc đăng nhập cũng so sánh
  như vậy, nên để lọt `GV001` và `gv001` là tạo ra hai tài khoản mà người dùng tưởng là một.
- **Ràng buộc duy nhất của CSDL là chốt chặn cuối.** Hai Quản trị viên cùng tạo một mã trong
  tích tắc thì phép kiểm trước đó không bắt được; lỗi `P2002` của Prisma được quy về đúng
  `E-AU-05` thay vì để lọt ra mã hệ thống.
- **Nhập danh sách hàng loạt từ Excel/CSV (`TD.01`) không thuộc phạm vi GR2** — xem
  `docs/_shared/sprint-roadmap2.md` Mục 0. Vì vậy `E-AU-06` tạm chưa có nơi dùng.
- Danh mục Khoa/Viện hiện để dưới `admin/accounts` vì chỉ biểu mẫu tài khoản cần tới. Khi
  `FC.LMSC.DMH` làm xong thì danh mục có chủ riêng.

### FC.AUTH.QLT — Tra cứu, đặt lại mật khẩu và khóa/mở khóa tài khoản

Màn hình `SCR-AD-01`, chỉ Quản trị viên. `@Roles(admin)` đặt ở mức lớp controller nên áp cho mọi
điểm cuối bên dưới — thêm điểm cuối mới là đã được bảo vệ, không phải nhớ gắn lại từng chỗ.

| Điểm cuối | Việc |
|---|---|
| `GET /api/admin/accounts` | Tra cứu danh sách kèm thẻ thống kê: tìm theo Họ tên / Mã định danh / Email, lọc theo Vai trò, Khoa-Viện, Trạng thái, phân trang 20 dòng |
| `GET /api/admin/accounts/temp-password` | Sinh chuỗi 12 ký tự cho hộp thoại đặt lại. Không gán cho ai, nên bấm *Sinh lại* bao nhiêu lần cũng không để lại dấu vết |
| `POST /api/admin/accounts/:id/reset-password` | Đặt lại mật khẩu tạm, đưa tài khoản về *Chờ kích hoạt* kèm hạn 30 ngày mới |
| `POST /api/admin/accounts/:id/lock` | Khóa tài khoản, ngắt mọi phiên đang mở |
| `POST /api/admin/accounts/:id/unlock` | Mở khóa |
| `PATCH /api/admin/accounts/:id` | Sửa Họ và tên hoặc Khoa / Viện |

Vài quyết định đáng nêu:

- **Chuỗi mật khẩu tạm do giao diện gửi lên, máy chủ không tự sinh lúc xác nhận.** Hộp thoại đã
  nhận chuỗi từ `GET .../temp-password` và cho phép sửa tay, nên bên đang hiển thị thì bên đó
  gửi. Máy chủ tự sinh lại ở bước xác nhận sẽ cho ra chuỗi **khác** chuỗi Quản trị viên vừa sao
  chép đi bàn giao. Phản hồi của điểm cuối đặt lại cũng không echo mật khẩu về.
- **Đặt lại mật khẩu xóa luôn mốc `password_changed_at`.** Mật khẩu cá nhân cũ không còn, nên
  không được để lại dấu "đã từng tự đặt mật khẩu" — `TD.02` đọc đúng mốc này để quyết định mở
  khóa thì trả về *Đang hoạt động* hay *Chờ kích hoạt*.
- **Thẻ thống kê đếm toàn hệ thống, không đổi theo bộ lọc.** `CB.02` gọi nó là thống kê tổng
  quan; đổi theo bộ lọc thì mất ý nghĩa đó.
- **`E-AU-07` mang chỗ trống `{K}`** (số lớp học phần đang mở) nên `AppException` nhận thêm tham
  số điền chỗ trống. Đây không phải đường để nơi gọi tự viết câu chữ: thiếu tham số thì câu giữ
  nguyên `{K}` thay vì im lặng trả câu khác.
- **Thao tác đổi dữ liệu + ghi nhật ký kiểm toán nằm trong một giao dịch nguyên tử**, việc thu
  hồi phiên để ngoài — cùng khuôn với `FC.AUTH.DMK` và cùng lý do.

### Phân hệ LMSC — xương sống học vụ

Sáu chức năng, tất cả nằm trong `src/academic/` (trừ `CHH` ở `src/admin/`):

| Mã | Việc | Điểm cuối chính |
|---|---|---|
| `FC.LMSC.DMH` | Danh mục Khoa/Viện, Học kỳ, Môn học gốc | `/api/academic/{departments,semesters,courses}` |
| `FC.LMSC.MLH` | Mở lớp học phần, phân công và bàn giao giảng viên | `/api/academic/classes`, `/api/academic/instructors` |
| `FC.LMSC.DMC` | Danh mục chương môn học | `/api/academic/courses/{id}/topics` |
| `FC.LMSC.TLH` | Kho tài liệu học phần | `/api/academic/classes/{id}/materials`, `/api/academic/materials/{id}` |
| `FC.LMSC.KGL` | Dashboard `SCR-02`, Không gian lớp `SCR-03`, thông báo nội bộ | `/api/workspace/*`, `/api/notifications/*` |
| `FC.LMSC.CDR` | Chuẩn đầu ra môn học — **chỉ phần nhập tay** | `/api/academic/courses/{id}/outcomes`, `/api/academic/outcomes/{id}` |
| `FC.LMSC.CHH` | Công tắc AI, hạn mức, giám sát hạ tầng | `/api/admin/config` |

Bốn quyết định đáng nêu:

__Quyền trong lớp hẹp hơn mọi vai trò đơn lẻ.__ `BR.TLH.01` và `BR.KGL.01` đòi *giảng viên phụ trách
chính lớp đó* VÀ *lớp còn Đang hoạt động* — không diễn tả được bằng `@Roles`. Luật này sống ở đúng
một chỗ, `ClassAccessService`; luật cấp môn (`BR.DMC.01`, `BR.CDR.01`) ở `CourseAccessService`. Đây
là loại luật mà một bản sao bị bỏ quên sẽ thành lỗ phân quyền im lặng, nên không nhân bản.

__Công tắc AI là phép giao ba tầng.__ Cờ toàn trường, phạm vi lớp áp dụng, cờ cấp lớp — tắt ở bất kỳ
tầng nào là tắt (`BR.KGL.02`). Chỉ `SystemSettingsService` tính được; giao diện dùng kết quả trả về
chứ không tự suy. Dịch vụ này **không nhớ đệm**: `FC.LMSC.CHH.CB.07` buộc thay đổi cấu hình có hiệu
lực ngay mà không khởi động lại.

__Không có xóa cứng tài liệu.__ Gỡ là chuyển trạng thái, thay phiên bản là tạo bản ghi mới trỏ về
bản cũ (`BR.TLH.03`). Câu hỏi trắc nghiệm, chặng lộ trình và trích dẫn Trợ giảng đã lưu số trang và
đoạn trích — xóa tệp đi là làm hỏng dữ liệu của ba phân hệ khác.

__Tệp đi qua dịch vụ, không qua đường dẫn có chữ ký tạm.__ Đường dẫn ký sẵn một khi phát ra là dùng
được bất kể người giữ còn là thành viên lớp hay không, trong khi `BR.TLH.01` buộc kiểm tư cách ở MỖI
lần xem. Đổi lại là tốn băng thông của Core — chấp nhận được với cỡ tệp và số người dùng ở phạm vi
này.

### Điều cố ý CHƯA làm trong phân hệ LMSC

| Việc | Vì sao |
|---|---|
| Gửi tệp sang lập chỉ mục kho tri thức Trợ giảng (`TLH.CB.06`) | Thuộc `FC.TGAR.KTT`. Hiện chỉ trả cờ dẫn xuất `indexingStatus` cho biết tệp **hợp lệ** để lập chỉ mục — KHÔNG phải "đã lập chỉ mục xong" |
| Ba con số ảnh hưởng khi gỡ tài liệu (`TLH.TD.04`) | Nằm ở CSDL của `gr2_tgar`, `gr2_ltht`, `gr2_qltn`. Mỗi dịch vụ một CSDL nên Core không đọc được — trả `null` kèm ghi chú, **không trả `0`** vì số 0 sẽ bị đọc thành "không ảnh hưởng gì" |
| Tải đề cương lên và bóc tách chuẩn đầu ra bằng AI (`CDR.CB.03`–`CB.08`) | Cần `ai-core`, chạy trong `ai-quiz-service`. Nhập tay là đường lùi khi AI bóc tách sai nên làm trước là đúng thứ tự |
| Sinh viên xem lớp **đã rút** ở chế độ chỉ đọc (`KGL.TD.01`) | Hiện ghi danh `withdrawn` bị coi là người ngoài lớp ở cả Dashboard lẫn không gian lớp. Làm nửa vời sẽ sinh thẻ lớp bấm vào thì báo `E-LM-07` — cần chốt lại nghiệp vụ trước |
| Quản lý danh sách sinh viên trong lớp | `FC.LMSC.GDS` ngoài phạm vi GR2. Nhưng **dữ liệu ghi danh thì có** trong dữ liệu mẫu, vì mọi màn phía sinh viên đều hỏi "sinh viên này thuộc lớp nào" |

Thêm hai chỗ tài liệu lệch, đã đi theo tài liệu nhưng nêu ra để sửa FC:

- `E-LM-12` được `CDR.NL.05` chỉ định cho chuẩn đầu ra, nhưng câu thông báo trong `MD.LMSC` chỉ nói
  *"...không thể sửa danh mục chương"*. Mã trả về theo đúng chỉ định; câu chữ cần mở rộng trong FC.
- `CDR.TD.01` không liệt kê ô *Mức Bloom* trong biểu mẫu thêm tay, nhưng `BR.CDR.03` đòi mỗi chuẩn
  mang đúng một mức. Vì `TD.06` cho chuẩn nhập tay có hiệu lực NGAY, đã chọn **bắt buộc** ô này —
  một chuẩn đã có hiệu lực mà thiếu mức Bloom thì `MD.QLTN` không đối chiếu được độ khó câu hỏi.

### Tài khoản mẫu

`npm run seed` dựng 7 tài khoản, mật khẩu chung `MatKhau@2026`:

| Mã định danh | Vai trò | Trạng thái | Dùng để thử |
|---|---|---|---|
| `ADMIN01` | Quản trị viên | Đang hoạt động | điều hướng tới `SCR-AD-01`, chặn tự khóa chính mình |
| `GV001` | Giảng viên | Đang hoạt động | điều hướng tới `SCR-02`; còn 1 lớp đang mở nên **không khóa được** (`E-AU-07`) |
| `GV002` | Giảng viên | Đang hoạt động | chỉ còn lớp đã kết thúc nên khóa được |
| `20210001` | Sinh viên | Đang hoạt động | điều hướng tới `SCR-02`, chặn truy cập trái vai trò |
| `20210002` | Sinh viên | Chờ kích hoạt, còn hạn | phiên tạm đổi mật khẩu lần đầu (`TD.01`) |
| `20210003` | Sinh viên | Chờ kích hoạt, quá hạn | `E-AU-02` |
| `20210004` | Sinh viên | Đã khóa | `E-AU-02`; mở khóa về *Chờ kích hoạt* vì chưa từng tự đặt mật khẩu |

Kèm theo là học kỳ `2025.1`, học phần `IT3080` và hai lớp `IT3080-01` (GV001, đang hoạt động) /
`IT3080-02` (GV002, đã kết thúc). Cần dữ liệu thật ở **cả hai** phía mới phân biệt được phép lọc
theo trạng thái lớp có đúng hay chỉ tình cờ đúng.

**Bốn sinh viên mẫu đều được ghi danh vào `IT3080-01`.** Màn hình quản lý danh sách sinh viên
(`FC.LMSC.GDS`) nằm ngoài phạm vi GR2, nhưng *dữ liệu* ghi danh thì bắt buộc phải có: mọi màn
phía sinh viên đều hỏi "sinh viên này thuộc lớp nào".

`npm run seed` còn **dọn các tài khoản phát sinh ngoài danh sách mẫu** cùng bản ghi phụ thuộc
của chúng. Không dọn thì chạy bộ kiểm thử lần thứ hai sẽ sai: thẻ thống kê lệch số, và chính
phép thử cấp phát báo trùng mã định danh. Đây là lệnh dựng dữ liệu cho máy phát triển, không
phải đường chạy của sản phẩm.

### Kiểm chứng

**574 phép thử HTTP**, 135 phép thử tầng API giao diện, 27 phép thử kết xuất giao diện,
57 phép thử hạ tầng, 18 phép thử đơn vị (TypeScript) và **106 phép thử của dịch vụ AI**
(Python — xem `be/ai-tutor-service/`):

| Bộ | Số phép thử | Phủ |
|---|---|---|
| `npm run test:smoke` | 44 | `FC.AUTH.DNH` + `FC.AUTH.DMK`, gồm các biên của `BR-04` (8 ký tự bị chặn, 9 được nhận, 65 bị chặn) |
| `npm run test:smoke:admin` | 86 | `FC.AUTH.QLT` + `FC.AUTH.CPT`, gồm cả hai nhánh của `E-AU-07`, cả hai nhánh trạng thái của `TD.02`, và nối tiếp cấp phát sang kích hoạt lần đầu |
| `npm run test:smoke:catalog` | 60 | `FC.LMSC.DMH`, gồm việc chuyển cờ học kỳ hiện hành và chặn xóa khi còn tham chiếu — **kể cả bảng con mà phép đếm từng bỏ sót** |
| `npm run test:smoke:classes` | 50 | `FC.LMSC.MLH`, gồm trùng mã lớp trong cùng kỳ (hợp lệ ở kỳ khác) và hạ sĩ số xuống dưới số đang học |
| `npm run test:smoke:topics` | 50 | `FC.LMSC.DMC`, gồm mô hình quyền hẹp hơn mọi vai trò đơn lẻ và việc dồn thứ tự sau khi xóa |
| `npm run test:smoke:config` | 45 | `FC.LMSC.CHH`, gồm `BR.CHH.03` — một ô sai biên thì **cả lượt** bị từ chối và ô đúng đi kèm KHÔNG được lưu lẻ |
| `npm run test:smoke:materials` | 78 | `FC.LMSC.TLH`, gồm `NL.04` (PDF bản quét thật, không có lớp văn bản), chuỗi phiên bản, tên tệp có dấu tiếng Việt, và việc giới hạn dung lượng lấy **động** từ cấu hình hệ thống |
| `npm run test:smoke:workspace` | 76 | `FC.LMSC.KGL`, gồm `BR.KGL.02` — tắt phân hệ AI ở cả ba tầng (toàn trường, phạm vi lớp, cờ cấp lớp) mà màn hình vẫn mở bình thường |
| `npm run test:smoke:outcomes` | 65 | `FC.LMSC.CDR` phần nhập tay, gồm trần 20 chuẩn và `NL.06` (chuẩn đã tham chiếu thì chỉ ẩn được) |
| `npm run test:smoke:tutor` | 13 | `FC.TGAR.HDS` cổng vào Core: `BR-01` (lớp mình không học thì chặn), `BR.CHH` (tắt công tắc là chặn ngay, bật lại là dùng được ngay theo `CB.07`), và `BR.HDS.01` (câu hỏi sai độ dài chặn **trước** khi trừ lượt) |
| `cd ../../fe && npm run test:api` | 135 | Hợp đồng giữa `fe/src/api` và backend, chạy **chính mã trình duyệt sẽ chạy** trên Node |
| `cd ../../fe && npm run test:ui` | 27 | Kết xuất khung Trợ giảng ảo bằng `react-dom/server` rồi kiểm các chuỗi nghiệp vụ thật sự ra màn: nhãn `Còn X/50 lượt`, huy hiệu chế độ, nút *Dừng phản hồi*, và ba khung thông báo `E-TR-02` / `E-TR-03` / `E-TR-05`. KHÔNG cần backend |
| `npm test` | 18 | hai guard; tính bất biến "mật khẩu tạm sinh ra **luôn** đạt `BR-04`" (lặp 300 lần, thứ mà phép thử HTTP chỉ chạm được một chuỗi mỗi lần); và hợp đồng bồi hoàn tệp khi ghi CSDL thất bại — không bắt được qua HTTP |
| `bash ../test-ai-services.sh` | 57 | Sáu đơn vị triển khai chạy được và sáu hàng đợi nối **đúng** dịch vụ, đo bằng chính RabbitMQ thay vì tìm dấu trong log (chạy từ thư mục `code/`) |
| `ai-tutor-service/test_store.py` | 28 | Hạn mức lượt hỏi trên CSDL **thật**: ngày hiệu lực `UTC+7`, hoàn trả đúng ô ngày gửi và chỉ một lần, và 5 yêu cầu song song ở sát trần thì **đúng 1** được nhận |
| `ai-tutor-service/test_qa_endpoint.py` | 43 | Ghép nối truy xuất ↔ sinh ↔ ghi nhận, cả ba kết cục (`E-TR-03` tầng 1, `E-TR-03` tầng 2, `E-TR-05`) và hình dạng sự kiện SSE |
| `ai-tutor-service/test_hds.py` | 28 (+7 khi `--live`) | Cổng đệm tầng 2 của `BR-04` (dấu hiệu từ chối bị cắt thành nhiều mảnh vẫn nhận ra, **không mảnh nào lọt ra màn hình**), phân loại sư phạm, bao bọc chống bẻ khóa. `--live` gọi mô hình thật: trả lời có trích trang, từ chối câu ngoài phạm vi, hủy giữa chừng |

Bộ `test:api` của giao diện bắt được loại lỗi mà bộ HTTP ở đây không thấy: ghép sai đường dẫn, đọc
sai tên trường trong phản hồi, và bảng mã của tên tệp. Nó đã bắt một lỗi thật — tên tệp tiếng Việt
bị bộ bóc `multipart` đọc theo `latin1` nên hỏng khi tải lên.

Nhật ký kiểm toán kiểm riêng bằng truy vấn CSDL (HTTP không thấy được): đủ bản ghi cho bảy loại
hành động, có `status_truoc` / `status_sau`, mã người thực hiện và cột `created_by` của tài khoản
vừa cấp, không lọt chuỗi mật khẩu nào.

### Điều chưa kiểm đầu-cuối

`E-AU-08` nay đã được kiểm qua HTTP: Sinh viên, Giảng viên và phiên tạm đều bị chặn khỏi
`GET /api/admin/accounts`.

Còn lại hai chỗ tài liệu **chưa cấp mã lỗi nghiệp vụ**, hiện trả mã hệ thống `E-SYS-409` kèm
cảnh báo trong log để nhắc bổ sung vào FC (xem `CONVENTIONS.md` Mục 2):

- bấm *Khóa* trên tài khoản đã khóa, hoặc bấm *Mở khóa* trên tài khoản không bị khóa — `TD.01`
  và `TD.02` chỉ mô tả chiều hợp lệ;
- gửi mã Khoa / Viện không tồn tại — gặp ở cả `FC.AUTH.QLT.TD.03` lẫn `FC.AUTH.CPT.CB.05`.

Giao diện vô hiệu hóa nút và đổ sẵn hộp chọn nên người dùng thường không gặp, nhưng gõ thẳng
lời gọi thì gặp.

`E-AU-06` (tệp danh sách sai định dạng) hiện **chưa có nơi dùng**: luồng nhập hàng loạt của
`FC.AUTH.CPT.TD.01` nằm ngoài phạm vi GR2. Mã vẫn giữ trong danh mục, sẽ dùng ở GR3.

`FC.AUTH.QLT.NL.02` chép câu thông báo riêng cho mật khẩu tạm (*"Mật khẩu tạm phải có độ dài từ
9 đến 64 ký tự..."*) khác câu `E-AU-03` trong `MD.AUTH`. Mã trả về lấy theo danh mục sinh từ
`MD.AUTH` — một mã một câu chữ. Nếu muốn hai câu khác nhau thì cần hai mã khác nhau trong FC.
