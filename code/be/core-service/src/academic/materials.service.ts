import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import {
  catalog_status,
  material_file_type,
  material_status,
  Prisma,
} from '@prisma/client';
import { createHash, randomUUID } from 'node:crypto';
import type { Readable } from 'node:stream';
import { AUDIT_ACTIONS, AUDIT_ENTITIES } from '../common/audit-actions';
import { AuditService } from '../common/audit.service';
import { AppException } from '../common/app.exception';
import { PreconditionFailure } from '../common/precondition.exception';
import { IndexJob, JobQueueService, QUEUES } from '../common/job-queue.service';
import { ObjectStorageService } from '../common/object-storage.service';
import { SystemSettingsService } from '../common/system-settings.service';
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/auth.types';
import { ClassAccessService } from './class-access.service';
import { decodeUploadFileName, fileTypeOf, probeFile } from './file-probe';
import {
  IndexingStatus,
  MaterialDto,
  MaterialGroupDto,
  MaterialImpactDto,
  MaterialListDto,
  MaterialResultDto,
  UpdateMaterialDto,
  UploadMaterialDto,
} from './dto/materials.dto';

const MATERIAL_INCLUDE = {
  course_topics: { select: { id: true, code: true, name: true, order_no: true } },
  user_accounts: { select: { login_code: true, full_name: true } },
} as const;

type MaterialRow = Prisma.course_materialsGetPayload<{ include: typeof MATERIAL_INCLUDE }>;

/** Tệp người dùng gửi lên, lấy đúng phần cần dùng từ `Express.Multer.File`. */
export interface IncomingFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

const MB = 1024 * 1024;

/**
 * FC.LMSC.TLH — kho tài liệu dùng chung của một lớp học phần.
 *
 * Hai điều định hình cả lớp này:
 *
 * 1. **Không có xóa cứng** (`BR.TLH.03`). Gỡ tài liệu là chuyển trạng thái, thay
 *    phiên bản là tạo bản ghi mới trỏ về bản cũ. Câu hỏi trắc nghiệm, chặng lộ
 *    trình và trích dẫn Trợ giảng đã lưu số trang và đoạn trích — xóa tệp đi là
 *    làm hỏng dữ liệu của ba phân hệ khác.
 * 2. **Quyền sửa hẹp hơn mọi vai trò đơn lẻ** (`BR.TLH.01`). Phải là giảng viên
 *    phụ trách CHÍNH lớp đó và lớp còn *Đang hoạt động*. Điều kiện ấy không diễn
 *    tả được bằng danh sách vai trò nên nằm ở `ClassAccessService`.
 */
@Injectable()
export class MaterialsService {
  private readonly log = new Logger(MaterialsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly access: ClassAccessService,
    private readonly storage: ObjectStorageService,
    private readonly settings: SystemSettingsService,
    private readonly queue: JobQueueService,
  ) {}

  /** Danh sách tài liệu nhóm theo chương — `CB.07`, `TD.01`, `TD.03`. */
  async list(classId: string, user: AuthenticatedUser): Promise<MaterialListDto> {
    const access = await this.access.requireMember(classId, user);

    const cls = await this.prisma.course_classes.findUniqueOrThrow({
      where: { id: classId },
      select: {
        course_id: true,
        ai_tutor_enabled: true,
        ai_essay_enabled: true,
        ai_quiz_enabled: true,
        ai_path_enabled: true,
      },
    });

    const flags = await this.settings.effectiveAiFlags({ id: classId, ...cls });
    const tutorEnabled = flags.FLAG_AI_TUTOR_RAG;

    // TD.01: sinh viên chỉ thấy bản *Đang dùng*. Giảng viên phụ trách thấy cả
    // bản *Đã thay thế* để tra lại chuỗi phiên bản; bản *Đã gỡ* thì không ai
    // thấy trong danh sách (dữ liệu vẫn còn cho các phân hệ đã trích dẫn).
    const visibleStatus: material_status[] = access.canManage
      ? [material_status.active, material_status.replaced]
      : [material_status.active];

    const [rows, topicChoices] = await Promise.all([
      this.prisma.course_materials.findMany({
        where: { class_id: classId, status: { in: visibleStatus } },
        include: MATERIAL_INCLUDE,
        orderBy: [{ created_at: 'desc' }],
      }),
      this.prisma.course_topics.findMany({
        where: { course_id: cls.course_id, status: catalog_status.active },
        orderBy: { order_no: 'asc' },
        select: { id: true, code: true, name: true },
      }),
    ]);

    return {
      classId,
      classCode: access.classCode,
      className: access.className,
      canManage: access.canManage,
      maxFileSizeMb: await this.settings.quota('LIMIT_TEXTBOOK_MB'),
      tutorEnabled,
      groups: this.group(rows, tutorEnabled),
      topicChoices,
      totalActive: rows.filter((r) => r.status === material_status.active).length,
    };
  }

