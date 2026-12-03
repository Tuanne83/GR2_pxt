import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsIn, IsInt, IsISO8601, IsOptional, IsString, IsUUID, Max, MaxLength, Min, MinLength, ValidateNested, ArrayMinSize, ArrayMaxSize } from 'class-validator';
export class OutcomeQuotaDto {
  @IsUUID() outcomeId!: string;
  @IsInt() @Min(0) @Max(50) requestedCount!: number;
}
export class CreateSetDto {
  @IsInt() @Min(1) pageFrom!: number;
  @IsInt() @Min(1) pageTo!: number;
  @IsInt() @Min(1) @Max(50) requestedCount!: number;
  @IsInt() @Min(0) @Max(100) ratioRecognize!: number;
  @IsInt() @Min(0) @Max(100) ratioUnderstand!: number;
  @IsInt() @Min(0) @Max(100) ratioApply!: number;
  @IsOptional() @IsIn(['vi','en']) language?: string;
  @IsOptional() @IsString() @MaxLength(1000) aiFocusNote?: string;
  @IsOptional() @IsArray() @ValidateNested({each:true}) @Type(()=>OutcomeQuotaDto) outcomeQuotas?: OutcomeQuotaDto[];
}
export class OptionDto {
  @IsString() @MinLength(1) @MaxLength(500) content!: string;
  @IsBoolean() isCorrect!: boolean;
}
export class QuestionDto {
  @IsString() @MinLength(10) @MaxLength(1000) stem!: string;
  @IsString() @MinLength(10) @MaxLength(1000) explanation!: string;
  @IsIn(['recognize','understand','apply']) bloomLevel!: string;
  @IsOptional() @IsUUID() outcomeId?: string;
  @IsArray() @ArrayMinSize(4) @ArrayMaxSize(6) @ValidateNested({each:true}) @Type(()=>OptionDto) options!: OptionDto[];
}
export class PatchQuestionDto {
  @IsOptional() @IsString() @MinLength(10) @MaxLength(1000) stem?: string;
  @IsOptional() @IsString() @MinLength(10) @MaxLength(1000) explanation?: string;
  @IsOptional() @IsIn(['recognize','understand','apply']) bloomLevel?: string;
  @IsOptional() @IsUUID() outcomeId?: string;
  @IsOptional() @IsInt() @Min(1) orderNo?: number;
  @IsOptional() @IsArray() @ArrayMinSize(4) @ArrayMaxSize(6) @ValidateNested({each:true}) @Type(()=>OptionDto) options?: OptionDto[];
}
export class PublishDto {
  @IsUUID() classId!: string;
  @IsString() @MinLength(1) @MaxLength(250) title!: string;
  @IsIn(['formative_weekly','official_exam']) purpose!: string;
  @IsInt() @Min(1) durationMinutes!: number;
  @IsOptional() @IsISO8601() dueAt?: string;
  @IsISO8601() closeAt!: string;
  @IsOptional() @IsBoolean() confirmMissingOutcomes?: boolean;
}
export class AnswerDto { @IsString() @MaxLength(6) selectedLabels!: string; }
export class RegradeDto { @IsString() @MinLength(1) @MaxLength(6) correctLabels!: string; }
