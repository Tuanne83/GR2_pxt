import {
  ForbiddenException, HttpException, HttpStatus, Injectable, NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { enrollment_status, Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { ClassAccessService } from '../academic/class-access.service';
import { SyllabusExtractionService } from '../academic/syllabus-extraction.service';
import { AuthenticatedUser } from '../auth/auth.types';
import { AppException } from '../common/app.exception';
import { isAppErrorCode } from '../common/errors';
import { NOTIFICATION_LINK, NOTIFICATION_TYPES } from '../common/notification-types';
import { ObjectStorageService } from '../common/object-storage.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateAssignmentDto, PatchAssignmentDto, SaveRubricDto, SaveScoresDto,
} from './dto/essay.dto';

/**
 * Hình dạng tối thiểu Core cần biết để kiểm quyền — phần còn lại chuyển nguyên về FE.
 *
 * Xuất ra vì nó lọt vào kiểu trả về của các phương thức công khai (`listSubmissions`),
 * và TypeScript không đặt tên được cho kiểu không xuất.
 */
export interface AssignmentRef {
  id: string;
  classId: string;
  status: string;
  closeAt: string;
}
export interface SubmissionRef {
  id: string;
  assignmentId: string;
  studentId: string;
  status: string;
}
interface UpstreamError { code?: string; field?: string }

/** Hình dạng nội bộ của `promptAttachment` — `storageKey` không ra khỏi Core (`BR-16`). */
interface PromptAttachmentRef { storageKey: string; fileName: string; sizeBytes: number }

interface UpstreamSubmissionRow {
  submissionId: string;
  studentId: string;
  status: string;
  isLate: boolean;
  submittedAt: string | null;
  aiTotalScore: string | null;
  finalTotalScore: string | null;
  changedAfterPublish: boolean;
  gradingError: string | null;
}

/** Trạng thái duy nhất mà sinh viên được thấy điểm — `BR-05`. */
const SCORES_VISIBLE_TO_STUDENT = ['published', 'republished'];

/** `BR-03`. S6 chỉ nhận PDF: ảnh quét bài viết tay thuộc phần OCR đã cắt khỏi phạm vi. */
const MAX_SUBMISSION_BYTES = 20 * 1024 * 1024;
const ACCEPTED_EXTENSION = '.pdf';

/**
 * Core xác thực và kiểm quyền lớp trước khi chuyển thao tác sang dịch vụ CBTL.
 *
 * Đề bài, barem, bài nộp và điểm chỉ nằm trong CSDL của `ai-grading-service`. Core giữ
 * ba thứ mà dịch vụ đó không có quyền đọc, nên phải bù vào: **tư cách người dùng với
 * lớp**, **danh sách ghi danh** (ai trong lớp mà chưa nộp gì), và **khóa tệp trong kho**.
 */
@Injectable()
export class EssayService {
  constructor(
    private readonly access: ClassAccessService,
    private readonly prisma: PrismaService,
    private readonly storage: ObjectStorageService,
    private readonly outcomes: SyllabusExtractionService,
  ) {}

  /** Giữ nguyên mã lỗi nghiệp vụ `E-EG` do dịch vụ sở hữu; chặn mã lạ trước khi trả FE. */
  async forward<T = unknown>(path: string, method = 'GET', body?: unknown): Promise<T> {
    let response: Response;
    try {
      response = await fetch(
        `${process.env.AI_GRADING_URL ?? 'http://localhost:3103'}/grading${path}`,
        {
          method,
          headers: {
            'Content-Type': 'application/json',
            'x-internal-token': process.env.INTERNAL_SERVICE_TOKEN ?? '',
          },
          body: body === undefined ? undefined : JSON.stringify(body),
          // Dài hơn 30 giây của QLTN: tuyến gợi ý barem gọi mô hình ngay trong
          // nhịp đồng bộ, không qua hàng đợi.
          signal: AbortSignal.timeout(60000),
        },
      );
    } catch {
      throw new ServiceUnavailableException();
    }

    const data: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const error = data as UpstreamError | null;
      if (error?.code && isAppErrorCode(error.code)) {
        throw new AppException(error.code, response.status as HttpStatus, error.field);
      }
      if ([400, 403, 404, 409, 422].includes(response.status)) {
        throw new HttpException('Essay request rejected', response.status);
      }
      throw new ServiceUnavailableException();
    }
    return data as T;
  }

  // ──────────────── Phân giải quyền ────────────────

  /**
   * Bài tập tồn tại và người gọi được SỬA lớp đó.
   *
   * `classId` lấy từ dịch vụ chấm, không lấy từ đường dẫn: nhận `classId` do trình duyệt
   * gửi lên thì một giảng viên có thể gắn lớp mình phụ trách vào bài tập của lớp khác rồi
   * tự cấp quyền.
   */
  private async manageable(assignmentId: string, user: AuthenticatedUser) {
    const assignment = await this.forward<AssignmentRef>(`/assignments/${assignmentId}`);
    await this.access.requireManager(assignment.classId, user);
    return assignment;
  }

  /** Bài tập tồn tại và người gọi là SINH VIÊN đang học lớp đó. */
  private async asStudent(assignmentId: string, user: AuthenticatedUser) {
    const assignment = await this.forward<AssignmentRef>(`/assignments/${assignmentId}`);
    const access = await this.access.requireMember(assignment.classId, user);
    if (access.membership !== 'student') throw new ForbiddenException();
    return assignment;
  }

  /** Bài nộp thuộc chính người gọi — `BR-12`. */
  private async ownSubmission(submissionId: string, user: AuthenticatedUser) {
    const submission = await this.forward<SubmissionRef>(`/submissions/${submissionId}`);
    if (submission.studentId !== user.userId) throw new ForbiddenException();
    await this.asStudent(submission.assignmentId, user);
    return submission;
  }

  /**
   * Bài nộp thuộc lớp mà người gọi phụ trách — `BR-12`.
   *
   * Trả kèm `classId` của bài tập: `manageable` vừa đọc nó để kiểm quyền, nên giữ lại
   * thay vì để các hàm gọi sau phải đi hỏi lần nữa.
   */
  private async gradableSubmission(submissionId: string, user: AuthenticatedUser) {
    const submission = await this.forward<SubmissionRef>(`/submissions/${submissionId}`);
    const assignment = await this.manageable(submission.assignmentId, user);
    return { ...submission, classId: assignment.classId };
  }

  // ──────────────── Đề bài và barem ────────────────

  async createAssignment(classId: string, dto: CreateAssignmentDto, user: AuthenticatedUser) {
    await this.access.requireManager(classId, user);
    return this.forward('/assignments', 'POST', { ...dto, classId, createdBy: user.userId });
  }

  async listAssignments(classId: string, user: AuthenticatedUser) {
    const access = await this.access.requireMember(classId, user);
    const data = await this.forward<{ assignments: Record<string, unknown>[] }>(
      `/assignments?classId=${classId}`,
    );
    const assignments = data.assignments
      .map(withoutAttachmentKey)
      .map((a) => (access.membership === 'student' ? withoutModelAnswer(a) : a));
    return { ...data, assignments };
  }

  async getAssignment(assignmentId: string, user: AuthenticatedUser) {
    const ref = await this.forward<AssignmentRef>(`/assignments/${assignmentId}`);
    const access = await this.access.requireMember(ref.classId, user);
    const data = await this.forward<{ assignment: Record<string, unknown> }>(
      `/assignments/${assignmentId}/full`,
    );
    const assignment = withoutAttachmentKey(data.assignment);
    return {
      ...data,
      assignment: access.membership === 'student' ? withoutModelAnswer(assignment) : assignment,
    };
  }

  async patchAssignment(id: string, dto: PatchAssignmentDto, user: AuthenticatedUser) {
    await this.manageable(id, user);
    return this.forward(`/assignments/${id}`, 'PATCH', dto);
  }

  /**
   * AI gợi ý tiêu chí barem, kèm gợi ý chuẩn đầu ra cho mỗi tiêu chí.
   *
   * Dịch vụ chấm không đọc được `course_outcomes` (cùng lý do `saveRubric()`), nên Core
   * phải tự lấy `approvedOutcomesForClass()` rồi gửi kèm statement cho LLM chọn. AI trả
   * về `outcomeCode` (chuỗi đọc được, LLM không được giao UUID để tự bịa) — Core map
   * ngược `code → id` ở đây trước khi trả ra, đúng chuẩn `RubricCriterionInput.outcomeId`
   * mà `saveRubric()` sẽ kiểm lại một lần nữa khi giảng viên bấm Lưu.
   *
   * Gợi ý vẫn chỉ là BẢN NHÁP — chuẩn không khớp hoặc gán sai thì giảng viên sửa/xóa
   * trước khi lưu, `BR-13`/`BR-14` kiểm lại y hệt như tiêu chí nhập tay.
   */
  async suggestRubric(id: string, user: AuthenticatedUser) {
    const assignment = await this.manageable(id, user);
    const outcomes = await this.outcomes.approvedOutcomesForClass(assignment.classId);
    const idByCode = new Map(outcomes.map((outcome) => [outcome.code, outcome.id]));

    const result = await this.forward<{ criteria: Record<string, unknown>[] }>(
      `/assignments/${id}/rubric/suggest`, 'POST',
      { outcomes: outcomes.map(({ code, statementVi }) => ({ code, statementVi })) },
    );

    return {
      criteria: result.criteria.map((criterion) => {
        const { outcomeCode, ...rest } = criterion as { outcomeCode?: string | null };
        return {
          ...rest,
          outcomeId: typeof outcomeCode === 'string' ? idByCode.get(outcomeCode) ?? null : null,
        };
      }),
    };
  }

  /**
   * Ghi cả bảng barem, kèm kiểm chuẩn đầu ra được gắn.
   *
   * Chuẩn phải thuộc đúng MÔN của lớp và đang hiệu lực — `BR-13`. UUID hợp lệ thôi chưa
   * đủ, và dịch vụ chấm không đọc được `course_outcomes` nên phép kiểm này chỉ Core làm
   * được. Cùng một cách làm với `QuizService.edit()`.
   */
  async saveRubric(id: string, dto: SaveRubricDto, user: AuthenticatedUser) {
    const assignment = await this.manageable(id, user);
    const outcomes = await this.outcomes.approvedOutcomesForClass(assignment.classId);
    const outcomeIds = new Set(
      dto.criteria.map((c) => c.outcomeId).filter((v): v is string => !!v),
    );

    // Kiểm trên CHÍNH tập chuẩn sắp gửi đi, không bằng một câu `count` riêng. Hai phép
    // lọc viết rời nhau là chỗ để `BR-13` chấp nhận một chuẩn mà `BR-14` lại không
    // thấy nó — lúc đó barem lưu được nhưng bảng độ phủ bỏ qua đúng tiêu chí ấy.
    const known = new Set(outcomes.map((outcome) => outcome.id));
    if ([...outcomeIds].some((id) => !known.has(id))) {
      throw new AppException('E-EG-01', HttpStatus.BAD_REQUEST);
    }

    // Gửi kèm mã chuẩn + hình thức đánh giá của đề cương: dịch vụ chấm cần chúng để tính
    // bảng độ phủ (`AC.16`) và cảnh báo lệch hình thức (`BR-14`) mà không phải đọc Core.
    return this.forward(`/assignments/${id}/rubric`, 'PUT', {
      ...dto,
      outcomes: outcomes.map(({ id, code, assessmentForms }) => ({
        id, code, assessmentForms,
      })),
    });
  }

  async publishAssignment(id: string, user: AuthenticatedUser) {
    await this.manageable(id, user);
    return this.forward(`/assignments/${id}/publish`, 'POST', {});
  }

  /**
   * Đính kèm (hoặc thay) tệp PDF minh họa đề bài — `FC.CBTL.TDB.08`.
   *
   * Cùng khuôn với `submitFile()`: đẩy tệp lên kho TRƯỚC rồi mới ghi, dọn tệp mồ côi nếu
   * ghi thất bại. Khác ở chỗ còn phải dọn tệp CŨ (nếu có) sau khi ghi thành công — đây là
   * đổi/thay chứ không phải thêm lần đầu, nên có thể đã tồn tại một tệp trước đó.
   */
  async uploadPromptAttachment(
    assignmentId: string,
    file: Express.Multer.File | undefined,
    user: AuthenticatedUser,
  ) {
    await this.manageable(assignmentId, user);

    const fileName = file ? Buffer.from(file.originalname, 'latin1').toString('utf8') : '';
    const extensionOk = fileName.toLowerCase().endsWith(ACCEPTED_EXTENSION);
    if (!file || file.size === 0 || !extensionOk || file.size > MAX_SUBMISSION_BYTES) {
      throw new AppException('E-EG-04', HttpStatus.BAD_REQUEST, 'file');
    }

    const previous = await this.currentPromptAttachment(assignmentId);
    const safeName = fileName.replace(/[^\w.\-]+/g, '_');
    const storageKey = `essays/${assignmentId}/prompt/${Date.now()}_${safeName}`;
    await this.storage.put(storageKey, file.buffer, file.mimetype);

    try {
      const result = await this.forward<Record<string, unknown>>(
        `/assignments/${assignmentId}/prompt-attachment`,
        'PUT',
        { storageKey, fileName, sizeBytes: file.size },
      );
      if (previous) await this.storage.delete(previous.storageKey).catch(() => undefined);
      return withoutAttachmentKey(result);
    } catch (error) {
      await this.storage.delete(storageKey).catch(() => undefined);
      throw error;
    }
  }

  /** Gỡ tệp minh họa đề bài — `FC.CBTL.TDB.08`. Không lỗi khi đề bài chưa có tệp nào. */
  async removePromptAttachment(assignmentId: string, user: AuthenticatedUser) {
    await this.manageable(assignmentId, user);
    const previous = await this.currentPromptAttachment(assignmentId);
    const result = await this.forward<Record<string, unknown>>(
      `/assignments/${assignmentId}/prompt-attachment`,
      'DELETE',
    );
    if (previous) await this.storage.delete(previous.storageKey).catch(() => undefined);
    return withoutAttachmentKey(result);
  }

  /**
   * Mở tệp minh họa đề bài để xem/tải — bất kỳ thành viên lớp (giảng viên hoặc sinh
   * viên), vì đây là PHẦN ĐỀ BÀI chứ không phải đáp án mẫu.
   */
  async downloadPromptAttachment(assignmentId: string, user: AuthenticatedUser) {
    const ref = await this.forward<AssignmentRef>(`/assignments/${assignmentId}`);
    await this.access.requireMember(ref.classId, user);
    const attachment = await this.currentPromptAttachment(assignmentId);
    if (!attachment) throw new NotFoundException();
    return {
      stream: await this.storage.openStream(attachment.storageKey),
      fileName: attachment.fileName,
    };
  }

  /** Đọc `promptAttachment` kèm `storageKey` — chỉ dùng NỘI BỘ, không lọt ra Controller. */
  private async currentPromptAttachment(
    assignmentId: string,
  ): Promise<PromptAttachmentRef | null> {
    const data = await this.forward<{
      assignment: { promptAttachment?: PromptAttachmentRef | null };
    }>(`/assignments/${assignmentId}/full`);
    return data.assignment.promptAttachment ?? null;
  }

  // ──────────────── Bài nộp của sinh viên ────────────────

  /**
   * Bài tập kèm bài nộp của chính người gọi.
   *
   * Cắt `criterionScores` khi điểm chưa công bố — `BR-05`. Cắt ở cổng thay vì tin giao
   * diện tự ẩn: ẩn trên màn hình vẫn là đã gửi điểm qua dây, mở công cụ mạng là thấy.
   */
  async mySubmission(assignmentId: string, user: AuthenticatedUser) {
    await this.asStudent(assignmentId, user);
    const view = await this.forward<Record<string, unknown> & {
      submission?: Record<string, unknown> & { status?: string } | null;
    }>(`/assignments/${assignmentId}/submissions/${user.userId}`);
    if (view.submission) view.submission = withoutStorageKey(view.submission);

    const status = view.submission?.status;
    if (!status || !SCORES_VISIBLE_TO_STUDENT.includes(status)) {
      const { criterionScores: _hidden, ...visible } = view;
      return visible;
    }
    return view;
  }

  async saveDraft(assignmentId: string, draftText: string, user: AuthenticatedUser) {
    await this.asStudent(assignmentId, user);
    return this.forward(`/assignments/${assignmentId}/draft`, 'PUT', {
      studentId: user.userId, draftText,
    });
  }

  async submitText(assignmentId: string, contentText: string, user: AuthenticatedUser) {
    await this.asStudent(assignmentId, user);
    return this.forward(`/assignments/${assignmentId}/submissions`, 'POST', {
      studentId: user.userId, contentText,
    });
  }

  /**
   * Nộp bài dạng tệp — `BR-03`, `E-EG-04`.
   *
   * Đẩy tệp lên kho TRƯỚC rồi mới ghi, giống `MaterialsService.putThenWrite()`. Ghi thất
   * bại thì dọn tệp mồ côi: thứ tự ngược lại để lại bản ghi trỏ vào tệp không tồn tại,
   * và lỗi đó chỉ lộ ra lúc giảng viên mở bài để chấm.
   *
   * `storageKey` do Core đặt, **không nhận từ trình duyệt** — nhận thì người gọi chỉ được
   * một khóa bất kỳ và đọc được tệp của người khác.
   */
  async submitFile(
    assignmentId: string,
    file: Express.Multer.File | undefined,
    user: AuthenticatedUser,
  ) {
    await this.asStudent(assignmentId, user);

    const fileName = file ? Buffer.from(file.originalname, 'latin1').toString('utf8') : '';
    const extensionOk = fileName.toLowerCase().endsWith(ACCEPTED_EXTENSION);
    if (!file || file.size === 0 || !extensionOk || file.size > MAX_SUBMISSION_BYTES) {
      throw new AppException('E-EG-04', HttpStatus.BAD_REQUEST, 'file');
    }

    const safeName = fileName.replace(/[^\w.\-]+/g, '_');
    const storageKey = `essays/${assignmentId}/${user.userId}/${Date.now()}_${safeName}`;
    await this.storage.put(storageKey, file.buffer, file.mimetype);

    try {
      return await this.forward(`/assignments/${assignmentId}/submissions/file`, 'POST', {
        studentId: user.userId, fileName, storageKey, fileType: 'pdf', sizeBytes: file.size,
      });
    } catch (error) {
      await this.storage.delete(storageKey).catch(() => undefined);
      throw error;
    }
  }

  async confirmSubmission(submissionId: string, user: AuthenticatedUser) {
    await this.ownSubmission(submissionId, user);
    return this.forward(`/submissions/${submissionId}/confirm`, 'POST', {});
  }

  // ──────────────── Chấm và công bố ────────────────

  /**
   * Danh sách bài nộp của lớp, đã ghép tên sinh viên và cả những người CHƯA nộp gì.
   *
   * Dịch vụ chấm chỉ biết những bài đã có bản ghi; danh sách ghi danh thì nằm ở Core. Nên
   * Core nối hai phía: sinh viên đang học mà dịch vụ chấm chưa có dòng nào thì hiện
   * `not_submitted`. Không nối thì giảng viên không thấy ai đang thiếu bài — mà đó mới là
   * thông tin cần nhất trước hạn đóng.
   */
  async listSubmissions(assignmentId: string, user: AuthenticatedUser) {
    const assignment = await this.manageable(assignmentId, user);

    const [upstream, roster] = await Promise.all([
      this.forward<{ submissions: UpstreamSubmissionRow[] }>(
        `/assignments/${assignmentId}/submissions`,
      ),
      this.prisma.class_enrollments.findMany({
        where: { class_id: assignment.classId, status: enrollment_status.studying },
        select: { user_accounts: { select: { id: true, login_code: true, full_name: true } } },
        orderBy: { user_accounts: { full_name: 'asc' } },
      }),
    ]);

    const byStudent = new Map(upstream.submissions.map((row) => [row.studentId, row]));
    const submissions = roster.map(({ user_accounts: student }) => {
      const row = byStudent.get(student.id);
      return {
        submissionId: row?.submissionId ?? null,
        studentId: student.id,
        studentCode: student.login_code,
        studentName: student.full_name,
        // Worker chỉ đổi được dòng ĐÃ có (sinh viên từng mở màn nộp và lưu nháp).
        // Người chưa mở màn thì không có dòng nào, mà sau Hạn đóng họ cũng đã hết
        // đường nộp — hiện *Chưa nộp* lúc này là nói sai trạng thái.
        status: row?.status ?? (assignment.status === 'closed' ? 'no_submission' : 'not_submitted'),
        isLate: row?.isLate ?? false,
        submittedAt: row?.submittedAt ?? null,
        aiTotalScore: row?.aiTotalScore ?? null,
        finalTotalScore: row?.finalTotalScore ?? null,
        changedAfterPublish: row?.changedAfterPublish ?? false,
        gradingError: row?.gradingError ?? null,
      };
    });

    return { assignment, submissions, totalStudents: roster.length };
  }

  /** Một bài nộp kèm điểm AI đề xuất, ghép tên sinh viên từ Core. */
  async submissionDetail(submissionId: string, user: AuthenticatedUser) {
    const ref = await this.gradableSubmission(submissionId, user);
    const [detail, student] = await Promise.all([
      this.forward<Record<string, unknown> & { submission?: Record<string, unknown> }>(
        `/submissions/${submissionId}/detail?classId=${ref.classId}`,
      ),
      this.prisma.user_accounts.findUniqueOrThrow({
        where: { id: ref.studentId },
        select: { id: true, login_code: true, full_name: true },
      }),
    ]);
    if (detail.submission) detail.submission = withoutStorageKey(detail.submission);
    return {
      ...detail,
      student: {
        id: student.id, studentCode: student.login_code, fullName: student.full_name,
      },
    };
  }

  /**
   * Mở tệp bài nộp (PDF) để xem/tải — chính sinh viên nộp bài, hoặc giảng viên phụ
   * trách lớp. Bài nộp dạng văn bản (không có `storageKey`) thì không có gì để tải.
   */
  async downloadSubmissionFile(submissionId: string, user: AuthenticatedUser) {
    const ref = await this.forward<SubmissionRef>(`/submissions/${submissionId}`);
    const assignment = ref.studentId === user.userId
      ? await this.asStudent(ref.assignmentId, user)
      : await this.manageable(ref.assignmentId, user);
    const detail = await this.forward<{
      submission?: { storageKey?: string | null; fileName?: string | null } | null;
    }>(`/submissions/${submissionId}/detail?classId=${assignment.classId}`);
    const storageKey = detail.submission?.storageKey;
    const fileName = detail.submission?.fileName;
    if (!storageKey || !fileName) throw new NotFoundException();
    return { stream: await this.storage.openStream(storageKey), fileName };
  }

  /**
   * Ghi điểm chốt — `BR-05`, và `BR-11` khi bài đã công bố.
   *
   * `reason` bắt buộc với bài đã công bố. Kiểm ở đây, sau khi đã biết trạng thái THẬT từ
   * dịch vụ chấm: `SaveScoresDto` không kiểm được vì cùng một thân dùng cho cả hai đường.
   *
   * `changedBy` lấy từ phiên đăng nhập, không từ thân yêu cầu — lưu vết kiểm toán mà
   * người gọi tự khai được tên mình thì không còn là lưu vết.
   */
  async saveScores(submissionId: string, dto: SaveScoresDto, user: AuthenticatedUser) {
    const submission = await this.gradableSubmission(submissionId, user);
    const published = SCORES_VISIBLE_TO_STUDENT.includes(submission.status);
    if (published && !dto.reason) {
      throw new AppException('E-EG-01', HttpStatus.BAD_REQUEST, 'reason');
    }
    const result = await this.forward<{ changedAfterPublish: boolean }>(
      `/submissions/${submissionId}/scores`, 'PUT',
      { ...dto, changedBy: user.userId, classId: submission.classId },
    );

    // `AC.12` đòi thông báo cho sinh viên khi điểm đổi sau công bố. Chỉ gửi khi dịch vụ
    // chấm xác nhận có điểm THỰC SỰ đổi — bấm lưu mà không sửa gì thì không có tin gì
    // để báo, và một thông báo rỗng làm sinh viên mở ra rồi không thấy gì khác.
    if (published && result.changedAfterPublish) {
      await this.notifyScoreChange(submission.classId, [submission.studentId], {
        title: 'Điểm bài tự luận của bạn vừa được điều chỉnh',
        content: 'Giảng viên đã điều chỉnh điểm sau khi công bố. Điểm vừa thay đổi được bôi đỏ trên màn hình xem điểm, kèm lý do điều chỉnh.',
      });
    }
    return result;
  }

  async approveSubmission(submissionId: string, user: AuthenticatedUser) {
    const submission = await this.gradableSubmission(submissionId, user);
    return this.forward(`/submissions/${submissionId}/approve`, 'POST', {
      approvedBy: user.userId, classId: submission.classId,
    });
  }

  async regradeByAi(submissionId: string, user: AuthenticatedUser) {
    const submission = await this.gradableSubmission(submissionId, user);
    return this.forward(`/submissions/${submissionId}/regrade-ai`, 'POST', {
      classId: submission.classId,
    });
  }

  /**
   * Công bố điểm cả bài tập — `FC.CBTL.CBD`, `BR-08`.
   *
   * Dịch vụ chấm trả `heldBack` chỉ gồm ID bài nộp. Giảng viên cần biết **tên ai** bị
   * giữ lại mới xử lý được, nên Core ghép tên — giống cách `listSubmissions` ghép.
   */
  async publishScores(assignmentId: string, user: AuthenticatedUser) {
    const assignment = await this.manageable(assignmentId, user);
    const result = await this.forward<{
      publishedCount: number;
      heldBackCount: number;
      heldBack: { submissionId: string }[];
    }>(`/assignments/${assignmentId}/publish-scores`, 'POST', {
      publishedBy: user.userId, classId: assignment.classId,
    });

    const rows = await this.forward<{ submissions: UpstreamSubmissionRow[] }>(
      `/assignments/${assignmentId}/submissions`,
    );
    const studentOf = new Map(rows.submissions.map((row) => [row.submissionId, row.studentId]));
    const names = await this.prisma.user_accounts.findMany({
      where: { id: { in: [...new Set(studentOf.values())] } },
      select: { id: true, login_code: true, full_name: true },
    });
    const nameOf = new Map(names.map((student) => [student.id, student]));

    await this.notifyScoreChange(
      assignment.classId,
      rows.submissions
        .filter((row) => SCORES_VISIBLE_TO_STUDENT.includes(row.status))
        .map((row) => row.studentId),
      {
        title: 'Điểm bài tự luận đã được công bố',
        content: 'Giảng viên đã công bố điểm bài tự luận của bạn. Mở lớp học để xem điểm và nhận xét theo từng tiêu chí.',
      },
    );

    return {
      ...result,
      heldBack: result.heldBack.map((item) => {
        const student = nameOf.get(studentOf.get(item.submissionId) ?? '');
        return {
          submissionId: item.submissionId,
          studentCode: student?.login_code ?? null,
          studentName: student?.full_name ?? null,
        };
      }),
    };
  }

  /**
   * Thông báo nội bộ cho sinh viên khi điểm có thay đổi — `AC.12`.
   *
   * Dịch vụ chấm không đọc được bảng tài khoản lẫn bảng thông báo nên không gửi được;
   * nó chỉ trả về danh sách bài vừa đổi. Gửi theo lô một câu `createMany`, và **không**
   * để lỗi gửi thông báo làm đổ cả thao tác công bố: điểm đã ghi rồi, mất một dòng
   * thông báo thì sinh viên vẫn thấy điểm khi mở màn hình.
   */
  private async notifyScoreChange(
    classId: string,
    studentIds: string[],
    content: { title: string; content: string },
  ): Promise<void> {
    if (!studentIds.length) return;
    try {
      await this.prisma.notifications.createMany({
        data: studentIds.map((recipientId) => ({
          id: randomUUID(),
          recipient_id: recipientId,
          class_id: classId,
          type: NOTIFICATION_TYPES.GRADE_PUBLISHED,
          title: content.title,
          content: content.content,
          link_target: NOTIFICATION_LINK.classWorkspace(classId),
        })),
      });
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError)) throw error;
    }
  }
}

