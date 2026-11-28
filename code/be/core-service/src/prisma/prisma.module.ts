import { Global, Module } from '@nestjs/common';
import { AuditService } from '../common/audit.service';
import { JobQueueService } from '../common/job-queue.service';
import { ObjectStorageService } from '../common/object-storage.service';
import { SystemSettingsService } from '../common/system-settings.service';
import { PrismaService } from './prisma.service';

@Global()
@Module({
  providers: [
    PrismaService,
    AuditService,
    SystemSettingsService,
    ObjectStorageService,
    JobQueueService,
  ],
  exports: [
    PrismaService,
    AuditService,
    SystemSettingsService,
    ObjectStorageService,
    JobQueueService,
  ],
})
export class PrismaModule {}
