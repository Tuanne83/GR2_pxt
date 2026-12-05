import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { catalog_status, syllabus_status } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  ApprovedOutcomeDto,
  SubmitExtractionResultDto,
  SubmitExtractionResultResult,
} from './dto/syllabus-extraction.dto';

/**
 * `FC.LMSC.CDR.CB.05`-`CB.08` — phần ghi kết quả AI bóc tách đề cương, gọi từ
 * `ai-quiz-service` (hàng đợi `lmsc.syllabus.extract`) qua điểm cuối nội bộ.
 *
 * Nguyên tắc nền, đúng `BR.CDR.02` ("AI đề xuất — Giảng viên quyết"): ghi
 * THẲNG vào bốn bảng chính thức (`course_outcomes`, `topic_outcomes`,
 * `assessment_components`, `outcome_assessments`) — KHÔNG cần bảng nháp
 * riêng, vì ba bảng đầu đã có sẵn `syllabus_id` nullable từ trước (bảng thứ
 * tư nối qua `component_id`/`outcome_id`, tự động kế thừa tính "chưa hiệu
 * lực" từ hai bảng đó). Một dòng được coi là "có hiệu lực" khi
 * `syllabus_id IS NULL` (nhập tay) HOẶC trỏ tới một `course_syllabi` đang ở
 * trạng thái `approved`.
 */
@Injectable()
export class SyllabusExtractionService {
  constructor(private readonly prisma: PrismaService) {}