/**
 * Bỏ đáp án mẫu khỏi đề bài trước khi trả cho sinh viên — `BR-12`.
 *
 * Đáp án mẫu là chữ giảng viên soạn để chấm, không phải phần đề. Cắt ở cổng chứ không
 * trông vào giao diện tự ẩn: ẩn trên màn hình vẫn là đã gửi qua dây, mở công cụ mạng
 * là đọc được.
 */
function withoutModelAnswer(assignment: Record<string, unknown>): Record<string, unknown> {
  const { modelAnswer: _dropped, ...rest } = assignment;
  return rest;
}

/**
 * Bỏ `storageKey` khỏi `promptAttachment` trước khi trả cho BẤT KỲ client nào — `BR-16`.
 *
 * Khác `withoutModelAnswer()` (chỉ ẩn với sinh viên): `storageKey` không phải thứ ai cũng
 * cần, kể cả giảng viên — tệp luôn tải qua tuyến `downloadPromptAttachment()` ở Core, nên
 * khóa kho thô không có lý do gì đi ra khỏi Core.
 */
function withoutAttachmentKey(assignment: Record<string, unknown>): Record<string, unknown> {
  const attachment = assignment.promptAttachment as PromptAttachmentRef | null | undefined;
  if (!attachment) return assignment;
  const { storageKey: _dropped, ...rest } = attachment;
  return { ...assignment, promptAttachment: rest };
}

/**
 * Bỏ `storageKey` khỏi bài nộp trước khi trả cho BẤT KỲ client nào, kể cả chính sinh
 * viên nộp bài — khóa kho không có lý do gì đi ra khỏi Core, tệp luôn tải qua
 * `downloadSubmissionFile()`. Cùng nguyên tắc `withoutAttachmentKey()` (`BR-16`).
 */
function withoutStorageKey(submission: Record<string, unknown>): Record<string, unknown> {
  const { storageKey: _dropped, ...rest } = submission;
  return rest;
}
