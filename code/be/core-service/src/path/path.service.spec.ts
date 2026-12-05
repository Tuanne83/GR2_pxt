import { ForbiddenException, HttpException, HttpStatus } from '@nestjs/common';
import { ClassAccess } from '../academic/class-access.service';
import { MaterialsService } from '../academic/materials.service';
import { AuthenticatedUser } from '../auth/auth.types';
import { PrismaService } from '../prisma/prisma.service';
import { PathService } from './path.service';

/**
 * `PathService` — ba cửa kiểm, cổng điều kiện `SCR-LP-01`, và công thức tính
 * khả thi `G` (`BR.TMT.02`).
 *
 * Mock `global.fetch` cho các cuộc gọi sang `ai-path-service`/`ai-quiz-service`
 * — không có cách nào dựng hai dịch vụ thật ở tầng đơn vị, và bản chất của
 * `PathService` ở Core là điều phối, không phải logic nghiệp vụ sâu (logic đó
 * thuộc `ai-path-service`).
 */
describe('PathService', () => {
  const user: AuthenticatedUser = {
    userId: 'sv-1',
    sessionId: 'session-1',
    role: 'student',
    scope: 'full',
  } as AuthenticatedUser;

  const access = (membership: ClassAccess['membership']): ClassAccess =>
    ({
      membership,
      classId: 'lop-1',
      classCode: 'IT3010',
      className: 'Mạng máy tính',
      classStatus: 'active',
    }) as ClassAccess;

  const enrollmentRow = (credits = 3) => ({
    id: 'ghi-danh-1',
    status: 'studying',
    course_classes: { semester_id: 'ky-1', courses: { credits } },
  });

  function dungService(opts: {
    requireMember?: jest.Mock;
    flags?: Record<string, boolean>;
    findUniqueEnrollment?: jest.Mock;
    totalTopics?: number;
    materialCount?: jest.Mock;
  }) {
    const requireMember = opts.requireMember ?? jest.fn().mockResolvedValue(access('student'));
    const settings = {
      effectiveAiFlagsForClass: jest
        .fn()
        .mockResolvedValue(opts.flags ?? { FLAG_AI_LEARNING_PATH: true }),
    };
    // `count()` (dùng ở `eligibility()`) và `findMany()` (dùng ở `topics()` của
    // `create()`) phải khớp nhau — cùng một bảng thật. Dựng từ MỘT con số duy
    // nhất `totalTopics` để hai nhánh không lệch, đúng cách thật của Postgres.
    const totalTopics = opts.totalTopics ?? 8;
    const topicRows = Array.from({ length: totalTopics }, (_, i) => ({
      id: `topic-${i}`,
      name: `Chương ${i + 1}`,
    }));
    const prisma = {
      class_enrollments: {
        findUnique: opts.findUniqueEnrollment ?? jest.fn().mockResolvedValue(enrollmentRow()),
      },
      course_topics: {
        count: jest.fn().mockResolvedValue(totalTopics),
        findMany: jest.fn().mockResolvedValue(topicRows),
      },
      course_materials: {
        count: opts.materialCount ?? jest.fn().mockResolvedValue(5),
        findMany: jest.fn().mockResolvedValue([]),
      },
    };
    const service = new PathService(
      { requireMember } as never,
      settings as never,
      {} as MaterialsService,
      prisma as unknown as PrismaService,
    );
    return { service, requireMember, settings, prisma };
  }

  describe('guard()', () => {
    it('sinh viên đang học lớp đã bật Lộ trình -> trả về ngữ cảnh ghi danh', async () => {
      const { service } = dungService({});

      const ctx = await service.guard('lop-1', user);

      expect(ctx).toEqual({
        enrollmentId: 'ghi-danh-1',
        studentId: 'sv-1',
        classId: 'lop-1',
        semesterId: 'ky-1',
        credits: 3,
      });
    });

    it('không phải sinh viên của lớp -> 403, KHÔNG gọi tới cờ AI', async () => {
      const requireMember = jest.fn().mockResolvedValue(access('instructor'));
      const { service, settings } = dungService({ requireMember });

      await expect(service.guard('lop-1', user)).rejects.toBeInstanceOf(ForbiddenException);
      expect(settings.effectiveAiFlagsForClass).not.toHaveBeenCalled();
    });

    it('là sinh viên nhưng lớp CHƯA bật Lộ trình -> E-LM-09 (409)', async () => {
      const { service } = dungService({ flags: { FLAG_AI_LEARNING_PATH: false } });

      await expect(service.guard('lop-1', user)).rejects.toMatchObject({
        code: 'E-LM-09',
        status: HttpStatus.CONFLICT,
      });
    });
  });

  describe('eligibility() — cổng điều kiện SCR-LP-01', () => {
    const fetchMock = jest.fn();
    beforeEach(() => {
      fetchMock.mockReset();
      (global as unknown as { fetch: jest.Mock }).fetch = fetchMock;
    });

    function okResponse(body: unknown) {
      return { ok: true, json: async () => body };
    }

    it('chưa làm bài trắc nghiệm nào -> E-LP-01, ĐỨNG TRƯỚC mọi lý do khác', async () => {
      fetchMock.mockResolvedValue(
        okResponse({ attemptCount: 0, averageScore: null, wrongByTopic: [] }),
      );
      const { service } = dungService({ totalTopics: 0 });
      const ctx = await service.guard('lop-1', user);

      const result = await service.eligibility(ctx);

      expect(result.blockedReason).toBe('E-LP-01');
      expect(result.eligible).toBe(false);
    });

    it('đã làm bài nhưng môn chưa khai chương nào -> NO_TOPIC', async () => {
      fetchMock.mockResolvedValue(
        okResponse({ attemptCount: 2, averageScore: 7, wrongByTopic: [] }),
      );
      const { service } = dungService({ totalTopics: 0 });
      const ctx = await service.guard('lop-1', user);

      const result = await service.eligibility(ctx);

      expect(result.blockedReason).toBe('NO_TOPIC');
    });

    it('có chương nhưng lớp chưa có học liệu Đang dùng nào -> NO_MATERIAL', async () => {
      fetchMock.mockResolvedValue(
        okResponse({ attemptCount: 2, averageScore: 7, wrongByTopic: [] }),
      );
      const { service } = dungService({ materialCount: jest.fn().mockResolvedValue(0) });
      const ctx = await service.guard('lop-1', user);

      const result = await service.eligibility(ctx);

      expect(result.blockedReason).toBe('NO_MATERIAL');
    });

    it('hết 3/3 lượt khởi tạo trong kỳ -> E-LP-03', async () => {
      fetchMock.mockImplementation((url: URL) =>
        url.pathname.includes('/paths/state')
          ? Promise.resolve(okResponse({ hasActivePath: true, runningJobId: null, usedQuota: 3 }))
          : Promise.resolve(
              okResponse({ attemptCount: 2, averageScore: 7, wrongByTopic: [] }),
            ),
      );
      const { service } = dungService({});
      const ctx = await service.guard('lop-1', user);

      const result = await service.eligibility(ctx);

      expect(result.blockedReason).toBe('E-LP-03');
    });

    it('đủ điều kiện -> eligible true, không có blockedReason', async () => {
      fetchMock.mockImplementation((url: URL) =>
        url.pathname.includes('/paths/state')
          ? Promise.resolve(okResponse({ hasActivePath: false, runningJobId: null, usedQuota: 1 }))
          : Promise.resolve(
              okResponse({
                attemptCount: 3,
                averageScore: 6.4,
                wrongByTopic: [{ topicId: 't1', wrongCount: 7, totalCount: 10 }],
              }),
            ),
      );
      const { service } = dungService({});
      const ctx = await service.guard('lop-1', user);

      const result = await service.eligibility(ctx);

      expect(result.eligible).toBe(true);
      expect(result.blockedReason).toBeNull();
      expect(result.weakTopicCount).toBe(1);
    });
  });

  describe('công thức khả thi G (BR.TMT.02) — qua create()', () => {
    const fetchMock = jest.fn();
    beforeEach(() => {
      fetchMock.mockReset();
      (global as unknown as { fetch: jest.Mock }).fetch = fetchMock;
    });

    function mockUpstream(opts: { usedQuota?: number; weakTopics: number; totalTopics: number }) {
      fetchMock.mockImplementation((url: URL) => {
        if (url.pathname.includes('/paths/state')) {
          return Promise.resolve({
            ok: true,
            json: async () => ({ hasActivePath: false, runningJobId: null, usedQuota: opts.usedQuota ?? 0 }),
          });
        }
        if (url.pathname.includes('/quiz/diagnostics')) {
          const wrongByTopic = Array.from({ length: opts.weakTopics }, (_, i) => ({
            topicId: `topic-${i}`,
            wrongCount: 1,
            totalCount: 1,
          }));
          return Promise.resolve({
            ok: true,
            json: async () => ({ attemptCount: 3, averageScore: 6, wrongByTopic }),
          });
        }
        // POST /paths — không được chạm tới trong ca LP_INFEASIBLE
        return Promise.resolve({ ok: true, json: async () => ({ jobId: 'job-1', status: 'queued' }) });
      });
    }

    it('3 tín chỉ, 8 chương, sai 3 chương, chọn 4 tuần × 6h/tuần -> LP_INFEASIBLE kèm G=9', async () => {
      mockUpstream({ weakTopics: 3, totalTopics: 8 });
      const { service } = dungService({ totalTopics: 8 });
      const ctx = await service.guard('lop-1', user);

      // credits=3 -> tổng giờ kỳ = 3*2*15 = 90; ôn bù = 90*3/8 = 33.75;
      // G = CEIL(33.75/4) = 9
      await expect(
        service.create(ctx, {
          targetScore: 8.5,
          durationWeeks: 4,
          hoursPerWeek: 6,
          acknowledgedInfeasible: false,
        }),
      ).rejects.toMatchObject({
        status: HttpStatus.CONFLICT,
        response: { code: 'LP_INFEASIBLE', recommendedHoursPerWeek: 9 },
      });
    });

    it('cùng tham số nhưng quỹ giờ đủ (9h/tuần) -> KHÔNG bị chặn, gửi sang dịch vụ AI', async () => {
      mockUpstream({ weakTopics: 3, totalTopics: 8 });
      const { service } = dungService({ totalTopics: 8 });
      const ctx = await service.guard('lop-1', user);

      const result = await service.create(ctx, {
        targetScore: 8.5,
        durationWeeks: 4,
        hoursPerWeek: 9,
        acknowledgedInfeasible: false,
      });

      expect(result).toEqual({ jobId: 'job-1', status: 'queued' });
    });

    it('quỹ giờ thấp nhưng đã acknowledgedInfeasible -> KHÔNG bị chặn lại', async () => {
      mockUpstream({ weakTopics: 3, totalTopics: 8 });
      const { service } = dungService({ totalTopics: 8 });
      const ctx = await service.guard('lop-1', user);

      const result = await service.create(ctx, {
        targetScore: 8.5,
        durationWeeks: 4,
        hoursPerWeek: 6,
        acknowledgedInfeasible: true,
      });

      expect(result).toEqual({ jobId: 'job-1', status: 'queued' });
    });

    it('không có chương nào làm sai -> vẫn tính tối thiểu trên ít nhất 1 chương, không chia cho 0', async () => {
      mockUpstream({ weakTopics: 0, totalTopics: 8 });
      const { service } = dungService({ totalTopics: 8 });
      const ctx = await service.guard('lop-1', user);

      // tổng giờ kỳ = 90; ôn bù (tối thiểu 1 chương) = 90*1/8 = 11.25;
      // 1 tuần × 1h = 1h < 11.25h -> vẫn bị chặn, G = CEIL(11.25/1) = 12
      await expect(
        service.create(ctx, {
          targetScore: 8.5,
          durationWeeks: 1,
          hoursPerWeek: 1,
          acknowledgedInfeasible: false,
        }),
      ).rejects.toMatchObject({
        response: { code: 'LP_INFEASIBLE', recommendedHoursPerWeek: 12 },
      });
    });

    it('create() tự xét lại cổng điều kiện, không tin eligibility() đã gọi trước', async () => {
      fetchMock.mockImplementation((url: URL) =>
        url.pathname.includes('/quiz/diagnostics')
          ? Promise.resolve({
              ok: true,
              json: async () => ({ attemptCount: 0, averageScore: null, wrongByTopic: [] }),
            })
          : Promise.resolve({ ok: true, json: async () => ({ hasActivePath: false, runningJobId: null, usedQuota: 0 }) }),
      );
      const { service } = dungService({});
      const ctx = await service.guard('lop-1', user);

      await expect(
        service.create(ctx, { targetScore: 8, durationWeeks: 4, hoursPerWeek: 6 }),
      ).rejects.toMatchObject({ code: 'E-LP-01' });
    });
  });
});
