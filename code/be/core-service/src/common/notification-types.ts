/**
 * Danh mục thông báo nội bộ — `FC.LMSC.KGL.09`, `BR.KGL.03`, `BR-11` của `MD.LMSC`.
 *
 * Mọi thông báo nghiệp vụ của dự án đi qua kênh nội bộ (chuông trên thanh điều
 * hướng), không có email hay tin nhắn ngoài. Loại thông báo quyết định biểu
 * tượng và cách nhóm sự kiện trên giao diện, nên chuỗi mã phải ổn định.
 *
 * Danh mục này chỉ khai những loại ĐANG được sinh ra. `FC.LMSC.KGL.09` còn nêu
 * `AI_JOB_DONE`, `GRADE_PUBLISHED` và `APPEAL_RESOLVED`; chúng được thêm vào đây
 * cùng lúc với chức năng sinh ra chúng (`MD.QLTN`, `MD.CBTL`), chứ không khai
 * sẵn — một mã không ai gửi chỉ làm người đọc tưởng tính năng đã có.
 */
export const NOTIFICATION_TYPES = {
  /** Tài khoản vừa được cấp phát — `FC.AUTH.CPT.CB.06`. */
  ACCOUNT_WELCOME: 'ACCOUNT_WELCOME',
  /** Được phân công phụ trách một lớp học phần — `FC.LMSC.MLH.CB.07`, `TD.01`. */
  CLASS_ASSIGNED: 'CLASS_ASSIGNED',
  /** Bị chuyển khỏi lớp học phần khi Quản trị viên bàn giao — `FC.LMSC.MLH.TD.01`. */
  CLASS_UNASSIGNED: 'CLASS_UNASSIGNED',
  /** Lớp học phần chuyển sang *Đã kết thúc* — `FC.LMSC.MLH.TD.02`. */
  CLASS_ENDED: 'CLASS_ENDED',
} as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[keyof typeof NOTIFICATION_TYPES];

/**
 * Đường dẫn điều hướng đích — `FC.LMSC.KGL.12`, `TD.02`.
 *
 * Lưu ĐƯỜNG DẪN tương đối chứ không lưu mã màn hình (`SCR-03`): tài liệu nghiệp
 * vụ định nghĩa màn hình bằng mã, nhưng một mã màn không chứa đủ thông tin để
 * đi tới nơi — bấm vào thông báo phân lớp phải mở đúng LỚP ấy. Việc chọn hình
 * dạng đường dẫn thuộc bên giao diện; chỗ này chỉ giữ đúng một quy ước.
 */
export const NOTIFICATION_LINK = {
  /** Trang chủ theo vai trò, do giao diện tự quyết định đích cuối. */
  home: (): string => '/',
  /** Không gian lớp học chi tiết của một lớp cụ thể (`SCR-03`). */
  classWorkspace: (classId: string): string => `/classes/${classId}`,
} as const;
