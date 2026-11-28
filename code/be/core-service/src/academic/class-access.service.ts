import { HttpStatus, Injectable } from '@nestjs/common';
import { class_status, enrollment_status, user_role } from '@prisma/client';
import { AppException } from '../common/app.exception';
import { PreconditionFailure } from '../common/precondition.exception';
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/auth.types';

/** Tư cách của một người dùng đối với một lớp học phần cụ thể. */
export type ClassMembership =
  /** Giảng viên phụ trách chính của lớp — người duy nhất được thao tác dữ liệu lớp. */
  | 'instructor'
  /** Sinh viên có ghi danh *Đang học*. */
  | 'student'
  /** Quản trị viên: không phải thành viên lớp, nhưng được xem để vận hành. */
  | 'admin'
  /** Không liên quan tới lớp. */
  | 'outsider';

export interface ClassAccess {
  membership: ClassMembership;
  classId: string;
  classCode: string;
  className: string;
  classStatus: class_status;
  /**
   * Được sửa dữ liệu của lớp hay không — `BR.TLH.01`.
   *
   * Đúng khi VÀ CHỈ KHI là giảng viên phụ trách chính VÀ lớp *Đang hoạt động*.
   * Lớp *Đã kết thúc* khóa mọi thao tác sửa nhưng vẫn cho xem (`NL.03`,
   * `BR-06` của `MD.LMSC`).
   */
  canManage: boolean;
}

/**
 * Kiểm soát quyền vào lớp học phần — `BR-07` của `MD.LMSC`, `BR.KGL.01`.
 *
 * Một chỗ duy nhất trả lời "người này là gì của lớp này". Mọi chức năng bên
 * trong `SCR-03` (kho tài liệu, chuẩn đầu ra, và sau này là đề thi, bài nộp,
 * lộ trình) đều hỏi qua đây. Để mỗi chức năng tự viết lại phép kiểm là cách
 * chắc chắn nhất để có chỗ quên kiểm.
 */
@Injectable()
export class ClassAccessService {
  constructor(private readonly prisma: PrismaService) {}

  /** Phân giải tư cách, KHÔNG chặn — dùng khi cần biết để quyết định hiển thị. */
  async resolve(classId: string, user: AuthenticatedUser): Promise<ClassAccess> {
    const cls = await this.prisma.course_classes.findUnique({
      where: { id: classId },
      select: { id: true, class_code: true, name: true, status: true, instructor_id: true },
    });
    if (!cls) throw new PreconditionFailure('Không tìm thấy lớp học phần', HttpStatus.NOT_FOUND);

    const membership = await this.membershipOf(cls.id, cls.instructor_id, user);

    return {
      membership,
      classId: cls.id,
      classCode: cls.class_code,
      className: cls.name,
      classStatus: cls.status,
      canManage: membership === 'instructor' && cls.status === class_status.active,
    };
  }

  /**
   * Phân giải VÀ chặn người ngoài — `NL.01` của `FC.LMSC.KGL`, mã `E-LM-07`.
   *
   * Dùng ở mọi điểm cuối ĐỌC dữ liệu bên trong lớp.
   */
  async requireMember(classId: string, user: AuthenticatedUser): Promise<ClassAccess> {
    const access = await this.resolve(classId, user);
    if (access.membership === 'outsider') {
      throw new AppException('E-LM-07', HttpStatus.FORBIDDEN);
    }
    return access;
  }

  /**
   * Phân giải VÀ chặn mọi người không được sửa — `NL.02`, mã `E-LM-07`.
   *
   * Gộp hai lý do từ chối vào cùng một mã có chủ đích: tài liệu cho `NL.02`
   * (không phụ trách lớp) và `NL.03` (lớp đã kết thúc) đều dẫn về *chế độ chỉ
   * xem*, và `NL.02` chỉ định `E-LM-07` cho trường hợp gọi thẳng đường dẫn thao
   * tác. Câu thông báo phân biệt hai lý do qua phần mô tả, không qua mã.
   */
  async requireManager(classId: string, user: AuthenticatedUser): Promise<ClassAccess> {
    const access = await this.resolve(classId, user);
    if (!access.canManage) {
      throw new AppException('E-LM-07', HttpStatus.FORBIDDEN);
    }
    return access;
  }

  private async membershipOf(
    classId: string,
    instructorId: string,
    user: AuthenticatedUser,
  ): Promise<ClassMembership> {
    if (user.role === user_role.instructor) {
      return user.userId === instructorId ? 'instructor' : 'outsider';
    }

    if (user.role === user_role.student) {
      // Chỉ ghi danh *Đang học* mới tính là thành viên: sinh viên đã rút khỏi
      // lớp (`withdrawn`) không còn quyền xem học liệu của lớp đó.
      const enrolled = await this.prisma.class_enrollments.findFirst({
        where: { class_id: classId, student_id: user.userId, status: enrollment_status.studying },
        select: { id: true },
      });
      return enrolled ? 'student' : 'outsider';
    }

    // Quản trị viên không phải thành viên lớp theo `BR.KGL.01`, nhưng cho XEM:
    // họ là người mở lớp và phân công giảng viên (`FC.LMSC.MLH`), nên phải kiểm
    // chứng được lớp mình vừa dựng. Quyền SỬA dữ liệu trong lớp thì không —
    // `canManage` chỉ bật cho giảng viên phụ trách.
    return 'admin';
  }
}
