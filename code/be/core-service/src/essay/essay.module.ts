import { Module } from '@nestjs/common';
import { AcademicModule } from '../academic/academic.module';
import { AuthModule } from '../auth/auth.module';
import { EssayController } from './essay.controller';
import { EssaySubmissionController } from './essay-submission.controller';
import { EssayService } from './essay.service';

/**
 * Phân hệ Chấm bài tự luận theo barem (`MD.CBTL`) — phần cổng vào ở Core.
 *
 * `AcademicModule` cho `ClassAccessService` — "người này là gì của lớp này". Kho tệp bài
 * nộp (`ObjectStorageService`) và `PrismaService` đến từ `PrismaModule`, vốn là `@Global`.
 * Dữ liệu nghiệp vụ không nằm ở Core mà ở `ai-grading-service` (`gr2_cbtl`).
 */
@Module({
  imports: [AcademicModule, AuthModule],
  controllers: [EssayController, EssaySubmissionController],
  providers: [EssayService],
})
export class EssayModule {}
