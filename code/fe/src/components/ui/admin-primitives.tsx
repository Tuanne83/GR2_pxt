import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import chevron from '@/assets/admin/chevron-down.svg';

/**
 * Bộ thành phần giao diện dùng chung cho các màn hình quản trị và bảng dữ liệu
 * (SCR-AD-01, SCR-AD-02, SCR-03) — tách từ AdminUsersPage theo Mục 2.5 bàn giao.
 */

export interface MetricProps {
  label: string;
  value: string;
  note: string;
  tone?: 'default' | 'success' | 'info' | 'warning';
}

/** Thẻ thống kê KPI chuẩn Warm Obsidian (108px) */
export function Metric({ label, value, note, tone = 'default' }: MetricProps) {
  const warn = tone === 'warning';
  return (
    <div
      className={cn(
        'flex h-[108px] min-w-0 flex-1 flex-col gap-1 rounded-lg border px-5 py-4 tabular-nums',
        warn ? 'border-hust-warningborder bg-hust-warningbg text-hust-warning' : 'border-hust-subtle bg-white',
      )}
    >
      <p className={cn('text-[11px] leading-4', warn ? 'font-bold' : 'font-medium text-hust-placeholder')}>
        {label}
      </p>
      <p
        className={cn(
          'text-[22px] font-bold leading-7',
          !warn && (tone === 'info' ? 'text-hust-info' : tone === 'success' ? 'text-hust-success' : 'text-hust-ink'),
        )}
      >
        {value}
      </p>
      <p
        className={cn(
          'text-[11px] leading-4',
          !warn && (tone === 'success' ? 'text-hust-success' : 'text-hust-secondary'),
        )}
      >
        {note}
      </p>
    </div>
  );
}

export interface FilterSelectProps {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  label: string;
  className?: string;
}

/** Hộp chọn lọc trên thanh công cụ bảng dữ liệu */
export function FilterSelect({ value, onChange, options, label, className }: FilterSelectProps) {
  return (
    <div
      className={cn(
        'relative flex h-8 items-center rounded border border-hust-subtle bg-white focus-within:border-hust-action',
        className,
      )}
    >
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-full appearance-none bg-transparent pl-2.5 pr-8 text-xs leading-4 text-hust-secondary outline-none hover:text-hust-ink"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <img src={chevron} alt="" className="pointer-events-none absolute right-2.5 size-3.5" />
    </div>
  );
}

export interface IconButtonProps {
  title: string;
  /** Đường dẫn SVG hoặc phần tử icon trực tiếp */
  icon?: string;
  children?: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  tone?: 'default' | 'danger';
}

/** Nút thao tác nhanh trên từng dòng bảng (28x28px), hỗ trợ làm mờ kèm tooltip giải thích */
export function IconButton({
  title,
  icon,
  children,
  onClick,
  disabled = false,
  tone = 'default',
}: IconButtonProps) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'flex size-7 shrink-0 items-center justify-center rounded border border-hust-subtle bg-white outline-none transition-colors focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.15)] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-white',
        tone === 'danger'
          ? 'text-hust-secondary hover:border-hust-errorborder hover:bg-hust-errorbg hover:text-hust-error'
          : 'text-hust-secondary hover:bg-hust-support hover:text-hust-ink',
      )}
    >
      {icon ? <img src={icon} alt="" className="size-4" /> : children}
    </button>
  );
}

export interface CheckboxProps {
  checked: boolean;
  onChange: () => void;
  label: string;
  disabled?: boolean;
}

/** Ô tích chọn dòng bảng dữ liệu */
export function Checkbox({ checked, onChange, label, disabled = false }: CheckboxProps) {
  return (
    <input
      type="checkbox"
      aria-label={label}
      checked={checked}
      disabled={disabled}
      onChange={onChange}
      className="size-3.5 cursor-pointer rounded-[3px] border-hust-line accent-hust-action disabled:cursor-not-allowed disabled:opacity-40"
    />
  );
}
