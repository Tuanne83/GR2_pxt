import { Module } from '@nestjs/common';
import { AcademicModule } from '../academic/academic.module';
import { AuthModule } from '../auth/auth.module';
import { TutorController } from './tutor.controller';
import { TutorService } from './tutor.service';

/**
 * Phân hệ TGAR — phần nằm trong Core LMS.
 *
 * Core chỉ làm cổng vào: xác thực, kiểm quyền thành viên lớp, kiểm cờ bật Trợ
 * giảng, rồi chuyển tiếp luồng sang `ai-tutor-service`. Toàn bộ kho tri thức,
 * hạn mức lượt hỏi và lịch sử hội thoại thuộc `gr2_tgar` của dịch vụ đó —
 * KHÔNG nhân bản sang `gr2_core`.
 *
 * Còn thiếu, theo `docs/_shared/sprint-roadmap2.md` Mục 5: `FC.TGAR.TDP`
 * (trích dẫn mở đúng trang PDF), `FC.TGAR.GHM` (ghim câu trả lời chuẩn),
 * `FC.TGAR.TKV` (thống kê thắc mắc cho giảng viên).
 */
@Module({
  imports: [AuthModule, AcademicModule],
  controllers: [TutorController],
  providers: [TutorService],
})
export class TutorModule {}
