import { useEffect, useId, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  FileCheck,
  FileText,
  Pencil,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';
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
  ASSESSMENT_FORM_LABEL,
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
  type SyllabusReview,
  type SyllabusStatus,
  type SyllabusSummary,
} from '@/api/outcomes';
import { apiErrorMessage } from '@/lib/errors';
import { cn } from '@/lib/utils';

/**
 * Tab *Chuẩn đầu ra môn học* của SCR-03 (FC.LMSC.CDR)
 * Bao gồm:
 * 1. Khung thông tin đề cương hiện hành & Tải đề cương AI bóc tách (MVP).
 * 2. Ba thẻ đề xuất kết quả bóc tách AI (Chuẩn đầu ra, Ánh xạ chương, Ma trận đánh giá) khi pending_review.
 * 3. Bảng chuẩn đầu ra đang có hiệu lực (nhập tay hoặc đã được duyệt).
 */

export interface OutcomesPanelProps {
  list: OutcomeList;
  onCreate: (input: CreateOutcomeInput) => Promise<void>;
  onUpdate: (id: string, input: Partial<CreateOutcomeInput>) => Promise<void>;
  onHide: (id: string) => Promise<void>;
  onShow: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  // Đề cương & AI bóc tách:
  syllabus?: SyllabusSummary | null;
  onUploadSyllabus?: (file: File) => Promise<void>;
  onRetrySyllabus?: (syllabusId: string) => Promise<void>;
  onApproveSyllabus?: (syllabusId: string) => Promise<void>;
  onReloadStatus?: () => Promise<void>;
}

const CONTRIBUTIONS = Object.keys(CONTRIBUTION_LABEL) as ContributionLevel[];
const BLOOMS = Object.keys(BLOOM_LABEL) as BloomLevel[];

const SYLLABUS_STATUS_CONFIG: Record<
  SyllabusStatus,
  { label: string; bg: string; text: string; border: string }
> = {
  uploading: { label: 'Đang tải lên…', bg: 'bg-amber-50', text: 'text-amber-800', border: 'border-amber-200' },
  queued: { label: 'Đang chờ xử lý', bg: 'bg-sky-50', text: 'text-sky-800', border: 'border-sky-200' },
  processing: { label: 'AI đang bóc tách…', bg: 'bg-indigo-50', text: 'text-indigo-800', border: 'border-indigo-200' },
  pending_review: { label: 'Chờ duyệt kết quả', bg: 'bg-amber-50', text: 'text-amber-900', border: 'border-amber-300' },
  approved: { label: 'Đã duyệt hiệu lực', bg: 'bg-emerald-50', text: 'text-emerald-800', border: 'border-emerald-200' },
  failed: { label: 'Bóc tách thất bại', bg: 'bg-rose-50', text: 'text-rose-800', border: 'border-rose-200' },
  cancelled: { label: 'Đã hủy', bg: 'bg-stone-100', text: 'text-stone-600', border: 'border-stone-200' },
  replaced: { label: 'Đã thay thế', bg: 'bg-stone-100', text: 'text-stone-600', border: 'border-stone-200' },
};

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// ──────────────── Hộp thoại Tải đề cương ────────────────

function UploadSyllabusDialog({
  open,
  onOpenChange,
  onUpload,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpload: (file: File) => Promise<void>;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) {
      setFile(null);
      setError(null);
      setLoading(false);
    }
  }, [open]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!file || loading) return;

    const name = file.name.toLowerCase();
    if (!name.endsWith('.pdf') && !name.endsWith('.docx')) {
      setError('Chỉ hỗ trợ tệp định dạng .pdf hoặc .docx');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setError('Dung lượng tệp vượt quá giới hạn 20MB.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await onUpload(file);
      onOpenChange(false);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <ModalShell
      open={open}
      onOpenChange={onOpenChange}
      widthClass="w-[520px]"
      title="Tải đề cương môn học"
      description="Hệ thống AI sẽ tự động phân tích và bóc tách các chuẩn đầu ra, ánh xạ chương và ma trận đánh giá từ đề cương (.pdf hoặc .docx)."
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 px-6 py-5">
        <ErrorBanner message={error} />

        <div className="flex flex-col gap-1.5">
          <FieldLabel htmlFor="syllabus-file">Chọn tệp đề cương *</FieldLabel>
          <input
            id="syllabus-file"
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            disabled={loading}
            onChange={(e) => {
              const selected = e.target.files?.[0] || null;
              setFile(selected);
              setError(null);
            }}
            className={`${fieldClass()} h-10 file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-stone-100 file:text-stone-700 hover:file:bg-stone-200 cursor-pointer`}
          />
          <p className="text-[11px] text-hust-placeholder">
            Định dạng hợp lệ: .pdf, .docx. Dung lượng tối đa: 20 MB.
          </p>
        </div>

        {file && (
          <div className="flex items-center gap-2 rounded-lg border border-stone-200 bg-stone-50 p-2.5 text-xs text-stone-700">
            <FileText className="size-4 shrink-0 text-stone-500" />
            <span className="font-medium truncate flex-1">{file.name}</span>
            <span className="text-stone-400 tabular-nums">{(file.size / (1024 * 1024)).toFixed(2)} MB</span>
          </div>
        )}

        <div className="flex justify-end gap-2.5 pt-2">
          <SecondaryButton disabled={loading} onClick={() => onOpenChange(false)}>
            Hủy
          </SecondaryButton>
          <PrimaryButton type="submit" disabled={!file || loading}>
            {loading ? 'Đang tải lên…' : 'Bắt đầu bóc tách'}
          </PrimaryButton>
        </div>
      </form>
    </ModalShell>
  );
}

