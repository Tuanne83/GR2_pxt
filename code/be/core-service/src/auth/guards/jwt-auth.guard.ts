import { CanActivate, ExecutionContext, HttpStatus, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { AppException } from '../../common/app.exception';
import { AuthenticatedUser, JwtPayload } from '../auth.types';
import { ALLOW_PASSWORD_CHANGE_SESSION } from '../decorators/allow-password-change-session.decorator';
import { IS_PUBLIC } from '../decorators/public.decorator';
import { SessionService } from '../session.service';

/**
 * Chặn mọi yêu cầu không có phiên hợp lệ.
 *
 * Hai lớp kiểm tra, cả hai đều cần:
 *  1. Mã phiên (JWT) đúng chữ ký và còn trong hạn.
 *  2. Bản ghi phiên trong CSDL chưa bị thu hồi — đây là lớp làm cho việc thu hồi
 *     có hiệu lực TỨC THÌ (`BR-06`, `BR-10` của `MD.AUTH`). Bỏ lớp này thì tài
 *     khoản bị khóa vẫn dùng được tới khi mã phiên tự hết hạn.
 *
 * Phiên tạm `password_change_only` chỉ đi qua được điểm cuối có gắn
 * `@AllowPasswordChangeSession()`; chỗ khác trả `E-AU-08` theo `TD.01`.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly sessions: SessionService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (isPublic) return true;

    const req = ctx.switchToHttp().getRequest<Request & { user?: AuthenticatedUser }>();
    const token = extractBearer(req.header('authorization'));
    if (!token) {
      throw new AppException('E-AU-02', HttpStatus.UNAUTHORIZED);
    }

    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(token);
    } catch {
      throw new AppException('E-AU-02', HttpStatus.UNAUTHORIZED);
    }

    const session = await this.sessions.validate(payload.jti, token);
    if (!session) {
      throw new AppException('E-AU-02', HttpStatus.UNAUTHORIZED);
    }

    if (payload.scope === 'password_change_only') {
      const allowed = this.reflector.getAllAndOverride<boolean>(ALLOW_PASSWORD_CHANGE_SESSION, [
        ctx.getHandler(),
        ctx.getClass(),
      ]);
      if (!allowed) {
        throw new AppException('E-AU-08', HttpStatus.FORBIDDEN);
      }
    }

    req.user = {
      userId: session.userId,
      sessionId: payload.jti,
      role: payload.role,
      scope: payload.scope,
    };
    return true;
  }
}

function extractBearer(header: string | undefined): string | null {
  if (!header) return null;
  const [scheme, value] = header.split(' ');
  return scheme?.toLowerCase() === 'bearer' && value ? value : null;
}
