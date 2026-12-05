import {
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  catalog_status,
  enrollment_status,
  material_status,
  type material_file_type,
} from '@prisma/client';
import type { Readable } from 'node:stream';
import { ClassAccessService } from '../academic/class-access.service';
import { MaterialsService } from '../academic/materials.service';
import { AuthenticatedUser } from '../auth/auth.types';
import { AppException } from '../common/app.exception';
import { isAppErrorCode } from '../common/errors';
import { PreconditionFailure } from '../common/precondition.exception';
import { SystemSettingsService } from '../common/system-settings.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePathDto, PathBlockedReason, PathEligibilityDto } from './dto/path.dto';

/** Hạn mức khởi tạo lộ trình mỗi môn mỗi kỳ — `BR-03` của `MD.LTHT`. */
const QUOTA_LIMIT = 3;

/** Giá trị gợi ý sẵn trên biểu mẫu mục tiêu (`FC.LTHT.TMT.06`–`08`). */
const DEFAULTS = { targetScore: 8, durationWeeks: 4, hoursPerWeek: 6 };

/**
 * Số giờ tự học mỗi tuần ứng với 1 tín chỉ, và số tuần của một học kỳ.
 *
 * Quy chế HUST: 1 tín chỉ ≈ 2 giờ tự học mỗi tuần, học kỳ 15 tuần — nên tổng
 * giờ tự học cả kỳ của một học phần là `credits × 30`. Dùng cách suy này vì hệ
 * thống KHÔNG lưu số giờ tự học của đề cương: `courses` chỉ có `credits`,
 * `course_topics` không có cột giờ, và phần bóc tách đề cương
 * (`FC.LMSC.CDR`) chỉ lấy chuẩn đầu ra với thành phần đánh giá. Quyết định đã
 * chốt 2026-12-05 — thay vì phát minh một hằng số "giờ mỗi chương".
 */
const SELF_STUDY_HOURS_PER_CREDIT_WEEK = 2;
const WEEKS_PER_SEMESTER = 15;

interface Diagnostics {
  attemptCount: number;
  averageScore: number | null;
  wrongByTopic: { topicId: string; wrongCount: number; totalCount: number }[];
}

interface PathContext {
  enrollmentId: string;
  studentId: string;
  classId: string;
  semesterId: string;
  credits: number;
}

/**
 * FC.LTHT — phần nằm trong Core LMS.
 *
 * Core KHÔNG giữ lộ trình: `learning_paths`, `path_jobs`, `path_topics` thuộc
 * `gr2_ltht` của `ai-path-service`. Việc của Core đúng bốn điều:
 *
 * 1. Ba cửa kiểm (thành viên lớp → phải là sinh viên → lớp bật cờ Lộ trình).
 * 2. Cổng điều kiện `SCR-LP-01` — chặn khi chưa có dữ liệu chẩn đoán, chưa có
 *    học liệu, chưa khai chương, hoặc hết hạn mức.
 * 3. Gom dữ liệu đầu vào (chương + học liệu + chẩn đoán) rồi gửi sang dịch vụ
 *    AI — dịch vụ đó không gọi chéo CSDL nào.
 * 4. Mở tệp PDF bài giảng cho thẻ nhiệm vụ, dùng lại đúng đường của
 *    `FC.TGAR.TDP`.
 *
 * Phần chẩn đoán lấy từ `ai-quiz-service` chứ không tự tính: bài làm trắc
 * nghiệm nằm trong `gr2_qltn`.
 */
@Injectable()
export class PathService {
  private readonly log = new Logger(PathService.name);

  constructor(
    private readonly access: ClassAccessService,
    private readonly settings: SystemSettingsService,
    private readonly materials: MaterialsService,
    private readonly prisma: PrismaService,
  ) {}

  // ---------------------------------------------------------------- cửa kiểm

