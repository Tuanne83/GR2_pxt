import {
  BadRequestException, ForbiddenException, HttpException, HttpStatus, Injectable,
  NotFoundException, ServiceUnavailableException,
} from '@nestjs/common';
import { ClassAccessService } from '../academic/class-access.service';
import { AuthenticatedUser } from '../auth/auth.types';
import { AppException } from '../common/app.exception';
import { isAppErrorCode } from '../common/errors';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSetDto, PublishDto } from './dto/quiz.dto';

export interface QuizSet {
  id: string;
  materialId: string;
  status: string;
  generatedCount: number;
  requestedCount: number;
}
export interface QuizExam { id: string; classId: string; }
interface QuizAttempt { id: string; examId: string; studentId: string; }
export interface PublishedExamSummary {
  id: string;
  title: string;
  purpose: 'formative_weekly' | 'official_exam';
  durationMinutes: number;
  dueAt: string | null;
  closeAt: string;
  publishedAt: string;
  closedEarlyAt: string | null;
  questionCount: number;
  attemptId: string | null;
  attemptStatus: 'in_progress' | 'submitted' | 'graded' | null;
  availability: 'upcoming' | 'open' | 'closed';
  resultAvailable: boolean;
}
/** `GET /exams?classId=` KHÔNG kèm `studentId` — dạng tổng hợp cho giảng viên. */
export interface InstructorExamSummary {
  id: string;
  title: string;
  purpose: 'formative_weekly' | 'official_exam';
  durationMinutes: number;
  dueAt: string | null;
  closeAt: string;
  publishedAt: string;
  closedEarlyAt: string | null;
  questionCount: number;
  /** Số sinh viên đã nộp (status `submitted` hoặc `graded`, đếm theo đầu người). */
  completedCount: number;
  availability: 'upcoming' | 'open' | 'closed';
}
interface UpstreamError { code?: string; field?: string; }
type QuizMaterial = NonNullable<Awaited<ReturnType<QuizService['material']>>>;
type EditBody = { outcomeId?: string } | undefined;

/**
 * Core xác thực và kiểm quyền lớp trước khi chuyển thao tác sang dịch vụ QLTN.
 * Dữ liệu đề, câu hỏi và bài làm chỉ nằm trong CSDL của ai-quiz-service.
 */
@Injectable()
export class QuizService {
  constructor(
    private readonly access: ClassAccessService,
    private readonly prisma: PrismaService,
  ) {}

