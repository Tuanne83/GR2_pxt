import React, { useEffect, useMemo, useState } from 'react';
import type {
  CreateAssignmentInput,
  EssayAssignment,
  EssayRubric,
  PromptAttachment,
  RubricCriterionInput,
} from '@/types/essay';
import type { Outcome } from '@/api/outcomes';
import { ApiError } from '@/api/client';
import { errorMessage } from '@/api/errors';
import { TutorMarkdownContent } from '@/components/tutor/TutorMarkdownContent';
import {
  ESSAY_ASSIGNMENT_BADGE_STYLE,
  ESSAY_ASSIGNMENT_STATUS_LABEL,
  computeOutcomeCoverage,
  formatFileSize,
  formatScoreDisplay,
  normalizeOneDecimalString,
  scoreToCents,
  toDatetimeLocalInput,
  validateEssayPdfFile,
} from './essayHelpers';

export interface EditableRubricRow {
  localId: string;
  code: string;
  description: string;
  maxScore: string;
  outcomeId: string | null;
  aiSuggested?: boolean;
  warnFormMismatch?: boolean;
}

export interface EssayAssignmentConfigSavePayload {
  assignmentInput: CreateAssignmentInput;
  criteria: RubricCriterionInput[];
}

export interface EssayAssignmentConfigProps {
  courseCode?: string;
  courseName?: string;
  initialAssignment?: EssayAssignment | null;
  initialRubric?: EssayRubric | null;
  /** Danh sách chuẩn đầu ra môn học (`FC.LMSC.CDR`); rỗng thì ẩn cột CĐR và bảng độ phủ (`BR-13`). */
  outcomes?: Outcome[];
  /** Khi đã có >= 1 sinh viên nộp bài, khóa cấu trúc tiêu chí và điểm tối đa (`TD.04`, `NL.07`). */
  rubricLocked?: boolean;
  /** Tập ID chuẩn đầu ra mà đề cương KHÔNG đánh giá bằng bài luận (để cảnh báo tức thì trước khi PUT). */
  nonEssayOutcomeIds?: string[];
  onSuggestRubric?: (draft: {
    title: string;
    prompt: string;
    modelAnswer?: string;
    dueAt: string;
    closeAt: string;
    regradeWindowDays: number;
  }) => Promise<{ criteria: RubricCriterionInput[] }>;
  onUploadPromptAttachment?: (
    file: File,
    draft: CreateAssignmentInput,
  ) => Promise<EssayAssignment>;
  onRemovePromptAttachment?: () => Promise<EssayAssignment | void>;
  onDownloadPromptAttachment?: (attachment: PromptAttachment) => Promise<void> | void;
  onSaveDraft?: (payload: EssayAssignmentConfigSavePayload) => Promise<EssayRubric | void> | void;
  onPublish?: (payload: EssayAssignmentConfigSavePayload) => Promise<void> | void;
  onCancel: () => void;
}

function defaultFutureIso(daysAhead: number): string {
  const d = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  d.setHours(23, 59, 0, 0);
  return d.toISOString();
}

function makeDefaultRow(index: number): EditableRubricRow {
  return {
    localId: `row-${Date.now()}-${index}`,
    code: `C1.${index}`,
    description: '',
    maxScore: index === 1 ? '10.0' : '1.0',
    outcomeId: null,
    aiSuggested: false,
    warnFormMismatch: false,
  };
}