  /**
   * Ba cửa kiểm, giống hình mẫu `TutorService.guard`.
   *
   * Chỉ **sinh viên đang học** mới có lộ trình: `MD.LTHT` ghi tác nhân chính là
   * Sinh viên, và hạn mức `BR-03` tính theo ghi danh. Giảng viên xem tiến độ
   * lớp qua `FC.LTHT.GSL` (đã cắt khỏi phạm vi), không đi qua đây.
   */
  async guard(classId: string, user: AuthenticatedUser): Promise<PathContext> {
    const access = await this.access.requireMember(classId, user);

    if (access.membership !== 'student') {
      // Như `TutorService`: dùng lỗi tầng hệ thống `E-SYS-403`, không tạo mã
      // nghiệp vụ riêng cho một thao tác lạc.
      throw new ForbiddenException(
        'Lộ trình học tập dành cho sinh viên đang học lớp này.',
      );
    }

    const flags = await this.settings.effectiveAiFlagsForClass(classId);
    if (!flags.FLAG_AI_LEARNING_PATH) {
      throw new AppException('E-LM-09', HttpStatus.CONFLICT);
    }

    return this.context(classId, user.userId);
  }

  /**
   * Khóa ghi danh + học kỳ + số tín chỉ — mọi thứ dịch vụ AI cần mà nó không
   * tự đọc được (CSDL riêng).
   */
  private async context(classId: string, studentId: string): Promise<PathContext> {
    const enrollment = await this.prisma.class_enrollments.findUnique({
      where: { class_id_student_id: { class_id: classId, student_id: studentId } },
      select: {
        id: true,
        status: true,
        course_classes: {
          select: { semester_id: true, courses: { select: { credits: true } } },
        },
      },
    });

    // `requireMember` đã loại người ngoài, nên tới đây mà không có ghi danh
    // *Đang học* là dữ liệu lệch, không phải luồng người dùng.
    if (!enrollment || enrollment.status !== enrollment_status.studying) {
      throw new PreconditionFailure('Không tìm thấy ghi danh đang học của bạn ở lớp này', HttpStatus.FORBIDDEN);
    }

    return {
      enrollmentId: enrollment.id,
      studentId,
      classId,
      semesterId: enrollment.course_classes.semester_id,
      credits: enrollment.course_classes.courses.credits,
    };
  }

  // ------------------------------------------------------- công thức khả thi

  /**
   * Tổng thời lượng ôn tập tối thiểu ước tính (`BR-02`), theo giờ.
   *
   * `credits × 30` là tổng giờ tự học cả kỳ; nhân tỷ lệ chương làm sai để lấy
   * phần phải ôn bù. Tỷ lệ lấy `max(weak, 1)` chương: lộ trình luôn có nội
   * dung để học, nên mức tối thiểu không bao giờ bằng `0` — nếu không thì sinh
   * viên làm đúng hết sẽ không bao giờ nhận được cảnh báo khả thi dù chọn
   * `1` tuần × `1` giờ.
   */
  private minimumRemediationHours(credits: number, weakTopics: number, totalTopics: number): number {
    if (totalTopics <= 0) return 0;
    const semesterHours = credits * SELF_STUDY_HOURS_PER_CREDIT_WEEK * WEEKS_PER_SEMESTER;
    return (semesterHours * Math.max(weakTopics, 1)) / totalTopics;
  }

  /** Quỹ giờ tối thiểu mỗi tuần — `G` của `BR.TMT.02`. */
  private recommendedHoursPerWeek(minimumHours: number, durationWeeks: number): number {
    return Math.ceil(minimumHours / durationWeeks);
  }

  // ------------------------------------------------------- cổng điều kiện

