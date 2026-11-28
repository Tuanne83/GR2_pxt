import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

/**
 * Sửa thông tin hành chính của tài khoản — `FC.AUTH.QLT.TD.03`.
 *
 * Chỉ nhận Họ và tên cùng Khoa / Viện. Mã định danh và Vai trò KHÔNG có mặt ở
 * đây một cách có chủ đích (`BR.QLT.02`): đổi chúng sẽ phá tính toàn vẹn của sổ
 * điểm và nhật ký học vụ đã phát sinh. `ValidationPipe` đang bật
 * `forbidNonWhitelisted` nên gửi thêm `loginCode` hay `role` sẽ bị chặn thẳng,
 * không âm thầm bỏ qua.
 */
export class UpdateAccountDto {
  @ApiPropertyOptional({ description: 'Họ và tên mới', maxLength: 150 })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @MinLength(2)
  @MaxLength(150)
  fullName?: string;

  @ApiPropertyOptional({ description: 'Mã Khoa / Viện trực thuộc mới' })
  @IsOptional()
  @IsUUID()
  departmentId?: string;
}

/** Kết quả sửa thông tin — `TD.03`. */
export class UpdateAccountResultDto {
  @ApiProperty({ example: 'Đã cập nhật thông tin tài khoản thành công!' })
  message!: string;

  @ApiProperty({ description: 'Mã định danh — không đổi được, trả về để giao diện đối chiếu dòng' })
  loginCode!: string;

  @ApiProperty() fullName!: string;
  @ApiProperty({ description: 'Mã Khoa / Viện sau khi cập nhật' }) departmentId!: string;
  @ApiProperty({ description: 'Tên Khoa / Viện sau khi cập nhật' }) departmentName!: string;
}
