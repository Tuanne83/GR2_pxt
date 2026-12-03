/**
 * Danh mục hành động ghi vào nhật ký kiểm toán (`audit_logs.action`).
 *
 * `BR-12` của `MD.AUTH` liệt kê các SỰ KIỆN phải ghi vết nhưng không quy định
 * chuỗi mã, nên tên mã dưới đây là quy ước kỹ thuật — chọn dạng ổn định, tra
 * được bằng tiền tố (`account.*`) và không chứa dấu tiếng Việt để truy vấn gọn.
 *
 * Tên tiếng Việt tương ứng nằm ở `FC.AUTH.QLT.09` (dùng khi hiển thị trên
 * `SCR-AD-03`) — phần dịch thuộc tầng giao diện, CSDL giữ mã ổn định.
 *
 * Tuyệt đối KHÔNG ghi chuỗi mật khẩu vào `details` (`BR-12`).
 */
export const AUDIT_ACTIONS = {
  /** Quản trị viên cấp phát tài khoản đơn lẻ — `FC.AUTH.CPT.CB.06` */
  ACCOUNT_PROVISION: 'account.provision_single',
  /** Kích hoạt mật khẩu lần đầu — `FC.AUTH.DMK.CB.04` */
  ACCOUNT_ACTIVATE: 'account.activate_first_password',
  /** Người dùng tự đổi mật khẩu định kỳ — `FC.AUTH.DMK.TD.01` */
  ACCOUNT_CHANGE_OWN_PASSWORD: 'account.change_own_password',
  /** Quản trị viên đặt lại mật khẩu tạm — `FC.AUTH.QLT.CB.06` */
  ACCOUNT_RESET_TEMP_PASSWORD: 'account.reset_temp_password',
  /** Quản trị viên khóa tài khoản — `FC.AUTH.QLT.TD.01` */
  ACCOUNT_LOCK: 'account.lock',
  /** Quản trị viên mở khóa tài khoản — `FC.AUTH.QLT.TD.02` */
  ACCOUNT_UNLOCK: 'account.unlock',
  /** Quản trị viên sửa thông tin hành chính — `FC.AUTH.QLT.TD.03` */
  ACCOUNT_UPDATE: 'account.update',

  /** Danh mục học vụ — `FC.LMSC.DMH` */
  DEPARTMENT_CREATE: 'department.create',
  DEPARTMENT_UPDATE: 'department.update',
  DEPARTMENT_DELETE: 'department.delete',
  SEMESTER_CREATE: 'semester.create',
  SEMESTER_UPDATE: 'semester.update',
  SEMESTER_DELETE: 'semester.delete',
  COURSE_CREATE: 'course.create',
  COURSE_UPDATE: 'course.update',
  COURSE_DELETE: 'course.delete',

  /** Lớp học phần — `FC.LMSC.MLH` */
  CLASS_OPEN: 'class.open',
  CLASS_UPDATE: 'class.update',
  CLASS_REASSIGN_INSTRUCTOR: 'class.reassign_instructor',
  CLASS_END: 'class.end',
  CLASS_DELETE: 'class.delete',

  /** Danh mục chương môn học — `FC.LMSC.DMC` */
  TOPIC_CREATE: 'topic.create',
  TOPIC_UPDATE: 'topic.update',
  TOPIC_REORDER: 'topic.reorder',
  TOPIC_VISIBILITY: 'topic.visibility',
  TOPIC_DELETE: 'topic.delete',

  /** Kho tài liệu học phần — `FC.LMSC.TLH` */
  MATERIAL_UPLOAD: 'material.upload',
  MATERIAL_NEW_VERSION: 'material.new_version',
  MATERIAL_UPDATE: 'material.update',
  MATERIAL_REMOVE: 'material.remove',

  /** Chuẩn đầu ra môn học — `FC.LMSC.CDR` */
  OUTCOME_CREATE: 'outcome.create',
  OUTCOME_UPDATE: 'outcome.update',
  OUTCOME_VISIBILITY: 'outcome.visibility',
  OUTCOME_DELETE: 'outcome.delete',
  /** Đề cương môn học và bóc tách AI — `FC.LMSC.CDR.CB.04`, `CB.08` */
  SYLLABUS_UPLOAD: 'syllabus.upload',
  SYLLABUS_RETRY: 'syllabus.retry',
  SYLLABUS_APPROVE: 'syllabus.approve',

  /**
   * Cấu hình hệ thống — `FC.LMSC.CHH.CB.07`.
   *
   * Một lượt lưu của `SCR-AD-03` ghi ĐÚNG MỘT dòng kiểm toán kèm giá trị
   * trước/sau của mọi khóa vừa đổi, chứ không một dòng mỗi khóa: `BR.CHH.03`
   * coi cả biểu mẫu là một giao dịch, nên lịch sử cũng phải đọc được như một
   * lần người dùng bấm Lưu.
   */
  CONFIG_UPDATE: 'config.update',
} as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[keyof typeof AUDIT_ACTIONS];

/** Thực thể bị tác động — `audit_logs.target_entity`. */
export const AUDIT_ENTITIES = {
  USER_ACCOUNT: 'user_account',
  DEPARTMENT: 'department',
  SEMESTER: 'semester',
  COURSE: 'course',
  COURSE_CLASS: 'course_class',
  COURSE_TOPIC: 'course_topic',
  COURSE_MATERIAL: 'course_material',
  COURSE_OUTCOME: 'course_outcome',
  COURSE_SYLLABUS: 'course_syllabus',
  SYSTEM_CONFIG: 'system_config',
} as const;
