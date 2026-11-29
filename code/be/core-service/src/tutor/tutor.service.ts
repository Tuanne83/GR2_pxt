import { ForbiddenException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import type { material_file_type } from '@prisma/client';
import type { Readable } from 'node:stream';
import { AppException } from '../common/app.exception';
import { SystemSettingsService } from '../common/system-settings.service';
import { ClassAccessService } from '../academic/class-access.service';
import { MaterialsService } from '../academic/materials.service';
import { AuthenticatedUser } from '../auth/auth.types';

/**
 * FC.TGAR.HDS — cổng vào Trợ giảng ảo từ phía Core LMS.
 *
 * Core KHÔNG giữ lượt hỏi, phiên trò chuyện hay kho tri thức: cả ba nằm trong
 * `gr2_tgar` của `ai-tutor-service` (xem `ai-tutor-rag-erd.md`). Việc của Core
 * ở đây đúng ba điều, và chỉ ba điều đó:
 *
 * 1. Xác thực người gọi (`JwtAuthGuard` ở tầng controller).
 * 2. Kiểm người đó là thành viên đang học của lớp (`BR-01` của `MD.TGAR` —
 *    Trợ giảng lớp nào chỉ phục vụ người của lớp đó).
 * 3. Kiểm lớp có bật Trợ giảng theo ba tầng cờ (`BR.CHH` — cờ toàn hệ thống,
 *    phạm vi áp dụng, cờ của lớp).
 *
 * Qua ba cửa đó thì chuyển tiếp thẳng luồng SSE. Core cố ý KHÔNG đọc, không
 * phân tích, không ghi lại nội dung luồng: làm vậy là nhân đôi phần ghi nhận
 * đã có ở `ai-tutor-service` và tạo ra nguồn sự thật thứ hai về lượt hỏi.
 */
@Injectable()
export class TutorService {
  private readonly log = new Logger(TutorService.name);

  constructor(
    private readonly access: ClassAccessService,
    private readonly settings: SystemSettingsService,
    private readonly materials: MaterialsService,
  ) {}

  private baseUrl(): string {
    return process.env.AI_TUTOR_URL ?? 'http://localhost:3101';
  }

  /**
   * Ba cửa kiểm trước khi cho hỏi.
   *
   * Chỉ **sinh viên đang học** được đặt câu hỏi: `FC.TGAR.HDS` ghi tác nhân là
   * Sinh viên, và hạn mức `50` lượt của `BR-03` tính theo sinh viên. Giảng viên
   * xem lớp của mình thì dùng tab thống kê (`FC.TGAR.TKV`), không đi qua đây.
   */
  async guard(classId: string, user: AuthenticatedUser): Promise<void> {
    const access = await this.access.requireMember(classId, user);

    if (access.membership !== 'student') {
      // Dùng lỗi tầng hệ thống `E-SYS-403` (câu chung "Bạn không có quyền thực
      // hiện chức năng này"), KHÔNG tạo mã `E-TR-06` riêng. Đây là quyết định
      // đã chốt, không phải chỗ còn thiếu: `FC.TGAR.HDS` chỉ đặc tả tác nhân
      // Sinh viên, và một câu hướng dẫn riêng cho giảng viên không đáng để
      // thêm một mã nghiệp vụ phải nuôi xuyên tài liệu — giảng viên vào tab
      // này là thao tác lạc, không phải luồng nghiệp vụ cần dẫn đường.
      //
      // `AppExceptionFilter` thay thông điệp dưới đây bằng câu chung và ghi một
      // cảnh báo; câu này vì vậy chỉ phục vụ người đọc log.
      throw new ForbiddenException(
        'Trợ giảng ảo dành cho sinh viên đang học lớp này; giảng viên dùng tab Thống kê thắc mắc.',
      );
    }

    const flags = await this.settings.effectiveAiFlagsForClass(classId);
    if (!flags.FLAG_AI_TUTOR_RAG) {
      throw new AppException('E-LM-09', HttpStatus.CONFLICT);
    }
  }

  /**
   * Mở luồng SSE từ `ai-tutor-service`.
   *
   * Trả về nguyên `Response` của `fetch` để controller nối ống sang client.
   * KHÔNG dùng `await response.text()` ở đây — gom hết nội dung rồi mới trả là
   * xoá sạch ý nghĩa của mốc "chữ đầu tiên" trong `BR-08`.
   *
   * KHÔNG đặt thời hạn chờ ở Core: `30` giây của `E-TR-05` do
   * `ai-tutor-service` áp và nó còn phải hoàn trả lượt hỏi. Cắt sớm ở đây thì
   * luồng đứt mà lượt hỏi không ai hoàn.
   */
  async openStream(body: {
    classId: string;
    studentId: string;
    question: string;
    sessionId?: string;
  }): Promise<Response> {
    const response = await fetch(`${this.baseUrl()}/qa/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
      body: JSON.stringify(body),
    });

    if (!response.ok || !response.body) {
      this.log.warn(
        `Trợ giảng ảo trả ${response.status} cho lớp ${body.classId}`,
      );
      throw new AppException('E-TR-05', HttpStatus.SERVICE_UNAVAILABLE);
    }

    return response;
  }

  /**
   * `FC.TGAR.TDP.CB.02` — mở tệp PDF gốc của một thẻ trích dẫn cho trình xem
   * đối chiếu `SCR-TR-02`.
   *
   * Dùng lại đúng `guard()` của `ask()`: một thẻ trích dẫn chỉ xuất hiện dưới
   * câu trả lời của chính sinh viên đó, nên quyền mở nó không rộng hơn quyền
   * hỏi (`BR-01`, `BR-12` của `MD.TGAR`).
   *
   * Ném `E-TR-06` (`410 Gone`) khi `MaterialsService.openForCitation()` trả
   * `null` — gộp chung hai nhánh *tài liệu đã gỡ/thay* (`NL.01`) và *tài liệu
   * không thuộc lớp này* (`NL.03`) vào một mã duy nhất. Giao diện không cần
   * phân biệt hai trường hợp đó TỪ MÁY CHỦ: nó đã tự giữ nguyên văn đoạn trích
   * dẫn (`quotedText`) từ lúc nhận sự kiện `citations`, nên chỉ cần biết
   * "không mở được bản gốc" là đủ để chuyển sang khung dự phòng `BR.TDP.02`.
   */
  async openCitationDocument(
    classId: string,
    materialId: string,
    user: AuthenticatedUser,
  ): Promise<{ stream: Readable; fileName: string; fileType: material_file_type }> {
    await this.guard(classId, user);

    const file = await this.materials.openForCitation(materialId, classId);
    if (!file) {
      throw new AppException('E-TR-06', HttpStatus.GONE);
    }
    return file;
  }

  /** Số lượt còn lại hôm nay, cho nhãn `Còn X/50 lượt` của `SCR-TR-01`. */
  async quota(classId: string, studentId: string): Promise<{ remaining: number; limit: number }> {
    const url = new URL(`${this.baseUrl()}/qa/quota`);
    url.searchParams.set('classId', classId);
    url.searchParams.set('studentId', studentId);

    const response = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!response.ok) {
      throw new AppException('E-TR-05', HttpStatus.SERVICE_UNAVAILABLE);
    }
    return (await response.json()) as { remaining: number; limit: number };
  }

  /**
   * Khôi phục hội thoại của một phiên sau khi sinh viên tải lại trang (`F5`).
   *
   * KHÔNG phải `FC.TGAR.QLP` (quản lý nhiều phiên — đã cắt khỏi phạm vi 14
   * tuần). Dùng lại đúng `guard()` của `ask()`: chỉ sinh viên đang học lớp đó
   * mới được xem lại, và `studentId` được chuyển sang `ai-tutor-service` để
   * dịch vụ đó tự kiểm phiên có đúng thuộc sinh viên này không (phòng vệ lớp
   * thứ hai — Core không giữ bảng phiên nên không tự kiểm được).
   */
  async sessionMessages(
    classId: string,
    sessionId: string,
    user: AuthenticatedUser,
  ): Promise<{ messages: unknown[] }> {
    await this.guard(classId, user);

    const url = new URL(`${this.baseUrl()}/qa/sessions/${sessionId}/messages`);
    url.searchParams.set('studentId', user.userId);

    const response = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!response.ok) {
      throw new AppException('E-TR-05', HttpStatus.SERVICE_UNAVAILABLE);
    }
    return (await response.json()) as { messages: unknown[] };
  }
}
