import { useEffect, useId, useState, type FormEvent } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import type {
  CatalogCourse,
  CatalogDepartment,
  CatalogSemester,
} from '@/pages/admin/catalog.mock';
import { errorMessage } from '@/api/errors';
import { extractErrorCode } from '@/lib/errors';
import { cn } from '@/lib/utils';
import closeIcon from '@/assets/admin/close.svg';
import chevron from '@/assets/admin/chevron-down-sm.svg';
import checkIcon from '@/assets/admin/check.svg';

/**
 * Ba hộp thoại Thêm / Sửa danh mục học vụ trên SCR-AD-02 (FC.LMSC.DMH):
 * 1. Học kỳ đào tạo (SemesterFormDialog)
 * 2. Khoa / Viện quản lý (DepartmentFormDialog)
 * 3. Môn học / Học phần gốc (CourseFormDialog)
 * + Hộp thoại xác nhận xóa danh mục (ConfirmDeleteCatalogDialog)
 */

// ──────────────── 1. Học kỳ đào tạo (FC.LMSC.DMH.CB.03..04) ────────────────

export interface SemesterFormInput {
  code: string;
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
}

interface SemesterFormDialogProps {
  open: boolean;
  initial?: CatalogSemester | null;
  onOpenChange: (open: boolean) => void;
  onSubmit: (input: SemesterFormInput, editId?: string) => Promise<void> | void;
}

