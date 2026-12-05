import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsDivisibleBy, IsInt, IsNumber, IsOptional, Max, Min } from 'class-validator';

/**
 * Ba tham số mục tiêu của `FC.LTHT.TMT` — `BR-02` của `MD.LTHT`.
 *
 * Biên được chặn ngay tại DTO (`400` kèm lỗi theo trường), KHÔNG dùng mã
 * `E-LP-02`: câu chữ của mã đó trong `errors.ts` là *"Bạn đạt {Điểm}/10. Vui
 * lòng đọc lại tài liệu..."* — câu của bài kiểm chứng năng lực `FC.LTHT.KCN`
 * (đã cắt khỏi phạm vi, xem `sprint-roadmap2.md` Mục 4.6). `BR-02` cũng nói rõ
 * giá trị ngoài biên "bị chặn ngay trên biểu mẫu nhập", nên lỗi theo trường là
 * đúng chỗ; trả một câu nói về điểm bài kiểm tra cho người nhập sai số tuần là
 * sai nghĩa.
 */
export class CreatePathDto {
  @ApiProperty({ minimum: 5, maximum: 10, example: 8.5, description: 'Điểm mục tiêu, bước 0.5' })
  @IsNumber()
  @Min(5, { message: 'Điểm mục tiêu phải từ 5.0 đến 10.0.' })
  @Max(10, { message: 'Điểm mục tiêu phải từ 5.0 đến 10.0.' })
  // `ai-path-service` (`path_contracts.validate_goal`) chặn bước nhảy 0.5 ở
  // tầng của nó; thêm ở đây để lỗi hiện NGAY tại trường thay vì vòng qua một
  // lượt gọi dịch vụ AI rồi mới biết sai.
  @IsDivisibleBy(0.5, { message: 'Điểm mục tiêu phải theo bước 0.5 (ví dụ 7.0, 7.5, 8.0).' })
  targetScore!: number;

  @ApiProperty({ minimum: 1, maximum: 16, example: 4, description: 'Thời hạn, số tuần' })
  @IsInt()
  @Min(1, { message: 'Thời hạn phải từ 1 đến 16 tuần.' })
  @Max(16, { message: 'Thời hạn phải từ 1 đến 16 tuần.' })
  durationWeeks!: number;

  @ApiProperty({ minimum: 1, maximum: 40, example: 6, description: 'Quỹ giờ tự học mỗi tuần' })
  @IsInt()
  @Min(1, { message: 'Quỹ giờ phải từ 1 đến 40 giờ mỗi tuần.' })
  @Max(40, { message: 'Quỹ giờ phải từ 1 đến 40 giờ mỗi tuần.' })
  hoursPerWeek!: number;

  /**
   * Người dùng đã xem hộp cảnh báo tính khả thi (`BR-02`) và chọn *Vẫn tiếp
   * tục tạo lộ trình*. Thiếu cờ này mà quỹ giờ dưới mức tối thiểu thì Core trả
   * `409 LP_INFEASIBLE` kèm `recommendedHoursPerWeek` để giao diện hiện hộp
   * cảnh báo — KHÔNG phải lỗi nhập liệu.
   */
  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  acknowledgedInfeasible?: boolean;
}

/** Lý do cổng điều kiện chặn `SCR-LP-01`. `null` nghĩa là được vào biểu mẫu. */
export type PathBlockedReason =
  /** Chưa nộp bài trắc nghiệm nào trong môn — không có dữ liệu chẩn đoán (`BR-01`). */
  | 'E-LP-01'
  /** Lớp chưa có học liệu *Đang dùng* nào — không có gì để gán khoảng trang (`NL.07`). */
  | 'NO_MATERIAL'
  /**
   * Học phần chưa khai chương/chủ đề nào. Cùng bản chất với `NO_MATERIAL`:
   * không có chương thì không có đơn vị nào để chia theo tuần, và dịch vụ AI
   * sẽ từ chối vì mọi `topicId` nó sinh ra đều không thuộc danh sách gửi sang.
   */
  | 'NO_TOPIC'
  /** Đã dùng hết 3 lượt khởi tạo trong kỳ (`BR-03`). */
  | 'E-LP-03';

export class PathEligibilityDto {
  @ApiProperty({ description: 'Đúng khi được vào biểu mẫu mục tiêu' })
  eligible!: boolean;

  @ApiProperty({ nullable: true, enum: ['E-LP-01', 'NO_MATERIAL', 'NO_TOPIC', 'E-LP-03'] })
  blockedReason!: PathBlockedReason | null;

  @ApiProperty({ description: 'Đã có lộ trình Đang thực hiện — đi thẳng SCR-LP-02' })
  hasActivePath!: boolean;

  @ApiProperty({
    nullable: true,
    description: 'Tác vụ sinh lộ trình đang chạy — vào thẳng trạng thái chờ (NL.05)',
  })
  runningJobId!: string | null;

  @ApiProperty({ example: 1, description: 'Số lượt khởi tạo đã dùng trong kỳ' })
  usedQuota!: number;

  @ApiProperty({ example: 3, description: 'Hạn mức mỗi kỳ theo BR-03' })
  quotaLimit!: number;

  @ApiProperty({ example: 3, description: 'Số bài trắc nghiệm đã nộp trong môn' })
  attemptCount!: number;

  @ApiProperty({ nullable: true, example: 6.4 })
  averageScore!: number | null;

  @ApiProperty({ example: 3, description: 'Số chương phát hiện làm sai' })
  weakTopicCount!: number;

  @ApiProperty({
    example: 9,
    description:
      'Quỹ giờ tối thiểu ước tính, tính theo thời hạn MẶC ĐỊNH — chỉ để gợi ý ' +
      'giá trị ban đầu. Con số dùng cho hộp cảnh báo đến từ 409 LP_INFEASIBLE.',
  })
  recommendedHoursPerWeek!: number;

  @ApiProperty({ example: { targetScore: 8, durationWeeks: 4, hoursPerWeek: 6 } })
  defaults!: { targetScore: number; durationWeeks: number; hoursPerWeek: number };
}
