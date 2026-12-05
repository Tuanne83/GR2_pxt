import React, { useMemo } from 'react';
import type { SubmissionListItem } from '@/types/essay';
import {
  ESSAY_SUBMISSION_BADGE_STYLE,
  ESSAY_SUBMISSION_STATUS_LABEL,
} from './essayHelpers';

export interface PublishScoresModalProps {
  open: boolean;
  assignmentTitle: string;
  submissions: SubmissionListItem[];
  publishing?: boolean;
  error?: string | null;
  onConfirmPublish: () => void;
  onClose: () => void;
}

/**
 * Hộp thoại xác nhận phê duyệt hàng loạt và công bố điểm (`SCR-EG-03-M1` — `FC.CBTL.CBD`).
 *
 * Phạm vi S6 (Mục 3.2 của brief): KHÔNG vẽ biểu đồ phổ điểm và KHÔNG tính Min/Max/Avg.
 * Hộp thoại hiển thị rõ số bài hợp lệ sẽ được công bố, danh sách các bài bị tự động
 * giữ lại do đang *Chấm lỗi* / *Đang chấm* (`BR-08`), và nút xác nhận công bố.
 */
export const PublishScoresModal: React.FC<PublishScoresModalProps> = ({
  open,
  assignmentTitle,
  submissions,
  publishing = false,
  error = null,
  onConfirmPublish,
  onClose,
}) => {
  const { publishableCount, heldBackItems, alreadyPublishedCount } = useMemo(() => {
    const publishable = submissions.filter(
      (s) => s.status === 'pending_review' || s.status === 'approved',
    );
    const heldBack = submissions.filter(
      (s) => s.status === 'grading_error' || s.status === 'grading',
    );
    const alreadyPub = submissions.filter(
      (s) => s.status === 'published' || s.status === 'republished',
    );
    return {
      publishableCount: publishable.length,
      heldBackItems: heldBack,
      alreadyPublishedCount: alreadyPub.length,
    };
  }, [submissions]);

  if (!open) return null;

  const heldBackCount = heldBackItems.length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="publish-scores-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 font-sans"
    >
      <div className="flex w-full max-w-[520px] flex-col gap-4 rounded-lg border border-hust-subtle bg-white p-6 shadow-xl">
        <div>
          <h3 id="publish-scores-modal-title" className="text-base font-bold text-hust-ink">
            Duyệt tất cả & Công bố điểm cho lớp
          </h3>
          <p className="mt-1 text-xs leading-5 text-hust-secondary">
            Bài tập: <strong className="text-hust-ink">{assignmentTitle}</strong>
          </p>
        </div>

        {publishableCount === 0 ? (
          /* FC.CBTL.CBD.NL.01 — Chưa có bài hợp lệ nào để công bố */
          <div
            role="status"
            className="rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-950"
          >
            Hiện chưa có bài nộp nào ở trạng thái <strong>Chờ giảng viên duyệt</strong> hoặc{' '}
            <strong>Đã duyệt</strong> sẵn sàng để công bố mới
            {alreadyPublishedCount > 0 ? ` (${alreadyPublishedCount} bài đã được công bố trước đó)` : ''}.
            Vui lòng chờ tiến trình chấm tự động hoàn tất hoặc xử lý các bài đang bị{' '}
            <strong>Chấm lỗi</strong>.
          </div>
        ) : (
          <div className="rounded-md border border-hust-successborder bg-hust-successbg px-4 py-3 text-xs leading-5 text-hust-ink">
            Hệ thống sẽ chốt điểm chính thức (bao gồm các bài đang{' '}
            <strong>Chờ giảng viên duyệt</strong> và <strong>Đã duyệt</strong>) và công bố cho{' '}
            <strong className="font-bold text-hust-success">
              {publishableCount} sinh viên
            </strong>{' '}
            trong lớp học phần.
          </div>
        )}

        {/* FC.CBTL.CBD.03 — Tách riêng các bài Chấm lỗi / Đang chấm để giữ lại xử lý sau (`BR-08`) */}
        {heldBackCount > 0 && (
          <div className="flex flex-col gap-2.5 rounded-md border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
            <p className="font-medium leading-5">
              Có <strong>{heldBackCount} bài</strong> ở trạng thái &lsquo;Chấm lỗi&rsquo; / &lsquo;Đang chấm&rsquo; sẽ được tự động giữ lại để xử lý sau; hệ thống chỉ công bố{' '}
              <strong>{publishableCount} bài</strong> hợp lệ.
            </p>
            <ul className="max-h-36 divide-y divide-amber-200/80 overflow-y-auto rounded border border-amber-200 bg-white px-3 py-1">
              {heldBackItems.map((item) => (
                <li
                  key={item.submissionId ?? item.studentId}
                  className="flex items-center justify-between gap-2 py-1.5"
                >
                  <span className="truncate font-medium text-hust-ink">
                    <span className="font-mono text-[11px] text-hust-secondary">
                      {item.studentCode}
                    </span>{' '}
                    — {item.studentName}
                  </span>
                  <span
                    className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                      ESSAY_SUBMISSION_BADGE_STYLE[item.status]
                    }`}
                  >
                    {ESSAY_SUBMISSION_STATUS_LABEL[item.status]}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-md border border-hust-errorborder bg-hust-errorbg px-3.5 py-2.5 text-xs font-medium text-hust-error"
          >
            {error}
          </div>
        )}

        {/* FC.CBTL.CBD.05 & CBD.06 */}
        <div className="flex items-center justify-end gap-2.5 border-t border-hust-subtle pt-4">
          <button
            type="button"
            disabled={publishing}
            onClick={onClose}
            className="h-9 rounded-md border border-hust-subtle bg-white px-4 text-xs font-medium text-hust-secondary hover:bg-hust-support disabled:opacity-40"
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            disabled={publishing || publishableCount === 0}
            onClick={onConfirmPublish}
            className="h-9 rounded-md bg-hust-action px-4 text-xs font-semibold text-white shadow-sm hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity"
          >
            {publishing
              ? 'Đang công bố…'
              : `Công bố các bài hợp lệ (${publishableCount} bài)`}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PublishScoresModal;
