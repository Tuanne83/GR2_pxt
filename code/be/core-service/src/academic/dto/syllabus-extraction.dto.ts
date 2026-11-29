import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { assessment_form, bloom_level, contribution_level } from '@prisma/client';

/**
 * Hợp đồng kết quả bóc tách `FC.LMSC.CDR.CB.05` — service-to-service. Vẫn
 * khai đủ `class-validator` như DTO công khai: `ValidationPipe` toàn cục
 * (`whitelist: true, forbidNonWhitelisted: true`) coi field không có
 * decorator là "không tồn tại" và strip/chặn — thiếu decorator ở đây làm
 * MỌI payload hợp lệ bị từ chối `E-SYS-400`, không liên quan gì tới nội dung
 * `ai-quiz-service` gửi.
 */

export class ExtractedOutcomeDto {
  /** Mã chuẩn đọc từ đề cương, ví dụ `CLO1` — dùng để nối với `topicMappings`/`outcomeAssessments` cùng payload, KHÔNG phải ID thật (chưa tồn tại lúc AI đọc). */
  @IsString()
  code!: string;

  @IsString()
  statementVi!: string;

  @IsOptional()
  @IsString()
  statementEn?: string;

  @IsOptional()
  @IsString()
  linkedPlo?: string;

  @IsEnum(contribution_level)
  contributionLevel!: contribution_level;

  /** AI suy từ động từ trong phát biểu — `FC.LMSC.CDR.CB.05`, giảng viên chốt lại khi duyệt. */
  @IsOptional()
  @IsEnum(bloom_level)
  bloomLevelSuggested?: bloom_level;
}

export class ExtractedTopicMappingDto {
  /** Khớp `ExtractedOutcomeDto.code` trong cùng payload. */
  @IsString()
  outcomeCode!: string;

  /** Mã chương đọc từ đề cương — đối chiếu với `course_topics.code` của môn. */
  @IsString()
  topicCodeRaw!: string;
}

export class ExtractedAssessmentComponentDto {
  @IsString()
  name!: string;

  @IsNumber()
  @Min(0)
  @Max(100)
  weightPercent!: number;

  @IsOptional()
  @IsString()
  timing?: string;
}

export class ExtractedOutcomeAssessmentDto {
  /** Khớp `ExtractedOutcomeDto.code` trong cùng payload. */
  @IsString()
  outcomeCode!: string;

  /** Khớp `ExtractedAssessmentComponentDto.name` trong cùng payload (so khớp nguyên văn, không chuẩn hóa — tên thành phần đủ ổn định trong 1 đề cương). */
  @IsString()
  componentName!: string;

  @IsEnum(assessment_form)
  form!: assessment_form;
}

export class SubmitExtractionResultDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ExtractedOutcomeDto)
  outcomes!: ExtractedOutcomeDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ExtractedTopicMappingDto)
  topicMappings!: ExtractedTopicMappingDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ExtractedAssessmentComponentDto)
  assessmentComponents!: ExtractedAssessmentComponentDto[];

  /**
   * Ma trận chuẩn đầu ra × hình thức đánh giá (`FC.LMSC.CDR` bảng 3). Tùy
   * chọn — worker cũ (chưa gửi field này) vẫn được chấp nhận, chỉ không ghi
   * được quan hệ CLO × hình thức.
   */
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ExtractedOutcomeAssessmentDto)
  outcomeAssessments?: ExtractedOutcomeAssessmentDto[];
}

export class ReportExtractionFailureDto {
  @IsString()
  failureReason!: string;
}

export interface SubmitExtractionResultResult {
  syllabusId: string;
  outcomesCreated: number;
  topicMappingsMatched: number;
  topicMappingsUnmatched: number;
  assessmentComponentsCreated: number;
  outcomeAssessmentsCreated: number;
}

export interface ApprovedOutcomeDto {
  id: string;
  code: string;
  statementVi: string;
  bloomLevel: bloom_level | null;
  /** Mã các chương đã ánh xạ tới chuẩn này — để worker gắn `outcome_id` đúng chương khi sinh câu hỏi. */
  topicCodes: string[];
  /** Hình thức đánh giá đã gắn với chuẩn này (`BR-38` — cảnh báo lệch hình thức đánh giá). */
  assessmentForms: string[];
}
