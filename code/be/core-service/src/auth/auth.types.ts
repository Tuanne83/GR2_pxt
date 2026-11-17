import { user_role } from '@prisma/client';

/**
 * Phạm vi quyền của phiên làm việc.
 *
 * `password_change_only` phục vụ `FC.AUTH.DNH.TD.01`: tài khoản *Chờ kích hoạt*
 * còn trong hạn 30 ngày được cấp phiên tạm thời **chỉ** để đổi mật khẩu lần đầu,
 * mọi điều hướng khác bị chặn (`BR-03` của `MD.AUTH`).
 */
export type SessionScope = 'full' | 'password_change_only';

/** Nội dung mã phiên (JWT). `jti` là Mã phiên làm việc trong CSDL. */
export interface JwtPayload {
  /** Mã định danh tài khoản — `FC.AUTH.DNH.07` */
  sub: string;
  /** Mã phiên làm việc — `FC.AUTH.DNH.13` */
  jti: string;
  role: user_role;
  scope: SessionScope;
}

/** Người dùng của yêu cầu hiện tại, do `JwtAuthGuard` gắn vào request. */
export interface AuthenticatedUser {
  userId: string;
  sessionId: string;
  role: user_role;
  scope: SessionScope;
}

/**
 * Mã màn hình trang chủ theo vai trò — `BR-11` của `MD.AUTH`.
 *
 * Trả về MÃ MÀN HÌNH chứ không phải đường dẫn, vì tài liệu định nghĩa nghiệp vụ
 * bằng mã màn (`SCR-AD-01`, `SCR-02`) còn đường dẫn là lựa chọn của bên giao diện.
 */
export const HOME_SCREEN_BY_ROLE: Record<user_role, string> = {
  admin: 'SCR-AD-01',
  instructor: 'SCR-02',
  student: 'SCR-02',
};