  async submitExtractionResult(
    syllabusId: string,
    dto: SubmitExtractionResultDto,
  ): Promise<SubmitExtractionResultResult> {
    const syllabus = await this.prisma.course_syllabi.findUnique({
      where: { id: syllabusId },
      select: { id: true, course_id: true, uploaded_by: true, status: true },
    });
    if (!syllabus) {
      throw new NotFoundException(`Không tìm thấy đề cương ${syllabusId}`);
    }

    // Phòng gửi trùng (worker không retry POST, nhưng phản hồi có thể mất
    // trên mạng rồi bên gọi khác — vd job chạy lại — gửi lại). Chỉ nhận ghi
    // khi đang ĐÚNG lúc xử lý; mọi trạng thái khác đều từ chối rõ ràng thay
    // vì âm thầm tạo thêm một bộ outcome/topic/assessment trùng lặp.
    if (syllabus.status === syllabus_status.pending_review || syllabus.status === syllabus_status.approved) {
      throw new ConflictException({
        code: 'ALREADY_PROCESSED',
        syllabusId,
        currentStatus: syllabus.status,
        message:
          'Đề cương này đã nhận kết quả bóc tách trước đó. Coi lần gửi này là trùng — ' +
          'KHÔNG retry, không phải lỗi cần xử lý lại.',
      });
    }
    if (syllabus.status !== syllabus_status.processing) {
      throw new ConflictException({
        code: 'NOT_PROCESSING',
        syllabusId,
        currentStatus: syllabus.status,
        message: `Đề cương đang ở trạng thái '${syllabus.status}', không phải 'processing' — chưa tới lúc nhận kết quả bóc tách.`,
      });
    }

    const existingOutcomes = await this.prisma.course_outcomes.findMany({
      where: { course_id: syllabus.course_id },
      select: { order_no: true },
    });
    let nextOrderNo = existingOutcomes.reduce((max, o) => Math.max(max, o.order_no), 0);

    const topics = await this.prisma.course_topics.findMany({
      where: { course_id: syllabus.course_id },
      select: { id: true, code: true },
    });
    const topicIdByCode = new Map(topics.map((t) => [t.code.toLowerCase(), t.id]));

    const existingComponents = await this.prisma.assessment_components.findMany({
      where: { course_id: syllabus.course_id },
      select: { order_no: true },
    });
    let nextComponentOrderNo = existingComponents.reduce((max, c) => Math.max(max, c.order_no), 0);

    return this.prisma.$transaction(async (tx) => {
      // 1) Chuẩn đầu ra — code trong payload là mã ĐỌC TỪ ĐỀ CƯƠNG (vd `CLO1`),
      //    không phải ID; dùng map này để nối sang các bước sau.
      const outcomeIdByCode = new Map<string, string>();
      for (const o of dto.outcomes) {
        const id = randomUUID();
        nextOrderNo += 1;
        await tx.course_outcomes.create({
          data: {
            id,
            course_id: syllabus.course_id,
            syllabus_id: syllabusId,
            code: o.code,
            statement_vi: o.statementVi,
            statement_en: o.statementEn ?? null,
            linked_plo: o.linkedPlo ?? null,
            contribution_level: o.contributionLevel,
            bloom_level: o.bloomLevelSuggested ?? null,
            order_no: nextOrderNo,
            is_manual: false,
            created_by: syllabus.uploaded_by,
            status: catalog_status.active,
          },
        });
        outcomeIdByCode.set(o.code, id);
      }

      // 2) Ánh xạ chương — khớp theo mã chương KHÔNG phân biệt hoa thường
      //    (cùng lý do `OutcomesService.assertCodeFreeInCourse`: đề cương có
      //    thể ghi chữ thường, danh mục chương ghi chữ hoa). Khớp được → ghi
      //    thẳng `topic_outcomes`. Không khớp → `syllabus_unmatched_topics`,
      //    chặn nút Duyệt danh sách tới khi giảng viên xử lý (`NL.07`).
      let matched = 0;
      let unmatched = 0;
      for (const m of dto.topicMappings) {
        const outcomeId = outcomeIdByCode.get(m.outcomeCode);
        if (!outcomeId) continue; // payload tự mâu thuẫn — bỏ qua, không chặn cả lô
        const topicId = topicIdByCode.get(m.topicCodeRaw.toLowerCase());
        if (topicId) {
          await tx.topic_outcomes.create({
            data: {
              id: randomUUID(),
              topic_id: topicId,
              outcome_id: outcomeId,
              syllabus_id: syllabusId,
              is_manual: false,
            },
          });
          matched += 1;
        } else {
          await tx.syllabus_unmatched_topics.create({
            data: {
              id: randomUUID(),
              syllabus_id: syllabusId,
              outcome_id: outcomeId,
              topic_code_raw: m.topicCodeRaw,
            },
          });
          unmatched += 1;
        }
      }

      // 3) Ma trận đánh giá — tên thành phần trong payload CHƯA có ID (mới
      //    tạo ở bước này), nên dùng map tên → id vừa tạo để nối bước 4.
      const componentIdByName = new Map<string, string>();
      for (const c of dto.assessmentComponents) {
        const id = randomUUID();
        nextComponentOrderNo += 1;
        await tx.assessment_components.create({
          data: {
            id,
            course_id: syllabus.course_id,
            syllabus_id: syllabusId,
            name: c.name,
            weight_percent: c.weightPercent,
            timing: c.timing ?? null,
            order_no: nextComponentOrderNo,
          },
        });
        componentIdByName.set(c.name, id);
      }

      // 4) Ma trận chuẩn đầu ra × hình thức đánh giá (`BR-38` ở phía QLTN
      //    đọc bảng này để cảnh báo lệch hình thức). Tùy chọn — payload cũ
      //    không gửi field này vẫn xử lý được bình thường.
      let outcomeAssessmentsCreated = 0;
      for (const oa of dto.outcomeAssessments ?? []) {
        const outcomeId = outcomeIdByCode.get(oa.outcomeCode);
        const componentId = componentIdByName.get(oa.componentName);
        if (!outcomeId || !componentId) continue; // payload tự mâu thuẫn — bỏ qua dòng đó
        await tx.outcome_assessments.create({
          data: {
            id: randomUUID(),
            component_id: componentId,
            outcome_id: outcomeId,
            form: oa.form,
            is_manual: false,
          },
        });
        outcomeAssessmentsCreated += 1;
      }

      await tx.course_syllabi.update({
        where: { id: syllabusId },
        data: {
          status: syllabus_status.pending_review,
          extracted_count: dto.outcomes.length,
          completed_at: new Date(),
        },
      });

      return {
        syllabusId,
        outcomesCreated: dto.outcomes.length,
        topicMappingsMatched: matched,
        topicMappingsUnmatched: unmatched,
        assessmentComponentsCreated: dto.assessmentComponents.length,
        outcomeAssessmentsCreated,
      };
    });
  }

