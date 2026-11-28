import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { material_file_type, material_status } from '@prisma/client';
import { IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

/**
 * Trạng thái lập chỉ mục kho tri thức Trợ giảng — `CB.06`, `FC.LMSC.TLH.01`.
 *
 * Giá trị dẫn xuất, KHÔNG lưu trong CSDL: nó phụ thuộc loại tệp, cờ lớp văn bản
 * và công tắc Trợ giảng của lớp — cả ba đều đã có sẵn, nên lưu thêm một cột sẽ
 * sinh ra khả năng lệch khi Quản trị viên bật/tắt công tắc.
 *
 * `cho_lap_chi_muc` nghĩa là tệp HỢP LỆ để lập chỉ mục. Việc gửi thật sang
 * `MD.TGAR` thuộc `FC.TGAR.KTT`, chưa làm trong nhịp này — đừng đọc trạng thái
 * này thành "đã lập chỉ mục xong".
 */
export type IndexingStatus = 'cho_lap_chi_muc' | 'khong_ap_dung';

export class MaterialDto {
  @ApiProperty() id!: string;
  @ApiProperty() classId!: string;
  @ApiPropertyOptional({ description: 'Rỗng khi tài liệu chưa gắn chương' })
  topicId?: string | null;
  @ApiPropertyOptional() topicCode?: string | null;
  @ApiPropertyOptional() topicName?: string | null;
  @ApiProperty() title!: string;
  @ApiProperty() fileName!: string;
  @ApiProperty({ enum: material_file_type }) fileType!: material_file_type;
  @ApiProperty({ example: 1.25 }) fileSizeMb!: number;
  @ApiPropertyOptional({ description: 'Rỗng với .docx, .txt và PDF không bóc tách được' })
  pageCount?: number | null;
  @ApiProperty({ description: 'Sai nghĩa là bản quét thuần ảnh — không dùng được cho AI (NL.04)' })
  hasTextLayer!: boolean;
  @ApiProperty({ example: 1 }) versionNo!: number;
  @ApiPropertyOptional({ description: 'Mã tài liệu của phiên bản trước trong chuỗi thay thế' })
  previousVersionId?: string | null;
  @ApiProperty({ enum: material_status }) status!: material_status;
  @ApiProperty({
    enum: ['cho_lap_chi_muc', 'khong_ap_dung'],
    description: 'Tệp có hợp lệ để lập chỉ mục kho tri thức Trợ giảng hay không',
  })
  indexingStatus!: IndexingStatus;
  @ApiProperty() uploadedByCode!: string;
  @ApiProperty() uploadedByName!: string;
  @ApiProperty() createdAt!: Date;
}

/** Một nhóm tài liệu theo chương — `FC.LMSC.TLH.01`. */
export class MaterialGroupDto {
  @ApiPropertyOptional({ description: 'Rỗng ở nhóm *Chưa gắn chương*, nhóm này luôn xếp cuối' })
  topicId?: string | null;
  @ApiPropertyOptional() topicCode?: string | null;
  @ApiProperty({ example: 'Tầng mạng và định tuyến IP' }) topicName!: string;
  @ApiProperty({ type: [MaterialDto] }) materials!: MaterialDto[];
}

export class TopicChoiceDto {
  @ApiProperty() id!: string;
  @ApiProperty() code!: string;
  @ApiProperty() name!: string;
}

export class MaterialListDto {
  @ApiProperty() classId!: string;
  @ApiProperty() classCode!: string;
  @ApiProperty() className!: string;
  @ApiProperty({
    description:
      'Người gọi có được tải lên, sửa, thay phiên bản và gỡ tài liệu hay không. Sai thì giao ' +
      'diện ẩn mọi nút thao tác và chuyển sang chế độ chỉ xem (NL.02, NL.03).',
  })
  canManage!: boolean;
  @ApiProperty({ description: 'Giới hạn dung lượng đang áp, lấy từ cấu hình hệ thống' })
  maxFileSizeMb!: number;
  @ApiProperty({ description: 'Công tắc Trợ giảng có hiệu lực cho lớp này hay không' })
  tutorEnabled!: boolean;
  @ApiProperty({ type: [MaterialGroupDto] }) groups!: MaterialGroupDto[];
  @ApiProperty({
    type: [TopicChoiceDto],
    description: 'Chương *Đang dùng* của môn, để chọn trong hộp thoại tải lên (FC.LMSC.TLH.05)',
  })
  topicChoices!: TopicChoiceDto[];
  @ApiProperty({ description: 'Tổng số tài liệu *Đang dùng*' }) totalActive!: number;
}

export class UploadMaterialDto {
  @ApiProperty({ maxLength: 200, description: 'Tên hiển thị cho sinh viên' })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title!: string;

  @ApiPropertyOptional({ description: 'Chương liên quan; không gửi thì tài liệu vào nhóm Chưa gắn chương' })
  @IsOptional()
  @IsUUID()
  topicId?: string;
}

export class UpdateMaterialDto {
  @ApiPropertyOptional({ maxLength: 200 })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title?: string;

  @ApiPropertyOptional({
    description:
      'Gửi chuỗi rỗng để bỏ gắn chương, gửi mã chương để đổi chương. Không gửi thì giữ nguyên.',
  })
  @IsOptional()
  @IsString()
  topicId?: string;
}

export class MaterialResultDto {
  @ApiProperty({ example: 'Đã tải lên tài liệu Slide chương 1 vào kho của lớp IT3080-01.' })
  message!: string;
  @ApiProperty({ type: MaterialDto }) material!: MaterialDto;
}

/**
 * Ảnh hưởng khi gỡ một tài liệu — `TD.04`, `FC.LMSC.TLH.08`.
 *
 * Ba con số này nằm ở CSDL của các dịch vụ khác (`gr2_tgar`, `gr2_ltht`,
 * `gr2_qltn`) theo nguyên tắc mỗi dịch vụ một CSDL, nên Core KHÔNG đọc được.
 * Trả `null` thay vì `0`: hiện số 0 trong khi thật ra chưa đo được sẽ khiến
 * giảng viên tin là gỡ tài liệu này không ảnh hưởng gì.
 */
export class MaterialImpactDto {
  @ApiProperty() materialId!: string;
  @ApiProperty() title!: string;
  @ApiPropertyOptional({ description: 'Số câu trả lời chuẩn của Trợ giảng sẽ bị tạm ngưng' })
  tutorAnswers!: number | null;
  @ApiPropertyOptional({ description: 'Số chặng lộ trình đang giao đọc tài liệu' })
  pathStages!: number | null;
  @ApiPropertyOptional({ description: 'Số câu hỏi đang trích dẫn tài liệu' })
  quizQuestions!: number | null;
  @ApiProperty({ description: 'Nói rõ phần nào chưa đo được và vì sao' })
  note!: string;
}
