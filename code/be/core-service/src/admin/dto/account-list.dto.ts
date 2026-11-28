import { ApiProperty } from '@nestjs/swagger';
import { user_role, user_status } from '@prisma/client';

/** Một dòng trong bảng danh sách tài khoản — `FC.AUTH.QLT.03`. */
export class AccountListItemDto {
  @ApiProperty() id!: string;
  @ApiProperty({ description: 'Mã định danh (MSSV / MSGV / Mã Admin)' }) loginCode!: string;
  @ApiProperty() fullName!: string;
  @ApiProperty() email!: string;
  @ApiProperty({ enum: user_role }) role!: user_role;
  @ApiProperty({ description: 'Mã Khoa / Viện trực thuộc' }) departmentId!: string;
  @ApiProperty({ description: 'Tên Khoa / Viện trực thuộc' }) departmentName!: string;

  @ApiProperty({
    enum: user_status,
    description: 'Huy hiệu trạng thái — `FC.AUTH.QLT.04`: active / pending_activation / locked',
  })
  status!: user_status;

  @ApiProperty({
    description: 'Thời điểm đăng nhập gần nhất. Để trống khi chưa đăng nhập lần nào.',
    required: false,
    nullable: true,
  })
  lastLoginAt!: Date | null;

  @ApiProperty({
    description: 'Hạn hiệu lực của mật khẩu tạm. Chỉ có nghĩa với tài khoản Chờ kích hoạt.',
    required: false,
    nullable: true,
  })
  tempPasswordExpiresAt!: Date | null;

  @ApiProperty({ description: 'Thời điểm tạo tài khoản' }) createdAt!: Date;
}

/** Thẻ thống kê tổng quan — `FC.AUTH.QLT.01`, hiển thị ở `CB.02`. */
export class AccountStatsDto {
  @ApiProperty({ description: 'Tổng số tài khoản' }) total!: number;
  @ApiProperty({ description: 'Số tài khoản Sinh viên' }) students!: number;

  @ApiProperty({
    description:
      'Số Sinh viên ĐANG HOẠT ĐỘNG — khác `students` ở chỗ không tính tài khoản chờ kích hoạt ' +
      'hoặc đã khóa. Thẻ thống kê trên SCR-AD-01 hiển thị con số này.',
  })
  activeStudents!: number;
  @ApiProperty({ description: 'Số tài khoản Giảng viên' }) instructors!: number;
  @ApiProperty({ description: 'Số tài khoản Chờ kích hoạt' }) pendingActivation!: number;
  @ApiProperty({ description: 'Số tài khoản Đã khóa' }) locked!: number;
}

/**
 * Kết quả tra cứu — `CB.02` và `CB.04`.
 *
 * Thẻ thống kê đếm trên TOÀN BỘ tài khoản, không theo bộ lọc đang áp: `CB.02`
 * mô tả nó là "thống kê tổng quan", đổi theo bộ lọc thì mất ý nghĩa tổng quan.
 */
export class AccountListDto {
  @ApiProperty({ type: AccountStatsDto }) stats!: AccountStatsDto;
  @ApiProperty({ type: [AccountListItemDto] }) items!: AccountListItemDto[];
  @ApiProperty({ description: 'Tổng số dòng khớp điều kiện lọc' }) totalItems!: number;
  @ApiProperty() page!: number;
  @ApiProperty() pageSize!: number;
}
