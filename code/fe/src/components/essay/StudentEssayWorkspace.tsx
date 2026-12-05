import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { MySubmissionView, PromptAttachment } from '@/types/essay';
import { ApiError } from '@/api/client';
import { errorMessage } from '@/api/errors';
import { TutorMarkdownContent } from '@/components/tutor/TutorMarkdownContent';
import {
  ESSAY_SUBMISSION_BADGE_STYLE,
  ESSAY_SUBMISSION_STATUS_LABEL,
  countWords,
  formatDateTimeVi,
  formatFileSize,
  formatScoreDisplay,
  formatTimeHmsVi,
  validateEssayPdfFile,
} from './essayHelpers';

const MAX_TEXT_LENGTH = 50_000;
const AUTOSAVE_INTERVAL_MS = 30_000; // 30 giây (BR-03)

export interface StudentEssayWorkspaceProps {
  courseCode?: string;
  courseName?: string;
  view: MySubmissionView;
  /** Mốc thời gian hiện tại (tùy chọn cho kiểm thử tĩnh tất định). */
  nowIso?: string;
  onBackToCourse: () => void;
  onDownloadPromptAttachment?: (attachment: PromptAttachment) => Promise<void> | void;
  onDownloadSubmissionFile?: (submissionId: string, fileName: string) => Promise<void> | void;
  onSaveDraft?: (draftText: string) => Promise<{ draftSavedAt: string }>;
  onSubmitText?: (contentText: string) => Promise<void>;
  onSubmitFile?: (file: File) => Promise<void>;
  onConfirmSubmission?: (submissionId: string) => Promise<void>;
}

