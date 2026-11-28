import type { UserRole, UserStatus } from '@/components/admin/AccountBadges';

export interface AdminUserRow {
  id: string;
  name: string;
  /** Nhãn mã định danh hiển thị, ví dụ "MSSV" hoặc "MSG" */
  codeLabel: string;
  code: string;
  /**
   * Mật khẩu khởi tạo/tạm thời — chỉ tồn tại khi tài khoản chờ kích hoạt (hoặc vừa đặt lại trong phiên).
   * Tài khoản đã kích hoạt chỉ lưu hash một chiều ở backend (`password_hash`), không trả plaintext (BR.CPT.02).
   */
  tempPassword?: string;
  email: string;
  role: UserRole;
  unit: string;
  status: UserStatus;
}

/**
 * DỮ LIỆU MẪU lấy từ Figma SCR-AD-01 — chỉ để dựng giao diện.
 * Thay bằng hook gọi API ở `fe/src/api/` (Claude Code) khi backend FC.AUTH.QLT sẵn sàng.
 */
export const MOCK_USERS: AdminUserRow[] = [
  {
    id: '1',
    name: 'Phạm Xuân Tuấn',
    codeLabel: 'MSSV',
    code: '20210001',
    email: 'tuan.px210001@sis.hust.edu.vn',
    role: 'student',
    unit: 'CNTT-K66 • Lớp CS101',
    status: 'active',
  },
  {
    id: '2',
    name: 'Nguyễn Văn An',
    codeLabel: 'MSG',
    code: 'GV0042',
    email: 'an.nguyenvan@hust.edu.vn',
    role: 'instructor',
    unit: 'Bộ môn Khoa học Máy tính',
    status: 'active',
  },
  {
    id: '3',
    name: 'Lê Tuấn Kiệt',
    codeLabel: 'MSSV',
    code: '20210045',
    tempPassword: 'Hn#4Tq9!mW2z',
    email: 'kiet.lt210045@sis.hust.edu.vn',
    role: 'student',
    unit: 'Khoa học Dữ liệu • CS101',
    status: 'pending_activation',
  },
  {
    id: '4',
    name: 'Ngô Văn Vĩnh',
    codeLabel: 'MSSV',
    code: '20210099',
    email: 'vinh.nv210099@sis.hust.edu.vn',
    role: 'student',
    unit: 'CNTT • Đã tạm dừng học',
    status: 'locked',
  },
];
