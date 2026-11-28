import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { config_scope_mode } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { AiFlagKey, QuotaKey } from '../../common/config-keys';

/** Một lớp học phần nằm trong phạm vi thử nghiệm của công tắc — `FC.LMSC.CHH.03`. */
export class FlagScopeClassDto {
  @ApiProperty() id!: string;
  @ApiProperty({ description: 'Mã lớp học phần, vd IT3080-01' }) classCode!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ description: 'Mã học kỳ của lớp' }) semesterCode!: string;
}

export class AiFlagDto {
  @ApiProperty({ example: 'FLAG_AI_TUTOR_RAG' }) key!: AiFlagKey;
  @ApiProperty({ example: 'Trợ giảng RAG Tri thức Lớp học' }) displayName!: string;
  @ApiProperty({ description: 'Cờ toàn trường đang BẬT hay TẮT' }) enabled!: boolean;
  @ApiProperty({ enum: config_scope_mode, description: 'ALL = toàn trường · CUSTOM = danh sách lớp thử nghiệm' })
  scopeMode!: config_scope_mode;
  @ApiProperty({ type: [FlagScopeClassDto], description: 'Rỗng khi scopeMode = ALL' })
  scopeClasses!: FlagScopeClassDto[];
}

export class QuotaDto {
  @ApiProperty({ example: 'QUOTA_RAG_PER_STUDENT_DAY' }) key!: QuotaKey;
  @ApiProperty() displayName!: string;
  @ApiProperty({ example: 'câu/sinh viên/môn học/ngày' }) unit!: string;
  @ApiProperty() value!: number;
  @ApiProperty({ description: 'Biên dưới cho phép' }) min!: number;
  @ApiProperty({ description: 'Biên trên cho phép' }) max!: number;
  @ApiProperty() default!: number;
}

export class ServiceNodeDto {
  @ApiProperty({ example: 'ai-tutor-service' }) node!: string;
  @ApiProperty({ example: 'Dịch vụ Trợ giảng ảo' }) displayName!: string;
  @ApiProperty({
    enum: ['up', 'degraded', 'down'],
    description:
      'up = phản hồi dưới ngưỡng chậm · degraded = phản hồi nhưng chậm · down = không phản hồi trong 3 giây (NL.02)',
  })
  status!: 'up' | 'degraded' | 'down';
  @ApiPropertyOptional({ description: 'Thời gian phản hồi của lần thăm dò này, tính bằng mili-giây' })
  latencyMs?: number | null;
  @ApiPropertyOptional({ description: 'Lý do khi không phản hồi' }) detail?: string | null;
}

export class SystemHealthDto {
  @ApiProperty({ example: 9 }) totalNodes!: number;
  @ApiProperty({ example: 8 }) onlineNodes!: number;
  @ApiProperty({ type: [ServiceNodeDto] }) nodes!: ServiceNodeDto[];
  @ApiProperty({
    description:
      'Trung bình thời gian phản hồi của các nút CÒN SỐNG trong lần thăm dò này. Đây KHÔNG phải ' +
      'phân vị P95 — hệ thống chưa thu thập chuỗi số đo theo thời gian nên không tính được phân vị.',
  })
  avgLatencyMs!: number | null;
  @ApiPropertyOptional({ description: 'Số thông điệp đang chờ trong hàng đợi, rỗng khi không đọc được' })
  queueDepth?: number | null;
  @ApiPropertyOptional({ description: 'Số điểm vector trong kho tri thức, rỗng khi không đọc được' })
  vectorPoints?: number | null;
  @ApiProperty({ description: 'Thời điểm thăm dò' }) probedAt!: Date;
}

export class AuditLogRowDto {
  @ApiProperty() id!: string;
  @ApiProperty({ example: 'class.open' }) action!: string;
  @ApiProperty() targetEntity!: string;
  @ApiPropertyOptional() targetId?: string | null;
  @ApiPropertyOptional({ description: 'Mã định danh học vụ của người thực hiện' })
  actorCode?: string | null;
  @ApiPropertyOptional() actorName?: string | null;
  @ApiProperty() createdAt!: Date;
}

