import React from 'react';
import type { BloomLevel, QuizExamResult, QuizExamSnapshot } from '@/types/quiz';
import { groupAnswersByQuestionId } from '@/api/quiz';
import { TutorMarkdownContent } from '@/components/tutor/TutorMarkdownContent';

export interface StudentQuizResultProps {
  exam?: QuizExamSnapshot | null;
  result: QuizExamResult;
  materialName?: string;
  onRetake?: () => void;
  onBackToCourse?: () => void;
}

const BLOOM_LABEL_MAP: Record<BloomLevel, string> = {
  recognize: 'Nhận biết',
  understand: 'Thông hiểu',
  apply: 'Vận dụng',
};

const BLOOM_COLOR_MAP: Record<BloomLevel, string> = {
  recognize: 'bg-stone-100 text-stone-700 border-stone-300',
  understand: 'bg-sky-50 text-sky-800 border-sky-300',
  apply: 'bg-emerald-50 text-emerald-800 border-emerald-300',
};

export const StudentQuizResult: React.FC<StudentQuizResultProps> = ({
  exam,
  result,
  materialName,
  onRetake,
  onBackToCourse,
}) => {
  const examTitle = exam?.title ?? 'Kết quả bài kiểm tra trắc nghiệm';
  const courseCode = exam?.courseCode;

  // Nhánh đề thi chính thức chưa tới hạn đóng: `{ submitted: true, locked: true, score: null }` (KQ.05 / Mục 3.5)
  if (result.locked) {
    return (
      <div className="min-h-screen bg-[#fafaf9] text-stone-900 pb-16">
        <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/95 backdrop-blur px-6 py-4 shadow-sm">
          <div className="max-w-5xl mx-auto flex items-center justify-between">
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
                  {courseCode && (
                    <span className="rounded bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-stone-600">
                      {courseCode}
                    </span>
                  )}
                  <h1 className="text-base font-bold text-stone-900">{examTitle}</h1>
                </div>
                <p className="text-xs text-stone-500">Xác nhận nộp bài</p>
              </div>
            </div>
          </div>
        </header>

        <main className="max-w-3xl mx-auto px-4 py-12">
          <div
            role="status"
            className="rounded-2xl border border-emerald-200 bg-white p-8 text-center shadow-sm space-y-4"
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-800 text-xl font-bold">
              ✓
            </div>
            <h2 className="text-lg font-bold text-stone-900">
              Đã nộp bài thành công
            </h2>
            <p className="mx-auto max-w-lg text-xs leading-relaxed text-stone-600">
              Bài làm của bạn đã được hệ thống ghi nhận an toàn. Vì đây là{' '}
              <strong>Đề thi chính thức</strong>, điểm số, đáp án đúng và lời giải thích chi tiết được giữ kín cho tới khi qua hạn đóng đề của lớp hoặc khi giảng viên chủ động đóng đề sớm.
            </p>
            {onBackToCourse && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onBackToCourse}
                  className="rounded-lg bg-stone-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-stone-800 transition-colors"
                >
                  Về không gian lớp học
                </button>
              </div>
            )}
          </div>
        </main>
      </div>
    );
  }

  const questions = result.questions ?? exam?.questions ?? [];
  const totalCount = result.totalCount ?? questions.length;
  const correctCount = result.correctCount ?? 0;
  const score = result.score ?? 0;
  const totalScore = result.totalScore ?? 10;
  const percentage = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;
  const isPassed = percentage >= 50;

  const bloom = result.bloomBreakdown ?? {
    recognize: { correct: 0, total: 0 },
    understand: { correct: 0, total: 0 },
    apply: { correct: 0, total: 0 },
  };

  const answerMap = groupAnswersByQuestionId(result.answers);

  return (
    <div className="min-h-screen bg-[#fafaf9] text-stone-900 pb-16">
      {/* Top Header */}
      <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/95 backdrop-blur px-6 py-4 shadow-sm">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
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
                {courseCode && (
                  <span className="rounded bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-stone-600">
                    {courseCode}
                  </span>
                )}
                <h1 className="text-base font-bold text-stone-900">{examTitle}</h1>
              </div>
              <p className="text-xs text-stone-500">Kết quả làm bài & Giải thích chi tiết</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {onRetake && (
              <button
                type="button"
                onClick={onRetake}
                className="rounded-lg border border-stone-200 px-4 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50 transition-colors"
              >
                Làm lại bài
              </button>
            )}
            {onBackToCourse && (
              <button
                type="button"
                onClick={onBackToCourse}
                className="rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 transition-colors"
              >
                Về lớp học
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 py-6 space-y-6">
        {/* Scorecard Hero */}
        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            {/* Main Score */}
            <div className="text-center md:text-left md:border-r border-stone-100 md:pr-6">
              <span className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                Điểm số tổng kết
              </span>
              <div className="mt-2 flex items-baseline justify-center md:justify-start gap-2">
                <span className="text-5xl font-extrabold text-stone-900">
                  {score.toFixed(1)}
                </span>
                <span className="text-xl font-medium text-stone-400">/ {totalScore}</span>
              </div>
              <div className="mt-3 flex items-center justify-center md:justify-start gap-2">
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    isPassed
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {isPassed ? '✓ Đạt yêu cầu' : '✗ Chưa đạt'}
                </span>
                <span className="text-xs text-stone-500">
                  Đúng {correctCount}/{totalCount} câu ({percentage}%)
                </span>
              </div>
            </div>

            {/* Bloom Breakdown */}
            <div className="md:col-span-2 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-stone-600">
                Phân bổ năng lực theo thang đo Bloom
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Nhận biết (recognize) */}
                <div className="rounded-xl border border-stone-200 bg-stone-50/60 p-3.5 text-center">
                  <span className="text-[11px] font-semibold text-stone-500 block">
                    Nhận biết (Recognize)
                  </span>
                  <div className="mt-1 text-lg font-bold text-stone-800">
                    {bloom.recognize.correct} / {bloom.recognize.total}
                  </div>
                  <div className="mt-2 h-1.5 w-full bg-stone-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-stone-600 rounded-full"
                      style={{
                        width: `${
                          bloom.recognize.total > 0
                            ? (bloom.recognize.correct / bloom.recognize.total) * 100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>

                {/* Thông hiểu (understand) */}
                <div className="rounded-xl border border-sky-100 bg-sky-50/50 p-3.5 text-center">
                  <span className="text-[11px] font-semibold text-sky-700 block">
                    Thông hiểu (Understand)
                  </span>
                  <div className="mt-1 text-lg font-bold text-sky-900">
                    {bloom.understand.correct} / {bloom.understand.total}
                  </div>
                  <div className="mt-2 h-1.5 w-full bg-sky-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-sky-700 rounded-full"
                      style={{
                        width: `${
                          bloom.understand.total > 0
                            ? (bloom.understand.correct / bloom.understand.total) * 100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>

                {/* Vận dụng (apply) */}
                <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3.5 text-center">
                  <span className="text-[11px] font-semibold text-emerald-700 block">
                    Vận dụng (Apply)
                  </span>
                  <div className="mt-1 text-lg font-bold text-emerald-900">
                    {bloom.apply.correct} / {bloom.apply.total}
                  </div>
                  <div className="mt-2 h-1.5 w-full bg-emerald-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-700 rounded-full"
                      style={{
                        width: `${
                          bloom.apply.total > 0
                            ? (bloom.apply.correct / bloom.apply.total) * 100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Detailed Question Review List */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-stone-900 uppercase tracking-wider">
              Chi tiết bài làm & Lời giải thích ({questions.length} câu)
            </h2>
            <span className="text-xs text-stone-500">
              Chấm theo nguyên tắc đúng toàn bộ đáp án quy định (BR-27)
            </span>
          </div>

          {questions.map((q, idx) => {
            const savedAns = answerMap[q.id];
            const selectedLabels = savedAns?.selectedLabels ?? '';
            const correctLabels = q.options
              .filter((o) => o.isCorrect)
              .map((o) => o.label)
              .sort()
              .join('');

            const isStudentCorrect =
              savedAns?.isCorrect !== undefined && savedAns?.isCorrect !== null
                ? Boolean(savedAns.isCorrect)
                : Boolean(correctLabels) &&
                  selectedLabels.split('').sort().join('') === correctLabels;

            return (
              <div
                key={q.id}
                className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm space-y-4"
              >
                {/* Question Header */}
                <div className="flex items-start justify-between gap-4 border-b border-stone-100 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-stone-900 px-2.5 py-0.5 text-xs font-bold text-white">
                      Câu {idx + 1}
                    </span>
                    <span
                      className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${
                        BLOOM_COLOR_MAP[q.bloomLevel] ?? BLOOM_COLOR_MAP.understand
                      }`}
                    >
                      {BLOOM_LABEL_MAP[q.bloomLevel] ?? 'Thông hiểu'}
                    </span>
                    {q.outcomeCode && (
                      <span className="rounded border border-stone-200 bg-stone-50 px-2 py-0.5 text-[11px] font-semibold text-stone-600">
                        {q.outcomeCode}
                      </span>
                    )}
                  </div>

                  <div>
                    {isStudentCorrect ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                        ✓ Đúng (+{totalCount > 0 ? (totalScore / totalCount).toFixed(1) : '0.0'}đ)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-800">
                        ✗ Chưa chính xác (0đ)
                      </span>
                    )}
                  </div>
                </div>

                {/* Question Stem */}
                <div className="prose prose-stone max-w-none text-stone-900 text-sm font-medium leading-relaxed">
                  <TutorMarkdownContent text={q.stem} />
                </div>

                {/* Options List */}
                <div className="space-y-2.5 pt-1">
                  {q.options.map((opt) => {
                    const isSelected = selectedLabels.includes(opt.label);
                    const isCorrect = Boolean(opt.isCorrect);

                    let borderClass = 'border-stone-200 bg-white';
                    let badgeNode = null;

                    if (isCorrect) {
                      borderClass =
                        'border-emerald-500 bg-emerald-50/70 text-emerald-950 font-medium';
                      badgeNode = (
                        <span className="ml-auto shrink-0 rounded bg-emerald-700 px-2 py-0.5 text-[10px] font-bold text-white">
                          {isSelected ? '✓ Bạn chọn đúng' : '✓ Đáp án đúng'}
                        </span>
                      );
                    } else if (isSelected && !isCorrect) {
                      borderClass = 'border-rose-400 bg-rose-50/70 text-rose-950';
                      badgeNode = (
                        <span className="ml-auto shrink-0 rounded bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                          ✗ Lựa chọn của bạn
                        </span>
                      );
                    }

                    return (
                      <div
                        key={opt.id ?? opt.label}
                        className={`flex items-start gap-3 rounded-lg border p-3.5 text-xs sm:text-sm ${borderClass}`}
                      >
                        <div
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                            isCorrect
                              ? 'border-emerald-700 bg-emerald-700 text-white'
                              : isSelected
                                ? 'border-rose-600 bg-rose-600 text-white'
                                : 'border-stone-300 bg-stone-50 text-stone-700'
                          }`}
                        >
                          {opt.label}
                        </div>
                        <div className="pt-0.5 leading-relaxed flex-1">
                          <TutorMarkdownContent text={opt.content} />
                        </div>
                        {badgeNode}
                      </div>
                    );
                  })}
                </div>

                {/* Detailed Explanation Box */}
                {q.explanation && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50/40 p-4 text-xs space-y-2">
                    <div className="flex items-center gap-1.5 text-amber-900 font-bold">
                      <span>💡</span>
                      <span>Lời giải thích chi tiết:</span>
                    </div>
                    <div className="prose prose-stone text-stone-800 leading-relaxed text-xs">
                      <TutorMarkdownContent text={q.explanation} />
                    </div>
                    {(materialName || q.sourcePage) && (
                      <div className="pt-2 border-t border-amber-200/60 flex items-center gap-2 text-[11px] text-amber-900/80">
                        <span className="font-semibold">Trích dẫn nguồn học liệu:</span>
                        <span className="italic">
                          {materialName ?? 'Tài liệu học phần'}
                          {q.sourcePage
                            ? ` (Trang ${q.sourcePage}${q.sourceSection ? `, ${q.sourceSection}` : ''})`
                            : ''}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
};
export default StudentQuizResult;