export const EssayAssignmentConfig: React.FC<EssayAssignmentConfigProps> = ({
  courseCode,
  courseName,
  initialAssignment = null,
  initialRubric = null,
  outcomes = [],
  rubricLocked = false,
  nonEssayOutcomeIds = [],
  onSuggestRubric,
  onUploadPromptAttachment,
  onRemovePromptAttachment,
  onDownloadPromptAttachment,
  onSaveDraft,
  onPublish,
  onCancel,
}) => {
  const [title, setTitle] = useState<string>(initialAssignment?.title ?? '');
  const [prompt, setPrompt] = useState<string>(initialAssignment?.prompt ?? '');
  const [previewPrompt, setPreviewPrompt] = useState<boolean>(false);
  const [promptAttachment, setPromptAttachment] = useState<PromptAttachment | null>(
    initialAssignment?.promptAttachment ?? null,
  );
  const [uploadingAttachment, setUploadingAttachment] = useState<boolean>(false);
  const [removingAttachment, setRemovingAttachment] = useState<boolean>(false);
  const [confirmRemoveAttachmentOpen, setConfirmRemoveAttachmentOpen] = useState<boolean>(false);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const [modelAnswer, setModelAnswer] = useState<string>(initialAssignment?.modelAnswer ?? '');
  const [dueAtLocal, setDueAtLocal] = useState<string>(() =>
    toDatetimeLocalInput(initialAssignment?.dueAt ?? defaultFutureIso(7)),
  );
  const [closeAtLocal, setCloseAtLocal] = useState<string>(() =>
    toDatetimeLocalInput(initialAssignment?.closeAt ?? initialAssignment?.dueAt ?? defaultFutureIso(7)),
  );
  const [closeTouched, setCloseTouched] = useState<boolean>(
    Boolean(initialAssignment && initialAssignment.closeAt !== initialAssignment.dueAt),
  );
  const [regradeWindowDays, setRegradeWindowDays] = useState<number>(
    initialAssignment?.regradeWindowDays ?? 7,
  );

  const [rows, setRows] = useState<EditableRubricRow[]>(() => {
    if (initialRubric && initialRubric.criteria.length > 0) {
      return initialRubric.criteria.map((c, idx) => ({
        localId: c.id || `init-${idx}`,
        code: c.code,
        description: c.description,
        maxScore: formatScoreDisplay(c.maxScore),
        outcomeId: c.outcomeId ?? null,
        aiSuggested: c.aiSuggested,
        warnFormMismatch: c.warnFormMismatch,
      }));
    }
    return [makeDefaultRow(1)];
  });

  useEffect(() => {
    if (initialAssignment) {
      setTitle(initialAssignment.title);
      setPrompt(initialAssignment.prompt);
      setModelAnswer(initialAssignment.modelAnswer ?? '');
      setDueAtLocal(toDatetimeLocalInput(initialAssignment.dueAt));
      setCloseAtLocal(toDatetimeLocalInput(initialAssignment.closeAt));
    }
    // Chỉ nạp lại các ô soạn thảo khi chuyển sang một bài tập khác (tránh xóa chữ nháp đang gõ khi upload tệp đính kèm).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialAssignment?.id]);

  useEffect(() => {
    setPromptAttachment(initialAssignment?.promptAttachment ?? null);
  }, [initialAssignment?.promptAttachment]);

  useEffect(() => {
    if (initialRubric && initialRubric.criteria.length > 0) {
      setRows(
        initialRubric.criteria.map((c, idx) => ({
          localId: c.id || `sync-${idx}`,
          code: c.code,
          description: c.description,
          maxScore: formatScoreDisplay(c.maxScore),
          outcomeId: c.outcomeId ?? null,
          aiSuggested: c.aiSuggested,
          warnFormMismatch: c.warnFormMismatch,
        })),
      );
    }
  }, [initialRubric]);

  const [suggesting, setSuggesting] = useState<boolean>(false);
  const [suggestNotice, setSuggestNotice] = useState<{ tone: 'info' | 'warn'; text: string } | null>(null);
  const [confirmOverwriteOpen, setConfirmOverwriteOpen] = useState<boolean>(false);

  const [savingDraft, setSavingDraft] = useState<boolean>(false);
  const [publishing, setPublishing] = useState<boolean>(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [rubricError, setRubricError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const activeOutcomes = useMemo(
    () => outcomes.filter((o) => o.status === 'active'),
    [outcomes],
  );
  const hasCourseOutcomes = activeOutcomes.length > 0;
  const nonEssaySet = useMemo(() => new Set(nonEssayOutcomeIds), [nonEssayOutcomeIds]);

  const outcomeCodeById = useMemo(
    () => new Map(activeOutcomes.map((o) => [o.id, o.code])),
    [activeOutcomes],
  );

  // Cộng điểm bằng số nguyên phần trăm điểm để tránh sai số dấu phẩy động (`BR-01`).
  const totalCents = useMemo(
    () => rows.reduce((sum, r) => sum + Math.max(0, scoreToCents(r.maxScore) ?? 0), 0),
    [rows],
  );
  const isExactTen = totalCents === 1000;
  const totalDisplay = formatScoreDisplay(totalCents / 100);
  const diffCents = 1000 - totalCents;

  const coverage = useMemo(
    () => computeOutcomeCoverage(rows, activeOutcomes),
    [rows, activeOutcomes],
  );

  const handleDueChange = (nextDue: string) => {
    setDueAtLocal(nextDue);
    if (!closeTouched) {
      setCloseAtLocal(nextDue);
    }
    setScheduleError(null);
  };

  const handleAddRow = () => {
    if (rubricLocked || rows.length >= 10) return;
    const nextIdx = rows.length + 1;
    setRows((prev) => [
      ...prev,
      {
        localId: `row-${Date.now()}-${nextIdx}`,
        code: `C1.${nextIdx}`,
        description: '',
        maxScore: '1.0',
        outcomeId: null,
        aiSuggested: false,
        warnFormMismatch: false,
      },
    ]);
    setRubricError(null);
  };

  const handleRemoveRow = (localId: string) => {
    if (rubricLocked || rows.length <= 1) return;
    setRows((prev) => prev.filter((r) => r.localId !== localId));
    setRubricError(null);
  };

  const handleUpdateRow = (localId: string, patch: Partial<EditableRubricRow>) => {
    if (rubricLocked) return;
    setRows((prev) =>
      prev.map((r) => {
        if (r.localId !== localId) return r;
        const next = { ...r, ...patch };
        if ('outcomeId' in patch) {
          next.warnFormMismatch = Boolean(patch.outcomeId && nonEssaySet.has(patch.outcomeId));
        }
        return next;
      }),
    );
    setRubricError(null);
  };

  const hasFilledRubric = rows.some(
    (r) => r.description.trim().length > 0 || rows.length > 1,
  );

  const runAiSuggest = async () => {
    setConfirmOverwriteOpen(false);
    setSuggestNotice(null);

    if (!prompt.trim()) {
      setSuggestNotice({
        tone: 'warn',
        text: 'Vui lòng nhập Nội dung đề bài trước khi yêu cầu AI gợi ý tiêu chí barem.',
      });
      return;
    }

    if (!onSuggestRubric) return;

    setSuggesting(true);
    try {
      const dueIso = dueAtLocal ? new Date(dueAtLocal).toISOString() : defaultFutureIso(7);
      const closeIso = closeAtLocal ? new Date(closeAtLocal).toISOString() : dueIso;
      const res = await onSuggestRubric({
        title: title.trim() || 'Bài tập tự luận (Nháp)',
        prompt: prompt.trim(),
        modelAnswer: modelAnswer.trim() || undefined,
        dueAt: dueIso,
        closeAt: closeIso,
        regradeWindowDays,
      });
      if (res.criteria && res.criteria.length > 0) {
        setRows(
          res.criteria.slice(0, 10).map((c, idx) => ({
            localId: `ai-${Date.now()}-${idx}`,
            code: c.code || `C1.${idx + 1}`,
            description: c.description,
            maxScore: formatScoreDisplay(c.maxScore),
            outcomeId: c.outcomeId ?? null,
            aiSuggested: true,
            warnFormMismatch: Boolean(c.outcomeId && nonEssaySet.has(c.outcomeId)),
          })),
        );
        setSuggestNotice({
          tone: 'info',
          text: `AI đã đề xuất ${Math.min(res.criteria.length, 10)} tiêu chí barem (chưa lưu). Vui lòng rà soát, tinh chỉnh và bấm Lưu bản nháp hoặc Xuất bản bài tập.`,
        });
      }
    } catch {
      // NL.05 / BR-01: mở lại nút, không chặn form — giảng viên tiếp tục nhập tay bình thường.
      setSuggestNotice({
        tone: 'warn',
        text: 'Dịch vụ AI gợi ý tiêu chí barem tạm thời không phản hồi. Bạn có thể bấm thử lại hoặc tiếp tục nhập tay các tiêu chí bên dưới.',
      });
    } finally {
      setSuggesting(false);
    }
  };

  const handleClickSuggest = () => {
    if (rubricLocked || suggesting) return;
    if (!prompt.trim()) {
      setSuggestNotice({
        tone: 'warn',
        text: 'Vui lòng nhập Nội dung đề bài trước khi yêu cầu AI gợi ý tiêu chí barem.',
      });
      return;
    }
    if (hasFilledRubric) {
      setConfirmOverwriteOpen(true);
      return;
    }
    void runAiSuggest();
  };

  const buildCriteriaPayload = (): RubricCriterionInput[] =>
    rows.map((r) => ({
      code: r.code.trim(),
      description: r.description.trim(),
      maxScore: normalizeOneDecimalString(r.maxScore) ?? r.maxScore.trim(),
      outcomeId: r.outcomeId || null,
    }));

  const buildAssignmentInput = (): CreateAssignmentInput => ({
    title: title.trim(),
    prompt: prompt.trim(),
    modelAnswer: modelAnswer.trim() ? modelAnswer.trim() : undefined,
    dueAt: new Date(dueAtLocal).toISOString(),
    closeAt: new Date(closeAtLocal).toISOString(),
    regradeWindowDays,
  });

  const handlePromptAttachmentSelect = async (file: File | null) => {
    if (!file) return;
    setAttachmentError(null);
    setSavedNotice(null);

    const validationErr = validateEssayPdfFile(file);
    if (validationErr) {
      setAttachmentError(validationErr);
      return;
    }

    if (!onUploadPromptAttachment) return;

    const dueIso = dueAtLocal ? new Date(dueAtLocal).toISOString() : defaultFutureIso(7);
    const closeIso = closeAtLocal ? new Date(closeAtLocal).toISOString() : dueIso;
    const draftForEnsure: CreateAssignmentInput = {
      title: title.trim() || 'Bài tập tự luận (Nháp)',
      prompt: prompt.trim() || `Xem chi tiết đề bài trong tệp đính kèm (${file.name}).`,
      modelAnswer: modelAnswer.trim() || undefined,
      dueAt: dueIso,
      closeAt: closeIso,
      regradeWindowDays,
    };

    setUploadingAttachment(true);
    try {
      const updated = await onUploadPromptAttachment(file, draftForEnsure);
      setPromptAttachment(updated.promptAttachment);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'E-EG-04') {
        setAttachmentError(errorMessage('E-EG-04'));
      } else {
        setAttachmentError(err instanceof Error ? err.message : errorMessage('E-SYS-500'));
      }
    } finally {
      setUploadingAttachment(false);
    }
  };

  const handleConfirmRemoveAttachment = async () => {
    setConfirmRemoveAttachmentOpen(false);
    if (!onRemovePromptAttachment) {
      setPromptAttachment(null);
      return;
    }
    setAttachmentError(null);
    setRemovingAttachment(true);
    try {
      const updated = await onRemovePromptAttachment();
      setPromptAttachment(updated ? updated.promptAttachment : null);
    } catch (err) {
      setAttachmentError(err instanceof Error ? err.message : errorMessage('E-SYS-500'));
    } finally {
      setRemovingAttachment(false);
    }
  };

  const handleDownloadAttachmentClick = async () => {
    if (!promptAttachment || !onDownloadPromptAttachment) return;
    setAttachmentError(null);
    try {
      await onDownloadPromptAttachment(promptAttachment);
    } catch (err) {
      setAttachmentError(err instanceof Error ? err.message : errorMessage('E-SYS-500'));
    }
  };

  const validateCommonFields = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (title.trim().length < 5) {
      nextErrors.title = 'Tiêu đề bài tập bắt buộc nhập tối thiểu 5 ký tự.';
    }
    if (!prompt.trim()) {
      nextErrors.prompt = 'Nội dung đề bài không được để trống.';
    }
    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const validateScheduleForPublish = (): boolean => {
    if (!dueAtLocal || !closeAtLocal) {
      setScheduleError(errorMessage('E-EG-01'));
      return false;
    }
    const dueMs = new Date(dueAtLocal).getTime();
    const closeMs = new Date(closeAtLocal).getTime();
    const nowMs = Date.now();
    const invalidWindow =
      !Number.isInteger(regradeWindowDays) || regradeWindowDays < 1 || regradeWindowDays > 30;

    if (
      Number.isNaN(dueMs) ||
      Number.isNaN(closeMs) ||
      dueMs <= nowMs ||
      closeMs < dueMs ||
      invalidWindow
    ) {
      setScheduleError(errorMessage('E-EG-01'));
      return false;
    }
    setScheduleError(null);
    return true;
  };

  const validateRubricForPublish = (): boolean => {
    if (rows.length < 1 || rows.length > 10) {
      setRubricError('Bảng barem phải có từ 1 đến tối đa 10 tiêu chí chấm điểm.');
      return false;
    }

    const seenCodes = new Set<string>();
    for (let i = 0; i < rows.length; i += 1) {
      const r = rows[i];
      const normCode = r.code.trim().toUpperCase();
      if (!normCode) {
        setRubricError(`Dòng tiêu chí số ${i + 1} chưa nhập mã tiêu chí phân cấp (ví dụ C1.1).`);
        return false;
      }
      if (seenCodes.has(normCode)) {
        setRubricError(`Mã tiêu chí "${r.code.trim()}" đang bị trùng lặp trong bảng barem.`);
        return false;
      }
      seenCodes.add(normCode);

      if (!r.description.trim()) {
        setRubricError(`Tiêu chí ${r.code.trim()} chưa có mô tả yêu cầu đạt điểm.`);
        return false;
      }

      const cents = scoreToCents(r.maxScore);
      if (cents === null || cents <= 0 || cents > 1000) {
        setRubricError(
          `Tổng điểm các tiêu chí phải bằng chính xác 10.0 (Hiện tại: ${totalDisplay} đ). Điểm mỗi tiêu chí phải lớn hơn 0.0.`,
        );
        return false;
      }
    }

    if (!isExactTen) {
      setRubricError(
        `Tổng điểm các tiêu chí phải bằng chính xác 10.0 (Hiện tại: ${totalDisplay} đ).`,
      );
      return false;
    }

    setRubricError(null);
    return true;
  };

  const routeApiError = (err: unknown) => {
    if (err instanceof ApiError && err.code === 'E-EG-01') {
      const msg = err.message || errorMessage('E-EG-01');
      if (msg.includes('Hạn nộp') || msg.includes('Thời gian')) {
        setScheduleError(msg);
      } else {
        setRubricError(msg);
      }
      return;
    }
    setRubricError(err instanceof Error ? err.message : errorMessage('E-SYS-500'));
  };

  const handleSaveDraftClick = async () => {
    setSavedNotice(null);
    setScheduleError(null);
    setRubricError(null);
    if (!validateCommonFields()) return;
    if (!dueAtLocal || !closeAtLocal) {
      setScheduleError(errorMessage('E-EG-01'));
      return;
    }

    setSavingDraft(true);
    try {
      const savedRubric = await onSaveDraft?.({
        assignmentInput: buildAssignmentInput(),
        criteria: buildCriteriaPayload(),
      });
      if (savedRubric && savedRubric.criteria) {
        setRows(
          savedRubric.criteria.map((c, idx) => ({
            localId: c.id || `saved-${idx}`,
            code: c.code,
            description: c.description,
            maxScore: formatScoreDisplay(c.maxScore),
            outcomeId: c.outcomeId ?? null,
            aiSuggested: c.aiSuggested,
            warnFormMismatch: c.warnFormMismatch,
          })),
        );
      }
      setSavedNotice('Đã lưu bản nháp bài tập tự luận và bảng barem hiện tại.');
    } catch (err) {
      routeApiError(err);
    } finally {
      setSavingDraft(false);
    }
  };

  const handlePublishClick = async () => {
    setSavedNotice(null);
    const okFields = validateCommonFields();
    const okSchedule = validateScheduleForPublish();
    const okRubric = validateRubricForPublish();
    if (!okFields || !okSchedule || !okRubric) return;

    setPublishing(true);
    try {
      await onPublish?.({
        assignmentInput: buildAssignmentInput(),
        criteria: buildCriteriaPayload(),
      });
    } catch (err) {
      routeApiError(err);
    } finally {
      setPublishing(false);
    }
  };

  const assignmentStatus = initialAssignment?.status ?? 'draft';

  return (
    <div className="flex min-h-screen w-full flex-col bg-hust-page font-sans">
      {/* Thanh điều hướng tập trung 56px */}
      <header className="flex h-14 w-full shrink-0 items-center justify-between border-b border-hust-subtle bg-white px-6 lg:px-8">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onCancel}
            className="flex h-8 shrink-0 items-center rounded-md border border-hust-subtle bg-white px-3 text-xs font-medium text-hust-ink hover:bg-hust-support transition-colors"
          >
            ← Quay lại môn học
          </button>
          <div className="h-4 w-px bg-hust-subtle shrink-0" />
          <div className="truncate text-xs text-hust-secondary">
            {courseCode ? `${courseCode}${courseName ? ` · ${courseName}` : ''} / ` : ''}
            <strong className="font-semibold text-hust-ink">
              Thiết lập đề bài tự luận & Cấu hình Barem điểm
            </strong>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <span
            className={`rounded border px-2.5 py-1 text-[11px] font-semibold ${
              ESSAY_ASSIGNMENT_BADGE_STYLE[assignmentStatus]
            }`}
          >
            {ESSAY_ASSIGNMENT_STATUS_LABEL[assignmentStatus]}
          </span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 px-6 py-7">
        {savedNotice && (
          <div
            role="status"
            className="max-w-[820px] rounded-md border border-hust-successborder bg-hust-successbg px-4 py-2.5 text-xs font-medium text-hust-success"
          >
            {savedNotice}
          </div>
        )}

        {/* 7.1. Khối thông tin đề bài & thời gian — gọn trong khối vừa phải max-w-[820px] */}
        <section className="w-full max-w-[820px] rounded-lg border border-hust-subtle bg-white p-6 shadow-sm">
          <div className="mb-5 border-b border-hust-subtle pb-3">
            <h1 className="text-base font-bold text-hust-ink">
              1. Thông tin đề bài & Mốc thời gian nộp bài
            </h1>
            <p className="mt-1 text-xs text-hust-secondary">
              Cấu hình câu hỏi tự luận, hướng dẫn chấm tóm tắt cho AI và mốc khóa cổng nhận bài của lớp học phần.
            </p>
          </div>

          <div className="flex flex-col gap-4">
            {/* FC.CBTL.TDB.01 */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="essay-title" className="text-xs font-semibold text-hust-ink">
                Tiêu đề bài tập tự luận <span className="text-hust-error">*</span>
              </label>
              <input
                id="essay-title"
                type="text"
                maxLength={200}
                placeholder="Nhập tiêu đề bài tập tự luận..."
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (fieldErrors.title) setFieldErrors((p) => ({ ...p, title: '' }));
                }}
                className={`h-9 rounded-md border px-3 text-sm text-hust-ink outline-none focus:border-hust-action ${
                  fieldErrors.title ? 'border-hust-error bg-hust-errorbg/30' : 'border-hust-line bg-white'
                }`}
              />
              {fieldErrors.title && (
                <p role="alert" className="text-xs font-medium text-hust-error">
                  {fieldErrors.title}
                </p>
              )}
            </div>

            {/* FC.CBTL.TDB.02 */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="essay-prompt" className="text-xs font-semibold text-hust-ink">
                  Nội dung đề bài (Hỗ trợ Markdown & công thức) <span className="text-hust-error">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => setPreviewPrompt((v) => !v)}
                  className="text-xs font-medium text-hust-secondary hover:text-hust-ink underline"
                >
                  {previewPrompt ? 'Quay lại soạn thảo' : 'Xem trước định dạng'}
                </button>
              </div>
              {previewPrompt ? (
                <div className="min-h-[120px] rounded-md border border-hust-subtle bg-hust-page p-3.5 text-sm text-hust-ink">
                  {prompt.trim() ? (
                    <TutorMarkdownContent text={prompt} />
                  ) : (
                    <span className="text-xs italic text-hust-placeholder">Chưa có nội dung đề bài.</span>
                  )}
                </div>
              ) : (
                <textarea
                  id="essay-prompt"
                  rows={5}
                  maxLength={5000}
                  placeholder="Nhập câu hỏi và yêu cầu chi tiết của đề bài..."
                  value={prompt}
                  onChange={(e) => {
                    setPrompt(e.target.value);
                    if (fieldErrors.prompt) setFieldErrors((p) => ({ ...p, prompt: '' }));
                  }}
                  className={`w-full rounded-md border p-3 text-sm leading-relaxed text-hust-ink outline-none focus:border-hust-action ${
                    fieldErrors.prompt ? 'border-hust-error bg-hust-errorbg/30' : 'border-hust-line bg-white'
                  }`}
                />
              )}
              {fieldErrors.prompt && (
                <p role="alert" className="text-xs font-medium text-hust-error">
                  {fieldErrors.prompt}
                </p>
              )}
            </div>

            {/* Tệp PDF đính kèm minh họa đề bài (hiển thị công khai cho cả giảng viên & sinh viên) */}
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span className="text-xs font-semibold text-hust-ink">
                  Tệp PDF đính kèm đề bài (Tùy chọn)
                </span>
                <span className="text-[11px] text-hust-placeholder">
                  Hiển thị cho toàn bộ lớp • Định dạng .pdf, tối đa 20 MB
                </span>
              </div>

              {promptAttachment ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-hust-subtle bg-hust-page px-3.5 py-2.5 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span aria-hidden="true">📎</span>
                    <button
                      type="button"
                      onClick={() => void handleDownloadAttachmentClick()}
                      className="truncate font-semibold text-hust-ink hover:text-hust-action hover:underline text-left"
                      title={`Tải xuống ${promptAttachment.fileName}`}
                    >
                      {promptAttachment.fileName}
                    </button>
                    <span className="shrink-0 text-hust-secondary">
                      ({formatFileSize(promptAttachment.sizeBytes)})
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {onDownloadPromptAttachment && (
                      <button
                        type="button"
                        onClick={() => void handleDownloadAttachmentClick()}
                        className="rounded border border-hust-subtle bg-white px-2.5 py-1 text-xs font-medium text-hust-ink hover:bg-hust-support transition-colors"
                      >
                        Tải xuống
                      </button>
                    )}

                    <label
                      className={`inline-flex cursor-pointer items-center rounded border border-hust-line bg-white px-2.5 py-1 text-xs font-semibold text-hust-ink hover:bg-hust-support transition-colors ${
                        uploadingAttachment || removingAttachment ? 'pointer-events-none opacity-50' : ''
                      }`}
                    >
                      {uploadingAttachment ? 'Đang tải lên…' : 'Thay tệp'}
                      <input
                        type="file"
                        accept=".pdf,application/pdf"
                        className="sr-only"
                        disabled={uploadingAttachment || removingAttachment}
                        onChange={(e) => {
                          const f = e.target.files?.[0] ?? null;
                          e.target.value = '';
                          void handlePromptAttachmentSelect(f);
                        }}
                      />
                    </label>

                    <button
                      type="button"
                      disabled={uploadingAttachment || removingAttachment}
                      onClick={() => setConfirmRemoveAttachmentOpen(true)}
                      className="rounded border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-hust-error hover:bg-hust-errorbg disabled:opacity-40 transition-colors"
                    >
                      {removingAttachment ? 'Đang gỡ…' : 'Gỡ'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-dashed border-hust-line bg-hust-page px-3.5 py-2.5 text-xs">
                  <span className="text-hust-secondary">
                    Chưa có tệp PDF minh họa đề bài nào được đính kèm.
                  </span>
                  <label
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-hust-line bg-white px-3 py-1.5 text-xs font-semibold text-hust-ink hover:bg-hust-support transition-colors ${
                      uploadingAttachment ? 'pointer-events-none opacity-50' : ''
                    }`}
                  >
                    <span>{uploadingAttachment ? '⟳ Đang tải lên…' : '📎 Tải lên tệp PDF'}</span>
                    <input
                      type="file"
                      accept=".pdf,application/pdf"
                      className="sr-only"
                      disabled={uploadingAttachment}
                      onChange={(e) => {
                        const f = e.target.files?.[0] ?? null;
                        e.target.value = '';
                        void handlePromptAttachmentSelect(f);
                      }}
                    />
                  </label>
                </div>
              )}

              {attachmentError && (
                <div
                  role="alert"
                  className="rounded-md border border-hust-errorborder bg-hust-errorbg px-3.5 py-2 text-xs font-medium text-hust-error"
                >
                  {attachmentError}
                </div>
              )}
            </div>

            {/* FC.CBTL.TDB.03 */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="essay-model-answer" className="text-xs font-semibold text-hust-ink">
                  Đáp án mẫu / Hướng dẫn chấm tóm tắt (Tùy chọn)
                </label>
                <span className="text-[11px] text-hust-placeholder">
                  Ẩn hoàn toàn với sinh viên • Căn cứ cho AI gợi ý barem & chấm điểm
                </span>
              </div>
              <textarea
                id="essay-model-answer"
                rows={3}
                maxLength={5000}
                placeholder="Ghi tóm tắt các ý kiến thức cốt lõi, công thức hoặc lập luận cần đạt..."
                value={modelAnswer}
                onChange={(e) => setModelAnswer(e.target.value)}
                className="w-full rounded-md border border-hust-line bg-white p-3 text-xs leading-5 text-hust-ink outline-none focus:border-hust-action"
              />
            </div>

            {/* FC.CBTL.TDB.04, TDB.05, TDB.06 */}
            <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-3">
              <div className="flex flex-col gap-1">
                <label htmlFor="essay-due-at" className="text-xs font-semibold text-hust-ink">
                  Hạn nộp đúng hạn (Deadline) <span className="text-hust-error">*</span>
                </label>
                <input
                  id="essay-due-at"
                  type="datetime-local"
                  value={dueAtLocal}
                  onChange={(e) => handleDueChange(e.target.value)}
                  className={`h-9 rounded-md border px-2.5 text-xs text-hust-ink outline-none focus:border-hust-action ${
                    scheduleError ? 'border-hust-error bg-hust-errorbg/30' : 'border-hust-line bg-white'
                  }`}
                />
                <span className="text-[11px] text-hust-placeholder">
                  Nộp sau mốc này gắn nhãn Nộp trễ
                </span>
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="essay-close-at" className="text-xs font-semibold text-hust-ink">
                  Hạn đóng cổng nộp (Close Date) <span className="text-hust-error">*</span>
                </label>
                <input
                  id="essay-close-at"
                  type="datetime-local"
                  value={closeAtLocal}
                  onChange={(e) => {
                    setCloseTouched(true);
                    setCloseAtLocal(e.target.value);
                    setScheduleError(null);
                  }}
                  className={`h-9 rounded-md border px-2.5 text-xs text-hust-ink outline-none focus:border-hust-action ${
                    scheduleError ? 'border-hust-error bg-hust-errorbg/30' : 'border-hust-line bg-white'
                  }`}
                />
                <span className="text-[11px] text-hust-placeholder">
                  Bắt buộc ≥ Hạn nộp; tự khóa bài để chấm
                </span>
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="essay-regrade-days" className="text-xs font-semibold text-hust-ink">
                  Thời hạn phúc khảo (ngày) <span className="text-hust-error">*</span>
                </label>
                <input
                  id="essay-regrade-days"
                  type="number"
                  min={1}
                  max={30}
                  value={regradeWindowDays}
                  onChange={(e) => {
                    setRegradeWindowDays(parseInt(e.target.value, 10) || 7);
                    setScheduleError(null);
                  }}
                  className={`h-9 rounded-md border px-3 text-xs text-hust-ink outline-none focus:border-hust-action ${
                    scheduleError ? 'border-hust-error bg-hust-errorbg/30' : 'border-hust-line bg-white'
                  }`}
                />
                <span className="text-[11px] text-hust-placeholder">Mặc định 7 ngày (1–30 ngày)</span>
              </div>
            </div>

            {scheduleError && (
              <div
                role="alert"
                className="rounded-md border border-hust-errorborder bg-hust-errorbg px-3.5 py-2.5 text-xs font-medium text-hust-error"
              >
                {scheduleError}
              </div>
            )}
          </div>
        </section>

        {/* 7.2. Khối cấu hình bảng barem — trải thẳng toàn chiều rộng bảng */}
        <section className="w-full rounded-lg border border-hust-subtle bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hust-subtle pb-4">
            <div>
              <h2 className="text-base font-bold text-hust-ink">
                2. Bảng Barem tiêu chí chấm điểm (Thang 10.0)
              </h2>
              <p className="mt-1 text-xs text-hust-secondary">
                Từ 1 đến tối đa 10 tiêu chí phân cấp (`C1.1`, `C1.2`...). Tổng điểm các tiêu chí bắt buộc bằng chính xác 10.0 trước khi xuất bản.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* FC.CBTL.TDB.13 — Bộ đếm Tổng điểm Barem */}
              <span
                className={`rounded-md border px-3 py-1.5 text-xs font-bold ${
                  isExactTen
                    ? 'border-hust-successborder bg-hust-successbg text-hust-success'
                    : 'border-hust-errorborder bg-hust-errorbg text-hust-error'
                }`}
              >
                Tổng điểm: {totalDisplay}/10.0 đ ({rows.length}/10 tiêu chí)
                {!isExactTen && (
                  <span className="ml-1.5 font-normal">
                    ({diffCents > 0
                      ? `còn thiếu ${formatScoreDisplay(diffCents / 100)} đ`
                      : `vượt ${formatScoreDisplay(Math.abs(diffCents) / 100)} đ`})
                  </span>
                )}
              </span>

              {/* FC.CBTL.TDB.08 — AI gợi ý tiêu chí barem */}
              {onSuggestRubric && !rubricLocked && (
                <button
                  type="button"
                  disabled={suggesting}
                  onClick={handleClickSuggest}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-hust-action bg-white px-3.5 text-xs font-semibold text-hust-action hover:bg-hust-support disabled:opacity-50 transition-colors"
                >
                  {suggesting ? '⟳ AI đang gợi ý barem…' : '✦ AI gợi ý tiêu chí barem'}
                </button>
              )}
            </div>
          </div>

          {rubricLocked && (
            <div
              role="status"
              className="mt-4 rounded-md border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900"
            >
              Bài tập đã có sinh viên nộp bài nên cấu trúc tiêu chí và điểm tối đa của bảng barem đã được khóa cứng để đảm bảo công bằng cho cả lớp.
            </div>
          )}

          {suggestNotice && (
            <div
              role="status"
              className={`mt-4 rounded-md border px-4 py-2.5 text-xs font-medium ${
                suggestNotice.tone === 'warn'
                  ? 'border-amber-300 bg-amber-50 text-amber-900'
                  : 'border-hust-infoborder bg-hust-infobg text-hust-info'
              }`}
            >
              {suggestNotice.text}
            </div>
          )}

          {/* Bảng tiêu chí barem */}
          <div className="mt-4 overflow-x-auto rounded-lg border border-hust-subtle">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-hust-subtle bg-hust-page font-semibold text-hust-secondary">
                  <th scope="col" className="w-[120px] px-3 py-2.5">
                    Mã tiêu chí
                  </th>
                  <th scope="col" className="min-w-[340px] px-3 py-2.5">
                    Tên & Mô tả yêu cầu đạt điểm của tiêu chí
                  </th>
                  {hasCourseOutcomes && (
                    <th scope="col" className="w-[260px] px-3 py-2.5">
                      Chuẩn đầu ra (CĐR)
                    </th>
                  )}
                  <th scope="col" className="w-[130px] px-3 py-2.5 text-right">
                    Điểm tối đa
                  </th>
                  <th scope="col" className="w-[68px] px-3 py-2.5 text-center">
                    Xóa
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hust-subtle">
                {rows.map((row, idx) => {
                  const isUnmappedWhenHasOutcomes = hasCourseOutcomes && !row.outcomeId;
                  const selectedOutcomeCode = row.outcomeId
                    ? outcomeCodeById.get(row.outcomeId) ?? 'CĐR'
                    : null;

                  return (
                    <tr
                      key={row.localId}
                      className={
                        isUnmappedWhenHasOutcomes
                          ? 'bg-amber-50/60 transition-colors'
                          : 'bg-white transition-colors'
                      }
                    >
                      {/* FC.CBTL.TDB.09 */}
                      <td className="align-top px-3 py-3">
                        <input
                          type="text"
                          maxLength={10}
                          readOnly={rubricLocked}
                          aria-label={`Mã tiêu chí dòng ${idx + 1}`}
                          value={row.code}
                          onChange={(e) => handleUpdateRow(row.localId, { code: e.target.value })}
                          className="h-8 w-full rounded border border-hust-line bg-white px-2.5 font-mono text-xs font-semibold text-hust-ink outline-none focus:border-hust-action read-only:bg-hust-page"
                        />
                        {row.aiSuggested && (
                          <span className="mt-1 inline-block rounded border border-sky-200 bg-sky-50 px-1.5 py-0.5 text-[10px] font-medium text-sky-800">
                            AI gợi ý
                          </span>
                        )}
                      </td>

                      {/* FC.CBTL.TDB.10 */}
                      <td className="align-top px-3 py-3">
                        <textarea
                          rows={2}
                          maxLength={1000}
                          readOnly={rubricLocked}
                          aria-label={`Mô tả tiêu chí ${row.code || idx + 1}`}
                          placeholder="Mô tả rõ ý kiến thức, công thức hoặc lập luận cần có để đạt điểm..."
                          value={row.description}
                          onChange={(e) =>
                            handleUpdateRow(row.localId, {
                              description: e.target.value,
                              aiSuggested: false,
                            })
                          }
                          className="w-full rounded border border-hust-line bg-white p-2 text-xs leading-5 text-hust-ink outline-none focus:border-hust-action read-only:bg-hust-page"
                        />
                      </td>

                      {/* FC.CBTL.TDB.15 & TDB.16 */}
                      {hasCourseOutcomes && (
                        <td className="align-top px-3 py-3">
                          <select
                            disabled={rubricLocked}
                            aria-label={`Chuẩn đầu ra tiêu chí ${row.code || idx + 1}`}
                            value={row.outcomeId ?? ''}
                            onChange={(e) =>
                              handleUpdateRow(row.localId, {
                                outcomeId: e.target.value || null,
                              })
                            }
                            className={`h-8 w-full rounded border px-2 text-xs text-hust-ink outline-none focus:border-hust-action ${
                              isUnmappedWhenHasOutcomes
                                ? 'border-amber-300 bg-amber-50 font-medium text-amber-950'
                                : 'border-hust-line bg-white'
                            }`}
                          >
                            <option value="">— Chưa gắn chuẩn đầu ra —</option>
                            {activeOutcomes.map((o) => (
                              <option key={o.id} value={o.id}>
                                {o.code} — {o.statementVi.slice(0, 48)}
                              </option>
                            ))}
                          </select>

                          {isUnmappedWhenHasOutcomes && (
                            <p className="mt-1 text-[11px] font-medium text-amber-800">
                              Chưa gắn chuẩn đầu ra
                            </p>
                          )}

                          {row.warnFormMismatch && selectedOutcomeCode && (
                            <div className="mt-1.5 rounded border border-amber-300 bg-amber-100 px-2 py-1 text-[11px] font-medium text-amber-900">
                              ⚠ Đề cương không đánh giá {selectedOutcomeCode} bằng bài luận
                            </div>
                          )}
                        </td>
                      )}

                      {/* FC.CBTL.TDB.11 */}
                      <td className="align-top px-3 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <input
                            type="number"
                            step="0.1"
                            min="0.1"
                            max="10.0"
                            readOnly={rubricLocked}
                            aria-label={`Điểm tối đa tiêu chí ${row.code || idx + 1}`}
                            value={row.maxScore}
                            onChange={(e) =>
                              handleUpdateRow(row.localId, {
                                maxScore: e.target.value,
                                aiSuggested: false,
                              })
                            }
                            className="h-8 w-20 rounded border border-hust-line bg-white px-2 text-right font-mono text-xs font-bold text-hust-ink outline-none focus:border-hust-action read-only:bg-hust-page"
                          />
                          <span className="text-hust-secondary">đ</span>
                        </div>
                      </td>

                      {/* FC.CBTL.TDB.12 */}
                      <td className="align-top px-3 py-3 text-center">
                        <button
                          type="button"
                          disabled={rubricLocked || rows.length <= 1}
                          onClick={() => handleRemoveRow(row.localId)}
                          aria-label={`Xóa tiêu chí ${row.code || idx + 1}`}
                          className="rounded px-2 py-1 text-xs font-medium text-hust-error hover:bg-hust-errorbg disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          Xóa
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Nút thêm tiêu chí */}
          <div className="mt-3 flex items-center justify-between">
            <button
              type="button"
              disabled={rubricLocked || rows.length >= 10}
              onClick={handleAddRow}
              className="rounded-md border border-hust-subtle bg-white px-3 py-1.5 text-xs font-semibold text-hust-ink hover:bg-hust-support disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              + Thêm tiêu chí ({rows.length}/10)
            </button>
            <span className="text-[11px] text-hust-placeholder">
              Bước nhảy điểm 0.1 • Tối thiểu 1 tiêu chí, tối đa 10 tiêu chí
            </span>
          </div>

          {rubricError && (
            <div
              role="alert"
              className="mt-4 rounded-md border border-hust-errorborder bg-hust-errorbg px-4 py-3 text-xs font-medium text-hust-error"
            >
              {rubricError}
            </div>
          )}

          {/* FC.CBTL.TDB.17 — Bảng độ phủ chuẩn đầu ra của bài tập (AC.16) */}
          {hasCourseOutcomes && (
            <div className="mt-6 rounded-lg border border-hust-subtle bg-hust-page p-4">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wide text-hust-secondary">
                  Độ phủ Chuẩn đầu ra môn học trên thang 10.0
                </h3>
                <span className="text-[11px] text-hust-secondary">
                  Cảnh báo độ phủ không chặn lưu nháp hay xuất bản bài tập (`BR-14`)
                </span>
              </div>

              <div className="overflow-x-auto rounded border border-hust-subtle bg-white">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-hust-subtle bg-hust-page font-semibold text-hust-secondary">
                      <th scope="col" className="px-3.5 py-2">Mã CĐR</th>
                      <th scope="col" className="px-3.5 py-2">Số tiêu chí</th>
                      <th scope="col" className="px-3.5 py-2 text-right">Tổng điểm / 10.0</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hust-subtle">
                    {coverage.rows.map((item) => {
                      const isZero = item.criterionCount === 0;
                      return (
                        <tr
                          key={item.outcomeId}
                          className={isZero ? 'bg-amber-50 text-amber-950' : 'bg-white text-hust-ink'}
                        >
                          <td className="px-3.5 py-2 font-mono font-semibold">
                            {item.outcomeCode}
                            {isZero && (
                              <span className="ml-2 font-sans text-[11px] font-medium text-amber-800">
                                (Chưa có tiêu chí nào)
                              </span>
                            )}
                          </td>
                          <td className="px-3.5 py-2">{item.criterionCount} tiêu chí</td>
                          <td className="px-3.5 py-2 text-right font-mono font-semibold">
                            {item.points}/10
                          </td>
                        </tr>
                      );
                    })}
                    {coverage.unmappedCount > 0 && (
                      <tr className="bg-amber-50 font-medium text-amber-950">
                        <td className="px-3.5 py-2">
                          ⚠ Tiêu chí chưa gắn chuẩn đầu ra
                        </td>
                        <td className="px-3.5 py-2">{coverage.unmappedCount} tiêu chí</td>
                        <td className="px-3.5 py-2 text-right font-mono font-semibold">
                          {coverage.unmappedPoints}/10
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* FC.CBTL.TDB.14 — Nhóm nút hành động cuối màn */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-hust-subtle pt-5">
            <button
              type="button"
              onClick={onCancel}
              className="h-9 rounded-md border border-hust-subtle bg-white px-4 text-xs font-medium text-hust-secondary hover:bg-hust-support transition-colors"
            >
              Hủy bỏ
            </button>

            <div className="flex flex-wrap items-center gap-3">
              {onSaveDraft && assignmentStatus === 'draft' && (
                <button
                  type="button"
                  disabled={savingDraft || publishing}
                  onClick={() => void handleSaveDraftClick()}
                  className="h-9 rounded-md border border-hust-line bg-white px-4 text-xs font-semibold text-hust-ink hover:bg-hust-support disabled:opacity-40 transition-colors"
                >
                  {savingDraft ? 'Đang lưu nháp…' : 'Lưu bản nháp'}
                </button>
              )}

              <button
                type="button"
                disabled={publishing || savingDraft}
                onClick={() => void handlePublishClick()}
                className="h-9 rounded-md bg-hust-action px-5 text-xs font-semibold text-white shadow-sm hover:opacity-90 disabled:opacity-40 transition-opacity"
              >
                {publishing
                  ? 'Đang xuất bản…'
                  : assignmentStatus === 'published'
                    ? 'Cập nhật bài tập'
                    : 'Xuất bản bài tập →'}
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Hộp thoại xác nhận ghi đè bảng barem khi bấm AI gợi ý (`BR.TDB.03`) */}
      {confirmOverwriteOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="flex w-full max-w-[440px] flex-col gap-3 rounded-lg border border-hust-subtle bg-white p-6 shadow-xl">
            <h3 className="text-sm font-bold text-hust-ink">
              Xác nhận ghi đè bảng tiêu chí hiện tại?
            </h3>
            <p className="text-xs leading-5 text-hust-secondary">
              Bảng barem hiện đã có dữ liệu tiêu chí. Khi dùng <strong>AI gợi ý tiêu chí barem</strong>, danh sách gợi ý mới sẽ thay thế các dòng tiêu chí đang nhập trên màn hình.
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmOverwriteOpen(false)}
                className="rounded-md border border-hust-subtle bg-white px-3.5 py-2 text-xs font-medium text-hust-secondary hover:bg-hust-support"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => void runAiSuggest()}
                className="rounded-md bg-hust-action px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
              >
                Đồng ý gợi ý mới
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Hộp thoại xác nhận gỡ tệp PDF đính kèm đề bài */}
      {confirmRemoveAttachmentOpen && promptAttachment && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="flex w-full max-w-[440px] flex-col gap-3 rounded-lg border border-hust-subtle bg-white p-6 shadow-xl">
            <h3 className="text-sm font-bold text-hust-ink">
              Xác nhận gỡ tệp đính kèm đề bài?
            </h3>
            <p className="text-xs leading-5 text-hust-secondary">
              Tệp <strong>{promptAttachment.fileName}</strong> sẽ bị gỡ khỏi đề bài và sinh viên trong lớp sẽ không còn tải được tệp này nữa.
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmRemoveAttachmentOpen(false)}
                className="rounded-md border border-hust-subtle bg-white px-3.5 py-2 text-xs font-medium text-hust-secondary hover:bg-hust-support"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmRemoveAttachment()}
                className="rounded-md bg-hust-error px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
              >
                Đồng ý gỡ tệp
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EssayAssignmentConfig;
