import { HttpStatus, Injectable } from '@nestjs/common';
import { PreconditionFailure } from '../common/precondition.exception';
import { PrismaService } from '../prisma/prisma.service';
import {
  ListNotificationsQueryDto,
  MarkReadResultDto,
  NotificationDto,
  NotificationListDto,
} from './dto/notifications.dto';

const DEFAULT_LIMIT = 20;

/**
 * Trung tâm thông báo nội bộ — `FC.LMSC.KGL.TD.02`, `BR.KGL.03`.
 *
 * Mọi điểm cuối ở đây chỉ đụng tới hộp thư CỦA CHÍNH người gọi: bộ lọc luôn
 * mang `recipient_id`, kể cả khi đã có mã định danh của dòng thông báo. Lọc theo
 * mã dòng rồi mới so người nhận sẽ để lọt việc một người đánh dấu đã đọc thông
 * báo của người khác.
 *
 * KHÔNG có điểm cuối tạo thông báo: thông báo là hệ quả của một sự kiện nghiệp
 * vụ (phân lớp, kết thúc lớp, cấp tài khoản) nên do chính chức năng gây ra sự
 * kiện ấy ghi, trong cùng giao dịch với nó.
 */
@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string, query: ListNotificationsQueryDto): Promise<NotificationListDto> {
    const unreadOnly = query.unreadOnly === 'true';
    const where = { recipient_id: userId, ...(unreadOnly ? { is_read: false } : {}) };

    const [rows, totalItems, unreadCount] = await Promise.all([
      this.prisma.notifications.findMany({
        where,
        // Mới nhất lên đầu — `FC.LMSC.KGL.14`.
        orderBy: { created_at: 'desc' },
        take: query.limit ?? DEFAULT_LIMIT,
        include: { course_classes: { select: { class_code: true } } },
      }),
      this.prisma.notifications.count({ where }),
      this.unreadCount(userId),
    ]);

    return { unreadCount, totalItems, items: rows.map(toDto) };
  }

  /**
   * Đánh dấu một thông báo là đã đọc — `TD.02`.
   *
   * Đọc lại một thông báo đã đọc KHÔNG phải lỗi, nhưng cũng không được giảm bộ
   * đếm lần nữa: `updateMany` kèm điều kiện `is_read: false` lo cả hai việc —
   * nó trả về số dòng thật sự đổi, nên bấm hai lần vẫn ra đúng bộ đếm.
   */
  async markRead(notificationId: string, userId: string): Promise<MarkReadResultDto> {
    const owned = await this.prisma.notifications.findFirst({
      where: { id: notificationId, recipient_id: userId },
      select: { id: true },
    });
    if (!owned) {
      throw new PreconditionFailure('Không tìm thấy thông báo', HttpStatus.NOT_FOUND);
    }

    const { count } = await this.prisma.notifications.updateMany({
      where: { id: notificationId, recipient_id: userId, is_read: false },
      data: { is_read: true, read_at: new Date() },
    });

    return {
      message: count > 0 ? 'Đã đánh dấu thông báo là đã đọc.' : 'Thông báo này đã đọc trước đó.',
      markedCount: count,
      unreadCount: await this.unreadCount(userId),
    };
  }

  /** Nút *Đánh dấu tất cả đã đọc* — `TD.02`. */
  async markAllRead(userId: string): Promise<MarkReadResultDto> {
    const { count } = await this.prisma.notifications.updateMany({
      where: { recipient_id: userId, is_read: false },
      data: { is_read: true, read_at: new Date() },
    });

    return {
      message:
        count > 0
          ? `Đã đánh dấu ${count} thông báo là đã đọc.`
          : 'Không còn thông báo nào chưa đọc.',
      markedCount: count,
      unreadCount: 0,
    };
  }

  unreadCount(userId: string): Promise<number> {
    return this.prisma.notifications.count({
      where: { recipient_id: userId, is_read: false },
    });
  }
}

function toDto(row: {
  id: string;
  type: string;
  title: string;
  content: string;
  link_target: string | null;
  class_id: string | null;
  is_read: boolean;
  read_at: Date | null;
  created_at: Date;
  course_classes: { class_code: string } | null;
}): NotificationDto {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    content: row.content,
    linkTarget: row.link_target,
    classId: row.class_id,
    classCode: row.course_classes?.class_code ?? null,
    isRead: row.is_read,
    readAt: row.read_at,
    createdAt: row.created_at,
  };
}
