import { HttpStatus, Injectable } from '@nestjs/common';
import { Prisma, session_revoke_reason, user_accounts, user_status } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { AUDIT_ACTIONS, AUDIT_ENTITIES } from '../common/audit-actions';
import { AuditService } from '../common/audit.service';
import { NOTIFICATION_LINK, NOTIFICATION_TYPES } from '../common/notification-types';
import { AppException } from '../common/app.exception';
import { PreconditionFailure } from '../common/precondition.exception';
import { PasswordService } from '../auth/password.service';
import { SessionService } from '../auth/session.service';
import { PrismaService } from '../prisma/prisma.service';
import { AccountListDto, AccountListItemDto, AccountStatsDto } from './dto/account-list.dto';
import { CreateAccountDto, CreateAccountResultDto } from './dto/create-account.dto';
import { AccountStatusResultDto, LockAccountDto } from './dto/lock-account.dto';
import { ListAccountsQueryDto } from './dto/list-accounts-query.dto';
import { ResetTempPasswordResultDto } from './dto/reset-temp-password.dto';
import { UpdateAccountDto, UpdateAccountResultDto } from './dto/update-account.dto';

/** Hạn hiệu lực của mật khẩu khởi tạo tạm thời — `BR-03` của `MD.AUTH`, 30 ngày. */
const TEMP_PASSWORD_TTL_DAYS = 30;

const DEFAULT_PAGE_SIZE = 20;

type AccountWithDepartment = user_accounts & { departments: { name: string } };

/**
 * FC.AUTH.QLT — Tra cứu, đặt lại mật khẩu và khóa/mở khóa tài khoản.
 *
 * Mọi thao tác ghi đều theo một khuôn: giao dịch nguyên tử (đổi dữ liệu + ghi
 * nhật ký kiểm toán) rồi MỚI thu hồi phiên ở ngoài giao dịch. Thu hồi nằm ngoài
 * là có chủ đích — nó thất bại thì việc khóa tài khoản vẫn phải đứng và thử lại
 * được, chứ không cuộn ngược cả thao tác quản trị (`BR.QLT.01`, `BR.QLT.03`).
 */
