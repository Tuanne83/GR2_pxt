import type { GenerationTask } from '@/types/quiz';

export interface QuizGenerationProgressProps {
  task: GenerationTask;
  onOpenReview: () => void;
  onRetry?: () => void;
  onCancel?: () => void;
  className?: string;
}

export function QuizGenerationProgress({
  task,
  onOpenReview,
  onRetry,
  onCancel,
  className = '',
}: QuizGenerationProgressProps) {
  const isCompleted = task.status === 'completed';
  const isError = task.status === 'error';
  const isProcessing = task.status === 'processing' || task.status === 'queue';

  return (
    <div
      role="region"
      aria-label="Tiến độ sinh câu hỏi trắc nghiệm"
      className={`mx-auto flex w-full max-w-[720px] flex-col gap-5 rounded-lg border border-hust-subtle bg-white p-6 shadow-[0_1px_3px_rgba(0,0,0,0.04)] ${className}`}
    >
      <div className="flex items-center justify-between border-b border-hust-subtle pb-4">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold uppercase tracking-wider text-hust-placeholder">
            {task.courseCode} • {task.courseName}
          </span>
          <h2 className="text-base font-bold text-hust-ink">
            Tác vụ sinh {task.questionCount} câu hỏi trắc nghiệm
          </h2>
        </div>
        <span
          className={`rounded border px-2.5 py-1 text-xs font-semibold ${
            isCompleted
              ? 'border-hust-successborder bg-hust-successbg text-hust-success'
              : isError
                ? 'border-hust-errorborder bg-hust-errorbg text-hust-error'
                : 'border-hust-infoborder bg-hust-infobg text-hust-info'
          }`}
        >
          {isCompleted
            ? '✓ Hoàn thành'
            : isError
              ? 'Lỗi sinh đề'
              : 'Đang xử lý ngầm'}
        </span>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between text-xs text-hust-secondary">
          <span>{task.currentStep}</span>
          <span className="font-mono font-semibold text-hust-ink">
            {task.progressPercent}%
          </span>
        </div>

        {/* Thanh tiến độ */}
        <div className="h-2 w-full overflow-hidden rounded-full bg-hust-subtle">
          <div
            style={{ width: `${task.progressPercent}%` }}
            className={`h-full transition-all duration-300 ${
              isCompleted
                ? 'bg-hust-success'
                : isError
                  ? 'bg-hust-error'
                  : 'bg-hust-action'
            }`}
          />
        </div>

        {/* 3 bước quy trình: Bóc tách -> Sinh Bloom -> Quét trùng lặp */}
        <div className="grid grid-cols-3 gap-2 pt-2 text-center text-[11px]">
          <div
            className={`rounded p-2 border ${
              task.progressPercent >= 30
                ? 'border-hust-successborder bg-hust-successbg text-hust-success font-medium'
                : 'border-hust-subtle bg-hust-page text-hust-placeholder'
            }`}
          >
            1. Bóc tách Text Layer
          </div>
          <div
            className={`rounded p-2 border ${
              task.progressPercent >= 70
                ? 'border-hust-successborder bg-hust-successbg text-hust-success font-medium'
                : task.progressPercent >= 30
                  ? 'border-hust-infoborder bg-hust-infobg text-hust-info font-medium'
                  : 'border-hust-subtle bg-hust-page text-hust-placeholder'
            }`}
          >
            2. Phân rã Bloom & JSON
          </div>
          <div
            className={`rounded p-2 border ${
              isCompleted
                ? 'border-hust-successborder bg-hust-successbg text-hust-success font-medium'
                : task.progressPercent >= 70
                  ? 'border-hust-infoborder bg-hust-infobg text-hust-info font-medium'
                  : 'border-hust-subtle bg-hust-page text-hust-placeholder'
            }`}
          >
            3. Quét trùng lặp CSDL
          </div>
        </div>
      </div>

      {isError && task.errorMessage && (
        <div className="rounded-md border border-hust-errorborder bg-hust-errorbg p-3.5 text-xs text-hust-error">
          {task.errorMessage}
        </div>
      )}

      {/* Hành động */}
      <div className="flex items-center justify-end gap-3 pt-2 border-t border-hust-subtle">
        {isProcessing && onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded border border-hust-subtle bg-white px-3 py-1.5 text-xs font-medium text-hust-secondary hover:bg-hust-support"
          >
            Hủy tác vụ
          </button>
        )}

        {isError && onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="rounded border border-hust-action bg-hust-action px-4 py-1.5 text-xs font-semibold text-white hover:opacity-90"
          >
            Thử lại (Retry)
          </button>
        )}

        {isCompleted && (
          <button
            type="button"
            onClick={onOpenReview}
            className="rounded border border-hust-action bg-hust-action px-5 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-90"
          >
            Mở duyệt {task.questionCount} câu hỏi →
          </button>
        )}
      </div>
    </div>
  );
}
export default QuizGenerationProgress;
