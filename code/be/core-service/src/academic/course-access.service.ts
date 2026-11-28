import { HttpStatus, Injectable } from '@nestjs/common';
import { class_status, user_role } from '@prisma/client';
import { AppException } from '../common/app.exception';
import { PreconditionFailure } from '../common/precondition.exception';
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/auth.types';

/**
 * Quyền sửa dữ liệu cấp MÔN HỌC GỐC — `BR.DMC.01` và `BR.CDR.01`.
 *
 * Danh mục chương (`FC.LMSC.DMC`) và chuẩn đầu ra (`FC.LMSC.CDR`) đều gắn với
 * môn học gốc, dùng chung cho mọi lớp của môn, và đều áp CÙNG MỘT luật: chỉ
 * giảng viên đang phụ trách ít nhất một lớp *Đang hoạt động* của môn được sửa;
 * mọi người khác — kể cả Quản trị viên và giảng viên từng dạy môn ở kỳ trước —
 * chỉ xem.
 *
 * Luật này hẹp hơn mọi vai trò đơn lẻ nên không diễn tả được bằng `@Roles`. Giữ
 * đúng MỘT bản cài đặt vì đây là loại luật mà một bản sao bị bỏ quên sẽ thành lỗ
 * phân quyền im lặng.
 */
@Injectable()
export class CourseAccessService {
  constructor(private readonly prisma: PrismaService) {}

  async canEdit(courseId: string, user: AuthenticatedUser): Promise<boolean> {
    if (user.role !== user_role.instructor) return false;

    // Điều kiện là lớp ĐANG HOẠT ĐỘNG, không phải "từng dạy môn này":
    // `FC.LMSC.DMC.NL.05` và `FC.LMSC.CDR.NL.05` đều quy định giảng viên chỉ
    // còn lớp *Đã kết thúc* thì chuyển sang chế độ chỉ xem.
    const teaching = await this.prisma.course_classes.findFirst({
      where: { course_id: courseId, instructor_id: user.userId, status: class_status.active },
      select: { id: true },
    });
    return teaching !== null;
  }

  /**
   * Phân giải môn học VÀ chặn người không được sửa — mã `E-LM-12`.
   *
   * Trả về mã môn để bên gọi dùng trong câu thông báo, tránh phải truy vấn lại.
   */
  async assertCanEdit(courseId: string, user: AuthenticatedUser): Promise<{ code: string }> {
    const course = await this.prisma.courses.findUnique({
      where: { id: courseId },
      select: { code: true },
    });
    if (!course) throw new PreconditionFailure('Không tìm thấy môn học', HttpStatus.NOT_FOUND);

    if (!(await this.canEdit(courseId, user))) {
      throw new AppException('E-LM-12', HttpStatus.FORBIDDEN);
    }
    return course;
  }
}
