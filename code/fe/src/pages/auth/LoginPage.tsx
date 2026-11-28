import { useState, type FormEvent } from 'react';
import { IconField } from '@/components/auth/IconField';
import { FirstLoginDialog } from '@/components/auth/FirstLoginDialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { errorMessage } from '@/api/errors';
import { extractErrorCode } from '@/lib/errors';
import wordmark from '@/assets/login/hust-wordmark.svg';
import checkIcon from '@/assets/login/check.svg';
import spinnerIcon from '@/assets/login/spinner.svg';

export interface LoginCredentials {
  identifier: string;
  password: string;
  remember: boolean;
}

export interface LoginResult {
  /** Tài khoản `pending_activation` còn hạn → buộc sang FC.AUTH.DMK */
  requirePasswordChange?: boolean;
}

interface LoginPageProps {
  /**
   * Gọi API đăng nhập. Ném lỗi có `code` (E-AU-01, E-AU-02, ...) khi thất bại.
   * Lớp gọi API thuộc `fe/src/api/` (Claude Code) — chưa có nên mặc định trả E-AU-01.
   */
  onLogin?: (credentials: LoginCredentials) => Promise<LoginResult | void>;
  onActivate?: (newPassword: string) => Promise<void>;
  /** Gọi khi đăng nhập thành công và không cần đổi mật khẩu lần đầu */
  onSuccess?: () => void;
}

const NOT_WIRED = async () => {
  throw { code: 'E-AU-01' };
};

