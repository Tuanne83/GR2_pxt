import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { bloom_level, catalog_status, contribution_level } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsEnum, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class OutcomeDto {
  @ApiProperty() id!: string;
  @ApiProperty({ example: 'CLO1', description: 'Mã chuẩn đầu ra, tối đa 10 ký tự, duy nhất trong môn' })
  code!: string;
  @ApiProperty({ example: 'Giải thích được nguyên lý hoạt động của các tầng trong mô hình OSI.' })
  statementVi!: string;
  @ApiPropertyOptional({ description: 'Phát biểu tiếng Anh, có trong đề cương song ngữ' })
  statementEn?: string | null;
  @ApiPropertyOptional({ example: 'PLO 01, PLO 02', description: 'Các chuẩn đầu ra chương trình liên kết' })
  linkedPlo?: string | null;
  @ApiProperty({
    enum: contribution_level,
    description: 'Mức độ đóng góp: I Giới thiệu · R Củng cố · M Thành thạo',
  })
  contributionLevel!: contribution_level;
  @ApiProperty({
    enum: bloom_level,
    description:
      'Mức Bloom yêu cầu: recognize Nhận biết · understand Thông hiểu · apply Vận dụng. Dùng ' +
      'chung thang với MD.QLTN để đối chiếu độ khó câu hỏi với mức mà chuẩn yêu cầu.',
  })
  bloomLevel!: bloom_level;
  @ApiProperty() orderNo!: number;
  @ApiProperty({ description: 'Chuẩn do giảng viên nhập hoặc sửa tay, không phải do AI bóc tách' })
  isManual!: boolean;
  @ApiProperty({ enum: catalog_status }) status!: catalog_status;
  @ApiProperty({
    description:
      'Số dòng trong CÙNG CSDL đang tham chiếu chuẩn này (ánh xạ chương, ma trận đánh giá). ' +
      'Lớn hơn 0 thì chỉ ẩn được, không xóa được (NL.06).',
  })
  referenceCount!: number;
  @ApiProperty() createdByCode!: string;
}

export class OutcomeListDto {
  @ApiProperty() courseId!: string;
  @ApiProperty({ example: 'IT3080' }) courseCode!: string;
  @ApiProperty() courseName!: string;
  @ApiProperty({
    description:
      'Người gọi có được thêm, sửa, ẩn chuẩn hay không. Chỉ giảng viên đang phụ trách ít nhất ' +
      'một lớp *Đang hoạt động* của môn (BR.CDR.01); sai thì giao diện chuyển chế độ chỉ xem.',
  })
  canEdit!: boolean;
  @ApiProperty({ description: 'Môn đã đạt trần 20 chuẩn, để làm mờ nút Thêm' })
  atCapacity!: boolean;
  @ApiProperty({ type: [OutcomeDto], description: 'Gồm cả chuẩn Đã ẩn, theo thứ tự' })
  outcomes!: OutcomeDto[];
  @ApiProperty({
    description:
      'Phần đếm tham chiếu chỉ thấy dữ liệu trong CSDL của Core. Câu hỏi trắc nghiệm, tiêu chí ' +
      'barem và chặng lộ trình nằm ở CSDL riêng của ba dịch vụ AI nên chưa được tính vào.',
  })
  referenceNote!: string;
}

/** Chuẩn hóa mã chuẩn: cắt khoảng trắng và viết hoa, giống cách xử lý mã môn học. */
const normalizeCode = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim().toUpperCase() : value;

export class CreateOutcomeDto {
  @ApiProperty({ example: 'CLO1', maxLength: 10 })
  @Transform(normalizeCode)
  @IsString()
  @MinLength(1)
  @MaxLength(10)
  code!: string;

  @ApiProperty({ maxLength: 500 })
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  statementVi!: string;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  statementEn?: string;

  @ApiPropertyOptional({ maxLength: 100, example: 'PLO 01, PLO 02' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  linkedPlo?: string;

  @ApiProperty({ enum: contribution_level })
  @IsEnum(contribution_level, { message: 'Mức độ đóng góp phải là I, R hoặc M' })
  contributionLevel!: contribution_level;

  /**
   * Bắt buộc khi nhập tay, dù `TD.01` không liệt kê ô này.
   *
   * `BR.CDR.03` quy định mỗi chuẩn mang đúng một mức Bloom, và `TD.06` cho chuẩn
   * nhập tay có hiệu lực NGAY (trạng thái *Đang dùng*, không qua bước duyệt).
   * Một chuẩn đã có hiệu lực mà thiếu mức Bloom thì `MD.QLTN` không đối chiếu
   * được độ khó câu hỏi với mức chuẩn yêu cầu — nên để trống là tạo ra dữ liệu
   * dùng không được. Mức Bloom chỉ được phép trống ở bản AI đề xuất đang *Chờ
   * duyệt*, mà nhịp này chưa có luồng đó.
   */
  @ApiProperty({ enum: bloom_level })
  @IsEnum(bloom_level, { message: 'Mức Bloom phải là recognize, understand hoặc apply' })
  bloomLevel!: bloom_level;
}

export class UpdateOutcomeDto {
  @ApiPropertyOptional({ maxLength: 10 })
  @IsOptional()
  @Transform(normalizeCode)
  @IsString()
  @MinLength(1)
  @MaxLength(10)
  code?: string;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  statementVi?: string;

  @ApiPropertyOptional({ maxLength: 500, description: 'Gửi chuỗi rỗng để xóa phát biểu tiếng Anh' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  statementEn?: string;

  @ApiPropertyOptional({ maxLength: 100, description: 'Gửi chuỗi rỗng để bỏ liên kết PLO' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  linkedPlo?: string;

  @ApiPropertyOptional({ enum: contribution_level })
  @IsOptional()
  @IsEnum(contribution_level, { message: 'Mức độ đóng góp phải là I, R hoặc M' })
  contributionLevel?: contribution_level;

  @ApiPropertyOptional({ enum: bloom_level })
  @IsOptional()
  @IsEnum(bloom_level, { message: 'Mức Bloom phải là recognize, understand hoặc apply' })
  bloomLevel?: bloom_level;
}

export class OutcomeResultDto {
  @ApiProperty({ example: 'Đã thêm chuẩn đầu ra CLO1 vào môn IT3080.' }) message!: string;
  @ApiProperty({ type: OutcomeDto }) outcome!: OutcomeDto;
}
