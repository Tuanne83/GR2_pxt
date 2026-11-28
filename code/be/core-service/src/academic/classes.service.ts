import { HttpStatus, Injectable } from '@nestjs/common';
import { Prisma, class_status, user_role, user_status } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { AUDIT_ACTIONS, AUDIT_ENTITIES } from '../common/audit-actions';
import { AuditService } from '../common/audit.service';
import {
  NOTIFICATION_LINK,
  NOTIFICATION_TYPES,
  NotificationType,
} from '../common/notification-types';
import { AppException } from '../common/app.exception';
import { PreconditionFailure } from '../common/precondition.exception';
import { PrismaService } from '../prisma/prisma.service';
import {
  CourseClassDto,
  InstructorDto,
  ListClassesQueryDto,
  MAX_STUDENTS_DEFAULT,
  OpenClassDto,
  OpenClassResultDto,
  UpdateClassDto,
} from './dto/classes.dto';

/** Hình dạng dữ liệu lớp kèm các quan hệ cần cho `CourseClassDto`. */
const CLASS_INCLUDE = {
  semesters: { select: { code: true } },
  courses: { select: { code: true, name: true, departments: { select: { name: true } } } },
  user_accounts: { select: { full_name: true, login_code: true } },
} as const;

/**
 * FC.LMSC.MLH — mở lớp học phần và phân công giảng viên.
 *
 * Lớp học phần là **đơn vị cô lập** của toàn hệ thống: học liệu, đề thi, bài
 * nộp, lộ trình và kho tri thức Trợ giảng đều gắn vào một lớp và không thấy
 * được từ lớp khác. Vì vậy ba thứ tạo nên định danh của lớp — học kỳ, môn học
 * gốc, mã lớp — không sửa được sau khi mở (`BR.MLH.01`); sửa chúng là biến lớp
 * này thành lớp khác trong khi dữ liệu học vụ đã gắn vào đây.
 */
