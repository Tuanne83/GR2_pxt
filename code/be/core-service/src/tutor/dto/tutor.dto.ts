import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID, Length } from 'class-validator';

/**
 * Một lượt hỏi của sinh viên — `FC.TGAR.HDS.CB.02`.
 *
 * Độ dài `5`–`1.000` ký tự theo `BR.HDS.01`, chặn ngay tại DTO nên câu hỏi sai
 * độ dài KHÔNG bao giờ tới được bước tạm giữ lượt (`NL.01`: không trừ lượt).
 */
export class AskQuestionDto {
  @ApiProperty({ minLength: 5, maxLength: 1000, example: 'Mô hình OSI gồm những tầng nào?' })
  @IsString()
  @Length(5, 1000, {
    message: 'Câu hỏi phải từ 5 đến 1.000 ký tự.',
  })
  question!: string;

  @ApiPropertyOptional({
    description:
      'Phiên trò chuyện đang mở. Để trống thì mở phiên mới — `BR-05` cô lập ' +
      'ngữ cảnh theo từng phiên.',
  })
  @IsOptional()
  @IsUUID()
  sessionId?: string;
}

/** Hạn mức lượt hỏi trong ngày — nhãn `Còn X/50 lượt` của `SCR-TR-01`. */
export class QuotaDto {
  @ApiProperty({ example: 48, description: 'Số lượt còn lại hôm nay' })
  remaining!: number;

  @ApiProperty({ example: 50, description: 'Hạn mức mỗi ngày theo BR-03' })
  limit!: number;
}
