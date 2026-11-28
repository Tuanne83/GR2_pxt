import { HttpStatus, Injectable } from '@nestjs/common';
import { Prisma, catalog_status, class_status, user_role } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { AUDIT_ACTIONS, AUDIT_ENTITIES } from '../common/audit-actions';
import { AuditService } from '../common/audit.service';
import { AppException } from '../common/app.exception';
import { PreconditionFailure } from '../common/precondition.exception';
import { PrismaService } from '../prisma/prisma.service';
import { CourseAccessService } from './course-access.service';
import { AuthenticatedUser } from '../auth/auth.types';
import {
  CreateTopicDto,
  ReorderTopicsDto,
  TOPICS_PER_COURSE_MAX,
  TopicDto,
  TopicListDto,
  TopicResultDto,
  UpdateTopicDto,
} from './dto/topics.dto';

const TOPIC_INCLUDE = {
  user_accounts: { select: { login_code: true } },
  _count: { select: { course_materials: true, topic_outcomes: true } },
} as const;

/**
 * FC.LMSC.DMC — danh mục chương môn học.
 *
 * Khác hai chức năng kia của `LMSC`: tác nhân là **Giảng viên**, không phải
 * Quản trị viên. Danh mục gắn với **Môn học gốc** nên mọi lớp của cùng một môn
 * dùng chung; quyền sửa thuộc giảng viên đang phụ trách ít nhất một lớp *Đang
 * hoạt động* của môn đó (`BR.DMC.01`). Quản trị viên, sinh viên và giảng viên
 * khác chỉ xem — đây là điều tài liệu quy định rõ, không phải sơ suất.
 *
 * Danh mục chương là nhãn phân loại dùng chung cho ba phân hệ AI (câu hỏi trắc
 * nghiệm, chặng lộ trình, thống kê câu hỏi Trợ giảng), nên chương đã được dùng
 * chỉ được **ẩn**, không được xóa (`BR.DMC.03`) — xóa đi là làm mất nhãn của dữ
 * liệu cũ.
 */
