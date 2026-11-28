import { useEffect, useMemo, useState } from 'react';
import { KeyRound } from 'lucide-react';
import { AdminTopNav } from '@/components/admin/AdminTopNav';
import { AddUserDialog, type NewUserInput } from '@/components/admin/AddUserDialog';
import {
  EditUserDialog,
  LockUnlockDialog,
  ResetPasswordDialog,
} from '@/components/admin/UserActionDialogs';
import { RoleBadge, StatusBadge, type UserRole, type UserStatus } from '@/components/admin/AccountBadges';
import { Checkbox, FilterSelect, IconButton, Metric } from '@/components/ui/admin-primitives';
import { MOCK_USERS, type AdminUserRow } from '@/pages/admin/users.mock';
import { getInitials, normalizeVi } from '@/lib/format';
import { cn } from '@/lib/utils';
import searchIcon from '@/assets/admin/search.svg';
import editIcon from '@/assets/admin/edit.svg';
import lockIcon from '@/assets/admin/lock.svg';
import unlockIcon from '@/assets/admin/unlock.svg';
import prevIcon from '@/assets/admin/page-prev.svg';
import nextIcon from '@/assets/admin/page-next.svg';

export interface AdminUserStats {
  total: string;
  activeStudents: string;
  instructors: string;
  instructorNote: string;
  pendingActivation: string;
}

export interface AdminUsersPagination {
  from: number;
  to: number;
  total: number;
  page: number;
  totalPages: number;
}

export interface AdminUsersPageProps {
  users?: AdminUserRow[];
  stats?: AdminUserStats;
  pagination?: AdminUsersPagination;
  /** Danh mục Khoa/Viện đổ vào hộp thoại thêm/sửa người dùng (FC.AUTH.CPT.05, FC.AUTH.QLT.TD.03) */
  units?: string[];
  /** Danh sách Khoa/Viện kèm id để ánh xạ tên -> departmentId khi gọi onUpdateAccount */
  departments?: { id: string; name: string }[];
  /** ID của Quản trị viên đang đăng nhập để làm mờ nút Khóa chính mình (E-AU-07) */
  currentUserId?: string;
  onCreateUser?: (input: NewUserInput) => Promise<void>;
  onSuggestPassword?: () => Promise<string>;
  onResetPassword?: (userId: string, tempPassword: string) => Promise<void>;
  onLockAccount?: (userId: string, reason?: string) => Promise<void>;
  onUnlockAccount?: (userId: string) => Promise<void>;
  onUpdateAccount?: (
    userId: string,
    input: { fullName?: string; departmentId?: string; unitName?: string },
  ) => Promise<void>;
  onPageChange?: (page: number) => void;
}

const DEFAULT_STATS: AdminUserStats = {
  total: '1,420',
  activeStudents: '1,340',
  instructors: '68',
  instructorNote: '14 bộ môn chuyên ngành',
  pendingActivation: '12 tài khoản',
};

const DEFAULT_PAGINATION: AdminUsersPagination = {
  from: 1,
  to: 25,
  total: 1420,
  page: 1,
  totalPages: 57,
};

const DEFAULT_UNITS = ['Trường Công nghệ Thông tin và Truyền thông'];

/** Độ rộng dùng chung cho cả header và cell để tránh lệch cột */
const COL = {
  check: 'w-10',
  name: 'w-[270px]',
  username: 'w-[140px]',
  password: 'w-[170px]',
  email: 'w-[250px]',
  role: 'w-[150px]',
  unit: 'w-[180px]',
  status: 'w-[200px]',
  actions: 'w-[246px]',
} as const;

/** Ô mật khẩu: chỉ bấm xem được mật khẩu khởi tạo/tạm thời; tài khoản đã đổi chỉ lưu hash một chiều (BR.CPT.02) */
function PasswordCell({ tempPassword }: { tempPassword?: string }) {
  const [shown, setShown] = useState(false);

  if (!tempPassword) {
    return (
      <span
        title="Mật khẩu cá nhân đã được mã hóa một chiều. Dùng chức năng Đặt lại mật khẩu (FC.AUTH.QLT) nếu cần cấp mật khẩu tạm mới."
        className="font-mono text-xs leading-4 text-hust-placeholder"
      >
        ••••••••••
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setShown((v) => !v)}
      title={shown ? 'Bấm để ẩn mật khẩu tạm' : 'Bấm để xem mật khẩu khởi tạo tạm thời'}
      className="max-w-full truncate rounded px-1 py-0.5 text-left font-mono text-xs leading-4 outline-none hover:bg-hust-support focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.15)]"
    >
      {shown ? tempPassword : '••••••••••'}
    </button>
  );
}

