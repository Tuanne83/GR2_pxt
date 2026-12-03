import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import * as amqp from 'amqplib';
import { randomUUID } from 'node:crypto';

/**
 * Tên hàng đợi — phải khớp từng ký tự với phía Python.
 *
 * Bên nhận khai cùng chuỗi này trong `ai-tutor-service/main.py`. Gõ lệch một ký
 * tự thì thông điệp vào một hàng đợi không ai đọc, và lỗi ấy KHÔNG lộ ra: Core
 * báo "đã đẩy việc" thành công, còn tài liệu thì mãi không được lập chỉ mục.
 */
export const QUEUES = {
  /** `FC.TGAR.KTT.CB.05` — bóc tách và lập chỉ mục một tài liệu PDF. */
  TGAR_INDEX: 'tgar.index',
  /** `FC.TGAR.KTT.TD.01`, `TD.02` — thu hồi chỉ mục khi gỡ hoặc thay tài liệu. */
  TGAR_REVOKE: 'tgar.revoke',
  /** `FC.LMSC.CDR.CB.04` — bóc tách chuẩn đầu ra từ đề cương bằng AI. Tên khớp
   *  với `QUEUE_BOC_TACH_DE_CUONG` ở `be/ai-quiz-service/main.py`. */
  LMSC_SYLLABUS_EXTRACT: 'lmsc.syllabus.extract',
} as const;

export type QueueName = (typeof QUEUES)[keyof typeof QUEUES];

/** Việc lập chỉ mục một tài liệu — `FC.TGAR.KTT.CB.06`. */
export interface IndexJob {
  materialId: string;
  classId: string;
  courseId: string;
  /** Khóa tệp trong kho S3; bên nhận tự tải tệp về để bóc tách. */
  storageKey: string;
  fileName: string;
  title: string;
  versionNo: number;
  /**
   * Bản bị thay thế, có khi đây là phiên bản mới (`TD.02`).
   *
   * Bên nhận dùng nó để **hoán đổi nguyên tử**: chỉ thu hồi chỉ mục bản cũ SAU
   * KHI bản mới lập xong, để sinh viên không có khoảng thời gian nào hỏi mà kho
   * tri thức trống.
   */
  replacesMaterialId?: string;
}

export interface RevokeJob {
  materialId: string;
  /** `removed` khi giảng viên gỡ tài liệu; `replaced` khi có phiên bản mới. */
  reason: 'removed' | 'replaced';
}

/** `FC.LMSC.CDR.CB.04` — việc bóc tách chuẩn đầu ra từ 1 đề cương. */
export interface SyllabusExtractJob {
  syllabusId: string;
  /** Khóa tệp trong kho S3; bên nhận tự tải tệp về để bóc tách. */
  storageKey: string;
}

/**
 * Đẩy việc nền sang bốn dịch vụ AI qua RabbitMQ.
 *
 * Ba quyết định định hình lớp này:
 *
 * 1. **Nối muộn, và nối hỏng KHÔNG làm Core chết.** `BR.KGL.02` buộc sự cố của
 *    một thành phần không được làm sập hệ thống. RabbitMQ sập thì đăng nhập,
 *    danh mục học vụ và kho tài liệu vẫn phải dùng được — chỉ việc lập chỉ mục
 *    là không chạy, và `FC.TGAR.KTT.TD.04` đã có nút *Thử lại* cho đúng cảnh đó.
 *
 * 2. **Hàng đợi bền, thông điệp bền.** Giảng viên tải tệp lên rồi đi làm việc
 *    khác; RabbitMQ khởi động lại mà mất việc thì tài liệu nằm im mãi không được
 *    lập chỉ mục, và không ai biết để bấm thử lại.
 *
 * 3. **Kênh có báo nhận (`ConfirmChannel`).** `sendToQueue` thường trả `true`
 *    ngay khi ghi xong vào bộ đệm của thư viện, chưa phải khi máy chủ đã nhận.
 *    Core cần biết thật nên mới chờ báo nhận — nói "đã đẩy việc" mà việc chưa
 *    tới đâu là loại sai tệ nhất ở đây.
 */
