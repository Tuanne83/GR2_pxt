import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBooleanString, IsInt, IsOptional, Max, Min } from 'class-validator';

export class NotificationDto {
  @ApiProperty() id!: string;
  @ApiProperty({ example: 'CLASS_ASSIGNED', description: 'Loại sự kiện, dùng để chọn biểu tượng' })
  type!: string;
  @ApiProperty() title!: string;
  @ApiProperty() content!: string;
  @ApiPropertyOptional({
    example: '/classes/f8604b67-efa9-4e66-8c77-1c5f0367f0c8',
    description: 'Đường dẫn nội bộ để điều hướng khi bấm vào dòng thông báo',
  })
  linkTarget?: string | null;
  @ApiPropertyOptional({ description: 'Lớp học phần liên quan, rỗng với thông báo cấp hệ thống' })
  classId?: string | null;
  @ApiPropertyOptional() classCode?: string | null;
  @ApiProperty() isRead!: boolean;
  @ApiPropertyOptional() readAt?: Date | null;
  @ApiProperty() createdAt!: Date;
}

export class NotificationListDto {
  @ApiProperty({
    description: 'Số thông báo CHƯA ĐỌC của toàn bộ hộp thư, không phụ thuộc bộ lọc hay phân trang',
  })
  unreadCount!: number;
  @ApiProperty({ type: [NotificationDto] }) items!: NotificationDto[];
  @ApiProperty({ description: 'Tổng số thông báo khớp bộ lọc' }) totalItems!: number;
}

export class ListNotificationsQueryDto {
  @ApiPropertyOptional({ description: 'Chỉ lấy thông báo chưa đọc' })
  @IsOptional()
  @IsBooleanString()
  unreadOnly?: string;

  @ApiPropertyOptional({ default: 20, maximum: 100 })
  @IsOptional()
  @Transform(({ value }) => Number.parseInt(String(value), 10))
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class MarkReadResultDto {
  @ApiProperty({ example: 'Đã đánh dấu 3 thông báo là đã đọc.' }) message!: string;
  @ApiProperty({ description: 'Số dòng thực sự chuyển từ Chưa đọc sang Đã đọc' })
  markedCount!: number;
  @ApiProperty({ description: 'Bộ đếm chưa đọc sau thao tác' }) unreadCount!: number;
}
