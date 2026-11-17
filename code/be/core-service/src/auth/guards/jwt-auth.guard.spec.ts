import { HttpStatus } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { AppException } from '../../common/app.exception';
import { JwtPayload } from '../auth.types';
import { SessionService } from '../session.service';
import { ALLOW_PASSWORD_CHANGE_SESSION } from '../decorators/allow-password-change-session.decorator';
import { IS_PUBLIC } from '../decorators/public.decorator';
import { JwtAuthGuard } from './jwt-auth.guard';

/**
 * FC.AUTH.DNH.TD.01 — phiên tạm (`password_change_only`) chỉ được vào luồng đổi
 * mật khẩu lần đầu; mọi điều hướng khác bị chặn với `E-AU-08`.
 *
 * Kiểm thêm: phiên đã bị thu hồi mất hiệu lực NGAY dù mã phiên còn trong hạn
 * (`BR-06`, `BR-10`) — đây là điểm mà JWT đứng một mình không bảo đảm được.
 */
describe('JwtAuthGuard', () => {
  const payload: JwtPayload = { sub: 'u1', jti: 's1', role: 'student', scope: 'full' };

  const build = (opts: {
    scope?: JwtPayload['scope'];
    allowPasswordChange?: boolean;
    isPublic?: boolean;
    sessionValid?: boolean;
    header?: string;
  }) => {
    const reflector = {
      getAllAndOverride: (key: string) =>
        key === IS_PUBLIC
          ? (opts.isPublic ?? false)
          : key === ALLOW_PASSWORD_CHANGE_SESSION
            ? (opts.allowPasswordChange ?? false)
            : undefined,
    } as unknown as Reflector;

    const jwt = {
      verifyAsync: async () => ({ ...payload, scope: opts.scope ?? 'full' }),
    } as unknown as JwtService;

    const sessions = {
      validate: async () => ((opts.sessionValid ?? true) ? { userId: 'u1' } : null),
    } as unknown as SessionService;

    const req: { user?: unknown; header: (n: string) => string | undefined } = {
      header: () => ('header' in opts ? opts.header : 'Bearer ma-phien-hop-le'),
    };

    const ctx = {
      getHandler: () => () => undefined,
      getClass: () => class {},
      switchToHttp: () => ({ getRequest: () => req }),
    } as never;

    return { guard: new JwtAuthGuard(reflector, jwt, sessions), ctx, req };
  };

  it('điểm cuối @Public() đi qua không cần mã phiên', async () => {
    const { guard, ctx } = build({ isPublic: true, header: undefined });
    await expect(guard.canActivate(ctx)).resolves.toBe(true);
  });

  it('thiếu header Authorization bị chặn với E-AU-02', async () => {
    const { guard, ctx } = build({ header: undefined });
    await expect(guard.canActivate(ctx)).rejects.toMatchObject({ code: 'E-AU-02' });
  });

  it('phiên đã thu hồi mất hiệu lực ngay dù mã phiên còn hạn', async () => {
    const { guard, ctx } = build({ sessionValid: false });
    await expect(guard.canActivate(ctx)).rejects.toMatchObject({ code: 'E-AU-02' });
  });

  it('phiên đầy đủ gắn người dùng vào request', async () => {
    const { guard, ctx, req } = build({});
    await expect(guard.canActivate(ctx)).resolves.toBe(true);
    expect(req.user).toEqual({
      userId: 'u1',
      sessionId: 's1',
      role: 'student',
      scope: 'full',
    });
  });

  it('phiên tạm bị chặn ở điểm cuối không thuộc luồng đổi mật khẩu (E-AU-08)', async () => {
    const { guard, ctx } = build({ scope: 'password_change_only', allowPasswordChange: false });

    let thrown: AppException | undefined;
    try {
      await guard.canActivate(ctx);
    } catch (e) {
      thrown = e as AppException;
    }

    expect(thrown!.code).toBe('E-AU-08');
    expect(thrown!.getStatus()).toBe(HttpStatus.FORBIDDEN);
  });

  it('phiên tạm đi qua được điểm cuối có @AllowPasswordChangeSession()', async () => {
    const { guard, ctx } = build({ scope: 'password_change_only', allowPasswordChange: true });
    await expect(guard.canActivate(ctx)).resolves.toBe(true);
  });
});