  async eligibility(ctx: PathContext): Promise<PathEligibilityDto> {
    const [topicCount, materialCount, diagnostics, state] = await Promise.all([
      this.topicCount(ctx.classId),
      this.activeMaterialCount(ctx.classId),
      this.diagnostics(ctx),
      this.pathState(ctx),
    ]);

    const weakTopicCount = diagnostics.wrongByTopic.filter((t) => t.wrongCount > 0).length;

    // Thứ tự xét có chủ đích: lỗi của SINH VIÊN trước (chưa làm bài kiểm tra —
    // tự khắc phục được ngay), rồi tới thiếu dữ liệu của LỚP (phải chờ giảng
    // viên), cuối cùng là hạn mức. Mỗi lần chỉ trả MỘT lý do.
    let blockedReason: PathBlockedReason | null = null;
    if (diagnostics.attemptCount === 0) blockedReason = 'E-LP-01';
    else if (topicCount === 0) blockedReason = 'NO_TOPIC';
    else if (materialCount === 0) blockedReason = 'NO_MATERIAL';
    else if (state.usedQuota >= QUOTA_LIMIT) blockedReason = 'E-LP-03';

    return {
      eligible: blockedReason === null,
      blockedReason,
      hasActivePath: state.hasActivePath,
      runningJobId: state.runningJobId,
      usedQuota: state.usedQuota,
      quotaLimit: QUOTA_LIMIT,
      attemptCount: diagnostics.attemptCount,
      averageScore: diagnostics.averageScore,
      weakTopicCount,
      recommendedHoursPerWeek: this.recommendedHoursPerWeek(
        this.minimumRemediationHours(ctx.credits, weakTopicCount, topicCount),
        DEFAULTS.durationWeeks,
      ),
      defaults: DEFAULTS,
    };
  }

  private topicCount(classId: string): Promise<number> {
    return this.prisma.course_topics.count({
      where: {
        status: catalog_status.active,
        courses: { course_classes: { some: { id: classId } } },
      },
    });
  }

  private activeMaterialCount(classId: string): Promise<number> {
    return this.prisma.course_materials.count({
      where: { class_id: classId, status: material_status.active },
    });
  }

  // ---------------------------------------------------------------- tạo mới

  /**
   * Gom dữ liệu đầu vào rồi đặt tác vụ sinh lộ trình.
   *
   * Cổng điều kiện được xét LẠI ở đây, không tin vào việc giao diện đã gọi
   * `eligibility()` trước: giữa hai lần gọi, giảng viên có thể gỡ hết học liệu
   * hoặc sinh viên có thể mở tab thứ hai.
   */
  async create(ctx: PathContext, dto: CreatePathDto): Promise<{ jobId: string; status: string }> {
    const gate = await this.eligibility(ctx);
    if (gate.blockedReason) {
      // `NO_TOPIC`/`NO_MATERIAL` không phải mã nghiệp vụ nên không dùng
      // `AppException` được; cả bốn lý do ở đây đều là "không đủ điều kiện",
      // trả `409` kèm đúng lý do để giao diện hiện lại cổng chặn.
      if (isAppErrorCode(gate.blockedReason)) {
        throw new AppException(gate.blockedReason, HttpStatus.CONFLICT);
      }
      throw new HttpException({ code: gate.blockedReason }, HttpStatus.CONFLICT);
    }

    const [topics, materials, diagnostics] = await Promise.all([
      this.topics(ctx.classId),
      this.materials_(ctx.classId),
      this.diagnostics(ctx),
    ]);

    const weakTopicCount = diagnostics.wrongByTopic.filter((t) => t.wrongCount > 0).length;
    const minimumHours = this.minimumRemediationHours(ctx.credits, weakTopicCount, topics.length);

    if (
      !dto.acknowledgedInfeasible &&
      dto.durationWeeks * dto.hoursPerWeek < minimumHours
    ) {
      // KHÔNG phải lỗi: giao diện hiện hộp cảnh báo khả thi (`BR-02`) rồi gửi
      // lại đúng body này kèm `acknowledgedInfeasible: true`. Đây là đường duy
      // nhất `G` đến với giao diện, vì nó phụ thuộc số tuần người dùng vừa
      // chọn — công thức chỉ nằm ở Core, không nhân bản sang giao diện.
      throw new HttpException(
        {
          code: 'LP_INFEASIBLE',
          recommendedHoursPerWeek: this.recommendedHoursPerWeek(minimumHours, dto.durationWeeks),
        },
        HttpStatus.CONFLICT,
      );
    }

    return this.forward('/paths', 'POST', {
      enrollmentId: ctx.enrollmentId,
      studentId: ctx.studentId,
      classId: ctx.classId,
      semesterId: ctx.semesterId,
      targetScore: dto.targetScore,
      durationWeeks: dto.durationWeeks,
      hoursPerWeek: dto.hoursPerWeek,
      acknowledgedInfeasible: dto.acknowledgedInfeasible ?? false,
      idempotencyKey: crypto.randomUUID(),
      topics,
      materials,
      diagnostics,
    });
  }

