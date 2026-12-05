import { useEffect, useState } from 'react';
import type {
  BloomLevel,
  ExamPurpose,
  OutcomeSource,
  QuizQuestion,
} from '@/types/quiz';
import type {
  CreateQuestionInput,
  PatchQuestionInput,
  PublishExamInput,
  PublishExamResponse,
} from '@/api/quiz';
import type { Outcome } from '@/api/outcomes';
import { errorMessage } from '@/api/errors';
import pinIcon from '@/assets/tutor/pin.svg';
import { TutorMarkdownContent } from '@/components/tutor/TutorMarkdownContent';

export interface QuizReviewEditorProps {
  quizTitle: string;
  materialName?: string;
  classId?: string;
  initialQuestions: QuizQuestion[];
  /** Danh sách chuẩn đầu ra của môn học để tra cứu `code` từ `outcomeId` (Mục 3.3). */
  outcomes?: Outcome[];
  onBackToConfig: () => void;
  onAddQuestion?: (input: CreateQuestionInput) => Promise<{ id: string } | void> | void;
  onUpdateQuestion?: (questionId: string, patch: PatchQuestionInput) => Promise<void> | void;
  onDeleteQuestion?: (questionId: string) => Promise<void> | void;
  onPublishExam?: (
    input: Omit<PublishExamInput, 'classId'> & { classId?: string },
  ) => Promise<PublishExamResponse | void> | void;
  className?: string;
}

const BLOOM_LABEL: Record<BloomLevel, string> = {
  recognize: 'Nhận biết',
  understand: 'Thông hiểu',
  apply: 'Vận dụng',
};

const BLOOM_BADGE_STYLE: Record<BloomLevel, string> = {
  recognize: 'border border-hust-subtle bg-hust-page text-hust-secondary',
  understand: 'border border-[#bae6fd] bg-[#f0f9ff] text-[#0369a1]',
  apply: 'border border-hust-successborder bg-hust-successbg text-hust-success',
};

const OUTCOME_SOURCE_LABEL: Record<OutcomeSource, string> = {
  topic_map: 'Gán theo chương',
  ai_inferred: 'AI suy luận',
  manual: 'Gán thủ công',
};

function isMultiQuestion(q: QuizQuestion): boolean {
  return Boolean(q.isMultiAnswer) || q.options.filter((opt) => opt.isCorrect).length > 1;
}

