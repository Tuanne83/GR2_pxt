import type { ReactNode } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import closeIcon from '@/assets/admin/close.svg';

/**
 * Khung hộp thoại dùng chung cho các biểu mẫu của SCR-03 và SCR-AD-03: cùng
 * tiêu đề 56px, nút đóng duy nhất, nội dung cuộn trong `90vh` như
 * `OpenCourseClassDialog`.
 */
export function ModalShell({
  open,
  onOpenChange,
  title,
  description,
  widthClass = 'w-[520px]',
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  widthClass?: string;
  children: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        hideClose
        className={cn(
          'flex max-h-[90vh] max-w-[95vw] flex-col gap-0 overflow-hidden rounded-xl border border-hust-subtle bg-white p-0 shadow-[0_25px_50px_-12px_rgba(0,0,0,0.25)]',
          widthClass,
        )}
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-hust-subtle bg-[#fcfcfb] px-6">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <DialogTitle className="text-base font-bold leading-5 text-hust-ink">{title}</DialogTitle>
            <DialogDescription className="truncate text-xs leading-4 text-hust-secondary">
              {description}
            </DialogDescription>
          </div>
          <button
            type="button"
            aria-label="Đóng hộp thoại"
            onClick={() => onOpenChange(false)}
            className="flex size-[30px] shrink-0 items-center justify-center rounded-md outline-none hover:bg-hust-support focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.15)]"
          >
            <img src={closeIcon} alt="" className="size-3.5" />
          </button>
        </div>
        {children}
      </DialogContent>
    </Dialog>
  );
}

export const fieldClass = (invalid?: boolean) =>
  cn(
    'w-full rounded-md border bg-white px-3 text-xs leading-4 text-hust-ink outline-none placeholder:text-hust-placeholder disabled:bg-hust-support',
    invalid ? 'border-hust-error' : 'border-hust-line focus:border-hust-action',
  );

export function FieldLabel({ htmlFor, children }: { htmlFor: string; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="text-xs font-semibold leading-4 text-hust-ink">
      {children}
    </label>
  );
}

export function ErrorBanner({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="rounded-md border border-hust-errorborder bg-hust-errorbg px-3 py-2 text-xs leading-4 text-hust-error"
    >
      {message}
    </div>
  );
}

export function PrimaryButton({
  children,
  disabled,
  type = 'button',
  onClick,
  tone = 'primary',
}: {
  children: ReactNode;
  disabled?: boolean;
  type?: 'button' | 'submit';
  onClick?: () => void;
  tone?: 'primary' | 'danger';
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'flex h-9 items-center justify-center gap-1.5 rounded-md px-4 text-xs font-medium leading-4 text-white outline-none hover:opacity-90 focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.25)] disabled:cursor-not-allowed disabled:opacity-50',
        tone === 'danger' ? 'bg-hust-error' : 'bg-hust-action',
      )}
    >
      {children}
    </button>
  );
}

export function SecondaryButton({
  children,
  disabled,
  onClick,
}: {
  children: ReactNode;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="flex h-9 items-center justify-center rounded-md border border-hust-line bg-white px-4 text-xs font-medium leading-4 text-hust-ink outline-none hover:bg-hust-support focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.15)] disabled:cursor-not-allowed disabled:opacity-50"
    >
      {children}
    </button>
  );
}
