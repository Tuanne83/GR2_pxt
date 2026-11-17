import { ExecutionContext, createParamDecorator } from '@nestjs/common';
import { Request } from 'express';
import { AuthenticatedUser } from '../auth.types';

/** Lấy người dùng của phiên hiện tại, do `JwtAuthGuard` gắn vào request. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedUser => {
    const req = ctx.switchToHttp().getRequest<Request & { user?: AuthenticatedUser }>();
    if (!req.user) {
      // Chỉ xảy ra khi quên bật guard — lỗi lập trình, không phải lỗi nghiệp vụ.
      throw new Error('CurrentUser dùng trên điểm cuối chưa qua JwtAuthGuard');
    }
    return req.user;
  },
);
