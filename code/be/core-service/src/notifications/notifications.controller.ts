import { Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { NotificationsService } from './notifications.service';
import {
  ListNotificationsQueryDto,
  MarkReadResultDto,
  NotificationListDto,
} from './dto/notifications.dto';

/**
 * Trung tâm thông báo nội bộ trên thanh điều hướng của `SCR-02` và `SCR-03`.
 *
 * Không gắn `@Roles`: cả ba vai trò đều có hộp thư riêng. Phạm vi dữ liệu được
 * chặn bằng `recipient_id` của người gọi, không bằng vai trò.
 */
@ApiTags('Thông báo nội bộ (FC.LMSC.KGL)')
@ApiBearerAuth()
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  @ApiOperation({
    summary: 'Hộp thư thông báo của người đang đăng nhập',
    description:
      'Mới nhất lên đầu. `unreadCount` đếm trên toàn hộp thư nên dùng được cho con số đỏ trên ' +
      'biểu tượng chuông, kể cả khi danh sách đang lọc hoặc bị giới hạn số dòng.',
  })
  @ApiResponse({ status: 200, type: NotificationListDto })
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListNotificationsQueryDto,
  ): Promise<NotificationListDto> {
    return this.notifications.list(user.userId, query);
  }

  @Post('read-all')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Đánh dấu tất cả thông báo là đã đọc' })
  @ApiResponse({ status: 200, type: MarkReadResultDto })
  markAllRead(@CurrentUser() user: AuthenticatedUser): Promise<MarkReadResultDto> {
    return this.notifications.markAllRead(user.userId);
  }

  @Post(':notificationId/read')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Đánh dấu một thông báo là đã đọc',
    description:
      'Bấm lại lần hai không phải lỗi và không làm bộ đếm chưa đọc lệch — `markedCount` trả về 0.',
  })
  @ApiResponse({ status: 200, type: MarkReadResultDto })
  @ApiResponse({ status: 404, description: 'Thông báo không tồn tại hoặc không thuộc hộp thư của bạn' })
  markRead(
    @Param('notificationId', ParseUUIDPipe) notificationId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<MarkReadResultDto> {
    return this.notifications.markRead(notificationId, user.userId);
  }
}
