import type { material_status } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ObjectStorageService } from '../common/object-storage.service';
import { IncomingFile, MaterialsService } from './materials.service';

/**
 * Hợp đồng bồi hoàn tệp khi ghi CSDL thất bại.
 *
 * Tệp được đẩy lên kho TRƯỚC khi ghi bản ghi (có chủ đích — xem chú thích của
 * `putThenWrite`). Nếu phần ghi đổ mà không dọn tệp thì mỗi lần như vậy để lại
 * tới 50 MB rác không ai trỏ tới.
 *
 * Kiểm ở tầng đơn vị vì không có cách nào bắt một giao dịch CSDL thất bại qua
 * HTTP: mã định danh tệp là UUID mới nên không trùng được, và không điểm cuối
 * nào làm việc ghi nhật ký kiểm toán lỗi theo ý muốn.
 *
 * Phép thử thứ hai là phần dễ làm sai nhất: khi việc DỌN cũng thất bại, lỗi báo
 * ra cho người dùng phải vẫn là lỗi GỐC, không phải lỗi của việc dọn dẹp.
 */
describe('MaterialsService — bồi hoàn tệp mồ côi', () => {
  const file: IncomingFile = {
    originalname: 'giao-trinh.pdf',
    mimetype: 'application/pdf',
    size: 1024,
    buffer: Buffer.from('noi dung gia lap'),
  };

  /** Gọi phần nội bộ `putThenWrite` — thứ đang được kiểm chính là nó. */
  const putThenWrite = (
    service: MaterialsService,
    key: string,
    write: () => Promise<unknown>,
  ): Promise<unknown> =>
    (
      service as unknown as {
        putThenWrite: (k: string, f: IncomingFile, w: () => Promise<unknown>) => Promise<unknown>;
      }
    ).putThenWrite(key, file, write);

  function dungService(storage: Partial<ObjectStorageService>) {
    // Chỉ `storage` tham gia đường chạy này; các phụ thuộc khác không được gọi
    // tới nên truyền rỗng thay vì dựng bản giả cho tất cả.
    return new MaterialsService(
      undefined as never,
      undefined as never,
      undefined as never,
      storage as ObjectStorageService,
      undefined as never,
      undefined as never,
    );
  }

  it('ghi CSDL thành công thì KHÔNG xóa tệp vừa đẩy lên', async () => {
    const put = jest.fn().mockResolvedValue(undefined);
    const xoa = jest.fn().mockResolvedValue(undefined);
    const service = dungService({ put, delete: xoa });

    await expect(putThenWrite(service, 'materials/a/b/c.pdf', async () => 'xong')).resolves.toBe(
      'xong',
    );

    expect(put).toHaveBeenCalledTimes(1);
    expect(xoa).not.toHaveBeenCalled();
  });

  it('ghi CSDL thất bại thì xóa đúng tệp vừa đẩy lên và ném lại lỗi gốc', async () => {
    const put = jest.fn().mockResolvedValue(undefined);
    const xoa = jest.fn().mockResolvedValue(undefined);
    const service = dungService({ put, delete: xoa });
    const loiGoc = new Error('mất kết nối CSDL giữa giao dịch');

    await expect(
      putThenWrite(service, 'materials/a/b/c.pdf', async () => {
        throw loiGoc;
      }),
    ).rejects.toBe(loiGoc);

    expect(xoa).toHaveBeenCalledWith('materials/a/b/c.pdf');
  });

  it('dọn tệp cũng thất bại thì vẫn ném lỗi GỐC, không phải lỗi dọn dẹp', async () => {
    const put = jest.fn().mockResolvedValue(undefined);
    const xoa = jest.fn().mockRejectedValue(new Error('kho tệp cũng đang sập'));
    const service = dungService({ put, delete: xoa });
    const loiGoc = new Error('mất kết nối CSDL giữa giao dịch');

    await expect(
      putThenWrite(service, 'materials/a/b/c.pdf', async () => {
        throw loiGoc;
      }),
    ).rejects.toBe(loiGoc);
  });

  it('đẩy tệp lên thất bại thì KHÔNG chạy phần ghi CSDL', async () => {
    const put = jest.fn().mockRejectedValue(new Error('kho tệp không phản hồi'));
    const xoa = jest.fn().mockResolvedValue(undefined);
    const write = jest.fn();
    const service = dungService({ put, delete: xoa });

    await expect(putThenWrite(service, 'materials/a/b/c.pdf', write)).rejects.toThrow(
      'kho tệp không phản hồi',
    );

    // Chưa có tệp nào lên kho nên không có gì phải dọn, và tuyệt đối không được
    // tạo bản ghi trỏ tới một tệp không tồn tại.
    expect(write).not.toHaveBeenCalled();
    expect(xoa).not.toHaveBeenCalled();
  });
});

