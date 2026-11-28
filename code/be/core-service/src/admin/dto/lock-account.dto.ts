import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { user_status } from '@prisma/client';

/** Xác nhận khóa tài khoản — `FC.AUTH.QLT.TD.01`, ô lý do của `FC.AUTH.QLT.06`. */
export class LockAccountDto {
  @ApiPropertyOptional({
    description: 'Lý do khóa — tùy chọn, lưu vào nhật ký kiểm toán',
    maxLength: 350,
    example: 'Sinh viên đã thôi học từ học kỳ 2025.2',
  })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @MaxLength(350)
  reason?: string;
}

/** Kết quả khóa / mở khóa tài khoản — `TD.01` và `TD.02`. */
export class AccountStatusResultDto {
  @ApiProperty({ example: 'Đã mở khóa tài khoản thành công!' })
  message!: string;

  @ApiProperty({ description: 'Mã định danh của tài khoản vừa đổi trạng thái' })
  loginCode!: string;

  @ApiProperty({ enum: user_status, description: 'Trạng thái trước thao tác' })
  statusBefore!: user_status;

  @ApiProperty({ enum: user_status, description: 'Trạng thái sau thao tác' })
  statusAfter!: user_status;

  @ApiProperty({
    description:
      'Số phiên đang mở đã bị thu hồi. Luồng mở khóa luôn là 0 — mở khóa không tạo ' +
      'cũng không cần ngắt phiên nào.',
  })
  revokedSessions!: number;
}