export function SemesterFormDialog({
  open,
  initial,
  onOpenChange,
  onSubmit,
}: SemesterFormDialogProps) {
  const baseId = useId();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [isCurrent, setIsCurrent] = useState(false);
  const [invalid, setInvalid] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCode(initial?.code ?? '');
    setName(initial?.fullLabel ?? '');
    setStartDate(initial?.startDate ?? '2026-09-01');
    setEndDate(initial?.endDate ?? '2027-01-15');
    setIsCurrent(initial?.isCurrent ?? false);
    setInvalid(new Set());
    setError(null);
    setLoading(false);
  }, [open, initial]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(null);

    const trimmedCode = code.trim().toUpperCase();
    const trimmedName = name.trim();
    const bad = new Set<string>();
    if (!trimmedCode || trimmedCode.length > 20) bad.add('code');
    if (!trimmedName || trimmedName.length > 100) bad.add('name');
    if (!startDate) bad.add('startDate');
    if (!endDate) bad.add('endDate');

    if (bad.size > 0) {
      setInvalid(bad);
      setError('Vui lòng nhập đầy đủ Mã học kỳ (≤ 20 ký tự), Tên hiển thị (≤ 100 ký tự) và ngày bắt đầu/kết thúc.');
      return;
    }

    // FC.LMSC.DMH.NL.02: Ngày kết thúc phải sau Ngày bắt đầu -> E-LM-02
    if (endDate <= startDate) {
      setInvalid(new Set(['startDate', 'endDate']));
      setError(errorMessage('E-LM-02'));
      return;
    }

    setInvalid(new Set());
    setLoading(true);
    try {
      await onSubmit(
        {
          code: trimmedCode,
          name: trimmedName,
          startDate,
          endDate,
          isCurrent,
        },
        initial?.id,
      );
      onOpenChange(false);
    } catch (err) {
      const errCode = extractErrorCode(err);
      if (errCode === 'E-LM-01') setInvalid(new Set(['code']));
      if (errCode === 'E-LM-02') setInvalid(new Set(['startDate', 'endDate']));
      setError(errorMessage(errCode ?? 'E-LM-01'));
    } finally {
      setLoading(false);
    }
  }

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
              {initial ? 'Chỉnh sửa Học kỳ đào tạo' : 'Thêm Học kỳ đào tạo mới'}
            </DialogTitle>
            <DialogDescription id={`${baseId}-desc`} className="text-xs leading-4 text-hust-secondary">
              Thiết lập mốc thời gian và trạng thái học kỳ hiện hành (FC.LMSC.DMH).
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

          <div className="grid grid-cols-[150px_1fr] gap-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${baseId}-code`} className="text-xs font-semibold leading-4 text-hust-ink">
                Mã học kỳ *
              </label>
              <input
                id={`${baseId}-code`}
                value={code}
                maxLength={20}
                disabled={loading}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="VD: 2025.2"
                aria-invalid={invalid.has('code') || undefined}
                className={cn(
                  'h-9 w-full rounded-md border bg-white px-3 font-mono text-xs leading-4 text-hust-ink outline-none placeholder:font-sans placeholder:text-hust-placeholder',
                  invalid.has('code') ? 'border-hust-error' : 'border-hust-line focus:border-hust-action',
                )}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${baseId}-name`} className="text-xs font-semibold leading-4 text-hust-ink">
                Tên hiển thị học kỳ *
              </label>
              <input
                id={`${baseId}-name`}
                value={name}
                maxLength={100}
                disabled={loading}
                onChange={(e) => setName(e.target.value)}
                placeholder="VD: Học kỳ 2 năm học 2025-2026"
                aria-invalid={invalid.has('name') || undefined}
                className={cn(
                  'h-9 w-full rounded-md border bg-white px-3 text-xs leading-4 text-hust-ink outline-none placeholder:text-hust-placeholder',
                  invalid.has('name') ? 'border-hust-error' : 'border-hust-line focus:border-hust-action',
                )}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${baseId}-start`} className="text-xs font-semibold leading-4 text-hust-ink">
                Ngày bắt đầu *
              </label>
              <input
                id={`${baseId}-start`}
                type="date"
                value={startDate}
                disabled={loading}
                onChange={(e) => setStartDate(e.target.value)}
                aria-invalid={invalid.has('startDate') || undefined}
                className={cn(
                  'h-9 w-full rounded-md border bg-white px-3 text-xs leading-4 text-hust-ink outline-none',
                  invalid.has('startDate') ? 'border-hust-error' : 'border-hust-line focus:border-hust-action',
                )}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${baseId}-end`} className="text-xs font-semibold leading-4 text-hust-ink">
                Ngày kết thúc *
              </label>
              <input
                id={`${baseId}-end`}
                type="date"
                value={endDate}
                disabled={loading}
                onChange={(e) => setEndDate(e.target.value)}
                aria-invalid={invalid.has('endDate') || undefined}
                className={cn(
                  'h-9 w-full rounded-md border bg-white px-3 text-xs leading-4 text-hust-ink outline-none',
                  invalid.has('endDate') ? 'border-hust-error' : 'border-hust-line focus:border-hust-action',
                )}
              />
            </div>
          </div>

          <button
            type="button"
            role="checkbox"
            aria-checked={isCurrent}
            disabled={loading}
            onClick={() => setIsCurrent((v) => !v)}
            className="flex items-start gap-2.5 rounded-lg border border-hust-subtle bg-hust-page p-3 text-left outline-none hover:bg-hust-support/60"
          >
            <span
              className={cn(
                'mt-0.5 flex size-3.5 shrink-0 items-center justify-center rounded-[3px]',
                isCurrent ? 'bg-hust-action' : 'border border-hust-line bg-white',
              )}
            >
              {isCurrent && <img src={checkIcon} alt="" className="size-2.5" />}
            </span>
            <span className="flex flex-col gap-0.5">
              <span className="text-xs font-semibold leading-4 text-hust-ink">
                Đặt làm Học kỳ hiện hành (BR.DMH.02)
              </span>
              <span className="text-[11px] leading-4 text-hust-secondary">
                Hệ thống sẽ tự động gỡ cờ hiện hành của học kỳ trước đó trong cùng một giao dịch.
              </span>
            </span>
          </button>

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
              {initial ? 'Lưu thay đổi' : 'Lưu học kỳ'}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ──────────────── 2. Khoa / Viện quản lý (FC.LMSC.DMH.TD.01) ────────────────

export interface DepartmentFormInput {
  code: string;
  name: string;
}

interface DepartmentFormDialogProps {
  open: boolean;
  initial?: CatalogDepartment | null;
  onOpenChange: (open: boolean) => void;
  onSubmit: (input: DepartmentFormInput, editId?: string) => Promise<void> | void;
}

export function DepartmentFormDialog({
  open,
  initial,
  onOpenChange,
  onSubmit,
}: DepartmentFormDialogProps) {
  const baseId = useId();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [invalid, setInvalid] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCode(initial?.code ?? '');
    setName(initial?.name ?? '');
    setInvalid(new Set());
    setError(null);
    setLoading(false);
  }, [open, initial]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(null);

    const trimmedCode = code.trim().toUpperCase();
    const trimmedName = name.trim();
    const bad = new Set<string>();
    if (!trimmedCode || trimmedCode.length > 20) bad.add('code');
    if (!trimmedName || trimmedName.length > 150) bad.add('name');

    if (bad.size > 0) {
      setInvalid(bad);
      setError('Vui lòng nhập Mã Khoa/Viện (≤ 20 ký tự) và Tên Khoa/Viện (≤ 150 ký tự).');
      return;
    }

    setInvalid(new Set());
    setLoading(true);
    try {
      await onSubmit({ code: trimmedCode, name: trimmedName }, initial?.id);
      onOpenChange(false);
    } catch (err) {
      const errCode = extractErrorCode(err);
      if (errCode === 'E-LM-01') setInvalid(new Set(['code']));
      setError(errorMessage(errCode ?? 'E-LM-01'));
    } finally {
      setLoading(false);
    }
  }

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
              {initial ? 'Chỉnh sửa Khoa / Viện quản lý' : 'Thêm Khoa / Viện mới'}
            </DialogTitle>
            <DialogDescription id={`${baseId}-desc`} className="text-xs leading-4 text-hust-secondary">
              Mã Khoa/Viện được tự động chuẩn hóa viết HOA (BR.DMH.01).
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

          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${baseId}-code`} className="text-xs font-semibold leading-4 text-hust-ink">
              Mã Khoa / Viện (tự động viết HOA) *
            </label>
            <input
              id={`${baseId}-code`}
              value={code}
              maxLength={20}
              disabled={loading}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="VD: SOICT, SEEE, FAMI"
              aria-invalid={invalid.has('code') || undefined}
              className={cn(
                'h-9 w-full rounded-md border bg-white px-3 font-mono text-xs leading-4 text-hust-ink outline-none placeholder:font-sans placeholder:text-hust-placeholder',
                invalid.has('code') ? 'border-hust-error' : 'border-hust-line focus:border-hust-action',
              )}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${baseId}-name`} className="text-xs font-semibold leading-4 text-hust-ink">
              Tên đầy đủ Khoa / Viện *
            </label>
            <input
              id={`${baseId}-name`}
              value={name}
              maxLength={150}
              disabled={loading}
              onChange={(e) => setName(e.target.value)}
              placeholder="VD: Trường Công nghệ Thông tin và Truyền thông"
              aria-invalid={invalid.has('name') || undefined}
              className={cn(
                'h-9 w-full rounded-md border bg-white px-3 text-xs leading-4 text-hust-ink outline-none placeholder:text-hust-placeholder',
                invalid.has('name') ? 'border-hust-error' : 'border-hust-line focus:border-hust-action',
              )}
            />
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
              {initial ? 'Lưu thay đổi' : 'Lưu Khoa / Viện'}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ──────────────── 3. Môn học / Học phần gốc (FC.LMSC.DMH.CB.05..06) ────────────────

export interface CourseFormInput {
  code: string;
  name: string;
  credits: number;
  departmentId: string;
  departmentName: string;
  description?: string;
}

interface CourseFormDialogProps {
  open: boolean;
  initial?: CatalogCourse | null;
  departments: CatalogDepartment[];
  onOpenChange: (open: boolean) => void;
  onSubmit: (input: CourseFormInput, editId?: string) => Promise<void> | void;
}

export function CourseFormDialog({
  open,
  initial,
  departments,
  onOpenChange,
  onSubmit,
}: CourseFormDialogProps) {
  const baseId = useId();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [credits, setCredits] = useState('3');
  const [departmentId, setDepartmentId] = useState('');
  const [description, setDescription] = useState('');
  const [invalid, setInvalid] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // BR.DMH.03: Mã môn học không được sửa sau khi đã mở lớp học phần (classCount > 0)
  const codeLocked = Boolean(initial && (initial.classCount ?? 0) > 0);

  useEffect(() => {
    if (!open) return;
    setCode(initial?.code ?? '');
    setName(initial?.name ?? '');
    setCredits(String(initial?.credits ?? 3));
    const matchedDept =
      departments.find((d) => d.id === initial?.departmentId || d.name === initial?.departmentName) ??
      departments[0];
    setDepartmentId(matchedDept?.id ?? '');
    setDescription(initial?.description ?? '');
    setInvalid(new Set());
    setError(null);
    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initial]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(null);

    const trimmedCode = code.trim().toUpperCase();
    const trimmedName = name.trim();
    const bad = new Set<string>();
    if (!trimmedCode || trimmedCode.length > 20) bad.add('code');
    if (!trimmedName || trimmedName.length > 150) bad.add('name');
    if (!departmentId) bad.add('departmentId');
    if (!credits.trim()) bad.add('credits');

    if (bad.size > 0) {
      setInvalid(bad);
      setError('Vui lòng nhập đầy đủ Mã học phần, Tên môn học, Số tín chỉ và Khoa/Viện quản lý.');
      return;
    }

    const cr = Number(credits);
    // FC.LMSC.DMH.NL.02: Số tín chỉ phải là số nguyên từ 1 đến 10 -> E-LM-02
    if (!Number.isInteger(cr) || cr < 1 || cr > 10) {
      setInvalid(new Set(['credits']));
      setError(errorMessage('E-LM-02'));
      return;
    }

    const dept = departments.find((d) => d.id === departmentId) ?? departments[0];
    setInvalid(new Set());
    setLoading(true);
    try {
      await onSubmit(
        {
          code: trimmedCode,
          name: trimmedName,
          credits: cr,
          departmentId,
          departmentName: dept?.name ?? '',
          description: description.trim() || undefined,
        },
        initial?.id,
      );
      onOpenChange(false);
    } catch (err) {
      const errCode = extractErrorCode(err);
      if (errCode === 'E-LM-01') setInvalid(new Set(['code']));
      if (errCode === 'E-LM-02') setInvalid(new Set(['credits']));
      setError(errorMessage(errCode ?? 'E-LM-01'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        hideClose
        aria-describedby={`${baseId}-desc`}
        className="w-[520px] max-w-[95vw] gap-0 overflow-hidden rounded-xl border border-hust-subtle bg-white p-0 shadow-[0_25px_50px_-12px_rgba(0,0,0,0.25)]"
      >
        <div className="flex h-14 items-center justify-between border-b border-hust-subtle bg-[#fcfcfb] px-6">
          <div className="flex flex-col gap-0.5">
            <DialogTitle className="text-base font-bold leading-5 text-hust-ink">
              {initial ? 'Chỉnh sửa Môn học / Học phần gốc' : 'Thêm Môn học mới vào Danh mục'}
            </DialogTitle>
            <DialogDescription id={`${baseId}-desc`} className="text-xs leading-4 text-hust-secondary">
              Môn học gốc là khuôn mẫu để mở lớp học phần theo kỳ và gắn danh mục chương (FC.LMSC.DMH).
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

          <div className="grid grid-cols-[150px_1fr_110px] gap-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${baseId}-code`} className="text-xs font-semibold leading-4 text-hust-ink">
                Mã học phần *
              </label>
              <input
                id={`${baseId}-code`}
                value={code}
                maxLength={20}
                disabled={loading || codeLocked}
                title={
                  codeLocked
                    ? 'Không thể sửa Mã môn học sau khi đã mở lớp học phần kế thừa (BR.DMH.03)'
                    : undefined
                }
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="VD: IT4010"
                aria-invalid={invalid.has('code') || undefined}
                className={cn(
                  'h-9 w-full rounded-md border px-3 font-mono text-xs leading-4 outline-none placeholder:font-sans placeholder:text-hust-placeholder',
                  codeLocked
                    ? 'cursor-not-allowed border-hust-subtle bg-hust-support text-hust-placeholder'
                    : invalid.has('code')
                      ? 'border-hust-error bg-white text-hust-ink'
                      : 'border-hust-line bg-white text-hust-ink focus:border-hust-action',
                )}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${baseId}-name`} className="text-xs font-semibold leading-4 text-hust-ink">
                Tên môn học *
              </label>
              <input
                id={`${baseId}-name`}
                value={name}
                maxLength={150}
                disabled={loading}
                onChange={(e) => setName(e.target.value)}
                placeholder="VD: Mạng máy tính"
                aria-invalid={invalid.has('name') || undefined}
                className={cn(
                  'h-9 w-full rounded-md border bg-white px-3 text-xs leading-4 text-hust-ink outline-none placeholder:text-hust-placeholder',
                  invalid.has('name') ? 'border-hust-error' : 'border-hust-line focus:border-hust-action',
                )}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${baseId}-credits`} className="text-xs font-semibold leading-4 text-hust-ink">
                Số tín chỉ *
              </label>
              <input
                id={`${baseId}-credits`}
                type="number"
                min={1}
                max={10}
                value={credits}
                disabled={loading}
                onChange={(e) => setCredits(e.target.value)}
                aria-invalid={invalid.has('credits') || undefined}
                className={cn(
                  'h-9 w-full rounded-md border bg-white px-3 text-xs leading-4 text-hust-ink outline-none',
                  invalid.has('credits') ? 'border-hust-error' : 'border-hust-line focus:border-hust-action',
                )}
              />
            </div>
          </div>

          {codeLocked && (
            <p className="text-[11px] leading-4 text-hust-placeholder">
              Mã học phần đã được khóa do môn học này đã có {initial?.classCount} lớp học phần kế thừa (`BR.DMH.03`).
            </p>
          )}

          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${baseId}-dept`} className="text-xs font-semibold leading-4 text-hust-ink">
              Khoa / Viện quản lý chuyên môn *
            </label>
            <div className="relative">
              <select
                id={`${baseId}-dept`}
                value={departmentId}
                disabled={loading}
                onChange={(e) => setDepartmentId(e.target.value)}
                className="h-9 w-full appearance-none rounded-md border border-hust-line bg-white pl-3 pr-8 text-xs leading-4 text-hust-ink outline-none focus:border-hust-action"
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.code} — {d.name}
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

          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${baseId}-desc-input`} className="text-xs font-semibold leading-4 text-hust-ink">
              Mô tả đề cương tóm tắt (tùy chọn)
            </label>
            <textarea
              id={`${baseId}-desc-input`}
              rows={2}
              maxLength={1000}
              value={description}
              disabled={loading}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Nhập tóm tắt mục tiêu và nội dung học phần..."
              className="w-full resize-none rounded-md border border-hust-line bg-white px-3 py-2 text-xs leading-4 text-hust-ink outline-none placeholder:text-hust-placeholder focus:border-hust-action"
            />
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
              {initial ? 'Lưu thay đổi' : 'Lưu môn học'}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ──────────────── 4. Hộp thoại Xác nhận xóa danh mục học vụ (FC.LMSC.DMH.TD.02) ────────────────

