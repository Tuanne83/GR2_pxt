import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC = 'auth:is_public';

/** Điểm cuối không cần đăng nhập (màn hình `SCR-01`). */
export const Public = () => SetMetadata(IS_PUBLIC, true);
