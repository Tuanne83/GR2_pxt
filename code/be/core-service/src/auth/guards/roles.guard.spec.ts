import { HttpStatus } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AppException } from '../../common/app.exception';
import { RolesGuard } from './roles.guard';
import { AuthenticatedUser } from '../auth.types';

/**
 * FC.AUTH.DNH.NL.04 — chặn truy cập đường dẫn trái vai trò (`E-AU-08`).
 *
 * Kiểm ở mức đơn vị vì tới thời điểm này chưa có điểm cuối nghiệp vụ nào giới
 * hạn vai trò để thử đầu-cuối; khi `FC.AUTH.QLT` xong thì kiểm thêm qua HTTP.
 */
describe('RolesGuard (NL.04 / E-AU-08)', () => {
  const ctxFor = (user?: AuthenticatedUser) =>
    ({
      getHandler: () => () => undefined,
      getClass: () => class {},
      switchToHttp: () => ({ getRequest: () => ({ user }) }),
    }) as never;

  const guardWith = (roles: string[] | undefined) => {
    const reflector = { getAllAndOverride: () => roles } as unknown as Reflector;
    return new RolesGuard(reflector);
  };

  const student: AuthenticatedUser = {
    userId: 'u1',
    sessionId: 's1',
    role: 'student',
    scope: 'full',
  };

  it('cho qua khi điểm cuối không giới hạn vai trò', () => {
    expect(guardWith(undefined).canActivate(ctxFor(student))).toBe(true);
    expect(guardWith([]).canActivate(ctxFor(student))).toBe(true);
  });

  it('cho qua khi vai trò nằm trong danh sách cho phép', () => {
    expect(guardWith(['student', 'instructor']).canActivate(ctxFor(student))).toBe(true);
  });

  it('Sinh viên gọi điểm cuối của Quản trị viên bị chặn với E-AU-08', () => {
    let thrown: AppException | undefined;
    try {
      guardWith(['admin']).canActivate(ctxFor(student));
    } catch (e) {
      thrown = e as AppException;
    }

    expect(thrown).toBeInstanceOf(AppException);
    expect(thrown!.code).toBe('E-AU-08');
    expect(thrown!.getStatus()).toBe(HttpStatus.FORBIDDEN);
    // Câu chữ phải đúng nguyên văn tài liệu, lấy từ danh mục sinh tự động.
    expect((thrown!.getResponse() as { message: string }).message).toBe(
      'Bạn không có quyền truy cập vào chức năng này.',
    );
  });

  it('không có người dùng trên request cũng bị chặn, không mặc định cho qua', () => {
    expect(() => guardWith(['admin']).canActivate(ctxFor(undefined))).toThrow(AppException);
  });
});