// ──────────────── Biểu mẫu thêm / sửa chuẩn đầu ra ────────────────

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

// ──────────────── Ba thẻ đề xuất kết quả bóc tách AI ────────────────

function SyllabusReviewSection({
  review,
  canEdit,
  onEditOutcome,
}: {
  review: SyllabusReview;
  canEdit: boolean;
  onEditOutcome: (outcome: Outcome) => void;
}) {
  const [tab, setTab] = useState<'outcomes' | 'topics' | 'assessments'>('outcomes');

  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-200/60 pb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="size-4 text-amber-700" />
          <h3 className="text-sm font-bold text-amber-950">
            Kết quả đề xuất từ AI bóc tách đề cương
          </h3>
          <span className="rounded bg-amber-200/80 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
            Chờ duyệt
          </span>
        </div>
        <div className="flex gap-1 rounded-lg bg-amber-100/70 p-1 text-xs">
          <button
            type="button"
            onClick={() => setTab('outcomes')}
            className={cn(
              'rounded-md px-3 py-1 font-medium transition-colors',
              tab === 'outcomes' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600 hover:text-stone-900',
            )}
          >
            1. Chuẩn đầu ra ({review.outcomes.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('topics')}
            className={cn(
              'rounded-md px-3 py-1 font-medium transition-colors',
              tab === 'topics' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600 hover:text-stone-900',
            )}
          >
            2. Ánh xạ chương ({review.topicMappings.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('assessments')}
            className={cn(
              'rounded-md px-3 py-1 font-medium transition-colors',
              tab === 'assessments' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600 hover:text-stone-900',
            )}
          >
            3. Ma trận đánh giá ({review.assessmentComponents.length})
          </button>
        </div>
      </div>

      {/* Thẻ 1: Chuẩn đầu ra */}
      {tab === 'outcomes' && (
        <div className="space-y-2">
          <div className="overflow-x-auto rounded-lg border border-amber-200 bg-white">
            <table className="w-full min-w-[800px] border-collapse text-left">
              <thead>
                <tr className="h-9 border-b border-stone-200 bg-stone-50 text-[11px] font-semibold uppercase text-stone-500">
                  <th className="w-[80px] px-4">Mã</th>
                  <th className="px-3">Phát biểu</th>
                  <th className="w-[80px] px-3">PLO</th>
                  <th className="w-[110px] px-3">Đóng góp</th>
                  <th className="w-[120px] px-3">Mức Bloom *</th>
                  {canEdit && <th className="w-[80px] px-4 text-right">Sửa</th>}
                </tr>
              </thead>
              <tbody>
                {review.outcomes.map((o) => (
                  <tr key={o.id} className="border-b border-stone-100 last:border-b-0 align-top text-xs">
                    <td className="px-4 py-2.5 font-mono font-semibold text-stone-900">{o.code}</td>
                    <td className="px-3 py-2.5">
                      <p className="text-stone-900 leading-relaxed">{o.statementVi}</p>
                      {o.statementEn && <p className="text-[11px] italic text-stone-500 mt-0.5">{o.statementEn}</p>}
                    </td>
                    <td className="px-3 py-2.5 text-stone-600">{o.linkedPlo ?? '—'}</td>
                    <td className="px-3 py-2.5 text-stone-600">
                      {o.contributionLevel} — {CONTRIBUTION_LABEL[o.contributionLevel]}
                    </td>
                    <td className="px-3 py-2.5 text-stone-600">
                      {o.bloomLevel ? BLOOM_LABEL[o.bloomLevel] : '—'}
                    </td>
                    {canEdit && (
                      <td className="px-4 py-2 text-right">
                        <IconButton
                          title="Sửa chuẩn đề xuất"
                          onClick={() =>
                            onEditOutcome({
                              id: o.id,
                              code: o.code,
                              statementVi: o.statementVi,
                              statementEn: o.statementEn,
                              linkedPlo: o.linkedPlo,
                              contributionLevel: o.contributionLevel,
                              bloomLevel: o.bloomLevel ?? 'understand',
                              orderNo: 0,
                              isManual: o.isManual,
                              status: 'active',
                              referenceCount: 0,
                              createdByCode: '',
                            })
                          }
                        >
                          <Pencil className="size-3.5" aria-hidden />
                        </IconButton>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-stone-500 italic">
            * Chú thích: Cột Mức Bloom do hệ thống AI suy luận từ phát biểu chuẩn đầu ra, không có trong đề cương gốc (FC.LMSC.CDR.09).
          </p>
        </div>
      )}

      {/* Thẻ 2: Ánh xạ chương */}
      {tab === 'topics' && (
        <div className="space-y-3">
          {review.unmatchedTopicCount > 0 && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-100/60 px-3.5 py-2.5 text-xs text-amber-900"
            >
              <AlertCircle className="size-4 shrink-0 text-amber-700" />
              <span>
                Còn <strong>{review.unmatchedTopicCount}</strong> dòng chương trong đề cương chưa khớp danh mục chương của môn — chưa gắn được chuẩn cho các dòng này (không chặn duyệt).
              </span>
            </div>
          )}

          <div className="overflow-x-auto rounded-lg border border-amber-200 bg-white">
            <table className="w-full min-w-[600px] border-collapse text-left">
              <thead>
                <tr className="h-9 border-b border-stone-200 bg-stone-50 text-[11px] font-semibold uppercase text-stone-500">
                  <th className="w-[120px] px-4">Mã chuẩn</th>
                  <th className="w-[120px] px-3">Mã chương</th>
                  <th className="px-4">Tên chương ánh xạ</th>
                </tr>
              </thead>
              <tbody>
                {review.topicMappings.map((m, idx) => (
                  <tr key={`${m.outcomeCode}-${m.topicCode}-${idx}`} className="border-b border-stone-100 last:border-b-0 text-xs">
                    <td className="px-4 py-2.5 font-mono font-semibold text-stone-900">{m.outcomeCode}</td>
                    <td className="px-3 py-2.5 font-mono text-stone-700">{m.topicCode}</td>
                    <td className="px-4 py-2.5 text-stone-800">{m.topicName}</td>
                  </tr>
                ))}
                {review.topicMappings.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-4 py-6 text-center text-xs text-stone-500">
                      Chưa có ánh xạ chương nào được trích xuất.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Thẻ 3: Ma trận đánh giá */}
      {tab === 'assessments' && (
        <div className="space-y-4">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-stone-600 mb-2">
              Các thành phần đánh giá học phần
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {review.assessmentComponents.map((c) => (
                <div key={c.id} className="rounded-lg border border-stone-200 bg-white p-3 shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-stone-900">{c.name}</span>
                    <span className="rounded bg-stone-100 px-2 py-0.5 text-xs font-bold text-stone-700 tabular-nums">
                      {c.weightPercent}%
                    </span>
                  </div>
                  {c.timing && <p className="text-[11px] text-stone-500 mt-1">Thời điểm: {c.timing}</p>}
                </div>
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-stone-600 mb-2">
              Ma trận hình thức đánh giá theo chuẩn
            </h4>
            <div className="overflow-x-auto rounded-lg border border-amber-200 bg-white">
              <table className="w-full min-w-[600px] border-collapse text-left">
                <thead>
                  <tr className="h-9 border-b border-stone-200 bg-stone-50 text-[11px] font-semibold uppercase text-stone-500">
                    <th className="w-[120px] px-4">Mã chuẩn</th>
                    <th className="w-[180px] px-3">Thành phần đánh giá</th>
                    <th className="px-4">Hình thức đánh giá</th>
                  </tr>
                </thead>
                <tbody>
                  {review.outcomeAssessments.map((a, idx) => (
                    <tr key={`${a.outcomeCode}-${a.componentId}-${idx}`} className="border-b border-stone-100 last:border-b-0 text-xs">
                      <td className="px-4 py-2.5 font-mono font-semibold text-stone-900">{a.outcomeCode}</td>
                      <td className="px-3 py-2.5 font-medium text-stone-800">{a.componentName}</td>
                      <td className="px-4 py-2.5 text-stone-700">
                        <span className="rounded border border-stone-200 bg-stone-50 px-2 py-0.5 text-[11px]">
                          {ASSESSMENT_FORM_LABEL[a.form] ?? a.form}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {review.outcomeAssessments.length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-4 py-6 text-center text-xs text-stone-500">
                        Chưa có ma trận đánh giá nào được trích xuất.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ──────────────── Panel chính ────────────────

export function OutcomesPanel({
  list,
  onCreate,
  onUpdate,
  onHide,
  onShow,
  onDelete,
  syllabus,
  onUploadSyllabus,
  onRetrySyllabus,
  onApproveSyllabus,
  onReloadStatus,
}: OutcomesPanelProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Outcome | null>(null);
  const [deleting, setDeleting] = useState<Outcome | null>(null);
  const [rowError, setRowError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Trạng thái cho Đề cương & AI bóc tách
  const [uploadOpen, setUploadOpen] = useState(false);
  const [approving, setApproving] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [syllabusError, setSyllabusError] = useState<string | null>(null);

  const { canEdit } = list;
  const addDisabled = !canEdit || list.atCapacity;

  const isProcessing =
    syllabus?.status === 'uploading' ||
    syllabus?.status === 'queued' ||
    syllabus?.status === 'processing';

  const uploadDisabled = !canEdit || isProcessing;

  // Polling tự động khi đề cương đang trong tiến trình xử lý ngầm (4s/lần)
  useEffect(() => {
    if (!syllabus || !onReloadStatus) return;
    if (!isProcessing) return;

    const timer = setInterval(() => {
      void onReloadStatus();
    }, 4000);

    return () => clearInterval(timer);
  }, [syllabus?.status, isProcessing, onReloadStatus]);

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

  async function handleRetry() {
    if (!syllabus || !onRetrySyllabus || retrying) return;
    setRetrying(true);
    setSyllabusError(null);
    try {
      await onRetrySyllabus(syllabus.id);
    } catch (err) {
      setSyllabusError(apiErrorMessage(err));
    } finally {
      setRetrying(false);
    }
  }

  async function handleApprove() {
    if (!syllabus || !onApproveSyllabus || approving) return;
    setApproving(true);
    setSyllabusError(null);
    try {
      await onApproveSyllabus(syllabus.id);
    } catch (err) {
      setSyllabusError(apiErrorMessage(err));
    } finally {
      setApproving(false);
    }
  }

  return (
    <section aria-label="Chuẩn đầu ra môn học" className="flex flex-1 flex-col gap-5">
      {/* Top Header & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-base font-semibold leading-6 text-hust-ink">
            Chuẩn đầu ra — {list.courseCode} {list.courseName}
          </h2>
          <p className="text-xs leading-4 text-hust-secondary">
            {list.outcomes.length}/{OUTCOMES_PER_COURSE_MAX} chuẩn • Dùng chung cho mọi lớp của môn học
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {onUploadSyllabus && (
            <button
              type="button"
              disabled={uploadDisabled}
              title={
                !canEdit
                  ? 'Bạn chỉ có quyền xem chuẩn đầu ra'
                  : isProcessing
                    ? 'Đang có đề cương trong tiến trình xử lý'
                    : undefined
              }
              onClick={() => setUploadOpen(true)}
              className="flex h-9 items-center gap-1.5 rounded-md border border-stone-300 bg-white px-3.5 text-xs font-medium leading-4 text-stone-700 outline-none hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <UploadCloud className="size-3.5" aria-hidden />
              Tải đề cương
            </button>
          )}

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
      </div>

      {/* 3.1. Khung thông tin đề cương hiện hành (chỉ hiện khi đã từng tải đề cương) */}
      {syllabus && (
        <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-2xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex size-9 items-center justify-center rounded-lg border border-stone-200 bg-stone-50 text-stone-600">
                <FileCheck className="size-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-stone-900">{syllabus.fileName}</span>
                  <span className="text-[11px] text-stone-400">v{syllabus.versionNo}</span>
                  {/* Badge trạng thái */}
                  {(() => {
                    const cfg = SYLLABUS_STATUS_CONFIG[syllabus.status] || {
                      label: syllabus.status,
                      bg: 'bg-stone-100',
                      text: 'text-stone-700',
                      border: 'border-stone-200',
                    };
                    return (
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold border',
                          cfg.bg,
                          cfg.text,
                          cfg.border,
                        )}
                      >
                        {isProcessing && <RefreshCw className="size-3 animate-spin" />}
                        {cfg.label}
                      </span>
                    );
                  })()}
                </div>
                <div className="flex items-center gap-2 text-[11px] text-stone-500 mt-0.5">
                  <Clock className="size-3 text-stone-400" />
                  <span>Tải lên lúc: {formatDateTime(syllabus.uploadedAt)}</span>
                  {syllabus.extractedCount !== null && (
                    <>
                      <span>•</span>
                      <span>Bóc tách: {syllabus.extractedCount} chuẩn</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Các nút hành động trên đề cương */}
            <div className="flex items-center gap-2">
              {syllabus.status === 'failed' && onRetrySyllabus && (
                <button
                  type="button"
                  disabled={retrying}
                  onClick={() => void handleRetry()}
                  className="flex h-8 items-center gap-1.5 rounded-md border border-rose-300 bg-rose-50 px-3 text-xs font-semibold text-rose-800 hover:bg-rose-100 disabled:opacity-40"
                >
                  <RefreshCw className={cn('size-3.5', retrying && 'animate-spin')} />
                  {retrying ? 'Đang thử lại…' : 'Thử lại'}
                </button>
              )}

              {syllabus.status === 'pending_review' && onApproveSyllabus && canEdit && (
                <button
                  type="button"
                  disabled={approving}
                  onClick={() => void handleApprove()}
                  className="flex h-8 items-center gap-1.5 rounded-md bg-emerald-700 px-3.5 text-xs font-semibold text-white hover:bg-emerald-800 shadow-xs disabled:opacity-40"
                >
                  <CheckCircle2 className="size-3.5" />
                  {approving ? 'Đang duyệt…' : 'Duyệt danh sách'}
                </button>
              )}
            </div>
          </div>

          {/* Lỗi thất bại khi bóc tách */}
          {syllabus.status === 'failed' && syllabus.failureReason && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 flex items-start gap-2"
            >
              <AlertCircle className="size-4 shrink-0 text-rose-600 mt-0.5" />
              <span>{syllabus.failureReason}</span>
            </div>
          )}

          {/* Lỗi thao tác duyệt / thử lại */}
          {syllabusError && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 flex items-start gap-2"
            >
              <AlertCircle className="size-4 shrink-0 text-rose-600 mt-0.5" />
              <span>{syllabusError}</span>
            </div>
          )}
        </div>
      )}

      {/* 3.3. Ba thẻ đề xuất khi pending_review */}
      {syllabus?.status === 'pending_review' && syllabus.review && (
        <SyllabusReviewSection
          review={syllabus.review}
          canEdit={canEdit}
          onEditOutcome={(o) => {
            setEditing(o);
            setFormOpen(true);
          }}
        />
      )}

      {rowError && (
        <div
          role="alert"
          className="rounded-md border border-hust-errorborder bg-hust-errorbg px-3 py-2 text-xs leading-4 text-hust-error"
        >
          {rowError}
        </div>
      )}

      {/* Danh sách chuẩn đầu ra chính thức (Đang dùng) */}
      <div className="space-y-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
          Danh sách chuẩn đầu ra đã hiệu lực ({list.outcomes.length})
        </h3>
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
              Môn học chưa có chuẩn đầu ra nào có hiệu lực.
              {canEdit ? ' Bấm “Tải đề cương” để AI bóc tách hoặc “Thêm chuẩn đầu ra” để khai báo thủ công.' : ''}
            </p>
          )}
        </div>
      </div>

      {canEdit && <p className="text-[11px] leading-4 text-hust-placeholder">{list.referenceNote}</p>}

      {/* Dialogs */}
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
      {onUploadSyllabus && (
        <UploadSyllabusDialog
          open={uploadOpen}
          onOpenChange={setUploadOpen}
          onUpload={onUploadSyllabus}
        />
      )}
    </section>
  );
}
export default OutcomesPanel;
