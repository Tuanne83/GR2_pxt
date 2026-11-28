import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';
import { user_role, user_status } from '@prisma/client';

/**
 * Điều kiện tra cứu danh sách tài khoản — `FC.AUTH.QLT.CB.03` và `FC.AUTH.QLT.02`.
 *
 * Bỏ trống một bộ lọc nghĩa là *Tất cả* — giao diện không cần gửi giá trị giả
 * cho mục *Tất cả*, chỉ cần không gửi tham số đó.
 */
export class ListAccountsQueryDto {
  @ApiPropertyOptional({
    description: 'Từ khóa tìm theo Họ và tên, Mã định danh hoặc Email tổ chức',
    maxLength: 150,
    example: 'Nguyễn',
  })
  @IsOptional()
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @MaxLength(150)
  keyword?: string;

  @ApiPropertyOptional({ enum: user_role, description: 'Lọc theo Vai trò. Bỏ trống = Tất cả.' })
  @IsOptional()
  @IsEnum(user_role)
  role?: user_role;

  @ApiPropertyOptional({ description: 'Lọc theo Khoa / Viện. Bỏ trống = Tất cả.' })
  @IsOptional()
  @IsUUID()
  departmentId?: string;

  @ApiPropertyOptional({
    enum: user_status,
    description: 'Lọc theo Trạng thái tài khoản. Bỏ trống = Tất cả.',
  })
  @IsOptional()
  @IsEnum(user_status)
  status?: user_status;

  @ApiPropertyOptional({ description: 'Trang, đếm từ 1', default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({
    description: 'Số dòng mỗi trang — mặc định 20 theo `FC.AUTH.QLT.03`',
    default: 20,
    maximum: 100,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number;
}
