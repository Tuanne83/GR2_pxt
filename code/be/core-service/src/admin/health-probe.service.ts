import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ServiceNodeDto, SystemHealthDto } from './dto/system-config.dto';

/** `NL.02`: không phản hồi trong 3 giây thì coi là mất kết nối. */
const PROBE_TIMEOUT_MS = 3000;

/** Phản hồi được nhưng chậm hơn mức này thì báo đèn vàng thay vì đèn xanh. */
const DEGRADED_ABOVE_MS = 1000;

/**
 * Chín nút được thăm dò.
 *
 * `FC.LMSC.CHH.CB.02` nói "9 nút dịch vụ thành phần" nhưng không liệt kê tên,
 * nên danh sách cụ thể là quyết định kỹ thuật. Chọn đúng những thứ mà một yêu
 * cầu nghiệp vụ thật đi qua: chính Core, bốn dịch vụ AI, CSDL, hàng đợi, kho
 * vector và kho tệp.
 *
 * Redis KHÔNG nằm trong danh sách vì phiên làm việc lưu ở CSDL (`FC.AUTH.DNH`
 * tra phiên theo từng yêu cầu) — Redis hiện chưa gánh đường chạy nghiệp vụ nào,
 * báo đèn cho nó sẽ là báo một thứ không ai dùng.
 */
interface NodeSpec {
  node: string;
  displayName: string;
  /** Rỗng với nút tự thăm dò bằng cách khác (Core, CSDL). */
  url?: string;
}

@Injectable()
export class HealthProbeService {
  private readonly log = new Logger(HealthProbeService.name);

  constructor(private readonly prisma: PrismaService) {}

  private specs(): NodeSpec[] {
    const env = process.env;
    return [
      { node: 'core-service', displayName: 'Core LMS (học vụ, xác thực)' },
      { node: 'postgres', displayName: 'CSDL PostgreSQL' },
      {
        node: 'ai-tutor-service',
        displayName: 'Dịch vụ Trợ giảng ảo (RAG)',
        url: `${env.AI_TUTOR_URL ?? 'http://localhost:3101'}/health`,
      },
      {
        node: 'ai-quiz-service',
        displayName: 'Dịch vụ Sinh đề trắc nghiệm',
        url: `${env.AI_QUIZ_URL ?? 'http://localhost:3102'}/health`,
      },
      {
        node: 'ai-grading-service',
        displayName: 'Dịch vụ Chấm tự luận',
        url: `${env.AI_GRADING_URL ?? 'http://localhost:3103'}/health`,
      },
      {
        node: 'ai-path-service',
        displayName: 'Dịch vụ Lộ trình học tập',
        url: `${env.AI_PATH_URL ?? 'http://localhost:3104'}/health`,
      },
      {
        node: 'rabbitmq',
        displayName: 'Hàng đợi thông điệp RabbitMQ',
        url: `${env.RABBITMQ_MGMT_URL ?? 'http://localhost:15672'}/api/overview`,
      },
      {
        node: 'qdrant',
        displayName: 'Kho vector Qdrant',
        url: `${env.QDRANT_URL ?? 'http://localhost:6333'}/healthz`,
      },
      {
        node: 'storage',
        displayName: 'Kho tệp SeaweedFS (S3)',
        url: `${env.S3_ENDPOINT ?? 'http://localhost:8333'}/`,
      },
    ];
  }

  /**
   * Thăm dò cả chín nút SONG SONG — `CB.02` và `TD.01`.
   *
   * Song song chứ không lần lượt: chín nút nối tiếp, mỗi nút chờ tới 3 giây, sẽ
   * làm màn quản trị treo 27 giây khi hạ tầng sập. `TD.01` yêu cầu giao diện vẫn
   * dùng được trong đúng tình huống đó.
   */
  async probe(): Promise<SystemHealthDto> {
    const specs = this.specs();
    const nodes = await Promise.all(specs.map((s) => this.probeOne(s)));

    const alive = nodes.filter((n) => n.status !== 'down' && typeof n.latencyMs === 'number');
    const avgLatencyMs = alive.length
      ? Math.round(alive.reduce((sum, n) => sum + (n.latencyMs ?? 0), 0) / alive.length)
      : null;

    const [queueDepth, vectorPoints] = await Promise.all([this.queueDepth(), this.vectorPoints()]);

    return {
      totalNodes: nodes.length,
      onlineNodes: nodes.filter((n) => n.status !== 'down').length,
      nodes,
      avgLatencyMs,
      queueDepth,
      vectorPoints,
      probedAt: new Date(),
    };
  }

