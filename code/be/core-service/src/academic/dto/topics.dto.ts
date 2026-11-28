import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';
import { catalog_status } from '@prisma/client';

/** FC.LMSC.DMC — danh mục chương môn học. */

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

/** `BR.DMC.02`: mã tối đa 10 ký tự, tên 1–150, mỗi môn tối đa 50 chương. */
export const TOPIC_CODE_MAX = 10;
export const TOPIC_NAME_MAX = 150;
export const TOPICS_PER_COURSE_MAX = 50;

export class CreateTopicDto {
  @ApiProperty({ description: 'Mã chương, duy nhất trong phạm vi môn', maxLength: 10, example: 'C01' })
  @IsString()
  @Transform(trim)
  @IsNotEmpty()
  @MaxLength(TOPIC_CODE_MAX)
  code!: string;

  @ApiProperty({ maxLength: 150, example: 'Tổng quan về mạng máy tính' })
  @IsString()
  @Transform(trim)
  @MinLength(1)
  @MaxLength(TOPIC_NAME_MAX)
  name!: string;
}

export class UpdateTopicDto {
  @ApiPropertyOptional({ maxLength: 10 })
  @IsOptional()
  @IsString()
  @Transform(trim)
  @IsNotEmpty()
  @MaxLength(TOPIC_CODE_MAX)
  code?: string;

  @ApiPropertyOptional({ maxLength: 150 })
  @IsOptional()
  @IsString()
  @Transform(trim)
  @MinLength(1)
  @MaxLength(TOPIC_NAME_MAX)
  name?: string;
}

/**
 * Sắp xếp lại thứ tự chương — `TD.02`.
 *
 * Gửi **toàn bộ** danh sách chương của môn theo thứ tự mới, không gửi riêng
 * chương bị kéo. Máy chủ đối chiếu danh sách này với tập chương thật của môn:
 * thiếu hoặc thừa một mã là từ chối cả lượt. Gửi từng phần sẽ để lại thứ tự
 * lẫn lộn nếu một lời gọi thất bại giữa đường.
 */
export class ReorderTopicsDto {
  @ApiProperty({
    description: 'Mã định danh của TẤT CẢ chương trong môn, theo thứ tự mong muốn',
    type: [String],
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(TOPICS_PER_COURSE_MAX)
  @IsUUID('4', { each: true })
  topicIds!: string[];
}

export class TopicDto {
  @ApiProperty() id!: string;
  @ApiProperty() code!: string;
  @ApiProperty() name!: string;

  @ApiProperty({ description: 'Thứ tự trong danh mục, đếm từ 1' })
  orderNo!: number;

  @ApiProperty({
    enum: catalog_status,
    description: 'Chương `hidden` không chọn được cho dữ liệu mới, dữ liệu cũ giữ nguyên nhãn',
  })
  status!: catalog_status;

  @ApiProperty({ description: 'Mã giảng viên đã tạo chương' })
  createdByCode!: string;

  @ApiProperty({
    description:
      'Số bản ghi trong CSDL Core đang gắn chương này (học liệu, liên kết chuẩn đầu ra). ' +
      'Lớn hơn 0 thì chỉ ẩn được, không xóa được.',
  })
  referenceCount!: number;
}

export class TopicListDto {
  @ApiProperty({
    description:
      'Người gọi có được sửa danh mục này không. Chỉ Giảng viên đang phụ trách ít nhất một ' +
      'lớp Đang hoạt động của môn mới được sửa — mọi vai trò khác chỉ xem.',
  })
  canEdit!: boolean;

  @ApiProperty({ description: 'Mã môn học, để hiển thị trên tiêu đề danh mục' })
  courseCode!: string;

  @ApiProperty({ description: 'Đã đạt trần 50 chương chưa — giao diện làm mờ nút Thêm' })
  atCapacity!: boolean;

  @ApiProperty({ type: [TopicDto], description: 'Gồm cả chương đang ẩn, theo thứ tự' })
  topics!: TopicDto[];
}

export class TopicResultDto {
  @ApiProperty({ example: 'Đã thêm chương C01 vào danh mục môn IT3080.' })
  message!: string;

  @ApiProperty({ type: TopicDto })
  topic!: TopicDto;
}