  /** Giữ nguyên mã lỗi nghiệp vụ E-QG do dịch vụ sở hữu; chặn mã lạ trước khi trả FE. */
  async forward<T = unknown>(path: string, method = 'GET', body?: unknown): Promise<T> {
    let response: Response;
    try {
      response = await fetch(`${process.env.AI_QUIZ_URL ?? 'http://localhost:3102'}/quiz${path}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'x-internal-token': process.env.INTERNAL_SERVICE_TOKEN ?? '',
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(30000),
      });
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
        throw new HttpException('Quiz request rejected', response.status);
      }
      throw new ServiceUnavailableException();
    }
    return data as T;
  }

  async material(id: string) {
    const material = await this.prisma.course_materials.findUnique({
      where: { id },
      include: { course_classes: true, course_topics: { select: { code: true } } },
    });
    if (!material) throw new NotFoundException();
    return material;
  }

  async create(classId: string, materialId: string, dto: CreateSetDto, user: AuthenticatedUser) {
    await this.access.requireManager(classId, user);
    const material = await this.material(materialId);
    if (material.class_id !== classId) throw new ForbiddenException();
    if (material.status !== 'active') throw new BadRequestException();
    if (material.page_count && dto.pageTo > material.page_count) {
      throw new AppException('E-QG-03');
    }

    // Chuẩn phải thuộc môn của chính tài liệu; UUID hợp lệ thôi chưa đủ.
    const quotas = dto.outcomeQuotas ?? [];
    if (quotas.length) {
      const count = await this.prisma.course_outcomes.count({
        where: {
          id: { in: quotas.map((quota) => quota.outcomeId) },
          course_id: material.course_classes.course_id,
          status: 'active',
        },
      });
      if (count !== quotas.length) throw new BadRequestException();
    }
    // `courseId`/`materialTopicCode` phục vụ BR-37 (MD.QLTN): ai-quiz-service tự
    // gọi lại GET /internal/courses/:courseId/outcomes để biết chuẩn nào được
    // chương này phục vụ (ưu tiên 1 — ánh xạ chương), còn lại suy từ nội dung
    // (ưu tiên 2). Core là bên DUY NHẤT biết courseId/topic của material nên
    // phải truyền xuống, ai-quiz-service không có quyền đọc CSDL Core.
    return this.forward('/sets', 'POST', {
      ...dto, materialId, createdBy: user.userId, storageKey: material.storage_key,
      courseId: material.course_classes.course_id,
      materialTopicCode: material.course_topics?.code ?? null,
    });
  }

  async list(classId: string, user: AuthenticatedUser): Promise<{ sets: QuizSet[] }> {
    await this.access.requireManager(classId, user);
    const materials = await this.prisma.course_materials.findMany({
      where: { class_id: classId }, select: { id: true, file_name: true },
    });
    // Tên tài liệu thuộc Core; không sao chép nó vào CSDL QLTN.
    const lists = await Promise.all(materials.map(async (material) => {
      const data = await this.forward<{ sets: QuizSet[] }>(`/sets?materialId=${material.id}`);
      return data.sets.map((set) => ({ ...set, materialName: material.file_name }));
    }));
    return { sets: lists.flat() };
  }

  async set(id: string, user: AuthenticatedUser): Promise<{ data: QuizSet; material: QuizMaterial }> {
    const data = await this.forward<QuizSet>(`/sets/${id}`);
    const material = await this.material(data.materialId);
    await this.access.requireManager(material.class_id, user);
    return { data, material };
  }

  async edit(id: string, suffix: string, method: string, body: EditBody, user: AuthenticatedUser) {
    const { material } = await this.set(id, user);
    if (body?.outcomeId) {
      const outcome = await this.prisma.course_outcomes.findFirst({
        where: {
          id: body.outcomeId,
          course_id: material.course_classes.course_id,
          status: 'active',
        },
      });
      if (!outcome) throw new BadRequestException();
    }
    return this.forward(`/sets/${id}${suffix}`, method, body);
  }

  async publish(id: string, dto: PublishDto, user: AuthenticatedUser) {
    const { material } = await this.set(id, user);
    // classId từ body không thể dùng để xuất bản sang lớp khác.
    if (dto.classId !== material.class_id) throw new ForbiddenException();
    const outcomes = await this.prisma.course_outcomes.findMany({
      where: { course_id: material.course_classes.course_id, status: 'active' },
      select: { id: true, code: true },
    });
    return this.forward(`/sets/${id}/publish`, 'POST', {
      ...dto, createdBy: user.userId, outcomes,
    });
  }

  async exam(id: string, user: AuthenticatedUser): Promise<QuizExam> {
    const data = await this.forward<QuizExam>(`/exams/${id}`);
    await this.access.requireManager(data.classId, user);
    return data;
  }

  async examAction(id: string, suffix: string, body: unknown, user: AuthenticatedUser) {
    await this.exam(id, user);
    return this.forward(`/exams/${id}${suffix}`, 'POST', body);
  }

  async start(classId: string, examId: string, user: AuthenticatedUser) {
    const access = await this.access.requireMember(classId, user);
    if (access.membership !== 'student') throw new ForbiddenException();
    const exam = await this.forward<QuizExam>(`/exams/${examId}`);
    if (exam.classId !== classId) throw new ForbiddenException();
    return this.forward(`/exams/${examId}/attempts`, 'POST', { studentId: user.userId });
  }

  async publishedExams(
    classId: string, user: AuthenticatedUser,
  ): Promise<{ exams: PublishedExamSummary[] }> {
    const access = await this.access.requireMember(classId, user);
    if (access.membership !== 'student') throw new ForbiddenException();

    // studentId lấy từ phiên đăng nhập: worker chỉ nối bài làm của người gọi.
    const query = new URLSearchParams({ classId, studentId: user.userId });
    return this.forward<{ exams: PublishedExamSummary[] }>(`/exams?${query}`);
  }

  /**
   * Danh sách đề đã xuất bản của lớp, kèm số liệu hoàn thành — màn giảng
   * viên theo dõi ("Đề trắc nghiệm" của `SCR-03`, nhịp bổ sung 2026-11-30).
   *
   * KHÔNG truyền `studentId` ở query — thiếu nó thì `ai-quiz-service` trả
   * tổng hợp (`completedCount`) thay vì gắn theo 1 sinh viên. Côt "chương" bị
   * bỏ có chủ đích: `quiz_exams` không giữ liên kết tới tài liệu/chương nguồn
   * sau khi xuất bản — xem backlog gửi Codex cùng ngày.
   */
  async instructorExams(
    classId: string, user: AuthenticatedUser,
  ): Promise<{ exams: InstructorExamSummary[]; totalStudents: number }> {
    await this.access.requireManager(classId, user);
    const cls = await this.prisma.course_classes.findUniqueOrThrow({
      where: { id: classId }, select: { current_enrollment: true },
    });
    const query = new URLSearchParams({ classId });
    const data = await this.forward<{ exams: InstructorExamSummary[] }>(`/exams?${query}`);
    return { exams: data.exams, totalStudents: cls.current_enrollment };
  }

  async attempt(
    id: string, suffix: string, method: string,
    body: object | undefined, user: AuthenticatedUser,
  ) {
    const attempt = await this.forward<QuizAttempt>(`/attempts/${id}`);
    if (attempt.studentId !== user.userId) throw new ForbiddenException();
    const exam = await this.forward<QuizExam>(`/exams/${attempt.examId}`);
    const access = await this.access.requireMember(exam.classId, user);
    if (access.membership !== 'student') throw new ForbiddenException();
    // studentId đến từ JWT cả khi client cố gài field khác vào body.
    const path = `/attempts/${id}${suffix}${method === 'GET' ? `?studentId=${user.userId}` : ''}`;
    return this.forward(path, method, method === 'GET' ? undefined : {
      ...body, studentId: user.userId,
    });
  }
}