  /**
   * `FC.LMSC.CDR.NL.03` — dịch vụ AI báo lỗi sau khi đã tự thử lại ở worker.
   *
   * Core KHÔNG tự đếm retry của worker (đó là vòng lặp nội bộ của
   * `ai-quiz-service`, gọi `generate_structured` tối đa 3 lần TRƯỚC KHI gọi
   * tới đây) — điểm cuối này chỉ ghi nhận "job đã thất bại hẳn", nên luôn
   * cộng `retry_count` thêm 1 (một job = một lần thử ở cấp hàng đợi) và giữ
   * nguyên đề cương/danh sách chuẩn đang có hiệu lực, đúng `BR.CDR.02`.
   */
  async reportExtractionFailure(syllabusId: string, failureReason: string): Promise<void> {
    const syllabus = await this.prisma.course_syllabi.findUnique({
      where: { id: syllabusId },
      select: { id: true, retry_count: true, status: true },
    });
    if (!syllabus) {
      throw new NotFoundException(`Không tìm thấy đề cương ${syllabusId}`);
    }
    if (syllabus.status === syllabus_status.pending_review || syllabus.status === syllabus_status.approved) {
      // Đã có kết quả thành công từ trước (job cũ báo lỗi muộn, hoặc gửi
      // trùng) — không ghi đè lên kết quả tốt bằng một báo lỗi tới sau.
      return;
    }

    await this.prisma.course_syllabi.update({
      where: { id: syllabusId },
      data: {
        status: syllabus_status.failed,
        retry_count: syllabus.retry_count + 1,
        failure_reason: failureReason,
      },
    });
  }

  /**
   * Chuẩn đầu ra ĐANG CÓ HIỆU LỰC của một môn — cho `ai-quiz-service` gắn
   * `outcome_id` khi sinh câu hỏi (`BR-36`-`BR-39` của `MD.QLTN`).
   *
   * "Có hiệu lực" = `status: active` VÀ (`syllabus_id` rỗng — nhập tay,
   * HOẶC thuộc một đề cương đã `approved`). Dòng thuộc đề cương đang
   * `pending_review`/`failed`/`cancelled` KHÔNG xuất hiện ở đây — đúng
   * `BR.CDR.02`: bản đang chờ duyệt tuyệt đối không có hiệu lực cho tới khi
   * giảng viên duyệt, kể cả khi đã nằm trong bảng chính thức.
   */
  /**
   * Chuẩn đầu ra đang hiệu lực của môn mà MỘT LỚP đang dạy.
   *
   * `ai-grading-service` biết `classId` (bài tập tự luận gắn với lớp) nhưng không
   * đọc được `course_classes` nên không tự suy ra được môn. Bọc lại
   * `approvedOutcomesForCourse` thay vì để dịch vụ ngoài tự nối hai bảng: phép lọc
   * "đề cương đã duyệt" nằm ở một chỗ duy nhất, nên đường ghi barem và đường đọc
   * bảng độ phủ (`AC.16` của `MD.CBTL`) không bao giờ thấy hai tập chuẩn khác nhau.
   */
  async approvedOutcomesForClass(classId: string): Promise<ApprovedOutcomeDto[]> {
    // `findUnique` + `NotFoundException` chứ KHÔNG `findUniqueOrThrow`: lỗi `P2025` của
    // Prisma không phải `HttpException` nên `InternalPassthroughFilter` không bắt, và
    // lớp không tồn tại sẽ ra `500`. Dịch vụ chấm lùi về bảng độ phủ rỗng khi gặp `404`,
    // còn `500` thì làm đổ cả tuyến đọc đề bài của nó.
    const cls = await this.prisma.course_classes.findUnique({
      where: { id: classId },
      select: { course_id: true },
    });
    if (!cls) throw new NotFoundException();
    return this.approvedOutcomesForCourse(cls.course_id);
  }

  async approvedOutcomesForCourse(courseId: string): Promise<ApprovedOutcomeDto[]> {
    const outcomes = await this.prisma.course_outcomes.findMany({
      where: {
        course_id: courseId,
        status: catalog_status.active,
        OR: [{ syllabus_id: null }, { course_syllabi: { status: syllabus_status.approved } }],
      },
      include: {
        topic_outcomes: { include: { course_topics: { select: { code: true } } } },
        outcome_assessments: { select: { form: true } },
      },
      orderBy: { order_no: 'asc' },
    });

    return outcomes.map((o) => ({
      id: o.id,
      code: o.code,
      statementVi: o.statement_vi,
      bloomLevel: o.bloom_level,
      topicCodes: o.topic_outcomes.map((t) => t.course_topics.code),
      assessmentForms: [...new Set(o.outcome_assessments.map((a) => a.form))],
    }));
  }
}
