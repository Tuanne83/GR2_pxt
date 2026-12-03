import { RefreshCw } from 'lucide-react';
import type { GenerationTask, GenerationTaskStatus } from '@/types/quiz';

export interface QuizGenerationProgressProps {
  task: GenerationTask;
  onOpenReview: (setId: string) => void;
  onRetry?: (setId: string) => void | Promise<void>;
  onCancel?: (setId: string) => void | Promise<void>;
  className?: string;
}

function getTaskVisualState(task: GenerationTask): {
  badgeText: string;
  badgeClass: string;
  progressPercent: number;
  currentStepText: string;
} {
  const status: GenerationTaskStatus = task.status;
  switch (status) {
    case 'queued':
      return {
        badgeText: 'Đang chờ hàng đợi',
        badgeClass: 'border-hust-infoborder bg-hust-infobg text-hust-info',
        progressPercent: 20,
        currentStepText: 'Đã xếp hàng đợi qltn.generate — Đang chờ AI Worker nhận tác vụ...',
      };
    case 'processing': {
      // `generatedCount` giờ tăng dần thật theo từng mức Bloom xong (worker chạy song
      // song 3 mức + báo tiến độ) — chỉ có số thật kể từ khi mức ĐẦU TIÊN xong; trước
      // đó (vẫn đang đọc tài liệu/gọi AI lần đầu) chưa có gì để hiện %, giữ ở 0.
      const hasProgress = task.generatedCount > 0;
      return {
        badgeText: 'Đang xử lý ngầm',
        badgeClass: 'border-hust-infoborder bg-hust-infobg text-hust-info',
        progressPercent: hasProgress
          ? Math.min(99, Math.round((task.generatedCount / task.requestedCount) * 100))
          : 0,
        currentStepText: hasProgress
          ? `Đã sinh ${task.generatedCount}/${task.requestedCount} câu — đang tiếp tục các mức Bloom còn lại...`
          : `Đang bóc tách trang ${task.pageFrom}–${task.pageTo} và sinh câu hỏi theo thang Bloom...`,
      };
    }
    case 'pending_review':
    case 'approved':
      // 100% là tác vụ đã xử lý xong, không có nghĩa đạt đủ số câu yêu cầu.
      return {
        badgeText: '✓ Chờ duyệt câu hỏi',
        badgeClass: 'border-hust-successborder bg-hust-successbg text-hust-success',
        progressPercent: 100,
        currentStepText: task.generatedCount < task.requestedCount
          ? `Đã sinh ${task.generatedCount}/${task.requestedCount} câu hợp lệ. Còn thiếu ${task.requestedCount - task.generatedCount} câu; bạn có thể duyệt hoặc thêm thủ công.`
          : `Đã sinh đủ ${task.requestedCount} câu hỏi từ tài liệu.`,
      };
    case 'failed':
      return {
        badgeText: 'Lỗi sinh đề',
        badgeClass: 'border-hust-errorborder bg-hust-errorbg text-hust-error',
        progressPercent: 100,
        currentStepText: 'Quá trình sinh câu hỏi bị gián đoạn.',
      };
    case 'cancelled':
      return {
        badgeText: 'Đã hủy',
        badgeClass: 'border-hust-subtle bg-hust-page text-hust-placeholder',
        progressPercent: 0,
        currentStepText: 'Tác vụ đã được giảng viên hủy.',
      };
  }
}

