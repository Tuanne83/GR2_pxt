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
import { SyllabusExtractionController } from './syllabus-extraction.controller';
import { SyllabusExtractionService } from './syllabus-extraction.service';
import { SyllabusController } from './syllabus.controller';
import { SyllabusService } from './syllabus.service';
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
 * - `FC.LMSC.CDR` — chuẩn đầu ra môn học, cả phần nhập tay LẪN phần AI bóc
 *   tách đề cương (`SyllabusExtractionController` — điểm cuối nội bộ nhận
 *   kết quả từ `ai-quiz-service`, hàng đợi `lmsc.syllabus.extract`)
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
    SyllabusExtractionController,
    SyllabusController,
  ],
  providers: [
    CatalogService,
    ClassesService,
    TopicsService,
    MaterialsService,
    WorkspaceService,
    OutcomesService,
    SyllabusExtractionService,
    SyllabusService,
    ClassAccessService,
    CourseAccessService,
  ],
  // `TutorModule` cần `ClassAccessService` để kiểm "người này là gì của lớp
  // này" (`BR-01` của `MD.TGAR`). Để nó tự viết lại phép kiểm là cách chắc
  // chắn nhất để có chỗ quên kiểm — xem chú thích của chính service đó.
  //
  // `TutorModule` cũng cần `MaterialsService.openForCitation()` để mở PDF cho
  // `FC.TGAR.TDP` — xem chú thích của chính phương thức đó về việc vì sao mã
  // lỗi `E-TR-06` không đặt ở đây.
  //
  // `EssayModule` cần `SyllabusExtractionService.approvedOutcomesForClass()` —
  // `FC.CBTL.TDB` gắn chuẩn đầu ra vào tiêu chí barem. Dùng lại chỗ đã có thay vì
  // tự truy vấn `course_outcomes`: phép lọc "đang hiệu lực VÀ đề cương đã duyệt"
  // chỉ sống một nơi, nên đường ghi barem thấy đúng tập chuẩn mà tuyến nội bộ
  // `internal/classes/:classId/outcomes` trả cho dịch vụ chấm lúc đọc lại.
  exports: [ClassAccessService, MaterialsService, SyllabusExtractionService],
})
export class AcademicModule {}
