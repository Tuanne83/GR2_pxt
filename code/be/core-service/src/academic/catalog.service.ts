import { HttpStatus, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { AUDIT_ACTIONS, AUDIT_ENTITIES } from '../common/audit-actions';
import { AuditService } from '../common/audit.service';
import { AppException } from '../common/app.exception';
import { PreconditionFailure } from '../common/precondition.exception';
import { PrismaService } from '../prisma/prisma.service';
import {
  CourseDto,
  CreateCourseDto,
  CreateDepartmentDto,
  CreateSemesterDto,
  DepartmentDto,
  ListCoursesQueryDto,
  SemesterDto,
  UpdateCourseDto,
  UpdateDepartmentDto,
  UpdateSemesterDto,
} from './dto/catalog.dto';

/**
 * FC.LMSC.DMH — danh mục Khoa/Viện, Học kỳ và Môn học gốc.
 *
 * Ba danh mục này là điều kiện tiên quyết của mọi thứ phía sau: gán đơn vị cho
 * tài khoản (`FC.AUTH.CPT`), mở lớp học phần (`FC.LMSC.MLH`), khai chương môn
 * học (`FC.LMSC.DMC`). Vì vậy mọi phép xóa đều phải kiểm tham chiếu trước
 * (`BR.DMH.03`) — xóa một Khoa/Viện đang có tài khoản trực thuộc sẽ làm vỡ
 * khóa ngoại ở tầng CSDL, nhưng báo lỗi nghiệp vụ rõ ràng thì hữu ích hơn là
 * để lọt ra lỗi hệ thống.
 */
@Injectable()
export class CatalogService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  // ──────────────── Khoa / Viện ────────────────

  async listDepartments(): Promise<DepartmentDto[]> {
    const rows = await this.prisma.departments.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { user_accounts: true, courses: true } } },
    });

    return rows.map((d) => ({
      id: d.id,
      code: d.code,
      name: d.name,
      referenceCount: d._count.user_accounts + d._count.courses,
    }));
  }

  async createDepartment(dto: CreateDepartmentDto, actorId: string): Promise<DepartmentDto> {
    await this.assertCodeFree('departments', dto.code);

    const id = randomUUID();
    await this.write(
      () =>
        this.prisma.$transaction(async (tx) => {
          await tx.departments.create({ data: { id, code: dto.code, name: dto.name } });
          await this.audit.record(
            {
              action: AUDIT_ACTIONS.DEPARTMENT_CREATE,
              targetEntity: AUDIT_ENTITIES.DEPARTMENT,
              targetId: id,
              actorId,
              details: { code: dto.code, name: dto.name },
            },
            tx,
          );
        }),
      'code',
    );

    return { id, code: dto.code, name: dto.name, referenceCount: 0 };
  }

  async updateDepartment(
    id: string,
    dto: UpdateDepartmentDto,
    actorId: string,
  ): Promise<DepartmentDto> {
    const before = await this.prisma.departments.findUnique({ where: { id } });
    if (!before) throw new PreconditionFailure('Không tìm thấy Khoa / Viện', HttpStatus.NOT_FOUND);
    this.assertSomethingToUpdate(dto);

    if (dto.code && dto.code !== before.code) await this.assertCodeFree('departments', dto.code);

    const after = await this.write(
      () =>
        this.prisma.$transaction(async (tx) => {
          const row = await tx.departments.update({
            where: { id },
            data: { ...(dto.code ? { code: dto.code } : {}), ...(dto.name ? { name: dto.name } : {}) },
            include: { _count: { select: { user_accounts: true, courses: true } } },
          });
          await this.audit.record(
            {
              action: AUDIT_ACTIONS.DEPARTMENT_UPDATE,
              targetEntity: AUDIT_ENTITIES.DEPARTMENT,
              targetId: id,
              actorId,
              details: {
                truoc: { code: before.code, name: before.name },
                sau: { code: row.code, name: row.name },
              },
            },
            tx,
          );
          return row;
        }),
      'code',
    );

    return {
      id: after.id,
      code: after.code,
      name: after.name,
      referenceCount: after._count.user_accounts + after._count.courses,
    };
  }

  async deleteDepartment(id: string, actorId: string): Promise<void> {
    const row = await this.prisma.departments.findUnique({
      where: { id },
      include: { _count: { select: { user_accounts: true, courses: true } } },
    });
    if (!row) throw new PreconditionFailure('Không tìm thấy Khoa / Viện', HttpStatus.NOT_FOUND);

    // NL.03 / E-LM-03
    if (row._count.user_accounts > 0 || row._count.courses > 0) {
      throw new AppException('E-LM-03', HttpStatus.CONFLICT);
    }

    await this.deleteGuarded(() =>
      this.prisma.$transaction(async (tx) => {
        await tx.departments.delete({ where: { id } });
        await this.audit.record(
          {
            action: AUDIT_ACTIONS.DEPARTMENT_DELETE,
            targetEntity: AUDIT_ENTITIES.DEPARTMENT,
            targetId: id,
            actorId,
            details: { code: row.code, name: row.name },
          },
          tx,
        );
      }),
    );
  }

  /**
   * Lưới an toàn cho ràng buộc khóa ngoại — `NL.03` / `E-LM-03`.
   *
   * Phép đếm bản ghi con ở trên vẫn để lọt hai trường hợp: một Quản trị viên
   * khác vừa tạo bản ghi con NGAY giữa lúc đếm và lúc xóa, và một bảng con mới
   * được thêm vào CSDL mà phép đếm chưa biết tới. Cả hai đều làm CSDL chặn bằng
   * `P2003`, và nếu không bắt thì lỗi thoát ra thành `E-SYS-500` — người dùng
   * thấy "hệ thống gặp sự cố" trong khi thật ra đây là xung đột nghiệp vụ.
   *
   * Đây là lưới an toàn, KHÔNG phải cách kiểm chính: phép đếm ở trên vẫn phải
   * đầy đủ, vì chỉ nó mới cho biết được *vì sao* không xóa được.
   */
  private async deleteGuarded<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
        throw new AppException('E-LM-03', HttpStatus.CONFLICT);
      }
      throw error;
    }
  }

  // ──────────────── Học kỳ ────────────────

  async listSemesters(): Promise<SemesterDto[]> {
    const rows = await this.prisma.semesters.findMany({
      // Học kỳ mới nhất lên trước — Quản trị viên làm việc với kỳ gần nhất.
      orderBy: { start_date: 'desc' },
      include: { _count: { select: { course_classes: true } } },
    });

    return rows.map(toSemesterDto);
  }

  async createSemester(dto: CreateSemesterDto, actorId: string): Promise<SemesterDto> {
    await this.assertCodeFree('semesters', dto.code);
    const { startDate, endDate } = this.assertValidPeriod(dto.startDate, dto.endDate);

    const id = randomUUID();
    const isCurrent = dto.isCurrent ?? false;

    const row = await this.write(
      () =>
        this.prisma.$transaction(async (tx) => {
          // BR.DMH.02: gỡ cờ của học kỳ cũ TRONG cùng giao dịch. Tách ra hai
          // giao dịch sẽ có khoảnh khắc hai học kỳ cùng mang cờ hiện hành.
          if (isCurrent) {
            await tx.semesters.updateMany({ where: { is_current: true }, data: { is_current: false } });
          }

          const created = await tx.semesters.create({
            data: {
              id,
              code: dto.code,
              name: dto.name,
              start_date: startDate,
              end_date: endDate,
              is_current: isCurrent,
            },
            include: { _count: { select: { course_classes: true } } },
          });

          await this.audit.record(
            {
              action: AUDIT_ACTIONS.SEMESTER_CREATE,
              targetEntity: AUDIT_ENTITIES.SEMESTER,
              targetId: id,
              actorId,
              details: {
                code: dto.code,
                name: dto.name,
                bat_dau: dto.startDate,
                ket_thuc: dto.endDate,
                hien_hanh: isCurrent,
              },
            },
            tx,
          );
          return created;
        }),
      'code',
    );

    return toSemesterDto(row);
  }

  async updateSemester(
    id: string,
    dto: UpdateSemesterDto,
    actorId: string,
  ): Promise<SemesterDto> {
    const before = await this.prisma.semesters.findUnique({ where: { id } });
    if (!before) throw new PreconditionFailure('Không tìm thấy học kỳ', HttpStatus.NOT_FOUND);
    this.assertSomethingToUpdate(dto);

    if (dto.code && dto.code !== before.code) await this.assertCodeFree('semesters', dto.code);

    // Kiểm khoảng thời gian trên giá trị SAU khi gộp: sửa một trong hai mốc vẫn
    // phải thỏa `kết thúc > bắt đầu` so với mốc còn lại đang lưu.
    const { startDate, endDate } = this.assertValidPeriod(
      dto.startDate ?? before.start_date.toISOString(),
      dto.endDate ?? before.end_date.toISOString(),
    );

    const row = await this.write(
      () =>
        this.prisma.$transaction(async (tx) => {
          if (dto.isCurrent === true) {
            await tx.semesters.updateMany({
              where: { is_current: true, id: { not: id } },
              data: { is_current: false },
            });
          }

          const updated = await tx.semesters.update({
            where: { id },
            data: {
              ...(dto.code ? { code: dto.code } : {}),
              ...(dto.name ? { name: dto.name } : {}),
              start_date: startDate,
              end_date: endDate,
              ...(dto.isCurrent === undefined ? {} : { is_current: dto.isCurrent }),
            },
            include: { _count: { select: { course_classes: true } } },
          });

          await this.audit.record(
            {
              action: AUDIT_ACTIONS.SEMESTER_UPDATE,
              targetEntity: AUDIT_ENTITIES.SEMESTER,
              targetId: id,
              actorId,
              details: {
                truoc: {
                  code: before.code,
                  name: before.name,
                  hien_hanh: before.is_current,
                },
                sau: { code: updated.code, name: updated.name, hien_hanh: updated.is_current },
              },
            },
            tx,
          );
          return updated;
        }),
      'code',
    );

    return toSemesterDto(row);
  }

  async deleteSemester(id: string, actorId: string): Promise<void> {
    const row = await this.prisma.semesters.findUnique({
      where: { id },
      include: { _count: { select: { course_classes: true } } },
    });
    if (!row) throw new PreconditionFailure('Không tìm thấy học kỳ', HttpStatus.NOT_FOUND);

    if (row._count.course_classes > 0) throw new AppException('E-LM-03', HttpStatus.CONFLICT);

    await this.deleteGuarded(() =>
      this.prisma.$transaction(async (tx) => {
        await tx.semesters.delete({ where: { id } });
        await this.audit.record(
          {
            action: AUDIT_ACTIONS.SEMESTER_DELETE,
            targetEntity: AUDIT_ENTITIES.SEMESTER,
            targetId: id,
            actorId,
            details: { code: row.code, name: row.name },
          },
          tx,
        );
      }),
    );
  }

  // ──────────────── Môn học gốc ────────────────

  async listCourses(query: ListCoursesQueryDto): Promise<CourseDto[]> {
    const where: Prisma.coursesWhereInput = {};
    if (query.keyword) {
      where.OR = [
        { code: { contains: query.keyword, mode: 'insensitive' } },
        { name: { contains: query.keyword, mode: 'insensitive' } },
      ];
    }
    if (query.departmentId) where.department_id = query.departmentId;

    const rows = await this.prisma.courses.findMany({
      where,
      orderBy: { code: 'asc' },
      include: {
        departments: { select: { name: true } },
        _count: { select: { course_classes: true, course_topics: true } },
      },
    });

    return rows.map(toCourseDto);
  }

  async createCourse(dto: CreateCourseDto, actorId: string): Promise<CourseDto> {
    await this.assertCodeFree('courses', dto.code);
    await this.assertDepartmentExists(dto.departmentId);

    const id = randomUUID();
    const row = await this.write(
      () =>
        this.prisma.$transaction(async (tx) => {
          const created = await tx.courses.create({
            data: {
              id,
              code: dto.code,
              name: dto.name,
              credits: dto.credits,
              department_id: dto.departmentId,
              description: dto.description ?? null,
            },
            include: {
              departments: { select: { name: true } },
              _count: { select: { course_classes: true, course_topics: true } },
            },
          });

          await this.audit.record(
            {
              action: AUDIT_ACTIONS.COURSE_CREATE,
              targetEntity: AUDIT_ENTITIES.COURSE,
              targetId: id,
              actorId,
              details: {
                code: dto.code,
                name: dto.name,
                so_tin_chi: dto.credits,
                department_id: dto.departmentId,
              },
            },
            tx,
          );
          return created;
        }),
      'code',
    );

    return toCourseDto(row);
  }

  async updateCourse(id: string, dto: UpdateCourseDto, actorId: string): Promise<CourseDto> {
    const before = await this.prisma.courses.findUnique({
      where: { id },
      include: { _count: { select: { course_classes: true } } },
    });
    if (!before) throw new PreconditionFailure('Không tìm thấy môn học', HttpStatus.NOT_FOUND);
    this.assertSomethingToUpdate(dto);

    if (dto.code && dto.code !== before.code) {
      // BR.DMH.03: mã môn khóa lại khi đã có lớp kế thừa. Lớp học phần, ngân
      // hàng câu hỏi và sổ điểm đều tra theo môn — đổi mã lúc này làm lệch mọi
      // tham chiếu nghiệp vụ mà người dùng nhìn thấy.
      if (before._count.course_classes > 0) {
        throw new PreconditionFailure(
          'Không thể đổi Mã môn học sau khi môn đã có lớp học phần',
        );
      }
      await this.assertCodeFree('courses', dto.code);
    }

    if (dto.departmentId) await this.assertDepartmentExists(dto.departmentId);

    const row = await this.write(
      () =>
        this.prisma.$transaction(async (tx) => {
          const updated = await tx.courses.update({
            where: { id },
            data: {
              ...(dto.code ? { code: dto.code } : {}),
              ...(dto.name ? { name: dto.name } : {}),
              ...(dto.credits === undefined ? {} : { credits: dto.credits }),
              ...(dto.departmentId ? { department_id: dto.departmentId } : {}),
              ...(dto.description === undefined ? {} : { description: dto.description }),
            },
            include: {
              departments: { select: { name: true } },
              _count: { select: { course_classes: true, course_topics: true } },
            },
          });

          await this.audit.record(
            {
              action: AUDIT_ACTIONS.COURSE_UPDATE,
              targetEntity: AUDIT_ENTITIES.COURSE,
              targetId: id,
              actorId,
              details: {
                truoc: { code: before.code, name: before.name, so_tin_chi: before.credits },
                sau: { code: updated.code, name: updated.name, so_tin_chi: updated.credits },
              },
            },
            tx,
          );
          return updated;
        }),
      'code',
    );

    return toCourseDto(row);
  }

  async deleteCourse(id: string, actorId: string): Promise<void> {
    // Đếm ĐỦ cả năm bảng trỏ tới `courses`. Thiếu một bảng thì phép kiểm nói
    // "xóa được" nhưng CSDL chặn ở khóa ngoại, và lỗi thoát ra thành `E-SYS-500`
    // thay vì `E-LM-03` — đã xảy ra thật với `course_outcomes` sau khi thêm
    // `FC.LMSC.CDR`. Thêm bảng con mới trỏ tới `courses` thì phải thêm vào đây.
    const row = await this.prisma.courses.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            course_classes: true,
            course_topics: true,
            course_outcomes: true,
            course_syllabi: true,
            assessment_components: true,
          },
        },
      },
    });
    if (!row) throw new PreconditionFailure('Không tìm thấy môn học', HttpStatus.NOT_FOUND);

    const children = Object.values(row._count).reduce((sum, n) => sum + n, 0);
    if (children > 0) {
      throw new AppException('E-LM-03', HttpStatus.CONFLICT);
    }

    await this.deleteGuarded(() =>
      this.prisma.$transaction(async (tx) => {
        await tx.courses.delete({ where: { id } });
        await this.audit.record(
          {
            action: AUDIT_ACTIONS.COURSE_DELETE,
            targetEntity: AUDIT_ENTITIES.COURSE,
            targetId: id,
            actorId,
            details: { code: row.code, name: row.name },
          },
          tx,
        );
      }),
    );
  }

  // ──────────────── Phần dùng chung ────────────────

  /**
   * NL.01 / E-LM-01 — mã danh mục phải chưa tồn tại, KHÔNG phân biệt hoa thường.
   *
   * Tầng DTO đã viết hoa chuỗi vào, nhưng vẫn so không phân biệt hoa thường vì
   * dữ liệu cũ trong CSDL có thể đã lưu dạng khác.
   */
  private async assertCodeFree(
    table: 'departments' | 'semesters' | 'courses',
    code: string,
  ): Promise<void> {
    const where = { code: { equals: code, mode: 'insensitive' as const } };
    const existing =
      table === 'departments'
        ? await this.prisma.departments.findFirst({ where, select: { id: true } })
        : table === 'semesters'
          ? await this.prisma.semesters.findFirst({ where, select: { id: true } })
          : await this.prisma.courses.findFirst({ where, select: { id: true } });

    if (existing) throw new AppException('E-LM-01', HttpStatus.CONFLICT, 'code');
  }

  /** NL.02 / E-LM-02 — ngày kết thúc phải SAU ngày bắt đầu. */
  private assertValidPeriod(start: string, end: string): { startDate: Date; endDate: Date } {
    const startDate = new Date(start);
    const endDate = new Date(end);

    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      throw new AppException('E-LM-02', HttpStatus.BAD_REQUEST, 'startDate');
    }
    if (endDate.getTime() <= startDate.getTime()) {
      throw new AppException('E-LM-02', HttpStatus.BAD_REQUEST, 'endDate');
    }
    return { startDate, endDate };
  }

  private async assertDepartmentExists(departmentId: string): Promise<void> {
    const found = await this.prisma.departments.findUnique({
      where: { id: departmentId },
      select: { id: true },
    });
    if (!found) throw new PreconditionFailure('Khoa / Viện không tồn tại');
  }

  private assertSomethingToUpdate(dto: object): void {
    const hasValue = Object.values(dto).some((v) => v !== undefined);
    if (!hasValue) {
      throw new PreconditionFailure('Không có thông tin nào được gửi lên để cập nhật');
    }
  }

  /**
   * Chạy một phép ghi và quy lỗi trùng của CSDL về mã nghiệp vụ.
   *
   * Phép kiểm trùng ở trên vẫn để lọt trường hợp hai Quản trị viên gửi cùng một
   * mã trong tích tắc — ràng buộc duy nhất của CSDL là chốt chặn cuối, nên phải
   * dịch lỗi `P2002` của nó về `E-LM-01` thay vì để lọt ra lỗi hệ thống.
   */
  private async write<T>(run: () => Promise<T>, field: string): Promise<T> {
    try {
      return await run();
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new AppException('E-LM-01', HttpStatus.CONFLICT, field);
      }
      throw error;
    }
  }
}

type SemesterRow = {
  id: string;
  code: string;
  name: string;
  start_date: Date;
  end_date: Date;
  is_current: boolean;
  _count: { course_classes: number };
};

function toSemesterDto(row: SemesterRow): SemesterDto {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    startDate: row.start_date,
    endDate: row.end_date,
    isCurrent: row.is_current,
    classCount: row._count.course_classes,
  };
}

type CourseRow = {
  id: string;
  code: string;
  name: string;
  credits: number;
  department_id: string;
  description: string | null;
  departments: { name: string };
  _count: { course_classes: number; course_topics: number };
};

function toCourseDto(row: CourseRow): CourseDto {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    credits: row.credits,
    departmentId: row.department_id,
    departmentName: row.departments.name,
    description: row.description,
    classCount: row._count.course_classes,
    topicCount: row._count.course_topics,
  };
}
