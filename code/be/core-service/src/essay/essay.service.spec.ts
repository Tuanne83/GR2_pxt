import { HttpStatus } from '@nestjs/common';
import { EssayService } from './essay.service';
import { AppException } from '../common/app.exception';

/**
 * Các luật mà CHỈ Core giữ được — dịch vụ chấm không có quyền đọc tài khoản, danh
 * sách ghi danh hay chuẩn đầu ra, nên nếu cổng này hụt thì không còn lớp nào chặn.
 */
describe('Essay gateway — phần Core bù vào', () => {
  const lecturer: any = { userId: 'gv', role: 'instructor' };
  let service: EssayService;
  let access: any;
  let prisma: any;
  let outcomes: any;
  let storage: any;
  let forward: jest.SpyInstance;

  beforeEach(() => {
    access = {
      requireMember: jest.fn().mockResolvedValue({ membership: 'student' }),
      requireManager: jest.fn().mockResolvedValue({ membership: 'instructor' }),
    };
    prisma = {
      class_enrollments: { findMany: jest.fn().mockResolvedValue([]) },
      user_accounts: {
        findMany: jest.fn().mockResolvedValue([]),
        findUniqueOrThrow: jest.fn().mockResolvedValue({ id: 'sv', login_code: '20200001', full_name: 'A' }),
      },
      notifications: { createMany: jest.fn().mockResolvedValue({ count: 0 }) },
    };
    outcomes = { approvedOutcomesForClass: jest.fn().mockResolvedValue([]) };
    storage = {
      put: jest.fn().mockResolvedValue(undefined),
      delete: jest.fn().mockResolvedValue(undefined),
      openStream: jest.fn().mockResolvedValue('stream'),
    };
    service = new EssayService(access, prisma, storage, outcomes);
    forward = jest.spyOn(service, 'forward');
  });

  describe('đáp án mẫu (BR-12)', () => {
    it('cắt khỏi đề bài khi người gọi là sinh viên', async () => {
      forward
        .mockResolvedValueOnce({ id: 'a', classId: 'c', status: 'published', closeAt: '' })
        .mockResolvedValueOnce({ assignment: { id: 'a', prompt: 'đề', modelAnswer: 'đáp án' } });
      const result: any = await service.getAssignment('a', lecturer);
      expect(result.assignment).not.toHaveProperty('modelAnswer');
      expect(result.assignment.prompt).toBe('đề');
    });

    it('giữ lại cho giảng viên — họ cần nó để chấm', async () => {
      access.requireMember.mockResolvedValue({ membership: 'instructor' });
      forward
        .mockResolvedValueOnce({ id: 'a', classId: 'c', status: 'published', closeAt: '' })
        .mockResolvedValueOnce({ assignment: { id: 'a', modelAnswer: 'đáp án' } });
      const result: any = await service.getAssignment('a', lecturer);
      expect(result.assignment.modelAnswer).toBe('đáp án');
    });

    it('cắt khỏi cả danh sách đề bài, không chỉ màn chi tiết', async () => {
      forward.mockResolvedValue({ assignments: [{ id: 'a', modelAnswer: 'đáp án' }] });
      const result: any = await service.listAssignments('c', lecturer);
      expect(result.assignments[0]).not.toHaveProperty('modelAnswer');
    });
  });

  describe('người chưa từng mở màn nộp', () => {
    const roster = [{ user_accounts: { id: 'sv', login_code: '20200001', full_name: 'A' } }];

    it('hiện "không nộp bài" khi bài tập đã đóng hạn', async () => {
      prisma.class_enrollments.findMany.mockResolvedValue(roster);
      forward
        .mockResolvedValueOnce({ id: 'a', classId: 'c', status: 'closed', closeAt: '' })
        .mockResolvedValueOnce({ submissions: [] });
      const result: any = await service.listSubmissions('a', lecturer);
      expect(result.submissions[0].status).toBe('no_submission');
    });

    it('vẫn là "chưa nộp" khi còn hạn', async () => {
      prisma.class_enrollments.findMany.mockResolvedValue(roster);
      forward
        .mockResolvedValueOnce({ id: 'a', classId: 'c', status: 'published', closeAt: '' })
        .mockResolvedValueOnce({ submissions: [] });
      const result: any = await service.listSubmissions('a', lecturer);
      expect(result.submissions[0].status).toBe('not_submitted');
    });
  });

  describe('chuẩn đầu ra gắn vào tiêu chí (BR-13)', () => {
    const dto: any = {
      criteria: [{ code: 'C1', description: 'x', maxScore: '10.0', outcomeId: 'clo-lạ' }],
    };

    it('chặn chuẩn không nằm trong tập đã duyệt của môn', async () => {
      forward.mockResolvedValueOnce({ id: 'a', classId: 'c', status: 'draft', closeAt: '' });
      outcomes.approvedOutcomesForClass.mockResolvedValue([
        { id: 'clo-thật', code: 'CLO1', assessmentForms: ['essay'] },
      ]);
      // Một lần gọi duy nhất: gọi lại là cạn hàng đợi mock và rơi vào nhánh khác,
      // lúc đó test vẫn đỏ/xanh nhưng không còn nói về điều nó định nói.
      const failure = service.saveRubric('a', dto, lecturer);
      await expect(failure).rejects.toBeInstanceOf(AppException);
      await expect(failure).rejects.toMatchObject({
        code: 'E-EG-01',
        status: HttpStatus.BAD_REQUEST,
      });
      expect(forward).toHaveBeenCalledTimes(1);
    });

    it('gửi kèm đúng tập chuẩn mà phép kiểm vừa dùng — một nguồn, không hai', async () => {
      const approved = [{ id: 'clo-thật', code: 'CLO1', assessmentForms: ['quiz'] }];
      outcomes.approvedOutcomesForClass.mockResolvedValue(approved);
      forward
        .mockResolvedValueOnce({ id: 'a', classId: 'c', status: 'draft', closeAt: '' })
        .mockResolvedValueOnce({ criteria: [] });
      await service.saveRubric(
        'a',
        { criteria: [{ ...dto.criteria[0], outcomeId: 'clo-thật' }] } as any,
        lecturer,
      );
      expect(forward).toHaveBeenLastCalledWith(
        '/assignments/a/rubric',
        'PUT',
        expect.objectContaining({ outcomes: approved }),
      );
    });
  });

  describe('AI gợi ý tiêu chí barem kèm chuẩn đầu ra', () => {
    it('gửi kèm code + statementVi của chuẩn đã duyệt, KHÔNG gửi id — AI không được giao UUID', async () => {
      outcomes.approvedOutcomesForClass.mockResolvedValue([
        { id: 'clo-1', code: 'CLO1', statementVi: 'Phân tích thuật toán', assessmentForms: [] },
      ]);
      forward
        .mockResolvedValueOnce({ id: 'a', classId: 'c', status: 'draft', closeAt: '' })
        .mockResolvedValueOnce({ criteria: [] });

      await service.suggestRubric('a', lecturer);

      expect(forward).toHaveBeenLastCalledWith(
        '/assignments/a/rubric/suggest',
        'POST',
        { outcomes: [{ code: 'CLO1', statementVi: 'Phân tích thuật toán' }] },
      );
    });

    it('map outcomeCode AI trả về đúng outcomeId, giữ nguyên các trường khác', async () => {
      outcomes.approvedOutcomesForClass.mockResolvedValue([
        { id: 'clo-1', code: 'CLO1', statementVi: 'x' },
      ]);
      forward
        .mockResolvedValueOnce({ id: 'a', classId: 'c', status: 'draft', closeAt: '' })
        .mockResolvedValueOnce({
          criteria: [{ code: 'C1', description: 'đ1', maxScore: '10.0', outcomeCode: 'CLO1' }],
        });

      const result = await service.suggestRubric('a', lecturer);

      expect(result.criteria).toEqual([
        { code: 'C1', description: 'đ1', maxScore: '10.0', outcomeId: 'clo-1' },
      ]);
    });

    it('outcomeCode không khớp chuẩn nào, hoặc AI không gợi ý — outcomeId là null, KHÔNG bịa', async () => {
      outcomes.approvedOutcomesForClass.mockResolvedValue([
        { id: 'clo-1', code: 'CLO1', statementVi: 'x' },
      ]);
      forward
        .mockResolvedValueOnce({ id: 'a', classId: 'c', status: 'draft', closeAt: '' })
        .mockResolvedValueOnce({
          criteria: [
            { code: 'C1', description: 'đ1', maxScore: '5.0', outcomeCode: 'CLO-khong-ton-tai' },
            { code: 'C2', description: 'đ2', maxScore: '5.0' },
          ],
        });

      const result = await service.suggestRubric('a', lecturer);

      expect(result.criteria[0].outcomeId).toBeNull();
      expect(result.criteria[1].outcomeId).toBeNull();
    });
  });

  describe('công bố điểm (FC.CBTL.CBD)', () => {
    it('ghép tên sinh viên vào danh sách bị giữ lại', async () => {
      forward
        .mockResolvedValueOnce({ id: 'a', classId: 'c', status: 'published', closeAt: '' })
        .mockResolvedValueOnce({ publishedCount: 1, heldBackCount: 1, heldBack: [{ submissionId: 's2' }] })
        .mockResolvedValueOnce({
          submissions: [
            { submissionId: 's1', studentId: 'sv1', status: 'published' },
            { submissionId: 's2', studentId: 'sv2', status: 'grading_error' },
          ],
        });
      prisma.user_accounts.findMany.mockResolvedValue([
        { id: 'sv2', login_code: '20200002', full_name: 'Trần B' },
      ]);
      const result: any = await service.publishScores('a', lecturer);
      expect(result.heldBack).toEqual([
        { submissionId: 's2', studentCode: '20200002', studentName: 'Trần B' },
      ]);
    });

    it('chỉ thông báo cho người đã thấy được điểm, không cho người bị giữ lại', async () => {
      forward
        .mockResolvedValueOnce({ id: 'a', classId: 'c', status: 'published', closeAt: '' })
        .mockResolvedValueOnce({ publishedCount: 1, heldBackCount: 1, heldBack: [] })
        .mockResolvedValueOnce({
          submissions: [
            { submissionId: 's1', studentId: 'sv1', status: 'published' },
            { submissionId: 's2', studentId: 'sv2', status: 'grading_error' },
          ],
        });
      await service.publishScores('a', lecturer);
      expect(prisma.notifications.createMany).toHaveBeenCalledTimes(1);
      const data = prisma.notifications.createMany.mock.calls[0][0].data;
      expect(data.map((row: any) => row.recipient_id)).toEqual(['sv1']);
    });
  });

  describe('sửa điểm sau công bố (AC.12)', () => {
    const dto: any = { scores: [], reason: 'sửa vì chấm sót ý thứ ba' };

    const arrange = (status: string, changedAfterPublish: boolean) => {
      forward
        .mockResolvedValueOnce({ id: 's', assignmentId: 'a', studentId: 'sv', status })
        .mockResolvedValueOnce({ id: 'a', classId: 'c', status: 'published', closeAt: '' })
        .mockResolvedValueOnce({ changedAfterPublish });
    };

    it('thông báo cho đúng sinh viên khi điểm thật sự đổi', async () => {
      arrange('published', true);
      await service.saveScores('s', dto, lecturer);
      const data = prisma.notifications.createMany.mock.calls[0][0].data;
      expect(data).toHaveLength(1);
      expect(data[0]).toMatchObject({ recipient_id: 'sv', class_id: 'c' });
    });

    it('gửi kèm classId cho dịch vụ chấm tự đối chiếu lại quyền (BR-12 hai tầng)', async () => {
      arrange('published', true);
      await service.saveScores('s', dto, lecturer);
      const [, , putBody] = forward.mock.calls[2];
      expect(putBody).toMatchObject({ classId: 'c' });
    });

    it('im lặng khi bấm lưu mà không sửa gì', async () => {
      arrange('published', false);
      await service.saveScores('s', dto, lecturer);
      expect(prisma.notifications.createMany).not.toHaveBeenCalled();
    });

    it('bắt buộc lý do với bài đã công bố, và không gọi dịch vụ chấm khi thiếu', async () => {
      forward
        .mockResolvedValueOnce({ id: 's', assignmentId: 'a', studentId: 'sv', status: 'published' })
        .mockResolvedValueOnce({ id: 'a', classId: 'c', status: 'published', closeAt: '' });
      await expect(
        service.saveScores('s', { scores: [] } as any, lecturer),
      ).rejects.toBeInstanceOf(AppException);
      expect(forward).toHaveBeenCalledTimes(2);
    });
  });

  describe('tệp minh họa đề bài (FC.CBTL.TDB.08, BR-16)', () => {
    const pdfFile: any = {
      originalname: 'de-bai.pdf',
      size: 1024,
      mimetype: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4'),
    };

    it('cắt storageKey khỏi promptAttachment ở màn chi tiết, kể cả cho giảng viên', async () => {
      access.requireMember.mockResolvedValue({ membership: 'instructor' });
      forward
        .mockResolvedValueOnce({ id: 'a', classId: 'c', status: 'published', closeAt: '' })
        .mockResolvedValueOnce({
          assignment: {
            id: 'a',
            promptAttachment: { storageKey: 'essays/a/prompt/x.pdf', fileName: 'x.pdf', sizeBytes: 10 },
          },
        });
      const result: any = await service.getAssignment('a', lecturer);
      expect(result.assignment.promptAttachment).toEqual({ fileName: 'x.pdf', sizeBytes: 10 });
    });

    it('cắt storageKey khỏi danh sách đề bài', async () => {
      forward.mockResolvedValue({
        assignments: [
          { id: 'a', promptAttachment: { storageKey: 'k', fileName: 'x.pdf', sizeBytes: 10 } },
        ],
      });
      const result: any = await service.listAssignments('c', lecturer);
      expect(result.assignments[0].promptAttachment).toEqual({ fileName: 'x.pdf', sizeBytes: 10 });
    });

    it('từ chối tệp sai định dạng bằng E-EG-04, không đụng tới kho', async () => {
      forward.mockResolvedValueOnce({ id: 'a', classId: 'c', status: 'published', closeAt: '' });
      await expect(
        service.uploadPromptAttachment('a', { ...pdfFile, originalname: 'de-bai.docx' }, lecturer),
      ).rejects.toBeInstanceOf(AppException);
      expect(storage.put).not.toHaveBeenCalled();
    });

    it('đẩy tệp mới lên kho rồi ghi, và dọn tệp CŨ sau khi ghi thành công', async () => {
      forward
        .mockResolvedValueOnce({ id: 'a', classId: 'c', status: 'published', closeAt: '' }) // manageable()
        .mockResolvedValueOnce({
          assignment: { promptAttachment: { storageKey: 'essays/a/prompt/old.pdf', fileName: 'old.pdf', sizeBytes: 5 } },
        }) // currentPromptAttachment() — tệp cũ
        .mockResolvedValueOnce({ promptAttachment: { fileName: 'de-bai.pdf', sizeBytes: 1024 } }); // PUT

      await service.uploadPromptAttachment('a', pdfFile, lecturer);

      expect(storage.put).toHaveBeenCalledTimes(1);
      expect(storage.delete).toHaveBeenCalledWith('essays/a/prompt/old.pdf');
    });

    it('ghi thất bại thì dọn tệp MỒ CÔI vừa đẩy lên, không dọn tệp cũ', async () => {
      forward
        .mockResolvedValueOnce({ id: 'a', classId: 'c', status: 'published', closeAt: '' })
        .mockResolvedValueOnce({ assignment: { promptAttachment: null } })
        .mockRejectedValueOnce(new Error('upstream down'));

      await expect(service.uploadPromptAttachment('a', pdfFile, lecturer)).rejects.toThrow();
      expect(storage.delete).toHaveBeenCalledTimes(1);
      const [deletedKey] = storage.delete.mock.calls[0];
      expect(deletedKey).toMatch(/^essays\/a\/prompt\//);
    });

    it('gỡ tệp thì gọi DELETE rồi dọn kho đúng khóa đang lưu', async () => {
      forward
        .mockResolvedValueOnce({ id: 'a', classId: 'c', status: 'published', closeAt: '' })
        .mockResolvedValueOnce({ assignment: { promptAttachment: { storageKey: 'k1', fileName: 'x.pdf', sizeBytes: 1 } } })
        .mockResolvedValueOnce({ promptAttachment: null });

      await service.removePromptAttachment('a', lecturer);

      expect(forward).toHaveBeenCalledWith(
        '/assignments/a/prompt-attachment', 'DELETE',
      );
      expect(storage.delete).toHaveBeenCalledWith('k1');
    });

    it('báo 404 khi tải tệp mà đề bài chưa đính kèm gì', async () => {
      access.requireMember.mockResolvedValue({ membership: 'student' });
      forward
        .mockResolvedValueOnce({ id: 'a', classId: 'c', status: 'published', closeAt: '' })
        .mockResolvedValueOnce({ assignment: { promptAttachment: null } });

      await expect(service.downloadPromptAttachment('a', lecturer)).rejects.toThrow();
      expect(storage.openStream).not.toHaveBeenCalled();
    });
  });

  describe('khóa kho của bài nộp (BR-16)', () => {
    const student: any = { userId: 'sv', role: 'student' };

    it('cắt storageKey khỏi bài nộp của chính sinh viên (mySubmission)', async () => {
      forward.mockResolvedValueOnce({ id: 'a', classId: 'c', status: 'published', closeAt: '' })
        .mockResolvedValueOnce({
          submission: { id: 's1', status: 'submitted', storageKey: 'essays/a/sv/x.pdf', fileName: 'x.pdf' },
        });
      const result: any = await service.mySubmission('a', student);
      expect(result.submission).not.toHaveProperty('storageKey');
      expect(result.submission.fileName).toBe('x.pdf');
    });

    it('cắt storageKey khỏi bài nộp ở màn chi tiết chấm bài', async () => {
      forward
        .mockResolvedValueOnce({ id: 's1', assignmentId: 'a', studentId: 'sv', status: 'submitted' }) // gradableSubmission → forward(/submissions/:id)
        .mockResolvedValueOnce({ id: 'a', classId: 'c', status: 'published', closeAt: '' }) // manageable()
        .mockResolvedValueOnce({
          submission: { id: 's1', status: 'submitted', storageKey: 'essays/a/sv/x.pdf', fileName: 'x.pdf' },
        });
      const result: any = await service.submissionDetail('s1', lecturer);
      expect(result.submission).not.toHaveProperty('storageKey');
      expect(result.submission.fileName).toBe('x.pdf');
    });

    it('cho chính sinh viên tải tệp bài nộp của mình', async () => {
      access.requireMember.mockResolvedValue({ membership: 'student' });
      forward
        .mockResolvedValueOnce({ id: 's1', assignmentId: 'a', studentId: 'sv', status: 'submitted' }) // forward(/submissions/:id)
        .mockResolvedValueOnce({ id: 'a', classId: 'c', status: 'published', closeAt: '' }) // asStudent()
        .mockResolvedValueOnce({ submission: { storageKey: 'essays/a/sv/x.pdf', fileName: 'x.pdf' } }); // detail

      const result = await service.downloadSubmissionFile('s1', student);

      expect(storage.openStream).toHaveBeenCalledWith('essays/a/sv/x.pdf');
      expect(result.fileName).toBe('x.pdf');
    });

    it('cho giảng viên phụ trách lớp tải tệp bài nộp của sinh viên', async () => {
      forward
        .mockResolvedValueOnce({ id: 's1', assignmentId: 'a', studentId: 'sv', status: 'submitted' })
        .mockResolvedValueOnce({ id: 'a', classId: 'c', status: 'published', closeAt: '' }) // manageable()
        .mockResolvedValueOnce({ submission: { storageKey: 'essays/a/sv/x.pdf', fileName: 'x.pdf' } });

      const result = await service.downloadSubmissionFile('s1', lecturer);

      expect(storage.openStream).toHaveBeenCalledWith('essays/a/sv/x.pdf');
    });

    it('báo 404 khi bài nộp là văn bản (không có tệp)', async () => {
      forward
        .mockResolvedValueOnce({ id: 's1', assignmentId: 'a', studentId: 'sv', status: 'submitted' })
        .mockResolvedValueOnce({ id: 'a', classId: 'c', status: 'published', closeAt: '' })
        .mockResolvedValueOnce({ submission: { contentText: 'bài làm', fileName: null } });

      await expect(service.downloadSubmissionFile('s1', lecturer)).rejects.toThrow();
      expect(storage.openStream).not.toHaveBeenCalled();
    });

    it('từ chối sinh viên khác tải tệp không phải bài của mình', async () => {
      access.requireManager.mockRejectedValue(new Error('Forbidden'));
      forward
        .mockResolvedValueOnce({ id: 's1', assignmentId: 'a', studentId: 'sv-khac', status: 'submitted' })
        .mockResolvedValueOnce({ id: 'a', classId: 'c', status: 'published', closeAt: '' });
      const otherStudent: any = { userId: 'sv', role: 'student' };

      await expect(service.downloadSubmissionFile('s1', otherStudent)).rejects.toThrow(/Forbidden/);
      expect(storage.openStream).not.toHaveBeenCalled();
    });

    it('kèm classId vào query tải tệp để dịch vụ chấm tự đối chiếu lại (BR-12 hai tầng)', async () => {
      forward
        .mockResolvedValueOnce({ id: 's1', assignmentId: 'a', studentId: 'sv', status: 'submitted' })
        .mockResolvedValueOnce({ id: 'a', classId: 'c', status: 'published', closeAt: '' })
        .mockResolvedValueOnce({ submission: { storageKey: 'k', fileName: 'x.pdf' } });

      await service.downloadSubmissionFile('s1', lecturer);

      expect(forward).toHaveBeenCalledWith('/submissions/s1/detail?classId=c');
    });
  });

  describe('kiểm quyền hai tầng gửi kèm classId cho dịch vụ chấm (BR-12)', () => {
    it('submissionDetail kèm classId vào query', async () => {
      forward
        .mockResolvedValueOnce({ id: 's1', assignmentId: 'a', studentId: 'sv', status: 'submitted' })
        .mockResolvedValueOnce({ id: 'a', classId: 'c', status: 'published', closeAt: '' })
        .mockResolvedValueOnce({ submission: { id: 's1', status: 'submitted' } });
      await service.submissionDetail('s1', lecturer);
      expect(forward).toHaveBeenCalledWith('/submissions/s1/detail?classId=c');
    });

    it('approveSubmission kèm classId vào thân yêu cầu', async () => {
      forward
        .mockResolvedValueOnce({ id: 's1', assignmentId: 'a', studentId: 'sv', status: 'pending_review' })
        .mockResolvedValueOnce({ id: 'a', classId: 'c', status: 'published', closeAt: '' })
        .mockResolvedValueOnce({ status: 'approved' });
      await service.approveSubmission('s1', lecturer);
      expect(forward).toHaveBeenCalledWith(
        '/submissions/s1/approve', 'POST', { approvedBy: 'gv', classId: 'c' },
      );
    });

    it('regradeByAi kèm classId vào thân yêu cầu', async () => {
      forward
        .mockResolvedValueOnce({ id: 's1', assignmentId: 'a', studentId: 'sv', status: 'grading_error' })
        .mockResolvedValueOnce({ id: 'a', classId: 'c', status: 'published', closeAt: '' })
        .mockResolvedValueOnce({ status: 'grading' });
      await service.regradeByAi('s1', lecturer);
      expect(forward).toHaveBeenCalledWith('/submissions/s1/regrade-ai', 'POST', { classId: 'c' });
    });

    it('publishScores kèm classId vào thân yêu cầu', async () => {
      forward
        .mockResolvedValueOnce({ id: 'a', classId: 'c', status: 'published', closeAt: '' })
        .mockResolvedValueOnce({ publishedCount: 0, heldBackCount: 0, heldBack: [] })
        .mockResolvedValueOnce({ submissions: [] });
      await service.publishScores('a', lecturer);
      expect(forward).toHaveBeenCalledWith(
        '/assignments/a/publish-scores', 'POST', { publishedBy: 'gv', classId: 'c' },
      );
    });
  });
});