  /** Tải lên tài liệu mới — `CB.03` đến `CB.07`. */
  async upload(
    classId: string,
    file: IncomingFile | undefined,
    dto: UploadMaterialDto,
    user: AuthenticatedUser,
  ): Promise<MaterialResultDto> {
    const access = await this.access.requireManager(classId, user);
    const probe = await this.validateAndProbe(file);

    const cls = await this.prisma.course_classes.findUniqueOrThrow({
      where: { id: classId },
      select: { course_id: true },
    });
    const topicId = await this.resolveTopic(classId, dto.topicId);
    const id = randomUUID();
    const storageKey = this.storageKey(classId, id, probe.fileName);

    const row = await this.putThenWrite(storageKey, file!, () =>
      this.prisma.$transaction(async (tx) => {
        const created = await tx.course_materials.create({
          data: {
            id,
            class_id: classId,
            uploaded_by: user.userId,
            topic_id: topicId,
            title: dto.title.trim(),
            file_name: probe.fileName,
            storage_key: storageKey,
            file_checksum: createHash('sha256').update(file!.buffer).digest('hex'),
            file_type: probe.fileType,
            file_size_mb: new Prisma.Decimal((file!.size / MB).toFixed(2)),
            page_count: probe.pageCount,
            has_text_layer: probe.hasTextLayer,
            version_no: 1,
            status: material_status.active,
          },
          include: MATERIAL_INCLUDE,
        });

        await this.audit.record(
          {
            action: AUDIT_ACTIONS.MATERIAL_UPLOAD,
            targetEntity: AUDIT_ENTITIES.COURSE_MATERIAL,
            targetId: id,
            actorId: user.userId,
            details: {
              class_code: access.classCode,
              tieu_de: dto.title,
              ten_tep: probe.fileName,
              loai_tep: probe.fileType,
              dung_luong_mb: Number((file!.size / MB).toFixed(2)),
              so_trang: probe.pageCount,
              co_lop_van_ban: probe.hasTextLayer,
              chuong_id: topicId,
            },
          },
          tx,
        );

        return created;
      }),
    );

    const tutorEnabled = await this.tutorEnabledFor(classId);
    const material = this.toDto(row, tutorEnabled);

    await this.queueIndexing(material.indexingStatus, {
      materialId: row.id,
      classId,
      courseId: cls.course_id,
      storageKey,
      fileName: probe.fileName,
      title: row.title,
      versionNo: row.version_no,
    });

    return {
      message: `Đã tải lên tài liệu ${row.title} vào kho của lớp ${access.classCode}.`,
      material,
    };
  }

