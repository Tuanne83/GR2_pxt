import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { class_status, user_role } from '@prisma/client';
import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { AiFlagKey } from '../../common/config-keys';
import { ClassMembership } from '../class-access.service';

export class SemesterChoiceDto {
  @ApiProperty() id!: string;
  @ApiProperty({ example: '2025.1' }) code!: string;
  @ApiProperty() name!: string;
  @ApiProperty() isCurrent!: boolean;
}

/** Một thẻ lớp học phần trên `SCR-02` — `FC.LMSC.KGL.02`, `CB.03`. */
export class ClassCardDto {
  @ApiProperty() id!: string;
  @ApiProperty({ example: 'IT3080-01' }) classCode!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ example: 'IT3080' }) courseCode!: string;
  @ApiProperty() courseName!: string;
  @ApiProperty({ example: 3 }) credits!: number;
  @ApiProperty() departmentName!: string;
  @ApiProperty() semesterCode!: string;
  @ApiProperty() instructorName!: string;
  @ApiPropertyOptional() schedule?: string | null;
  @ApiPropertyOptional() room?: string | null;
  @ApiProperty({ description: 'Số sinh viên đang học' }) enrolledCount!: number;
  @ApiProperty() maxStudents!: number;
  @ApiProperty({ enum: class_status }) status!: class_status;
  @ApiProperty({
    type: [String],
    description:
      'Huy hiệu các phân hệ AI đang KHẢ DỤNG THẬT cho lớp này — đã tính phép giao công tắc toàn ' +
      'trường, phạm vi lớp áp dụng và cờ cấp lớp (BR.KGL.02)',
  })
  activeAiModules!: AiFlagKey[];
}

export class DashboardDto {
  @ApiProperty({ enum: user_role }) role!: user_role;
  @ApiProperty({ type: [SemesterChoiceDto], description: 'Danh sách cho hộp lọc Học kỳ đào tạo' })
  semesters!: SemesterChoiceDto[];
  @ApiPropertyOptional({ description: 'Học kỳ đang xem; rỗng khi hệ thống chưa có học kỳ nào' })
  selectedSemesterId?: string | null;
  @ApiProperty({ type: [ClassCardDto] }) classes!: ClassCardDto[];
  @ApiProperty({ description: 'Số thông báo chưa đọc, cho con số đỏ trên biểu tượng chuông' })
  unreadCount!: number;
  @ApiPropertyOptional({
    description:
      'Câu hiển thị ở khung trạng thái trống khi người dùng không có lớp nào trong kỳ (TD.04). ' +
      'Rỗng khi danh sách có dữ liệu.',
  })
  emptyMessage?: string | null;
}

export class ListDashboardQueryDto {
  @ApiPropertyOptional({ description: 'Không gửi thì lấy học kỳ hiện hành, hoặc kỳ mới nhất' })
  @IsOptional()
  @IsUUID()
  semesterId?: string;

  @ApiPropertyOptional({ description: 'Tìm theo Mã lớp hoặc Tên lớp học phần (TD.01)' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  keyword?: string;
}

export class ClassMemberDto {
  @ApiProperty() id!: string;
  @ApiProperty({ example: '20236010' }) loginCode!: string;
  @ApiProperty() fullName!: string;
  @ApiProperty() email!: string;
}

/**
 * Một tab trên thanh điều hướng của `SCR-03` — `FC.LMSC.KGL.04`, `CB.06`.
 *
 * Tab của phân hệ AI bị tắt vẫn ĐƯỢC trả về kèm `available: false`, không bị
 * lược khỏi danh sách: `NL.02` yêu cầu hiển thị nhãn *Tạm ngưng / Bảo trì* trên
 * chính tab đó. Bỏ tab đi thì người dùng không biết tính năng tồn tại mà đang
 * bảo trì, chỉ thấy nó biến mất.
 */
export class WorkspaceTabDto {
  @ApiProperty({ example: 'tro-giang' }) key!: string;
  @ApiProperty({ example: 'Trợ giảng AI' }) label!: string;
  @ApiProperty() available!: boolean;
  @ApiPropertyOptional({
    description: 'Câu thông báo E-LM-09 để hiện khi người dùng bấm vào tab đang tạm ngưng',
  })
  unavailableMessage?: string | null;
}

export class ClassWorkspaceDto {
  @ApiProperty() id!: string;
  @ApiProperty() classCode!: string;
  @ApiProperty() name!: string;
  @ApiProperty({
    description:
      'Mã định danh môn học gốc. Cần cho tab *Chuẩn đầu ra môn học* và danh mục chương — hai thứ ' +
      'đó gắn với MÔN, không gắn lớp, nên giao diện phải có mã môn mới gọi được.',
  })
  courseId!: string;
  @ApiProperty() courseCode!: string;
  @ApiProperty() courseName!: string;
  @ApiProperty() credits!: number;
  @ApiProperty() departmentName!: string;
  @ApiProperty() semesterCode!: string;
  @ApiProperty() semesterName!: string;
  @ApiPropertyOptional() schedule?: string | null;
  @ApiPropertyOptional() room?: string | null;
  @ApiProperty({ enum: class_status }) status!: class_status;
  @ApiProperty() enrolledCount!: number;
  @ApiProperty() maxStudents!: number;

  @ApiProperty({
    enum: ['instructor', 'student', 'admin', 'outsider'],
    description: 'Tư cách của người gọi đối với lớp này',
  })
  membership!: ClassMembership;
  @ApiProperty({ description: 'Được sửa dữ liệu trong lớp hay không — chỉ giảng viên phụ trách lớp Đang hoạt động' })
  canManage!: boolean;

  @ApiProperty({ type: ClassMemberDto }) instructor!: ClassMemberDto;
  @ApiProperty({ type: [ClassMemberDto], description: 'Sinh viên có ghi danh *Đang học*' })
  students!: ClassMemberDto[];

  @ApiProperty({
    description: 'Trạng thái khả dụng thật của bốn phân hệ AI cho lớp này',
    example: {
      FLAG_AI_TUTOR_RAG: true,
      FLAG_AI_ESSAY_GRADING: true,
      FLAG_AI_QUIZ_GEN: false,
      FLAG_AI_LEARNING_PATH: true,
    },
  })
  aiFlags!: Record<AiFlagKey, boolean>;

  @ApiProperty({ type: [WorkspaceTabDto] }) tabs!: WorkspaceTabDto[];
}
