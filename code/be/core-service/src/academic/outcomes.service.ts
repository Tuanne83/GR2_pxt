import { HttpStatus, Injectable } from '@nestjs/common';
import { Prisma, catalog_status, syllabus_status } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { AUDIT_ACTIONS, AUDIT_ENTITIES } from '../common/audit-actions';
import { AuditService } from '../common/audit.service';
import { AppException } from '../common/app.exception';
import { PreconditionFailure } from '../common/precondition.exception';
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/auth.types';
import { CourseAccessService } from './course-access.service';
import {
  CreateOutcomeDto,
  OutcomeDto,
  OutcomeListDto,
  OutcomeResultDto,
  UpdateOutcomeDto,
} from './dto/outcomes.dto';

/** Trần số chuẩn đầu ra mỗi môn — `BR.CDR.03`, `NL.02`. */
const OUTCOMES_PER_COURSE_MAX = 20;

const OUTCOME_INCLUDE = {
  user_accounts: { select: { login_code: true } },
  _count: { select: { topic_outcomes: true, outcome_assessments: true } },
} as const;

type OutcomeRow = Prisma.course_outcomesGetPayload<{ include: typeof OUTCOME_INCLUDE }>;

const REFERENCE_NOTE =
  'Số tham chiếu chỉ đếm dữ liệu trong CSDL của Core (ánh xạ chương, ma trận đánh giá). Câu hỏi ' +
  'trắc nghiệm, tiêu chí barem và chặng lộ trình nằm ở CSDL riêng của ba dịch vụ AI nên chưa ' +
  'được tính vào — hãy dùng thao tác Ẩn thay vì Xóa khi không chắc.';

/**
 * FC.LMSC.CDR — chuẩn đầu ra môn học, phần NHẬP TAY.
 *
 * Nhịp này làm đúng `TD.06` (giảng viên tự khai từng chuẩn) cùng các thao tác
 * duy trì danh sách: thêm (`TD.01`), sửa (`TD.02`), ẩn và hiện lại (`TD.03`),
 * xóa khi chưa ai tham chiếu (`NL.06`). Phần **tải đề cương lên và bóc tách bằng
 * AI** (`CB.03` đến `CB.08`, `TD.04`, `TD.05`) thuộc nhịp sau vì nó cần `ai-core`
 * và chạy trong `ai-quiz-service` — xem `docs/_shared/sprint-roadmap2.md` Mục 5.
 * Nhập tay vốn là đường lùi khi AI bóc tách sai, nên làm trước là đúng thứ tự.
 *
 * Hai luật định hình lớp này:
 *
 * 1. **Chuẩn gắn với MÔN HỌC GỐC, không gắn lớp** (`BR.CDR.01`) — dùng chung cho
 *    mọi lớp của môn, giống danh mục chương. Nhiều giảng viên cùng dạy một môn
 *    không khóa lẫn nhau; ai lưu sau thì bản đó có hiệu lực.
 * 2. **Bảo toàn nhãn chuẩn đã gắn** (`BR.CDR.04`) — chuẩn đã được dữ liệu khác
 *    tham chiếu chỉ được chuyển *Đã ẩn*, không được xóa. Sửa nội dung phát biểu
 *    hay mức Bloom KHÔNG làm mất nhãn trên dữ liệu cũ, vì nhãn trỏ theo mã định
 *    danh chứ không sao chép nội dung.
 */