/** SCR-AD-01 — Quản trị tài khoản & phân quyền người dùng (FC.AUTH.CPT, FC.AUTH.QLT) */
export default function AdminUsersPage({
  users = MOCK_USERS,
  stats = DEFAULT_STATS,
  pagination = DEFAULT_PAGINATION,
  units,
  departments,
  currentUserId,
  onCreateUser,
  onSuggestPassword,
  onResetPassword,
  onLockAccount,
  onUnlockAccount,
  onUpdateAccount,
  onPageChange,
}: AdminUsersPageProps) {
  const [localUsers, setLocalUsers] = useState<AdminUserRow[]>(users);
  const [query, setQuery] = useState('');
  const [role, setRole] = useState<'all' | UserRole>('all');
  const [status, setStatus] = useState<'all' | UserStatus>('all');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [addOpen, setAddOpen] = useState(false);

  // Trạng thái 3 hộp thoại thao tác trên từng dòng (Mục 2.1)
  const [resetTarget, setResetTarget] = useState<AdminUserRow | null>(null);
  const [lockTarget, setLockTarget] = useState<{ user: AdminUserRow; mode: 'lock' | 'unlock' } | null>(null);
  const [editTarget, setEditTarget] = useState<AdminUserRow | null>(null);

  useEffect(() => {
    setLocalUsers(users);
  }, [users]);

  const unitOptions = useMemo(() => {
    if (units && units.length > 0) return units;
    if (departments && departments.length > 0) return departments.map((d) => d.name);
    const set = new Set<string>(DEFAULT_UNITS);
    localUsers.forEach((u) => {
      if (u.unit) set.add(u.unit);
    });
    return Array.from(set);
  }, [units, departments, localUsers]);

  const rows = useMemo(() => {
    const q = normalizeVi(query.trim());
    return localUsers.filter(
      (u) =>
        (role === 'all' || u.role === role) &&
        (status === 'all' || u.status === status) &&
        (!q ||
          normalizeVi(u.name).includes(q) ||
          normalizeVi(u.email).includes(q) ||
          normalizeVi(u.code).includes(q)),
    );
  }, [localUsers, query, role, status]);

  // Xóa các lựa chọn không còn nằm trong tập dòng hiển thị khi bộ lọc thay đổi
  useEffect(() => {
    const visibleIds = new Set(rows.map((r) => r.id));
    setSelected((prev) => {
      if (prev.size === 0) return prev;
      const next = new Set([...prev].filter((id) => visibleIds.has(id)));
      return next.size === prev.size ? prev : next;
    });
  }, [rows]);

  const allSelected = rows.length > 0 && rows.every((r) => selected.has(r.id));
  const toggleAll = () =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (allSelected) {
        rows.forEach((r) => next.delete(r.id));
      } else {
        rows.forEach((r) => next.add(r.id));
      }
      return next;
    });
  const toggleOne = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  async function handleConfirmReset(userId: string, tempPassword: string) {
    if (onResetPassword) {
      await onResetPassword(userId, tempPassword);
      return;
    }
    setLocalUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, status: 'pending_activation', tempPassword } : u)),
    );
  }

  async function handleConfirmLock(userId: string, reason?: string) {
    if (onLockAccount) {
      await onLockAccount(userId, reason);
      return;
    }
    const target = localUsers.find((u) => u.id === userId);
    if (target && (target.id === currentUserId || target.code === 'ADMIN01' || target.role === 'admin')) {
      throw { code: 'E-AU-07' };
    }
    setLocalUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, status: 'locked' } : u)));
  }

  async function handleConfirmUnlock(userId: string) {
    if (onUnlockAccount) {
      await onUnlockAccount(userId);
      return;
    }
    setLocalUsers((prev) =>
      prev.map((u) =>
        u.id === userId
          ? { ...u, status: u.tempPassword ? 'pending_activation' : 'active' }
          : u,
      ),
    );
  }

  async function handleConfirmEdit(userId: string, input: { fullName: string; unit: string }) {
    if (onUpdateAccount) {
      const deptId = departments?.find((d) => d.name === input.unit)?.id;
      await onUpdateAccount(userId, {
        fullName: input.fullName,
        departmentId: deptId,
        unitName: input.unit,
      });
      return;
    }
    setLocalUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, name: input.fullName, unit: input.unit } : u)),
    );
  }

  return (
    <div className="min-h-screen bg-hust-page font-sans text-hust-ink">
      <AdminTopNav />

      <main className="mx-auto flex max-w-[1440px] flex-col gap-4 px-8 pb-10 pt-6">
        <div className="flex h-11 items-center justify-between">
          <div className="flex flex-col gap-1">
            <h1 className="text-xl font-bold leading-6 tracking-[-0.4px]">
              Quản trị Tài khoản &amp; Phân quyền Người dùng
            </h1>
            <p className="text-xs leading-4 text-hust-secondary">
              Cấp phát tài khoản tập trung, quản lý vai trò và trạng thái kích hoạt đổi mật khẩu lần đầu.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="flex h-9 items-center rounded-md bg-hust-action px-4 text-xs font-semibold leading-4 text-white outline-none hover:opacity-90 focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.25)]"
            >
              + Thêm người dùng mới
            </button>
          </div>
        </div>

        <section aria-label="Số liệu tài khoản" className="flex gap-4">
          <Metric label="Tổng số tài khoản" value={stats.total} note="Toàn bộ hệ thống GR2" />
          <Metric
            label="Sinh viên đang hoạt động"
            value={stats.activeStudents}
            note="Đã kích hoạt mật khẩu"
            tone="success"
          />
          <Metric label="Giảng viên phụ trách" value={stats.instructors} note={stats.instructorNote} tone="info" />
          <Metric
            label="Chờ đổi mật khẩu lần đầu"
            value={stats.pendingActivation}
            note="Cần nhắc nhở kích hoạt"
            tone="warning"
          />
        </section>

        <section className="overflow-hidden rounded-lg border border-hust-subtle bg-white">
          <div className="flex h-[52px] items-center justify-between border-b border-hust-subtle px-5">
            <div className="flex items-center gap-3">
              <label className="flex h-8 w-80 items-center gap-2 rounded-md border border-hust-line bg-white px-2.5 focus-within:border-hust-action">
                <img src={searchIcon} alt="" className="size-3.5" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm theo tên, email hoặc MSSV..."
                  className="min-w-0 flex-1 bg-transparent text-xs leading-4 outline-none placeholder:text-hust-placeholder"
                />
              </label>
              <FilterSelect
                label="Lọc theo vai trò"
                value={role}
                onChange={(v) => setRole(v as typeof role)}
                options={[
                  { value: 'all', label: 'Tất cả vai trò (SV, GV, Admin)' },
                  { value: 'student', label: 'Sinh viên' },
                  { value: 'instructor', label: 'Giảng viên' },
                  { value: 'admin', label: 'Quản trị viên' },
                ]}
              />
              <FilterSelect
                label="Lọc theo trạng thái"
                value={status}
                onChange={(v) => setStatus(v as typeof status)}
                options={[
                  { value: 'all', label: 'Tất cả trạng thái' },
                  { value: 'active', label: 'Đang hoạt động' },
                  { value: 'pending_activation', label: 'Chờ đổi MK lần đầu' },
                  { value: 'locked', label: 'Đã khóa tài khoản' },
                ]}
              />
            </div>
            <p className="text-xs leading-4 text-hust-placeholder">Đã chọn: {selected.size} người dùng</p>
          </div>

          <div className="overflow-x-auto">
            <div role="table" aria-label="Danh sách tài khoản" className="min-w-[1500px]">
              <div role="rowgroup">
                <div
                  role="row"
                  className="flex h-10 items-center border-b border-hust-subtle bg-hust-page px-5 text-[11px] font-semibold leading-4 text-hust-placeholder"
                >
                  <div role="columnheader" className={COL.check}>
                    <Checkbox checked={allSelected} onChange={toggleAll} label="Chọn tất cả tài khoản" />
                  </div>
                  <div role="columnheader" className={COL.name}>
                    HỌ VÀ TÊN &amp; MÃ ĐỊNH DANH
                  </div>
                  <div role="columnheader" className={COL.username}>
                    TÊN ĐĂNG NHẬP
                  </div>
                  <div role="columnheader" className={COL.password}>
                    MẬT KHẨU
                  </div>
                  <div role="columnheader" className={COL.email}>
                    EMAIL HỆ THỐNG
                  </div>
                  <div role="columnheader" className={COL.role}>
                    VAI TRÒ (ROLE)
                  </div>
                  <div role="columnheader" className={COL.unit}>
                    KHOA / LỚP HỌC PHẦN
                  </div>
                  <div role="columnheader" className={COL.status}>
                    TRẠNG THÁI TÀI KHOẢN
                  </div>
                  <div role="columnheader" className={cn(COL.actions, 'text-right')}>
                    THAO TÁC
                  </div>
                </div>
              </div>

              <div role="rowgroup">
                {rows.map((u) => {
                  const isSelfAdmin =
                    (currentUserId !== undefined && u.id === currentUserId) ||
                    (currentUserId === undefined && u.role === 'admin' && u.code === 'ADMIN01');

                  return (
                    <div
                      key={u.id}
                      role="row"
                      className="flex h-[58px] items-center border-b border-hust-subtle px-5 hover:bg-hust-page/50"
                    >
                      <div role="cell" className={COL.check}>
                        <Checkbox
                          checked={selected.has(u.id)}
                          onChange={() => toggleOne(u.id)}
                          label={`Chọn ${u.name}`}
                        />
                      </div>
                      <div role="cell" className={cn('flex items-center gap-2.5', COL.name)}>
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-hust-subtle bg-hust-support text-[10px] font-semibold leading-4 text-hust-secondary">
                          {getInitials(u.name, 'last2')}
                        </span>
                        <div className="flex min-w-0 flex-col">
                          <span className="truncate text-[13px] font-semibold leading-5">{u.name}</span>
                          <span className="text-xs leading-4 text-hust-placeholder">
                            • {u.codeLabel}: {u.code}
                          </span>
                        </div>
                      </div>
                      <div role="cell" className={cn('truncate pr-2 font-mono text-xs leading-4', COL.username)}>
                        {u.code}
                      </div>
                      <div role="cell" className={cn('pr-2', COL.password)}>
                        <PasswordCell tempPassword={u.tempPassword} />
                      </div>
                      <div role="cell" className={cn('truncate pr-2 text-xs leading-4', COL.email)}>
                        {u.email}
                      </div>
                      <div role="cell" className={COL.role}>
                        <RoleBadge role={u.role} />
                      </div>
                      <div
                        role="cell"
                        className={cn(
                          'truncate pr-2 text-xs leading-4',
                          COL.unit,
                          u.status === 'locked' ? 'text-hust-placeholder' : 'text-hust-secondary',
                        )}
                      >
                        {u.unit}
                      </div>
                      <div role="cell" className={COL.status}>
                        <StatusBadge status={u.status} />
                      </div>
                      <div role="cell" className={cn('flex items-center justify-end gap-2', COL.actions)}>
                        <IconButton
                          title="Chỉnh sửa Họ tên & Khoa/Viện (FC.AUTH.QLT.TD.03)"
                          icon={editIcon}
                          onClick={() => setEditTarget(u)}
                        />
                        <IconButton
                          title="Đặt lại mật khẩu khởi tạo tạm thời (FC.AUTH.QLT.CB.05)"
                          onClick={() => setResetTarget(u)}
                        >
                          <KeyRound className="size-3.5 text-hust-secondary" />
                        </IconButton>
                        {u.status === 'locked' ? (
                          <IconButton
                            title="Tài khoản đang khóa — bấm để mở khóa (FC.AUTH.QLT.TD.02)"
                            icon={lockIcon}
                            onClick={() => setLockTarget({ user: u, mode: 'unlock' })}
                          />
                        ) : (
                          <IconButton
                            title={
                              isSelfAdmin
                                ? 'Không thể tự khóa tài khoản Quản trị viên đang đăng nhập (E-AU-07)'
                                : 'Tài khoản đang hoạt động — bấm để khóa (FC.AUTH.QLT.TD.01)'
                            }
                            icon={unlockIcon}
                            disabled={isSelfAdmin}
                            onClick={() => setLockTarget({ user: u, mode: 'lock' })}
                          />
                        )}
                      </div>
                    </div>
                  );
                })}

                {rows.length === 0 && (
                  <div className="flex flex-col items-center gap-2 px-5 py-10 text-center">
                    <p className="text-xs leading-4 text-hust-placeholder">
                      Không tìm thấy tài khoản người dùng nào khớp với điều kiện lọc.
                    </p>
                    {(query || role !== 'all' || status !== 'all') && (
                      <button
                        type="button"
                        onClick={() => {
                          setQuery('');
                          setRole('all');
                          setStatus('all');
                        }}
                        className="rounded border border-hust-subtle bg-white px-2.5 py-1 text-xs font-medium text-hust-ink hover:bg-hust-support"
                      >
                        Xóa bộ lọc
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex h-12 items-center justify-between px-5">
            <p className="text-xs leading-4 text-hust-placeholder">
              Hiển thị {pagination.from}–{pagination.to} trong tổng số {pagination.total.toLocaleString('en-US')} tài
              khoản
            </p>
            <nav aria-label="Phân trang" className="flex items-center gap-1.5 text-xs leading-4">
              <button
                type="button"
                aria-label="Trang trước"
                disabled={pagination.page <= 1}
                onClick={() => onPageChange?.(pagination.page - 1)}
                className="flex size-7 items-center justify-center rounded border border-hust-subtle bg-white disabled:opacity-40"
              >
                <img src={prevIcon} alt="" className="size-3" />
              </button>
              {(() => {
                const total = Math.max(1, pagination.totalPages);
                if (total <= 5) {
                  return Array.from({ length: total }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      type="button"
                      aria-current={pagination.page === p ? 'page' : undefined}
                      onClick={() => onPageChange?.(p)}
                      className={cn(
                        'flex size-7 items-center justify-center rounded border',
                        pagination.page === p
                          ? 'border-hust-action bg-hust-action font-semibold text-white'
                          : 'border-hust-subtle bg-white text-hust-secondary hover:bg-hust-support',
                      )}
                    >
                      {p}
                    </button>
                  ));
                }

                const pages: (number | string)[] = [];
                if (pagination.page <= 3) {
                  pages.push(1, 2, 3, '...', total);
                } else if (pagination.page >= total - 2) {
                  pages.push(1, '...', total - 2, total - 1, total);
                } else {
                  pages.push(1, '...', pagination.page, '...', total);
                }

                return pages.map((item, idx) =>
                  typeof item === 'number' ? (
                    <button
                      key={item}
                      type="button"
                      aria-current={pagination.page === item ? 'page' : undefined}
                      onClick={() => onPageChange?.(item)}
                      className={cn(
                        'flex size-7 items-center justify-center rounded border',
                        pagination.page === item
                          ? 'border-hust-action bg-hust-action font-semibold text-white'
                          : 'border-hust-subtle bg-white text-hust-secondary hover:bg-hust-support',
                      )}
                    >
                      {item}
                    </button>
                  ) : (
                    <span key={`dots-${idx}`} className="flex size-7 items-center justify-center text-hust-secondary">
                      …
                    </span>
                  ),
                );
              })()}
              <button
                type="button"
                aria-label="Trang sau"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => onPageChange?.(pagination.page + 1)}
                className="flex size-7 items-center justify-center rounded border border-hust-subtle bg-white disabled:opacity-40"
              >
                <img src={nextIcon} alt="" className="size-3" />
              </button>
            </nav>
          </div>
        </section>
      </main>

      <AddUserDialog open={addOpen} onOpenChange={setAddOpen} units={unitOptions} onSubmit={onCreateUser} />

      <ResetPasswordDialog
        user={resetTarget}
        onOpenChange={(open) => {
          if (!open) setResetTarget(null);
        }}
        onSuggestPassword={onSuggestPassword}
        onConfirm={handleConfirmReset}
      />

      <LockUnlockDialog
        user={lockTarget?.user ?? null}
        mode={lockTarget?.mode ?? 'lock'}
        onOpenChange={(open) => {
          if (!open) setLockTarget(null);
        }}
        onConfirmLock={handleConfirmLock}
        onConfirmUnlock={handleConfirmUnlock}
      />

      <EditUserDialog
        user={editTarget}
        units={unitOptions}
        onOpenChange={(open) => {
          if (!open) setEditTarget(null);
        }}
        onConfirm={handleConfirmEdit}
      />
    </div>
  );
}
