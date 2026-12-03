import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { catalog_status, syllabus_status } from '@prisma/client';
import { createHash, randomUUID } from 'node:crypto';
import { AUDIT_ACTIONS, AUDIT_ENTITIES } from '../common/audit-actions';
import { AuditService } from '../common/audit.service';
import { AppException } from '../common/app.exception';
import { PreconditionFailure } from '../common/precondition.exception';
import { JobQueueService, QUEUES } from '../common/job-queue.service';
import { ObjectStorageService } from '../common/object-storage.service';
import { SystemSettingsService } from '../common/system-settings.service';
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/auth.types';
import { CourseAccessService } from './course-access.service';
import { decodeUploadFileName, fileTypeOf } from './file-probe';
import {
  SyllabusActionResultDto,
  SyllabusStatusDto,
  SyllabusSummaryDto,
} from './dto/syllabus.dto';

/** Trần số chuẩn đầu ra mỗi môn — khớp `OutcomesService`, `BR.CDR.03`/`NL.02`. */
const OUTCOMES_PER_COURSE_MAX = 20;
const MB = 1024 * 1024;

interface IncomingFile {
  buffer: Buffer;
  mimetype: string;
  size: number;
  originalname: string;
}

/** Đề cương còn "đang chạy" trong pipeline — chặn tải thêm bản mới đè lên (`CB.04`). */
const IN_FLIGHT_STATUSES: syllabus_status[] = [
  syllabus_status.uploading,
  syllabus_status.queued,
  syllabus_status.processing,
  syllabus_status.pending_review,
];

/**
 * `FC.LMSC.CDR` — tầng công khai (giảng viên) của đề cương môn học: tải lên,
 * xem kết quả AI đề xuất, duyệt danh sách.
 *
 * Việc GHI kết quả bóc tách (`CB.05`) là `SyllabusExtractionService`
 * (điểm cuối nội bộ, gọi từ `ai-quiz-service`) — service này CHỈ đọc lại các
 * bảng đó để hiển thị và xử lý hành động của giảng viên (tải/duyệt).
 *
 * __Phạm vi MVP (chốt 2026-11-30, xem `dto/syllabus.dto.ts`):__
 * - KHÔNG làm `TD.04` (thay đề cương rồi hợp nhất theo mã chuẩn). Một môn chỉ
 *   được tải đề cương MỚI khi không còn bản nào đang "chạy" trong pipeline
 *   (`IN_FLIGHT_STATUSES`); bản đã `approved` trước đó KHÔNG bị thay thế hay
 *   ẩn tự động — chuẩn của bản cũ và bản mới cùng tồn tại. Nếu trùng mã,
 *   `approve()` sẽ chặn ở bước kiểm trùng mã (`E-LM-14`), buộc giảng viên tự
 *   ẩn/sửa chuẩn cũ trước khi duyệt bản mới — không có hợp nhất tự động.
 * - KHÔNG làm `TD.05` (hủy kết quả bóc tách) — giảng viên muốn bỏ bản đang
 *   *Chờ duyệt* thì tạm thời phải liên hệ kỹ thuật; nút "Hủy kết quả" chưa có.
 * - KHÔNG chặn `approve()` bằng `NL.07` (chương chưa khớp danh mục) — số dòng
 *   chưa khớp chỉ hiển thị qua `unmatchedTopicCount`, không có màn xử lý
 *   riêng. Dòng chưa khớp vĩnh viễn không vào `topic_outcomes` cho tới khi có
 *   tính năng xử lý (nhịp sau).
 */
@Injectable()
export class SyllabusService {
  private readonly log = new Logger(SyllabusService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly courses: CourseAccessService,
    private readonly storage: ObjectStorageService,
    private readonly settings: SystemSettingsService,
    private readonly queue: JobQueueService,
  ) {}

