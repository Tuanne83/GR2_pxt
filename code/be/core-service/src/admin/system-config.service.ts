import { HttpStatus, Injectable } from '@nestjs/common';
import { Prisma, config_scope_mode } from '@prisma/client';
import { AUDIT_ACTIONS, AUDIT_ENTITIES } from '../common/audit-actions';
import { AuditService } from '../common/audit.service';
import { AppException } from '../common/app.exception';
import { PreconditionFailure } from '../common/precondition.exception';
import {
  AI_FLAG_DISPLAY,
  AI_FLAG_KEYS,
  AiFlagKey,
  QUOTA_KEYS,
  QUOTA_SPECS,
  QuotaKey,
} from '../common/config-keys';
import { PrismaService } from '../prisma/prisma.service';
import { HealthProbeService } from './health-probe.service';
import {
  AiFlagDto,
  QuotaDto,
  SaveConfigResultDto,
  SystemConfigDto,
  UpdateFlagDto,
  UpdateSystemConfigDto,
} from './dto/system-config.dto';

/** Số dòng nhật ký kiểm toán hiển thị ở khung dưới `SCR-AD-03` — `TD.03`. */
const AUDIT_PREVIEW_ROWS = 20;

/**
 * FC.LMSC.CHH — bảng điều khiển vận hành của `SCR-AD-03`.
 *
 * Hai nguyên tắc chi phối toàn bộ lớp này:
 *
 * 1. **Lưu được cả hoặc không lưu gì** (`BR.CHH.03`). Một ô hạn mức sai biên thì
 *    cả lượt bị từ chối, cấu hình đang chạy giữ nguyên. Vì vậy mọi phép kiểm
 *    chạy TRƯỚC khi mở giao dịch, và cả phần công tắc lẫn phần hạn mức nằm
 *    trong CÙNG một giao dịch.
 * 2. **Hiệu lực ngay, không khởi động lại** (`CB.07`). Không có bộ nhớ đệm nào ở
 *    đây; bên đọc (`SystemSettingsService`) đọc thẳng CSDL mỗi lần hỏi.
 */