/** SCR-01 — Màn hình Đăng nhập (FC.AUTH.DNH) */
export default function LoginPage({ onLogin = NOT_WIRED, onActivate, onSuccess }: LoginPageProps) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emptyField, setEmptyField] = useState<'identifier' | 'password' | 'both' | null>(null);
  const [loading, setLoading] = useState(false);
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [activationOpen, setActivationOpen] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    const id = identifier.trim();

    // FC.AUTH.DNH.NL.01 — chặn gửi khi bỏ trống, viền đỏ ô còn trống
    if (!id || !password) {
      setEmptyField(!id && !password ? 'both' : !id ? 'identifier' : 'password');
      setError('Vui lòng nhập đầy đủ Email/Mã định danh và Mật khẩu.');
      return;
    }

    setEmptyField(null);
    setError(null);
    setLoading(true);
    try {
      const result = await onLogin({ identifier: id, password, remember });
      if (result && result.requirePasswordChange) {
        setActivationOpen(true);
      } else {
        onSuccess?.();
      }
    } catch (err) {
      // NL.02 — xóa trống ô mật khẩu, thông báo theo mã lỗi
      setPassword('');
      setError(errorMessage(extractErrorCode(err, 'E-AU-01')));
    } finally {
      setLoading(false);
    }
  }

  const serverError = error !== null && emptyField === null;
  const idInvalid = serverError || emptyField === 'identifier' || emptyField === 'both';
  const pwInvalid = serverError || emptyField === 'password' || emptyField === 'both';

  return (
    <main className="flex min-h-screen bg-hust-page font-sans">
      {/* Cột giới thiệu — ẩn trên màn hình hẹp */}
      <aside className="hidden w-[605px] shrink-0 flex-col gap-12 bg-hust-action px-12 py-16 lg:flex">
        <div className="flex flex-col gap-7">
          <img src={wordmark} alt="HUST" className="h-[30.4px] w-[154px]" />
          <p className="text-sm font-medium leading-[22px] tracking-[0.7px] text-hust-subtle">
            CỔNG HỌC TẬP &amp; KHẢO THÍ SỐ
          </p>
        </div>
        <div className="flex flex-col gap-6">
          <h2 className="text-[28px] font-semibold leading-[38px] tracking-[-0.56px] text-hust-ondark">
            Nền tảng Tích hợp AI theo Kiến trúc Microservice
          </h2>
          <p className="text-sm leading-[22px] text-hust-muted">
            Hệ thống quản lý học phần, hỗ trợ giảng viên biên soạn - chấm điểm tự động và đồng hành cá nhân hóa lộ
            trình học tập cho sinh viên.
          </p>
        </div>
      </aside>

      <section className="flex flex-1 items-center justify-center px-4 py-10">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex w-full max-w-[400px] flex-col gap-6 rounded-xl border border-hust-subtle bg-white px-8 py-9 shadow-[0_1px_1.5px_rgba(0,0,0,0.04)]"
        >
          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-semibold leading-8 text-hust-ink">Đăng nhập hệ thống</h1>
            <p className="text-sm leading-5 text-hust-secondary">
              Sử dụng tài khoản nội bộ do Quản trị viên (Admin) cấp để truy cập.
            </p>
          </div>

          <div className="flex flex-col gap-4">
            <IconField
              label="Tên đăng nhập hoặc Mã số"
              icon="user"
              type="text"
              autoComplete="username"
              maxLength={150}
              placeholder="vd: 20236010, CB1024 hoặc admin"
              value={identifier}
              invalid={idInvalid}
              disabled={loading}
              onChange={(e) => setIdentifier(e.target.value)}
            />
            <div className="flex flex-col gap-1.5">
              <IconField
                label="Mật khẩu"
                icon="lock"
                revealable
                type="password"
                autoComplete="current-password"
                maxLength={64}
                placeholder="••••••••••••"
                value={password}
                invalid={pwInvalid}
                disabled={loading}
                onChange={(e) => setPassword(e.target.value)}
              />
              <div className="flex justify-end pt-0.5">
                <button
                  type="button"
                  onClick={() => setRecoveryOpen(true)}
                  className="text-[13px] font-medium leading-[18px] text-hust-ink underline outline-none hover:text-hust-action focus-visible:rounded-md focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.15)]"
                >
                  Quên mật khẩu?
                </button>
              </div>
            </div>

            {error && (
              <p role="alert" className="text-xs leading-4 text-hust-error">
                {error}
              </p>
            )}

            <label className="flex h-9 cursor-pointer items-center gap-2.5">
              <input
                type="checkbox"
                checked={remember}
                disabled={loading}
                onChange={(e) => setRemember(e.target.checked)}
                className="peer sr-only"
              />
              <span className="relative size-[18px] shrink-0 rounded border border-hust-muted bg-white peer-checked:bg-hust-action peer-focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.15)]">
                {remember && <img src={checkIcon} alt="" className="absolute left-px top-px size-[14px]" />}
              </span>
              <span className="flex-1 text-[13px] leading-[18px] text-hust-checkbox">
                Ghi nhớ đăng nhập
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-md bg-hust-action text-sm font-medium leading-[22px] text-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] outline-none transition-opacity hover:opacity-90 focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.25)] disabled:opacity-70"
          >
            {loading ? (
              <>
                <img src={spinnerIcon} alt="" className="size-[18px] animate-spin" />
                Đang xác thực...
              </>
            ) : (
              'Đăng nhập'
            )}
          </button>

          <div className="rounded-md border border-hust-subtle bg-hust-support p-3">
            <p className="text-center text-xs leading-4 text-hust-secondary">
              Chưa nhận được tài khoản hoặc cần cấp lại mật khẩu? Vui lòng liên hệ Quản trị viên (Admin) của bộ môn.
            </p>
          </div>
        </form>
      </section>

      {/* FC.AUTH.DNH.TD.03 — hướng dẫn quên mật khẩu */}
      <Dialog open={recoveryOpen} onOpenChange={setRecoveryOpen}>
        <DialogContent className="max-w-[400px] rounded-xl border-hust-subtle">
          <DialogHeader>
            <DialogTitle className="text-hust-ink">Quên mật khẩu?</DialogTitle>
            <DialogDescription className="text-sm leading-5 text-hust-secondary">
              Để đảm bảo an toàn tài khoản học vụ, vui lòng liên hệ Quản trị viên hệ thống hoặc Giáo vụ Khoa/Viện để
              được cấp lại mật khẩu khởi tạo tạm thời.
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>

      <FirstLoginDialog open={activationOpen} onSubmit={onActivate} />
    </main>
  );
}
