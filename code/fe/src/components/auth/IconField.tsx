import { useId, useState, type InputHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';
import userIcon from '@/assets/login/user.svg';
import lockIcon from '@/assets/login/lock.svg';
import eyeIcon from '@/assets/login/eye.svg';
import { EyeOff } from 'lucide-react';

interface IconFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'className'> {
  label: string;
  icon: 'user' | 'lock';
  /** Hiện nút ẩn/hiện mật khẩu (FC.AUTH.DNH.02) */
  revealable?: boolean;
  invalid?: boolean;
}

/** Ô nhập có nhãn bắt buộc (*) và biểu tượng đầu dòng — dùng chung cho SCR-01 và hộp thoại đổi mật khẩu lần đầu */
export function IconField({ label, icon, revealable, invalid, id, ...inputProps }: IconFieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const [revealed, setRevealed] = useState(false);

  return (
    <div className="flex w-full flex-col gap-2">
      <div className="flex h-[18px] w-full items-center">
        <label htmlFor={inputId} className="flex-1 text-[13px] font-medium leading-[18px] text-hust-ink">
          {label} <span className="text-hust-error">*</span>
        </label>
      </div>
      <div
        className={cn(
          'flex h-11 w-full items-center gap-2.5 overflow-hidden rounded-md border bg-white pl-3.5 transition-shadow',
          revealable ? 'pr-0' : 'pr-3.5',
          invalid
            ? 'border-hust-error'
            : 'border-hust-line focus-within:border-hust-action focus-within:shadow-[0_0_0_3px_rgba(24,24,27,0.15)]'
        )}
      >
        <img src={icon === 'user' ? userIcon : lockIcon} alt="" className="size-[18px] shrink-0" />
        <input
          id={inputId}
          aria-invalid={invalid || undefined}
          {...inputProps}
          type={revealable && revealed ? 'text' : (inputProps.type ?? 'text')}
          className="min-w-px flex-1 bg-transparent text-sm font-medium leading-[22px] text-hust-ink outline-none placeholder:text-hust-placeholder disabled:cursor-not-allowed"
        />
        {revealable && (
          <button
            type="button"
            onClick={() => setRevealed((v) => !v)}
            aria-label={revealed ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            aria-pressed={revealed}
            className="flex size-11 shrink-0 items-center justify-center outline-none focus-visible:bg-hust-support"
          >
            {revealed ? (
              <EyeOff className="size-[18px] text-hust-placeholder" />
            ) : (
              <img src={eyeIcon} alt="" className="size-[18px]" />
            )}
          </button>
        )}
      </div>
    </div>
  );
}
