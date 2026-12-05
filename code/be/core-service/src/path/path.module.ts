import { Module } from '@nestjs/common';
import { AcademicModule } from '../academic/academic.module';
import { AuthModule } from '../auth/auth.module';
import { PathController } from './path.controller';
import { PathService } from './path.service';

/**
 * Phân hệ LTHT — phần nằm trong Core LMS.
 *
 * Core là cổng vào và là nơi GOM dữ liệu đầu vào: chương của học phần, học
 * liệu *Đang dùng* của lớp (cả hai ở `gr2_core`) và dữ liệu chẩn đoán bài trắc
 * nghiệm (gọi `ai-quiz-service`, dữ liệu ở `gr2_qltn`), rồi gửi một lượt sang
 * `ai-path-service`. Dịch vụ đó KHÔNG gọi chéo CSDL nào — đúng ranh giới một
 * CSDL cho một dịch vụ.
 *
 * Phạm vi đã cắt theo `sprint-roadmap2.md` Mục 4.6: giữ `TMT`, `TDT`, `HTG`;
 * cắt `KCN`, `DGK`, `TCB`, `TLL`, `GSL`. Vì vậy ở đây KHÔNG có tuyến làm bài
 * kiểm chứng, tái cân bằng, tạo lại lộ trình hay bảng tiến độ cho giảng viên.
 */
@Module({
  imports: [AuthModule, AcademicModule],
  controllers: [PathController],
  providers: [PathService],
})
export class PathModule {}