@Injectable()
export class OutcomesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly courses: CourseAccessService,
  ) {}

  /**
   * Danh sách chuẩn đầu ra của môn — `CB.02`, `NL.05`.
   *
   * CHỈ trả chuẩn ĐÃ CÓ HIỆU LỰC (`BR.CDR.02`: nhập tay, HOẶC thuộc đề cương
   * đã `approved`) — cùng điều kiện với `SyllabusExtractionService.
   * approvedOutcomesForCourse()` dùng cho `MD.QLTN`. Thiếu lọc này thì chuẩn
   * do AI vừa bóc tách (ghi thẳng `status: active` ngay khi nhận kết quả, xem
   * `SyllabusExtractionService.submitExtractionResult`) sẽ hiện "Đang dùng"
   * ở MÀN NÀY ngay cả khi đề cương còn đang *Chờ duyệt* — giảng viên tưởng
   * đã chốt trong khi `MD.QLTN` vẫn đúng đắn coi là chưa hiệu lực. Phát hiện
   * thật lúc test `SyllabusService` (2026-11-30). Chuẩn đang *Chờ duyệt* chỉ
   * nên thấy qua thẻ đề xuất của `SyllabusService.current()`, không phải ở
   * đây.
   */
  async list(courseId: string, user: AuthenticatedUser): Promise<OutcomeListDto> {
    const course = await this.prisma.courses.findUnique({
      where: { id: courseId },
      select: { code: true, name: true },
    });
    if (!course) throw new PreconditionFailure('Không tìm thấy môn học', HttpStatus.NOT_FOUND);

    const [rows, canEdit] = await Promise.all([
      this.prisma.course_outcomes.findMany({
        where: {
          course_id: courseId,
          OR: [{ syllabus_id: null }, { course_syllabi: { status: syllabus_status.approved } }],
        },
        orderBy: { order_no: 'asc' },
        include: OUTCOME_INCLUDE,
      }),
      this.courses.canEdit(courseId, user),
    ]);

    return {
      courseId,
      courseCode: course.code,
      courseName: course.name,
      canEdit,
      atCapacity: rows.length >= OUTCOMES_PER_COURSE_MAX,
      outcomes: rows.map(toDto),
      referenceNote: REFERENCE_NOTE,
    };
  }

  /** Thêm chuẩn bằng tay — `TD.01`, `TD.06`. */
  async create(
    courseId: string,
    dto: CreateOutcomeDto,
    user: AuthenticatedUser,
  ): Promise<OutcomeResultDto> {
    const course = await this.courses.assertCanEdit(courseId, user);

    const existing = await this.prisma.course_outcomes.findMany({
      where: { course_id: courseId },
      select: { code: true, order_no: true },
    });

    // NL.02 / E-LM-14: trần 20 chuẩn tính CẢ chuẩn đã ẩn — chuẩn ẩn vẫn giữ mã
    // và vẫn là nhãn của dữ liệu cũ, nên nó vẫn chiếm một chỗ trong môn.
    if (existing.length >= OUTCOMES_PER_COURSE_MAX) {
      throw new AppException('E-LM-14', HttpStatus.CONFLICT);
    }

    this.assertCodeFreeInCourse(existing, dto.code);

    const id = randomUUID();
    const orderNo = existing.reduce((max, o) => Math.max(max, o.order_no), 0) + 1;

    const row = await this.prisma.$transaction(async (tx) => {
      const created = await tx.course_outcomes.create({
        data: {
          id,
          course_id: courseId,
          code: dto.code,
          statement_vi: dto.statementVi.trim(),
          statement_en: dto.statementEn?.trim() || null,
          linked_plo: dto.linkedPlo?.trim() || null,
          contribution_level: dto.contributionLevel,
          bloom_level: dto.bloomLevel,
          order_no: orderNo,
          // TD.06: chuẩn nhập tay luôn mang dấu *có sửa tay* và có hiệu lực ngay
          // (`Đang dùng`), không qua bước duyệt vì không có đề xuất nào của AI.
          is_manual: true,
          created_by: user.userId,
          status: catalog_status.active,
        },
        include: OUTCOME_INCLUDE,
      });

      await this.audit.record(
        {
          action: AUDIT_ACTIONS.OUTCOME_CREATE,
          targetEntity: AUDIT_ENTITIES.COURSE_OUTCOME,
          targetId: id,
          actorId: user.userId,
          details: {
            mon_hoc: course.code,
            code: dto.code,
            phat_bieu: dto.statementVi,
            muc_do_dong_gop: dto.contributionLevel,
            muc_bloom: dto.bloomLevel,
            nhap_tay: true,
          },
        },
        tx,
      );

      return created;
    });

    return {
      message: `Đã thêm chuẩn đầu ra ${row.code} vào môn ${course.code}.`,
      outcome: toDto(row),
    };
  }

  /** Sửa nội dung, mức độ đóng góp hoặc mức Bloom — `TD.02`. */
  async update(
    outcomeId: string,
    dto: UpdateOutcomeDto,
    user: AuthenticatedUser,
  ): Promise<OutcomeResultDto> {
    const before = await this.findOrFail(outcomeId);
    const course = await this.courses.assertCanEdit(before.course_id, user);

    const hasValue = Object.values(dto).some((v) => v !== undefined);
    if (!hasValue) {
      throw new PreconditionFailure('Không có thông tin nào được gửi lên để cập nhật');
    }

    if (dto.code && dto.code !== before.code) {
      const siblings = await this.prisma.course_outcomes.findMany({
        where: { course_id: before.course_id, id: { not: outcomeId } },
        select: { code: true },
      });
      this.assertCodeFreeInCourse(siblings, dto.code);
    }

    const row = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.course_outcomes.update({
        where: { id: outcomeId },
        data: {
          ...(dto.code === undefined ? {} : { code: dto.code }),
          ...(dto.statementVi === undefined ? {} : { statement_vi: dto.statementVi.trim() }),
          // Chuỗi rỗng là ý "xóa phát biểu tiếng Anh", khác với không gửi trường
          // này (giữ nguyên) — nên quy về `null` chứ không lưu chuỗi rỗng.
          ...(dto.statementEn === undefined ? {} : { statement_en: dto.statementEn.trim() || null }),
          ...(dto.linkedPlo === undefined ? {} : { linked_plo: dto.linkedPlo.trim() || null }),
          ...(dto.contributionLevel === undefined
            ? {}
            : { contribution_level: dto.contributionLevel }),
          ...(dto.bloomLevel === undefined ? {} : { bloom_level: dto.bloomLevel }),
          // TD.02: mọi lần giảng viên sửa đều đánh dấu *có sửa tay*, để lần thay
          // đề cương sau biết dòng này do người chốt chứ không phải AI bóc ra.
          is_manual: true,
        },
        include: OUTCOME_INCLUDE,
      });

      await this.audit.record(
        {
          action: AUDIT_ACTIONS.OUTCOME_UPDATE,
          targetEntity: AUDIT_ENTITIES.COURSE_OUTCOME,
          targetId: outcomeId,
          actorId: user.userId,
          details: {
            mon_hoc: course.code,
            truoc: {
              code: before.code,
              phat_bieu: before.statement_vi,
              muc_do_dong_gop: before.contribution_level,
              muc_bloom: before.bloom_level,
            },
            sau: {
              code: updated.code,
              phat_bieu: updated.statement_vi,
              muc_do_dong_gop: updated.contribution_level,
              muc_bloom: updated.bloom_level,
            },
          },
        },
        tx,
      );

      return updated;
    });

    return { message: `Đã cập nhật chuẩn đầu ra ${row.code}.`, outcome: toDto(row) };
  }

  /** Ẩn hoặc hiện lại một chuẩn — `TD.03`. */
  async setVisibility(
    outcomeId: string,
    status: catalog_status,
    user: AuthenticatedUser,
  ): Promise<OutcomeResultDto> {
    const before = await this.findOrFail(outcomeId);
    const course = await this.courses.assertCanEdit(before.course_id, user);

    if (before.status === status) {
      throw new PreconditionFailure(
        status === catalog_status.hidden
          ? 'Chuẩn đầu ra này đã ở trạng thái Đã ẩn'
          : 'Chuẩn đầu ra này đang ở trạng thái Đang dùng',
      );
    }

    const row = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.course_outcomes.update({
        where: { id: outcomeId },
        data: { status },
        include: OUTCOME_INCLUDE,
      });

      await this.audit.record(
        {
          action: AUDIT_ACTIONS.OUTCOME_VISIBILITY,
          targetEntity: AUDIT_ENTITIES.COURSE_OUTCOME,
          targetId: outcomeId,
          actorId: user.userId,
          details: {
            mon_hoc: course.code,
            code: before.code,
            status_truoc: before.status,
            status_sau: status,
          },
        },
        tx,
      );

      return updated;
    });

    return {
      message:
        status === catalog_status.hidden
          ? `Đã ẩn chuẩn đầu ra ${row.code}. Các câu hỏi và tiêu chí đã gắn vẫn giữ nguyên nhãn chuẩn.`
          : `Đã hiện lại chuẩn đầu ra ${row.code}.`,
      outcome: toDto(row),
    };
  }

  /**
   * Xóa một chuẩn chưa ai tham chiếu — `NL.06`.
   *
   * Có tham chiếu thì chặn bằng `E-LM-03` và gợi ý dùng *Ẩn* (`BR.CDR.04`). Phép
   * đếm chỉ thấy được dữ liệu trong CSDL của Core; đó là lý do câu thông báo trả
   * về luôn nhắc dùng *Ẩn* khi không chắc.
   */
  async remove(outcomeId: string, user: AuthenticatedUser): Promise<void> {
    const before = await this.findOrFail(outcomeId);
    const course = await this.courses.assertCanEdit(before.course_id, user);

    const references = await this.prisma.course_outcomes.findUnique({
      where: { id: outcomeId },
      select: { _count: { select: { topic_outcomes: true, outcome_assessments: true } } },
    });
    const total =
      (references?._count.topic_outcomes ?? 0) + (references?._count.outcome_assessments ?? 0);
    if (total > 0) {
      throw new AppException('E-LM-03', HttpStatus.CONFLICT);
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.course_outcomes.delete({ where: { id: outcomeId } });

      // Dồn lại thứ tự để không hở số sau khi xóa — cùng cách làm với danh mục
      // chương, giữ danh sách đọc liên tục từ 1.
      await tx.course_outcomes.updateMany({
        where: { course_id: before.course_id, order_no: { gt: before.order_no } },
        data: { order_no: { decrement: 1 } },
      });

      await this.audit.record(
        {
          action: AUDIT_ACTIONS.OUTCOME_DELETE,
          targetEntity: AUDIT_ENTITIES.COURSE_OUTCOME,
          targetId: outcomeId,
          actorId: user.userId,
          details: { mon_hoc: course.code, code: before.code, phat_bieu: before.statement_vi },
        },
        tx,
      );
    });
  }

  // ──────────────── Phần dùng nội bộ ────────────────

  private async findOrFail(outcomeId: string) {
    const row = await this.prisma.course_outcomes.findUnique({ where: { id: outcomeId } });
    if (!row) {
      throw new PreconditionFailure('Không tìm thấy chuẩn đầu ra', HttpStatus.NOT_FOUND);
    }
    return row;
  }

  /**
   * Mã chuẩn phải duy nhất trong môn — `BR.CDR.03`, `NL.02`.
   *
   * So KHÔNG phân biệt hoa thường: mã đã được chuẩn hóa viết hoa ở tầng nhận dữ
   * liệu, nhưng dữ liệu cũ (hoặc bản AI bóc tách sau này) có thể còn chữ thường,
   * và `CLO1` với `clo1` là cùng một chuẩn trong mắt người đọc đề cương.
   */
  private assertCodeFreeInCourse(existing: Array<{ code: string }>, code: string): void {
    const taken = existing.some((o) => o.code.toLowerCase() === code.toLowerCase());
    if (taken) {
      throw new AppException('E-LM-14', HttpStatus.CONFLICT, 'code');
    }
  }
}

function toDto(row: OutcomeRow): OutcomeDto {
  return {
    id: row.id,
    code: row.code,
    statementVi: row.statement_vi,
    statementEn: row.statement_en,
    linkedPlo: row.linked_plo,
    contributionLevel: row.contribution_level,
    // Cột cho phép rỗng ở tầng CSDL để chứa bản AI đề xuất chưa chốt mức Bloom;
    // mọi chuẩn sinh ra từ luồng nhập tay đều đã có mức, nên khẳng định ở đây.
    bloomLevel: row.bloom_level!,
    orderNo: row.order_no,
    isManual: row.is_manual,
    status: row.status,
    referenceCount: row._count.topic_outcomes + row._count.outcome_assessments,
    createdByCode: row.user_accounts.login_code,
  };
}
