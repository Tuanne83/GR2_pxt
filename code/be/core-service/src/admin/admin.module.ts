import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { AccountsController } from './accounts.controller';
import { AccountsService } from './accounts.service';
import { HealthProbeService } from './health-probe.service';
import { SystemConfigController } from './system-config.controller';
import { SystemConfigService } from './system-config.service';
import { TempPasswordService } from './temp-password.service';

/**
 * Khu vực chỉ Quản trị viên: `FC.AUTH.QLT` + `FC.AUTH.CPT` (tài khoản,
 * `SCR-AD-01`) và `FC.LMSC.CHH` (cấu hình hệ thống, `SCR-AD-03`).
 *
 * Tách khỏi `AuthModule` vì đây là việc Quản trị viên làm TRÊN tài khoản người
 * khác, còn `AuthModule` lo việc một người tự xác thực và tự đổi mật khẩu của
 * mình. Hai nhóm có vai trò, màn hình và quyền khác nhau.
 *
 * Nhập `AuthModule` để dùng lại `PasswordService` và `SessionService` — băm mật
 * khẩu và thu hồi phiên phải đúng một cách làm trên toàn hệ thống.
 */
@Module({
  imports: [AuthModule],
  controllers: [AccountsController, SystemConfigController],
  providers: [AccountsService, TempPasswordService, SystemConfigService, HealthProbeService],
})
export class AdminModule {}
