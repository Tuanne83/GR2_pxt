import { useEffect, useId, useState, type FormEvent } from 'react';
import { Check, Copy, RotateCcw } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { RoleBadge } from '@/components/admin/AccountBadges';
import type { AdminUserRow } from '@/pages/admin/users.mock';
import { errorMessage } from '@/api/errors';
import { extractErrorCode } from '@/lib/errors';
import { cn } from '@/lib/utils';
import closeIcon from '@/assets/admin/close.svg';
import chevron from '@/assets/admin/chevron-down-sm.svg';

/** Sinh mật khẩu tạm 12 ký tự đạt chuẩn BR-04 khi không truyền onSuggestPassword */
export function generateLocalTempPassword(): string {
  const sets = ['ABCDEFGHJKLMNPQRSTUVWXYZ', 'abcdefghijkmnopqrstuvwxyz', '23456789', '!@#$%&*?'];
  const all = sets.join('');
  const rand = (n: number) => {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0] % n;
  };
  const chars = sets.map((s) => s[rand(s.length)]);
  while (chars.length < 12) chars.push(all[rand(all.length)]);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

// ──────────────── 1. Hộp thoại Đặt lại mật khẩu tạm (FC.AUTH.QLT.CB.05..07) ────────────────

interface ResetPasswordDialogProps {
  user: AdminUserRow | null;
  onOpenChange: (open: boolean) => void;
  onSuggestPassword?: () => Promise<string>;
  onConfirm?: (userId: string, tempPassword: string) => Promise<void>;
}

