import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import {
  ErrorBanner,
  FieldLabel,
  ModalShell,
  PrimaryButton,
  SecondaryButton,
  fieldClass,
} from '@/components/ui/modal-shell';
import {
  MATERIAL_ACCEPT,
  MATERIAL_TITLE_MAX,
  type Material,
  type MaterialImpact,
  type TopicChoice,
} from '@/api/materials';
import { errorMessage } from '@/api/errors';
import { apiErrorMessage } from '@/lib/errors';

/**
 * Bốn hộp thoại của kho tài liệu (FC.LMSC.TLH): tải lên, sửa thông tin, thay
 * phiên bản, gỡ hai bước. Mọi câu lỗi từ máy chủ hiện nguyên văn.
 */

const MB = 1024 * 1024;

/** Kiểm tệp ở trình duyệt trước khi gửi — trả `null` nếu hợp lệ. */
function checkFile(file: File | null, maxMb: number): string | null {
  const fallback = errorMessage('E-LM-10').replace('{Giới hạn}', String(maxMb));
  if (!file || file.size === 0) return fallback;
  if (!/\.(pdf|docx|txt)$/i.test(file.name)) return fallback;
  if (file.size > maxMb * MB) return fallback;
  return null;
}

function FilePicker({
  id,
  file,
  onChange,
  disabled,
  invalid,
  maxMb,
}: {
  id: string;
  file: File | null;
  onChange: (f: File | null) => void;
  disabled: boolean;
  invalid: boolean;
  maxMb: number;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel htmlFor={id}>Tệp tài liệu *</FieldLabel>
      <input
        ref={ref}
        id={id}
        type="file"
        accept={MATERIAL_ACCEPT}
        disabled={disabled}
        onChange={(e) => onChange(e.target.files?.[0] ?? null)}
        aria-invalid={invalid || undefined}
        className={`${fieldClass(invalid)} h-9 py-1.5 file:mr-3 file:rounded file:border-0 file:bg-hust-support file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-hust-ink`}
      />
      <p className="text-[11px] leading-4 text-hust-placeholder">
        Chấp nhận PDF, Word (.docx), Text (.txt) — tối đa {maxMb} MB.
        {file ? ` Đã chọn: ${file.name} (${(file.size / MB).toFixed(2)} MB).` : ''}
      </p>
    </div>
  );
}

// ──────────────── 1. Tải lên ────────────────

