import { Injectable } from '@nestjs/common';
import { Prisma, enrollment_status, user_role } from '@prisma/client';
import { errorMessage } from '../common/errors';
import { AiFlagKey } from '../common/config-keys';
import { SystemSettingsService } from '../common/system-settings.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/auth.types';
import { ClassAccessService } from './class-access.service';
import {
  ClassCardDto,
  ClassWorkspaceDto,
  DashboardDto,
  ListDashboardQueryDto,
  WorkspaceTabDto,
} from './dto/workspace.dto';

const CARD_INCLUDE = {
  semesters: { select: { code: true } },
  courses: { select: { code: true, name: true, credits: true, departments: { select: { name: true } } } },
  user_accounts: { select: { full_name: true } },
} as const;

type CardRow = Prisma.course_classesGetPayload<{ include: typeof CARD_INCLUDE }>;

/** Tab luôn có, không phụ thuộc công tắc AI nào. */
interface CoreTab {
  key: string;
  label: string;
}

const CORE_TABS: CoreTab[] = [
  { key: 'tong-quan', label: 'Tổng quan & Thành viên' },
  { key: 'tai-lieu', label: 'Tài liệu học phần' },
];

/** Tab của phân hệ AI — khả dụng theo đúng công tắc tương ứng. */
const AI_TABS: Array<CoreTab & { flag: AiFlagKey }> = [
  { key: 'de-trac-nghiem', label: 'Đề trắc nghiệm', flag: 'FLAG_AI_QUIZ_GEN' },
  { key: 'bai-tu-luan', label: 'Bài tập tự luận', flag: 'FLAG_AI_ESSAY_GRADING' },
  { key: 'lo-trinh', label: 'Lộ trình học tập', flag: 'FLAG_AI_LEARNING_PATH' },
  { key: 'tro-giang', label: 'Trợ giảng AI', flag: 'FLAG_AI_TUTOR_RAG' },
];

/**
 * FC.LMSC.KGL — Dashboard `SCR-02` và Không gian lớp học `SCR-03`.
 *
 * Nguyên tắc chi phối: **sự cố hoặc việc tắt một phân hệ AI tuyệt đối không
 * được làm lỗi hai màn này** (`BR.KGL.02`). Vì vậy trạng thái công tắc chỉ được
 * dùng để gắn nhãn cho tab, chưa bao giờ để quyết định có trả về màn hình hay
 * không — màn hình luôn dựng được, phần cốt lõi luôn hoạt động.
 */