  /** `CB.02` — đề cương hiện hành của môn kèm kết quả đề xuất nếu đang Chờ duyệt. */
  async current(courseId: string, user: AuthenticatedUser): Promise<SyllabusStatusDto> {
    const course = await this.prisma.courses.findUnique({
      where: { id: courseId },
      select: { code: true, name: true },
    });
    if (!course) throw new PreconditionFailure('Không tìm thấy môn học', HttpStatus.NOT_FOUND);

    const [row, canEdit] = await Promise.all([
      this.prisma.course_syllabi.findFirst({
        where: { course_id: courseId },
        orderBy: { created_at: 'desc' },
      }),
      this.courses.canEdit(courseId, user),
    ]);

    return {
      courseId,
      courseCode: course.code,
      courseName: course.name,
      canEdit,
      syllabus: row ? await this.toSummary(row) : null,
    };
  }

  /** `CB.03`-`CB.04` — tải đề cương mới, đẩy việc bóc tách vào hàng đợi. */
  async upload(
    courseId: string,
    file: IncomingFile | undefined,
    user: AuthenticatedUser,
  ): Promise<SyllabusActionResultDto> {
    const course = await this.courses.assertCanEdit(courseId, user);

    const inFlight = await this.prisma.course_syllabi.findFirst({
      where: { course_id: courseId, status: { in: IN_FLIGHT_STATUSES } },
      select: { id: true, status: true },
    });
    if (inFlight) {
      throw new PreconditionFailure(
        `Môn ${course.code} đang có 1 đề cương ở trạng thái '${inFlight.status}'. ` +
          'Chờ xử lý xong hoặc duyệt/bác bỏ bản đó trước khi tải đề cương mới.',
      );
    }

    const limitMb = await this.settings.quota('LIMIT_SUBMISSION_MB');
    const fileName = file ? decodeUploadFileName(file.originalname) : '';
    const fileType = fileTypeOf(fileName);
    // `FC.LMSC.CDR` chỉ nhận .pdf/.docx — khác kho tài liệu (`FC.LMSC.TLH`) có
    // thêm .txt — nên không tái dùng nguyên `validateAndProbe` của Materials.
    if (!file || file.size === 0 || fileType === null || fileType === 'txt') {
      throw new AppException('E-LM-13', HttpStatus.BAD_REQUEST, 'file', { N: limitMb });
    }
    if (file.size > limitMb * MB) {
      throw new AppException('E-LM-13', HttpStatus.BAD_REQUEST, 'file', { N: limitMb });
    }

    const id = randomUUID();
    const safeName = fileName.replace(/[^\w.-]+/g, '_');
    const storageKey = `syllabi/${courseId}/${id}/${safeName}`;

    await this.storage.put(storageKey, file.buffer, file.mimetype);
    let row;
    try {
      row = await this.prisma.$transaction(async (tx) => {
        const created = await tx.course_syllabi.create({
          data: {
            id,
            course_id: courseId,
            uploaded_by: user.userId,
            file_name: fileName,
            storage_key: storageKey,
            file_checksum: createHash('sha256').update(file.buffer).digest('hex'),
            file_size_mb: Number((file.size / MB).toFixed(2)),
            status: syllabus_status.processing,
            started_at: new Date(),
          },
        });
        await this.audit.record(
          {
            action: AUDIT_ACTIONS.SYLLABUS_UPLOAD,
            targetEntity: AUDIT_ENTITIES.COURSE_SYLLABUS,
            targetId: id,
            actorId: user.userId,
            details: { mon_hoc: course.code, ten_tep: fileName, dung_luong_mb: Number((file.size / MB).toFixed(2)) },
          },
          tx,
        );
        return created;
      });
    } catch (error) {
      await this.storage.delete(storageKey).catch((cleanupError) => {
        this.log.warn(
          `Ghi CSDL thất bại và KHÔNG dọn được tệp đề cương mồ côi "${storageKey}": ` +
            `${cleanupError instanceof Error ? cleanupError.message : cleanupError}`,
        );
      });
      throw error;
    }

    await this.enqueueExtraction(id, storageKey);

    return {
      message: `Đã tải lên đề cương ${fileName} cho môn ${course.code}, đang chờ AI bóc tách.`,
      syllabusId: id,
      status: row.status,
    };
  }