/**
 * `MaterialsService.openForCitation` — nguồn mở tệp PDF gốc cho `FC.TGAR.TDP`
 * (gọi qua `TutorService.openCitationDocument`, route `GET
 * /tutor/classes/:classId/materials/:materialId/view`).
 *
 * Gộp hai lý do "không mở được" (tài liệu đã gỡ/thay bản mới — `NL.01`, và tài
 * liệu không thuộc lớp của thẻ trích dẫn — `NL.03`) vào cùng một kết quả `null`
 * có chủ đích (xem chú thích `TutorService.openCitationDocument`), nên test ở
 * đây chỉ cần xác nhận ĐÚNG những trường hợp nào trả `null` — không phân biệt
 * lý do ở tầng này.
 */
describe('MaterialsService — mở tệp gốc cho thẻ trích dẫn (FC.TGAR.TDP)', () => {
  function dungService(prismaOverride: Partial<PrismaService['course_materials']>) {
    const prisma = { course_materials: prismaOverride } as unknown as PrismaService;
    return new MaterialsService(
      prisma,
      undefined as never,
      undefined as never,
      {} as ObjectStorageService,
      undefined as never,
      undefined as never,
    );
  }

  const row = (status: material_status, classId: string) => ({
    class_id: classId,
    storage_key: 'materials/lop-1/tai-lieu.pdf',
    file_name: 'GiaoTrinh_Mang.pdf',
    file_type: 'pdf',
    status,
  });

  it('tài liệu Đang dùng và đúng lớp -> mở được, khóa storageKey không trả ra ngoài', async () => {
    const openStream = jest.fn().mockResolvedValue('luong-doc-gia-lap');
    const findUnique = jest.fn().mockResolvedValue(row('active', 'lop-1'));
    const service = dungService({ findUnique } as never);
    (service as unknown as { storage: ObjectStorageService }).storage = {
      openStream,
    } as unknown as ObjectStorageService;

    const result = await service.openForCitation('mat-1', 'lop-1');

    expect(result).toEqual({
      stream: 'luong-doc-gia-lap',
      fileName: 'GiaoTrinh_Mang.pdf',
      fileType: 'pdf',
    });
    expect(openStream).toHaveBeenCalledWith('materials/lop-1/tai-lieu.pdf');
    expect(result).not.toHaveProperty('storageKey');
  });

  it('tài liệu không tồn tại (đã bị xóa cứng hoặc id sai) -> null (NL.01/NL.03 gộp)', async () => {
    const findUnique = jest.fn().mockResolvedValue(null);
    const service = dungService({ findUnique } as never);

    await expect(service.openForCitation('mat-khong-ton-tai', 'lop-1')).resolves.toBeNull();
  });

  it('tài liệu thuộc LỚP KHÁC thẻ trích dẫn -> null, KHÔNG mở nhầm tài liệu lớp khác (NL.03)', async () => {
    const findUnique = jest.fn().mockResolvedValue(row('active', 'lop-khac'));
    const service = dungService({ findUnique } as never);

    await expect(service.openForCitation('mat-1', 'lop-1')).resolves.toBeNull();
  });

  it('tài liệu đã bị giảng viên GỠ (status=removed) -> null (NL.01, BR-06)', async () => {
    const findUnique = jest.fn().mockResolvedValue(row('removed', 'lop-1'));
    const service = dungService({ findUnique } as never);

    await expect(service.openForCitation('mat-1', 'lop-1')).resolves.toBeNull();
  });

  it('tài liệu đã bị THAY bằng phiên bản mới (status=replaced) -> null (NL.01, BR-06)', async () => {
    const findUnique = jest.fn().mockResolvedValue(row('replaced', 'lop-1'));
    const service = dungService({ findUnique } as never);

    await expect(service.openForCitation('mat-1', 'lop-1')).resolves.toBeNull();
  });
});
