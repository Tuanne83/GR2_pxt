import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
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
import { class_status, user_status } from '@prisma/client';

/** FC.LMSC.MLH — mở lớp học phần và phân công giảng viên. */

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

/** `BR.MLH.02`: sĩ số tối đa là số nguyên từ 1 đến 300, mặc định 60. */
export const MAX_STUDENTS_MIN = 1;
export const MAX_STUDENTS_MAX = 300;
export const MAX_STUDENTS_DEFAULT = 60;

export class OpenClassDto {
  @ApiProperty({ description: 'Học kỳ đào tạo' })
  @IsUUID()
  semesterId!: string;

  @ApiProperty({ description: 'Môn học gốc. Khoa/Viện quản lý được suy ra từ đây.' })
  @IsUUID()
  courseId!: string;

  @ApiProperty({ description: 'Mã lớp học phần', maxLength: 30, example: 'IT4010-01' })
  @IsString()
  @Transform(trim)
  @IsNotEmpty()
  @MaxLength(30)
  classCode!: string;

  @ApiProperty({
    description: 'Tên hiển thị lớp học',
    maxLength: 200,
    example: 'Lớp Mạng máy tính — Thứ 2 Kíp 2',
  })
  @IsString()
  @Transform(trim)
  @MinLength(2)
  @MaxLength(200)
  name!: string;

  @ApiProperty({ description: 'Giảng viên phụ trách chính — đúng một người' })
  @IsUUID()
  instructorId!: string;

  @ApiPropertyOptional({ maxLength: 100, example: 'Thứ 2 (Tiết 3-5)' })
  @IsOptional()
  @IsString()
  @Transform(trim)
  @MaxLength(100)
  schedule?: string;

  @ApiPropertyOptional({ maxLength: 50, example: 'D9-401' })
  @IsOptional()
  @IsString()
  @Transform(trim)
  @MaxLength(50)
  room?: string;

  @ApiPropertyOptional({ description: 'Sĩ số tối đa', default: MAX_STUDENTS_DEFAULT, minimum: 1, maximum: 300 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(MAX_STUDENTS_MIN)
  @Max(MAX_STUDENTS_MAX)
  maxStudents?: number;

  @ApiPropertyOptional({ description: 'Bật Trợ giảng ảo RAG cho lớp này', default: true })
  @IsOptional()
  @IsBoolean()
  aiTutorEnabled?: boolean;

  @ApiPropertyOptional({ description: 'Bật Chấm tự luận theo barem', default: true })
  @IsOptional()
  @IsBoolean()
  aiEssayEnabled?: boolean;

  @ApiPropertyOptional({ description: 'Bật Sinh đề trắc nghiệm', default: true })
  @IsOptional()
  @IsBoolean()
  aiQuizEnabled?: boolean;

  @ApiPropertyOptional({ description: 'Bật Lộ trình học tập', default: true })
  @IsOptional()
  @IsBoolean()
  aiPathEnabled?: boolean;
}

/**
 * Sửa lớp — `TD.01`.
 *
 * KHÔNG có `semesterId`, `courseId` và `classCode`: chúng tạo nên định danh học
 * vụ của lớp (`BR.MLH.01`). Đổi chúng tức là biến lớp này thành một lớp khác,
 * trong khi sổ điểm, học liệu và ngân hàng câu hỏi đã gắn vào đây.
 */
export class UpdateClassDto {
  @ApiPropertyOptional({ maxLength: 200 })
  @IsOptional()
  @IsString()
  @Transform(trim)
  @MinLength(2)
  @MaxLength(200)
  name?: string;

  @ApiPropertyOptional({ description: 'Đổi Giảng viên phụ trách chính' })
  @IsOptional()
  @IsUUID()
  instructorId?: string;

  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional()
  @IsString()
  @Transform(trim)
  @MaxLength(100)
  schedule?: string;

  @ApiPropertyOptional({ maxLength: 50 })
  @IsOptional()
  @IsString()
  @Transform(trim)
  @MaxLength(50)
  room?: string;

  @ApiPropertyOptional({
    description: 'Sĩ số tối đa mới — không được nhỏ hơn số sinh viên đang học',
    minimum: 1,
    maximum: 300,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(MAX_STUDENTS_MIN)
  @Max(MAX_STUDENTS_MAX)
  maxStudents?: number;

  @ApiPropertyOptional() @IsOptional() @IsBoolean() aiTutorEnabled?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() aiEssayEnabled?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() aiQuizEnabled?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() aiPathEnabled?: boolean;
}

export class ListClassesQueryDto {
  @ApiPropertyOptional({ description: 'Tìm theo mã lớp hoặc tên lớp' })
  @IsOptional()
  @IsString()
  @Transform(trim)
  @MaxLength(200)
  keyword?: string;

  @ApiPropertyOptional() @IsOptional() @IsUUID() semesterId?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() courseId?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() instructorId?: string;

  @ApiPropertyOptional({ enum: class_status })
  @IsOptional()
  @IsEnum(class_status)
  status?: class_status;
}

export class CourseClassDto {
  @ApiProperty() id!: string;
  @ApiProperty() classCode!: string;
  @ApiProperty() name!: string;

  @ApiProperty() semesterId!: string;
  @ApiProperty() semesterCode!: string;
  @ApiProperty() courseId!: string;
  @ApiProperty() courseCode!: string;
  @ApiProperty() courseName!: string;

  @ApiProperty({ description: 'Khoa / Viện quản lý — suy ra từ Môn học gốc, chỉ đọc' })
  departmentName!: string;

  @ApiProperty() instructorId!: string;
  @ApiProperty() instructorName!: string;
  @ApiProperty() instructorCode!: string;

  @ApiProperty({ required: false, nullable: true }) schedule!: string | null;
  @ApiProperty({ required: false, nullable: true }) room!: string | null;

  @ApiProperty({ description: 'Số sinh viên đang học' }) currentEnrollment!: number;
  @ApiProperty() maxStudents!: number;

  @ApiProperty({ enum: class_status }) status!: class_status;

  @ApiProperty() aiTutorEnabled!: boolean;
  @ApiProperty() aiEssayEnabled!: boolean;
  @ApiProperty() aiQuizEnabled!: boolean;
  @ApiProperty() aiPathEnabled!: boolean;

  @ApiProperty() createdAt!: Date;
}

export class OpenClassResultDto {
  @ApiProperty({ example: 'Đã mở lớp học phần IT4010-01 và phân công giảng viên thành công!' })
  message!: string;

  @ApiProperty({ type: CourseClassDto })
  courseClass!: CourseClassDto;
}

/** Một mục trong danh bạ Giảng viên của hộp thoại mở lớp — `CB.02`. */
export class InstructorDto {
  @ApiProperty() id!: string;
  @ApiProperty({ description: 'Mã giảng viên (MSGV)' }) loginCode!: string;
  @ApiProperty() fullName!: string;
  @ApiProperty() email!: string;
  @ApiProperty() departmentName!: string;

  @ApiProperty({
    enum: user_status,
    description:
      'Tài khoản Chờ kích hoạt vẫn phân công được — giảng viên mới được cấp tài khoản có thể ' +
      'nhận lớp trước khi đăng nhập lần đầu. Chỉ tài khoản Đã khóa bị loại.',
  })
  status!: user_status;

  @ApiProperty({ description: 'Số lớp đang phụ trách ở trạng thái Đang hoạt động' })
  activeClassCount!: number;
}