export function ResetPasswordDialog({
  user,
  onOpenChange,
  onSuggestPassword,
  onConfirm,
}: ResetPasswordDialogProps) {
  const baseId = useId();
  const [tempPassword, setTempPassword] = useState('');
  const [copied, setCopied] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function loadSuggestion() {
    setCopied(false);
    setError(null);
    if (onSuggestPassword) {
      try {
        const next = await onSuggestPassword();
        setTempPassword(next);
        return;
      } catch {
        // Rơi xuống bộ sinh cục bộ nếu máy chủ chưa phản hồi
      }
    }
    setTempPassword(generateLocalTempPassword());
  }

  useEffect(() => {
    if (!user) return;
    setDone(false);
    setLoading(false);
    void loadSuggestion();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  async function handleCopy() {
    if (!user || !tempPassword) return;
    try {
      await navigator.clipboard.writeText(
        `Tài khoản: ${user.code} (${user.email})\nMật khẩu tạm thời: ${tempPassword}`,
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user || loading) return;
    setError(null);

    // FC.AUTH.QLT.NL.02: 9-64 ký tự và không chứa khoảng trắng -> E-AU-03
    if (tempPassword.length < 9 || tempPassword.length > 64 || /\s/.test(tempPassword)) {
      setError(errorMessage('E-AU-03'));
      return;
    }

    setLoading(true);
    try {
      await onConfirm?.(user.id, tempPassword);
      setDone(true);
    } catch (err) {
      const code = extractErrorCode(err);
      setError(errorMessage(code ?? 'E-AU-03'));
    } finally {
      setLoading(false);
    }
  }

  const open = user !== null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        hideClose
        aria-describedby={`${baseId}-desc`}
        className="w-[480px] max-w-[95vw] gap-0 overflow-hidden rounded-xl border border-hust-subtle bg-white p-0 shadow-[0_25px_50px_-12px_rgba(0,0,0,0.25)]"
      >
        <div className="flex h-14 items-center justify-between border-b border-hust-subtle bg-[#fcfcfb] px-6">
          <div className="flex flex-col gap-0.5">
            <DialogTitle className="text-base font-bold leading-5 text-hust-ink">
              Đặt lại mật khẩu khởi tạo tạm thời
            </DialogTitle>
            <DialogDescription id={`${baseId}-desc`} className="text-xs leading-4 text-hust-secondary">
              {user ? `${user.name} (${user.codeLabel}: ${user.code})` : ''}
            </DialogDescription>
          </div>
          <button
            type="button"
            aria-label="Đóng hộp thoại"
            onClick={() => onOpenChange(false)}
            className="flex size-7 items-center justify-center rounded-md outline-none hover:bg-hust-support"
          >
            <img src={closeIcon} alt="" className="size-3.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4 px-6 py-5">
          {error && (
            <div
              role="alert"
              className="rounded-md border border-hust-errorborder bg-hust-errorbg px-3 py-2 text-xs leading-4 text-hust-error"
            >
              {error}
            </div>
          )}

          {done ? (
            <div
              role="status"
              className="flex flex-col gap-3 rounded-lg border border-hust-successborder bg-hust-successbg p-4"
            >
              <p className="text-xs font-semibold leading-4 text-hust-success">
                Đã đặt lại mật khẩu tạm thành công cho tài khoản {user?.code}!
              </p>
              <div className="flex items-center justify-between rounded border border-hust-subtle bg-white px-3 py-2 font-mono text-xs text-hust-ink">
                <span>{tempPassword}</span>
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className="flex items-center gap-1 rounded bg-hust-action px-2.5 py-1 font-sans text-[11px] font-semibold text-white hover:opacity-90"
                >
                  {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
                  {copied ? 'Đã sao chép' : 'Sao chép thông tin bàn giao'}
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="rounded-lg border border-hust-warningborder bg-hust-warningbg px-3.5 py-2.5 text-xs leading-4 text-hust-warningtext">
                <strong className="font-semibold text-hust-warning">Lưu ý hiệu lực tức thì (BR.QLT.01):</strong>{' '}
                Tài khoản sẽ chuyển về trạng thái <strong>Chờ kích hoạt</strong> (hiệu lực 30 ngày) và{' '}
                <strong>mọi phiên đăng nhập đang mở của người dùng này sẽ bị thu hồi ngay lập tức</strong>.
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor={`${baseId}-pw`} className="text-xs font-semibold leading-4 text-hust-ink">
                  Mật khẩu tạm thời mới (9–64 ký tự, không khoảng trắng) *
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id={`${baseId}-pw`}
                    value={tempPassword}
                    disabled={loading}
                    onChange={(e) => {
                      setTempPassword(e.target.value);
                      setError(null);
                    }}
                    aria-invalid={Boolean(error) || undefined}
                    className={cn(
                      'h-9 min-w-0 flex-1 rounded-md border bg-white px-3 font-mono text-xs leading-4 text-hust-ink outline-none',
                      error ? 'border-hust-error' : 'border-hust-line focus:border-hust-action',
                    )}
                  />
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => void loadSuggestion()}
                    className="flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-hust-subtle bg-white px-2.5 text-xs font-medium text-hust-ink outline-none hover:bg-hust-support"
                  >
                    <RotateCcw className="size-3.5" />
                    Sinh lại
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => void handleCopy()}
                    className="flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-hust-subtle bg-white px-2.5 text-xs font-medium text-hust-ink outline-none hover:bg-hust-support"
                  >
                    {copied ? <Check className="size-3.5 text-hust-success" /> : <Copy className="size-3.5" />}
                    {copied ? 'Đã chép' : 'Sao chép'}
                  </button>
                </div>
              </div>
            </>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-hust-subtle pt-3.5">
            <button
              type="button"
              disabled={loading}
              onClick={() => onOpenChange(false)}
              className="flex h-9 items-center justify-center rounded-md border border-hust-subtle bg-white px-3.5 text-xs font-medium text-hust-secondary hover:bg-hust-support"
            >
              {done ? 'Đóng' : 'Hủy bỏ'}
            </button>
            {!done && (
              <button
                type="submit"
                disabled={loading}
                className="flex h-9 items-center justify-center rounded-md bg-hust-action px-4 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
              >
                Xác nhận đặt lại mật khẩu
              </button>
            )}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ──────────────── 2. Hộp thoại Khóa / Mở khóa tài khoản (FC.AUTH.QLT.TD.01..02) ────────────────

interface LockUnlockDialogProps {
  user: AdminUserRow | null;
  mode: 'lock' | 'unlock';
  onOpenChange: (open: boolean) => void;
  onConfirmLock?: (userId: string, reason?: string) => Promise<void>;
  onConfirmUnlock?: (userId: string) => Promise<void>;
}

const MAX_REASON_LEN = 350;

export function LockUnlockDialog({
  user,
  mode,
  onOpenChange,
  onConfirmLock,
  onConfirmUnlock,
}: LockUnlockDialogProps) {
  const baseId = useId();
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    setReason('');
    setError(null);
    setLoading(false);
  }, [user, mode]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user || loading) return;
    setError(null);
    setLoading(true);
    try {
      if (mode === 'lock') {
        await onConfirmLock?.(user.id, reason.trim() || undefined);
      } else {
        await onConfirmUnlock?.(user.id);
      }
      onOpenChange(false);
    } catch (err) {
      // Nếu máy chủ trả E-AU-07 đã gắn sẵn số lớp {K}, ưu tiên dùng err.message nguyên văn từ máy chủ
      const serverMsg =
        err && typeof err === 'object' && 'message' in err && typeof err.message === 'string' && err.message
          ? err.message
          : null;
      const code = extractErrorCode(err);
      setError(serverMsg ?? errorMessage(code ?? 'E-AU-07'));
    } finally {
      setLoading(false);
    }
  }

  const open = user !== null;
  const isLock = mode === 'lock';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        hideClose
        aria-describedby={`${baseId}-desc`}
        className="w-[460px] max-w-[95vw] gap-0 overflow-hidden rounded-xl border border-hust-subtle bg-white p-0 shadow-[0_25px_50px_-12px_rgba(0,0,0,0.25)]"
      >
        <div className="flex h-14 items-center justify-between border-b border-hust-subtle bg-[#fcfcfb] px-6">
          <div className="flex flex-col gap-0.5">
            <DialogTitle className="text-base font-bold leading-5 text-hust-ink">
              {isLock ? 'Xác nhận khóa tài khoản' : 'Xác nhận mở khóa tài khoản'}
            </DialogTitle>
            <DialogDescription id={`${baseId}-desc`} className="text-xs leading-4 text-hust-secondary">
              {user ? `${user.name} (${user.codeLabel}: ${user.code})` : ''}
            </DialogDescription>
          </div>
          <button
            type="button"
            aria-label="Đóng hộp thoại"
            onClick={() => onOpenChange(false)}
            className="flex size-7 items-center justify-center rounded-md outline-none hover:bg-hust-support"
          >
            <img src={closeIcon} alt="" className="size-3.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4 px-6 py-5">
          {error && (
            <div
              role="alert"
              className="rounded-md border border-hust-errorborder bg-hust-errorbg px-3 py-2 text-xs leading-4 text-hust-error"
            >
              {error}
            </div>
          )}

          {isLock ? (
            <>
              <p className="text-xs leading-5 text-hust-secondary">
                Khi khóa tài khoản, hệ thống sẽ chuyển trạng thái sang <strong className="text-hust-ink">Đã khóa</strong>{' '}
                và <strong className="text-hust-ink">ngắt hiệu lực tức thì mọi phiên đăng nhập đang mở</strong> của tài
                khoản này trên toàn hệ thống.
              </p>
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor={`${baseId}-reason`} className="text-xs font-semibold leading-4 text-hust-ink">
                    Lý do khóa tài khoản (tùy chọn)
                  </label>
                  <span className="text-[11px] tabular-nums text-hust-placeholder">
                    {reason.length}/{MAX_REASON_LEN}
                  </span>
                </div>
                <textarea
                  id={`${baseId}-reason`}
                  rows={3}
                  maxLength={MAX_REASON_LEN}
                  disabled={loading}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Nhập lý do khóa để lưu vào nhật ký kiểm toán..."
                  className="w-full resize-none rounded-md border border-hust-line bg-white px-3 py-2 text-xs leading-4 text-hust-ink outline-none placeholder:text-hust-placeholder focus:border-hust-action"
                />
              </div>
            </>
          ) : (
            <p className="text-xs leading-5 text-hust-secondary">
              Tài khoản sẽ được khôi phục về trạng thái <strong className="text-hust-ink">Đang hoạt động</strong> (nếu
              đã từng kích hoạt mật khẩu cá nhân) hoặc <strong className="text-hust-ink">Chờ kích hoạt</strong> kèm hạn
              30 ngày mới (`FC.AUTH.QLT.TD.02`).
            </p>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-hust-subtle pt-3.5">
            <button
              type="button"
              disabled={loading}
              onClick={() => onOpenChange(false)}
              className="flex h-9 items-center justify-center rounded-md border border-hust-subtle bg-white px-3.5 text-xs font-medium text-hust-secondary hover:bg-hust-support"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={loading}
              className={cn(
                'flex h-9 items-center justify-center rounded-md px-4 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50',
                isLock ? 'bg-hust-error' : 'bg-hust-action',
              )}
            >
              {isLock ? 'Xác nhận khóa tài khoản' : 'Xác nhận mở khóa'}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ──────────────── 3. Hộp thoại Chỉnh sửa thông tin hành chính (FC.AUTH.QLT.TD.03) ────────────────

interface EditUserDialogProps {
  user: AdminUserRow | null;
  units: string[];
  onOpenChange: (open: boolean) => void;
  onConfirm?: (userId: string, input: { fullName: string; unit: string }) => Promise<void>;
}

export function EditUserDialog({ user, units, onOpenChange, onConfirm }: EditUserDialogProps) {
  const baseId = useId();
  const [fullName, setFullName] = useState('');
  const [unit, setUnit] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    setFullName(user.name);
    setUnit(user.unit || units[0] || '');
    setError(null);
    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user || loading) return;
    if (!fullName.trim()) {
      setError('Họ và tên không được để trống.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await onConfirm?.(user.id, { fullName: fullName.trim(), unit });
      onOpenChange(false);
    } catch (err) {
      const code = extractErrorCode(err);
      setError(errorMessage(code ?? 'E-SYS-500'));
    } finally {
      setLoading(false);
    }
  }

  const open = user !== null;
  const availableUnits = user && user.unit && !units.includes(user.unit) ? [user.unit, ...units] : units;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        hideClose
        aria-describedby={`${baseId}-desc`}
        className="w-[460px] max-w-[95vw] gap-0 overflow-hidden rounded-xl border border-hust-subtle bg-white p-0 shadow-[0_25px_50px_-12px_rgba(0,0,0,0.25)]"
      >
        <div className="flex h-14 items-center justify-between border-b border-hust-subtle bg-[#fcfcfb] px-6">
          <div className="flex flex-col gap-0.5">
            <DialogTitle className="text-base font-bold leading-5 text-hust-ink">
              Chỉnh sửa thông tin hành chính
            </DialogTitle>
            <DialogDescription id={`${baseId}-desc`} className="text-xs leading-4 text-hust-secondary">
              Chỉ cập nhật Họ tên và Khoa/Viện để bảo toàn định danh học vụ (BR.QLT.02).
            </DialogDescription>
          </div>
          <button
            type="button"
            aria-label="Đóng hộp thoại"
            onClick={() => onOpenChange(false)}
            className="flex size-7 items-center justify-center rounded-md outline-none hover:bg-hust-support"
          >
            <img src={closeIcon} alt="" className="size-3.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3.5 px-6 py-5">
          {error && (
            <div
              role="alert"
              className="rounded-md border border-hust-errorborder bg-hust-errorbg px-3 py-2 text-xs leading-4 text-hust-error"
            >
              {error}
            </div>
          )}

          {user && (
            <div className="grid grid-cols-2 gap-3 rounded-lg border border-hust-subtle bg-hust-page p-3">
              <div className="flex flex-col gap-1">
                <span className="text-[11px] font-medium text-hust-placeholder">
                  Mã định danh ({user.codeLabel})
                </span>
                <span className="font-mono text-xs font-semibold text-hust-ink">{user.code}</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[11px] font-medium text-hust-placeholder">Vai trò hệ thống</span>
                <div>
                  <RoleBadge role={user.role} />
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${baseId}-name`} className="text-xs font-semibold leading-4 text-hust-ink">
              Họ và tên *
            </label>
            <input
              id={`${baseId}-name`}
              value={fullName}
              disabled={loading}
              onChange={(e) => setFullName(e.target.value)}
              className="h-9 w-full rounded-md border border-hust-line bg-white px-3 text-xs leading-4 text-hust-ink outline-none focus:border-hust-action"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${baseId}-unit`} className="text-xs font-semibold leading-4 text-hust-ink">
              Khoa / Viện trực thuộc *
            </label>
            <div className="relative">
              <select
                id={`${baseId}-unit`}
                value={unit}
                disabled={loading}
                onChange={(e) => setUnit(e.target.value)}
                className="h-9 w-full appearance-none rounded-md border border-hust-line bg-white pl-3 pr-8 text-xs leading-4 text-hust-ink outline-none focus:border-hust-action"
              >
                {availableUnits.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
              <img
                src={chevron}
                alt=""
                className="pointer-events-none absolute right-3 top-1/2 size-3 -translate-y-1/2"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-hust-subtle pt-3.5">
            <button
              type="button"
              disabled={loading}
              onClick={() => onOpenChange(false)}
              className="flex h-9 items-center justify-center rounded-md border border-hust-subtle bg-white px-3.5 text-xs font-medium text-hust-secondary hover:bg-hust-support"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex h-9 items-center justify-center rounded-md bg-hust-action px-4 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
            >
              Lưu thay đổi
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