  /** `NL.03` — thử lại sau khi dịch vụ AI lỗi (`E-LM-15`), dùng lại tệp đã lưu. */
  async retry(syllabusId: string, user: AuthenticatedUser): Promise<SyllabusActionResultDto> {
    const syllabus = await this.findOrFail(syllabusId);
    const course = await this.courses.assertCanEdit(syllabus.course_id, user);
    if (syllabus.status !== syllabus_status.failed) {
      throw new PreconditionFailure("Chỉ thử lại được đề cương đang ở trạng thái 'Lỗi xử lý'.");
    }

    await this.prisma.course_syllabi.update({
      where: { id: syllabusId },
      data: { status: syllabus_status.processing, started_at: new Date(), failure_reason: null },
    });
    await this.audit.record({
      action: AUDIT_ACTIONS.SYLLABUS_RETRY,
      targetEntity: AUDIT_ENTITIES.COURSE_SYLLABUS,
      targetId: syllabusId,
      actorId: user.userId,
      details: { mon_hoc: course.code, ten_tep: syllabus.file_name },
    });
    await this.enqueueExtraction(syllabusId, syllabus.storage_key);

    return {
      message: `Đã gửi lại đề cương ${syllabus.file_name} để bóc tách.`,
      syllabusId,
      status: syllabus_status.processing,
    };
  }

  /**
   * `CB.08` — duyệt kết quả AI đề xuất, mở hiệu lực cho `MD.QLTN`/`MD.CBTL`/`MD.LTHT`.
   *
   * Kiểm theo đúng `NL.02` (`E-LM-14`) TRỪ phần chương chưa khớp (`NL.07`,
   * xem ghi chú phạm vi MVP ở đầu file). Tổng chuẩn và mã trùng tính trên
   * TOÀN BỘ chuẩn *Đang dùng* của môn (không chỉ batch vừa bóc) vì chuẩn cũ
   * và chuẩn mới cùng tồn tại (không có hợp nhất `TD.04`).
   */
  async approve(syllabusId: string, user: AuthenticatedUser): Promise<SyllabusActionResultDto> {
    const syllabus = await this.findOrFail(syllabusId);
    const course = await this.courses.assertCanEdit(syllabus.course_id, user);
    if (syllabus.status !== syllabus_status.pending_review) {
      throw new PreconditionFailure("Đề cương này không ở trạng thái 'Chờ duyệt'.");
    }

    const outcomes = await this.prisma.course_outcomes.findMany({
      where: { course_id: syllabus.course_id, status: catalog_status.active },
      select: { code: true },
    });
    if (outcomes.length > OUTCOMES_PER_COURSE_MAX) {
      throw new AppException('E-LM-14', HttpStatus.CONFLICT);
    }
    const seenCodes = new Set<string>();
    for (const o of outcomes) {
      const key = o.code.toLowerCase();
      if (seenCodes.has(key)) throw new AppException('E-LM-14', HttpStatus.CONFLICT);
      seenCodes.add(key);
    }

    // Thành phần đánh giá CHỈ có thể sinh ra từ chính CDR (chưa có CRUD tay
    // riêng) nên tổng theo `syllabus_id` của batch này là đủ, không cần cộng
    // dồn thành phần của các đề cương khác.
    const components = await this.prisma.assessment_components.findMany({
      where: { syllabus_id: syllabusId },
      select: { weight_percent: true },
    });
    if (components.length > 0) {
      const total = components.reduce((sum, c) => sum + Number(c.weight_percent), 0);
      // Sai số làm tròn thập phân — 99.99–100.01 vẫn coi là đủ 100%.
      if (Math.abs(total - 100) > 0.01) {
        throw new AppException('E-LM-14', HttpStatus.CONFLICT);
      }
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.course_syllabi.update({
        where: { id: syllabusId },
        data: { status: syllabus_status.approved, approved_at: new Date() },
      });
      await this.audit.record(
        {
          action: AUDIT_ACTIONS.SYLLABUS_APPROVE,
          targetEntity: AUDIT_ENTITIES.COURSE_SYLLABUS,
          targetId: syllabusId,
          actorId: user.userId,
          details: {
            mon_hoc: course.code,
            ten_tep: syllabus.file_name,
            so_chuan: outcomes.length,
          },
        },
        tx,
      );
    });

