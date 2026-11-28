import { useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { getCurrentUser, logout } from '@/api/auth';
import { getInitials } from '@/lib/format';
import { cn } from '@/lib/utils';
import chevron from '@/assets/dashboard/chevron.svg';

export interface UserMenuProps {
  name?: string;
  code?: string;
  roleLabel?: string;
  email?: string;
  avatarLabel?: string;
  /**
   * 'pill': bo tròn đầy đủ cho AppTopNav (giống ảnh chụp)
   * 'compact': avatar tròn + tên cho CourseHeader và AdminTopNav
   */
  variant?: 'pill' | 'compact';
  onLogout?: () => Promise<void> | void;
}

/**
 * Menu người dùng thả xuống ở thanh điều hướng — FC.AUTH.DNH / FC.LMSC.KGL.
 * Hiển thị thông tin phiên hiện tại và nút Đăng xuất.
 */
export function UserMenu({
  name: propName,
  code: propCode,
  roleLabel: propRoleLabel,
  email: propEmail,
  avatarLabel: propAvatarLabel,
  variant = 'pill',
  onLogout,
}: UserMenuProps) {
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const navigate = useNavigate();

  const sessionUser = getCurrentUser();
  const name = propName ?? sessionUser?.fullName ?? 'Người dùng';
  const code = propCode ?? sessionUser?.loginCode;
  const email = propEmail ?? sessionUser?.email;
  const roleLabel =
    propRoleLabel ??
    (sessionUser?.role === 'admin'
      ? 'Quản trị viên'
      : sessionUser?.role === 'instructor'
        ? 'Giảng viên'
        : 'Sinh viên');

  const avatar =
    propAvatarLabel ??
    (sessionUser?.role === 'admin' && name === 'Quản trị viên Hệ thống'
      ? 'AD'
      : getInitials(name, variant === 'pill' ? 'last1' : 'last2'));

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      if (onLogout) {
        await onLogout();
      } else {
        await logout();
      }
    } catch (err) {
      console.warn('Lỗi khi đăng xuất:', err);
    } finally {
      setOpen(false);
      setLoggingOut(false);
      navigate('/', { replace: true });
    }
  }

  return (
    <div ref={rootRef} className="relative">
      {variant === 'pill' ? (
        <button
          type="button"
          aria-expanded={open}
          aria-haspopup="menu"
          aria-controls={menuId}
          aria-label={`Menu tài khoản của ${name}`}
          onClick={() => setOpen((v) => !v)}
          className={cn(
            'flex h-[34px] items-center gap-2 rounded-full border border-hust-subtle bg-hust-page pl-[3px] pr-2.5 outline-none transition-colors hover:bg-hust-support focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.15)]',
            open && 'border-hust-action bg-hust-support',
          )}
        >
          <span className="flex size-[26px] items-center justify-center rounded-full bg-hust-action text-[11px] font-semibold leading-[14px] text-white">
            {avatar}
          </span>
          <span className="text-xs font-medium leading-4 text-hust-ink">
            {name}
            {code ? ` - ${code}` : ''}
          </span>
          {roleLabel && (
            <span className="text-[11px] font-medium leading-[14px] text-hust-secondary">{roleLabel}</span>
          )}
          <img
            src={chevron}
            alt=""
            className={cn('size-3 transition-transform duration-150', open && 'rotate-180')}
          />
        </button>
      ) : (
        <button
          type="button"
          aria-expanded={open}
          aria-haspopup="menu"
          aria-controls={menuId}
          aria-label={`Menu tài khoản của ${name}`}
          onClick={() => setOpen((v) => !v)}
          className={cn(
            'flex items-center gap-2 rounded-full p-1 outline-none hover:bg-hust-support focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.15)]',
            open && 'bg-hust-support',
          )}
        >
          <span className="flex size-8 items-center justify-center rounded-full bg-hust-action text-[11px] font-semibold leading-4 text-white">
            {avatar}
          </span>
          <span className="text-[13px] font-medium leading-5 text-hust-ink">{name}</span>
          <img
            src={chevron}
            alt=""
            className={cn('size-3 transition-transform duration-150', open && 'rotate-180')}
          />
        </button>
      )}

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label="Tùy chọn tài khoản"
          className="absolute right-0 top-[42px] z-50 flex w-[260px] flex-col overflow-hidden rounded-lg border border-hust-subtle bg-white p-1.5 shadow-[0_12px_28px_-8px_rgba(0,0,0,0.18)] animate-in fade-in-0 zoom-in-95 duration-100"
        >
          {/* Header tóm tắt thông tin người dùng */}
          <div className="flex flex-col gap-1 border-b border-hust-support px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-xs font-semibold leading-4 text-hust-ink">{name}</span>
              <span className="flex h-[20px] shrink-0 items-center rounded bg-hust-support px-1.5 text-[10px] font-medium text-hust-secondary">
                {roleLabel}
              </span>
            </div>
            {code && (
              <span className="font-mono text-[11px] leading-4 text-hust-placeholder">
                Mã định danh: {code}
              </span>
            )}
            {email && (
              <span className="truncate text-[11px] leading-4 text-hust-secondary">{email}</span>
            )}
          </div>

          {/* Danh sách hành động */}
          <div className="flex flex-col gap-0.5 pt-1">
            <button
              type="button"
              role="menuitem"
              disabled={loggingOut}
              onClick={() => void handleLogout()}
              className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-xs font-medium text-hust-error transition-colors hover:bg-hust-errorbg focus-visible:bg-hust-errorbg outline-none disabled:opacity-50"
            >
              <LogOut className="size-4 shrink-0" aria-hidden />
              <span>{loggingOut ? 'Đang đăng xuất…' : 'Đăng xuất'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
