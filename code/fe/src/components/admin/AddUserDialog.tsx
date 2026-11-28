import { useEffect, useId, useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { type UserRole } from '@/components/admin/AccountBadges';
import { errorMessage } from '@/api/errors';
import { extractErrorCode } from '@/lib/errors';
import { cn } from '@/lib/utils';
import closeIcon from '@/assets/admin/close.svg';
import chevron from '@/assets/admin/chevron-down-sm.svg';
import checkIcon from '@/assets/admin/check.svg';

export interface NewUserInput {
  role: UserRole;
  fullName: string;
  identifier: string;
  email: string;
  initialPassword: string;
  unit: string;
  sendNotice: boolean;
}

interface AddUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Danh sách Khoa/Viện lấy từ danh mục (FC.LMSC.DMH) */
  units?: string[];
  /** Gọi API cấp phát; ném lỗi có `code` (E-AU-03, E-AU-05, ...) nếu bị từ chối */
  onSubmit?: (input: NewUserInput) => Promise<void>;
}

const DEFAULT_UNITS = ['Trường Công nghệ Thông tin & Truyền thông'];

const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
  { value: 'student', label: 'Sinh viên (Student)' },
  { value: 'instructor', label: 'Giảng viên (Instructor)' },
  { value: 'admin', label: 'Quản trị viên (Admin)' },
];

const ID_FIELD: Record<UserRole, { label: string; placeholder: string }> = {
  student: { label: 'Mã số sinh viên (MSSV)', placeholder: 'VD: 20210001' },
  instructor: { label: 'Mã số giảng viên (MSGV)', placeholder: 'VD: GV0042' },
  admin: { label: 'Mã quản trị viên', placeholder: 'VD: AD0001' },
};

