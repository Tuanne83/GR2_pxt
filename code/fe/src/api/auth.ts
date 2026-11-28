import { request } from './client';
import {
  clearSession,
  getCurrentUser,
  replaceToken,
  saveSession,
  type SessionUser,
  type UserRole,
} from './session';

/** FC.AUTH.DNH, FC.AUTH.DMK — xác thực và mật khẩu cá nhân. */

export type SessionScope = 'full' | 'password_change_only';

export interface LoginResponse {
  accessToken: string;
  tokenType: string;
  expiresAt: string;
  scope: SessionScope;
  mustChangePassword: boolean;
  /** Mã màn hình kế tiếp theo vai trò — `SCR-AD-01`, `SCR-02`, hoặc `SCR-01`. */
  nextScreen: string;
  user: SessionUser;
}

export interface PasswordChangeResponse {
  message: string;
  /** Chỉ có ở luồng kích hoạt lần đầu: phiên tạm được nâng nên mã phiên được ký lại. */
  accessToken?: string;
  scope: SessionScope;
  nextScreen?: string;
  revokedOtherSessions: number;
}

/**
 * Đăng nhập — `FC.AUTH.DNH.CB.03` đến `CB.05`.
 *
 * Lưu mã phiên ngay cả khi tài khoản còn *Chờ kích hoạt*: đó là phiên tạm, chỉ
 * đi qua được điểm cuối đổi mật khẩu lần đầu, và chính nó là thứ hộp thoại
 * kích hoạt cần để gọi tiếp.
 */
export async function login(credentials: {
  identifier: string;
  password: string;
  remember: boolean;
}): Promise<LoginResponse> {
  const result = await request<LoginResponse>('/auth/login', {
    method: 'POST',
    auth: false,
    body: { identifier: credentials.identifier, password: credentials.password },
  });

  saveSession(result.accessToken, result.user, credentials.remember);
  return result;
}

/**
 * Kích hoạt tài khoản lần đầu — `FC.AUTH.DMK.CB.03` đến `CB.05`.
 *
 * Hộp thoại đã đối chiếu hai lần nhập khớp nhau trước khi gọi, nhưng vẫn gửi cả
 * `confirmPassword` lên: máy chủ kiểm lại là chốt chặn thật, phía trình duyệt
 * chỉ để báo lỗi sớm cho đỡ mất một vòng gọi.
 */
export async function activateFirstPassword(newPassword: string): Promise<PasswordChangeResponse> {
  const result = await request<PasswordChangeResponse>('/auth/activate', {
    method: 'POST',
    body: { newPassword, confirmPassword: newPassword },
  });

  // Phiên tạm vừa được nâng thành phiên chính thức. Mã cũ mất hiệu lực NGAY,
  // nên không thay ở đây thì mọi lời gọi tiếp theo đều bị từ chối.
  if (result.accessToken) replaceToken(result.accessToken);

  return result;
}

/** Tự đổi mật khẩu định kỳ — `FC.AUTH.DMK.TD.01`. Phiên hiện tại giữ nguyên. */
export function changeOwnPassword(
  currentPassword: string,
  newPassword: string,
): Promise<PasswordChangeResponse> {
  return request<PasswordChangeResponse>('/auth/password', {
    method: 'PATCH',
    body: { currentPassword, newPassword, confirmPassword: newPassword },
  });
}

export interface CurrentSession extends SessionUser {
  scope: SessionScope;
  mustChangePassword: boolean;
  nextScreen: string;
}

/** Thông tin phiên hiện tại — `FC.AUTH.DNH.TD.04`, dùng khi mở lại trang. */
export function me(): Promise<CurrentSession> {
  return request<CurrentSession>('/auth/me');
}

/**
 * Đăng xuất — `FC.AUTH.DNH.TD.02`.
 *
 * Dọn mã ở máy ngay cả khi lời gọi tới máy chủ hỏng: người dùng đã bấm đăng
 * xuất thì giao diện phải thoát, còn phiên phía máy chủ sẽ tự hết hạn.
 */
export async function logout(): Promise<void> {
  try {
    await request<void>('/auth/logout', { method: 'POST' });
  } finally {
    clearSession();
  }
}

export { getCurrentUser, type SessionUser, type UserRole };