export class SystemConfigDto {
  @ApiProperty({ type: [AiFlagDto] }) flags!: AiFlagDto[];
  @ApiProperty({ type: [QuotaDto] }) quotas!: QuotaDto[];
  @ApiProperty({ type: SystemHealthDto }) health!: SystemHealthDto;
  @ApiProperty({ type: [AuditLogRowDto], description: 'Nhật ký kiểm toán gần nhất (TD.03)' })
  recentAudit!: AuditLogRowDto[];
  @ApiPropertyOptional({ description: 'Lần lưu cấu hình gần nhất' }) updatedAt?: Date | null;
}

// ──────────────── Đầu vào khi lưu ────────────────

export class UpdateFlagDto {
  @ApiProperty({ example: 'FLAG_AI_TUTOR_RAG' })
  @IsEnum(
    {
      FLAG_AI_TUTOR_RAG: 'FLAG_AI_TUTOR_RAG',
      FLAG_AI_ESSAY_GRADING: 'FLAG_AI_ESSAY_GRADING',
      FLAG_AI_QUIZ_GEN: 'FLAG_AI_QUIZ_GEN',
      FLAG_AI_LEARNING_PATH: 'FLAG_AI_LEARNING_PATH',
    },
    { message: 'Khóa công tắc không thuộc danh mục bốn phân hệ AI' },
  )
  key!: AiFlagKey;

  @ApiProperty()
  @IsBoolean()
  enabled!: boolean;

  @ApiPropertyOptional({ enum: config_scope_mode, description: 'Không gửi thì giữ phạm vi đang lưu' })
  @IsOptional()
  @IsEnum(config_scope_mode)
  scopeMode?: config_scope_mode;

  @ApiPropertyOptional({
    type: [String],
    description:
      'Danh sách mã định danh lớp thử nghiệm. Chỉ dùng khi scopeMode = CUSTOM; gửi danh sách rỗng ' +
      'với CUSTOM nghĩa là công tắc không áp cho lớp nào.',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(200)
  @IsUUID('4', { each: true })
  scopeClassIds?: string[];
}

export class UpdateSystemConfigDto {
  @ApiPropertyOptional({ type: [UpdateFlagDto], description: 'Chỉ gửi công tắc muốn đổi' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(4)
  @ValidateNested({ each: true })
  @Type(() => UpdateFlagDto)
  flags?: UpdateFlagDto[];

  @ApiPropertyOptional({ example: 50, description: 'Hạn ngạch RAG mỗi sinh viên: 1–500' })
  @IsOptional()
  @IsInt()
  QUOTA_RAG_PER_STUDENT_DAY?: number;

  @ApiPropertyOptional({ example: 20, description: 'Kích thước tệp bài nộp và bài giảng sinh đề: 1–50 MB' })
  @IsOptional()
  @IsInt()
  LIMIT_SUBMISSION_MB?: number;

  @ApiPropertyOptional({ example: 50, description: 'Kích thước tệp giáo trình RAG: 1–100 MB' })
  @IsOptional()
  @IsInt()
  LIMIT_TEXTBOOK_MB?: number;

  @ApiPropertyOptional({ example: 3, description: 'Số lần thử lại tối đa khi tác vụ AI lỗi: 1–5' })
  @IsOptional()
  @IsInt()
  MAX_AI_RETRY?: number;
}

export class SaveConfigResultDto {
  @ApiProperty({ example: 'Đã lưu và áp dụng thay đổi cấu hình hệ thống thành công!' })
  message!: string;

  @ApiProperty({ type: [String], description: 'Các khóa thực sự đổi giá trị trong lượt này' })
  changedKeys!: string[];

  @ApiProperty({ type: SystemConfigDto }) config!: SystemConfigDto;
}
