import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { CatalogController } from './catalog.controller';
import { CatalogService } from './catalog.service';
import { ClassAccessService } from './class-access.service';
import { CourseAccessService } from './course-access.service';
import { ClassesController } from './classes.controller';
import { ClassesService } from './classes.service';
import { MaterialsController } from './materials.controller';
import { MaterialsService } from './materials.service';
import { OutcomesController } from './outcomes.controller';
import { OutcomesService } from './outcomes.service';
import { TopicsController } from './topics.controller';
import { WorkspaceController } from './workspace.controller';
import { WorkspaceService } from './workspace.service';
import { TopicsService } from './topics.service';

/**
 * Phân hệ LMSC — xương sống học vụ.
 *
 * Hiện có sáu chức năng:
 *
 * - `FC.LMSC.DMH` — danh mục Khoa/Viện, Học kỳ, Môn học gốc
 * - `FC.LMSC.MLH` — mở lớp học phần và phân công giảng viên
 * - `FC.LMSC.DMC` — danh mục chương môn học
 * - `FC.LMSC.TLH` — kho tài liệu học phần
 * - `FC.LMSC.KGL` — Dashboard `SCR-02` và Không gian lớp học `SCR-03`
 * - `FC.LMSC.CDR` — chuẩn đầu ra môn học, **phần nhập tay**
 *
 * Còn thiếu, theo `docs/_shared/sprint-roadmap2.md` Mục 5: phần tải đề cương lên
 * và bóc tách chuẩn đầu ra bằng AI của `CDR` (cần `ai-core`, chạy ở nhịp sau).
 */
@Module({
  imports: [AuthModule, NotificationsModule],
  controllers: [
    CatalogController,
    ClassesController,
    TopicsController,
    MaterialsController,
    WorkspaceController,
    OutcomesController,
  ],
  providers: [
    CatalogService,
    ClassesService,
    TopicsService,
    MaterialsService,
    WorkspaceService,
    OutcomesService,
    ClassAccessService,
    CourseAccessService,
  ],
  // `TutorModule` cần `ClassAccessService` để kiểm "người này là gì của lớp
  // này" (`BR-01` của `MD.TGAR`). Để nó tự viết lại phép kiểm là cách chắc
  // chắn nhất để có chỗ quên kiểm — xem chú thích của chính service đó.
  exports: [ClassAccessService],
})
export class AcademicModule {}
