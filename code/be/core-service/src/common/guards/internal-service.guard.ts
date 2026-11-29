import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Request } from 'express';

/**
 * Chặn mọi yêu cầu không mang đúng mã nội bộ — dùng cho điểm cuối gọi
 * GIỮA CÁC DỊCH VỤ (service-to-service), không có người dùng đứng sau.
 *
 * KHÔNG dùng `JwtAuthGuard`: không có phiên đăng nhập nào ở phía dịch vụ AI
 * gọi sang. Route dùng guard này PHẢI đánh dấu thêm `@Public()` để
 * `JwtAuthGuard` (áp dụng toàn cục qua `APP_GUARD`) bỏ qua, rồi guard này mới
 * là lớp kiểm duy nhất.
 *
 * So khớp bằng hằng số thời gian cố định (`timingSafeEqual` qua so sánh độ
 * dài trước) là thừa ở quy mô nội bộ giữa các container cùng mạng Docker —
 * không phơi ra Internet, không cần chống timing attack.
 */
@Injectable()
export class InternalServiceGuard implements CanActivate {
  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest<Request>();
    const token = req.header('x-internal-token');
    const expected = process.env.INTERNAL_SERVICE_TOKEN;

    if (!expected) {
      // Thiếu cấu hình ở MÁY CHỦ là lỗi vận hành, không phải lỗi của bên gọi —
      // chặn hẳn thay vì âm thầm cho qua, để không ai triển khai mà quên đặt.
      throw new UnauthorizedException('INTERNAL_SERVICE_TOKEN chưa được cấu hình ở core-service');
    }
    if (!token || token !== expected) {
      throw new UnauthorizedException('Thiếu hoặc sai mã xác thực nội bộ (x-internal-token)');
    }
    return true;
  }
}