@Injectable()
export class ClassesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /**
   * Danh bạ Giảng viên cho hộp thoại mở lớp — `CB.02`.
   *
   * Loại tài khoản **Đã khóa** (`BR.MLH.02`), nhưng GIỮ tài khoản *Chờ kích
   * hoạt*: giảng viên mới được cấp tài khoản vẫn phải nhận được lớp trước khi
   * họ đăng nhập lần đầu — đó là thứ tự làm việc bình thường của phòng đào tạo.
   */
  async listInstructors(): Promise<InstructorDto[]> {
    const rows = await this.prisma.user_accounts.findMany({
      where: { role: user_role.instructor, status: { not: user_status.locked } },
      orderBy: { full_name: 'asc' },
      include: {
        departments: { select: { name: true } },
        _count: { select: { course_classes: { where: { status: class_status.active } } } },
      },
    });

    return rows.map((r) => ({
      id: r.id,
      loginCode: r.login_code,
      fullName: r.full_name,
      email: r.email,
      departmentName: r.departments.name,
      status: r.status,
      activeClassCount: r._count.course_classes,
    }));
  }

  async list(query: ListClassesQueryDto): Promise<CourseClassDto[]> {
    const where: Prisma.course_classesWhereInput = {};
    if (query.keyword) {
      where.OR = [
        { class_code: { contains: query.keyword, mode: 'insensitive' } },
        { name: { contains: query.keyword, mode: 'insensitive' } },
      ];
    }
    if (query.semesterId) where.semester_id = query.semesterId;
    if (query.courseId) where.course_id = query.courseId;
    if (query.instructorId) where.instructor_id = query.instructorId;
    if (query.status) where.status = query.status;

    const rows = await this.prisma.course_classes.findMany({
      where,
      orderBy: [{ created_at: 'desc' }, { class_code: 'asc' }],
      include: CLASS_INCLUDE,
    });

    return rows.map(toDto);
  }

  /** Mở lớp — `CB.06` đến `CB.08`. */
  async open(dto: OpenClassDto, adminId: string): Promise<OpenClassResultDto> {
    const semester = await this.prisma.semesters.findUnique({
      where: { id: dto.semesterId },
      select: { id: true, code: true },
    });
    if (!semester) throw new PreconditionFailure('Học kỳ không tồn tại');

    const course = await this.prisma.courses.findUnique({
      where: { id: dto.courseId },
      select: { id: true, code: true },
    });
    if (!course) throw new PreconditionFailure('Môn học không tồn tại');

    await this.assertInstructorAssignable(dto.instructorId);
    await this.assertClassCodeFree(dto.semesterId, dto.classCode);

    const id = randomUUID();
    const maxStudents = dto.maxStudents ?? MAX_STUDENTS_DEFAULT;

    // CB.02: bốn phân hệ AI mặc định BẬT. Lớp mở ra là để dùng được ngay; muốn
    // tắt thì Quản trị viên tắt có chủ đích.
    const aiFlags = {
      ai_tutor_enabled: dto.aiTutorEnabled ?? true,
      ai_essay_enabled: dto.aiEssayEnabled ?? true,
      ai_quiz_enabled: dto.aiQuizEnabled ?? true,
      ai_path_enabled: dto.aiPathEnabled ?? true,
    };

    const row = await this.writeUnique(
      () =>
        this.prisma.$transaction(async (tx) => {
          const created = await tx.course_classes.create({
            data: {
              id,
              semester_id: dto.semesterId,
              course_id: dto.courseId,
              instructor_id: dto.instructorId,
              class_code: dto.classCode,
              name: dto.name,
              schedule: dto.schedule ?? null,
              room: dto.room ?? null,
              max_students: maxStudents,
              current_enrollment: 0,
              status: class_status.active,
              ...aiFlags,
            },
            include: CLASS_INCLUDE,
          });

          await this.notify(tx, dto.instructorId, id, {
            type: NOTIFICATION_TYPES.CLASS_ASSIGNED,
            title: 'Bạn được phân công phụ trách lớp học phần mới',
            content:
              `Bạn vừa được phân công phụ trách lớp ${dto.classCode} — ${dto.name} ` +
              `(học kỳ ${semester.code}). Mở không gian lớp để tải học liệu và bắt đầu giảng dạy.`,
          });

          await this.audit.record(
            {
              action: AUDIT_ACTIONS.CLASS_OPEN,
              targetEntity: AUDIT_ENTITIES.COURSE_CLASS,
              targetId: id,
              actorId: adminId,
              details: {
                class_code: dto.classCode,
                hoc_ky: semester.code,
                mon_hoc: course.code,
                giang_vien_id: dto.instructorId,
                si_so_toi_da: maxStudents,
                co_ai: aiFlags,
              },
            },
            tx,
          );

          return created;
        }),
      'classCode',
    );

    return {
      message: `Đã mở lớp học phần ${dto.classCode} và phân công giảng viên thành công!`,
      courseClass: toDto(row),
    };
  }

  /**
   * Sửa lớp và bàn giao giảng viên — `TD.01`.
   *
   * Khi đổi giảng viên, phần Core làm được là: chuyển quyền phụ trách và báo
   * cho CẢ HAI người. Việc chuyển bản nháp đề thi và hàng đợi chấm bài
   * (`BR.MLH.02`) nằm ở CSDL của `ai-quiz-service` và `ai-grading-service` —
   * Core không với tới được, nên phần đó chờ hai dịch vụ ấy có dữ liệu thật
   * (Sprint 5 và 6). Ghi rõ ở đây để không ai tưởng đã làm xong.
   */
  async update(id: string, dto: UpdateClassDto, adminId: string): Promise<CourseClassDto> {
    const before = await this.prisma.course_classes.findUnique({
      where: { id },
      include: CLASS_INCLUDE,
    });
    if (!before) throw new PreconditionFailure('Không tìm thấy lớp học phần', HttpStatus.NOT_FOUND);

    const hasValue = Object.values(dto).some((v) => v !== undefined);
    if (!hasValue) {
      throw new PreconditionFailure('Không có thông tin nào được gửi lên để cập nhật');
    }

    // NL.02 / E-LM-05: sĩ số mới không được nhỏ hơn số sinh viên ĐANG HỌC.
    // Hạ xuống dưới mức đó nghĩa là có sinh viên bị bỏ ra ngoài danh sách mà
    // không ai quyết định rút họ khỏi lớp.
    if (dto.maxStudents !== undefined && dto.maxStudents < before.current_enrollment) {
      throw new AppException('E-LM-05', HttpStatus.BAD_REQUEST, 'maxStudents');
    }

    const changingInstructor =
      dto.instructorId !== undefined && dto.instructorId !== before.instructor_id;
    if (changingInstructor) {
      await this.assertInstructorAssignable(dto.instructorId!);
    }

    const row = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.course_classes.update({
        where: { id },
        data: {
          ...(dto.name === undefined ? {} : { name: dto.name }),
          ...(dto.instructorId === undefined ? {} : { instructor_id: dto.instructorId }),
          ...(dto.schedule === undefined ? {} : { schedule: dto.schedule }),
          ...(dto.room === undefined ? {} : { room: dto.room }),
          ...(dto.maxStudents === undefined ? {} : { max_students: dto.maxStudents }),
          ...(dto.aiTutorEnabled === undefined ? {} : { ai_tutor_enabled: dto.aiTutorEnabled }),
          ...(dto.aiEssayEnabled === undefined ? {} : { ai_essay_enabled: dto.aiEssayEnabled }),
          ...(dto.aiQuizEnabled === undefined ? {} : { ai_quiz_enabled: dto.aiQuizEnabled }),
          ...(dto.aiPathEnabled === undefined ? {} : { ai_path_enabled: dto.aiPathEnabled }),
        },
        include: CLASS_INCLUDE,
      });

      if (changingInstructor) {
        // Báo cho cả hai: người cũ cần biết mình không còn phụ trách, người mới
        // cần biết có lớp để nhận. Thiếu một trong hai là có người làm việc
        // trên thông tin sai.
        await this.notify(tx, before.instructor_id, id, {
          type: NOTIFICATION_TYPES.CLASS_UNASSIGNED,
          title: 'Bạn đã được chuyển khỏi lớp học phần',
          content:
            `Lớp ${before.class_code} — ${before.name} đã được chuyển cho giảng viên khác. ` +
            `Bạn không còn quyền quản lý lớp này.`,
        });
        await this.notify(tx, dto.instructorId!, id, {
          type: NOTIFICATION_TYPES.CLASS_ASSIGNED,
          title: 'Bạn được phân công phụ trách lớp học phần',
          content:
            `Bạn vừa nhận phụ trách lớp ${updated.class_code} — ${updated.name}. ` +
            `Mở không gian lớp để tiếp nhận học liệu và sổ điểm.`,
        });

        await this.audit.record(
          {
            action: AUDIT_ACTIONS.CLASS_REASSIGN_INSTRUCTOR,
            targetEntity: AUDIT_ENTITIES.COURSE_CLASS,
            targetId: id,
            actorId: adminId,
            details: {
              class_code: before.class_code,
              giang_vien_truoc: before.instructor_id,
              giang_vien_sau: dto.instructorId,
            },
          },
          tx,
        );
      }

      await this.audit.record(
        {
          action: AUDIT_ACTIONS.CLASS_UPDATE,
          targetEntity: AUDIT_ENTITIES.COURSE_CLASS,
          targetId: id,
          actorId: adminId,
          details: {
            class_code: before.class_code,
            truoc: {
              name: before.name,
              si_so_toi_da: before.max_students,
              lich_hoc: before.schedule,
              phong: before.room,
              co_ai: aiFlagsOf(before),
            },
            sau: {
              name: updated.name,
              si_so_toi_da: updated.max_students,
              lich_hoc: updated.schedule,
              phong: updated.room,
              co_ai: aiFlagsOf(updated),
            },
          },
        },
        tx,
      );

      return updated;
    });

    return toDto(row);
  }

  /**
   * Kết thúc / lưu trữ lớp — `TD.02`.
   *
   * Chỉ đổi trạng thái, KHÔNG xóa gì. `BR.MLH.04` quy định lớp *Đã kết thúc*
   * vẫn cho xem học liệu, sổ điểm và hỏi đáp ôn tập — việc chặn phát sinh dữ
   * liệu MỚI (đề thi, bài nộp, phúc khảo, bài kiểm chứng) thuộc trách nhiệm
   * của từng phân hệ đó, mỗi nơi tự kiểm trạng thái lớp trước khi cho tạo.
   */
  async end(id: string, adminId: string): Promise<CourseClassDto> {
    const before = await this.prisma.course_classes.findUnique({
      where: { id },
      include: CLASS_INCLUDE,
    });
    if (!before) throw new PreconditionFailure('Không tìm thấy lớp học phần', HttpStatus.NOT_FOUND);

    if (before.status === class_status.ended) {
      throw new PreconditionFailure('Lớp học phần đã ở trạng thái Đã kết thúc');
    }

    const row = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.course_classes.update({
        where: { id },
        data: { status: class_status.ended },
        include: CLASS_INCLUDE,
      });

      await this.notify(tx, before.instructor_id, id, {
        type: NOTIFICATION_TYPES.CLASS_ENDED,
        title: 'Lớp học phần đã kết thúc',
        content:
          `Lớp ${before.class_code} — ${before.name} đã chuyển sang trạng thái Đã kết thúc. ` +
          `Bạn và sinh viên vẫn xem được học liệu và sổ điểm.`,
      });

      await this.audit.record(
        {
          action: AUDIT_ACTIONS.CLASS_END,
          targetEntity: AUDIT_ENTITIES.COURSE_CLASS,
          targetId: id,
          actorId: adminId,
          details: {
            class_code: before.class_code,
            status_truoc: before.status,
            status_sau: class_status.ended,
            si_so_luc_ket_thuc: before.current_enrollment,
          },
        },
        tx,
      );

      return updated;
    });

    return toDto(row);
  }

  /**
   * Xóa lớp mở nhầm — `NL.03`.
   *
   * Chỉ xóa được lớp **chưa phát sinh gì**: chưa có sinh viên ghi danh, chưa có
   * học liệu, chưa có thông báo nào trỏ tới. Lớp đã dùng thật thì phải dùng
   * *Kết thúc* (`TD.02`) để giữ sổ điểm và lịch sử.
   *
   * Core chỉ thấy được dữ liệu trong CSDL của chính nó. Đề thi, bài nộp tự luận
   * và lộ trình nằm ở CSDL của ba dịch vụ AI — phép kiểm ở đây KHÔNG phủ được
   * chúng. Hiện an toàn vì ba dịch vụ đó chưa có dữ liệu; khi có thì phải hỏi
   * chúng trước khi cho xóa.
   */
  async remove(id: string, adminId: string): Promise<void> {
    const row = await this.prisma.course_classes.findUnique({
      where: { id },
      include: {
        _count: {
          select: { class_enrollments: true, course_materials: true, notifications: true },
        },
      },
    });
    if (!row) throw new PreconditionFailure('Không tìm thấy lớp học phần', HttpStatus.NOT_FOUND);

    if (row._count.class_enrollments > 0 || row._count.course_materials > 0) {
      throw new AppException('E-LM-03', HttpStatus.CONFLICT);
    }

    await this.prisma.$transaction(async (tx) => {
      // Thông báo "bạn được phân công lớp này" trỏ tới lớp qua khóa ngoại, nên
      // phải dọn trước. Đây là thông báo do chính việc mở lớp sinh ra, xóa cùng
      // lớp là đúng — không phải dữ liệu học vụ của ai.
      await tx.notifications.deleteMany({ where: { class_id: id } });
      await tx.course_classes.delete({ where: { id } });

      await this.audit.record(
        {
          action: AUDIT_ACTIONS.CLASS_DELETE,
          targetEntity: AUDIT_ENTITIES.COURSE_CLASS,
          targetId: id,
          actorId: adminId,
          details: { class_code: row.class_code, name: row.name },
        },
        tx,
      );
    });
  }

  /**
   * NL.01 / E-LM-04 — tổ hợp (Học kỳ, Mã lớp) phải duy nhất.
   *
   * Cùng một mã lớp ở hai học kỳ khác nhau là HỢP LỆ — `IT4010-01` mở lại mỗi
   * kỳ là chuyện bình thường. Chỉ trùng trong cùng một kỳ mới là lỗi.
   */
  private async assertClassCodeFree(semesterId: string, classCode: string): Promise<void> {
    const existing = await this.prisma.course_classes.findFirst({
      where: {
        semester_id: semesterId,
        class_code: { equals: classCode, mode: 'insensitive' },
      },
      select: { id: true },
    });
    if (existing) throw new AppException('E-LM-04', HttpStatus.CONFLICT, 'classCode');
  }

  /** NL.02 / E-LM-05 — tài khoản phải mang vai trò Giảng viên và không bị khóa. */
  private async assertInstructorAssignable(instructorId: string): Promise<void> {
    const account = await this.prisma.user_accounts.findUnique({
      where: { id: instructorId },
      select: { role: true, status: true },
    });

    if (!account || account.role !== user_role.instructor) {
      throw new AppException('E-LM-05', HttpStatus.BAD_REQUEST, 'instructorId');
    }
    if (account.status === user_status.locked) {
      throw new AppException('E-LM-05', HttpStatus.BAD_REQUEST, 'instructorId');
    }
  }

  /** Thông báo nội bộ gắn với lớp — `CB.07`, `TD.01`, `TD.02`. */
  private async notify(
    tx: Prisma.TransactionClient,
    recipientId: string,
    classId: string,
    content: { type: NotificationType; title: string; content: string },
  ): Promise<void> {
    await tx.notifications.create({
      data: {
        id: randomUUID(),
        recipient_id: recipientId,
        class_id: classId,
        type: content.type,
        title: content.title,
        content: content.content,
        link_target: NOTIFICATION_LINK.classWorkspace(classId),
      },
    });
  }

  /**
   * Quy lỗi trùng của CSDL về mã nghiệp vụ.
   *
   * Phép kiểm ở trên vẫn để lọt khi hai Quản trị viên gửi cùng mã lớp trong
   * tích tắc — ràng buộc `uq_class_semester_code` là chốt chặn cuối.
   */
  private async writeUnique<T>(run: () => Promise<T>, field: string): Promise<T> {
    try {
      return await run();
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new AppException('E-LM-04', HttpStatus.CONFLICT, field);
      }
      throw error;
    }
  }
}