@Injectable()
export class TopicsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly courses: CourseAccessService,
  ) {}

  /**
   * Danh mục chương của một môn — `CB.02`.
   *
   * Trả cả chương đang ẩn (giao diện làm mờ) và cờ `canEdit`, để màn hình biết
   * có hiện nút thao tác hay không mà không phải tự suy ra quyền.
   */
  async list(courseId: string, user: AuthenticatedUser): Promise<TopicListDto> {
    const course = await this.prisma.courses.findUnique({
      where: { id: courseId },
      select: { code: true },
    });
    if (!course) throw new PreconditionFailure('Không tìm thấy môn học', HttpStatus.NOT_FOUND);

    const [rows, canEdit] = await Promise.all([
      this.prisma.course_topics.findMany({
        where: { course_id: courseId },
        orderBy: { order_no: 'asc' },
        include: TOPIC_INCLUDE,
      }),
      this.courses.canEdit(courseId, user),
    ]);

    return {
      canEdit,
      courseCode: course.code,
      atCapacity: rows.length >= TOPICS_PER_COURSE_MAX,
      topics: rows.map(toDto),
    };
  }

  /** Thêm chương — `CB.03` đến `CB.06`. */
  async create(
    courseId: string,
    dto: CreateTopicDto,
    user: AuthenticatedUser,
  ): Promise<TopicResultDto> {
    const course = await this.courses.assertCanEdit(courseId, user);

    const existing = await this.prisma.course_topics.findMany({
      where: { course_id: courseId },
      select: { code: true, order_no: true },
    });

    // NL.03: trần 50 chương tính CẢ chương đã ẩn (`BR.DMC.02`). Tài liệu chưa
    // cấp mã lỗi cho nhánh này — nó mô tả việc làm mờ nút Thêm ở giao diện —
    // nên trả mã hệ thống kèm cảnh báo trong log thay vì chiếm dụng `E-LM-11`
    // (câu chữ của mã đó chỉ nói về độ dài mã và tên chương).
    if (existing.length >= TOPICS_PER_COURSE_MAX) {
      throw new PreconditionFailure(
        `Môn học đã đạt tối đa ${TOPICS_PER_COURSE_MAX} chương. Vui lòng gộp hoặc xóa chương không dùng.`,
      );
    }

    this.assertCodeFreeInCourse(existing, dto.code);

    const id = randomUUID();
    const orderNo = existing.reduce((max, t) => Math.max(max, t.order_no), 0) + 1;

    const row = await this.writeUnique(() =>
      this.prisma.$transaction(async (tx) => {
        const created = await tx.course_topics.create({
          data: {
            id,
            course_id: courseId,
            code: dto.code,
            name: dto.name,
            order_no: orderNo,
            created_by: user.userId,
            status: catalog_status.active,
          },
          include: TOPIC_INCLUDE,
        });

        await this.audit.record(
          {
            action: AUDIT_ACTIONS.TOPIC_CREATE,
            targetEntity: AUDIT_ENTITIES.COURSE_TOPIC,
            targetId: id,
            actorId: user.userId,
            details: { mon_hoc: course.code, code: dto.code, name: dto.name, thu_tu: orderNo },
          },
          tx,
        );

        return created;
      }),
    );

    return {
      message: `Đã thêm chương ${dto.code} vào danh mục môn ${course.code}.`,
      topic: toDto(row),
    };
  }

  /** Sửa mã hoặc tên chương — `TD.01`. Không xét trần số chương. */
  async update(topicId: string, dto: UpdateTopicDto, user: AuthenticatedUser): Promise<TopicDto> {
    const before = await this.findTopic(topicId);
    const course = await this.courses.assertCanEdit(before.course_id, user);

    if (dto.code === undefined && dto.name === undefined) {
      throw new PreconditionFailure('Không có thông tin nào được gửi lên để cập nhật');
    }

    if (dto.code && dto.code !== before.code) {
      const siblings = await this.prisma.course_topics.findMany({
        where: { course_id: before.course_id, id: { not: topicId } },
        select: { code: true },
      });
      this.assertCodeFreeInCourse(siblings, dto.code);
    }

    const row = await this.writeUnique(() =>
      this.prisma.$transaction(async (tx) => {
        const updated = await tx.course_topics.update({
          where: { id: topicId },
          data: {
            ...(dto.code ? { code: dto.code } : {}),
            ...(dto.name ? { name: dto.name } : {}),
          },
          include: TOPIC_INCLUDE,
        });

        await this.audit.record(
          {
            action: AUDIT_ACTIONS.TOPIC_UPDATE,
            targetEntity: AUDIT_ENTITIES.COURSE_TOPIC,
            targetId: topicId,
            actorId: user.userId,
            details: {
              mon_hoc: course.code,
              truoc: { code: before.code, name: before.name },
              sau: { code: updated.code, name: updated.name },
            },
          },
          tx,
        );

        return updated;
      }),
    );

    return toDto(row);
  }

  /**
   * Sắp xếp lại thứ tự — `TD.02`.
   *
   * Nhận TOÀN BỘ danh sách theo thứ tự mới và ghi lại trong một giao dịch. Đối
   * chiếu danh sách gửi lên với tập chương thật của môn: thiếu hoặc thừa một mã
   * là từ chối cả lượt, vì ghi một phần sẽ để lại thứ tự lẫn lộn.
   */
  async reorder(
    courseId: string,
    dto: ReorderTopicsDto,
    user: AuthenticatedUser,
  ): Promise<TopicListDto> {
    const course = await this.courses.assertCanEdit(courseId, user);

    const actual = await this.prisma.course_topics.findMany({
      where: { course_id: courseId },
      select: { id: true },
    });
    const actualIds = new Set(actual.map((t) => t.id));
    const sentIds = new Set(dto.topicIds);

    if (
      sentIds.size !== dto.topicIds.length ||
      sentIds.size !== actualIds.size ||
      dto.topicIds.some((id) => !actualIds.has(id))
    ) {
      throw new PreconditionFailure(
        'Danh sách thứ tự phải gồm đúng một lần mỗi chương của môn học này',
      );
    }

    await this.prisma.$transaction(async (tx) => {
      for (const [index, id] of dto.topicIds.entries()) {
        await tx.course_topics.update({ where: { id }, data: { order_no: index + 1 } });
      }

      await this.audit.record(
        {
          action: AUDIT_ACTIONS.TOPIC_REORDER,
          targetEntity: AUDIT_ENTITIES.COURSE_TOPIC,
          targetId: courseId,
          actorId: user.userId,
          details: { mon_hoc: course.code, so_chuong: dto.topicIds.length },
        },
        tx,
      );
    });

    return this.list(courseId, user);
  }

  /**
   * Ẩn hoặc hiện lại một chương — `TD.03`.
   *
   * Chương ẩn không còn chọn được khi tạo câu hỏi, sinh lộ trình hay gắn tài
   * liệu mới; dữ liệu cũ đã gắn chương vẫn giữ nguyên nhãn (`BR.DMC.03`).
   */
  async setVisibility(
    topicId: string,
    hidden: boolean,
    user: AuthenticatedUser,
  ): Promise<TopicDto> {
    const before = await this.findTopic(topicId);
    const course = await this.courses.assertCanEdit(before.course_id, user);

    const target = hidden ? catalog_status.hidden : catalog_status.active;
    if (before.status === target) {
      throw new PreconditionFailure(
        hidden ? 'Chương đã ở trạng thái Đã ẩn' : 'Chương đang được dùng, không cần hiện lại',
      );
    }

    const row = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.course_topics.update({
        where: { id: topicId },
        data: { status: target },
        include: TOPIC_INCLUDE,
      });

      await this.audit.record(
        {
          action: AUDIT_ACTIONS.TOPIC_VISIBILITY,
          targetEntity: AUDIT_ENTITIES.COURSE_TOPIC,
          targetId: topicId,
          actorId: user.userId,
          details: {
            mon_hoc: course.code,
            code: before.code,
            status_truoc: before.status,
            status_sau: target,
          },
        },
        tx,
      );

      return updated;
    });

    return toDto(row);
  }

  /**
   * Xóa chương chưa được dùng — `TD.04`, chặn theo `NL.04` / `E-LM-03`.
   *
   * Xóa xong thì **dồn lại thứ tự** các chương phía sau, để danh mục không có
   * khoảng trống số.
   *
   * Phép kiểm tham chiếu chỉ thấy được CSDL của Core: học liệu và liên kết chuẩn
   * đầu ra. Câu hỏi trắc nghiệm, chặng lộ trình và câu hỏi Trợ giảng nằm ở ba
   * CSDL khác — hiện an toàn vì chúng còn rỗng, nhưng khi ba phân hệ đó có dữ
   * liệu thì phải hỏi chúng trước khi cho xóa. Ghi rõ để không ai tưởng phép
   * kiểm này đã phủ đủ.
   */
  async remove(topicId: string, user: AuthenticatedUser): Promise<void> {
    const topic = await this.findTopic(topicId);
    const course = await this.courses.assertCanEdit(topic.course_id, user);

    const references = topic._count.course_materials + topic._count.topic_outcomes;
    if (references > 0) {
      throw new AppException('E-LM-03', HttpStatus.CONFLICT);
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.course_topics.delete({ where: { id: topicId } });

      // Dồn thứ tự: mọi chương phía sau lùi lên một bậc.
      await tx.course_topics.updateMany({
        where: { course_id: topic.course_id, order_no: { gt: topic.order_no } },
        data: { order_no: { decrement: 1 } },
      });

      await this.audit.record(
        {
          action: AUDIT_ACTIONS.TOPIC_DELETE,
          targetEntity: AUDIT_ENTITIES.COURSE_TOPIC,
          targetId: topicId,
          actorId: user.userId,
          details: { mon_hoc: course.code, code: topic.code, name: topic.name },
        },
        tx,
      );
    });
  }

  /**
   * NL.01 / E-LM-12 — chỉ Giảng viên đang phụ trách ít nhất một lớp *Đang hoạt
   * động* của môn mới được sửa danh mục.
   *
   * `BR.DMC.01` nói rõ Quản trị viên cũng CHỈ XEM. Nghe lạ nhưng đúng chủ đích:
   * danh mục chương là nội dung chuyên môn của người dạy, không phải dữ liệu
   * hành chính.
   */


  /** NL.02 / E-LM-11 — mã chương duy nhất trong phạm vi MỘT môn. */
  private assertCodeFreeInCourse(siblings: { code: string }[], code: string): void {
    const taken = siblings.some((t) => t.code.toLowerCase() === code.toLowerCase());
    if (taken) throw new AppException('E-LM-11', HttpStatus.CONFLICT, 'code');
  }

  private async findTopic(topicId: string) {
    const topic = await this.prisma.course_topics.findUnique({
      where: { id: topicId },
      include: TOPIC_INCLUDE,
    });
    if (!topic) throw new PreconditionFailure('Không tìm thấy chương', HttpStatus.NOT_FOUND);
    return topic;
  }

  /** Ràng buộc `uq_topic_course_code` là chốt chặn cuối khi hai giảng viên ghi cùng lúc. */
  private async writeUnique<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new AppException('E-LM-11', HttpStatus.CONFLICT, 'code');
      }
      throw error;
    }
  }
}

type TopicRow = {
  id: string;
  code: string;
  name: string;
  order_no: number;
  status: catalog_status;
  user_accounts: { login_code: string };
  _count: { course_materials: number; topic_outcomes: number };
};

function toDto(row: TopicRow): TopicDto {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    orderNo: row.order_no,
    status: row.status,
    createdByCode: row.user_accounts.login_code,
    referenceCount: row._count.course_materials + row._count.topic_outcomes,
  };
}
