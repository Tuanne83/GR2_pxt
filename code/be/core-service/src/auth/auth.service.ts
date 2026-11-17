import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { session_revoke_reason, user_accounts } from '@prisma/client';
import { AppException } from '../common/app.exception';
import { PrismaService } from '../prisma/prisma.service';
import { HOME_SCREEN_BY_ROLE, SessionScope } from './auth.types';
import { LoginDto } from './dto/login.dto';
import { LoginResponseDto } from './dto/login-response.dto';
import { PasswordService } from './password.service';
import { SessionService } from './session.service';

/** FC.AUTH.DNH — Đăng nhập, đăng xuất và điều hướng phân quyền. */
@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly passwords: PasswordService,
    private readonly sessions: SessionService,
  ) {}

  /**
   * Xác thực và cấp phiên — `CB.03` đến `CB.05`, nhánh `TD.01`, lỗi `NL.02` và `NL.03`.
   *
   * Thứ tự kiểm tra bám đúng tài liệu: đối chiếu mật khẩu TRƯỚC, xét trạng thái
   * tài khoản SAU. Làm ngược lại sẽ để lộ trạng thái tài khoản cho người không
   * biết mật khẩu — trái tinh thần `BR-05` (không tiết lộ thông tin tài khoản).
   */
  async login(dto: LoginDto): Promise<LoginResponseDto> {
    const account = await this.findByIdentifier(dto.identifier);

    // NL.02 / E-AU-01: không tìm thấy tài khoản HOẶC sai mật khẩu đều trả một
    // thông báo chung, và KHÔNG tăng bộ đếm sai, KHÔNG khóa tài khoản (BR-05).
    if (!account || !(await this.passwords.verify(account.password_hash, dto.password))) {
      throw new AppException('E-AU-01', HttpStatus.UNAUTHORIZED, 'password');
    }

    // NL.03 / E-AU-02: tài khoản Đã khóa.
    if (account.status === 'locked') {
      throw new AppException('E-AU-02', HttpStatus.FORBIDDEN);
    }

    // NL.03 / E-AU-02: Chờ kích hoạt nhưng mật khẩu tạm đã quá hạn 30 ngày (BR-03).
    if (account.status === 'pending_activation' && this.isTempPasswordExpired(account)) {
      throw new AppException('E-AU-02', HttpStatus.FORBIDDEN);
    }

    // TD.01: Chờ kích hoạt, còn trong hạn → phiên tạm chỉ để đổi mật khẩu lần đầu.
    // Cũng áp cho tài khoản Đang hoạt động mà Quản trị viên vừa đặt lại mật khẩu tạm
    // (cờ must_change_password còn bật) — CB.04 đòi "không còn cờ bắt buộc đổi mật khẩu".
    const scope: SessionScope =
      account.status === 'pending_activation' || account.must_change_password
        ? 'password_change_only'
        : 'full';

    const { token, expiresAt } = await this.sessions.issue(account.id, account.role, scope);

    // CB.05: cập nhật thời điểm đăng nhập gần nhất (FC.AUTH.DNH.12).
    await this.prisma.user_accounts.update({
      where: { id: account.id },
      data: { last_login_at: new Date() },
    });

    return {
      accessToken: token,
      tokenType: 'Bearer',
      expiresAt,
      scope,
      mustChangePassword: scope === 'password_change_only',
      // Phiên tạm quay lại SCR-01 — biểu mẫu kích hoạt mật khẩu nằm trên chính
      // màn hình đó (FC.AUTH.DMK Mục 8), không có mã màn riêng.
      nextScreen: scope === 'full' ? HOME_SCREEN_BY_ROLE[account.role] : 'SCR-01',
      user: {
        id: account.id,
        fullName: account.full_name,
        loginCode: account.login_code,
        email: account.email,
        role: account.role,
      },
    };
  }

  /** TD.02: đăng xuất, thu hồi hiệu lực của phiên hiện tại. */
  async logout(sessionId: string): Promise<void> {
    await this.sessions.revoke(sessionId, session_revoke_reason.logout);
  }

  /**
   * Thông tin phiên hiện tại — phục vụ `TD.04`: giao diện mở lại `SCR-01` khi
   * phiên còn hiệu lực thì gọi điểm cuối này để biết nên chuyển tới màn nào,
   * thay vì bắt nhập lại mật khẩu.
   */
  async currentSession(userId: string, scope: SessionScope): Promise<LoginResponseDto['user'] & {
    scope: SessionScope;
    mustChangePassword: boolean;
    nextScreen: string;
  }> {
    const account = await this.prisma.user_accounts.findUnique({ where: { id: userId } });

    // Tài khoản biến mất giữa phiên là bất thường — coi như phiên không còn hiệu lực.
    if (!account) {
      this.logger.warn(`Phiên trỏ tới tài khoản không tồn tại: ${userId}`);
      throw new AppException('E-AU-02', HttpStatus.UNAUTHORIZED);
    }

    return {
      id: account.id,
      fullName: account.full_name,
      loginCode: account.login_code,
      email: account.email,
      role: account.role,
      scope,
      mustChangePassword: scope === 'password_change_only',
      nextScreen: scope === 'full' ? HOME_SCREEN_BY_ROLE[account.role] : 'SCR-01',
    };
  }

  /**
   * Tra tài khoản theo Email tổ chức HOẶC Mã định danh học vụ, không phân biệt
   * chữ hoa/thường — `BR-02` và `BR-05` của `MD.AUTH`, `CB.03`.
   */
  private findByIdentifier(identifier: string): Promise<user_accounts | null> {
    return this.prisma.user_accounts.findFirst({
      where: {
        OR: [
          { email: { equals: identifier, mode: 'insensitive' } },
          { login_code: { equals: identifier, mode: 'insensitive' } },
        ],
      },
    });
  }

  /**
   * Mật khẩu tạm hết hạn chưa (`BR-03`, hạn 30 ngày).
   *
   * Cột `temp_password_expires_at` để trống nghĩa là chưa ghi nhận hạn — coi là
   * CÒN hạn thay vì chặn người dùng, vì chặn oan nặng hơn và tài khoản này dù
   * sao cũng bị buộc đổi mật khẩu trước khi làm được việc gì.
   */
  private isTempPasswordExpired(account: user_accounts): boolean {
    return (
      account.temp_password_expires_at !== null &&
      account.temp_password_expires_at.getTime() <= Date.now()
    );
  }
}
