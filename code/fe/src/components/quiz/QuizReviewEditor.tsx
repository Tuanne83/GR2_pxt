import { useEffect, useState } from 'react';
import type { QuizQuestion, ExclusiveLockState } from '@/types/quiz';
import pinIcon from '@/assets/tutor/pin.svg';
import { TutorMarkdownContent } from '@/components/tutor/TutorMarkdownContent';

export interface QuizReviewEditorProps {
  quizTitle: string;
  initialQuestions: QuizQuestion[];
  initialLockState: ExclusiveLockState;
  onBackToConfig: () => void;
  onSaveDraft: (questions: QuizQuestion[]) => void;
  onExportToBank: (questions: QuizQuestion[]) => void;
  className?: string;
}

function formatCountdown(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export function QuizReviewEditor({
  quizTitle,
  initialQuestions,
  initialLockState,
  onBackToConfig,
  onSaveDraft,
  onExportToBank,
  className = '',
}: QuizReviewEditorProps) {
  const [questions, setQuestions] = useState<QuizQuestion[]>(initialQuestions);
  const [activeQuestionId, setActiveQuestionId] = useState<string>(
    initialQuestions[0]?.id ?? '',
  );
  const [lockState, setLockState] = useState<ExclusiveLockState>(initialLockState);
  const [showExportModal, setShowExportModal] = useState<boolean>(false);
  const [editingTextMode, setEditingTextMode] = useState<Record<string, boolean>>({});

  // Đếm ngược khóa độc quyền 15 phút (BR-11 / BR.03)
  useEffect(() => {
    if (!lockState.isLocked || lockState.expiresInSeconds <= 0) return;
    const timer = setInterval(() => {
      setLockState((prev) => ({
        ...prev,
        expiresInSeconds: Math.max(0, prev.expiresInSeconds - 1),
      }));
    }, 1000);
    return () => clearInterval(timer);
  }, [lockState.isLocked, lockState.expiresInSeconds]);

  const handleExtendLock = () => {
    if (lockState.extensionCount >= lockState.maxExtensions) return;
    setLockState((prev) => ({
      ...prev,
      expiresInSeconds: prev.expiresInSeconds + 15 * 60,
      extensionCount: prev.extensionCount + 1,
    }));
  };

  const handleDeleteQuestion = (id: string) => {
    const next = questions.filter((q) => q.id !== id);
    setQuestions(next);
    if (activeQuestionId === id) {
      setActiveQuestionId(next[0]?.id ?? '');
    }
  };

  const handleSelectCorrectOption = (questionId: string, optionId: string) => {
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== questionId) return q;
        return {
          ...q,
          options: q.options.map((opt) => ({
            ...opt,
            isCorrect: opt.id === optionId,
          })),
        };
      }),
    );
  };

  const handleUpdateStem = (questionId: string, stem: string) => {
    setQuestions((prev) =>
      prev.map((q) => (q.id === questionId ? { ...q, stem } : q)),
    );
  };

  const handleUpdateExplanation = (questionId: string, explanation: string) => {
    setQuestions((prev) =>
      prev.map((q) => (q.id === questionId ? { ...q, explanation } : q)),
    );
  };

  const handleAddManualQuestion = () => {
    const newQ: QuizQuestion = {
      id: `q-${Date.now()}`,
      number: questions.length + 1,
      bloomLevel: 'thong_hieu',
      sourceDocName: 'Thủ công',
      sourcePageNumber: 1,
      stem: 'Nội dung câu hỏi mới...',
      options: [
        { id: `opt-${Date.now()}-a`, label: 'A', content: 'Lựa chọn A', isCorrect: true },
        { id: `opt-${Date.now()}-b`, label: 'B', content: 'Lựa chọn B', isCorrect: false },
        { id: `opt-${Date.now()}-c`, label: 'C', content: 'Lựa chọn C', isCorrect: false },
        { id: `opt-${Date.now()}-d`, label: 'D', content: 'Lựa chọn D', isCorrect: false },
      ],
      explanation: 'Giải thích cho đáp án...',
    };
    setQuestions([...questions, newQ]);
    setActiveQuestionId(newQ.id);
  };

  // Kiểm tra BR.02: Mọi câu phải có ít nhất 1 đáp án đúng
  const hasIncompleteQuestions = questions.some(
    (q) => !q.options.some((opt) => opt.isCorrect),
  );
  const canExport = questions.length > 0 && !hasIncompleteQuestions;

  return (
    <div className={`mx-auto flex w-full max-w-[960px] flex-col gap-5 ${className}`}>
      {/* 1. Header hành động (Figma node 43:329) */}
      <header className="flex h-14 items-center justify-between border-b border-hust-subtle bg-white px-6 rounded-lg shadow-sm">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToConfig}
            className="flex h-8 items-center rounded border border-hust-subtle bg-white px-3 text-xs font-medium text-hust-ink hover:bg-hust-support outline-none"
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
            onClick={() => onSaveDraft(questions)}
            className="flex h-8 items-center rounded border border-hust-subtle bg-white px-3 text-xs font-medium text-hust-ink hover:bg-hust-support outline-none"
          >
            Lưu bản nháp
          </button>
          <button
            type="button"
            disabled={!canExport}
            onClick={() => setShowExportModal(true)}
            className="flex h-8 items-center rounded border border-hust-action bg-hust-action px-4 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-40"
          >
            Lưu vào Ngân hàng đề Bộ môn →
          </button>
        </div>
      </header>

      {/* 2. Banner khóa độc quyền 15 phút (Figma node 43:330 - Exclusive Lock) */}
      <div
        role="alert"
        aria-live="polite"
        className="flex h-12 items-center justify-between rounded-lg border border-[#fef08a] bg-[#fefce8] px-4 py-2.5 shadow-sm"
      >
        <div className="flex items-center gap-2 text-xs font-medium text-[#854d0e]">
          <span className="text-sm">🔒</span>
          <span>
            Đang giữ quyền biên soạn độc quyền — Khóa tự động giải phóng sau:
          </span>
          <span className="rounded border border-[#fde047] bg-white px-1.5 py-0.5 font-mono text-xs font-bold text-[#854d0e]">
            {formatCountdown(lockState.expiresInSeconds)}
          </span>
        </div>

        <button
          type="button"
          disabled={lockState.extensionCount >= lockState.maxExtensions}
          onClick={handleExtendLock}
          className="flex h-7 items-center rounded border border-[#ca8a04] bg-white px-2.5 text-[11px] font-semibold text-[#854d0e] hover:bg-[#fef9c3] disabled:opacity-40"
        >
          + Gia hạn thêm 15 phút ({lockState.extensionCount}/{lockState.maxExtensions})
        </button>
      </div>

      {/* 3. Tổng quan danh sách câu hỏi (Figma node 43:331) */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs">
          <span className="font-semibold text-hust-ink">
            Danh sách {questions.length} câu hỏi đã sinh ngầm thành công
          </span>
          <span className="font-medium text-hust-success">• 0 câu trùng lặp</span>
        </div>
        <button
          type="button"
          onClick={handleAddManualQuestion}
          className="text-xs font-semibold text-hust-action hover:underline outline-none"
        >
          + Thêm câu hỏi thủ công
        </button>
      </div>

      {/* 4. Danh sách thẻ câu hỏi (Figma node 43:332) */}
      <div className="flex flex-col gap-4">
        {questions.map((q, index) => {
          const isActive = q.id === activeQuestionId;
          const isEditing = editingTextMode[q.id];

          if (!isActive) {
            // Thẻ thu gọn (Collapsed Card • Figma node 43:334)
            const correctOpt = q.options.find((o) => o.isCorrect);
            return (
              <div
                key={q.id}
                onClick={() => setActiveQuestionId(q.id)}
                className="flex cursor-pointer items-center justify-between rounded-lg border border-hust-subtle bg-white px-5 py-4 shadow-sm hover:border-hust-secondary transition-colors"
              >
                <div className="flex flex-1 items-center gap-3 min-w-0 pr-4">
                  <span className="font-bold text-xs text-hust-ink">
                    Câu {index + 1} / {questions.length}
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                      q.bloomLevel === 'van_dung'
                        ? 'border border-hust-successborder bg-hust-successbg text-hust-success'
                        : q.bloomLevel === 'thong_hieu'
                          ? 'border border-[#bae6fd] bg-[#f0f9ff] text-[#0369a1]'
                          : 'border border-hust-subtle bg-hust-page text-hust-secondary'
                    }`}
                  >
                    {q.bloomLevel === 'van_dung'
                      ? 'Vận dụng'
                      : q.bloomLevel === 'thong_hieu'
                        ? 'Thông hiểu'
                        : 'Nhận biết'}
                  </span>
                  <p className="truncate text-[13px] text-hust-ink font-normal">
                    {q.stem}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <span className="text-xs font-medium text-hust-success">
                    Đáp án: {correctOpt ? `${correctOpt.label}` : 'Chưa chọn'}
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
              <div className="flex items-center justify-between border-b border-hust-subtle pb-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded bg-hust-action px-2 py-0.5 text-xs font-bold text-white">
                    Câu {index + 1} / {questions.length}
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                      q.bloomLevel === 'van_dung'
                        ? 'border border-hust-successborder bg-hust-successbg text-hust-success'
                        : q.bloomLevel === 'thong_hieu'
                          ? 'border border-[#bae6fd] bg-[#f0f9ff] text-[#0369a1]'
                          : 'border border-hust-subtle bg-hust-page text-hust-secondary'
                    }`}
                  >
                    {q.bloomLevel === 'van_dung'
                      ? 'Vận dụng'
                      : q.bloomLevel === 'thong_hieu'
                        ? 'Thông hiểu'
                        : 'Nhận biết'}
                  </span>
                  <div className="flex items-center gap-1.5 text-xs text-hust-placeholder">
                    <img src={pinIcon} alt="" className="size-3" />
                    <span>
                      {q.sourceDocName} (Trang {q.sourcePageNumber}
                      {q.sourceSection ? `, ${q.sourceSection}` : ''})
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setEditingTextMode((prev) => ({
                        ...prev,
                        [q.id]: !prev[q.id],
                      }))
                    }
                    className="text-xs text-hust-secondary hover:text-hust-ink underline"
                  >
                    {isEditing ? 'Xem Markdown' : 'Sửa văn bản'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteQuestion(q.id)}
                    aria-label={`Xóa câu hỏi ${index + 1}`}
                    className="rounded p-1 text-xs text-hust-error hover:bg-hust-errorbg"
                  >
                    🗑 Xóa câu
                  </button>
                </div>
              </div>

              {/* Thân câu hỏi (Question stem • Figma node 43:386) */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-hust-secondary">
                  Nội dung câu hỏi:
                </label>
                {isEditing ? (
                  <textarea
                    rows={3}
                    value={q.stem}
                    onChange={(e) => handleUpdateStem(q.id, e.target.value)}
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
                  Các lựa chọn đáp án (Bấm để chọn đáp án đúng):
                </span>
                {q.options.map((opt) => (
                  <label
                    key={opt.id}
                    className={`flex cursor-pointer items-center justify-between rounded-md border p-3 transition-colors ${
                      opt.isCorrect
                        ? 'border-hust-success bg-hust-successbg'
                        : 'border-hust-subtle bg-white hover:bg-hust-page'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <input
                        type="radio"
                        name={`correct-opt-${q.id}`}
                        checked={opt.isCorrect}
                        onChange={() => handleSelectCorrectOption(q.id, opt.id)}
                        className="size-4 text-hust-success focus:ring-hust-success"
                      />
                      <span className="font-bold text-xs text-hust-ink">
                        {opt.label}.
                      </span>
                      <span
                        className={`text-[13px] ${
                          opt.isCorrect
                            ? 'font-semibold text-green-900'
                            : 'text-hust-ink'
                        }`}
                      >
                        {opt.content}
                      </span>
                    </div>

                    {opt.isCorrect && (
                      <span className="shrink-0 text-xs font-bold text-hust-success">
                        ✓ Đáp án đúng
                      </span>
                    )}
                  </label>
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
                    value={q.explanation}
                    onChange={(e) => handleUpdateExplanation(q.id, e.target.value)}
                    className="w-full rounded-md border border-hust-line p-2.5 text-[12px] text-hust-ink outline-none focus:border-hust-action"
                  />
                ) : (
                  <div className="rounded-md border border-hust-subtle bg-hust-page p-3 text-[12px] leading-5 text-hust-secondary">
                    <TutorMarkdownContent text={q.explanation} />
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Modal Xuất bản vào Ngân hàng câu hỏi (XBN) */}
      {showExportModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="flex w-full max-w-[480px] flex-col gap-4 rounded-lg border border-hust-subtle bg-white p-6 shadow-xl">
            <h3 className="text-base font-bold text-hust-ink">
              Lưu vào Ngân hàng đề Bộ môn
            </h3>
            <p className="text-xs leading-5 text-hust-secondary">
              Bộ câu hỏi gồm {questions.length} câu đã được thẩm định sẽ được chuẩn hóa
              và đẩy vào ngân hàng đề dùng chung của Bộ môn để phục vụ tổ chức thi và
              kiểm tra trắc nghiệm.
            </p>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowExportModal(false)}
                className="rounded border border-hust-subtle px-4 py-2 text-xs font-medium text-hust-secondary hover:bg-hust-support"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowExportModal(false);
                  onExportToBank(questions);
                }}
                className="rounded border border-hust-action bg-hust-action px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
              >
                Xác nhận lưu vào Ngân hàng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
export default QuizReviewEditor;
