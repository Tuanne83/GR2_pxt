import { SetMetadata } from '@nestjs/common';
import { user_role } from '@prisma/client';

export const REQUIRED_ROLES = 'auth:roles';

/**
 * Giới hạn điểm cuối theo vai trò — `BR-11` của `MD.AUTH`.
 * Vi phạm sẽ bị `RolesGuard` chặn với mã `E-AU-08`.
 */
export const Roles = (...roles: user_role[]) => SetMetadata(REQUIRED_ROLES, roles);
