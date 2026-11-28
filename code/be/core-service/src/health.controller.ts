import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import { Response } from 'express';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from './auth/decorators/public.decorator';
import { PrismaService } from './prisma/prisma.service';

/**
 * Báo dịch vụ có dùng được không.
 *
 * Docker Compose dựa vào điểm cuối này để biết `core-service` đã sẵn sàng
 * chưa, và bốn dịch vụ AI cũng mở điểm cuối cùng tên (xem `ai-core`). Giữ
 * CÙNG hình dạng phản hồi ở cả sáu dịch vụ để sau này gom về một màn giám sát
 * chỉ cần gọi sáu địa chỉ giống nhau.
 *
 * `@Public()` vì nó phải trả lời được KHI hệ đang hỏng — bắt đăng nhập thì lúc
 * cần nhất lại không gọi được.
 */
@ApiTags('Hệ thống')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Trạng thái dịch vụ và các phụ thuộc' })
  async check(@Res({ passthrough: true }) res: Response) {
    const database = await this.pingDatabase();

    // Trả 503 khi hỏng, giống bốn dịch vụ AI: Docker và công cụ giám sát đọc
    // mã HTTP chứ không đọc chữ trong thân phản hồi.
    res.status(database ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE);

    return {
      service: 'core-service',
      status: database ? 'ok' : 'degraded',
      checks: { database },
    };
  }

  private async pingDatabase(): Promise<boolean> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  }
}
