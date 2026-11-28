import { useEffect, useId, useState, type FormEvent } from 'react';
import { Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react';
import { IconButton } from '@/components/ui/admin-primitives';
import {
  ErrorBanner,
  FieldLabel,
  ModalShell,
  PrimaryButton,
  SecondaryButton,
  fieldClass,
} from '@/components/ui/modal-shell';
import {
  BLOOM_LABEL,
  CONTRIBUTION_LABEL,
  OUTCOMES_PER_COURSE_MAX,
  OUTCOME_CODE_MAX,
  OUTCOME_STATEMENT_MAX,
  type BloomLevel,
  type ContributionLevel,
  type CreateOutcomeInput,
  type Outcome,
  type OutcomeList,
} from '@/api/outcomes';
import { apiErrorMessage } from '@/lib/errors';
import { cn } from '@/lib/utils';

/**
 * Tab *Chuẩn đầu ra môn học* của SCR-03 (FC.LMSC.CDR) — chỉ phần nhập tay.
 * Luồng tải đề cương và bóc tách bằng AI thuộc nhịp 5, cố ý không dựng ở đây.
 */

export interface OutcomesPanelProps {
  list: OutcomeList;
  onCreate: (input: CreateOutcomeInput) => Promise<void>;
  onUpdate: (id: string, input: Partial<CreateOutcomeInput>) => Promise<void>;
  onHide: (id: string) => Promise<void>;
  onShow: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const CONTRIBUTIONS = Object.keys(CONTRIBUTION_LABEL) as ContributionLevel[];
const BLOOMS = Object.keys(BLOOM_LABEL) as BloomLevel[];

// ──────────────── Biểu mẫu thêm / sửa ────────────────

function OutcomeFormDialog({
  open,
  editing,
  onOpenChange,
  onSubmit,
}: {
  open: boolean;
  editing: Outcome | null;
  onOpenChange: (open: boolean) => void;
  onSubmit: (input: CreateOutcomeInput, editId?: string) => Promise<void>;
}) {
  const baseId = useId();
  const [code, setCode] = useState('');
  const [statementVi, setStatementVi] = useState('');
  const [statementEn, setStatementEn] = useState('');
  const [linkedPlo, setLinkedPlo] = useState('');
  const [contribution, setContribution] = useState<ContributionLevel>('I');
  const [bloom, setBloom] = useState<BloomLevel>('understand');
  const [invalid, setInvalid] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCode(editing?.code ?? '');
    setStatementVi(editing?.statementVi ?? '');
    setStatementEn(editing?.statementEn ?? '');
    setLinkedPlo(editing?.linkedPlo ?? '');
    setContribution(editing?.contributionLevel ?? 'I');
    // Mặc định Thông hiểu — mức Bloom do giảng viên chốt, đề cương không ghi.
    setBloom(editing?.bloomLevel ?? 'understand');
    setInvalid(new Set());
    setError(null);
    setLoading(false);
  }, [open, editing]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    const bad = new Set<string>();
    const c = code.trim().toUpperCase();
    if (!c || c.length > OUTCOME_CODE_MAX) bad.add('code');
    if (!statementVi.trim() || statementVi.trim().length > OUTCOME_STATEMENT_MAX) bad.add('statementVi');
    if (statementEn.trim().length > OUTCOME_STATEMENT_MAX) bad.add('statementEn');
    if (bad.size > 0) {
      setInvalid(bad);
      setError(
        `Mã chuẩn bắt buộc (tối đa ${OUTCOME_CODE_MAX} ký tự) và phát biểu tiếng Việt bắt buộc (tối đa ${OUTCOME_STATEMENT_MAX} ký tự).`,
      );
      return;
    }
    setInvalid(new Set());
    setError(null);
    setLoading(true);
    try {
      // Tạo mới: bỏ trường rỗng. Sửa: gửi chuỗi rỗng để XÓA giá trị cũ.
      const optional = (v: string) => (editing ? v.trim() : v.trim() || undefined);
      await onSubmit(
        {
          code: c,
          statementVi: statementVi.trim(),
          statementEn: optional(statementEn),
          linkedPlo: optional(linkedPlo),
          contributionLevel: contribution,
          bloomLevel: bloom,
        },
        editing?.id,
      );
      onOpenChange(false);
    } catch (err) {
      setInvalid(new Set(['code']));
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <ModalShell
      open={open}
      onOpenChange={onOpenChange}
      widthClass="w-[640px]"
      title={editing ? 'Sửa chuẩn đầu ra' : 'Thêm chuẩn đầu ra'}
      description="Chuẩn nhập tay có hiệu lực ngay và dùng chung cho mọi lớp của môn."
    >
      <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto px-6 py-5">
        <ErrorBanner message={error} />

        <div className="grid grid-cols-[140px_1fr] gap-3">
          <div className="flex flex-col gap-1.5">
            <FieldLabel htmlFor={`${baseId}-code`}>Mã chuẩn *</FieldLabel>
            <input
              id={`${baseId}-code`}
              value={code}
              maxLength={OUTCOME_CODE_MAX}
              disabled={loading}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="VD: G1.1"
              aria-invalid={invalid.has('code') || undefined}
              className={`${fieldClass(invalid.has('code'))} h-9 font-mono`}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <FieldLabel htmlFor={`${baseId}-plo`}>PLO liên kết</FieldLabel>
            <input
              id={`${baseId}-plo`}
              value={linkedPlo}
              disabled={loading}
              onChange={(e) => setLinkedPlo(e.target.value)}
              placeholder="VD: PLO3 (không bắt buộc)"
              className={`${fieldClass()} h-9`}
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <FieldLabel htmlFor={`${baseId}-vi`}>Phát biểu tiếng Việt *</FieldLabel>
          <textarea
            id={`${baseId}-vi`}
            value={statementVi}
            rows={3}
            maxLength={OUTCOME_STATEMENT_MAX}
            disabled={loading}
            onChange={(e) => setStatementVi(e.target.value)}
            aria-invalid={invalid.has('statementVi') || undefined}
            className={`${fieldClass(invalid.has('statementVi'))} resize-none py-2 leading-5`}
          />
          <span className="self-end text-[11px] leading-4 text-hust-placeholder tabular-nums">
            {statementVi.length}/{OUTCOME_STATEMENT_MAX}
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          <FieldLabel htmlFor={`${baseId}-en`}>Phát biểu tiếng Anh</FieldLabel>
          <textarea
            id={`${baseId}-en`}
            value={statementEn}
            rows={2}
            maxLength={OUTCOME_STATEMENT_MAX}
            disabled={loading}
            onChange={(e) => setStatementEn(e.target.value)}
            aria-invalid={invalid.has('statementEn') || undefined}
            className={`${fieldClass(invalid.has('statementEn'))} resize-none py-2 leading-5`}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <FieldLabel htmlFor={`${baseId}-contrib`}>Mức độ đóng góp *</FieldLabel>
            <select
              id={`${baseId}-contrib`}
              value={contribution}
              disabled={loading}
              onChange={(e) => setContribution(e.target.value as ContributionLevel)}
              className={`${fieldClass()} h-9`}
            >
              {CONTRIBUTIONS.map((k) => (
                <option key={k} value={k}>
                  {k} — {CONTRIBUTION_LABEL[k]}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <FieldLabel htmlFor={`${baseId}-bloom`}>Mức Bloom *</FieldLabel>
            <select
              id={`${baseId}-bloom`}
              value={bloom}
              disabled={loading}
              onChange={(e) => setBloom(e.target.value as BloomLevel)}
              className={`${fieldClass()} h-9`}
            >
              {BLOOMS.map((k) => (
                <option key={k} value={k}>
                  {BLOOM_LABEL[k]}
                </option>
              ))}
            </select>
            <span className="text-[11px] leading-4 text-hust-placeholder">
              Mức Bloom do giảng viên chốt, không có trong đề cương.
            </span>
          </div>
        </div>

        <div className="flex justify-end gap-2.5 pt-1">
          <SecondaryButton disabled={loading} onClick={() => onOpenChange(false)}>
            Hủy
          </SecondaryButton>
          <PrimaryButton type="submit" disabled={loading}>
            {loading ? 'Đang lưu…' : editing ? 'Lưu thay đổi' : 'Thêm chuẩn'}
          </PrimaryButton>
        </div>
      </form>
    </ModalShell>
  );
}

// ──────────────── Xác nhận xóa ────────────────

function ConfirmDeleteOutcome({
  outcome,
  note,
  onOpenChange,
  onConfirm,
}: {
  outcome: Outcome | null;
  note: string;
  onOpenChange: (open: boolean) => void;
  onConfirm: (id: string) => Promise<void>;
}) {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setError(null);
    setLoading(false);
  }, [outcome]);

  async function confirm() {
    if (!outcome || loading) return;
    setLoading(true);
    setError(null);
    try {
      await onConfirm(outcome.id);
      onOpenChange(false);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <ModalShell
      open={outcome !== null}
      onOpenChange={onOpenChange}
      widthClass="w-[460px]"
      title="Xóa chuẩn đầu ra"
      description={outcome ? `${outcome.code} — thao tác không thể hoàn tác` : ''}
    >
      <div className="flex flex-col gap-3.5 px-6 py-5">
        <ErrorBanner message={error} />
        <p className="text-xs leading-5 text-hust-secondary">
          Xóa vĩnh viễn chuẩn <strong className="text-hust-ink">{outcome?.code}</strong>? {note}
        </p>
        <div className="flex justify-end gap-2.5 pt-1">
          <SecondaryButton disabled={loading} onClick={() => onOpenChange(false)}>
            Hủy
          </SecondaryButton>
          <PrimaryButton tone="danger" disabled={loading} onClick={confirm}>
            {loading ? 'Đang xóa…' : 'Xóa chuẩn'}
          </PrimaryButton>
        </div>
      </div>
    </ModalShell>
  );
}

// ──────────────── Panel ────────────────

export function OutcomesPanel({ list, onCreate, onUpdate, onHide, onShow, onDelete }: OutcomesPanelProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Outcome | null>(null);
  const [deleting, setDeleting] = useState<Outcome | null>(null);
  const [rowError, setRowError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const { canEdit } = list;
  const addDisabled = !canEdit || list.atCapacity;

  async function toggle(o: Outcome) {
    setRowError(null);
    setBusyId(o.id);
    try {
      await (o.status === 'hidden' ? onShow(o.id) : onHide(o.id));
    } catch (err) {
      setRowError(apiErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section aria-label="Chuẩn đầu ra môn học" className="flex flex-1 flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-base font-semibold leading-6 text-hust-ink">
            Chuẩn đầu ra — {list.courseCode} {list.courseName}
          </h2>
          <p className="text-xs leading-4 text-hust-secondary">
            {list.outcomes.length}/{OUTCOMES_PER_COURSE_MAX} chuẩn • Dùng chung cho mọi lớp của môn học
          </p>
        </div>
        <button
          type="button"
          disabled={addDisabled}
          title={
            !canEdit
              ? 'Bạn chỉ có quyền xem chuẩn đầu ra'
              : list.atCapacity
                ? `Môn học đã đủ ${OUTCOMES_PER_COURSE_MAX} chuẩn đầu ra`
                : undefined
          }
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
          className="flex h-9 items-center gap-1.5 rounded-md bg-hust-action px-3.5 text-xs font-medium leading-4 text-white outline-none hover:opacity-90 focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.25)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus className="size-3.5" aria-hidden />
          Thêm chuẩn đầu ra
        </button>
      </div>

      {rowError && (
        <div
          role="alert"
          className="rounded-md border border-hust-errorborder bg-hust-errorbg px-3 py-2 text-xs leading-4 text-hust-error"
        >
          {rowError}
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-hust-subtle bg-white">
        <table className="w-full min-w-[960px] border-collapse text-left">
          <thead>
            <tr className="h-10 border-b border-hust-subtle bg-[#fcfcfb] text-[11px] font-semibold uppercase tracking-[0.3px] text-hust-placeholder">
              <th className="w-[84px] px-5">Mã</th>
              <th className="px-3">Phát biểu</th>
              <th className="w-[84px] px-3">PLO</th>
              <th className="w-[110px] px-3">Đóng góp</th>
              <th className="w-[104px] px-3">Bloom</th>
              <th className="w-[84px] px-3 text-right">Tham chiếu</th>
              <th className="w-[120px] px-3">Trạng thái</th>
              {canEdit && <th className="w-[148px] px-5 text-right">Thao tác</th>}
            </tr>
          </thead>
          <tbody>
            {list.outcomes.map((o) => {
              const hidden = o.status === 'hidden';
              return (
                <tr
                  key={o.id}
                  className={cn('border-b border-hust-support align-top last:border-b-0', hidden && 'opacity-55')}
                >
                  <td className="px-5 py-3 font-mono text-xs font-medium leading-5 text-hust-ink">{o.code}</td>
                  <td className="px-3 py-3">
                    <p className="text-[13px] leading-5 text-hust-ink">{o.statementVi}</p>
                    {o.statementEn && (
                      <p className="mt-0.5 text-xs italic leading-[18px] text-hust-secondary">{o.statementEn}</p>
                    )}
                  </td>
                  <td className="px-3 py-3 text-xs leading-5 text-hust-secondary">{o.linkedPlo ?? '—'}</td>
                  <td className="px-3 py-3 text-xs leading-5 text-hust-secondary">
                    {o.contributionLevel} — {CONTRIBUTION_LABEL[o.contributionLevel]}
                  </td>
                  <td className="px-3 py-3 text-xs leading-5 text-hust-secondary">{BLOOM_LABEL[o.bloomLevel]}</td>
                  <td className="px-3 py-3 text-right text-xs leading-5 tabular-nums text-hust-secondary">
                    {o.referenceCount}
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className={cn(
                        'inline-flex h-5 items-center rounded px-2 text-[11px] font-medium',
                        hidden ? 'bg-hust-support text-hust-secondary' : 'bg-hust-successbg text-hust-success',
                      )}
                    >
                      {hidden ? 'Đã ẩn' : 'Đang dùng'}
                    </span>
                  </td>
                  {canEdit && (
                    <td className="px-5 py-2.5">
                      <div className="flex justify-end gap-1.5">
                        <IconButton
                          title="Sửa chuẩn đầu ra"
                          onClick={() => {
                            setEditing(o);
                            setFormOpen(true);
                          }}
                        >
                          <Pencil className="size-4" aria-hidden />
                        </IconButton>
                        <IconButton
                          title={hidden ? 'Hiện lại chuẩn' : 'Ẩn chuẩn'}
                          disabled={busyId === o.id}
                          onClick={() => void toggle(o)}
                        >
                          {hidden ? <Eye className="size-4" aria-hidden /> : <EyeOff className="size-4" aria-hidden />}
                        </IconButton>
                        <IconButton
                          title={
                            o.referenceCount > 0
                              ? 'Chuẩn đã được tham chiếu — chỉ ẩn được, không xóa được'
                              : 'Xóa chuẩn'
                          }
                          tone="danger"
                          disabled={o.referenceCount > 0}
                          onClick={() => setDeleting(o)}
                        >
                          <Trash2 className="size-4" aria-hidden />
                        </IconButton>
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
        {list.outcomes.length === 0 && (
          <p className="px-6 py-10 text-center text-xs leading-5 text-hust-placeholder">
            Môn học chưa có chuẩn đầu ra nào.
            {canEdit ? ' Bấm “Thêm chuẩn đầu ra” để khai báo.' : ''}
          </p>
        )}
      </div>

      {canEdit && <p className="text-[11px] leading-4 text-hust-placeholder">{list.referenceNote}</p>}

      <OutcomeFormDialog
        open={formOpen}
        editing={editing}
        onOpenChange={setFormOpen}
        onSubmit={(input, id) => (id ? onUpdate(id, input) : onCreate(input))}
      />
      <ConfirmDeleteOutcome
        outcome={deleting}
        note={list.referenceNote}
        onOpenChange={(o) => !o && setDeleting(null)}
        onConfirm={onDelete}
      />
    </section>
  );
}