export const StudentEssayWorkspace: React.FC<StudentEssayWorkspaceProps> = ({
  courseCode,
  courseName,
  view,
  nowIso,
  onBackToCourse,
  onDownloadPromptAttachment,
  onDownloadSubmissionFile,
  onSaveDraft,
  onSubmitText,
  onSubmitFile,
  onConfirmSubmission,
}) => {
  const { assignment, rubric, submission, criterionScores } = view;
  const status = submission?.status ?? 'not_submitted';

  const nowMs = useMemo(
    () => (nowIso ? new Date(nowIso).getTime() : Date.now()),
    [nowIso],
  );
  const closeAtMs = useMemo(() => new Date(assignment.closeAt).getTime(), [assignment.closeAt]);
  const isPastCloseAt =
    assignment.status === 'closed' || (!Number.isNaN(closeAtMs) && nowMs >= closeAtMs);

  // Phát hiện bản nháp tự lưu mới hơn bản đã nộp (`BR-03`, `LNB.03`)
  const hasRestorableDraft = useMemo(() => {
    if (!submission?.draftText?.trim()) return false;
    if (!submission.submittedAt) return true;
    if (!submission.draftSavedAt) return false;
    return new Date(submission.draftSavedAt).getTime() > new Date(submission.submittedAt).getTime();
  }, [submission]);

  const [restoreBannerDismissed, setRestoreBannerDismissed] = useState<boolean>(false);
  const [contentText, setContentText] = useState<string>(submission?.contentText ?? '');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [inputMode, setInputMode] = useState<'text' | 'file'>(
    submission?.fileName && !submission?.contentText ? 'file' : 'text',
  );

  // Khi ở trạng thái `submitted`, sinh viên có thể bật khung nộp đè bản mới (`TD.02`)
  const [resubmitEditing, setResubmitEditing] = useState<boolean>(false);

  const [lastDraftSavedAt, setLastDraftSavedAt] = useState<string | null>(
    submission?.draftSavedAt ?? null,
  );
  const [draftWarning, setDraftWarning] = useState<string | null>(null);
  const lastSavedTextRef = useRef<string>(submission?.contentText ?? '');

  const [fileError, setFileError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Hộp thoại xác nhận ghi đè (`LNB.06`) & Hộp thoại xác nhận khóa bài (`LNB.08`)
  const [confirmOverwriteOpen, setConfirmOverwriteOpen] = useState<boolean>(false);
  const [confirmLockOpen, setConfirmLockOpen] = useState<boolean>(false);

  useEffect(() => {
    if (submission?.contentText !== undefined && submission?.contentText !== null) {
      setContentText(submission.contentText);
      lastSavedTextRef.current = submission.contentText;
    }
  }, [submission?.contentText, submission?.version]);

  // Chu kỳ tự lưu nháp 30 giây (`FC.CBTL.LNB.04`, `BR-03`)
  const canEditWork =
    !isPastCloseAt &&
    (status === 'not_submitted' || (status === 'submitted' && resubmitEditing));

  useEffect(() => {
    if (!canEditWork || inputMode !== 'text' || !onSaveDraft) return;
    const timer = setInterval(async () => {
      const current = contentText;
      if (!current.trim() || current === lastSavedTextRef.current) return;
      try {
        const res = await onSaveDraft(current);
        lastSavedTextRef.current = current;
        setLastDraftSavedAt(res.draftSavedAt);
        setDraftWarning(null);
      } catch {
        // BR-03: Hỏng mạng thì giữ nguyên nội dung trên màn hình và hiện cảnh báo nhẹ.
        setDraftWarning(
          'Chưa lưu được bản nháp tự động do gián đoạn kết nối mạng — nội dung đang gõ trên màn hình vẫn được giữ nguyên.',
        );
      }
    }, AUTOSAVE_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [canEditWork, inputMode, contentText, onSaveDraft]);

  const handleRestoreDraft = () => {
    if (submission?.draftText) {
      setContentText(submission.draftText);
      setInputMode('text');
    }
    setRestoreBannerDismissed(true);
  };

  const handleFilePick = (file: File | null) => {
    setSubmitError(null);
    if (!file) {
      setSelectedFile(null);
      setFileError(null);
      return;
    }
    const err = validateEssayPdfFile(file);
    if (err) {
      setSelectedFile(null);
      setFileError(err);
      return;
    }
    setFileError(null);
    setSelectedFile(file);
  };

  const validateBeforeSubmit = (): boolean => {
    setSubmitError(null);
    if (inputMode === 'file') {
      if (!selectedFile) {
        setSubmitError(
          'Vui lòng nhập nội dung bài làm (tối đa 50.000 ký tự) hoặc tải lên tệp đính kèm hợp lệ trước khi nộp bài.',
        );
        return false;
      }
      const err = validateEssayPdfFile(selectedFile);
      if (err) {
        setFileError(err);
        return false;
      }
      return true;
    }

    const trimmed = contentText.trim();
    if (!trimmed || contentText.length > MAX_TEXT_LENGTH) {
      setSubmitError(
        'Vui lòng nhập nội dung bài làm (tối đa 50.000 ký tự) hoặc tải lên tệp đính kèm hợp lệ trước khi nộp bài.',
      );
      return false;
    }
    return true;
  };

  const executeSubmitStepOne = async () => {
    setConfirmOverwriteOpen(false);
    setSubmitError(null);
    setSuccessNotice(null);
    setSubmitting(true);
    try {
      if (inputMode === 'file' && selectedFile) {
        await onSubmitFile?.(selectedFile);
        setSelectedFile(null);
      } else {
        await onSubmitText?.(contentText);
        lastSavedTextRef.current = contentText;
      }
      setResubmitEditing(false);
      setSuccessNotice(
        'Đã lưu bài nộp. Bạn có thể kiểm tra lại và bấm "Xác nhận nộp để chấm" để khóa bài chính thức.',
      );
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'E-EG-04') {
          setFileError(errorMessage('E-EG-04'));
        } else if (err.code === 'E-EG-03') {
          setSubmitError(
            errorMessage('E-EG-03').replace('{Giờ_đóng}', formatDateTimeVi(assignment.closeAt)),
          );
        } else if (err.code === 'E-EG-02') {
          setSubmitError(errorMessage('E-EG-02'));
        } else {
          setSubmitError(err.message || errorMessage(err.code));
        }
      } else {
        setSubmitError(err instanceof Error ? err.message : errorMessage('E-SYS-500'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handlePrimarySubmitClick = () => {
    if (!validateBeforeSubmit()) return;
    if (status === 'submitted') {
      // TD.02 / LNB.06: Đã có bản nộp trước đó -> bật hộp thoại cảnh báo ghi đè
      setConfirmOverwriteOpen(true);
      return;
    }
    void executeSubmitStepOne();
  };

  const executeConfirmLock = async () => {
    if (!submission) return;
    setConfirmLockOpen(false);
    setSubmitError(null);
    setSubmitting(true);
    try {
      await onConfirmSubmission?.(submission.id);
      setSuccessNotice('Đã nộp bài thành công.');
    } catch (err) {
      if (err instanceof ApiError) {
        setSubmitError(
          err.code === 'E-EG-03'
            ? errorMessage('E-EG-03').replace('{Giờ_đóng}', formatDateTimeVi(assignment.closeAt))
            : errorMessage(err.code),
        );
      } else {
        setSubmitError(err instanceof Error ? err.message : errorMessage('E-SYS-500'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Xác định đúng MỘT nhánh trạng thái loại trừ nhau (Mục 4 của brief)
  type ActiveScreenBranch =
    | 'published_result'
    | 'locked_grading'
    | 'closed_unsubmitted'
    | 'submitted_editable'
    | 'editing_first_time';

  const activeBranch: ActiveScreenBranch = useMemo(() => {
    if (status === 'published' || status === 'republished') {
      return 'published_result';
    }
    if (
      status === 'grading' ||
      status === 'pending_review' ||
      status === 'approved' ||
      status === 'grading_error' ||
      status === 'regrading'
    ) {
      return 'locked_grading';
    }
    if (status === 'no_submission' || (status === 'not_submitted' && isPastCloseAt)) {
      return 'closed_unsubmitted';
    }
    if (status === 'submitted' && isPastCloseAt) {
      return 'locked_grading';
    }
    if (status === 'submitted') {
      return 'submitted_editable';
    }
    return 'editing_first_time';
  }, [status, isPastCloseAt]);

  const effectiveDisplayStatus =
    status === 'not_submitted' && isPastCloseAt ? 'no_submission' : status;

  const renderEditorBlock = (isResubmit: boolean) => (
    <div className="rounded-lg border border-hust-subtle bg-white p-5 sm:p-6 shadow-sm">
      {/* Banner khôi phục bản nháp tự lưu (`FC.CBTL.LNB.03`) */}
      {hasRestorableDraft && !restoreBannerDismissed && (
        <div
          role="status"
          className="mb-4 flex flex-col justify-between gap-3 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 sm:flex-row sm:items-center"
        >
          <span>
            Phát hiện bản nháp tự lưu lúc{' '}
            <strong>{formatTimeHmsVi(submission?.draftSavedAt)}</strong>. Bấm &lsquo;Khôi phục&rsquo; để nạp lại nội dung.
          </span>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleRestoreDraft}
              className="rounded bg-amber-900 px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
            >
              Khôi phục
            </button>
            <button
              type="button"
              onClick={() => setRestoreBannerDismissed(true)}
              className="rounded border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100"
            >
              Bỏ qua
            </button>
          </div>
        </div>
      )}

      {/* Chọn phương thức làm bài: Soạn văn bản trực tiếp hoặc Tải tệp PDF */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-hust-subtle pb-3">
        <div
          role="group"
          aria-label="Phương thức nộp bài"
          className="flex gap-1 rounded-md border border-hust-subtle bg-hust-page p-1"
        >
          <button
            type="button"
            aria-pressed={inputMode === 'text'}
            onClick={() => {
              setInputMode('text');
              setSubmitError(null);
            }}
            className={`rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
              inputMode === 'text'
                ? 'bg-hust-action text-white'
                : 'text-hust-secondary hover:text-hust-ink'
            }`}
          >
            Soạn bài trực tiếp
          </button>
          <button
            type="button"
            aria-pressed={inputMode === 'file'}
            onClick={() => {
              setInputMode('file');
              setSubmitError(null);
            }}
            className={`rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
              inputMode === 'file'
                ? 'bg-hust-action text-white'
                : 'text-hust-secondary hover:text-hust-ink'
            }`}
          >
            Tải tệp PDF số hóa
          </button>
        </div>

        {inputMode === 'text' && lastDraftSavedAt && (
          <span className="text-[11px] font-medium text-hust-success">
            ● Đã tự động lưu nháp lúc {formatTimeHmsVi(lastDraftSavedAt)}
          </span>
        )}
      </div>

      {draftWarning && (
        <div
          role="status"
          className="mb-3 rounded-md border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs text-amber-900"
        >
          {draftWarning}
        </div>
      )}

      {inputMode === 'text' ? (
        /* FC.CBTL.LNB.04 — Khung soạn thảo trực tiếp */
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="student-essay-editor" className="font-semibold text-hust-ink">
              Nội dung bài làm tự luận (Hỗ trợ Markdown & công thức)
            </label>
            <span className="text-hust-secondary">
              <strong>{countWords(contentText)}</strong> từ •{' '}
              <span className={contentText.length > MAX_TEXT_LENGTH ? 'font-bold text-hust-error' : ''}>
                {contentText.length.toLocaleString('vi-VN')}/{MAX_TEXT_LENGTH.toLocaleString('vi-VN')} ký tự
              </span>
            </span>
          </div>
          <textarea
            id="student-essay-editor"
            rows={11}
            maxLength={MAX_TEXT_LENGTH}
            placeholder="Nhập bài làm tự luận trực tiếp tại đây. Hệ thống tự động lưu nháp mỗi 30 giây..."
            value={contentText}
            onChange={(e) => {
              setContentText(e.target.value);
              if (submitError) setSubmitError(null);
            }}
            className="w-full rounded-md border border-hust-line bg-white p-3.5 text-sm leading-relaxed text-hust-ink outline-none focus:border-hust-action"
          />
        </div>
      ) : (
        /* FC.CBTL.LNB.05 — Vùng kéo thả / chọn tệp PDF */
        <div className="flex flex-col gap-2.5">
          <label className="text-xs font-semibold text-hust-ink">
            Đính kèm tệp PDF văn bản số hóa (Tối đa 20 MB)
          </label>
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files?.[0] ?? null;
              handleFilePick(f);
            }}
            className={`flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-6 text-center transition-colors ${
              fileError
                ? 'border-hust-error bg-hust-errorbg/30'
                : 'border-hust-line bg-hust-page hover:border-hust-secondary'
            }`}
          >
            <p className="text-xs font-semibold text-hust-ink">
              {selectedFile
                ? `Đã chọn: ${selectedFile.name} (${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB)`
                : 'Kéo thả tệp .pdf vào đây hoặc bấm nút bên dưới để chọn tệp'}
            </p>
            <p className="text-[11px] text-hust-secondary">
              Chỉ chấp nhận định dạng .pdf văn bản số hóa, dung lượng lớn hơn 0 KB và không vượt quá 20 MB.
            </p>
            <label className="mt-1 inline-flex cursor-pointer items-center rounded-md border border-hust-subtle bg-white px-3.5 py-1.5 text-xs font-semibold text-hust-ink hover:bg-hust-support">
              Chọn tệp PDF từ máy tính
              <input
                type="file"
                accept=".pdf,application/pdf"
                className="sr-only"
                onChange={(e) => handleFilePick(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>

          {/* Lỗi E-EG-04 đặt ngay cạnh vùng tải tệp (Mục 2.4 của brief) */}
          {fileError && (
            <div
              role="alert"
              className="rounded-md border border-hust-errorborder bg-hust-errorbg px-3.5 py-2.5 text-xs font-medium text-hust-error"
            >
              {fileError}
            </div>
          )}
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="mt-3 rounded-md border border-hust-errorborder bg-hust-errorbg px-3.5 py-2.5 text-xs font-medium text-hust-error"
        >
          {submitError}
        </div>
      )}

      {/* Chân khung nộp bài (`FC.CBTL.LNB.07`) */}
      <div className="mt-5 flex flex-col justify-between gap-3 border-t border-hust-subtle pt-4 sm:flex-row sm:items-center">
        <p className="text-xs text-hust-secondary">
          Bước 1 lưu bản nộp tạm thời (được phép nộp đè trước Hạn đóng). Bước 2 khóa bài chính thức để AI chấm.
        </p>
        <div className="flex shrink-0 items-center justify-end gap-2.5">
          {isResubmit && (
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                setResubmitEditing(false);
                setFileError(null);
                setSubmitError(null);
              }}
              className="h-9 rounded-md border border-hust-subtle bg-white px-3.5 text-xs font-medium text-hust-secondary hover:bg-hust-support"
            >
              Hủy sửa
            </button>
          )}
          <button
            type="button"
            disabled={submitting}
            onClick={handlePrimarySubmitClick}
            className="h-9 rounded-md bg-hust-action px-4 text-xs font-semibold text-white shadow-sm hover:opacity-90 disabled:opacity-40 transition-opacity"
          >
            {submitting ? 'Đang gửi…' : isResubmit ? 'Nộp lại bài' : 'Nộp bài làm'}
          </button>
        </div>
      </div>
    </div>
  );

  const renderSubmittedWorkPreview = () => {
    if (!submission) return null;
    return (
      <div className="rounded-lg border border-hust-subtle bg-white p-5 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-hust-subtle pb-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wide text-hust-secondary">
            Bài làm đã ghi nhận của bạn (Phiên bản #{submission.version})
          </h3>
          {submission.submittedAt && (
            <span className="text-xs text-hust-secondary">
              Thời điểm nộp: <strong className="text-hust-ink">{formatDateTimeVi(submission.submittedAt)}</strong>
            </span>
          )}
        </div>
        {submission.fileName && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-md border border-hust-subtle bg-hust-page px-3.5 py-2.5 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span aria-hidden="true">📄</span>
              <span className="font-semibold text-hust-ink">Tệp PDF đã nộp:</span>
              <span className="truncate font-mono text-hust-secondary">
                {submission.fileName}
              </span>
            </div>
            {submission.fileType === 'pdf' && onDownloadSubmissionFile && (
              <button
                type="button"
                onClick={() =>
                  void onDownloadSubmissionFile(submission.id, submission.fileName!)
                }
                className="shrink-0 rounded-md border border-hust-line bg-white px-3 py-1.5 text-xs font-semibold text-hust-ink hover:bg-hust-support transition-colors"
              >
                Tải tệp bài nộp
              </button>
            )}
          </div>
        )}
        {submission.contentText ? (
          <div className="rounded-md border border-hust-subtle bg-hust-page p-4 text-sm leading-relaxed text-hust-ink">
            <TutorMarkdownContent text={submission.contentText} />
          </div>
        ) : !submission.fileName ? (
          <p className="text-xs italic text-hust-placeholder">Không có nội dung hiển thị.</p>
        ) : null}
      </div>
    );
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-hust-page font-sans">
      {/* Topbar đáp ứng di động */}
      <header className="flex min-h-14 w-full shrink-0 flex-wrap items-center justify-between gap-2 border-b border-hust-subtle bg-white px-4 py-2 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBackToCourse}
            className="flex h-8 shrink-0 items-center rounded-md border border-hust-subtle bg-white px-3 text-xs font-medium text-hust-ink hover:bg-hust-support transition-colors"
          >
            ← Quay lại môn học
          </button>
          <div className="hidden h-4 w-px bg-hust-subtle sm:block" />
          <span className="truncate text-xs text-hust-secondary">
            {courseCode ? `${courseCode}${courseName ? ` · ${courseName}` : ''} / ` : ''}
            <strong className="font-semibold text-hust-ink">{assignment.title}</strong>
          </span>
        </div>

        {/* FC.CBTL.LNB.02 — Huy hiệu 10 trạng thái chuẩn + nhãn Nộp trễ */}
        <div className="flex items-center gap-2 shrink-0">
          {submission?.isLate && (
            <span className="rounded border border-amber-300 bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
              Nộp trễ
            </span>
          )}
          <span
            className={`rounded border px-2.5 py-1 text-[11px] font-semibold ${
              ESSAY_SUBMISSION_BADGE_STYLE[effectiveDisplayStatus]
            }`}
          >
            {ESSAY_SUBMISSION_STATUS_LABEL[effectiveDisplayStatus]}
          </span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[960px] flex-col gap-5 px-4 py-6 sm:px-6">
        {successNotice && (
          <div
            role="status"
            className="rounded-md border border-hust-successborder bg-hust-successbg px-4 py-3 text-xs font-semibold text-hust-success"
          >
            {successNotice}
          </div>
        )}

        {/* FC.CBTL.LNB.01 — Thẻ thông tin đề bài & Barem công khai (ẩn hoàn toàn modelAnswer) */}
        <section className="rounded-lg border border-hust-subtle bg-white p-5 sm:p-6 shadow-sm">
          <div className="flex flex-col justify-between gap-3 border-b border-hust-subtle pb-4 sm:flex-row sm:items-start">
            <div className="min-w-0 flex-1">
              <h1 className="text-base sm:text-lg font-bold text-hust-ink">{assignment.title}</h1>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-hust-secondary">
                <span>
                  Hạn nộp:{' '}
                  <strong className="text-hust-ink">{formatDateTimeVi(assignment.dueAt)}</strong>
                </span>
                <span>
                  Hạn đóng cổng:{' '}
                  <strong className="text-hust-ink">{formatDateTimeVi(assignment.closeAt)}</strong>
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 text-sm leading-relaxed text-hust-ink">
            <TutorMarkdownContent text={assignment.prompt} />
          </div>

          {assignment.promptAttachment && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-hust-subtle bg-hust-page px-4 py-2.5 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span aria-hidden="true">📎</span>
                <span className="truncate font-semibold text-hust-ink">
                  {assignment.promptAttachment.fileName}
                </span>
                <span className="shrink-0 text-hust-secondary">
                  ({formatFileSize(assignment.promptAttachment.sizeBytes)})
                </span>
              </div>
              <button
                type="button"
                onClick={() => void onDownloadPromptAttachment?.(assignment.promptAttachment!)}
                className="shrink-0 rounded-md border border-hust-line bg-white px-3 py-1.5 text-xs font-semibold text-hust-ink hover:bg-hust-support transition-colors"
              >
                Tải tệp đề bài
              </button>
            </div>
          )}

          {/* Bảng tiêu chí barem công khai */}
          {rubric.criteria.length > 0 && (
            <div className="mt-5 rounded-lg border border-hust-subtle bg-hust-page p-4">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-1">
                <span className="text-xs font-bold uppercase tracking-wide text-hust-secondary">
                  Barem tiêu chí chấm điểm công khai (Tổng {formatScoreDisplay(rubric.totalScore)} / 10.0 đ)
                </span>
                <span className="text-[11px] text-hust-placeholder">
                  Bám sát từng tiêu chí khi trình bày bài tự luận
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {rubric.criteria.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-md border border-hust-subtle bg-white p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2 font-bold text-hust-ink">
                      <span className="font-mono">{c.code}</span>
                      <span className="shrink-0 text-hust-action">
                        {formatScoreDisplay(c.maxScore)} đ
                      </span>
                    </div>
                    <p className="mt-1 leading-5 text-hust-secondary">{c.description}</p>
                    {c.outcomeCode && (
                      <span className="mt-1.5 inline-block rounded border border-stone-200 bg-stone-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-stone-700">
                        {c.outcomeCode}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* 5 NHÁNH TRẠNG THÁI LOẠI TRỪ NHAU (Mục 4 của brief) */}
        {activeBranch === 'published_result' && submission && (
          <section className="flex flex-col gap-5">
            {/* Kết quả điểm chính thức ngay trên SCR-EG-02 (Mục 3.4) */}
            <div className="rounded-lg border border-hust-subtle bg-white p-5 sm:p-6 shadow-sm">
              <div className="flex flex-col justify-between gap-4 border-b border-hust-subtle pb-4 sm:flex-row sm:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded border px-2 py-0.5 text-[11px] font-bold ${
                        submission.changedAfterPublish
                          ? 'border-red-300 bg-red-50 text-red-800'
                          : 'border-hust-successborder bg-hust-successbg text-hust-success'
                      }`}
                    >
                      {ESSAY_SUBMISSION_STATUS_LABEL[submission.status]}
                    </span>
                    {submission.changedAfterPublish && (
                      <span className="rounded border border-red-300 bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700">
                        ● Điểm đã được điều chỉnh sau công bố
                      </span>
                    )}
                  </div>
                  <h2 className="mt-2 text-base font-bold text-hust-ink">
                    Kết quả chấm điểm & Nhận xét theo từng tiêu chí
                  </h2>
                  {submission.publishedAt && (
                    <p className="mt-0.5 text-xs text-hust-secondary">
                      Thời điểm công bố: {formatDateTimeVi(submission.publishedAt)}
                    </p>
                  )}
                </div>

                {/* Điểm tổng — bôi đỏ nếu sửa sau công bố (`BR-11`) */}
                <div
                  className={`rounded-lg border px-5 py-3 text-right ${
                    submission.changedAfterPublish
                      ? 'border-red-400 bg-red-50 text-red-700'
                      : 'border-hust-subtle bg-hust-page text-hust-ink'
                  }`}
                >
                  <div className="text-[11px] font-semibold uppercase tracking-wide opacity-80">
                    Điểm chính thức
                  </div>
                  <div
                    className={`mt-0.5 font-mono text-2xl font-bold ${
                      submission.changedAfterPublish ? 'text-red-700' : 'text-hust-ink'
                    }`}
                  >
                    {formatScoreDisplay(submission.finalTotalScore)}
                    <span className="ml-1 text-sm font-normal opacity-75">/ 10.0</span>
                  </div>
                </div>
              </div>

              {/* Bảng phân rã từng tiêu chí — chừa cấu trúc sạch để thêm cột bằng chứng XPK về sau */}
              <div className="mt-4 overflow-x-auto rounded-lg border border-hust-subtle">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-hust-subtle bg-hust-page font-semibold text-hust-secondary">
                      <th scope="col" className="w-[90px] px-3.5 py-2.5">
                        Tiêu chí
                      </th>
                      <th scope="col" className="min-w-[240px] px-3.5 py-2.5">
                        Yêu cầu tiêu chí barem
                      </th>
                      <th scope="col" className="w-[130px] px-3.5 py-2.5 text-right">
                        Điểm đạt
                      </th>
                      <th scope="col" className="min-w-[240px] px-3.5 py-2.5">
                        Nhận xét của Giảng viên
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hust-subtle">
                    {(criterionScores ?? []).map((cs) => (
                      <tr key={cs.criterionId} className="bg-white align-top">
                        <td className="px-3.5 py-3 font-mono font-bold text-hust-ink">
                          {cs.code}
                        </td>
                        <td className="px-3.5 py-3 leading-5 text-hust-ink">{cs.description}</td>
                        <td
                          className={`px-3.5 py-3 text-right font-mono font-bold ${
                            cs.changedAfterPublish ? 'text-red-700' : 'text-hust-ink'
                          }`}
                        >
                          <span>
                            {formatScoreDisplay(cs.finalScore)} / {formatScoreDisplay(cs.maxScore)} đ
                          </span>
                          {cs.changedAfterPublish && (
                            <span className="ml-1.5 inline-block rounded border border-red-300 bg-red-50 px-1.5 py-0.5 font-sans text-[10px] font-semibold text-red-700">
                              Đã sửa
                            </span>
                          )}
                        </td>
                        <td className="px-3.5 py-3 leading-5 text-hust-secondary">
                          {cs.lecturerFeedback?.trim() ? (
                            cs.lecturerFeedback
                          ) : (
                            <span className="italic text-hust-placeholder">Không có nhận xét riêng.</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {renderSubmittedWorkPreview()}
          </section>
        )}

        {activeBranch === 'locked_grading' && (
          <section className="flex flex-col gap-5">
            {/* Thay khối nút nộp bằng trạng thái đang chấm / đã khóa (`E-EG-02`, Mục 2.4) */}
            <div
              role="status"
              className="rounded-lg border border-sky-200 bg-sky-50 p-5 sm:p-6 shadow-sm"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded border border-sky-300 bg-white px-2.5 py-0.5 text-xs font-bold text-sky-900">
                  {ESSAY_SUBMISSION_STATUS_LABEL[status]}
                </span>
                {submission?.lockedAt && (
                  <span className="text-xs text-sky-800">
                    • Đã khóa lúc {formatDateTimeVi(submission.lockedAt)}
                  </span>
                )}
              </div>
              <p className="mt-2.5 text-sm font-semibold text-sky-950">
                {errorMessage('E-EG-02')}
              </p>
              <p className="mt-1 text-xs leading-5 text-sky-900/80">
                Kết quả điểm số và nhận xét chi tiết sẽ hiển thị tại đây ngay sau khi Giảng viên phê duyệt và công bố điểm cho lớp (`BR-05`).
              </p>
            </div>

            {renderSubmittedWorkPreview()}
          </section>
        )}

        {activeBranch === 'closed_unsubmitted' && (
          /* Thay cả khối nút nộp bằng trạng thái đã đóng cổng (`E-EG-03`, Mục 2.4) */
          <section
            role="alert"
            className="rounded-lg border border-hust-errorborder bg-hust-errorbg p-6 shadow-sm"
          >
            <span className="inline-block rounded border border-red-300 bg-white px-2.5 py-0.5 text-xs font-bold text-hust-error">
              {ESSAY_SUBMISSION_STATUS_LABEL.no_submission}
            </span>
            <p className="mt-2.5 text-sm font-semibold text-hust-error">
              {errorMessage('E-EG-03').replace('{Giờ_đóng}', formatDateTimeVi(assignment.closeAt))}
            </p>
          </section>
        )}

        {activeBranch === 'submitted_editable' && submission && (
          <section className="flex flex-col gap-5">
            {/* Khối điều khiển bước 2: Xác nhận khóa bài để chấm hoặc Nộp đè bản mới */}
            <div className="rounded-lg border border-hust-infoborder bg-hust-infobg p-5 shadow-sm">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded border border-sky-300 bg-white px-2 py-0.5 text-xs font-bold text-hust-info">
                      {ESSAY_SUBMISSION_STATUS_LABEL.submitted}
                    </span>
                    {submission.isLate && (
                      <span className="rounded border border-amber-300 bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">
                        Nộp trễ
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-xs leading-5 text-hust-ink">
                    Bài làm đã được lưu ở bước 1. Bạn vẫn có thể nộp đè bản mới trước hạn đóng, hoặc bấm{' '}
                    <strong>Xác nhận nộp để chấm</strong> để khóa bài và chuyển vào hàng đợi chấm điểm ngay.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setResubmitEditing((v) => !v)}
                    className="h-9 rounded-md border border-hust-line bg-white px-3.5 text-xs font-semibold text-hust-ink hover:bg-hust-support transition-colors"
                  >
                    {resubmitEditing ? 'Đóng khung nộp lại' : 'Nộp lại bài'}
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setConfirmLockOpen(true)}
                    className="h-9 rounded-md bg-hust-action px-4 text-xs font-semibold text-white shadow-sm hover:opacity-90 disabled:opacity-40 transition-opacity"
                  >
                    Xác nhận nộp để chấm →
                  </button>
                </div>
              </div>
              {submitError && !resubmitEditing && (
                <p role="alert" className="mt-3 text-xs font-medium text-hust-error">
                  {submitError}
                </p>
              )}
            </div>

            {resubmitEditing ? renderEditorBlock(true) : renderSubmittedWorkPreview()}
          </section>
        )}

        {activeBranch === 'editing_first_time' && renderEditorBlock(false)}
      </main>

      {/* FC.CBTL.LNB.06 — Hộp thoại cảnh báo ghi đè bài nộp cũ */}
      {confirmOverwriteOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="flex w-full max-w-[440px] flex-col gap-3 rounded-lg border border-hust-subtle bg-white p-6 shadow-xl">
            <h3 className="text-sm font-bold text-hust-ink">Xác nhận ghi đè bài đã nộp?</h3>
            <p className="text-xs leading-5 text-hust-secondary">
              Bản nộp mới sẽ ghi đè hoàn toàn bài làm đã nộp trước đó. Bạn có chắc chắn muốn tiếp tục?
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
                onClick={() => void executeSubmitStepOne()}
                className="rounded-md bg-hust-action px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
              >
                Đồng ý ghi đè
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FC.CBTL.LNB.08 — Hộp thoại xác nhận khóa bài để chấm */}
      {confirmLockOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="flex w-full max-w-[440px] flex-col gap-3 rounded-lg border border-hust-subtle bg-white p-6 shadow-xl">
            <h3 className="text-sm font-bold text-hust-ink">Xác nhận nộp để chấm điểm?</h3>
            <p className="text-xs leading-5 text-hust-secondary">
              Sau khi xác nhận nộp để chấm, bài làm sẽ bị khóa vĩnh viễn và không thể nộp lại. Bạn có chắc chắn?
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmLockOpen(false)}
                className="rounded-md border border-hust-subtle bg-white px-3.5 py-2 text-xs font-medium text-hust-secondary hover:bg-hust-support"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => void executeConfirmLock()}
                className="rounded-md bg-hust-action px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
              >
                Đồng ý khóa bài
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentEssayWorkspace;