    return {
      message: `Đã duyệt danh sách chuẩn đầu ra bóc tách từ ${syllabus.file_name}.`,
      syllabusId,
      status: syllabus_status.approved,
    };
  }

  // ──────────────── Phần dùng nội bộ ────────────────

  private async findOrFail(syllabusId: string) {
    const row = await this.prisma.course_syllabi.findUnique({ where: { id: syllabusId } });
    if (!row) throw new PreconditionFailure('Không tìm thấy đề cương', HttpStatus.NOT_FOUND);
    return row;
  }

  private async enqueueExtraction(syllabusId: string, storageKey: string): Promise<void> {
    const published = await this.queue.publish(QUEUES.LMSC_SYLLABUS_EXTRACT, { syllabusId, storageKey });
    if (!published) {
      // Không chặn request: tệp và bản ghi đã lưu xong. Giảng viên thấy đề
      // cương kẹt ở 'Đang xử lý' quá lâu thì bấm Thử lại (`NL.03`) sau.
      this.log.warn(`Không đẩy được việc bóc tách đề cương ${syllabusId} vào hàng đợi`);
    }
  }

  private async toSummary(row: {
    id: string;
    file_name: string;
    version_no: number;
    status: syllabus_status;
    created_at: Date;
    extracted_count: number | null;
    failure_reason: string | null;
  }): Promise<SyllabusSummaryDto> {
    return {
      id: row.id,
      fileName: row.file_name,
      versionNo: row.version_no,
      status: row.status,
      uploadedAt: row.created_at.toISOString(),
      extractedCount: row.extracted_count,
      failureReason: row.failure_reason,
      review: row.status === syllabus_status.pending_review ? await this.loadReview(row.id) : null,
    };
  }

  /** `CB.06` — nội dung 3 thẻ đề xuất, đọc thẳng từ bảng chính thức theo `syllabus_id`. */
  private async loadReview(syllabusId: string) {
    const [outcomes, mappings, unmatchedCount, components, assessments] = await Promise.all([
      this.prisma.course_outcomes.findMany({
        where: { syllabus_id: syllabusId },
        orderBy: { order_no: 'asc' },
      }),
      this.prisma.topic_outcomes.findMany({
        where: { syllabus_id: syllabusId },
        include: { course_topics: { select: { code: true, name: true } } },
      }),
      this.prisma.syllabus_unmatched_topics.count({ where: { syllabus_id: syllabusId } }),
      this.prisma.assessment_components.findMany({
        where: { syllabus_id: syllabusId },
        orderBy: { order_no: 'asc' },
      }),
      this.prisma.outcome_assessments.findMany({
        where: { assessment_components: { syllabus_id: syllabusId } },
        include: {
          assessment_components: { select: { name: true } },
          course_outcomes: { select: { code: true } },
        },
      }),
    ]);

    const codeByOutcomeId = new Map(outcomes.map((o) => [o.id, o.code]));
    const nameByComponentId = new Map(components.map((c) => [c.id, c.name]));

    return {
      outcomes: outcomes.map((o) => ({
        id: o.id,
        code: o.code,
        statementVi: o.statement_vi,
        statementEn: o.statement_en,
        linkedPlo: o.linked_plo,
        contributionLevel: o.contribution_level,
        bloomLevel: o.bloom_level,
        isManual: o.is_manual,
      })),
      topicMappings: mappings.map((m) => ({
        outcomeId: m.outcome_id,
        outcomeCode: codeByOutcomeId.get(m.outcome_id) ?? '',
        topicId: m.topic_id,
        topicCode: m.course_topics.code,
        topicName: m.course_topics.name,
      })),
      unmatchedTopicCount: unmatchedCount,
      assessmentComponents: components.map((c) => ({
        id: c.id,
        name: c.name,
        weightPercent: Number(c.weight_percent),
        timing: c.timing,
      })),
      outcomeAssessments: assessments.map((a) => ({
        outcomeId: a.outcome_id,
        outcomeCode: codeByOutcomeId.get(a.outcome_id) ?? a.course_outcomes.code,
        componentId: a.component_id,
        componentName: nameByComponentId.get(a.component_id) ?? a.assessment_components.name,
        form: a.form,
      })),
    };
  }
}
