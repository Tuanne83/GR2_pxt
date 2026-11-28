import hourglass from '@/assets/admin/hourglass.svg';
import cross from '@/assets/admin/cross.svg';
import { cn } from '@/lib/utils';

export type UserRole = 'student' | 'instructor' | 'admin';
export type UserStatus = 'active' | 'pending_activation' | 'locked';

const ROLE_LABEL: Record<UserRole, string> = {
  student: 'Sinh viên',
  instructor: 'Giảng viên',
  admin: 'Quản trị viên',
};

const base = 'inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] leading-4 whitespace-nowrap';

/** Nhãn vai trò: Giảng viên nổi bật (xanh), còn lại trung tính */
export function RoleBadge({ role }: { role: UserRole }) {
  return (
    <span
      className={cn(
        base,
        role === 'instructor'
          ? 'border-hust-infoborder bg-hust-infobg font-bold text-hust-info'
          : 'border-hust-subtle bg-hust-support font-medium text-hust-secondary'
      )}
    >
      {ROLE_LABEL[role]}
    </span>
  );
}

/** Nhãn trạng thái vòng đời tài khoản (user_status) */
export function StatusBadge({ status }: { status: UserStatus }) {
  if (status === 'active') {
    return (
      <span className={cn(base, 'border-hust-successborder bg-hust-successbg font-bold text-hust-success')}>
        ✓ Đang hoạt động
      </span>
    );
  }
  if (status === 'pending_activation') {
    return (
      <span className={cn(base, 'gap-1 border-hust-warningborder bg-hust-warningbg font-bold text-hust-warningtext')}>
        <img src={hourglass} alt="" className="size-3" />
        Chờ đổi MK lần đầu
      </span>
    );
  }
  return (
    <span className={cn(base, 'gap-1 border-hust-errorborder bg-hust-errorbg font-bold text-hust-error')}>
      <img src={cross} alt="" className="size-2.5" />
      Đã khóa tài khoản
    </span>
  );
}