  /**
   * Thay phiên bản mới — `TD.02`.
   *
   * Bản mới là một BẢN GHI RIÊNG trỏ về bản cũ, không phải ghi đè: `BR.TLH.03`
   * cần chuỗi phiên bản còn nguyên để trích dẫn cũ vẫn chỉ đúng tệp đã sinh ra
   * nó. Bản cũ chuyển *Đã thay thế*, cả hai nằm trong một giao dịch.
   */
  async replaceVersion(
    materialId: string,
    file: IncomingFile | undefined,
    user: AuthenticatedUser,
  ): Promise<MaterialResultDto> {
    const current = await this.findActiveOrFail(materialId);
    const access = await this.access.requireManager(current.class_id, user);
    const probe = await this.validateAndProbe(file);

    const id = randomUUID();
    const storageKey = this.storageKey(current.class_id, id, probe.fileName);

    const row = await this.putThenWrite(storageKey, file!, () =>
      this.prisma.$transaction(async (tx) => {
        const created = await tx.course_materials.create({
          data: {
            id,
            class_id: current.class_id,
            uploaded_by: user.userId,
            // Tiêu đề và chương theo bản cũ: đây là thay TỆP, không phải sửa
            // thông tin — muốn đổi tiêu đề thì dùng `TD.03`.
            topic_id: current.topic_id,
            previous_version_id: current.id,
            title: current.title,
            file_name: probe.fileName,
            storage_key: storageKey,
            file_checksum: createHash('sha256').update(file!.buffer).digest('hex'),
            file_type: probe.fileType,
            file_size_mb: new Prisma.Decimal((file!.size / MB).toFixed(2)),
            page_count: probe.pageCount,
            has_text_layer: probe.hasTextLayer,
            version_no: current.version_no + 1,
            status: material_status.active,
          },
          include: MATERIAL_INCLUDE,
        });

        await tx.course_materials.update({
          where: { id: current.id },
          data: { status: material_status.replaced },
        });

        await this.audit.record(
          {
            action: AUDIT_ACTIONS.MATERIAL_NEW_VERSION,
            targetEntity: AUDIT_ENTITIES.COURSE_MATERIAL,
            targetId: id,
            actorId: user.userId,
            details: {
              class_code: access.classCode,
              tieu_de: current.title,
              ban_cu_id: current.id,
              phien_ban_truoc: current.version_no,
              phien_ban_sau: created.version_no,
              ten_tep_moi: probe.fileName,
            },
          },
          tx,
        );

        return created;
      }),
    );

    const tutorEnabled = await this.tutorEnabledFor(current.class_id);
    const material = this.toDto(row, tutorEnabled);

    const clsOfCurrent = await this.prisma.course_classes.findUniqueOrThrow({
      where: { id: current.class_id },
      select: { course_id: true },
    });

    // `replacesMaterialId` để bên nhận HOÁN ĐỔI nguyên tử (`TD.02`): chỉ thu hồi
    // chỉ mục bản cũ sau khi bản mới lập xong. Core KHÔNG tự đẩy việc thu hồi ở
    // đây — làm vậy sẽ có khoảng thời gian kho tri thức của lớp trống, đúng điều
    // `TD.02` cấm.
    await this.queueIndexing(material.indexingStatus, {
      materialId: row.id,
      classId: current.class_id,
      courseId: clsOfCurrent.course_id,
      storageKey,
      fileName: probe.fileName,
      title: row.title,
      versionNo: row.version_no,
      replacesMaterialId: current.id,
    });

    return {
      message: `Đã thay tài liệu ${row.title} sang phiên bản ${row.version_no}.`,
      material,
    };
  }

