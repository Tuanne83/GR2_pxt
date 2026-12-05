import { HttpStatus } from '@nestjs/common';
import { ClassAccess } from '../academic/class-access.service';
import { MaterialsService } from '../academic/materials.service';
import { AuthenticatedUser } from '../auth/auth.types';
import { TutorService } from './tutor.service';

/**
 * `TutorService.guard` — ba cửa kiểm trước khi cho hỏi (`FC.TGAR.HDS`), và
 * `openCitationDocument` — nguồn mở tệp PDF gốc cho trình xem đối chiếu
 * `SCR-TR-02` (`FC.TGAR.TDP`).
 *
 * Chưa có test nào cho file này trước khi thêm bộ này, dù route
 * `GET /tutor/classes/:classId/materials/:materialId/view` đã lên production —
 * đây là khoảng trống kiểm thử thật, không phải phần việc còn phải code.
 */
describe('TutorService — ba cửa kiểm (guard) và mở tệp gốc cho trích dẫn (FC.TGAR.TDP)', () => {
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

  function dungService(opts: {
    requireMember: jest.Mock;
    flags?: Record<string, boolean>;
    openForCitation?: jest.Mock;
  }) {
    const settings = {
      effectiveAiFlagsForClass: jest
        .fn()
        .mockResolvedValue(opts.flags ?? { FLAG_AI_TUTOR_RAG: true }),
    };
    const materials = { openForCitation: opts.openForCitation ?? jest.fn() };
    const service = new TutorService(
      { requireMember: opts.requireMember } as never,
      settings as never,
      materials as unknown as MaterialsService,
    );
    return { service, settings, materials };
  }

  describe('guard()', () => {
    it('sinh viên đang học lớp đã bật Trợ giảng -> qua, không ném lỗi', async () => {
      const requireMember = jest.fn().mockResolvedValue(access('student'));
      const { service } = dungService({ requireMember });

      await expect(service.guard('lop-1', user)).resolves.toBeUndefined();
      expect(requireMember).toHaveBeenCalledWith('lop-1', user);
    });

    it('không phải sinh viên của lớp (giảng viên/outsider) -> 403, KHÔNG gọi tới cờ AI', async () => {
      const requireMember = jest.fn().mockResolvedValue(access('instructor'));
      const { service, settings } = dungService({ requireMember });

      await expect(service.guard('lop-1', user)).rejects.toMatchObject({
        status: HttpStatus.FORBIDDEN,
      });
      expect(settings.effectiveAiFlagsForClass).not.toHaveBeenCalled();
    });

    it('là sinh viên nhưng lớp CHƯA bật Trợ giảng -> E-LM-09 (409)', async () => {
      const requireMember = jest.fn().mockResolvedValue(access('student'));
      const { service } = dungService({ requireMember, flags: { FLAG_AI_TUTOR_RAG: false } });

      await expect(service.guard('lop-1', user)).rejects.toMatchObject({
        code: 'E-LM-09',
        status: HttpStatus.CONFLICT,
      });
    });
  });

  describe('openCitationDocument() — FC.TGAR.TDP.CB.02', () => {
    it('qua được guard và tài liệu mở được -> trả nguyên kết quả của MaterialsService', async () => {
      const requireMember = jest.fn().mockResolvedValue(access('student'));
      const openForCitation = jest.fn().mockResolvedValue({
        stream: 'luong-doc-gia-lap',
        fileName: 'GiaoTrinh_Mang.pdf',
        fileType: 'pdf',
      });
      const { service } = dungService({ requireMember, openForCitation });

      const result = await service.openCitationDocument('lop-1', 'mat-1', user);

      expect(result).toEqual({
        stream: 'luong-doc-gia-lap',
        fileName: 'GiaoTrinh_Mang.pdf',
        fileType: 'pdf',
      });
      expect(openForCitation).toHaveBeenCalledWith('mat-1', 'lop-1');
    });

    it('MaterialsService.openForCitation trả null (tài liệu đã gỡ/thay, hoặc khác lớp) -> E-TR-06 (410)', async () => {
      const requireMember = jest.fn().mockResolvedValue(access('student'));
      const openForCitation = jest.fn().mockResolvedValue(null);
      const { service } = dungService({ requireMember, openForCitation });

      await expect(service.openCitationDocument('lop-1', 'mat-1', user)).rejects.toMatchObject({
        code: 'E-TR-06',
        status: HttpStatus.GONE,
      });
    });

    it('không phải sinh viên của lớp -> 403 ngay ở guard, KHÔNG gọi tới MaterialsService', async () => {
      const requireMember = jest.fn().mockResolvedValue(access('instructor'));
      const openForCitation = jest.fn();
      const { service } = dungService({ requireMember, openForCitation });

      await expect(service.openCitationDocument('lop-1', 'mat-1', user)).rejects.toMatchObject({
        status: HttpStatus.FORBIDDEN,
      });
      expect(openForCitation).not.toHaveBeenCalled();
    });

    it('lớp đã bị tắt cờ Trợ giảng sau khi sinh viên đã có thẻ trích dẫn cũ -> E-LM-09, không lộ tệp', async () => {
      const requireMember = jest.fn().mockResolvedValue(access('student'));
      const openForCitation = jest.fn();
      const { service } = dungService({
        requireMember,
        flags: { FLAG_AI_TUTOR_RAG: false },
        openForCitation,
      });

      await expect(service.openCitationDocument('lop-1', 'mat-1', user)).rejects.toMatchObject({
        code: 'E-LM-09',
      });
      expect(openForCitation).not.toHaveBeenCalled();
    });
  });
});