function defaultCloseAtLocal(): string {
  const d = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function QuizReviewEditor({
  quizTitle,
  materialName = 'Tài liệu học phần',
  classId = '',
  initialQuestions,
  outcomes = [],
  onBackToConfig,
  onAddQuestion,
  onUpdateQuestion,
  onDeleteQuestion,
  onPublishExam,
  className = '',
}: QuizReviewEditorProps) {
  const [questions, setQuestions] = useState<QuizQuestion[]>(initialQuestions);
  const [activeQuestionId, setActiveQuestionId] = useState<string>(
    initialQuestions[0]?.id ?? '',
  );
  const [editingTextMode, setEditingTextMode] = useState<Record<string, boolean>>({});
  const [actionError, setActionError] = useState<string | null>(null);
  const [savingQuestionId, setSavingQuestionId] = useState<string | null>(null);

  // State cho Modal Xuất bản đề (FC.QLTN.XBN)
  const [showPublishModal, setShowPublishModal] = useState<boolean>(false);
  const [publishTitle, setPublishTitle] = useState<string>(quizTitle);
  const [publishPurpose, setPublishPurpose] = useState<ExamPurpose>('formative_weekly');
  const [durationMinutes, setDurationMinutes] = useState<number>(30);
  const [dueAtLocal, setDueAtLocal] = useState<string>('');
  const [closeAtLocal, setCloseAtLocal] = useState<string>(defaultCloseAtLocal);
  const [publishing, setPublishing] = useState<boolean>(false);

  // Bước 2 của luồng Xuất bản: Cảnh báo chuẩn đầu ra chưa có câu hỏi (XBN.CB.04b - Mục 4)
  const [missingOutcomeCodes, setMissingOutcomeCodes] = useState<string[] | null>(null);

  useEffect(() => {
    setQuestions(initialQuestions);
    if (initialQuestions.length > 0 && !initialQuestions.some((q) => q.id === activeQuestionId)) {
      setActiveQuestionId(initialQuestions[0].id);
    }
  }, [initialQuestions, activeQuestionId]);

  const outcomeCodeMap = new Map<string, string>(
    outcomes.map((o) => [o.id, o.code]),
  );

  const resolveOutcomeCode = (q: QuizQuestion): string | null => {
    if (q.outcomeCode) return q.outcomeCode;
    if (q.outcomeId) return outcomeCodeMap.get(q.outcomeId) ?? null;
    return null;
  };

  const handleDeleteQuestion = async (id: string) => {
    setActionError(null);
    try {
      if (onDeleteQuestion) {
        await onDeleteQuestion(id);
      }
      const next = questions.filter((q) => q.id !== id);
      setQuestions(next);
      if (activeQuestionId === id) {
        setActiveQuestionId(next[0]?.id ?? '');
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Không thể xóa câu hỏi.');
    }
  };

  const handleSaveQuestionPatch = async (q: QuizQuestion) => {
    const qIdx = questions.findIndex((item) => item.id === q.id);
    if (!q.options.some((opt) => opt.isCorrect)) {
      setActionError(
        errorMessage('E-QG-07').replace('{so_thu_tu}', String(qIdx >= 0 ? qIdx + 1 : 1)),
      );
      return;
    }

    setActionError(null);
    setSavingQuestionId(q.id);
    try {
      if (onUpdateQuestion) {
        await onUpdateQuestion(q.id, {
          stem: q.stem,
          explanation: q.explanation ?? '',
          bloomLevel: q.bloomLevel,
          outcomeId: q.outcomeId ?? undefined,
          options: q.options.map((opt) => ({
            content: opt.content,
            isCorrect: Boolean(opt.isCorrect),
          })),
        });
      }
      setEditingTextMode((prev) => ({ ...prev, [q.id]: false }));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Không thể lưu câu hỏi.');
    } finally {
      setSavingQuestionId(null);
    }
  };

  const handleSelectCorrectOption = async (questionId: string, optionLabel: string) => {
    const qIndex = questions.findIndex((q) => q.id === questionId);
    if (qIndex < 0) return;
    const target = questions[qIndex];
    const isMulti = isMultiQuestion(target);

    let nextOptions: QuizQuestion['options'];
    if (isMulti) {
      nextOptions = target.options.map((opt) =>
        opt.label === optionLabel ? { ...opt, isCorrect: !opt.isCorrect } : opt,
      );
      if (!nextOptions.some((opt) => opt.isCorrect)) {
        setActionError(
          errorMessage('E-QG-07').replace('{so_thu_tu}', String(qIndex + 1)),
        );
        return;
      }
    } else {
      const currentOpt = target.options.find((opt) => opt.label === optionLabel);
      if (currentOpt?.isCorrect && target.options.filter((opt) => opt.isCorrect).length === 1) {
        return;
      }
      nextOptions = target.options.map((opt) => ({
        ...opt,
        isCorrect: opt.label === optionLabel,
      }));
    }

    setActionError(null);
    const previousOptions = target.options;

    setQuestions((prev) =>
      prev.map((q) =>
        q.id === questionId
          ? { ...q, isMultiAnswer: isMulti, options: nextOptions }
          : q,
      ),
    );

    if (onUpdateQuestion) {
      try {
        await onUpdateQuestion(questionId, {
          options: nextOptions.map((opt) => ({
            content: opt.content,
            isCorrect: Boolean(opt.isCorrect),
          })),
        });
      } catch (err) {
        setQuestions((prev) =>
          prev.map((q) =>
            q.id === questionId ? { ...q, options: previousOptions } : q,
          ),
        );
        setActionError(err instanceof Error ? err.message : 'Không thể cập nhật đáp án.');
      }
    }
  };

  const handleUpdateField = (
    questionId: string,
    patch: Partial<QuizQuestion>,
  ) => {
    setQuestions((prev) =>
      prev.map((q) => (q.id === questionId ? { ...q, ...patch } : q)),
    );
  };

  const handleUpdateOptionContent = (
    questionId: string,
    label: string,
    content: string,
  ) => {
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== questionId) return q;
        return {
          ...q,
          options: q.options.map((opt) =>
            opt.label === label ? { ...opt, content } : opt,
          ),
        };
      }),
    );
  };

  const handleAddManualQuestion = async () => {
    setActionError(null);
    const defaultOutcomeId = outcomes.find((o) => o.status === 'active')?.id;
    const input: CreateQuestionInput = {
      stem: 'Nội dung câu hỏi mới (tối thiểu 10 ký tự)...',
      explanation: 'Lời giải thích chi tiết cho đáp án đúng...',
      bloomLevel: 'understand',
      outcomeId: defaultOutcomeId,
      options: [
        { content: 'Phương án lựa chọn A', isCorrect: true },
        { content: 'Phương án lựa chọn B', isCorrect: false },
        { content: 'Phương án lựa chọn C', isCorrect: false },
        { content: 'Phương án lựa chọn D', isCorrect: false },
      ],
    };

    try {
      let createdId = `q-${Date.now()}`;
      if (onAddQuestion) {
        const res = await onAddQuestion(input);
        if (res && typeof res.id === 'string') {
          createdId = res.id;
        }
      }
      const newQ: QuizQuestion = {
        id: createdId,
        orderNo: questions.length + 1,
        bloomLevel: input.bloomLevel,
        outcomeId: defaultOutcomeId ?? null,
        outcomeSource: 'manual',
        isManual: true,
        stem: input.stem,
        options: [
          { id: `${createdId}-a`, label: 'A', content: input.options[0].content, isCorrect: true },
          { id: `${createdId}-b`, label: 'B', content: input.options[1].content, isCorrect: false },
          { id: `${createdId}-c`, label: 'C', content: input.options[2].content, isCorrect: false },
          { id: `${createdId}-d`, label: 'D', content: input.options[3].content, isCorrect: false },
        ],
        explanation: input.explanation,
      };
      setQuestions((prev) => [...prev, newQ]);
      setActiveQuestionId(newQ.id);
      setEditingTextMode((prev) => ({ ...prev, [newQ.id]: true }));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Không thể thêm câu hỏi mới.');
    }
  };

  const executePublish = async (confirmMissingOutcomes: boolean) => {
    setActionError(null);
    setPublishing(true);
    try {
      const closeIso = new Date(closeAtLocal).toISOString();
      const dueIso = dueAtLocal ? new Date(dueAtLocal).toISOString() : undefined;
      if (onPublishExam) {
        const res = await onPublishExam({
          classId,
          title: publishTitle.trim() || quizTitle,
          purpose: publishPurpose,
          durationMinutes: Math.max(1, durationMinutes),
          dueAt: dueIso,
          closeAt: closeIso,
          confirmMissingOutcomes,
        });
        if (res && res.requiresConfirmation) {
          setMissingOutcomeCodes(res.missingOutcomeCodes);
          return;
        }
      }
      setMissingOutcomeCodes(null);
      setShowPublishModal(false);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Không thể xuất bản bài kiểm tra.');
    } finally {
      setPublishing(false);
    }
  };

  // Kiểm tra BR.02: Mọi câu phải có ít nhất 1 đáp án đúng
  const hasIncompleteQuestions = questions.some(
    (q) => !q.options.some((opt) => opt.isCorrect),
  );
  const canPublish = questions.length > 0 && !hasIncompleteQuestions;

  return (
    <div
      className={`flex min-h-screen w-full flex-col bg-hust-page font-sans ${className}`}
      data-node-id="43:328"
    >
      {/* 1. Header hành động toàn cục (Figma node 43:329 - Top navigation, h-56px) */}
      <header
        className="flex h-14 w-full shrink-0 items-center justify-between border-b border-hust-subtle bg-white px-8"
        data-node-id="43:329"
      >
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onBackToConfig}
            className="flex h-8 items-center rounded-md border border-hust-subtle bg-white px-3 text-xs font-medium text-hust-ink hover:bg-hust-support outline-none"
          >
            ← Quay lại cấu hình
          </button>
          <div className="h-4 w-px bg-hust-subtle" />
          <h1 className="text-sm font-semibold text-hust-ink">
            {quizTitle} ({questions.length} câu)
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!canPublish}
            onClick={() => {
              setMissingOutcomeCodes(null);
              setShowPublishModal(true);
            }}
            className="flex h-8 items-center rounded-md border border-hust-action bg-hust-action px-4 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-40"
          >
            Xuất bản bài kiểm tra →
          </button>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-[960px] flex-col gap-5 px-4 pt-6 pb-12 sm:px-0">

      {actionError && (
        <div
          role="alert"
          className="rounded-md border border-hust-errorborder bg-hust-errorbg px-4 py-3 text-xs font-medium text-hust-error"
        >
          {actionError}
        </div>
      )}

      {/* 2. Tổng quan danh sách câu hỏi (Figma node 43:331) */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs">
          <span className="font-semibold text-hust-ink">
            Danh sách {questions.length} câu hỏi nháp
          </span>
          <span className="text-hust-placeholder">• Nguồn: {materialName}</span>
        </div>
        <button
          type="button"
          onClick={() => void handleAddManualQuestion()}
          className="text-xs font-semibold text-hust-action hover:underline outline-none"
        >
          + Thêm câu hỏi thủ công
        </button>
      </div>

      {/* 3. Danh sách thẻ câu hỏi (Figma node 43:332) */}
      <div className="flex flex-col gap-4">
        {questions.map((q, index) => {
          const isActive = q.id === activeQuestionId;
          const isEditing = Boolean(editingTextMode[q.id]);
          const isMulti = isMultiQuestion(q);
          const outcomeCode = resolveOutcomeCode(q);
          const hasWarnings =
            Boolean(q.warnTopicMismatch) ||
            Boolean(q.warnFormMismatch) ||
            Boolean(q.warnBloomMismatch);

          if (!isActive) {
            // Thẻ thu gọn (Collapsed Card • Figma node 43:334)
            const correctOpts = q.options.filter((o) => o.isCorrect);
            const correctLabel =
              correctOpts.length > 0
                ? correctOpts.map((o) => o.label).join(', ')
                : 'Chưa chọn';
            return (
              <div
                key={q.id}
                onClick={() => setActiveQuestionId(q.id)}
                className="flex cursor-pointer items-center justify-between rounded-lg border border-hust-subtle bg-white px-5 py-4 shadow-sm hover:border-hust-secondary transition-colors"
              >
                <div className="flex flex-1 items-center gap-2.5 min-w-0 pr-4">
                  <span className="font-bold text-xs text-hust-ink shrink-0">
                    Câu {index + 1} / {questions.length}
                  </span>
                  <span
                    className={`shrink-0 rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                      BLOOM_BADGE_STYLE[q.bloomLevel] ?? BLOOM_BADGE_STYLE.understand
                    }`}
                  >
                    {BLOOM_LABEL[q.bloomLevel] ?? 'Thông hiểu'}
                  </span>
                  {isMulti && (
                    <span className="shrink-0 rounded border border-indigo-200 bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-800">
                      Chọn nhiều đáp án đúng
                    </span>
                  )}
                  {outcomeCode && (
                    <span className="shrink-0 rounded border border-stone-300 bg-stone-100 px-1.5 py-0.5 text-[10px] font-semibold text-stone-700">
                      {outcomeCode}
                    </span>
                  )}
                  {hasWarnings && (
                    <span className="shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                      ⚠ Cảnh báo chuẩn
                    </span>
                  )}
                  <p className="truncate text-[13px] text-hust-ink font-normal">
                    {q.stem}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <span className="text-xs font-medium text-hust-success">
                    Đáp án: {correctLabel}
                  </span>
                  <span className="text-xs text-hust-placeholder">▾</span>
                </div>
              </div>
            );
          }

          // Thẻ mở rộng biên tập (Active Editor • Figma node 43:333)
          return (
            <article
              key={q.id}
              className="flex flex-col gap-4 rounded-lg border-2 border-hust-action bg-white p-6 shadow-md"
            >
              {/* Metadata câu hỏi & Nút Xóa (Figma node 43:360) */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hust-subtle pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-hust-action px-2 py-0.5 text-xs font-bold text-white">
                    Câu {index + 1} / {questions.length}
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                      BLOOM_BADGE_STYLE[q.bloomLevel] ?? BLOOM_BADGE_STYLE.understand
                    }`}
                  >
                    {BLOOM_LABEL[q.bloomLevel] ?? 'Thông hiểu'}
                  </span>
                  <span
                    className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${
                      isMulti
                        ? 'border-indigo-200 bg-indigo-50 text-indigo-800'
                        : 'border-hust-subtle bg-hust-page text-hust-secondary'
                    }`}
                  >
                    {isMulti ? 'Chọn nhiều đáp án đúng' : 'Chọn 1 đáp án đúng'}
                  </span>

                  {/* Chuẩn đầu ra & Căn cứ gán chuẩn (DUY.23) */}
                  {outcomeCode && (
                    <span className="rounded border border-stone-300 bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-stone-800">
                      Chuẩn: {outcomeCode}
                    </span>
                  )}
                  {q.outcomeSource && (
                    <span className="rounded border border-stone-200 bg-stone-50 px-2 py-0.5 text-[10px] font-medium text-stone-600">
                      {OUTCOME_SOURCE_LABEL[q.outcomeSource]}
                    </span>
                  )}

                  {/* Nguồn tài liệu cấp tác vụ + trang trích xuất */}
                  <div className="flex items-center gap-1.5 text-xs text-hust-placeholder">
                    <img src={pinIcon} alt="" className="size-3" />
                    <span>
                      {q.isManual
                        ? 'Biên soạn thủ công'
                        : `${materialName}${q.sourcePage ? ` (Trang ${q.sourcePage}${q.sourceSection ? `, ${q.sourceSection}` : ''})` : ''}`}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {isEditing ? (
                    <button
                      type="button"
                      disabled={savingQuestionId === q.id}
                      onClick={() => void handleSaveQuestionPatch(q)}
                      className="rounded bg-hust-action px-3 py-1 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-40"
                    >
                      {savingQuestionId === q.id ? 'Đang lưu…' : 'Lưu câu hỏi'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        setEditingTextMode((prev) => ({
                          ...prev,
                          [q.id]: true,
                        }))
                      }
                      className="text-xs text-hust-secondary hover:text-hust-ink underline"
                    >
                      Sửa câu hỏi
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleDeleteQuestion(q.id)}
                    aria-label={`Xóa câu hỏi ${index + 1}`}
                    className="rounded p-1 text-xs text-hust-error hover:bg-hust-errorbg"
                  >
                    🗑 Xóa câu
                  </button>
                </div>
              </div>

              {/* 3 Cảnh báo gắn chuẩn đầu ra (DUY.24 - Mục 3.3) */}
              {hasWarnings && (
                <div className="flex flex-wrap items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  <span className="font-semibold">Cảnh báo đối chiếu chuẩn đầu ra:</span>
                  {q.warnTopicMismatch && (
                    <span className="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-medium">
                      ⚠ Lệch chuẩn chương (Topic mismatch)
                    </span>
                  )}
                  {q.warnFormMismatch && (
                    <span className="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-medium">
                      ⚠ Lệch dạng câu hỏi (Form mismatch)
                    </span>
                  )}
                  {q.warnBloomMismatch && (
                    <span className="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-medium">
                      ⚠ Lệch mức Bloom với chuẩn (Bloom mismatch)
                    </span>
                  )}
                </div>
              )}

              {/* Chọn mức Bloom & Chuẩn đầu ra khi ở chế độ chỉnh sửa */}
              {isEditing && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-md border border-hust-subtle bg-hust-page p-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-semibold text-hust-secondary">
                      Mức nhận thức Bloom:
                    </label>
                    <select
                      value={q.bloomLevel}
                      onChange={(e) =>
                        handleUpdateField(q.id, { bloomLevel: e.target.value as BloomLevel })
                      }
                      className="h-8 rounded border border-hust-line bg-white px-2.5 text-xs text-hust-ink outline-none"
                    >
                      <option value="recognize">Nhận biết (Recognize)</option>
                      <option value="understand">Thông hiểu (Understand)</option>
                      <option value="apply">Vận dụng (Apply)</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-semibold text-hust-secondary">
                      Chuẩn đầu ra môn học (CLO):
                    </label>
                    <select
                      value={q.outcomeId ?? ''}
                      onChange={(e) =>
                        handleUpdateField(q.id, {
                          outcomeId: e.target.value || null,
                          outcomeSource: 'manual',
                        })
                      }
                      className="h-8 rounded border border-hust-line bg-white px-2.5 text-xs text-hust-ink outline-none"
                    >
                      <option value="">-- Chưa gắn chuẩn đầu ra --</option>
                      {outcomes
                        .filter((o) => o.status === 'active')
                        .map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.code} — {o.statementVi.slice(0, 60)}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>
              )}

              {/* Thân câu hỏi (Question stem • Figma node 43:386) */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-hust-secondary">
                  Nội dung câu hỏi:
                </label>
                {isEditing ? (
                  <textarea
                    rows={3}
                    value={q.stem}
                    onChange={(e) => handleUpdateField(q.id, { stem: e.target.value })}
                    className="w-full rounded-md border border-hust-line p-3 text-[13px] text-hust-ink outline-none focus:border-hust-action"
                  />
                ) : (
                  <div className="rounded-md border border-hust-subtle bg-hust-page p-3 text-[14px]">
                    <TutorMarkdownContent text={q.stem} />
                  </div>
                )}
              </div>

              {/* Các lựa chọn đáp án (Figma node 43:388) */}
              <div className="flex flex-col gap-2">
                <span className="text-xs font-semibold text-hust-secondary">
                  {isMulti
                    ? 'Các lựa chọn đáp án (Tích chọn các đáp án đúng — tối thiểu 1 đáp án):'
                    : 'Các lựa chọn đáp án (Bấm để chọn 1 đáp án đúng):'}
                </span>
                {q.options.map((opt) => (
                  <div
                    key={opt.id ?? opt.label}
                    className={`flex items-center justify-between rounded-md border p-3 transition-colors ${
                      opt.isCorrect
                        ? 'border-hust-success bg-hust-successbg'
                        : 'border-hust-subtle bg-white hover:bg-hust-page'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      {isMulti ? (
                        <input
                          type="checkbox"
                          checked={Boolean(opt.isCorrect)}
                          onChange={() => void handleSelectCorrectOption(q.id, opt.label)}
                          className="size-4 cursor-pointer rounded text-hust-success focus:ring-hust-success"
                        />
                      ) : (
                        <input
                          type="radio"
                          name={`correct-opt-${q.id}`}
                          checked={Boolean(opt.isCorrect)}
                          onChange={() => void handleSelectCorrectOption(q.id, opt.label)}
                          className="size-4 cursor-pointer text-hust-success focus:ring-hust-success"
                        />
                      )}
                      <span className="font-bold text-xs text-hust-ink">
                        {opt.label}.
                      </span>
                      {isEditing ? (
                        <input
                          type="text"
                          value={opt.content}
                          onChange={(e) =>
                            handleUpdateOptionContent(q.id, opt.label, e.target.value)
                          }
                          className="h-8 flex-1 rounded border border-hust-line bg-white px-2.5 text-[13px] text-hust-ink outline-none focus:border-hust-action"
                        />
                      ) : (
                        <span
                          onClick={() => void handleSelectCorrectOption(q.id, opt.label)}
                          className={`cursor-pointer text-[13px] ${
                            opt.isCorrect
                              ? 'font-semibold text-green-900'
                              : 'text-hust-ink'
                          }`}
                        >
                          {opt.content}
                        </span>
                      )}
                    </div>

                    {opt.isCorrect && (
                      <span className="ml-2 shrink-0 text-xs font-bold text-hust-success">
                        ✓ Đáp án đúng
                      </span>
                    )}
                  </div>
                ))}
              </div>

              {/* Lời giải thích & Căn cứ học vụ (Figma node 43:403) */}
              <div className="flex flex-col gap-1.5 pt-1">
                <span className="text-xs font-semibold text-hust-secondary">
                  Giải thích đáp án & Căn cứ học vụ:
                </span>
                {isEditing ? (
                  <textarea
                    rows={2}
                    value={q.explanation ?? ''}
                    onChange={(e) =>
                      handleUpdateField(q.id, { explanation: e.target.value })
                    }
                    className="w-full rounded-md border border-hust-line p-2.5 text-[12px] text-hust-ink outline-none focus:border-hust-action"
                  />
                ) : (
                  <div className="rounded-md border border-hust-subtle bg-hust-page p-3 text-[12px] leading-5 text-hust-secondary">
                    <TutorMarkdownContent text={q.explanation ?? ''} />
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Modal Xuất bản bài kiểm tra 2 bước (FC.QLTN.XBN - Mục 4) */}
      {showPublishModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          {missingOutcomeCodes && missingOutcomeCodes.length > 0 ? (
            /* Bước 2: Cảnh báo chuẩn đầu ra chưa có câu hỏi (XBN.CB.04b) */
            <div className="flex w-full max-w-[480px] flex-col gap-4 rounded-lg border border-hust-subtle bg-white p-6 shadow-xl">
              <h3 className="text-base font-bold text-hust-ink">
                Cảnh báo chuẩn đầu ra chưa được phủ đủ
              </h3>
              <p className="text-xs leading-5 text-hust-secondary">
                Bộ câu hỏi hiện tại chưa có câu hỏi nào gắn với các chuẩn đầu ra môn học sau:
              </p>
              <div className="flex flex-wrap gap-2 rounded-md border border-amber-200 bg-amber-50 p-3">
                {missingOutcomeCodes.map((code) => (
                  <span
                    key={code}
                    className="rounded border border-amber-300 bg-white px-2.5 py-1 font-mono text-xs font-bold text-amber-900"
                  >
                    {code}
                  </span>
                ))}
              </div>
              <p className="text-xs leading-5 text-hust-secondary">
                Bạn muốn quay lại bổ sung thêm câu hỏi cho các chuẩn trên hay vẫn tiếp tục xuất bản bài kiểm tra?
              </p>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  disabled={publishing}
                  onClick={() => {
                    setMissingOutcomeCodes(null);
                    setShowPublishModal(false);
                  }}
                  className="rounded border border-hust-subtle px-4 py-2 text-xs font-medium text-hust-secondary hover:bg-hust-support"
                >
                  Quay lại bổ sung câu
                </button>
                <button
                  type="button"
                  disabled={publishing}
                  onClick={() => void executePublish(true)}
                  className="rounded border border-hust-action bg-hust-action px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-40"
                >
                  {publishing ? 'Đang xuất bản…' : 'Vẫn xuất bản'}
                </button>
              </div>
            </div>
          ) : (
            /* Bước 1: Nhập thông số xuất bản bài kiểm tra */
            <div className="flex w-full max-w-[520px] flex-col gap-4 rounded-lg border border-hust-subtle bg-white p-6 shadow-xl">
              <h3 className="text-base font-bold text-hust-ink">
                Xuất bản thành bài kiểm tra của lớp
              </h3>
              <p className="text-xs leading-5 text-hust-secondary">
                Bộ câu hỏi gồm <strong>{questions.length} câu</strong> sẽ được đóng băng thành bản chụp (snapshot) bài kiểm tra cho lớp học phần.
              </p>

              <div className="flex flex-col gap-3 text-xs">
                <div className="flex flex-col gap-1">
                  <label htmlFor="pub-title" className="font-semibold text-hust-ink">
                    Tiêu đề bài kiểm tra:
                  </label>
                  <input
                    id="pub-title"
                    type="text"
                    maxLength={250}
                    value={publishTitle}
                    onChange={(e) => setPublishTitle(e.target.value)}
                    className="h-9 rounded border border-hust-line px-3 text-xs text-hust-ink outline-none focus:border-hust-action"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="pub-purpose" className="font-semibold text-hust-ink">
                      Mục đích bài kiểm tra:
                    </label>
                    <select
                      id="pub-purpose"
                      value={publishPurpose}
                      onChange={(e) => setPublishPurpose(e.target.value as ExamPurpose)}
                      className="h-9 rounded border border-hust-line bg-white px-2.5 text-xs text-hust-ink outline-none"
                    >
                      <option value="formative_weekly">Đánh giá quá trình (Quiz tuần)</option>
                      <option value="official_exam">Đề thi chính thức (Giữa/Cuối kỳ)</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label htmlFor="pub-duration" className="font-semibold text-hust-ink">
                      Thời lượng (phút):
                    </label>
                    <input
                      id="pub-duration"
                      type="number"
                      min={1}
                      value={durationMinutes}
                      onChange={(e) => setDurationMinutes(parseInt(e.target.value, 10) || 30)}
                      className="h-9 rounded border border-hust-line px-3 text-xs text-hust-ink outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="pub-due" className="font-semibold text-hust-ink">
                      Hạn nộp bài (Tùy chọn):
                    </label>
                    <input
                      id="pub-due"
                      type="datetime-local"
                      value={dueAtLocal}
                      onChange={(e) => setDueAtLocal(e.target.value)}
                      className="h-9 rounded border border-hust-line px-2.5 text-xs text-hust-ink outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label htmlFor="pub-close" className="font-semibold text-hust-ink">
                      Thời điểm đóng đề (Bắt buộc):
                    </label>
                    <input
                      id="pub-close"
                      type="datetime-local"
                      value={closeAtLocal}
                      onChange={(e) => setCloseAtLocal(e.target.value)}
                      className="h-9 rounded border border-hust-line px-2.5 text-xs text-hust-ink outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  disabled={publishing}
                  onClick={() => setShowPublishModal(false)}
                  className="rounded border border-hust-subtle px-4 py-2 text-xs font-medium text-hust-secondary hover:bg-hust-support"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={publishing || !publishTitle.trim() || !closeAtLocal}
                  onClick={() => void executePublish(false)}
                  className="rounded border border-hust-action bg-hust-action px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-40"
                >
                  {publishing ? 'Đang xuất bản…' : 'Xác nhận xuất bản'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
      </div>
    </div>
  );
}
export default QuizReviewEditor;
