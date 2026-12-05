import { HttpException, HttpStatus } from '@nestjs/common';
import { AppExceptionFilter } from './app-exception.filter';

/**
 * `AppExceptionFilter` — chuẩn hóa thân lỗi, và KHÔNG được nuốt mã giao thức
 * (`protocol-codes.ts`).
 *
 * Sự cố thật đã bắt được 2026-12-06: filter coi `LP_INFEASIBLE`/`LP_JOB_RUNNING`/
 * `NO_TOPIC`/`NO_MATERIAL` là "lỗi nghiệp vụ quên gắn mã" rồi THAY TOÀN BỘ
 * thân bằng `E-SYS-409` chung — xóa sạch `recommendedHoursPerWeek`/`jobId` mà
 * `PathGoalScreen` của FE cần để hiện đúng hộp cảnh báo/đồng bộ màn chờ. Lỗi
 * này không lộ ra ở tầng `PathService` (nó ném đúng payload) — chỉ lộ sau khi
 * đi qua filter toàn cục, nên phải kiểm ở đúng tầng này.
 */
describe('AppExceptionFilter', () => {
  function run(exc: unknown) {
    const filter = new AppExceptionFilter();
    const captured: { status?: number; body?: unknown } = {};
    const res = {
      status(s: number) {
        captured.status = s;
        return this;
      },
      json(b: unknown) {
        captured.body = b;
        return this;
      },
    };
    const host = { switchToHttp: () => ({ getResponse: () => res }) } as never;
    filter.catch(exc, host);
    return captured;
  }

  it('mã đã đăng ký (E-LP-03) -> giữ đúng code, cắt field thừa khi field=undefined', () => {
    const out = run(new HttpException({ code: 'E-LP-03', message: 'hết hạn mức' }, HttpStatus.CONFLICT));
    expect(out).toEqual({ status: 409, body: { code: 'E-LP-03', message: 'hết hạn mức' } });
  });

  it('mã giao thức LP_INFEASIBLE -> giữ NGUYÊN VẸN recommendedHoursPerWeek', () => {
    const out = run(
      new HttpException({ code: 'LP_INFEASIBLE', recommendedHoursPerWeek: 9 }, HttpStatus.CONFLICT),
    );
    expect(out).toEqual({ status: 409, body: { code: 'LP_INFEASIBLE', recommendedHoursPerWeek: 9 } });
  });

  it('mã giao thức LP_JOB_RUNNING -> giữ NGUYÊN VẸN jobId', () => {
    const out = run(
      new HttpException({ code: 'LP_JOB_RUNNING', jobId: 'job-abc' }, HttpStatus.CONFLICT),
    );
    expect(out).toEqual({ status: 409, body: { code: 'LP_JOB_RUNNING', jobId: 'job-abc' } });
  });

  it('mã giao thức NO_TOPIC -> giữ đúng mã, KHÔNG bị thay bằng E-SYS-409', () => {
    const out = run(new HttpException({ code: 'NO_TOPIC' }, HttpStatus.CONFLICT));
    expect(out.body).toEqual({ code: 'NO_TOPIC' });
  });

  it('mã giao thức NO_MATERIAL -> giữ đúng mã', () => {
    const out = run(new HttpException({ code: 'NO_MATERIAL' }, HttpStatus.CONFLICT));
    expect(out.body).toEqual({ code: 'NO_MATERIAL' });
  });

  it('mã HOÀN TOÀN lạ (chưa gắn mã đặc tả) -> vẫn bị thay bằng E-SYS-{status} như cũ', () => {
    const out = run(new HttpException({ code: 'SOME_RANDOM_CODE' }, HttpStatus.CONFLICT));
    expect(out).toEqual({
      status: 409,
      body: { code: 'E-SYS-409', message: 'Trạng thái hiện tại của dữ liệu không cho phép thực hiện thao tác này.' },
    });
  });

  it('lỗi ngoài dự kiến (không phải HttpException) -> 500 chung, không lộ chi tiết', () => {
    const out = run(new Error('bí mật nội bộ'));
    expect(out.status).toBe(500);
    expect(JSON.stringify(out.body)).not.toContain('bí mật nội bộ');
  });
});
