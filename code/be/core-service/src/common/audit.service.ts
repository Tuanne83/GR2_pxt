import { Injectable } from '@nestjs/common';
import { Prisma, actor_type } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { AuditAction } from './audit-actions';

export interface AuditEntry {
  action: AuditAction;
  targetEntity: string;
  targetId?: string;
  /** Tài khoản thực hiện. Để trống khi hệ thống tự làm (job, tiến trình ngầm). */
  actorId?: string;
  actorType?: actor_type;
  /** Chi tiết trạng thái trước/sau. KHÔNG được chứa mật khẩu (`BR-12`). */
  details?: Prisma.InputJsonValue;
}

/**
 * Ghi nhật ký kiểm toán — `BR-12` của `MD.AUTH`.
 *
 * Nhận `tx` để ghi TRONG cùng giao dịch với thao tác nghiệp vụ. `FC.AUTH.DMK.CB.04`
 * yêu cầu đổi mật khẩu và ghi vết nằm trong một giao dịch nguyên tử — tách ra hai
 * giao dịch sẽ có lúc mật khẩu đã đổi mà không còn dấu vết ai đổi.
 */
@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async record(entry: AuditEntry, tx?: Prisma.TransactionClient): Promise<void> {
    const client = tx ?? this.prisma;
    await client.audit_logs.create({
      data: {
        id: randomUUID(),
        actor_id: entry.actorId ?? null,
        actor_type: entry.actorType ?? actor_type.user,
        action: entry.action,
        target_entity: entry.targetEntity,
        target_id: entry.targetId ?? null,
        details: entry.details,
      },
    });
  }
}