  private async topics(classId: string): Promise<{ topicId: string; name: string }[]> {
    const rows = await this.prisma.course_topics.findMany({
      where: {
        status: catalog_status.active,
        courses: { course_classes: { some: { id: classId } } },
      },
      orderBy: { order_no: 'asc' },
      select: { id: true, name: true },
    });
    return rows.map((r) => ({ topicId: r.id, name: r.name }));
  }

  /**
   * Học liệu *Đang dùng* của lớp. Gửi `pageCount` để dịch vụ AI tự kiểm khoảng
   * trang nó sinh ra không vượt số trang thật — và cố ý KHÔNG gửi
   * `storage_key`: khóa kho đối tượng chỉ Core được biết (`BR-16` của
   * `MD.LMSC`), tệp luôn chảy qua tuyến của Core.
   */
  private async materials_(
    classId: string,
  ): Promise<{ materialId: string; fileName: string; pageCount: number | null; topicId: string | null }[]> {
    const rows = await this.prisma.course_materials.findMany({
      where: { class_id: classId, status: material_status.active },
      orderBy: { created_at: 'asc' },
      select: { id: true, file_name: true, page_count: true, topic_id: true },
    });
    return rows.map((r) => ({
      materialId: r.id,
      fileName: r.file_name,
      pageCount: r.page_count,
      topicId: r.topic_id,
    }));
  }

  // ------------------------------------------------- đọc lại / cập nhật tiến độ

  async job(ctx: PathContext, jobId: string): Promise<unknown> {
    return this.forward(`/paths/jobs/${jobId}?enrollmentId=${ctx.enrollmentId}`);
  }

  /** Lộ trình *Đang thực hiện*, kèm tên tệp để thẻ nhiệm vụ hiện được nhãn. */
  async current(ctx: PathContext): Promise<unknown> {
    const payload = await this.forward<{ path: unknown }>(
      `/paths/current?enrollmentId=${ctx.enrollmentId}&classId=${ctx.classId}`,
    );
    return this.withFileNames(ctx.classId, payload);
  }

  async completeTopic(ctx: PathContext, pathTopicId: string): Promise<unknown> {
    const payload = await this.forward<{ path: unknown }>(
      `/paths/topics/${pathTopicId}/complete`,
      'POST',
      this.topicScopeBody(ctx),
    );
    return this.withFileNames(ctx.classId, payload);
  }

  async markReadingViewed(ctx: PathContext, pathTopicId: string): Promise<void> {
    await this.forward(`/paths/topics/${pathTopicId}/reading-viewed`, 'POST', this.topicScopeBody(ctx));
  }

  /**
   * Cả ba khóa phạm vi cho `ai-path-service` kiểm chéo (`topic_scope` của
   * `path_api.py`): `enrollmentId` khớp đúng chặng, CỘNG `studentId`/`classId`
   * để dịch vụ đó xác nhận luôn đúng người và đúng lớp — không chỉ tin một
   * khóa duy nhất mà Core đưa sang.
   */
  private topicScopeBody(ctx: PathContext): { enrollmentId: string; studentId: string; classId: string } {
    return { enrollmentId: ctx.enrollmentId, studentId: ctx.studentId, classId: ctx.classId };
  }

  /**
   * Ghép `fileName` vào từng tuần theo `materialId`.
   *
   * Dịch vụ AI chỉ giữ `materialId` (tên tệp thuộc `gr2_core`, nhân bản sang
   * đó là tạo nguồn sự thật thứ hai — giảng viên đổi tên tệp là lệch ngay).
   * Tuần nào trỏ tới tài liệu đã bị gỡ thì `fileName` là `null`, giao diện tự
   * ẩn nút mở tệp.
   */
  private async withFileNames(classId: string, payload: { path: unknown }): Promise<unknown> {
    const path = payload.path as { weeks?: { materialId?: string | null }[] } | null;
    if (!path?.weeks?.length) return payload;

    const ids = [...new Set(path.weeks.map((w) => w.materialId).filter((id): id is string => !!id))];
    if (ids.length === 0) return payload;

    const rows = await this.prisma.course_materials.findMany({
      where: { id: { in: ids }, class_id: classId, status: material_status.active },
      select: { id: true, file_name: true },
    });
    const nameOf = new Map(rows.map((r) => [r.id, r.file_name]));

    return {
      ...payload,
      path: {
        ...path,
        weeks: path.weeks.map((w) => ({
          ...w,
          fileName: w.materialId ? (nameOf.get(w.materialId) ?? null) : null,
        })),
      },
    };
  }