export interface ConfirmDeleteCatalogDialogProps {
  open: boolean;
  itemType: 'Học kỳ' | 'Khoa / Viện' | 'Môn học gốc';
  itemCode: string;
  itemName: string;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => Promise<void> | void;
}

export function ConfirmDeleteCatalogDialog({
  open,
  itemType,
  itemCode,
  itemName,
  onOpenChange,
  onConfirm,
}: ConfirmDeleteCatalogDialogProps) {
  const baseId = useId();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setLoading(false);
  }, [open]);

  async function handleConfirm() {
    if (loading) return;
    setError(null);
    setLoading(true);
    try {
      await onConfirm();
      onOpenChange(false);
    } catch (err) {
      const errCode = extractErrorCode(err);
      setError(errorMessage(errCode ?? 'E-LM-03'));
    } finally {
      setLoading(false);
    }
  }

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
              Xác nhận xóa {itemType}
            </DialogTitle>
            <DialogDescription id={`${baseId}-desc`} className="text-xs leading-4 text-hust-secondary">
              Hành động này sẽ xóa vĩnh viễn mục danh mục chưa có tham chiếu.
            </DialogDescription>
          </div>
          <button
            type="button"
            aria-label="Đóng hộp thoại"
            disabled={loading}
            onClick={() => onOpenChange(false)}
            className="flex size-7 items-center justify-center rounded-md outline-none hover:bg-hust-support"
          >
            <img src={closeIcon} alt="" className="size-3.5" />
          </button>
        </div>

        <div className="flex flex-col gap-4 px-6 py-5">
          {error && (
            <div
              role="alert"
              className="rounded-md border border-hust-errorborder bg-hust-errorbg px-3 py-2 text-xs leading-4 text-hust-error"
            >
              {error}
            </div>
          )}

          <div className="rounded-lg border border-hust-errorborder bg-hust-errorbg/30 p-3.5 text-xs leading-5 text-hust-secondary">
            Bạn có chắc chắn muốn xóa {itemType.toLowerCase()}{' '}
            <strong className="font-semibold text-hust-ink">
              {itemCode} — {itemName}
            </strong>{' '}
            không? Sau khi xóa, thông tin sẽ không thể khôi phục.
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
              type="button"
              disabled={loading}
              onClick={() => void handleConfirm()}
              className="flex h-9 items-center justify-center rounded-md bg-hust-error px-4 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
            >
              {loading ? 'Đang xóa...' : `Xóa ${itemType.toLowerCase()}`}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
