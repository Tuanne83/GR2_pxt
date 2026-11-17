import { CanActivate, ExecutionContext, HttpStatus, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { user_role } from '@prisma/client';
import { Request } from 'express';
import { AppException } from '../../common/app.exception';
import { AuthenticatedUser } from '../auth.types';
import { REQUIRED_ROLES } from '../decorators/roles.decorator';

/**
 * Chặn truy cập trái vai trò — `FC.AUTH.DNH.NL.04`, mã `E-AU-08`.
 *
 * Đây là lớp chặn ở phía máy chủ. Giao diện cũng ẩn các mục không thuộc vai trò,
 * nhưng người dùng gõ thẳng đường dẫn thì chỉ lớp này chặn được.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<user_role[]>(REQUIRED_ROLES, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (!required || required.length === 0) return true;

    const req = ctx.switchToHttp().getRequest<Request & { user?: AuthenticatedUser }>();
    if (!req.user || !required.includes(req.user.role)) {
      throw new AppException('E-AU-08', HttpStatus.FORBIDDEN);
    }
    return true;
  }
}
