import { Module } from '@nestjs/common';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';

/**
 * Kênh thông báo nội bộ dùng chung — `BR.KGL.03`, `BR-11` của `MD.LMSC`.
 *
 * Tách thành mô-đun riêng vì mọi phân hệ đều gửi thông báo (phân lớp, AI sinh
 * xong đề, công bố điểm) nhưng việc ĐỌC hộp thư là một chức năng độc lập của
 * thanh điều hướng, không thuộc phân hệ nào.
 *
 * Xuất `NotificationsService` để `FC.LMSC.KGL` lấy bộ đếm chưa đọc cho `SCR-02`.
 */
@Module({
  controllers: [NotificationsController],
  providers: [NotificationsService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