type ClassRow = {
  id: string;
  class_code: string;
  name: string;
  semester_id: string;
  course_id: string;
  instructor_id: string;
  schedule: string | null;
  room: string | null;
  current_enrollment: number;
  max_students: number;
  status: class_status;
  ai_tutor_enabled: boolean;
  ai_essay_enabled: boolean;
  ai_quiz_enabled: boolean;
  ai_path_enabled: boolean;
  created_at: Date;
  semesters: { code: string };
  courses: { code: string; name: string; departments: { name: string } };
  user_accounts: { full_name: string; login_code: string };
};

function aiFlagsOf(row: ClassRow) {
  return {
    tro_giang: row.ai_tutor_enabled,
    cham_tu_luan: row.ai_essay_enabled,
    sinh_de: row.ai_quiz_enabled,
    lo_trinh: row.ai_path_enabled,
  };
}

function toDto(row: ClassRow): CourseClassDto {
  return {
    id: row.id,
    classCode: row.class_code,
    name: row.name,
    semesterId: row.semester_id,
    semesterCode: row.semesters.code,
    courseId: row.course_id,
    courseCode: row.courses.code,
    courseName: row.courses.name,
    departmentName: row.courses.departments.name,
    instructorId: row.instructor_id,
    instructorName: row.user_accounts.full_name,
    instructorCode: row.user_accounts.login_code,
    schedule: row.schedule,
    room: row.room,
    currentEnrollment: row.current_enrollment,
    maxStudents: row.max_students,
    status: row.status,
    aiTutorEnabled: row.ai_tutor_enabled,
    aiEssayEnabled: row.ai_essay_enabled,
    aiQuizEnabled: row.ai_quiz_enabled,
    aiPathEnabled: row.ai_path_enabled,
    createdAt: row.created_at,
  };
}
