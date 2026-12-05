import { Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayMinSize, IsArray, IsISO8601, IsInt, IsOptional, IsString,
  IsUUID, Matches, Max, MaxLength, Min, MinLength, ValidateNested,
} from 'class-validator';

/**
 * Điểm là chuỗi thập phân, không phải `number` — cột là `decimal(4,2)` và `BR-01` đòi
 * tổng barem bằng chính xác `10.0`. Đi qua `number` của JavaScript là mất độ chính xác
 * ở một nghiệp vụ mà phép so bằng là ràng buộc chính.
 *
 * Nhận tối đa 2 chữ số phần nguyên và 2 chữ số thập phân: đủ cho `0.00` đến `10.00`,
 * chặn cả `1e1` và khoảng trắng.
 */
const DECIMAL_SCORE = /^\d{1,2}(\.\d{1,2})?$/;

export class CreateAssignmentDto {
  @IsString() @MinLength(1) @MaxLength(250) title!: string;
  @IsString() @MinLength(1) prompt!: string;
  @IsOptional() @IsString() modelAnswer?: string;
  @IsISO8601() dueAt!: string;
  @IsISO8601() closeAt!: string;
  @IsOptional() @IsInt() @Min(1) @Max(30) regradeWindowDays?: number;
}

export class PatchAssignmentDto {
  @IsOptional() @IsString() @MinLength(1) @MaxLength(250) title?: string;
  @IsOptional() @IsString() @MinLength(1) prompt?: string;
  @IsOptional() @IsString() modelAnswer?: string;
  @IsOptional() @IsISO8601() dueAt?: string;
  @IsOptional() @IsISO8601() closeAt?: string;
  @IsOptional() @IsInt() @Min(1) @Max(30) regradeWindowDays?: number;
}

export class RubricCriterionDto {
  /** Mã phân cấp giảng viên tự đặt: `C1.1`, `C1.2`... (`BR-01`). */
  @IsString() @MinLength(1) @MaxLength(20) code!: string;
  @IsString() @MinLength(1) description!: string;
  @Matches(DECIMAL_SCORE, { message: 'Điểm tiêu chí phải là số thập phân tối đa 2 chữ số' })
  maxScore!: string;
  @IsOptional() @IsUUID() outcomeId?: string | null;
}

/**
 * Cả bảng barem được ghi một lượt.
 *
 * `ArrayMaxSize(10)` là `BR-01` chặn tại đường vào. Giới hạn dưới là 1 — bảng rỗng không
 * phải barem. Ràng buộc tổng `10.0` KHÔNG kiểm ở đây: `BR-14` cho lưu barem còn dở,
 * phép kiểm đó nằm ở lúc xuất bản.
 */
export class SaveRubricDto {
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(10)
  @ValidateNested({ each: true }) @Type(() => RubricCriterionDto)
  criteria!: RubricCriterionDto[];
}

/**
 * Ngưỡng `50.000` ký tự của `BR.LNB.02`, dùng cho cả nháp lẫn bài nộp.
 *
 * Nháp cũng chặn cùng mức: để nháp dài hơn bài nộp thì sinh viên gõ xong mới biết là
 * không nộp được, đúng lúc không còn thời gian cắt bớt.
 */
const MAX_ESSAY_CHARS = 50_000;

export class SaveDraftDto {
  @IsString() @MaxLength(MAX_ESSAY_CHARS) draftText!: string;
}

export class SubmitTextDto {
  // `@MinLength(1)` không chặn được chuỗi toàn khoảng trắng, mà `LNB.NL.05` tính đó là
  // bài nộp rỗng ("sau khi cắt khoảng trắng thừa").
  @IsString() @MaxLength(MAX_ESSAY_CHARS)
  @Matches(/\S/, { message: 'Nội dung bài làm không được để trống' })
  contentText!: string;
}

export class CriterionScoreDto {
  @IsUUID() criterionId!: string;
  @Matches(DECIMAL_SCORE, { message: 'Điểm phải là số thập phân tối đa 2 chữ số' })
  finalScore!: string;
  @IsOptional() @IsString() @MaxLength(2000) lecturerFeedback?: string;
}

/**
 * `reason` bắt buộc khi bài ĐÃ công bố (`BR-11`) — nhưng không đánh dấu bắt buộc ở đây
 * được, vì cùng một thân dùng cho cả bài chưa công bố. `EssayService.saveScores()` kiểm
 * theo trạng thái thật của bài, và trạng thái đó chỉ dịch vụ chấm biết.
 */
export class SaveScoresDto {
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(10)
  @ValidateNested({ each: true }) @Type(() => CriterionScoreDto)
  scores!: CriterionScoreDto[];

  @IsOptional() @IsString() @MinLength(1) @MaxLength(1000) reason?: string;
}