@Injectable()
export class JobQueueService implements OnModuleDestroy {
  private readonly log = new Logger(JobQueueService.name);
  private connection: amqp.ChannelModel | null = null;
  private channel: amqp.ConfirmChannel | null = null;
  /** Chống mở nhiều kết nối khi nhiều yêu cầu cùng đẩy việc lúc chưa nối. */
  private connecting: Promise<amqp.ConfirmChannel> | null = null;

  async onModuleDestroy(): Promise<void> {
    try {
      await this.channel?.close();
      await this.connection?.close();
    } catch {
      // Đang tắt dịch vụ thì lỗi khi dọn kết nối không còn ý nghĩa gì.
    }
  }

  /**
   * Đẩy một việc vào hàng đợi. Trả `true` khi máy chủ đã báo nhận.
   *
   * KHÔNG ném lỗi: bên gọi là luồng nghiệp vụ đã ghi dữ liệu xong (tài liệu đã
   * nằm trong kho), nên một lỗi hàng đợi không được phép làm đổ việc đã làm.
   * Trả `false` để bên gọi ghi nhận là "chưa đẩy được" và hiện nút thử lại.
   */
  async publish(queue: QueueName, job: IndexJob | RevokeJob | SyllabusExtractJob): Promise<boolean> {
    const jobId = randomUUID();
    // Nhãn tra cứu trong log — IndexJob/RevokeJob khai `materialId`, SyllabusExtractJob khai `syllabusId`.
    const subject = 'materialId' in job ? `tài liệu ${job.materialId}` : `đề cương ${job.syllabusId}`;

    try {
      const channel = await this.ensureChannel(queue);
      channel.sendToQueue(
        queue,
        Buffer.from(JSON.stringify({ jobId, ...job })),
        { persistent: true, contentType: 'application/json', messageId: jobId },
      );
      await channel.waitForConfirms();

      this.log.log(`Đã đẩy việc ${queue} (${jobId}) cho ${subject}`);
      return true;
    } catch (error) {
      // Kết nối coi như hỏng: dọn đi để lần sau nối lại từ đầu thay vì dùng
      // tiếp một kênh đã chết.
      this.connection = null;
      this.channel = null;
      this.connecting = null;

      this.log.warn(
        `KHÔNG đẩy được việc ${queue} cho ${subject}: ` +
          `${error instanceof Error ? error.message : error}`,
      );
      return false;
    }
  }

  private async ensureChannel(queue: QueueName): Promise<amqp.ConfirmChannel> {
    if (this.channel) return this.channel;
    if (this.connecting) return this.connecting;

    this.connecting = (async () => {
      const url = process.env.RABBITMQ_URL ?? 'amqp://gr2:gr2@localhost:5672';
      const connection = await amqp.connect(url);
      const channel = await connection.createConfirmChannel();

      // Khai hàng đợi ở cả hai phía: bên nào chạy trước thì bên đó tạo. Không
      // khai thì thông điệp đẩy vào hàng đợi chưa tồn tại sẽ bị bỏ lặng lẽ.
      for (const name of Object.values(QUEUES)) {
        await channel.assertQueue(name, { durable: true });
      }

      connection.on('error', (err) => this.log.warn(`Kết nối hàng đợi lỗi: ${err.message}`));
      connection.on('close', () => {
        this.connection = null;
        this.channel = null;
        this.connecting = null;
      });

      this.connection = connection;
      this.channel = channel;
      this.log.log(`Đã nối hàng đợi, khai ${Object.keys(QUEUES).length} hàng đợi bền`);
      return channel;
    })();

    try {
      return await this.connecting;
    } catch (error) {
      this.connecting = null;
      throw error;
    }
  }
}
