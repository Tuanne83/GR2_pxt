import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

/**
 * Kết nối tới CSDL `gr2_core`.
 *
 * Tên model và cột là snake_case số nhiều, lấy nguyên từ CSDL thật
 * (`prisma db pull`) — đúng quy ước ở CONVENTIONS.md Mục 5. Không đổi sang
 * dạng khác để tránh lệch giữa mã nguồn, file `.sql` và ERD nghiệp vụ.
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
