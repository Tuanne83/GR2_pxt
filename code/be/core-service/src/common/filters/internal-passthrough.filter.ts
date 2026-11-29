import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from '@nestjs/common';
import { Response } from 'express';

/**
 * Trả nguyên văn thân lỗi cho các điểm cuối NỘI BỘ (`/internal/*`).
 *
 * `AppExceptionFilter` toàn cục generic hóa mọi lỗi không mang mã `E-{MODULE}-{NN}`
 * đã đăng ký thành `E-SYS-*` — đúng cho người dùng cuối (chỉ nên thấy mã đặc tả
 * đã tra được câu chữ), nhưng SAI cho dịch vụ gọi lẫn nhau: `ai-quiz-service`
 * cần đọc đúng `code: "ALREADY_PROCESSED"`/`"NOT_PROCESSING"` và `currentStatus`
 * để quyết định có retry hay không — generic hóa làm mất hết thông tin đó.
 *
 * Đăng ký qua `@UseFilters()` ở CONTROLLER nội bộ, không phải global: filter cục
 * bộ luôn được NestJS ưu tiên hơn `app.useGlobalFilters()`, nên route nào gắn
 * decorator này thoát khỏi pipeline generic hóa, route khác không bị ảnh hưởng.
 */
@Catch(HttpException)
export class InternalPassthroughFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();
    res.status(exception.getStatus()).json(exception.getResponse());
  }
}
