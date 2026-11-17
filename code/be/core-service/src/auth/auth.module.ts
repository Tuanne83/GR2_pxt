import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { PasswordService } from './password.service';
import { SessionService } from './session.service';

/**
 * FC.AUTH.DNH và hạ tầng xác thực dùng chung.
 *
 * Hai guard đăng ký ở mức ứng dụng: MẶC ĐỊNH mọi điểm cuối đều phải đăng nhập,
 * muốn mở thì gắn `@Public()`. Làm ngược lại (mặc định mở, nhớ khóa từng chỗ)
 * là cách để lọt điểm cuối không ai bảo vệ.
 *
 * Thứ tự quan trọng: `JwtAuthGuard` chạy trước để gắn vai trò vào request,
 * `RolesGuard` mới đọc được vai trò đó.
 */
@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const secret = config.get<string>('JWT_SECRET');
        if (!secret || secret.length < 32) {
          throw new Error(
            'JWT_SECRET chưa khai hoặc quá ngắn (cần ít nhất 32 ký tự). ' +
              'Sinh bằng: openssl rand -base64 48',
          );
        }
        return { secret };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    PasswordService,
    SessionService,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
  exports: [PasswordService, SessionService],
})
export class AuthModule {}