  /** Sửa tiêu đề hoặc chương liên quan — `TD.03`, KHÔNG tạo phiên bản mới. */
  async update(
    materialId: string,
    dto: UpdateMaterialDto,
    user: AuthenticatedUser,
  ): Promise<MaterialResultDto> {
    const current = await this.findActiveOrFail(materialId);
    const access = await this.access.requireManager(current.class_id, user);

    if (dto.title === undefined && dto.topicId === undefined) {
      throw new PreconditionFailure('Không có thông tin nào được gửi lên để cập nhật');
    }

    // Chuỗi rỗng là ý "bỏ gắn chương" — khác với không gửi trường này (giữ
    // nguyên chương đang gắn). Phân biệt được hai ý đó là lý do trường nhận
    // chuỗi thay vì mã định danh.
    const topicId =
      dto.topicId === undefined
        ? undefined
        : dto.topicId === ''
          ? null
          : await this.resolveTopic(current.class_id, dto.topicId);

    const row = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.course_materials.update({
        where: { id: materialId },
        data: {
          ...(dto.title === undefined ? {} : { title: dto.title.trim() }),
          ...(topicId === undefined ? {} : { topic_id: topicId }),
        },
        include: MATERIAL_INCLUDE,
      });

      await this.audit.record(
        {
          action: AUDIT_ACTIONS.MATERIAL_UPDATE,
          targetEntity: AUDIT_ENTITIES.COURSE_MATERIAL,
          targetId: materialId,
          actorId: user.userId,
          details: {
            class_code: access.classCode,
            truoc: { tieu_de: current.title, chuong_id: current.topic_id },
            sau: { tieu_de: updated.title, chuong_id: updated.topic_id },
          },
        },
        tx,
      );

      return updated;
    });

    return {
      message: `Đã cập nhật thông tin tài liệu ${row.title}.`,
      material: this.toDto(row, await this.tutorEnabledFor(current.class_id)),
    };
  }

  /** Danh sách ảnh hưởng trước khi gỡ — `TD.04`, hộp thoại `FC.LMSC.TLH.08`. */
  async impact(materialId: string, user: AuthenticatedUser): Promise<MaterialImpactDto> {
    const current = await this.findActiveOrFail(materialId);
    await this.access.requireMember(current.class_id, user);

    return {
      materialId,
      title: current.title,
      tutorAnswers: null,
      pathStages: null,
      quizQuestions: null,
      note:
        'Số câu trả lời Trợ giảng, chặng lộ trình và câu hỏi đang trích dẫn tài liệu nằm ở CSDL ' +
        'riêng của ba dịch vụ AI nên Core chưa đọc được. Tài liệu gỡ đi là xóa mềm, dữ liệu đã ' +
        'trích dẫn vẫn giữ nguyên đoạn trích và số trang.',
    };
  }

  /** Gỡ tài liệu — `TD.04`. Xóa mềm, KHÔNG xóa tệp trong kho. */
  async remove(materialId: string, user: AuthenticatedUser): Promise<void> {
    const current = await this.findActiveOrFail(materialId);
    const access = await this.access.requireManager(current.class_id, user);

    await this.prisma.$transaction(async (tx) => {
      await tx.course_materials.update({
        where: { id: materialId },
        data: { status: material_status.removed },
      });

      await this.audit.record(
        {
          action: AUDIT_ACTIONS.MATERIAL_REMOVE,
          targetEntity: AUDIT_ENTITIES.COURSE_MATERIAL,
          targetId: materialId,
          actorId: user.userId,
          details: {
            class_code: access.classCode,
            tieu_de: current.title,
            ten_tep: current.file_name,
            phien_ban: current.version_no,
          },
        },
        tx,
      );
    });

    // `TD.01`: thu hồi chỉ mục khỏi kho tri thức của lớp.
    //
    // Điều kiện ở đây CỐ Ý khác điều kiện lập chỉ mục: chỉ xét tệp có từng lập
    // chỉ mục được hay không (PDF có lớp văn bản), KHÔNG xét công tắc Trợ giảng.
    // Lý do: tài liệu có thể đã được lập chỉ mục lúc công tắc đang BẬT, rồi
    // Quản trị viên tắt công tắc, rồi giảng viên mới gỡ tài liệu. Nếu xét công
    // tắc thì lúc đó không đẩy việc thu hồi, và đoạn chỉ mục của tài liệu đã gỡ
    // nằm lại trong kho tri thức — sinh viên vẫn nhận được trích dẫn từ nó.
    if (current.file_type === material_file_type.pdf && current.has_text_layer) {
      await this.queue.publish(QUEUES.TGAR_REVOKE, { materialId, reason: 'removed' });
    }
  }

  /**
   * Mở tệp để xem hoặc tải xuống — `TD.01`, `FC.LMSC.TLH.06`.
   *
   * Cho phép cả bản *Đã thay thế* và *Đã gỡ* với người được sửa: trích dẫn cũ
   * trỏ tới đúng phiên bản đã sinh ra nó, nên giảng viên phải mở lại được bản
   * ấy để đối chiếu. Sinh viên chỉ mở được bản *Đang dùng*.
   */
  async download(
    materialId: string,
    user: AuthenticatedUser,
  ): Promise<{ stream: Readable; fileName: string; fileType: material_file_type }> {
    const row = await this.prisma.course_materials.findUnique({
      where: { id: materialId },
      select: {
        class_id: true,
        storage_key: true,
        file_name: true,
        file_type: true,
        status: true,
      },
    });
    if (!row) throw new PreconditionFailure('Không tìm thấy tài liệu', HttpStatus.NOT_FOUND);

    const access = await this.access.requireMember(row.class_id, user);
    if (row.status !== material_status.active && !access.canManage) {
      throw new PreconditionFailure('Không tìm thấy tài liệu', HttpStatus.NOT_FOUND);
    }

    return {
      stream: await this.storage.openStream(row.storage_key),
      fileName: row.file_name,
      fileType: row.file_type,
    };
  }

  /**
   * `FC.TGAR.TDP.CB.02`/`CB.03` — mở tệp PDF gốc cho trình xem đối chiếu
   * `SCR-TR-02` khi sinh viên bấm một thẻ trích dẫn dưới câu trả lời của Trợ
   * giảng ảo.
   *
   * Trả `null` thay vì ném lỗi khi tài liệu không còn hợp lệ — cả hai nhánh
   * `NL.01` (giảng viên đã gỡ/thay bằng phiên bản mới) và `NL.03` (thẻ trích
   * dẫn của một lớp khác, phòng rò quyền) đều phải dẫn tới CÙNG một kết quả ở
   * đây: "không mở được", KHÔNG phân biệt. `TutorService` (chủ của `E-TR-*`)
   * là nơi quyết định mã lỗi nghiệp vụ nào gắn vào — `MaterialsService` thuộc
   * `LMSC` và không nên biết tới mã lỗi của `TGAR`.
   *
   * So KHÁC với `download()`: ở đây KHÔNG có nhánh `canManage` xem bản đã gỡ/
   * thay — một thẻ trích dẫn cũ luôn phải rơi vào khung dự phòng `BR.TDP.02`
   * cho MỌI người xem, kể cả giảng viên, vì chính nó đang xác nhận tài liệu
   * tại thời điểm trả lời không còn là bản đang dùng.
   */
  async openForCitation(
    materialId: string,
    classId: string,
  ): Promise<{ stream: Readable; fileName: string; fileType: material_file_type } | null> {
    const row = await this.prisma.course_materials.findUnique({
      where: { id: materialId },
      select: {
        class_id: true,
        storage_key: true,
        file_name: true,
        file_type: true,
        status: true,
      },
    });

    if (!row || row.class_id !== classId || row.status !== material_status.active) {
      return null;
    }

    return {
      stream: await this.storage.openStream(row.storage_key),
      fileName: row.file_name,
      fileType: row.file_type,
    };
  }

  /**
   * Đẩy tệp lên kho rồi ghi CSDL, dọn tệp lại nếu phần ghi thất bại.
   *
   * Thứ tự *tệp trước, bản ghi sau* là có chủ đích: ghi trước rồi tải tệp thất
   * bại sẽ để lại một dòng trỏ tới tệp không tồn tại, và giảng viên thấy tài
   * liệu trong danh sách mà bấm vào thì lỗi — sai dữ liệu nhìn thấy được.
   *
   * Nhưng thứ tự ấy để lại một khả năng: tệp lên rồi mà giao dịch CSDL đổ (mất
   * kết nối, ghi nhật ký kiểm toán lỗi) thì tệp nằm lại vĩnh viễn, không ai trỏ
   * tới. Mỗi lần như vậy mất tới 50 MB chỗ. Nên bọc lại và dọn.
   *
   * Việc dọn tự nó cũng có thể thất bại (đúng lúc kho tệp sập). Khi đó chỉ ghi
   * cảnh báo: lỗi gốc của người dùng mới là thứ phải báo ra, chứ không phải lỗi
   * của việc dọn dẹp.
   */
  private async putThenWrite<T>(
    key: string,
    file: IncomingFile,
    write: () => Promise<T>,
  ): Promise<T> {
    await this.storage.put(key, file.buffer, file.mimetype);
    try {
      return await write();
    } catch (error) {
      await this.storage.delete(key).catch((cleanupError) => {
        this.log.warn(
          `Ghi CSDL thất bại và KHÔNG dọn được tệp mồ côi "${key}": ` +
            `${cleanupError instanceof Error ? cleanupError.message : cleanupError}`,
        );
      });
      throw error;
    }
  }

  /**
   * Đẩy việc lập chỉ mục, nếu tệp hợp lệ — `CB.06`.
   *
   * Dùng lại đúng cờ `indexingStatus` mà danh sách tài liệu trả về cho giao
   * diện, nên điều kiện "tệp nào được lập chỉ mục" chỉ tồn tại MỘT bản. Tách
   * thành hai phép kiểm riêng là cách chắc chắn để chúng lệch nhau về sau.
   *
   * Đẩy KHÔNG thành công thì chỉ ghi log: tài liệu đã nằm trong kho và phải
   * hiện ra cho sinh viên; `TD.04` có nút *Thử lại* cho đúng cảnh này.
   */
  private async queueIndexing(indexingStatus: IndexingStatus, job: IndexJob): Promise<void> {
    if (indexingStatus !== 'cho_lap_chi_muc') return;
    await this.queue.publish(QUEUES.TGAR_INDEX, job);
  }

  // ──────────────── Phần dùng nội bộ ────────────────

  /**
   * `CB.04` và `NL.01` — định dạng, dung lượng, rồi đọc tệp.
   *
   * Giới hạn dung lượng đọc từ cấu hình hệ thống mỗi lần tải lên, không nhớ đệm:
   * `FC.LMSC.CHH.CB.07` buộc thay đổi hạn mức có hiệu lực ngay.
   */
  private async validateAndProbe(file: IncomingFile | undefined) {
    const limitMb = await this.settings.quota('LIMIT_TEXTBOOK_MB');

    // Giải mã tên tệp NGAY ở đường vào, trước cả phép kiểm định dạng: phần mở
    // rộng cũng nằm trong chuỗi bị đọc sai bảng mã.
    const fileName = file ? decodeUploadFileName(file.originalname) : '';

    if (!file || file.size === 0 || !fileTypeOf(fileName)) {
      throw new AppException('E-LM-10', HttpStatus.BAD_REQUEST, 'file', { 'Giới hạn': limitMb });
    }

    if (file.size > limitMb * MB) {
      throw new AppException('E-LM-10', HttpStatus.BAD_REQUEST, 'file', { 'Giới hạn': limitMb });
    }

    return { ...(await probeFile(file.buffer, fileName)), fileName };
  }

  /**
   * Chương liên quan phải thuộc đúng MÔN của lớp và đang *Đang dùng* —
   * `FC.LMSC.TLH.05`, `TD.03`.
   *
   * Chương gắn với môn học gốc (`FC.LMSC.DMC`) nên phải đi từ lớp sang môn rồi
   * mới kiểm; nhận bừa một mã chương của môn khác sẽ làm tài liệu hiện trong
   * nhóm chương không liên quan.
   */
  private async resolveTopic(classId: string, topicId?: string): Promise<string | null> {
    if (!topicId) return null;

    const cls = await this.prisma.course_classes.findUniqueOrThrow({
      where: { id: classId },
      select: { course_id: true },
    });

    const topic = await this.prisma.course_topics.findFirst({
      where: { id: topicId, course_id: cls.course_id, status: catalog_status.active },
      select: { id: true },
    });
    if (!topic) {
      throw new PreconditionFailure(
        'Chương liên quan không thuộc môn học của lớp này, hoặc đang ở trạng thái ẩn',
      );
    }

    return topic.id;
  }

  private async findActiveOrFail(materialId: string) {
    const row = await this.prisma.course_materials.findUnique({ where: { id: materialId } });
    if (!row || row.status === material_status.removed) {
      throw new PreconditionFailure('Không tìm thấy tài liệu', HttpStatus.NOT_FOUND);
    }
    if (row.status === material_status.replaced) {
      throw new PreconditionFailure(
        'Tài liệu này đã có phiên bản mới thay thế, hãy thao tác trên phiên bản đang dùng',
      );
    }
    return row;
  }

  private async tutorEnabledFor(classId: string): Promise<boolean> {
    const cls = await this.prisma.course_classes.findUniqueOrThrow({
      where: { id: classId },
      select: {
        ai_tutor_enabled: true,
        ai_essay_enabled: true,
        ai_quiz_enabled: true,
        ai_path_enabled: true,
      },
    });
    const flags = await this.settings.effectiveAiFlags({ id: classId, ...cls });
    return flags.FLAG_AI_TUTOR_RAG;
  }

  /**
   * Nhóm theo chương, nhóm *Chưa gắn chương* xếp CUỐI — `FC.LMSC.TLH.01`.
   *
   * Thứ tự nhóm theo `order_no` của chương để khớp danh mục chương mà giảng viên
   * đã sắp (`FC.LMSC.DMC.TD.02`), chứ không theo thứ tự tải lên.
   */
  private group(rows: MaterialRow[], tutorEnabled: boolean) {
    const byTopic = new Map<string, { orderNo: number; rows: MaterialRow[] }>();
    const ungrouped: MaterialRow[] = [];

    for (const row of rows) {
      if (!row.course_topics) {
        ungrouped.push(row);
        continue;
      }
      const key = row.course_topics.id;
      const bucket = byTopic.get(key) ?? { orderNo: row.course_topics.order_no, rows: [] };
      bucket.rows.push(row);
      byTopic.set(key, bucket);
    }

    const groups: MaterialGroupDto[] = [...byTopic.entries()]
      .sort((a, b) => a[1].orderNo - b[1].orderNo)
      .map(([topicId, bucket]) => {
        const topic = bucket.rows[0].course_topics!;
        return {
          topicId,
          topicCode: topic.code,
          topicName: topic.name,
          materials: bucket.rows.map((r) => this.toDto(r, tutorEnabled)),
        };
      });

    if (ungrouped.length > 0) {
      groups.push({
        topicId: null,
        topicCode: null,
        topicName: 'Chưa gắn chương',
        materials: ungrouped.map((r) => this.toDto(r, tutorEnabled)),
      });
    }

    return groups;
  }

  private storageKey(classId: string, materialId: string, fileName: string): string {
    // Mỗi phiên bản có mã định danh riêng nên khóa không bao giờ trùng, và tệp
    // của phiên bản cũ không bị bản mới ghi đè.
    const safeName = fileName.replace(/[^\w.\-]+/g, '_');
    return `materials/${classId}/${materialId}/${safeName}`;
  }

  private indexingStatusOf(row: MaterialRow, tutorEnabled: boolean): IndexingStatus {
    // CB.06: chỉ PDF CÓ lớp văn bản và lớp đang bật Trợ giảng mới hợp lệ để lập
    // chỉ mục. Bản quét thuần ảnh bị loại ở đây (`NL.04`).
    const eligible =
      row.file_type === material_file_type.pdf &&
      row.has_text_layer &&
      row.status === material_status.active &&
      tutorEnabled;
    return eligible ? 'cho_lap_chi_muc' : 'khong_ap_dung';
  }

  private toDto(row: MaterialRow, tutorEnabled: boolean): MaterialDto {
    return {
      id: row.id,
      classId: row.class_id,
      topicId: row.topic_id,
      topicCode: row.course_topics?.code ?? null,
      topicName: row.course_topics?.name ?? null,
      title: row.title,
      fileName: row.file_name,
      fileType: row.file_type,
      fileSizeMb: Number(row.file_size_mb),
      pageCount: row.page_count,
      hasTextLayer: row.has_text_layer,
      versionNo: row.version_no,
      previousVersionId: row.previous_version_id,
      status: row.status,
      indexingStatus: this.indexingStatusOf(row, tutorEnabled),
      uploadedByCode: row.user_accounts.login_code,
      uploadedByName: row.user_accounts.full_name,
      createdAt: row.created_at,
    };
  }
}
