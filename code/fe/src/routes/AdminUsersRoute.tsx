import { useCallback, useEffect, useMemo, useState } from 'react';
import AdminUsersPage, {
  type AdminUserStats,
  type AdminUsersPagination,
} from '@/pages/admin/AdminUsersPage';
import type { AdminUserRow } from '@/pages/admin/users.mock';
import type { NewUserInput } from '@/components/admin/AddUserDialog';
import {
  createAccount,
  listAccounts,
  lockAccount,
  resetTempPassword,
  suggestTempPassword,
  unlockAccount,
  updateAccount,
  type AccountListItem,
  type AccountStats,
} from '@/api/accounts';
import { listDepartments, type Department } from '@/api/catalog';
import { getCurrentUser } from '@/api/auth';
import { ApiError } from '@/api/client';
import { errorMessage } from '@/api/errors';

/**
 * Nối `SCR-AD-01` với backend — `FC.AUTH.QLT` và `FC.AUTH.CPT`.
 *
 * Tách khỏi `AdminUsersPage` có chủ đích: màn hình chỉ lo dựng hình và nhận dữ
 * liệu qua props, chỗ này lo gọi API và chuyển đổi hình dạng dữ liệu. Nhờ vậy
 * hai bên sửa độc lập được.
 *
 * Lấy một lượt tối đa 100 tài khoản rồi để màn hình tự lọc tại chỗ — đúng cách
 * `AdminUsersPage` đang làm (nó lọc trên mảng `users` bằng `useMemo`). Ở quy mô
 * đồ án thì đủ; khi số tài khoản vượt một trang thật thì phải chuyển việc lọc
 * về máy chủ, và lúc đó màn hình cần thêm một hàm gọi ngược để báo bộ lọc đổi.
 */

const PAGE_SIZE = 100;

/** Nhãn mã định danh theo vai trò — `FC.AUTH.CPT.03`. */
const CODE_LABEL: Record<AccountListItem['role'], string> = {
  student: 'MSSV',
  instructor: 'MSGV',
  admin: 'Mã Admin',
};

function toRow(item: AccountListItem): AdminUserRow {
  return {
    id: item.id,
    name: item.fullName,
    codeLabel: CODE_LABEL[item.role],
    code: item.loginCode,
    // Máy chủ KHÔNG bao giờ trả mật khẩu về (`BR.CPT.02`) — chỉ lưu bản băm một
    // chiều. Ô mật khẩu vì thế luôn hiện dấu chấm; muốn cấp chuỗi mới thì dùng
    // chức năng Đặt lại mật khẩu.
    tempPassword: undefined,
    email: item.email,
    role: item.role,
    unit: item.departmentName,
    status: item.status,
  };
}

function toStats(stats: AccountStats, departmentCount: number): AdminUserStats {
  return {
    total: String(stats.total),
    activeStudents: String(stats.activeStudents),
    instructors: String(stats.instructors),
    instructorNote: `${departmentCount} khoa/viện trong danh mục`,
    pendingActivation: `${stats.pendingActivation} tài khoản`,
  };
}

export default function AdminUsersRoute() {
  const [items, setItems] = useState<AccountListItem[]>([]);
  const [stats, setStats] = useState<AccountStats | null>(null);
  const [totalItems, setTotalItems] = useState(0);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    try {
      const [list, depts] = await Promise.all([
        listAccounts({ pageSize: PAGE_SIZE }),
        listDepartments(),
      ]);
      setItems(list.items);
      setStats(list.stats);
      setTotalItems(list.totalItems);
      setDepartments(depts);
      setError(null);
    } catch (err) {
      // Mã `E-SYS-*` (mạng hỏng, lỗi máy chủ) không nằm trong danh mục sinh từ
      // tài liệu FC, nên `errorMessage` sẽ trả câu chung — đúng hành vi mong
      // muốn: danh mục chỉ giữ câu chữ của các nhánh lỗi NGHIỆP VỤ đã đặc tả.
      setError(errorMessage(err instanceof ApiError ? err.code : 'E-SYS-500'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const rows = useMemo(() => items.map(toRow), [items]);

  const pagination: AdminUsersPagination = {
    from: items.length === 0 ? 0 : 1,
    to: items.length,
    total: totalItems,
    page: 1,
    totalPages: Math.max(1, Math.ceil(totalItems / PAGE_SIZE)),
  };

  /**
   * Cấp phát tài khoản — `FC.AUTH.CPT.CB.05`.
   *
   * Hộp thoại trả về TÊN Khoa/Viện (nó hiển thị tên), còn máy chủ cần MÃ. Tra
   * ngược qua danh mục vừa tải. Không khớp tên thì ném lỗi thay vì đoán bừa một
   * đơn vị — gán nhầm Khoa/Viện là sai dữ liệu học vụ, im lặng còn tệ hơn báo lỗi.
   */
  const handleCreate = useCallback(
    async (input: NewUserInput) => {
      const department = departments.find((d) => d.name === input.unit);
      if (!department) {
        throw { code: 'E-SYS-400' };
      }

      await createAccount({
        role: input.role,
        fullName: input.fullName,
        loginCode: input.identifier,
        email: input.email,
        departmentId: department.id,
        initialPassword: input.initialPassword,
        createWelcomeNotification: input.sendNotice,
      });

      // Danh sách và thẻ thống kê phải đổi theo ngay, không đợi tải lại trang.
      await reload();
    },
    [departments, reload],
  );

  const handleResetPassword = useCallback(
    async (userId: string, tempPassword: string) => {
      await resetTempPassword(userId, tempPassword);
      await reload();
    },
    [reload],
  );

  const handleLockAccount = useCallback(
    async (userId: string, reason?: string) => {
      await lockAccount(userId, reason);
      await reload();
    },
    [reload],
  );

  const handleUnlockAccount = useCallback(
    async (userId: string) => {
      await unlockAccount(userId);
      await reload();
    },
    [reload],
  );

  const handleUpdateAccount = useCallback(
    async (
      userId: string,
      input: { fullName?: string; departmentId?: string; unitName?: string },
    ) => {
      let deptId = input.departmentId;
      if (!deptId && input.unitName) {
        deptId = departments.find((d) => d.name === input.unitName)?.id;
      }
      await updateAccount(userId, {
        fullName: input.fullName,
        departmentId: deptId,
      });
      await reload();
    },
    [departments, reload],
  );

  if (loading) {
    return <p className="p-8 text-sm text-hust-secondary">Đang tải danh sách tài khoản…</p>;
  }

  if (error) {
    return (
      <div className="flex flex-col items-start gap-3 p-8">
        <p className="text-sm text-hust-error">{error}</p>
        <button
          type="button"
          onClick={() => void reload()}
          className="rounded-md border border-hust-subtle bg-white px-3 py-1.5 text-xs font-medium hover:bg-hust-support"
        >
          Thử lại
        </button>
      </div>
    );
  }

  const currentUserId = getCurrentUser()?.id;

  return (
    <AdminUsersPage
      users={rows}
      stats={stats ? toStats(stats, departments.length) : undefined}
      pagination={pagination}
      units={departments.map((d) => d.name)}
      departments={departments}
      currentUserId={currentUserId}
      onCreateUser={handleCreate}
      onSuggestPassword={async () => {
        const res = await suggestTempPassword();
        return res.tempPassword;
      }}
      onResetPassword={handleResetPassword}
      onLockAccount={handleLockAccount}
      onUnlockAccount={handleUnlockAccount}
      onUpdateAccount={handleUpdateAccount}
    />
  );
}
