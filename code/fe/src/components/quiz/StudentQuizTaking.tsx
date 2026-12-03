import React, { useEffect, useState } from 'react';
import type { AttemptSavedAnswer, QuizExamSnapshot } from '@/types/quiz';
import { TutorMarkdownContent } from '@/components/tutor/TutorMarkdownContent';

export interface StudentQuizTakingProps {
  exam: QuizExamSnapshot;
  /** Các lựa chọn đã lưu từ trước khi tiếp tục bài làm đang dở (`startOrResumeAttempt`). */
  initialAnswers?: AttemptSavedAnswer[];
  /** Gọi ngay mỗi lần sinh viên chọn/đổi đáp án (`PUT /quiz/attempts/:attemptId/answers/:questionId`). */
  onSaveAnswer?: (questionId: string, selectedLabels: string) => void | Promise<void>;
  /** Gọi khi sinh viên bấm xác nhận nộp bài (`POST /quiz/attempts/:attemptId/submit`). */
  onSubmit: (answers: Record<string, string>) => void | Promise<void>;
  onBackToCourse?: () => void;
  submitting?: boolean;
  error?: string | null;
}

export const StudentQuizTaking: React.FC<StudentQuizTakingProps> = ({
  exam,
  initialAnswers = [],
  onSaveAnswer,
  onSubmit,
  onBackToCourse,
  submitting = false,
  error = null,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  // Bản đồ questionId -> chuỗi nhãn đã chọn (vd: "A" hoặc "AC")
  const [answers, setAnswers] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const a of initialAnswers) {
      if (a.examQuestionId && a.selectedLabels) {
        init[a.examQuestionId] = a.selectedLabels;
      }
    }
    return init;
  });
  const [savingQuestionId, setSavingQuestionId] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [showSubmitModal, setShowSubmitModal] = useState(false);

  useEffect(() => {
    if (!initialAnswers.length) return;
    const init: Record<string, string> = {};
    for (const a of initialAnswers) {
      if (a.examQuestionId && a.selectedLabels) {
        init[a.examQuestionId] = a.selectedLabels;
      }
    }
    setAnswers((prev) => ({ ...init, ...prev }));
  }, [initialAnswers]);

  if (!exam.questions || exam.questions.length === 0) {
    return (
      <div className="min-h-screen bg-[#fafaf9] p-8 text-center text-xs text-stone-500">
        <p>Bài kiểm tra này chưa có câu hỏi nào hoặc đã được hoàn thành.</p>
        {onBackToCourse && (
          <div className="mt-4">
            <button
              type="button"
              onClick={onBackToCourse}
              className="rounded-lg bg-stone-900 px-4 py-2 text-xs font-medium text-white hover:bg-stone-800"
            >
              Quay lại lớp học
            </button>
          </div>
        )}
      </div>
    );
  }

  const currentQuestion = exam.questions[currentIndex] || exam.questions[0];
  const totalQuestions = exam.questions.length;

  const answeredCount = Object.keys(answers).filter(
    (key) => Boolean(answers[key] && answers[key].length > 0),
  ).length;

  const handleSelectOption = async (
    questionId: string,
    optionLabel: string,
    isMultiAnswer?: boolean,
  ) => {
    const currentLabels = answers[questionId] ?? '';
    let nextLabels = optionLabel;

    if (isMultiAnswer) {
      const set = new Set(currentLabels.split('').filter(Boolean));
      if (set.has(optionLabel)) {
        set.delete(optionLabel);
      } else {
        set.add(optionLabel);
      }
      nextLabels = Array.from(set).sort().join('');
    }

    setAnswers((prev) => ({
      ...prev,
      [questionId]: nextLabels,
    }));

    if (onSaveAnswer) {
      setSavingQuestionId(questionId);
      setSaveError(null);
      try {
        await onSaveAnswer(questionId, nextLabels);
      } catch (err) {
        setSaveError(
          err instanceof Error
            ? err.message
            : 'Không thể lưu lựa chọn lên máy chủ. Vui lòng kiểm tra kết nối.',
        );
      } finally {
        setSavingQuestionId(null);
      }
    }
  };

  const handleConfirmSubmit = async () => {
    setShowSubmitModal(false);
    await onSubmit(answers);
  };

  if (!currentQuestion) {
    return (
      <div className="min-h-screen bg-[#fafaf9] p-8 text-center text-sm text-stone-600">
        Đề kiểm tra hiện chưa có câu hỏi nào.
      </div>
    );
  }

  const currentSelectedLabels = answers[currentQuestion.id] ?? '';

  return (
    <div className="min-h-screen bg-[#fafaf9] text-stone-900 pb-16">
      {/* Top Header */}
      <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/95 backdrop-blur px-6 py-4 shadow-sm">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            {onBackToCourse && (
              <button
                type="button"
                onClick={onBackToCourse}
                className="rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-50 transition-colors"
              >
                ← Quay lại lớp
              </button>
            )}
            <div>
              <div className="flex items-center gap-2">
                {exam.courseCode && (
                  <span className="rounded bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-stone-600">
                    {exam.courseCode}
                  </span>
                )}
                <h1 className="text-base font-bold text-stone-900 line-clamp-1">
                  {exam.title}
                </h1>
              </div>
              {exam.courseName && (
                <p className="text-xs text-stone-500">{exam.courseName}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:block text-right">
              <span className="text-xs text-stone-500">
                {savingQuestionId ? 'Đang lưu đáp án…' : 'Tiến độ làm bài'}
              </span>
              <p className="text-sm font-semibold text-stone-800">
                {answeredCount} / {totalQuestions} câu
              </p>
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={() => setShowSubmitModal(true)}
              className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 shadow-sm transition-colors disabled:opacity-40"
            >
              {submitting ? 'Đang nộp…' : 'Nộp bài'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Layout */}
      <main className="max-w-6xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left / Center: Question Card */}
        <div className="lg:col-span-3 space-y-4">
          {(error || saveError) && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800"
            >
              {error || saveError}
            </div>
          )}

          <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-stone-100 pb-4 mb-4">
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-stone-900 px-2.5 py-1 text-xs font-bold text-white">
                  Câu {currentIndex + 1}
                </span>
                <span className="text-xs text-stone-500">
                  trong tổng số {totalQuestions} câu
                </span>
                {currentQuestion.outcomeCode && (
                  <span className="rounded border border-stone-200 bg-stone-50 px-2 py-0.5 text-[11px] font-semibold text-stone-600">
                    {currentQuestion.outcomeCode}
                  </span>
                )}
              </div>
              <span className="text-xs text-stone-500 font-medium">
                {currentQuestion.isMultiAnswer
                  ? 'Chọn nhiều đáp án đúng'
                  : 'Chọn 1 đáp án đúng nhất'}
              </span>
            </div>

            {/* Question Stem rendered via Markdown */}
            <div className="prose prose-stone max-w-none text-stone-900 text-sm font-medium leading-relaxed mb-6">
              <TutorMarkdownContent text={currentQuestion.stem} />
            </div>

            {/* Options */}
            <div className="space-y-3">
              {currentQuestion.options.map((opt) => {
                const isSelected = currentSelectedLabels.includes(opt.label);
                return (
                  <button
                    key={opt.id ?? opt.label}
                    type="button"
                    onClick={() =>
                      void handleSelectOption(
                        currentQuestion.id,
                        opt.label,
                        currentQuestion.isMultiAnswer,
                      )
                    }
                    className={`w-full text-left rounded-lg border p-4 transition-all flex items-start gap-3.5 ${
                      isSelected
                        ? 'border-emerald-700 bg-emerald-50/50 ring-1 ring-emerald-700'
                        : 'border-stone-200 bg-white hover:border-stone-300 hover:bg-stone-50/50'
                    }`}
                  >
                    <div
                      className={`flex h-6 w-6 shrink-0 items-center justify-center ${
                        currentQuestion.isMultiAnswer ? 'rounded-md' : 'rounded-full'
                      } border text-xs font-semibold ${
                        isSelected
                          ? 'border-emerald-700 bg-emerald-700 text-white'
                          : 'border-stone-300 bg-stone-50 text-stone-700'
                      }`}
                    >
                      {opt.label}
                    </div>
                    <div className="text-xs sm:text-sm text-stone-800 leading-relaxed font-normal pt-0.5">
                      <TutorMarkdownContent text={opt.content} />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Navigation buttons */}
            <div className="flex items-center justify-between border-t border-stone-100 mt-6 pt-4">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((idx) => Math.max(0, idx - 1))}
                className="rounded-lg border border-stone-200 px-4 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                ← Câu trước
              </button>

              <button
                type="button"
                disabled={currentIndex === totalQuestions - 1}
                onClick={() =>
                  setCurrentIndex((idx) => Math.min(totalQuestions - 1, idx + 1))
                }
                className="rounded-lg bg-stone-900 px-4 py-2 text-xs font-medium text-white hover:bg-stone-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                Câu tiếp theo →
              </button>
            </div>
          </div>
        </div>

        {/* Right: Question Navigation Palette */}
        <aside className="lg:col-span-1 space-y-4">
          <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm sticky top-24">
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-3">
              Bảng câu hỏi ({answeredCount}/{totalQuestions})
            </h3>

            <div className="grid grid-cols-5 gap-2 mb-4">
              {exam.questions.map((q, idx) => {
                const isCurrent = idx === currentIndex;
                const isAnswered = Boolean(answers[q.id] && answers[q.id].length > 0);

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className={`h-9 rounded-lg text-xs font-semibold transition-all flex items-center justify-center relative ${
                      isCurrent
                        ? 'border-2 border-stone-900 shadow-sm font-bold'
                        : 'border border-stone-200'
                    } ${
                      isAnswered
                        ? 'bg-emerald-100/70 text-emerald-900 border-emerald-300'
                        : 'bg-stone-50 text-stone-600 hover:bg-stone-100'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="border-t border-stone-100 pt-3 text-[11px] text-stone-500 space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded bg-emerald-100 border border-emerald-300" />
                <span>Đã trả lời ({answeredCount})</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded bg-stone-50 border border-stone-200" />
                <span>Chưa trả lời ({totalQuestions - answeredCount})</span>
              </div>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={() => setShowSubmitModal(true)}
              className="w-full mt-5 rounded-lg bg-emerald-700 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800 shadow-sm transition-colors disabled:opacity-40"
            >
              {submitting ? 'Đang nộp bài…' : 'Nộp bài thi'}
            </button>
          </div>
        </aside>
      </main>

      {/* Confirmation Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-xl">
            <h3 className="text-base font-bold text-stone-900">Xác nhận nộp bài thi</h3>
            <p className="mt-2 text-xs text-stone-600 leading-relaxed">
              Bạn đã trả lời{' '}
              <strong className="text-stone-900 font-semibold">{answeredCount}</strong> /{' '}
              <strong className="text-stone-900 font-semibold">{totalQuestions}</strong> câu hỏi.
              {totalQuestions - answeredCount > 0 && (
                <span className="block mt-1 text-amber-700 font-medium">
                  Lưu ý: Còn {totalQuestions - answeredCount} câu chưa được chọn đáp án. Các câu chưa làm sẽ được tính là 0 điểm.
                </span>
              )}
            </p>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowSubmitModal(false)}
                className="rounded-lg border border-stone-200 px-4 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50"
              >
                Tiếp tục làm bài
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleConfirmSubmit()}
                className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-40"
              >
                Xác nhận nộp
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default StudentQuizTaking;