@Injectable()
export class AccountsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwords: PasswordService,
    private readonly sessions: SessionService,
    private readonly audit: AuditService,
  ) {}

  /**
   * Tra cứu danh sách — `CB.02` đến `CB.04`, trạng thái rỗng `NL.03`.
   *
   * Thẻ thống kê và bảng danh sách đếm trên hai phạm vi khác nhau: thống kê là
   * tổng quan toàn hệ thống (`CB.02`), bảng là phần khớp bộ lọc (`CB.04`).
   */
  async list(query: ListAccountsQueryDto): Promise<AccountListDto> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? DEFAULT_PAGE_SIZE;
    const where = buildWhere(query);

    const [stats, totalItems, rows] = await Promise.all([
      this.stats(),
      this.prisma.user_accounts.count({ where }),
      this.prisma.user_accounts.findMany({
        where,
        include: { departments: { select: { name: true } } },
        // CB.02: mặc định mới nhất trước. Thêm `login_code` làm khóa phụ để hai
        // tài khoản tạo cùng thời điểm không đổi chỗ nhau giữa các trang.
        orderBy: [{ created_at: 'desc' }, { login_code: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return { stats, items: rows.map(toListItem), totalItems, page, pageSize };
  }

  /**
   * FC.AUTH.CPT — cấp phát tài khoản đơn lẻ (`CB.03` đến `CB.07`).
   *
   * Tài khoản mới LUÔN ở trạng thái *Chờ kích hoạt* kèm hạn 30 ngày, nên lần
   * đăng nhập đầu tiên rơi vào luồng `FC.AUTH.DMK` — không có đường nào tạo ra
   * một tài khoản dùng được ngay mà chưa qua đổi mật khẩu (`BR.CPT.02`).
   */
  async create(dto: CreateAccountDto, adminId: string): Promise<CreateAccountResultDto> {
    // NL.02 / E-AU-03: Quản trị viên sửa chuỗi tự sinh ra ngoài khoảng cho phép.
    if (!this.passwords.isValidNewPassword(dto.initialPassword)) {
      throw new AppException('E-AU-03', HttpStatus.BAD_REQUEST, 'initialPassword');
    }

    const department = await this.prisma.departments.findUnique({
      where: { id: dto.departmentId },
      select: { id: true, name: true },
    });
    if (!department) {
      throw new PreconditionFailure('Khoa / Viện không tồn tại');
    }

    await this.assertIdentityAvailable(dto.loginCode, dto.email);

    const passwordHash = await this.passwords.hash(dto.initialPassword);
    const expiresAt = new Date(Date.now() + TEMP_PASSWORD_TTL_DAYS * 24 * 3600 * 1000);
    const createWelcome = dto.createWelcomeNotification ?? true;
    const newId = randomUUID();

    try {
      await this.prisma.$transaction(async (tx) => {
        await tx.user_accounts.create({
          data: {
            id: newId,
            department_id: department.id,
            login_code: dto.loginCode,
            email: dto.email,
            password_hash: passwordHash,
            full_name: dto.fullName,
            role: dto.role,
            status: user_status.pending_activation,
            must_change_password: true,
            temp_password_expires_at: expiresAt,
            created_by: adminId,
          },
        });

        if (createWelcome) {
          await tx.notifications.create({
            data: {
              id: randomUUID(),
              recipient_id: newId,
              type: NOTIFICATION_TYPES.ACCOUNT_WELCOME,
              title: 'Chào mừng bạn đến với hệ thống học tập',
              content:
                'Tài khoản của bạn đã được cấp phát. Vui lòng đổi sang mật khẩu cá nhân ' +
                'trong vòng 30 ngày kể từ hôm nay, ngay ở lần đăng nhập đầu tiên.',
              link_target: NOTIFICATION_LINK.home(),
            },
          });
        }

        await this.audit.record(
          {
            action: AUDIT_ACTIONS.ACCOUNT_PROVISION,
            targetEntity: AUDIT_ENTITIES.USER_ACCOUNT,
            targetId: newId,
            actorId: adminId,
            details: {
              login_code: dto.loginCode,
              email: dto.email,
              role: dto.role,
              department_id: department.id,
              status_sau: user_status.pending_activation,
              han_hieu_luc: expiresAt.toISOString(),
              thong_bao_chao_mung: createWelcome,
            },
          },
          tx,
        );
      });
    } catch (error) {
      // Hai Quản trị viên cùng tạo một mã định danh trong tích tắc thì phép
      // kiểm ở trên không bắt được — ràng buộc duy nhất của CSDL mới là chốt
      // chặn cuối. Quy về đúng mã nghiệp vụ thay vì để lọt ra lỗi hệ thống.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new AppException('E-AU-05', HttpStatus.CONFLICT, 'loginCode');
      }
      throw error;
    }

    return {
      message: `Đã cấp phát tài khoản ${dto.loginCode} thành công!`,
      id: newId,
      loginCode: dto.loginCode,
      fullName: dto.fullName,
      email: dto.email,
      role: dto.role,
      departmentName: department.name,
      status: user_status.pending_activation,
      tempPasswordExpiresAt: expiresAt,
      welcomeNotificationCreated: createWelcome,
    };
  }

  /**
   * NL.01 / E-AU-05: Mã định danh và Email tổ chức phải chưa từng tồn tại.
   *
   * So sánh KHÔNG phân biệt hoa thường cho cả hai, vì lúc đăng nhập cũng đối
   * chiếu như vậy — để lọt `GV001` và `gv001` là tạo ra hai tài khoản mà người
   * dùng tưởng là một.
   */
  private async assertIdentityAvailable(loginCode: string, email: string): Promise<void> {
    const trung = await this.prisma.user_accounts.findFirst({
      where: {
        OR: [
          { login_code: { equals: loginCode, mode: 'insensitive' } },
          { email: { equals: email, mode: 'insensitive' } },
        ],
      },
      select: { login_code: true },
    });

    if (trung) {
      const field =
        trung.login_code.toLowerCase() === loginCode.toLowerCase() ? 'loginCode' : 'email';
      throw new AppException('E-AU-05', HttpStatus.CONFLICT, field);
    }
  }

  /**
   * Đặt lại mật khẩu tạm — `CB.05` đến `CB.07`, lỗi `NL.02`.
   *
   * Tài khoản quay về *Chờ kích hoạt* kèm hạn 30 ngày mới và cờ bắt buộc đổi
   * mật khẩu, nên lần đăng nhập kế tiếp đi vào luồng `FC.AUTH.DMK`.
   */
  async resetTempPassword(
    targetId: string,
    adminId: string,
    tempPassword: string,
  ): Promise<ResetTempPasswordResultDto> {
    const target = await this.findOrFail(targetId);

    // NL.02 / E-AU-03: Quản trị viên sửa chuỗi tự sinh ra ngoài khoảng 9–64 ký
    // tự hoặc có khoảng trắng.
    if (!this.passwords.isValidNewPassword(tempPassword)) {
      throw new AppException('E-AU-03', HttpStatus.BAD_REQUEST, 'tempPassword');
    }

    const newHash = await this.passwords.hash(tempPassword);
    const expiresAt = new Date(Date.now() + TEMP_PASSWORD_TTL_DAYS * 24 * 3600 * 1000);

    await this.prisma.$transaction(async (tx) => {
      await tx.user_accounts.update({
        where: { id: targetId },
        data: {
          password_hash: newHash,
          status: user_status.pending_activation,
          must_change_password: true,
          temp_password_expires_at: expiresAt,
          // Mật khẩu cá nhân cũ không còn, nên mốc "đã từng tự đặt mật khẩu"
          // cũng phải xóa — `TD.02` dựa vào mốc này để biết mở khóa thì trả về
          // trạng thái nào.
          password_changed_at: null,
        },
      });

      await this.audit.record(
        {
          action: AUDIT_ACTIONS.ACCOUNT_RESET_TEMP_PASSWORD,
          targetEntity: AUDIT_ENTITIES.USER_ACCOUNT,
          targetId,
          actorId: adminId,
          details: {
            login_code: target.login_code,
            status_truoc: target.status,
            status_sau: user_status.pending_activation,
            han_hieu_luc: expiresAt.toISOString(),
          },
        },
        tx,
      );
    });

    // BR.QLT.01: mọi phiên của tài khoản đích mất hiệu lực ngay.
    const revokedSessions = await this.sessions.revokeAllForUser(
      targetId,
      session_revoke_reason.password_reset,
    );

    return {
      message: `Đã đặt lại mật khẩu tạm thành công cho tài khoản ${target.login_code}!`,
      loginCode: target.login_code,
      tempPasswordExpiresAt: expiresAt,
      revokedSessions,
    };
  }

  /** Khóa tài khoản — `TD.01`, chặn theo `NL.01` / `E-AU-07`. */
  async lock(
    targetId: string,
    adminId: string,
    dto: LockAccountDto,
  ): Promise<AccountStatusResultDto> {
    const target = await this.findOrFail(targetId);

    if (target.status === user_status.locked) {
      // Tài liệu không cấp mã nghiệp vụ cho trường hợp này (`TD.01` chỉ bàn tài
      // khoản đang hoạt động hoặc chờ kích hoạt). Trả mã hệ thống và để bộ lọc
      // ghi cảnh báo, thay vì chiếm dụng một mã nghiệp vụ mang nghĩa khác.
      throw new PreconditionFailure('Tài khoản đã ở trạng thái Đã khóa');
    }

    await this.assertLockAllowed(target, adminId);

    await this.prisma.$transaction(async (tx) => {
      await tx.user_accounts.update({
        where: { id: targetId },
        data: { status: user_status.locked },
      });

      await this.audit.record(
        {
          action: AUDIT_ACTIONS.ACCOUNT_LOCK,
          targetEntity: AUDIT_ENTITIES.USER_ACCOUNT,
          targetId,
          actorId: adminId,
          details: {
            login_code: target.login_code,
            status_truoc: target.status,
            status_sau: user_status.locked,
            ly_do: dto.reason ?? null,
          },
        },
        tx,
      );
    });

    // BR-06 và BR.QLT.01: ngắt hiệu lực tức thì trên mọi thiết bị.
    const revokedSessions = await this.sessions.revokeAllForUser(
      targetId,
      session_revoke_reason.account_locked,
    );

    return {
      message: 'Đã khóa tài khoản thành công!',
      loginCode: target.login_code,
      statusBefore: target.status,
      statusAfter: user_status.locked,
      revokedSessions,
    };
  }

  /**
   * Mở khóa tài khoản — `TD.02`.
   *
   * Trạng thái sau khi mở phụ thuộc vào tài khoản ĐÃ TỪNG tự đặt mật khẩu cá
   * nhân hay chưa: từng đặt thì về *Đang hoạt động*; chưa từng (vẫn đang dùng
   * mật khẩu khởi tạo) thì về *Chờ kích hoạt* kèm hạn 30 ngày mới — nếu không,
   * tài khoản sẽ vào được hệ thống bằng mật khẩu tạm mà không bị buộc đổi.
   */
  async unlock(targetId: string, adminId: string): Promise<AccountStatusResultDto> {
    const target = await this.findOrFail(targetId);

    if (target.status !== user_status.locked) {
      throw new PreconditionFailure('Tài khoản hiện không bị khóa');
    }

    const hadOwnPassword = target.password_changed_at !== null;
    const statusAfter = hadOwnPassword ? user_status.active : user_status.pending_activation;
    const expiresAt = hadOwnPassword
      ? null
      : new Date(Date.now() + TEMP_PASSWORD_TTL_DAYS * 24 * 3600 * 1000);

    await this.prisma.$transaction(async (tx) => {
      await tx.user_accounts.update({
        where: { id: targetId },
        data: {
          status: statusAfter,
          must_change_password: !hadOwnPassword,
          temp_password_expires_at: expiresAt,
        },
      });

      await this.audit.record(
        {
          action: AUDIT_ACTIONS.ACCOUNT_UNLOCK,
          targetEntity: AUDIT_ENTITIES.USER_ACCOUNT,
          targetId,
          actorId: adminId,
          details: {
            login_code: target.login_code,
            status_truoc: target.status,
            status_sau: statusAfter,
            han_hieu_luc: expiresAt?.toISOString() ?? null,
          },
        },
        tx,
      );
    });

    return {
      message: 'Đã mở khóa tài khoản thành công!',
      loginCode: target.login_code,
      statusBefore: target.status,
      statusAfter,
      revokedSessions: 0,
    };
  }

  /** Sửa thông tin hành chính — `TD.03`. */
  async update(
    targetId: string,
    adminId: string,
    dto: UpdateAccountDto,
  ): Promise<UpdateAccountResultDto> {
    const target = await this.findOrFail(targetId);

    if (dto.fullName === undefined && dto.departmentId === undefined) {
      throw new PreconditionFailure('Không có thông tin nào được gửi lên để cập nhật');
    }

    if (dto.departmentId !== undefined) {
      const exists = await this.prisma.departments.findUnique({
        where: { id: dto.departmentId },
        select: { id: true },
      });
      if (!exists) {
        throw new PreconditionFailure('Khoa / Viện không tồn tại');
      }
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const row = await tx.user_accounts.update({
        where: { id: targetId },
        data: {
          ...(dto.fullName !== undefined ? { full_name: dto.fullName } : {}),
          ...(dto.departmentId !== undefined ? { department_id: dto.departmentId } : {}),
        },
        include: { departments: { select: { name: true } } },
      });

      await this.audit.record(
        {
          action: AUDIT_ACTIONS.ACCOUNT_UPDATE,
          targetEntity: AUDIT_ENTITIES.USER_ACCOUNT,
          targetId,
          actorId: adminId,
          details: {
            login_code: target.login_code,
            truoc: { full_name: target.full_name, department_id: target.department_id },
            sau: { full_name: row.full_name, department_id: row.department_id },
          },
        },
        tx,
      );

      return row;
    });

    return {
      message: 'Đã cập nhật thông tin tài khoản thành công!',
      loginCode: updated.login_code,
      fullName: updated.full_name,
      departmentId: updated.department_id,
      departmentName: updated.departments.name,
    };
  }

  /**
   * Hai điều kiện tiên quyết của `TD.01`, vi phạm điều nào cũng trả `E-AU-07`
   * (`BR.QLT.02`).
   */
  private async assertLockAllowed(target: user_accounts, adminId: string): Promise<void> {
    // (1) Không tự khóa chính mình — mất tài khoản quản trị đang đăng nhập thì
    // không còn ai mở khóa được.
    if (target.id === adminId) {
      throw new AppException('E-AU-07', HttpStatus.FORBIDDEN, undefined, { K: 0 });
    }

    // (2) Giảng viên còn lớp học phần đang mở thì phải bàn giao trước.
    if (target.role === 'instructor') {
      const openClasses = await this.prisma.course_classes.count({
        where: { instructor_id: target.id, status: 'active' },
      });
      if (openClasses > 0) {
        throw new AppException('E-AU-07', HttpStatus.FORBIDDEN, undefined, { K: openClasses });
      }
    }
  }

  /** Thẻ thống kê tổng quan — `FC.AUTH.QLT.01`. */
  private async stats(): Promise<AccountStatsDto> {
    const byRole = await this.prisma.user_accounts.groupBy({
      by: ['role'],
      _count: { _all: true },
    });
    const byStatus = await this.prisma.user_accounts.groupBy({
      by: ['status'],
      _count: { _all: true },
    });
    // Đếm riêng vì đây là giao của HAI chiều (vai trò và trạng thái), không
    // rút ra được từ hai phép gộp một chiều ở trên.
    const activeStudents = await this.prisma.user_accounts.count({
      where: { role: 'student', status: user_status.active },
    });

    const roleCount = (role: string) =>
      byRole.find((r) => r.role === role)?._count._all ?? 0;
    const statusCount = (status: string) =>
      byStatus.find((s) => s.status === status)?._count._all ?? 0;

    return {
      total: byRole.reduce((sum, r) => sum + r._count._all, 0),
      students: roleCount('student'),
      activeStudents,
      instructors: roleCount('instructor'),
      pendingActivation: statusCount(user_status.pending_activation),
      locked: statusCount(user_status.locked),
    };
  }

  private async findOrFail(id: string): Promise<AccountWithDepartment> {
    const account = await this.prisma.user_accounts.findUnique({
      where: { id },
      include: { departments: { select: { name: true } } },
    });
    if (!account) {
      throw new PreconditionFailure('Không tìm thấy tài khoản', HttpStatus.NOT_FOUND);
    }
    return account;
  }
}

/**
 * Dựng điều kiện truy vấn từ bộ lọc — `CB.03`.
 *
 * Bỏ trống bộ lọc nào thì bộ lọc đó không góp điều kiện, nên *Tất cả* không cần
 * nhánh xử lý riêng.
 */
function buildWhere(query: ListAccountsQueryDto): Prisma.user_accountsWhereInput {
  const where: Prisma.user_accountsWhereInput = {};

  if (query.keyword) {
    // Tìm đồng thời trên ba cột theo CB.03, không phân biệt chữ hoa/thường.
    where.OR = [
      { full_name: { contains: query.keyword, mode: 'insensitive' } },
      { login_code: { contains: query.keyword, mode: 'insensitive' } },
      { email: { contains: query.keyword, mode: 'insensitive' } },
    ];
  }
  if (query.role) where.role = query.role;
  if (query.departmentId) where.department_id = query.departmentId;
  if (query.status) where.status = query.status;

  return where;
}

function toListItem(row: AccountWithDepartment): AccountListItemDto {
  return {
    id: row.id,
    loginCode: row.login_code,
    fullName: row.full_name,
    email: row.email,
    role: row.role,
    departmentId: row.department_id,
    departmentName: row.departments.name,
    status: row.status,
    lastLoginAt: row.last_login_at,
    tempPasswordExpiresAt: row.temp_password_expires_at,
    createdAt: row.created_at,
  };
}
