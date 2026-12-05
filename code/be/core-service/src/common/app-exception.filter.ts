import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';
import { isAppErrorCode } from './errors';
import { isProtocolCode } from './protocol-codes';
import { SYSTEM_ERRORS } from './system-errors';

/** Hình dạng thân phản hồi lỗi — giao diện dựa vào đúng 3 trường này. */
export interface ErrorBody {
  /** Mã lỗi theo đặc tả, vd `E-AU-01`. Giao diện tra câu chữ từ mã này. */
  code: string;
  /** Câu thông báo kèm theo để tiện đọc log. Giao diện KHÔNG hiển thị trường này. */
  message: string;
  /** Ô nhập cần bôi đỏ, nếu lỗi gắn với một ô cụ thể. */
  field?: string;
}

/**
 * Chuẩn hóa MỌI lỗi thoát ra khỏi controller về cùng một hình dạng.
 *
 * Ba nguồn lỗi, một hình dạng ra:
 *  - `AppException` — đã mang mã đặc tả, trả thẳng.
 *  - Lỗi HTTP chưa gắn mã (ValidationPipe, 404 định tuyến, guard mặc định) — trả mã
 *    hệ thống `E-SYS-*` và GHI CẢNH BÁO, vì đúng ra mỗi nhánh lỗi nghiệp vụ phải
 *    có mã riêng trong FC. Cảnh báo này là dấu hiệu còn chỗ chưa gắn mã.
 *  - Lỗi ngoài dự kiến — ghi log đầy đủ, trả `E-SYS-500` mà không lộ chi tiết nội bộ.
 */
@Catch()
export class AppExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(AppExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const payload = exception.getResponse();

      if (typeof payload === 'object' && payload !== null && 'code' in payload) {
        const body = payload as ErrorBody;
        if (isAppErrorCode(body.code)) {
          res.status(status).json(stripUndefined(body));
          return;
        }
        // Mã giao thức (`protocol-codes.ts`) mang dữ liệu NGOÀI khung 3 trường
        // của `ErrorBody` (vd `recommendedHoursPerWeek`, `jobId`) — trả
        // NGUYÊN VẸN thân, không qua `stripUndefined` (nó sẽ cắt mất các
        // trường đó vì không biết tới chúng).
        if (isProtocolCode(body.code)) {
          res.status(status).json(payload);
          return;
        }
      }

      this.logger.warn(
        `HTTP ${status} chưa gắn mã đặc tả — cần bổ sung mã trong FC tương ứng: ` +
          JSON.stringify(payload),
      );
      res.status(status).json(systemError(status));
      return;
    }

    this.logger.error('Lỗi ngoài dự kiến', exception instanceof Error ? exception.stack : exception);
    res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(systemError(HttpStatus.INTERNAL_SERVER_ERROR));
  }
}

function stripUndefined(body: ErrorBody): ErrorBody {
  return body.field === undefined ? { code: body.code, message: body.message } : body;
}

function systemError(status: number): ErrorBody {
  const entry = SYSTEM_ERRORS[status] ?? SYSTEM_ERRORS[HttpStatus.INTERNAL_SERVER_ERROR];
  return { code: entry.code, message: entry.message };
}
