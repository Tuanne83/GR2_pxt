import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { Transform } from 'class-transformer';

/** Dữ liệu đăng nhập — `FC.AUTH.DNH.01` và `FC.AUTH.DNH.02`. */
export class LoginDto {
  @ApiProperty({
    description: 'Email tổ chức hoặc Mã định danh học vụ (MSSV / MSGV / Mã Admin)',
    maxLength: 150,
    example: '20210001',
  })
  @IsString()
  // Cắt khoảng trắng hai đầu theo FC.AUTH.DNH.CB.03
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsNotEmpty()
  @MaxLength(150)
  identifier!: string;

  @ApiProperty({ description: 'Mật khẩu', maxLength: 64 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  password!: string;
}
