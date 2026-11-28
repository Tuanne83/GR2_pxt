import { Injectable, Logger } from '@nestjs/common';
import { config_scope_mode } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  AI_FLAG_KEYS,
  AiFlagKey,
  CLASS_FLAG_COLUMN,
  QUOTA_SPECS,
  QuotaKey,
} from './config-keys';

/** Phần cờ cấp lớp cần để tính hiệu lực — nhận hình dạng tối thiểu, không cần cả bản ghi lớp. */
export type ClassFlagSource = {
  id: string;
  ai_tutor_enabled: boolean;
  ai_essay_enabled: boolean;
  ai_quiz_enabled: boolean;
  ai_path_enabled: boolean;
};

/**
 * Bên ĐỌC cấu hình hệ thống — `BR.CHH.01`, `BR.CHH.02`, `BR.KGL.02`.
 *
 * Tách khỏi `SystemConfigService` (bên GHI, thuộc màn quản trị) có chủ đích:
 * kho tài liệu và không gian lớp chỉ cần đọc, và chúng nằm ở phân hệ khác. Để
 * chung một lớp sẽ buộc `AcademicModule` phụ thuộc vào `AdminModule` chỉ để hỏi
 * một con số.
 *
 * Dịch vụ này KHÔNG nhớ đệm giá trị: `CB.07` yêu cầu thay đổi cấu hình có hiệu
 * lực ngay cho các yêu cầu tiếp theo mà không cần khởi động lại, nên mỗi lần hỏi
 * là một lần đọc thật. Tám dòng cấu hình đọc theo khóa chính nên rẻ.
 */
@Injectable()
export class SystemSettingsService {
  private readonly log = new Logger(SystemSettingsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Giá trị một hạn mức, đã quy về số nguyên trong biên.
   *
   * Dòng cấu hình thiếu hoặc chứa chuỗi không đọc được thì trả về giá trị mặc
   * định và ghi cảnh báo, KHÔNG ném lỗi: một ô cấu hình hỏng không được làm
   * chặn việc tải tài liệu lên. Biên hợp lệ đã được chặn ở bên ghi.
   */
  async quota(key: QuotaKey): Promise<number> {
    const spec = QUOTA_SPECS[key];
    const row = await this.prisma.system_configs.findUnique({
      where: { config_key: key },
      select: { config_value: true },
    });

    if (!row) {
      this.log.warn(`Chưa có dòng cấu hình ${key}, dùng mặc định ${spec.default}`);
      return spec.default;
    }

    const value = Number.parseInt(row.config_value, 10);
    if (!Number.isInteger(value) || value < spec.min || value > spec.max) {
      this.log.warn(
        `Cấu hình ${key} mang giá trị không hợp lệ "${row.config_value}", dùng mặc định ${spec.default}`,
      );
      return spec.default;
    }

    return value;
  }

  /**
   * Trạng thái khả dụng thật của bốn phân hệ AI cho MỘT lớp — `BR.KGL.02`.
   *
   * Phép giao ba tầng: cờ toàn trường BẬT, lớp nằm trong phạm vi áp dụng (toàn
   * trường hoặc danh sách lớp thử nghiệm), VÀ cờ cấp lớp cũng BẬT. Tắt ở bất kỳ
   * tầng nào là tắt.
   */
  async effectiveAiFlags(cls: ClassFlagSource): Promise<Record<AiFlagKey, boolean>> {
    const rows = await this.prisma.system_configs.findMany({
      where: { config_key: { in: [...AI_FLAG_KEYS] } },
      select: {
        config_key: true,
        config_value: true,
        scope_mode: true,
        system_config_class_scopes: { select: { class_id: true } },
      },
    });

    const byKey = new Map(rows.map((r) => [r.config_key, r]));

    const result = {} as Record<AiFlagKey, boolean>;
    for (const key of AI_FLAG_KEYS) {
      const row = byKey.get(key);

      // Chưa có dòng cấu hình thì coi như BẬT toàn trường: `FC.LMSC.CHH.02` đặt
      // mặc định của cả bốn công tắc là BẬT. Mặc định TẮT sẽ làm hệ thống mới
      // dựng trông như đang bảo trì toàn bộ.
      const globalOn = row ? row.config_value === 'true' : true;
      const inScope =
        !row ||
        row.scope_mode === config_scope_mode.ALL ||
        row.system_config_class_scopes.some((s) => s.class_id === cls.id);

      result[key] = globalOn && inScope && cls[CLASS_FLAG_COLUMN[key]];
    }

    return result;
  }

  /**
   * Như `effectiveAiFlags` nhưng tự đọc cờ cấp lớp từ `classId`.
   *
   * Dùng cho bên gọi chỉ có mã lớp trong tay (vd `TutorService`). Bên nào đã
   * đọc dòng lớp rồi thì gọi `effectiveAiFlags` để không truy vấn lại.
   *
   * Lớp không tồn tại → trả bốn cờ TẮT, không ném: bên gọi vốn đã kiểm quyền
   * thành viên trước đó nên tới đây mà không thấy lớp là chuyện bất thường của
   * dữ liệu, và câu trả lời an toàn là "không khả dụng".
   */
  async effectiveAiFlagsForClass(classId: string): Promise<Record<AiFlagKey, boolean>> {
    const cls = await this.prisma.course_classes.findUnique({
      where: { id: classId },
      select: {
        id: true,
        ai_tutor_enabled: true,
        ai_essay_enabled: true,
        ai_quiz_enabled: true,
        ai_path_enabled: true,
      },
    });

    if (!cls) {
      this.log.warn(`Không tìm thấy lớp ${classId} khi tra cờ AI`);
      return Object.fromEntries(AI_FLAG_KEYS.map((k) => [k, false])) as Record<
        AiFlagKey,
        boolean
      >;
    }

    return this.effectiveAiFlags(cls);
  }
}
