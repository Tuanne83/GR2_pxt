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
 * Ví dụ:
 *   throw new AppException('E-AU-01', HttpStatus.UNAUTHORIZED, 'password');
 */
export class AppException extends HttpException {
  constructor(
    readonly code: AppErrorCode,
    status: HttpStatus = HttpStatus.BAD_REQUEST,
    readonly field?: string,
  ) {
    super({ code, message: errorMessage(code), field }, status);
  }

  /** Phân hệ sở hữu mã lỗi — dùng khi ghi log. */
  get module(): string {
    return APP_ERRORS[this.code].module;
  }
}
