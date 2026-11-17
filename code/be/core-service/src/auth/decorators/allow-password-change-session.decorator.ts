import { SetMetadata } from '@nestjs/common';

export const ALLOW_PASSWORD_CHANGE_SESSION = 'auth:allow_password_change_session';

/**
 * Cho phép phiên tạm (`password_change_only`) gọi điểm cuối này.
 *
 * Chỉ gắn cho luồng kích hoạt mật khẩu lần đầu (`FC.AUTH.DMK`) và đăng xuất.
 * Mọi điểm cuối khác bị chặn với `E-AU-08` theo `FC.AUTH.DNH.TD.01`.
 */
export const AllowPasswordChangeSession = () => SetMetadata(ALLOW_PASSWORD_CHANGE_SESSION, true);
