import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Nhánh lỗi mà tài liệu CHƯA cấp mã nghiệp vụ.
 *
 * Cố ý KHÔNG dùng `AppException`: ném ra đây sẽ rơi vào nhánh "chưa gắn mã đặc
 * tả" của `AppExceptionFilter`, trả mã `E-SYS-*` và ghi CẢNH BÁO vào log. Cảnh
 * báo đó chính là thứ nhắc bổ sung mã vào FC — chiếm dụng một mã nghiệp vụ
 * đang mang nghĩa khác sẽ che mất việc còn thiếu (xem CONVENTIONS.md Mục 2).
 *
 * Dùng chung cho mọi phân hệ, nên đặt ở `common/` thay vì để riêng trong từng
 * service: cùng một tình huống phải trả cùng một mã ở mọi nơi.
 */
export class PreconditionFailure extends HttpException {
  constructor(message: string, status: HttpStatus = HttpStatus.CONFLICT) {
    super(message, status);
  }
}