export function QuizGenerationProgress({
  task,
  onOpenReview,
  onRetry,
  onCancel,
  className = '',
}: QuizGenerationProgressProps) {
  const isCompleted = task.status === 'pending_review' || task.status === 'approved';
  const isError = task.status === 'failed';
  const isCancelled = task.status === 'cancelled';
  const isProcessing = task.status === 'processing' || task.status === 'queued';
  // generatedCount tăng dần thật khi từng mức Bloom xong (AI Worker chạy song song, báo
  // tiến độ qua report_progress) — chỉ coi là "có số thật" khi đang processing VÀ đã có
  // ít nhất 1 mức xong; lúc 'queued' hoặc vừa vào processing (chưa mức nào xong) thì
  // chưa có tín hiệu gì, vẫn giữ animation chờ thay vì hiện % gây hiểu lầm.
  const hasRealProgress = task.status === 'processing' && task.generatedCount > 0;

  const visual = getTaskVisualState(task);
  const displayCount = isCompleted
    ? task.generatedCount || task.requestedCount
    : task.requestedCount;

  return (
    <div
      role="region"
      aria-label="Tiến độ sinh câu hỏi trắc nghiệm"
      className={`mx-auto flex w-full max-w-[720px] flex-col gap-5 rounded-lg border border-hust-subtle bg-white p-6 shadow-[0_1px_3px_rgba(0,0,0,0.04)] ${className}`}
    >
      <div className="flex items-center justify-between border-b border-hust-subtle pb-4">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold uppercase tracking-wider text-hust-placeholder">
            {task.materialName || 'Tài liệu học phần'} • Trang {task.pageFrom}–{task.pageTo}
          </span>
          <h2 className="text-base font-bold text-hust-ink">
            Tác vụ sinh {task.requestedCount} câu hỏi trắc nghiệm
          </h2>
        </div>
        <span className={`rounded border px-2.5 py-1 text-xs font-semibold ${visual.badgeClass}`}>
          {visual.badgeText}
        </span>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between text-xs text-hust-secondary">
          <span className="flex items-center gap-1.5 font-medium text-stone-700">
            {isProcessing && <RefreshCw className="size-3.5 animate-spin text-hust-action shrink-0" />}
            {visual.currentStepText}
          </span>
          {(!isProcessing || hasRealProgress) && (
            <span className="font-mono font-semibold text-hust-ink">
              {visual.progressPercent}%
            </span>
          )}
        </div>

        {/* Thanh tiến độ */}
        <div className="h-2 w-full overflow-hidden rounded-full bg-hust-subtle">
          {isProcessing && !hasRealProgress ? (
            <div className="h-full w-full bg-hust-action/60 animate-pulse rounded-full" />
          ) : (
            <div
              style={{ width: `${visual.progressPercent}%` }}
              className={`h-full transition-all duration-300 ${
                isCompleted
                  ? 'bg-hust-success'
                  : isError
                    ? 'bg-hust-error'
                    : isCancelled
                      ? 'bg-stone-400'
                      : 'bg-hust-action'
              }`}
            />
          )}
        </div>

        {/* 3 bước quy trình: Hàng đợi -> Bóc tách & Sinh Bloom -> Chờ duyệt */}
        <div className="grid grid-cols-3 gap-2 pt-2 text-center text-[11px]">
          <div
            className={`rounded p-2 border ${
              !isCancelled
                ? 'border-hust-successborder bg-hust-successbg text-hust-success font-medium'
                : 'border-hust-subtle bg-hust-page text-hust-placeholder'
            }`}
          >
            1. Xếp hàng đợi
          </div>
          <div
            className={`rounded p-2 border ${
              isCompleted
                ? 'border-hust-successborder bg-hust-successbg text-hust-success font-medium'
                : task.status === 'processing'
                  ? 'border-hust-infoborder bg-hust-infobg text-hust-info font-medium'
                  : 'border-hust-subtle bg-hust-page text-hust-placeholder'
            }`}
          >
            2. Bóc tách & Phân rã Bloom
          </div>
          <div
            className={`rounded p-2 border ${
              isCompleted
                ? 'border-hust-successborder bg-hust-successbg text-hust-success font-medium'
                : hasRealProgress
                  ? 'border-hust-infoborder bg-hust-infobg text-hust-info font-medium'
                  : 'border-hust-subtle bg-hust-page text-hust-placeholder'
            }`}
          >
            3. Sẵn sàng duyệt ({task.generatedCount ?? 0}/{task.requestedCount})
          </div>
        </div>
      </div>

      {isError && (
        <div
          role="alert"
          className="rounded-md border border-hust-errorborder bg-hust-errorbg p-3.5 text-xs text-hust-error"
        >
          {task.failureReason ||
            'Dịch vụ sinh đề gặp lỗi trong quá trình xử lý. Bạn có thể bấm Thử lại với đúng cấu hình cũ.'}
        </div>
      )}

      {/* Hành động */}
      <div className="flex items-center justify-end gap-3 pt-2 border-t border-hust-subtle">
        {(isProcessing || isError) && onCancel && (
          <button
            type="button"
            onClick={() => void onCancel(task.id)}
            className="rounded border border-hust-subtle bg-white px-3 py-1.5 text-xs font-medium text-hust-secondary hover:bg-hust-support"
          >
            Hủy tác vụ
          </button>
        )}

        {isError && onRetry && (
          <button
            type="button"
            onClick={() => void onRetry(task.id)}
            className="rounded border border-hust-action bg-hust-action px-4 py-1.5 text-xs font-semibold text-white hover:opacity-90"
          >
            Thử lại (Retry)
          </button>
        )}

        {isCompleted && (
          <button
            type="button"
            onClick={() => onOpenReview(task.id)}
            className="rounded border border-hust-action bg-hust-action px-5 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-90"
          >
            Mở duyệt {displayCount} câu hỏi →
          </button>
        )}
      </div>
    </div>
  );
}
export default QuizGenerationProgress;