  // ------------------------------------------------------------------ tệp PDF

  /**
   * Mở tệp bài giảng của một thẻ nhiệm vụ — dùng lại đúng đường của
   * `FC.TGAR.TDP` (`MaterialsService.openForCitation`), kể cả mã `E-TR-06` khi
   * tài liệu đã bị gỡ hoặc thay bản mới. Không viết lại phép kiểm lớp: hàm đó
   * đã tự so `class_id`, nên một `materialId` của lớp khác không mở được dù
   * người gọi là sinh viên hợp lệ của lớp này.
   */
  async openMaterial(
    ctx: PathContext,
    materialId: string,
  ): Promise<{ stream: Readable; fileName: string; fileType: material_file_type }> {
    const file = await this.materials.openForCitation(materialId, ctx.classId);
    if (!file) {
      throw new AppException('E-TR-06', HttpStatus.GONE);
    }
    return file;
  }

  // ------------------------------------------------------------- gọi dịch vụ

  /** Trạng thái lộ trình + hạn mức, do `ai-path-service` sở hữu. */
  private async pathState(
    ctx: PathContext,
  ): Promise<{ hasActivePath: boolean; runningJobId: string | null; usedQuota: number }> {
    return this.forward(
      `/paths/state?enrollmentId=${ctx.enrollmentId}&classId=${ctx.classId}`,
    );
  }

  /**
   * Dữ liệu chẩn đoán từ `ai-quiz-service` — bài làm trắc nghiệm nằm trong
   * `gr2_qltn`, Core không đọc trực tiếp.
   */
  private async diagnostics(ctx: PathContext): Promise<Diagnostics> {
    const url = new URL(
      `${process.env.AI_QUIZ_URL ?? 'http://localhost:3102'}/quiz/diagnostics`,
    );
    url.searchParams.set('classId', ctx.classId);
    url.searchParams.set('studentId', ctx.studentId);
    return this.call<Diagnostics>(url, 'GET');
  }

  private forward<T = unknown>(path: string, method = 'GET', body?: unknown): Promise<T> {
    const url = new URL(`${process.env.AI_PATH_URL ?? 'http://localhost:3104'}${path}`);
    return this.call<T>(url, method, body);
  }

  /**
   * Giữ nguyên mã nghiệp vụ `E-LP-*` do dịch vụ sở hữu (`LP_JOB_RUNNING`,
   * `E-LP-03` phát sinh ở đó khi hai tab đua nhau); mã lạ thì chặn trước khi
   * tới giao diện. Dịch vụ sập hoặc quá hạn → `503`, KHÔNG phải `E-LP-04`:
   * `E-LP-04` là kết cục sau 3 lần thử lại của tác vụ ngầm, do chính dịch vụ
   * ghi vào `path_jobs` và giao diện đọc qua tuyến polling.
   */
  private async call<T>(url: URL, method: string, body?: unknown): Promise<T> {
    let response: Response;
    try {
      response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'x-internal-token': process.env.INTERNAL_SERVICE_TOKEN ?? '',
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(30000),
      });
    } catch {
      this.log.warn(`Không gọi được ${url.pathname}`);
      throw new ServiceUnavailableException();
    }

    const data: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const error = data as { code?: string } | null;
      if (error?.code && isAppErrorCode(error.code)) {
        throw new AppException(error.code, response.status as HttpStatus);
      }
      if (error?.code) {
        throw new HttpException(error, response.status);
      }
      if ([400, 403, 404, 409, 422].includes(response.status)) {
        throw new HttpException('Learning path request rejected', response.status);
      }
      throw new ServiceUnavailableException();
    }
    return data as T;
  }
}
