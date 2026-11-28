import { useState, useEffect, type FormEvent } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { IconField } from '@/components/auth/IconField';
import { errorMessage } from '@/api/errors';
import { extractErrorCode } from '@/lib/errors';

interface FirstLoginDialogProps {
  open: boolean;
  /** Gọi khi người dùng gửi mật khẩu mới hợp lệ; ném lỗi có `code` nếu máy chủ từ chối */
  onSubmit?: (newPassword: string) => Promise<void>;
}

/** Hộp thoại bắt buộc đổi mật khẩu lần đầu (FC.AUTH.DMK) — trạng thái First-Time-Password-Change của SCR-01 */
export function FirstLoginDialog({ open, onSubmit }: FirstLoginDialogProps) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setPassword('');
      setConfirm('');
      setError(null);
    }
  }, [open]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return; // P1: Chặn double-submit
    // E-AU-03: 9–64 ký tự, không khoảng trắng, khớp xác nhận
    const valid =
      password.length >= 9 && password.length <= 64 && !/\s/.test(password) && password === confirm;
    if (!valid) {
      setError(errorMessage('E-AU-03'));
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await onSubmit?.(password);
    } catch (err) {
      setError(errorMessage(extractErrorCode(err, 'E-AU-03')));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open}>
      <DialogContent
        hideClose
        onEscapeKeyDown={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
        className="max-w-[400px] gap-6 rounded-xl border-hust-subtle bg-white px-8 py-9 shadow-[0_1px_1.5px_rgba(0,0,0,0.04)]"
      >
        <div className="flex flex-col gap-2 text-left">
          <DialogTitle className="text-2xl font-semibold leading-8 tracking-normal text-hust-ink">
            Đổi mật khẩu lần đầu
          </DialogTitle>
          <DialogDescription className="text-sm leading-5 text-hust-secondary">
            Tài khoản của bạn đang sử dụng mật khẩu mặc định từ Quản trị viên. Vui lòng đặt mật khẩu mới để kích
            hoạt tài khoản.
          </DialogDescription>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
          <div className="flex flex-col gap-4">
            <IconField
              label="Mật khẩu mới"
              icon="lock"
              revealable
              type="password"
              autoComplete="new-password"
              maxLength={64}
              value={password}
              invalid={!!error}
              onChange={(e) => setPassword(e.target.value)}
            />
            <IconField
              label="Xác nhận mật khẩu"
              icon="lock"
              revealable
              type="password"
              autoComplete="new-password"
              maxLength={64}
              value={confirm}
              invalid={!!error}
              onChange={(e) => setConfirm(e.target.value)}
            />
            {error && (
              <p role="alert" className="text-xs leading-4 text-hust-error">
                {error}
              </p>
            )}
          </div>
          <button
            type="submit"
            disabled={loading}
            className="flex h-11 w-full items-center justify-center rounded-md bg-hust-action text-sm font-medium leading-[22px] text-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] outline-none transition-opacity hover:opacity-90 focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.25)] disabled:opacity-70"
          >
            {loading ? 'Đang kích hoạt...' : 'Kích hoạt & Tiếp tục'}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