export function UploadMaterialDialog({
  open,
  onOpenChange,
  maxFileSizeMb,
  topicChoices,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  maxFileSizeMb: number;
  topicChoices: TopicChoice[];
  onSubmit: (input: { file: File; title: string; topicId?: string }) => Promise<void>;
}) {
  const baseId = useId();
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [titleTouched, setTitleTouched] = useState(false);
  const [topicId, setTopicId] = useState('');
  const [invalid, setInvalid] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFile(null);
    setTitle('');
    setTitleTouched(false);
    setTopicId('');
    setInvalid(new Set());
    setError(null);
    setLoading(false);
  }, [open]);

  function pick(f: File | null) {
    setFile(f);
    // Mặc định điền tên tệp (bỏ đuôi) cho tới khi người dùng tự sửa tiêu đề.
    if (f && !titleTouched) setTitle(f.name.replace(/\.[^.]+$/, '').slice(0, MATERIAL_TITLE_MAX));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    const bad = new Set<string>();
    const fileError = checkFile(file, maxFileSizeMb);
    if (fileError) bad.add('file');
    if (!title.trim() || title.trim().length > MATERIAL_TITLE_MAX) bad.add('title');
    if (bad.size > 0) {
      setInvalid(bad);
      setError(
        fileError ??
          `Tiêu đề tài liệu là bắt buộc và tối đa ${MATERIAL_TITLE_MAX} ký tự.`,
      );
      return;
    }
    setInvalid(new Set());
    setError(null);
    setLoading(true);
    try {
      await onSubmit({ file: file!, title: title.trim(), topicId: topicId || undefined });
      onOpenChange(false);
    } catch (err) {
      setInvalid(new Set(['file']));
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <ModalShell
      open={open}
      onOpenChange={onOpenChange}
      title="Tải tài liệu lên"
      description="Tài liệu hợp lệ sẽ chờ lập chỉ mục cho Trợ giảng AI (FC.LMSC.TLH)."
    >
      <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto px-6 py-5">
        <ErrorBanner message={error} />
        <FilePicker
          id={`${baseId}-file`}
          file={file}
          onChange={pick}
          disabled={loading}
          invalid={invalid.has('file')}
          maxMb={maxFileSizeMb}
        />
        <div className="flex flex-col gap-1.5">
          <FieldLabel htmlFor={`${baseId}-title`}>Tiêu đề tài liệu *</FieldLabel>
          <input
            id={`${baseId}-title`}
            value={title}
            maxLength={MATERIAL_TITLE_MAX}
            disabled={loading}
            onChange={(e) => {
              setTitleTouched(true);
              setTitle(e.target.value);
            }}
            aria-invalid={invalid.has('title') || undefined}
            className={`${fieldClass(invalid.has('title'))} h-9`}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <FieldLabel htmlFor={`${baseId}-topic`}>Chương liên quan</FieldLabel>
          <select
            id={`${baseId}-topic`}
            value={topicId}
            disabled={loading}
            onChange={(e) => setTopicId(e.target.value)}
            className={`${fieldClass()} h-9`}
          >
            <option value="">Chưa gắn chương</option>
            {topicChoices.map((t) => (
              <option key={t.id} value={t.id}>
                {t.code} — {t.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex justify-end gap-2.5 pt-1">
          <SecondaryButton disabled={loading} onClick={() => onOpenChange(false)}>
            Hủy
          </SecondaryButton>
          <PrimaryButton type="submit" disabled={loading}>
            {loading ? 'Đang tải lên…' : 'Tải lên'}
          </PrimaryButton>
        </div>
      </form>
    </ModalShell>
  );
}

// ──────────────── 2. Sửa thông tin ────────────────

export function EditMaterialDialog({
  material,
  onOpenChange,
  topicChoices,
  onSubmit,
}: {
  material: Material | null;
  onOpenChange: (open: boolean) => void;
  topicChoices: TopicChoice[];
  /** `topicId: ''` nghĩa là bỏ gắn chương; bỏ hẳn trường nghĩa là giữ nguyên. */
  onSubmit: (id: string, input: { title?: string; topicId?: string }) => Promise<void>;
}) {
  const baseId = useId();
  const [title, setTitle] = useState('');
  const [topicId, setTopicId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!material) return;
    setTitle(material.title);
    setTopicId(material.topicId ?? '');
    setError(null);
    setLoading(false);
  }, [material]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!material || loading) return;
    if (!title.trim() || title.trim().length > MATERIAL_TITLE_MAX) {
      setError(`Tiêu đề tài liệu là bắt buộc và tối đa ${MATERIAL_TITLE_MAX} ký tự.`);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await onSubmit(material.id, { title: title.trim(), topicId });
      onOpenChange(false);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  // Chương đang gắn nhưng đã bị ẩn không nằm trong `topicChoices` — giữ lại một
  // lựa chọn để hộp chọn không âm thầm đổi về "Chưa gắn chương".
  const hiddenCurrent =
    material?.topicId && !topicChoices.some((t) => t.id === material.topicId)
      ? { id: material.topicId, label: `${material.topicCode} — ${material.topicName} (đã ẩn)` }
      : null;

  return (
    <ModalShell
      open={material !== null}
      onOpenChange={onOpenChange}
      title="Sửa thông tin tài liệu"
      description="Đổi tiêu đề hoặc chương liên quan — không tạo phiên bản mới."
    >
      <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto px-6 py-5">
        <ErrorBanner message={error} />
        <div className="flex flex-col gap-1.5">
          <FieldLabel htmlFor={`${baseId}-title`}>Tiêu đề tài liệu *</FieldLabel>
          <input
            id={`${baseId}-title`}
            value={title}
            maxLength={MATERIAL_TITLE_MAX}
            disabled={loading}
            onChange={(e) => setTitle(e.target.value)}
            className={`${fieldClass()} h-9`}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <FieldLabel htmlFor={`${baseId}-topic`}>Chương liên quan</FieldLabel>
          <select
            id={`${baseId}-topic`}
            value={topicId}
            disabled={loading}
            onChange={(e) => setTopicId(e.target.value)}
            className={`${fieldClass()} h-9`}
          >
            <option value="">Chưa gắn chương</option>
            {hiddenCurrent && <option value={hiddenCurrent.id}>{hiddenCurrent.label}</option>}
            {topicChoices.map((t) => (
              <option key={t.id} value={t.id}>
                {t.code} — {t.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex justify-end gap-2.5 pt-1">
          <SecondaryButton disabled={loading} onClick={() => onOpenChange(false)}>
            Hủy
          </SecondaryButton>
          <PrimaryButton type="submit" disabled={loading}>
            {loading ? 'Đang lưu…' : 'Lưu thay đổi'}
          </PrimaryButton>
        </div>
      </form>
    </ModalShell>
  );
}

// ──────────────── 3. Thay phiên bản ────────────────

export function ReplaceVersionDialog({
  material,
  onOpenChange,
  maxFileSizeMb,
  onSubmit,
}: {
  material: Material | null;
  onOpenChange: (open: boolean) => void;
  maxFileSizeMb: number;
  onSubmit: (id: string, file: File) => Promise<void>;
}) {
  const baseId = useId();
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!material) return;
    setFile(null);
    setError(null);
    setLoading(false);
  }, [material]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!material || loading) return;
    const fileError = checkFile(file, maxFileSizeMb);
    if (fileError) {
      setError(fileError);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await onSubmit(material.id, file!);
      onOpenChange(false);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <ModalShell
      open={material !== null}
      onOpenChange={onOpenChange}
      title="Thay phiên bản mới"
      description={material ? `${material.title} — hiện là phiên bản ${material.versionNo}` : ''}
    >
      <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto px-6 py-5">
        <ErrorBanner message={error} />
        <FilePicker
          id={`${baseId}-file`}
          file={file}
          onChange={setFile}
          disabled={loading}
          invalid={error !== null}
          maxMb={maxFileSizeMb}
        />
        <p className="rounded-md border border-hust-infoborder bg-hust-infobg px-3 py-2 text-xs leading-5 text-hust-info">
          Tiêu đề và chương giữ nguyên theo bản cũ. Bản cũ chuyển sang <strong>Đã thay thế</strong> — giảng viên vẫn
          tra lại được, sinh viên thì không.
        </p>
        <div className="flex justify-end gap-2.5 pt-1">
          <SecondaryButton disabled={loading} onClick={() => onOpenChange(false)}>
            Hủy
          </SecondaryButton>
          <PrimaryButton type="submit" disabled={loading}>
            {loading ? 'Đang tải lên…' : 'Thay phiên bản'}
          </PrimaryButton>
        </div>
      </form>
    </ModalShell>
  );
}

// ──────────────── 4. Gỡ tài liệu — hai bước ────────────────

function ImpactStat({ label, value }: { label: string; value: number | null }) {
  return (
    <div className="flex flex-1 flex-col gap-1 rounded-md border border-hust-subtle bg-hust-page px-3 py-2.5">
      <span className="text-[11px] leading-4 text-hust-placeholder">{label}</span>
      {/* `null` là CHƯA ĐO ĐƯỢC — tuyệt đối không hiện 0, vì 0 bị đọc thành "không ảnh hưởng gì". */}
      {value === null ? (
        <span className="text-[13px] font-medium leading-5 text-hust-secondary">Chưa đo được</span>
      ) : (
        <span className="text-lg font-bold leading-6 tabular-nums text-hust-ink">{value}</span>
      )}
    </div>
  );
}

export function RemoveMaterialDialog({
  material,
  onOpenChange,
  onLoadImpact,
  onConfirm,
}: {
  material: Material | null;
  onOpenChange: (open: boolean) => void;
  onLoadImpact: (id: string) => Promise<MaterialImpact>;
  onConfirm: (id: string) => Promise<void>;
}) {
  const [impact, setImpact] = useState<MaterialImpact | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [removing, setRemoving] = useState(false);

  useEffect(() => {
    if (!material) return;
    let cancelled = false;
    setImpact(null);
    setError(null);
    setRemoving(false);
    setLoading(true);
    onLoadImpact(material.id)
      .then((r) => !cancelled && setImpact(r))
      .catch((err) => !cancelled && setError(apiErrorMessage(err)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [material]);

  async function confirm() {
    if (!material || removing) return;
    setRemoving(true);
    setError(null);
    try {
      await onConfirm(material.id);
      onOpenChange(false);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setRemoving(false);
    }
  }

  return (
    <ModalShell
      open={material !== null}
      onOpenChange={onOpenChange}
      title="Gỡ tài liệu khỏi lớp"
      description={material ? material.title : ''}
    >
      <div className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto px-6 py-5">
        <ErrorBanner message={error} />
        {loading ? (
          <p className="text-xs leading-5 text-hust-placeholder">Đang kiểm tra mức độ ảnh hưởng…</p>
        ) : impact ? (
          <>
            <p className="text-xs leading-5 text-hust-secondary">
              Tài liệu bị gỡ khỏi danh sách (xóa mềm). Tệp và các trích dẫn đã lưu vẫn còn nguyên.
            </p>
            <div className="flex gap-2.5">
              <ImpactStat label="Câu trả lời của Trợ giảng" value={impact.tutorAnswers} />
              <ImpactStat label="Chặng lộ trình" value={impact.pathStages} />
              <ImpactStat label="Câu hỏi trắc nghiệm" value={impact.quizQuestions} />
            </div>
            <p className="text-[11px] leading-4 text-hust-placeholder">{impact.note}</p>
          </>
        ) : null}
        <div className="flex justify-end gap-2.5 pt-1">
          <SecondaryButton disabled={removing} onClick={() => onOpenChange(false)}>
            Hủy
          </SecondaryButton>
          <PrimaryButton tone="danger" disabled={loading || removing || !impact} onClick={confirm}>
            {removing ? 'Đang gỡ…' : 'Xác nhận gỡ'}
          </PrimaryButton>
        </div>
      </div>
    </ModalShell>
  );
}
