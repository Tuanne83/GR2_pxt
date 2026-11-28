import { useEffect, useId, useRef, useState } from 'react';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Notification } from '@/api/notifications';
import bellIcon from '@/assets/dashboard/bell.svg';

export interface NotificationBellProps {
  /** Số chưa đọc của TOÀN hộp thư — lấy từ máy chủ, đừng đếm `items`. */
  unreadCount: number;
  items: Notification[];
  loading?: boolean;
  error?: string | null;
  /** Gọi mỗi lần mở hộp để nạp danh sách mới nhất. */
  onOpen?: () => void;
  onItemClick?: (item: Notification) => void;
  onMarkAll?: () => void;
}

/** Chuông thông báo nội bộ (FC.LMSC.KGL.TD.02) — con số đỏ + hộp thư thả xuống */
export function NotificationBell({
  unreadCount,
  items,
  loading = false,
  error = null,
  onOpen,
  onItemClick,
  onMarkAll,
}: NotificationBellProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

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

  function toggle() {
    const next = !open;
    setOpen(next);
    if (next) onOpen?.();
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label={`Thông báo nội bộ${unreadCount ? `, ${unreadCount} chưa đọc` : ''}`}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={toggle}
        className="relative size-[34px] rounded-md outline-none hover:bg-hust-support focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.15)]"
      >
        <img src={bellIcon} alt="" className="absolute left-[9px] top-[9px] size-4" />
        {unreadCount > 0 && (
          <span className="absolute left-[18px] top-px flex h-3.5 min-w-3.5 items-center justify-center rounded-[7px] bg-hust-error px-[3px] text-[9px] font-medium leading-3 text-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Hộp thông báo"
          className="absolute right-0 top-[42px] z-40 flex max-h-[460px] w-[380px] flex-col overflow-hidden rounded-lg border border-hust-subtle bg-white shadow-[0_12px_28px_-8px_rgba(0,0,0,0.18)]"
        >
          <div className="flex h-11 shrink-0 items-center justify-between border-b border-hust-subtle px-4">
            <h2 className="text-[13px] font-semibold leading-[18px] text-hust-ink">Thông báo</h2>
            <button
              type="button"
              disabled={unreadCount === 0}
              onClick={onMarkAll}
              className="text-xs font-medium leading-4 text-hust-ink underline outline-none hover:text-hust-action disabled:cursor-not-allowed disabled:no-underline disabled:opacity-40"
            >
              Đánh dấu tất cả đã đọc
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {error ? (
              <p role="alert" className="px-4 py-6 text-center text-xs leading-5 text-hust-error">
                {error}
              </p>
            ) : loading && items.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs leading-5 text-hust-placeholder">Đang tải thông báo…</p>
            ) : items.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs leading-5 text-hust-placeholder">
                Bạn chưa có thông báo nào.
              </p>
            ) : (
              <ul>
                {items.map((n) => (
                  <li key={n.id} className="border-b border-hust-support last:border-b-0">
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        onItemClick?.(n);
                      }}
                      className={cn(
                        'flex w-full gap-3 px-4 py-3 text-left outline-none hover:bg-hust-page focus-visible:bg-hust-page',
                        !n.isRead && 'bg-hust-infobg/50',
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn(
                          'mt-1.5 size-2 shrink-0 rounded-full',
                          n.isRead ? 'bg-transparent' : 'bg-hust-info',
                        )}
                      />
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span
                          className={cn(
                            'text-[13px] leading-[18px] text-hust-ink',
                            n.isRead ? 'font-normal' : 'font-semibold',
                          )}
                        >
                          {n.title}
                        </span>
                        <span className="line-clamp-2 text-xs leading-[18px] text-hust-secondary">{n.content}</span>
                        <span className="text-[11px] leading-4 text-hust-placeholder">
                          {n.classCode ? `${n.classCode} • ` : ''}
                          {formatDateTime(n.createdAt)}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