/** Sinh mật khẩu khởi tạo 12 ký tự gồm chữ hoa, chữ thường, số và ký tự đặc biệt (FC.AUTH.CPT.BR.02) */
function generatePassword(): string {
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

function Field({
  label,
  htmlFor,
  children,
  hint,
}: {
  label: string;
  htmlFor: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-xs font-semibold leading-4 text-hust-ink">
        {label}
      </label>
      {children}
      {hint && <p className="text-[11px] leading-4 text-hust-placeholder">{hint}</p>}
    </div>
  );
}

function TextInput({ invalid, ...props }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return (
    <input
      {...props}
      aria-invalid={invalid || undefined}
      className={cn(
        'h-10 w-full rounded-md border bg-white px-3 text-[13px] leading-5 text-hust-ink outline-none placeholder:text-hust-placeholder disabled:cursor-not-allowed disabled:bg-hust-support',
        invalid
          ? 'border-hust-error'
          : 'border-hust-line focus:border-hust-action focus:shadow-[0_0_0_3px_rgba(24,24,27,0.15)]'
      )}
    />
  );
}

/** SCR-AD-01-M2 — Hộp thoại thêm người dùng và cấp phát tài khoản (FC.AUTH.CPT) */
export function AddUserDialog({ open, onOpenChange, units = DEFAULT_UNITS, onSubmit }: AddUserDialogProps) {
  const baseId = useId();
  const [role, setRole] = useState<UserRole>('student');
  const [fullName, setFullName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [unit, setUnit] = useState(units[0] ?? '');
  const [sendNotice, setSendNotice] = useState(true);
  const [invalid, setInvalid] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Chỉ reset biểu mẫu khi hộp thoại vừa mở (không phụ thuộc tham chiếu mảng `units`)
  useEffect(() => {
    if (!open) return;
    setRole('student');
    setFullName('');
    setIdentifier('');
    setEmail('');
    setPassword(generatePassword());
    setUnit(units[0] ?? '');
    setSendNotice(true);
    setInvalid(new Set());
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Nếu danh sách Khoa/Viện tải bất đồng bộ sau khi mở hộp thoại, tự chọn mục đầu khi chưa chọn
  useEffect(() => {
    if (open && !unit && units.length > 0) {
      setUnit(units[0]);
    }
  }, [open, unit, units]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;

    // FC.AUTH.CPT.NL.02 — kiểm tra trường bắt buộc, định dạng Email và mật khẩu 9–64 ký tự không khoảng trắng
    const bad = new Set<string>();
    const missing: string[] = [];
    if (!fullName.trim()) {
      bad.add('fullName');
      missing.push('Họ và tên');
    }
    if (!identifier.trim()) {
      bad.add('identifier');
      missing.push(ID_FIELD[role].label);
    }
    const trimmedEmail = email.trim();
    const emailEmpty = !trimmedEmail;
    const emailInvalid = !emailEmpty && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail);
    if (emailEmpty) {
      bad.add('email');
      missing.push('Email tổ chức');
    } else if (emailInvalid) {
      bad.add('email');
    }
    if (!unit) {
      bad.add('unit');
      missing.push('Khoa / Viện đào tạo');
    }
    const pwInvalid = password.length < 9 || password.length > 64 || /\s/.test(password);
    if (pwInvalid) bad.add('password');

    setInvalid(bad);
    if (bad.size > 0) {
      if (pwInvalid) {
        setError(errorMessage('E-AU-03'));
      } else if (missing.length > 0) {
        setError(`Vui lòng nhập đầy đủ thông tin bắt buộc: ${missing.join(', ')}.`);
      } else if (emailInvalid) {
        setError('Địa chỉ Email tổ chức không đúng định dạng. Vui lòng kiểm tra lại.');
      }
      return;
    }

    setError(null);
    setLoading(true);
    try {
      await onSubmit?.({
        role,
        fullName: fullName.trim(),
        identifier: identifier.trim(),
        email: trimmedEmail,
        initialPassword: password,
        unit,
        sendNotice,
      });
      onOpenChange(false);
    } catch (err) {
      const code = extractErrorCode(err, 'E-AU-05');
      // NL.01 — trùng mã định danh hoặc email: viền đỏ hai trường liên quan
      if (code === 'E-AU-05') setInvalid(new Set(['identifier', 'email']));
      if (code === 'E-AU-03') setInvalid(new Set(['password']));
      setError(errorMessage(code));
    } finally {
      setLoading(false);
    }
  }

  const idField = ID_FIELD[role];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        hideClose
        className="max-w-[600px] gap-0 overflow-hidden rounded-xl border-hust-subtle bg-white p-0 shadow-[0_10px_10px_-5px_rgba(0,0,0,0.04),0_20px_25px_-5px_rgba(0,0,0,0.1)]"
      >
        <div className="flex h-[68px] items-center justify-between border-b border-hust-subtle px-7">
          <div className="flex flex-col gap-0.5 text-left">
            <DialogTitle className="text-lg font-bold leading-6 tracking-[-0.18px] text-hust-ink">
              Thêm người dùng mới
            </DialogTitle>
            <DialogDescription className="text-xs leading-4 text-hust-secondary">
              Cấp phát tài khoản định danh cá nhân vào hệ thống LMS.
            </DialogDescription>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={() => onOpenChange(false)}
            aria-label="Đóng"
            className="flex size-7 items-center justify-center rounded-md outline-none hover:bg-hust-support focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.15)] disabled:opacity-50"
          >
            <img src={closeIcon} alt="" className="size-3.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <fieldset disabled={loading} className="flex flex-col gap-[18px] px-7 py-6">
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-semibold leading-4 tracking-[0.55px] text-hust-placeholder">
                VAI TRÒ TÀI KHOẢN (ROLE)
              </span>
              <div
                role="radiogroup"
                aria-label="Vai trò tài khoản"
                className="flex h-9 items-center rounded-md border border-hust-subtle bg-hust-page p-0.5"
              >
                {ROLE_OPTIONS.map((opt) => {
                  const active = role === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setRole(opt.value)}
                      className={cn(
                        'flex h-full flex-1 items-center justify-center rounded text-xs leading-4 outline-none disabled:opacity-60',
                        active
                          ? 'border border-hust-action bg-white font-semibold text-hust-action shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
                          : 'font-medium text-hust-secondary hover:text-hust-ink'
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-start gap-4">
              <Field label="Họ và tên *" htmlFor={`${baseId}-name`}>
                <TextInput
                  id={`${baseId}-name`}
                  value={fullName}
                  invalid={invalid.has('fullName')}
                  maxLength={100}
                  placeholder="VD: Nguyễn Văn An"
                  onChange={(e) => setFullName(e.target.value)}
                />
              </Field>
              <Field label={`${idField.label} *`} htmlFor={`${baseId}-id`}>
                <TextInput
                  id={`${baseId}-id`}
                  value={identifier}
                  invalid={invalid.has('identifier')}
                  maxLength={50}
                  placeholder={idField.placeholder}
                  onChange={(e) => setIdentifier(e.target.value)}
                />
              </Field>
            </div>

            <Field
              label="Email tổ chức / trường học *"
              htmlFor={`${baseId}-email`}
              hint="Tài khoản đăng nhập sẽ sử dụng địa chỉ email này."
            >
              <TextInput
                id={`${baseId}-email`}
                type="email"
                value={email}
                invalid={invalid.has('email')}
                maxLength={150}
                placeholder="VD: tuan.px210001@sis.hust.edu.vn"
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>

            <Field label="Mật khẩu" htmlFor={`${baseId}-password`}>
              <TextInput
                id={`${baseId}-password`}
                value={password}
                invalid={invalid.has('password')}
                maxLength={64}
                autoComplete="off"
                onChange={(e) => setPassword(e.target.value)}
              />
            </Field>

            <Field label="Khoa / Viện đào tạo *" htmlFor={`${baseId}-unit`}>
              <div
                className={cn(
                  'relative flex h-10 items-center rounded-md border bg-white',
                  invalid.has('unit') ? 'border-hust-error' : 'border-hust-line focus-within:border-hust-action'
                )}
              >
                <select
                  id={`${baseId}-unit`}
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="h-full w-full appearance-none bg-transparent px-3 pr-9 text-[13px] leading-5 text-hust-ink outline-none disabled:cursor-not-allowed disabled:bg-hust-support"
                >
                  {units.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
                <img src={chevron} alt="" className="pointer-events-none absolute right-3 size-3" />
              </div>
            </Field>

            <label className="flex cursor-pointer items-center gap-2.5 pt-1">
              <input
                type="checkbox"
                checked={sendNotice}
                onChange={(e) => setSendNotice(e.target.checked)}
                className="peer sr-only"
              />
              <span className="relative size-4 shrink-0 rounded-[3px] border border-hust-line bg-white peer-checked:border-hust-action peer-checked:bg-hust-action peer-focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.15)]">
                {sendNotice && <img src={checkIcon} alt="" className="absolute left-0.5 top-0.5 size-3" />}
              </span>
              <span className="flex-1 text-xs leading-[18px] text-hust-ink">
                Gửi thông tin tài khoản và mật khẩu tạm thời đến email của người dùng ngay sau khi tạo.
              </span>
            </label>

            {error && (
              <p role="alert" className="text-xs leading-4 text-hust-error">
                {error}
              </p>
            )}
          </fieldset>

          <div className="flex h-[68px] items-center justify-between rounded-b-xl border-t border-hust-subtle bg-hust-page px-7 py-4">
            <button
              type="button"
              disabled={loading}
              onClick={() => onOpenChange(false)}
              className="flex h-9 items-center justify-center rounded-md border border-hust-subtle bg-white px-4 text-xs font-medium leading-4 text-hust-secondary outline-none hover:bg-hust-support focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.15)] disabled:opacity-50"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex h-9 items-center justify-center rounded-md bg-hust-action px-5 text-xs font-semibold leading-4 text-white shadow-[0_1px_3px_rgba(0,0,0,0.1)] outline-none hover:opacity-90 focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.25)] disabled:opacity-70"
            >
              {loading ? 'Đang cấp phát...' : 'Tạo tài khoản & Cấp phát →'}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