  private async probeOne(spec: NodeSpec): Promise<ServiceNodeDto> {
    const started = Date.now();

    try {
      if (spec.node === 'core-service') {
        // Nút này đang chạy chính đoạn mã trả lời yêu cầu, nên nó sống là điều
        // hiển nhiên. Báo 0 ms thay vì tự gọi HTTP vào chính mình.
        return { node: spec.node, displayName: spec.displayName, status: 'up', latencyMs: 0, detail: null };
      }

      if (spec.node === 'postgres') {
        await this.prisma.$queryRaw`SELECT 1`;
        return this.verdict(spec, Date.now() - started);
      }

      // Mọi mã HTTP đều tính là CÓ phản hồi: kho tệp S3 trả 403 cho yêu cầu
      // không chữ ký, và đó vẫn là bằng chứng tiến trình đang sống. Chỉ khi
      // không nối được hoặc quá hạn mới là mất kết nối.
      await fetch(spec.url!, {
        signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
        headers: spec.node === 'rabbitmq' ? { Authorization: this.rabbitAuth() } : undefined,
      });
      return this.verdict(spec, Date.now() - started);
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'không rõ nguyên nhân';
      this.log.warn(`Nút ${spec.node} không phản hồi: ${detail}`);
      return { node: spec.node, displayName: spec.displayName, status: 'down', latencyMs: null, detail };
    }
  }

  private verdict(spec: NodeSpec, latencyMs: number): ServiceNodeDto {
    return {
      node: spec.node,
      displayName: spec.displayName,
      status: latencyMs > DEGRADED_ABOVE_MS ? 'degraded' : 'up',
      latencyMs,
      detail: latencyMs > DEGRADED_ABOVE_MS ? 'Độ trễ cao' : null,
    };
  }

  private rabbitAuth(): string {
    const user = process.env.RABBITMQ_USER ?? 'gr2';
    const pass = process.env.RABBITMQ_PASS ?? 'gr2';
    return `Basic ${Buffer.from(`${user}:${pass}`).toString('base64')}`;
  }

  /**
   * Tổng số thông điệp đang chờ trong mọi hàng đợi.
   *
   * Trả `null` khi không đọc được, KHÔNG trả `0`: thẻ chỉ số hiện số 0 trong khi
   * thật ra không biết sẽ làm Quản trị viên tin là hàng đợi rỗng.
   */
  private async queueDepth(): Promise<number | null> {
    try {
      const base = process.env.RABBITMQ_MGMT_URL ?? 'http://localhost:15672';
      const res = await fetch(`${base}/api/queues`, {
        signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
        headers: { Authorization: this.rabbitAuth() },
      });
      if (!res.ok) return null;
      const queues = (await res.json()) as Array<{ messages?: number }>;
      return queues.reduce((sum, q) => sum + (q.messages ?? 0), 0);
    } catch {
      return null;
    }
  }

  /** Tổng số điểm vector trong mọi bộ sưu tập của kho tri thức. */
  private async vectorPoints(): Promise<number | null> {
    try {
      const base = process.env.QDRANT_URL ?? 'http://localhost:6333';
      const listRes = await fetch(`${base}/collections`, {
        signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
      });
      if (!listRes.ok) return null;
      const list = (await listRes.json()) as {
        result?: { collections?: Array<{ name: string }> };
      };
      const names = list.result?.collections?.map((c) => c.name) ?? [];
      if (names.length === 0) return 0;

      const counts = await Promise.all(
        names.map(async (name) => {
          const res = await fetch(`${base}/collections/${encodeURIComponent(name)}`, {
            signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
          });
          if (!res.ok) return 0;
          const body = (await res.json()) as { result?: { points_count?: number } };
          return body.result?.points_count ?? 0;
        }),
      );
      return counts.reduce((a, b) => a + b, 0);
    } catch {
      return null;
    }
  }
}
