import { useEffect, useRef } from 'react';
import wordmark from '@/assets/dashboard/hust-wordmark-dark.svg';
import chevron from '@/assets/dashboard/chevron.svg';
import searchIcon from '@/assets/dashboard/search.svg';
import { NotificationBell, type NotificationBellProps } from '@/components/layout/NotificationBell';
import { UserMenu } from '@/components/layout/UserMenu';

export interface NavUser {
  name: string;
  /** MSSV / MSGV hiển thị cạnh tên */
  code?: string;
  roleLabel: string;
  email?: string;
}

interface AppTopNavProps {
  user: NavUser;
  /** Chỉ hiện nhãn học kỳ khi có giá trị — bộ chọn kỳ nằm ở thân trang */
  semester?: string;
  /** Có `notifications` thì chuông mở hộp thư thật; không thì chỉ hiện con số */
  notifications?: NotificationBellProps;
  unreadCount?: number;
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
}

/** Thanh điều hướng chung cho Sinh viên và Giảng viên (SCR-02, SCR-03) */
export function AppTopNav({
  user,
  semester,
  notifications,
  unreadCount = 0,
  searchQuery = '',
  onSearchChange,
}: AppTopNavProps) {
  const searchRef = useRef<HTMLInputElement>(null);

  // ⌘K / Ctrl+K đưa con trỏ vào ô tìm kiếm toàn cục
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <header className="flex h-14 items-center justify-between border-b border-hust-subtle bg-white px-8">
      <div className="flex h-[34px] items-center gap-3.5">
        <img src={wordmark} alt="HUST" className="h-7 w-[142px]" />
        <span className="text-[13px] font-semibold leading-[18px] tracking-[0.65px] text-hust-ink">
          HỌC TẬP &amp; KHẢO THÍ SỐ
        </span>
        {semester && (
          <>
            <span className="h-4 w-px bg-hust-subtle" aria-hidden />
            <button
              type="button"
              className="flex h-7 items-center gap-2 rounded bg-hust-support px-2.5 text-xs font-medium leading-4 text-hust-ink outline-none hover:bg-hust-subtle focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.15)]"
            >
              {semester}
              <img src={chevron} alt="" className="size-3" />
            </button>
          </>
        )}
      </div>

      <label className="flex h-[34px] w-[380px] items-center gap-2 rounded-md border border-hust-subtle bg-hust-page px-3 focus-within:border-hust-action">
        <img src={searchIcon} alt="" className="size-[15px]" />
        <input
          ref={searchRef}
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange?.(e.target.value)}
          placeholder="Tìm kiếm môn học, mã lớp, tài liệu..."
          className="min-w-0 flex-1 bg-transparent text-xs leading-[18px] outline-none placeholder:text-hust-placeholder"
        />
        <kbd className="flex h-[22px] items-center rounded-[3px] border border-hust-subtle px-[5px] font-sans text-[11px] font-medium leading-[14px] text-hust-placeholder">
          ⌘K
        </kbd>
      </label>

      <div className="flex h-[34px] items-center gap-3">
        <NotificationBell
          {...(notifications ?? { items: [] })}
          unreadCount={notifications?.unreadCount ?? unreadCount}
        />
        <UserMenu
          name={user.name}
          code={user.code}
          roleLabel={user.roleLabel}
          email={user.email}
          variant="pill"
        />
      </div>
    </header>
  );
}
