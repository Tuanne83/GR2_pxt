import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { session_revoke_reason, user_role } from '@prisma/client';
import { createHash, randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { JwtPayload, SessionScope } from './auth.types';

/**
 * Quản lý Mã phiên làm việc (`FC.AUTH.DNH.13`).
 *
 * Mã phiên là JWT mang `jti` trùng khóa chính của bản ghi `user_sessions`. Mỗi
 * yêu cầu đều tra bản ghi đó, nên khi phiên bị thu hồi thì hiệu lực mất NGAY —
 * đúng `BR-06` và `BR-10` của `MD.AUTH` ("thu hồi phiên có hiệu lực tức thì trên
 * toàn bộ các phân hệ"). JWT đứng một mình không làm được việc này.
 *
 * Trong CSDL chỉ lưu bản băm của mã phiên (`token_hash`), không lưu mã gốc.
 */
@Injectable()
export class SessionService {
  /**
   * Thời hạn phiên. Tài liệu nghiệp vụ KHÔNG quy định con số này (chỉ quy định
   * hạn 30 ngày của mật khẩu tạm), nên đây là lựa chọn kỹ thuật, khai qua biến
   * môi trường `SESSION_TTL_HOURS`. Mặc định 8 giờ — đủ một buổi làm việc.
   */
  private readonly ttlHours: number;

  /**
   * Ngưỡng cập nhật `last_active_at`. Ghi mỗi yêu cầu sẽ làm phình số lần ghi
   * CSDL một cách vô ích; `project-overview-erd.md` đề nghị giãn 5–15 phút.
   */
  private static readonly ACTIVITY_DEBOUNCE_MS = 10 * 60 * 1000;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    config: ConfigService,
  ) {
    this.ttlHours = Number(config.get('SESSION_TTL_HOURS') ?? 8);
  }

  /** Khởi tạo phiên mới — `FC.AUTH.DNH.CB.05`. */
  async issue(
    userId: string,
    role: user_role,
    scope: SessionScope,
  ): Promise<{ token: string; sessionId: string; expiresAt: Date }> {
    const sessionId = randomUUID();
    const expiresAt = new Date(Date.now() + this.ttlHours * 3600 * 1000);

    const payload: JwtPayload = { sub: userId, jti: sessionId, role, scope };
    const token = await this.jwt.signAsync(payload, { expiresIn: `${this.ttlHours}h` });

    await this.prisma.user_sessions.create({
      data: {
        id: sessionId,
        user_id: userId,
        token_hash: hashToken(token),
        expires_at: expiresAt,
      },
    });

    return { token, sessionId, expiresAt };
  }

  /**
   * Kiểm tra phiên còn hiệu lực. Trả `null` khi phiên không tồn tại, đã bị thu
   * hồi, đã hết hạn, hoặc mã gửi lên không khớp bản băm đã lưu.
   */
  async validate(sessionId: string, token: string): Promise<{ userId: string } | null> {
    const session = await this.prisma.user_sessions.findUnique({ where: { id: sessionId } });
    if (!session) return null;
    if (session.revoked_at !== null) return null;
    if (session.expires_at.getTime() <= Date.now()) return null;
    if (session.token_hash !== hashToken(token)) return null;

    await this.touch(sessionId, session.last_active_at);
    return { userId: session.user_id };
  }

  /**
   * Nâng phạm vi quyền của phiên ĐANG DÙNG — `FC.AUTH.DMK.CB.05` ("nâng cấp phiên
   * làm việc hiện tại thành phiên chính thức").
   *
   * Phạm vi quyền nằm trong mã phiên đã ký nên không sửa được tại chỗ: phải ký
   * mã mới. Nhưng `jti` giữ nguyên, tức vẫn là MỘT Mã phiên làm việc
   * (`FC.AUTH.DNH.13`) — không sinh phiên thứ hai, không làm sai số phiên đang mở.
   *
   * Thời điểm hết hạn giữ nguyên theo bản ghi cũ, KHÔNG gia hạn thêm: đổi mật
   * khẩu không phải lý do để phiên sống dài hơn.
   *
   * Mã cũ mất hiệu lực ngay vì `token_hash` đã thay.
   */
  async upgradeScope(
    sessionId: string,
    userId: string,
    role: user_role,
    scope: SessionScope,
  ): Promise<{ token: string; expiresAt: Date }> {
    const session = await this.prisma.user_sessions.findUniqueOrThrow({ where: { id: sessionId } });
    const remainingSec = Math.floor((session.expires_at.getTime() - Date.now()) / 1000);

    const payload: JwtPayload = { sub: userId, jti: sessionId, role, scope };
    const token = await this.jwt.signAsync(payload, { expiresIn: Math.max(remainingSec, 60) });

    await this.prisma.user_sessions.update({
      where: { id: sessionId },
      data: { token_hash: hashToken(token) },
    });

    return { token, expiresAt: session.expires_at };
  }

  /** Thu hồi một phiên — `FC.AUTH.DNH.TD.02` khi người dùng chủ động đăng xuất. */
  async revoke(sessionId: string, reason: session_revoke_reason): Promise<void> {
    await this.prisma.user_sessions.updateMany({
      where: { id: sessionId, revoked_at: null },
      data: { revoked_at: new Date(), revoke_reason: reason },
    });
  }

  /**
   * Thu hồi mọi phiên còn hiệu lực của một tài khoản — dùng khi khóa tài khoản
   * (`BR-06`) hoặc Quản trị viên đặt lại mật khẩu tạm.
   *
   * `exceptSessionId` giữ lại phiên hiện tại, phục vụ `BR-10`: người dùng tự đổi
   * mật khẩu thì giữ thiết bị đang dùng, chỉ ngắt các thiết bị khác.
   */
  async revokeAllForUser(
    userId: string,
    reason: session_revoke_reason,
    exceptSessionId?: string,
  ): Promise<number> {
    const { count } = await this.prisma.user_sessions.updateMany({
      where: {
        user_id: userId,
        revoked_at: null,
        ...(exceptSessionId ? { id: { not: exceptSessionId } } : {}),
      },
      data: { revoked_at: new Date(), revoke_reason: reason },
    });
    return count;
  }

  private async touch(sessionId: string, lastActiveAt: Date | null): Promise<void> {
    const now = Date.now();
    if (lastActiveAt && now - lastActiveAt.getTime() < SessionService.ACTIVITY_DEBOUNCE_MS) {
      return;
    }
    await this.prisma.user_sessions.update({
      where: { id: sessionId },
      data: { last_active_at: new Date(now) },
    });
  }
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
