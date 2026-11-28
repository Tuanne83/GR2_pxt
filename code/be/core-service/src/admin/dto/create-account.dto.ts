import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';
import { user_role, user_status } from '@prisma/client';

/** Cắt khoảng trắng hai đầu — `FC.AUTH.CPT.CB.05` chuẩn hóa đầu vào trước khi xét. */
const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

/**
 * Cấp phát tài khoản đơn lẻ — `FC.AUTH.CPT.CB.03` đến `CB.05`.
 *
 * Luồng nhập hàng loạt từ tệp bảng tính (`TD.01`) KHÔNG nằm trong phạm vi GR2
 * — xem `docs/_shared/sprint-roadmap2.md` Mục 0.
 */
export class CreateAccountDto {
  @ApiProperty({ enum: user_role, description: 'Vai trò tài khoản', example: user_role.student })
  @IsEnum(user_role)
  role!: user_role;

  @ApiProperty({ description: 'Họ và tên', maxLength: 100, example: 'Nguyễn Văn An' })
  @IsString()
  @Transform(trim)
  @MinLength(2)
  @MaxLength(100)
  fullName!: string;

  @ApiProperty({
    description: 'Mã định danh học vụ (MSSV / MSGV / Mã Admin), duy nhất toàn hệ thống',
    maxLength: 50,
    example: '20210001',
  })
  @IsString()
  @Transform(trim)
  @IsNotEmpty()
  @MaxLength(50)
  loginCode!: string;

  @ApiProperty({
    description: 'Email tổ chức, duy nhất toàn hệ thống',
    maxLength: 150,
    example: 'an.nv210001@sis.hust.edu.vn',
  })
  // Hạ chữ thường trước khi kiểm định: đăng nhập đối chiếu email không phân
  // biệt hoa thường, nên lưu hai dạng viết khác nhau của cùng một hòm thư sẽ
  // tạo ra hai tài khoản mà người dùng tưởng là một.
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail({}, { message: 'Email tổ chức không đúng định dạng' })
  @MaxLength(150)
  email!: string;

  @ApiProperty({ description: 'Mã Khoa / Viện trực thuộc' })
  @IsUUID()
  departmentId!: string;

  @ApiProperty({
    description: 'Mật khẩu khởi tạo bàn giao cho người dùng — 9 đến 64 ký tự, không khoảng trắng',
    maxLength: 64,
    example: 'Tam@2026xyz1',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  initialPassword!: string;

  @ApiPropertyOptional({
    description: 'Tạo thông báo nội bộ chào mừng khi người dùng đăng nhập lần đầu',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  createWelcomeNotification?: boolean;
}

/** Kết quả cấp phát — `FC.AUTH.CPT.CB.07`. */
export class CreateAccountResultDto {
  @ApiProperty({ example: 'Đã cấp phát tài khoản 20210001 thành công!' })
  message!: string;

  @ApiProperty() id!: string;
  @ApiProperty() loginCode!: string;
  @ApiProperty() fullName!: string;
  @ApiProperty() email!: string;
  @ApiProperty({ enum: user_role }) role!: user_role;
  @ApiProperty({ description: 'Tên Khoa / Viện trực thuộc' }) departmentName!: string;

  @ApiProperty({
    enum: user_status,
    description: 'Luôn là Chờ kích hoạt — tài khoản mới bắt buộc đổi mật khẩu lần đầu',
  })
  status!: user_status;

  @ApiProperty({ description: 'Hạn hiệu lực mật khẩu khởi tạo — 30 ngày kể từ lúc cấp phát' })
  tempPasswordExpiresAt!: Date;

  @ApiProperty({ description: 'Đã tạo thông báo nội bộ chào mừng hay chưa' })
  welcomeNotificationCreated!: boolean;
}
