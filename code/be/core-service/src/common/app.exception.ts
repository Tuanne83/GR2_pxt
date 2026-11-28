import { HttpException, HttpStatus } from '@nestjs/common';
import { APP_ERRORS, AppErrorCode, errorMessage } from './errors';

/**
 * Ngoại lệ nghiệp vụ mang mã lỗi của đặc tả.
 *
 * Câu thông báo KHÔNG truyền vào từ bên gọi — nó được tra từ danh mục sinh tự
 * động `errors.ts`, nên mọi nơi ném cùng một mã sẽ trả cùng một câu chữ đúng
 * như tài liệu (xem CONVENTIONS.md Mục 2).
 *
 * `field` là tên ô nhập cần bôi đỏ trên giao diện, lấy theo Mục 7 của file FC.
 *
 * `params` điền các chỗ trống `{...}` mà CHÍNH tài liệu để sẵn trong câu thông
 * báo — hiện chỉ `E-AU-07` có `{K}` (số lớp học phần đang mở của giảng viên).
 * Đây không phải đường để bên gọi tự viết câu chữ: thiếu `params` thì câu vẫn
 * giữ nguyên `{K}` thay vì im lặng trả câu khác.
 *
 * Ví dụ:
 *   throw new AppException('E-AU-01', HttpStatus.UNAUTHORIZED, 'password');
 *   throw new AppException('E-AU-07', HttpStatus.FORBIDDEN, undefined, { K: 3 });
 */
export class AppException extends HttpException {
  constructor(
    readonly code: AppErrorCode,
    status: HttpStatus = HttpStatus.BAD_REQUEST,
    readonly field?: string,
    params?: Record<string, string | number>,
  ) {
    super({ code, message: fillPlaceholders(errorMessage(code), params), field }, status);
  }

  /** Phân hệ sở hữu mã lỗi — dùng khi ghi log. */
  get module(): string {
    return APP_ERRORS[this.code].module;
  }
}

function fillPlaceholders(
  message: string,
  params?: Record<string, string | number>,
): string {
  if (!params) return message;
  return Object.entries(params).reduce(
    (text, [key, value]) => text.split(`{${key}}`).join(String(value)),
    message,
  );
}