@Injectable()
export class SystemConfigService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly health: HealthProbeService,
  ) {}

  /** Toàn bộ dữ liệu bốn khối của `SCR-AD-03` — `CB.02`. */
  async get(): Promise<SystemConfigDto> {
    const [rows, health, recentAudit] = await Promise.all([
      this.configRows(),
      this.health.probe(),
      this.recentAudit(),
    ]);

    return {
      flags: this.toFlagDtos(rows),
      quotas: this.toQuotaDtos(rows),
      health,
      recentAudit,
      updatedAt: rows.reduce<Date | null>(
        (latest, r) => (!latest || r.updated_at > latest ? r.updated_at : latest),
        null,
      ),
    };
  }

  /** Chỉ phần sức khỏe — `TD.01` nút *Kiểm tra kết nối* không cần tải lại cả trang. */
  async probeHealth() {
    return this.health.probe();
  }

  /**
   * Lưu một lượt thay đổi — `CB.05` đến `CB.07`.
   *
   * Thứ tự có chủ đích: kiểm biên mọi hạn mức → kiểm lớp trong phạm vi có thật →
   * đọc giá trị trước → mở giao dịch ghi. Ba bước đầu đều có thể làm cả lượt bị
   * từ chối, nên chúng phải xong trước khi chạm vào dữ liệu đang chạy.
   */
  async save(dto: UpdateSystemConfigDto, adminId: string): Promise<SaveConfigResultDto> {
    const quotaUpdates = this.collectQuotaUpdates(dto);
    const flagUpdates = dto.flags ?? [];

    if (quotaUpdates.length === 0 && flagUpdates.length === 0) {
      throw new PreconditionFailure('Không có thay đổi cấu hình nào được gửi lên');
    }

    // NL.01 / E-LM-08: kiểm TOÀN BỘ trước khi ghi bất cứ thứ gì.
    for (const { key, value } of quotaUpdates) {
      const spec = QUOTA_SPECS[key];
      if (!Number.isInteger(value) || value < spec.min || value > spec.max) {
        throw new AppException('E-LM-08', HttpStatus.BAD_REQUEST, key);
      }
    }

    await this.assertScopeClassesExist(flagUpdates);
    this.assertNoDuplicateFlag(flagUpdates);

    const before = await this.configRows();
    const beforeByKey = new Map(before.map((r) => [r.config_key, r]));
    const changedKeys: string[] = [];
    const trace: Record<string, { truoc: unknown; sau: unknown }> = {};

    await this.prisma.$transaction(async (tx) => {
      for (const { key, value } of quotaUpdates) {
        const old = beforeByKey.get(key);
        const oldValue = old ? old.config_value : null;
        if (oldValue === String(value)) continue;

        await tx.system_configs.upsert({
          where: { config_key: key },
          update: { config_value: String(value), updated_by: adminId, updated_at: new Date() },
          create: {
            config_key: key,
            display_name: QUOTA_SPECS[key].displayName,
            config_value: String(value),
            scope_mode: config_scope_mode.ALL,
            updated_by: adminId,
          },
        });

        changedKeys.push(key);
        trace[key] = { truoc: oldValue, sau: String(value) };
      }

      for (const flag of flagUpdates) {
        const old = beforeByKey.get(flag.key);
        const oldValue = old?.config_value ?? null;
        const oldMode = old?.scope_mode ?? null;
        const oldScope = (old?.system_config_class_scopes ?? []).map((s) => s.class_id).sort();

        const newMode = flag.scopeMode ?? old?.scope_mode ?? config_scope_mode.ALL;
        // Phạm vi toàn trường thì danh sách lớp phải RỖNG, kể cả khi Quản trị
        // viên vẫn gửi kèm danh sách cũ: để sót danh sách lại thì lần sau chuyển
        // về CUSTOM sẽ áp một phạm vi không ai chọn.
        const newScope =
          newMode === config_scope_mode.CUSTOM
            ? [...new Set(flag.scopeClassIds ?? oldScope)].sort()
            : [];

        const sameValue = oldValue === String(flag.enabled);
        const sameMode = oldMode === newMode;
        const sameScope =
          oldScope.length === newScope.length && oldScope.every((id, i) => id === newScope[i]);
        if (sameValue && sameMode && sameScope) continue;

        await tx.system_configs.upsert({
          where: { config_key: flag.key },
          update: {
            config_value: String(flag.enabled),
            scope_mode: newMode,
            updated_by: adminId,
            updated_at: new Date(),
          },
          create: {
            config_key: flag.key,
            display_name: AI_FLAG_DISPLAY[flag.key],
            config_value: String(flag.enabled),
            scope_mode: newMode,
            updated_by: adminId,
          },
        });

        // Phạm vi là quan hệ nhiều-nhiều không có khóa thay thế nên đặt lại cả
        // tập: xóa rồi chèn. Rẻ (vài dòng) và không phải so từng phần tử.
        await tx.system_config_class_scopes.deleteMany({ where: { config_key: flag.key } });
        if (newScope.length > 0) {
          await tx.system_config_class_scopes.createMany({
            data: newScope.map((class_id) => ({ config_key: flag.key, class_id })),
          });
        }

        changedKeys.push(flag.key);
        trace[flag.key] = {
          truoc: { bat: oldValue, pham_vi: oldMode, lop: oldScope },
          sau: { bat: String(flag.enabled), pham_vi: newMode, lop: newScope },
        };
      }

      if (changedKeys.length > 0) {
        // BR.CHH.03: ĐÚNG MỘT dòng kiểm toán cho cả lượt bấm Lưu, kèm giá trị
        // trước và sau của mọi khóa vừa đổi.
        await this.audit.record(
          {
            action: AUDIT_ACTIONS.CONFIG_UPDATE,
            targetEntity: AUDIT_ENTITIES.SYSTEM_CONFIG,
            actorId: adminId,
            details: { khoa_doi: changedKeys, thay_doi: trace as Prisma.InputJsonValue },
          },
          tx,
        );
      }
    });

    return {
      message:
        changedKeys.length > 0
          ? 'Đã lưu và áp dụng thay đổi cấu hình hệ thống thành công!'
          : 'Cấu hình gửi lên trùng với cấu hình đang chạy, không có gì phải lưu.',
      changedKeys,
      config: await this.get(),
    };
  }

  // ──────────────── Phần dùng nội bộ ────────────────

  private collectQuotaUpdates(dto: UpdateSystemConfigDto): Array<{ key: QuotaKey; value: number }> {
    const out: Array<{ key: QuotaKey; value: number }> = [];
    for (const key of QUOTA_KEYS) {
      const value = dto[key];
      if (value !== undefined) out.push({ key, value });
    }
    return out;
  }

  private assertNoDuplicateFlag(flags: UpdateFlagDto[]): void {
    const seen = new Set<string>();
    for (const f of flags) {
      if (seen.has(f.key)) {
        throw new PreconditionFailure(`Công tắc ${f.key} được gửi lên hai lần trong cùng một lượt lưu`);
      }
      seen.add(f.key);
    }
  }

  /**
   * Mọi lớp trong phạm vi thử nghiệm phải tồn tại.
   *
   * Không kiểm thì một mã lớp gõ sai sẽ nằm im trong phạm vi và công tắc trông
   * như đã bật cho lớp nào đó, trong khi thực tế không áp cho ai.
   */
  private async assertScopeClassesExist(flags: UpdateFlagDto[]): Promise<void> {
    const ids = [
      ...new Set(
        flags
          .filter((f) => f.scopeMode === config_scope_mode.CUSTOM)
          .flatMap((f) => f.scopeClassIds ?? []),
      ),
    ];
    if (ids.length === 0) return;

    const found = await this.prisma.course_classes.count({ where: { id: { in: ids } } });
    if (found !== ids.length) {
      throw new PreconditionFailure(
        'Phạm vi áp dụng có mã lớp học phần không tồn tại',
        HttpStatus.NOT_FOUND,
      );
    }
  }

  private configRows() {
    return this.prisma.system_configs.findMany({
      include: {
        system_config_class_scopes: {
          include: {
            course_classes: {
              select: {
                id: true,
                class_code: true,
                name: true,
                semesters: { select: { code: true } },
              },
            },
          },
        },
      },
    });
  }

  private toFlagDtos(rows: Awaited<ReturnType<typeof this.configRows>>): AiFlagDto[] {
    const byKey = new Map(rows.map((r) => [r.config_key, r]));

    return AI_FLAG_KEYS.map((key: AiFlagKey) => {
      const row = byKey.get(key);
      return {
        key,
        displayName: row?.display_name ?? AI_FLAG_DISPLAY[key],
        // Chưa có dòng cấu hình thì BẬT — khớp mặc định ở `FC.LMSC.CHH.02`.
        enabled: row ? row.config_value === 'true' : true,
        scopeMode: row?.scope_mode ?? config_scope_mode.ALL,
        scopeClasses: (row?.system_config_class_scopes ?? []).map((s) => ({
          id: s.course_classes.id,
          classCode: s.course_classes.class_code,
          name: s.course_classes.name,
          semesterCode: s.course_classes.semesters.code,
        })),
      };
    });
  }

  private toQuotaDtos(rows: Awaited<ReturnType<typeof this.configRows>>): QuotaDto[] {
    const byKey = new Map(rows.map((r) => [r.config_key, r]));

    return QUOTA_KEYS.map((key: QuotaKey) => {
      const spec = QUOTA_SPECS[key];
      const raw = byKey.get(key)?.config_value;
      const parsed = raw === undefined ? NaN : Number.parseInt(raw, 10);
      const value = Number.isInteger(parsed) ? parsed : spec.default;

      return {
        key,
        displayName: byKey.get(key)?.display_name ?? spec.displayName,
        unit: spec.unit,
        value,
        min: spec.min,
        max: spec.max,
        default: spec.default,
      };
    });
  }

  private async recentAudit() {
    const rows = await this.prisma.audit_logs.findMany({
      orderBy: { created_at: 'desc' },
      take: AUDIT_PREVIEW_ROWS,
      include: { user_accounts: { select: { login_code: true, full_name: true } } },
    });

    return rows.map((r) => ({
      id: r.id,
      action: r.action,
      targetEntity: r.target_entity,
      targetId: r.target_id,
      actorCode: r.user_accounts?.login_code ?? null,
      actorName: r.user_accounts?.full_name ?? null,
      createdAt: r.created_at,
    }));
  }
}