@Injectable()
export class WorkspaceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: ClassAccessService,
    private readonly settings: SystemSettingsService,
    private readonly notifications: NotificationsService,
  ) {}

  /** Trang chủ Dashboard — `CB.02`, `CB.03`, `TD.01`, `TD.04`. */
  async dashboard(user: AuthenticatedUser, query: ListDashboardQueryDto): Promise<DashboardDto> {
    const semesters = await this.prisma.semesters.findMany({
      orderBy: { start_date: 'desc' },
      select: { id: true, code: true, name: true, is_current: true },
    });

    // CB.02: mặc định học kỳ hiện hành; chưa đặt cờ thì lấy kỳ mới nhất. Mã học
    // kỳ gửi lên không khớp kỳ nào thì cũng rơi về mặc định này thay vì trả danh
    // sách rỗng — rỗng sẽ bị đọc thành "bạn không có lớp nào".
    const requested = query.semesterId
      ? semesters.find((s) => s.id === query.semesterId)
      : undefined;
    const selected = requested ?? semesters.find((s) => s.is_current) ?? semesters[0];

    const [rows, unreadCount] = await Promise.all([
      selected ? this.classesOf(user, selected.id, query.keyword) : Promise.resolve([]),
      this.notifications.unreadCount(user.userId),
    ]);

    const classes = await Promise.all(rows.map((row) => this.toCard(row)));

    return {
      role: user.role,
      semesters: semesters.map((s) => ({
        id: s.id,
        code: s.code,
        name: s.name,
        isCurrent: s.is_current,
      })),
      selectedSemesterId: selected?.id ?? null,
      classes,
      unreadCount,
      emptyMessage: classes.length === 0 ? this.emptyMessage(user.role, query.keyword) : null,
    };
  }

  /** Không gian lớp học chi tiết — `CB.05`, `CB.06`, `TD.03`, `NL.01`, `NL.02`. */
  async classWorkspace(classId: string, user: AuthenticatedUser): Promise<ClassWorkspaceDto> {
    // Chặn người ngoài lớp TRƯỚC khi đọc bất cứ dữ liệu nào của lớp — `E-LM-07`.
    const access = await this.access.requireMember(classId, user);

    const cls = await this.prisma.course_classes.findUniqueOrThrow({
      where: { id: classId },
      include: {
        semesters: { select: { code: true, name: true } },
        courses: {
          select: { code: true, name: true, credits: true, departments: { select: { name: true } } },
        },
        user_accounts: { select: { id: true, login_code: true, full_name: true, email: true } },
      },
    });

    const [enrollments, aiFlags] = await Promise.all([
      this.prisma.class_enrollments.findMany({
        where: { class_id: classId, status: enrollment_status.studying },
        include: {
          user_accounts: {
            select: { id: true, login_code: true, full_name: true, email: true },
          },
        },
        orderBy: { user_accounts: { login_code: 'asc' } },
      }),
      this.settings.effectiveAiFlags({
        id: classId,
        ai_tutor_enabled: cls.ai_tutor_enabled,
        ai_essay_enabled: cls.ai_essay_enabled,
        ai_quiz_enabled: cls.ai_quiz_enabled,
        ai_path_enabled: cls.ai_path_enabled,
      }),
    ]);

    return {
      id: cls.id,
      classCode: cls.class_code,
      name: cls.name,
      courseId: cls.course_id,
      courseCode: cls.courses.code,
      courseName: cls.courses.name,
      credits: cls.courses.credits,
      departmentName: cls.courses.departments.name,
      semesterCode: cls.semesters.code,
      semesterName: cls.semesters.name,
      schedule: cls.schedule,
      room: cls.room,
      status: cls.status,
      enrolledCount: enrollments.length,
      maxStudents: cls.max_students,
      membership: access.membership,
      canManage: access.canManage,
      instructor: {
        id: cls.user_accounts.id,
        loginCode: cls.user_accounts.login_code,
        fullName: cls.user_accounts.full_name,
        email: cls.user_accounts.email,
      },
      students: enrollments.map((e) => ({
        id: e.user_accounts.id,
        loginCode: e.user_accounts.login_code,
        fullName: e.user_accounts.full_name,
        email: e.user_accounts.email,
      })),
      aiFlags,
      tabs: this.tabs(aiFlags, access.membership),
    };
  }

  // ──────────────── Phần dùng nội bộ ────────────────

  /**
   * Lớp của người dùng trong một học kỳ — `CB.02`.
   *
   * Giảng viên: lớp mình phụ trách. Sinh viên: lớp có ghi danh *Đang học*.
   * Quản trị viên: mọi lớp của kỳ — họ không phải thành viên lớp nào nhưng vẫn
   * cần một chỗ xem toàn cảnh kỳ đang vận hành.
   */
  private classesOf(user: AuthenticatedUser, semesterId: string, keyword?: string) {
    const where: Prisma.course_classesWhereInput = { semester_id: semesterId };

    if (user.role === user_role.instructor) {
      where.instructor_id = user.userId;
    } else if (user.role === user_role.student) {
      where.class_enrollments = {
        some: { student_id: user.userId, status: enrollment_status.studying },
      };
    }

    // TD.01: tìm theo Mã lớp hoặc Tên lớp học phần.
    if (keyword) {
      where.OR = [
        { class_code: { contains: keyword, mode: 'insensitive' } },
        { name: { contains: keyword, mode: 'insensitive' } },
      ];
    }

    return this.prisma.course_classes.findMany({
      where,
      include: CARD_INCLUDE,
      orderBy: { class_code: 'asc' },
    });
  }

  private async toCard(row: CardRow): Promise<ClassCardDto> {
    const flags = await this.settings.effectiveAiFlags({
      id: row.id,
      ai_tutor_enabled: row.ai_tutor_enabled,
      ai_essay_enabled: row.ai_essay_enabled,
      ai_quiz_enabled: row.ai_quiz_enabled,
      ai_path_enabled: row.ai_path_enabled,
    });

    return {
      id: row.id,
      classCode: row.class_code,
      name: row.name,
      courseCode: row.courses.code,
      courseName: row.courses.name,
      credits: row.courses.credits,
      departmentName: row.courses.departments.name,
      semesterCode: row.semesters.code,
      instructorName: row.user_accounts.full_name,
      schedule: row.schedule,
      room: row.room,
      enrolledCount: row.current_enrollment,
      maxStudents: row.max_students,
      status: row.status,
      activeAiModules: (Object.keys(flags) as AiFlagKey[]).filter((k) => flags[k]),
    };
  }

  /**
   * Thanh tab theo vai trò và trạng thái công tắc — `CB.06`, `NL.02`.
   *
   * Tab *Báo cáo & Thống kê* và *Chuẩn đầu ra môn học* chỉ hiện với giảng viên
   * phụ trách và Quản trị viên: `CB.06` ghi rõ `SCR-14` chỉ dành cho giảng viên
   * phụ trách lớp, còn chuẩn đầu ra là việc của giảng viên theo `BR.CDR.01`.
   */
  private tabs(aiFlags: Record<AiFlagKey, boolean>, membership: string): WorkspaceTabDto[] {
    const tabs: WorkspaceTabDto[] = CORE_TABS.map((t) => ({
      key: t.key,
      label: t.label,
      available: true,
      unavailableMessage: null,
    }));

    if (membership === 'instructor' || membership === 'admin') {
      tabs.push({
        key: 'chuan-dau-ra',
        label: 'Chuẩn đầu ra môn học',
        available: true,
        unavailableMessage: null,
      });
    }

    for (const tab of AI_TABS) {
      const available = aiFlags[tab.flag];
      tabs.push({
        key: tab.key,
        label: tab.label,
        available,
        // E-LM-09: câu thông báo lấy từ danh mục mã lỗi sinh ra từ tài liệu, để
        // giao diện không phải tự gõ lại câu chữ.
        unavailableMessage: available ? null : errorMessage('E-LM-09'),
      });
    }

    if (membership === 'instructor') {
      tabs.push({
        key: 'bao-cao',
        label: 'Báo cáo & Thống kê',
        available: true,
        unavailableMessage: null,
      });
    }

    return tabs;
  }

  private emptyMessage(role: user_role, keyword?: string): string {
    if (keyword) {
      return `Không có lớp học phần nào khớp từ khóa "${keyword}" trong học kỳ này.`;
    }

    // TD.04: câu nguyên văn của tài liệu, dành cho giảng viên và sinh viên.
    if (role === user_role.admin) {
      return 'Học kỳ này chưa có lớp học phần nào được mở.';
    }

    return (
      'Bạn chưa được phân công hoặc ghi danh vào lớp học phần nào trong học kỳ này. ' +
      'Vui lòng chờ Quản trị viên phân lớp hoặc chọn học kỳ khác để tra cứu.'
    );
  }
}
