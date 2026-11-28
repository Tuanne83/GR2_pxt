import { request } from './client';
import type { UserRole } from './session';

// Danh mục Khoa / Viện thuộc `FC.LMSC.DMH`, nằm ở `./catalog` — biểu mẫu cấp
// phát tài khoản chỉ là một bên dùng nhờ.

/**
 * FC.AUTH.QLT và FC.AUTH.CPT — màn hình Quản trị Người dùng & Tài khoản
 * (`SCR-AD-01`). Toàn bộ điểm cuối dưới đây chỉ Quản trị viên gọi được; vai
 * trò khác nhận `E-AU-08`.
 */

export type AccountStatus = 'active' | 'pending_activation' | 'locked';

export interface AccountListItem {
  id: string;
  loginCode: string;
  fullName: string;
  email: string;
  role: UserRole;
  departmentId: string;
  departmentName: string;
  status: AccountStatus;
  lastLoginAt: string | null;
  tempPasswordExpiresAt: string | null;
  createdAt: string;
}

/** Thẻ thống kê tổng quan — đếm trên TOÀN hệ thống, không đổi theo bộ lọc. */
export interface AccountStats {
  total: number;
  students: number;
  /** Chỉ Sinh viên đang hoạt động — không tính chờ kích hoạt và đã khóa. */
  activeStudents: number;
  instructors: number;
  pendingActivation: number;
  locked: number;
}

export interface AccountList {
  stats: AccountStats;
  items: AccountListItem[];
  totalItems: number;
  page: number;
  pageSize: number;
}

// Khai bằng `type` chứ không phải `interface`: chỉ `type` mới tự khớp với
// `Record<string, ...>` mà `buildQuery` nhận — `interface` thiếu chữ ký chỉ mục
// ngầm nên TypeScript từ chối.
export type ListAccountsQuery = {
  keyword?: string;
  role?: UserRole;
  departmentId?: string;
  status?: AccountStatus;
  page?: number;
  pageSize?: number;
};

/** Tra cứu danh sách — `FC.AUTH.QLT.CB.03`, `CB.04`. Bỏ trống bộ lọc là *Tất cả*. */
export function listAccounts(query: ListAccountsQuery = {}): Promise<AccountList> {
  return request<AccountList>('/admin/accounts', { query });
}

/** Mật khẩu 12 ký tự cho hộp thoại. Không gán cho ai, bấm *Sinh lại* thì gọi lại. */
export function suggestTempPassword(): Promise<{ tempPassword: string }> {
  return request<{ tempPassword: string }>('/admin/accounts/temp-password');
}

export interface CreateAccountInput {
  role: UserRole;
  fullName: string;
  loginCode: string;
  email: string;
  departmentId: string;
  initialPassword: string;
  createWelcomeNotification?: boolean;
}

export interface CreateAccountResult {
  message: string;
  id: string;
  loginCode: string;
  fullName: string;
  email: string;
  role: UserRole;
  departmentName: string;
  status: AccountStatus;
  tempPasswordExpiresAt: string;
  welcomeNotificationCreated: boolean;
}

/**
 * Cấp phát tài khoản đơn lẻ — `FC.AUTH.CPT.CB.05` đến `CB.07`.
 *
 * Phản hồi KHÔNG chứa lại mật khẩu khởi tạo. Giao diện đang giữ chuỗi vừa gửi
 * lên, nên muốn hiện nút *Sao chép thông tin bàn giao* thì dùng chuỗi đó, đừng
 * chờ máy chủ trả về.
 */
export function createAccount(input: CreateAccountInput): Promise<CreateAccountResult> {
  return request<CreateAccountResult>('/admin/accounts', { method: 'POST', body: input });
}

export interface ResetTempPasswordResult {
  message: string;
  loginCode: string;
  tempPasswordExpiresAt: string;
  revokedSessions: number;
}

/**
 * Đặt lại mật khẩu tạm — `FC.AUTH.QLT.CB.05` đến `CB.07`.
 *
 * Tài khoản đích quay về *Chờ kích hoạt* và **mọi phiên đang mở của họ bị thu
 * hồi ngay** (`BR.QLT.01`) — người đó đang dùng dở sẽ bị văng ra.
 */
export function resetTempPassword(
  accountId: string,
  tempPassword: string,
): Promise<ResetTempPasswordResult> {
  return request<ResetTempPasswordResult>(`/admin/accounts/${accountId}/reset-password`, {
    method: 'POST',
    body: { tempPassword },
  });
}

export interface AccountStatusResult {
  message: string;
  loginCode: string;
  statusBefore: AccountStatus;
  statusAfter: AccountStatus;
  revokedSessions: number;
}

/**
 * Khóa tài khoản — `FC.AUTH.QLT.TD.01`.
 *
 * Trả `E-AU-07` khi Quản trị viên tự khóa chính mình, hoặc khi tài khoản là
 * Giảng viên còn phụ trách lớp học phần đang mở. Câu thông báo đã có sẵn số
 * lớp, cứ hiện nguyên văn.
 */
export function lockAccount(accountId: string, reason?: string): Promise<AccountStatusResult> {
  return request<AccountStatusResult>(`/admin/accounts/${accountId}/lock`, {
    method: 'POST',
    body: reason ? { reason } : {},
  });
}

/** Mở khóa — `FC.AUTH.QLT.TD.02`. Trạng thái sau tùy tài khoản đã từng tự đặt mật khẩu hay chưa. */
export function unlockAccount(accountId: string): Promise<AccountStatusResult> {
  return request<AccountStatusResult>(`/admin/accounts/${accountId}/unlock`, { method: 'POST' });
}

export interface UpdateAccountResult {
  message: string;
  loginCode: string;
  fullName: string;
  departmentId: string;
  departmentName: string;
}

/**
 * Sửa thông tin hành chính — `FC.AUTH.QLT.TD.03`.
 *
 * Chỉ nhận Họ và tên cùng Khoa / Viện. Gửi kèm `loginCode` hay `role` sẽ bị máy
 * chủ từ chối thẳng, không bỏ qua im lặng (`BR.QLT.02`).
 */
export function updateAccount(
  accountId: string,
  input: { fullName?: string; departmentId?: string },
): Promise<UpdateAccountResult> {
  return request<UpdateAccountResult>(`/admin/accounts/${accountId}`, {
    method: 'PATCH',
    body: input,
  });
}
