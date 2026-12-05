/**
 * Mã tín hiệu giao thức liên dịch vụ — KHÔNG phải mã lỗi nghiệp vụ theo FC.
 *
 * `errors.ts` là tệp sinh tự động từ `docs/{feature}/srs/fc/FC.*.md` — mỗi mã
 * trong đó có nguồn SRS thật, và `AppExceptionFilter` cố ý CHẶN mọi mã lạ
 * không nằm trong đó (để bắt lỗi nghiệp vụ quên gắn mã, xem chú thích của
 * filter). Bốn mã dưới đây KHÔNG thuộc diện đó: chúng mang dữ liệu máy đọc
 * (`recommendedHoursPerWeek`, `jobId`) cho một bước mà `MD.LTHT` chỉ tả bằng
 * prose (AC.03 cảnh báo khả thi, NL.05 đồng bộ màn chờ, cổng chặn do thiếu
 * dữ liệu lớp) — không gán mã `E-LP-*` riêng. Liệt kê tường minh ở đây để
 * filter phân biệt được "mã giao thức có chủ đích" với "lỗi nghiệp vụ quên
 * gắn mã" — hai thứ filter vốn phải xử lý khác nhau.
 *
 * Nguồn gọi: `src/path/path.service.ts`.
 */
export const PROTOCOL_CODES = new Set([
  /** `BR-02` của `MD.LTHT` — quỹ giờ dưới mức tối thiểu, kèm `recommendedHoursPerWeek`. */
  'LP_INFEASIBLE',
  /** `BR-04`/`NL.05` của `MD.LTHT` — đã có tác vụ đang chạy, kèm `jobId` để đồng bộ màn chờ. */
  'LP_JOB_RUNNING',
  /** Lớp chưa khai chương/chủ đề — không có gì để chia theo tuần. */
  'NO_TOPIC',
  /** Lớp chưa có học liệu *Đang dùng* nào — `NL.07` của `FC.LTHT.TMT`. */
  'NO_MATERIAL',
]);

export function isProtocolCode(code: string): boolean {
  return PROTOCOL_CODES.has(code);
}
