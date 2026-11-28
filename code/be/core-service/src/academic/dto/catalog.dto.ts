import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsDateString,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

/**
 * FC.LMSC.DMH — danh mục Khoa/Viện, Học kỳ và Môn học gốc.
 *
 * Mã danh mục được chuẩn hóa **viết hoa và cắt khoảng trắng** ngay ở tầng đầu
 * vào (`BR.DMH.01`). Làm ở đây chứ không ở tầng nghiệp vụ để mọi phép kiểm
 * trùng về sau đều so trên cùng một dạng, không phải nhớ chuẩn hóa lại.
 */
const upperCode = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toUpperCase() : value;

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

// ──────────────── Khoa / Viện ────────────────

export class CreateDepartmentDto {
  @ApiProperty({ description: 'Mã Khoa / Viện', maxLength: 20, example: 'SOICT' })
  @IsString()
  @Transform(upperCode)
  @IsNotEmpty()
  @MaxLength(20)
  code!: string;

  @ApiProperty({
    description: 'Tên Khoa / Viện',
    maxLength: 200,
    example: 'Trường Công nghệ Thông tin và Truyền thông',
  })
  @IsString()
  @Transform(trim)
  @MinLength(2)
  @MaxLength(200)
  name!: string;
}

export class UpdateDepartmentDto {
  @ApiPropertyOptional({ maxLength: 20 })
  @IsOptional()
  @IsString()
  @Transform(upperCode)
  @IsNotEmpty()
  @MaxLength(20)
  code?: string;

  @ApiPropertyOptional({ maxLength: 200 })
  @IsOptional()
  @IsString()
  @Transform(trim)
  @MinLength(2)
  @MaxLength(200)
  name?: string;
}

export class DepartmentDto {
  @ApiProperty() id!: string;
  @ApiProperty() code!: string;
  @ApiProperty() name!: string;

  @ApiProperty({
    description:
      'Số tài khoản và môn học đang trỏ tới Khoa/Viện này. Lớn hơn 0 thì không xóa được (`E-LM-03`).',
  })
  referenceCount!: number;
}

// ──────────────── Học kỳ ────────────────

export class CreateSemesterDto {
  @ApiProperty({ description: 'Mã học kỳ', maxLength: 20, example: '2025.2' })
  @IsString()
  @Transform(upperCode)
  @IsNotEmpty()
  @MaxLength(20)
  code!: string;

  @ApiProperty({ maxLength: 100, example: 'Học kỳ 2 năm học 2025-2026' })
  @IsString()
  @Transform(trim)
  @MinLength(2)
  @MaxLength(100)
  name!: string;

  @ApiProperty({ description: 'Ngày bắt đầu (YYYY-MM-DD)', example: '2026-02-01' })
  @IsDateString()
  startDate!: string;

  @ApiProperty({ description: 'Ngày kết thúc (YYYY-MM-DD)', example: '2026-06-30' })
  @IsDateString()
  endDate!: string;

  @ApiPropertyOptional({
    description: 'Đặt làm Học kỳ hiện hành. Bật cờ này sẽ tự gỡ cờ của học kỳ cũ.',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  isCurrent?: boolean;
}

export class UpdateSemesterDto {
  @ApiPropertyOptional({ maxLength: 20 })
  @IsOptional()
  @IsString()
  @Transform(upperCode)
  @IsNotEmpty()
  @MaxLength(20)
  code?: string;

  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional()
  @IsString()
  @Transform(trim)
  @MinLength(2)
  @MaxLength(100)
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isCurrent?: boolean;
}

export class SemesterDto {
  @ApiProperty() id!: string;
  @ApiProperty() code!: string;
  @ApiProperty() name!: string;
  @ApiProperty() startDate!: Date;
  @ApiProperty() endDate!: Date;
  @ApiProperty({ description: 'Học kỳ hiện hành — tối đa một học kỳ mang cờ này' })
  isCurrent!: boolean;
  @ApiProperty({ description: 'Số lớp học phần đã mở trong học kỳ này' })
  classCount!: number;
}

// ──────────────── Môn học gốc ────────────────

export class CreateCourseDto {
  @ApiProperty({ description: 'Mã môn học / học phần gốc', maxLength: 20, example: 'IT4010' })
  @IsString()
  @Transform(upperCode)
  @IsNotEmpty()
  @MaxLength(20)
  code!: string;

  @ApiProperty({ maxLength: 200, example: 'Mạng máy tính' })
  @IsString()
  @Transform(trim)
  @MinLength(2)
  @MaxLength(200)
  name!: string;

  @ApiProperty({ description: 'Số tín chỉ — số nguyên từ 1 đến 10', minimum: 1, maximum: 10 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10)
  credits!: number;

  @ApiProperty({ description: 'Khoa / Viện quản lý' })
  @IsUUID()
  departmentId!: string;

  @ApiPropertyOptional({ description: 'Mô tả đề cương tóm tắt' })
  @IsOptional()
  @IsString()
  @Transform(trim)
  @MaxLength(2000)
  description?: string;
}

export class UpdateCourseDto {
  @ApiPropertyOptional({
    description:
      'Mã môn học. KHÔNG sửa được sau khi môn đã có lớp học phần kế thừa (`BR.DMH.03`).',
    maxLength: 20,
  })
  @IsOptional()
  @IsString()
  @Transform(upperCode)
  @IsNotEmpty()
  @MaxLength(20)
  code?: string;

  @ApiPropertyOptional({ maxLength: 200 })
  @IsOptional()
  @IsString()
  @Transform(trim)
  @MinLength(2)
  @MaxLength(200)
  name?: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10)
  credits?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  departmentId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Transform(trim)
  @MaxLength(2000)
  description?: string;
}

export class CourseDto {
  @ApiProperty() id!: string;
  @ApiProperty() code!: string;
  @ApiProperty() name!: string;
  @ApiProperty() credits!: number;
  @ApiProperty() departmentId!: string;
  @ApiProperty() departmentName!: string;
  @ApiProperty({ required: false, nullable: true }) description!: string | null;

  @ApiProperty({ description: 'Số lớp học phần đã mở từ môn này' })
  classCount!: number;

  @ApiProperty({ description: 'Số chương trong danh mục chương của môn' })
  topicCount!: number;
}

export class ListCoursesQueryDto {
  @ApiPropertyOptional({ description: 'Tìm theo mã môn hoặc tên môn' })
  @IsOptional()
  @IsString()
  @Transform(trim)
  @MaxLength(200)
  keyword?: string;

  @ApiPropertyOptional({ description: 'Lọc theo Khoa / Viện quản lý' })
  @IsOptional()
  @IsUUID()
  departmentId?: string;
}
