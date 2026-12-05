import React, { useEffect, useMemo, useState } from 'react';
import type {
  CriterionScoreInput,
  EssayAssignment,
  PromptAttachment,
  SubmissionDetail,
  SubmissionListItem,
} from '@/types/essay';
import { errorMessage } from '@/api/errors';
import { TutorMarkdownContent } from '@/components/tutor/TutorMarkdownContent';
import {
  ESSAY_SUBMISSION_BADGE_STYLE,
  ESSAY_SUBMISSION_STATUS_LABEL,
  formatDateTimeVi,
  formatFileSize,
  formatScoreDisplay,
  normalizeOneDecimalString,
  scoreToCents,
} from './essayHelpers';

export interface EssayGradingWorkspaceProps {
  courseCode?: string;
  courseName?: string;
  assignment: EssayAssignment;
  submissions: SubmissionListItem[];
  totalStudents: number;
  activeSubmissionId: string | null;
  detail: SubmissionDetail | null;
  loadingDetail?: boolean;
  /** Cho phép truyền trạng thái rớt mạng từ ngoài để kiểm thử tĩnh (`KGC.12`, `NL.02`). */
  isOffline?: boolean;
  notice?: string | null;
  onBackToCourse: () => void;
  onSelectSubmission: (submissionId: string) => void;
  onSaveDraftScores?: (
    submissionId: string,
    scores: CriterionScoreInput[],
  ) => Promise<void> | void;
  onApproveSubmission?: (
    submissionId: string,
    scores: CriterionScoreInput[],
  ) => Promise<void> | void;
  onSavePublishedAdjustment?: (
    submissionId: string,
    scores: CriterionScoreInput[],
    reason: string,
  ) => Promise<void> | void;
  onRegradeAi?: (submissionId: string) => Promise<void> | void;
  onDownloadPromptAttachment?: (attachment: PromptAttachment) => Promise<void> | void;
  onDownloadSubmissionFile?: (submissionId: string, fileName: string) => Promise<void> | void;
  onOpenPublishModal: () => void;
}

interface EditableScoreState {
  criterionId: string;
  finalScore: string;
  lecturerFeedback: string;
}

export const EssayGradingWorkspace: React.FC<EssayGradingWorkspaceProps> = ({
  courseCode,
  courseName,
  assignment,
  submissions,
  totalStudents,
  activeSubmissionId,
  detail,
  loadingDetail = false,
  isOffline: propOffline,
  notice = null,
  onBackToCourse,
  onSelectSubmission,
  onSaveDraftScores,
  onApproveSubmission,
  onSavePublishedAdjustment,
  onRegradeAi,
  onDownloadPromptAttachment,
  onDownloadSubmissionFile,
  onOpenPublishModal,
}) => {
  const [browserOffline, setBrowserOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine === false : false,
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const goOffline = () => setBrowserOffline(true);
    const goOnline = () => setBrowserOffline(false);
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
    };
  }, []);

  const isOffline = propOffline ?? browserOffline;

  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [showPromptBar, setShowPromptBar] = useState<boolean>(false);
  const [editMap, setEditMap] = useState<Record<string, EditableScoreState>>({});
  const [adjustReason, setAdjustReason] = useState<string>('');
  const [isDirty, setIsDirty] = useState<boolean>(false);

  const [criterionErrors, setCriterionErrors] = useState<Record<string, string>>({});
  const [actionError, setActionError] = useState<string | null>(null);
  const [localSuccess, setLocalSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState<boolean>(false);
  const [regradingId, setRegradingId] = useState<string | null>(null);

  // Hộp thoại cảnh báo thay đổi chưa lưu khi chuyển bài / thoát (`FC.CBTL.KGC.NL.04`)
  const [pendingNavTarget, setPendingNavTarget] = useState<
    { type: 'submission'; id: string } | { type: 'back' } | null
  >(null);

  // Đồng bộ bảng điểm mỗi khi mở bài nộp mới
  useEffect(() => {
    if (!detail) {
      setEditMap({});
      setAdjustReason('');
      setIsDirty(false);
      setCriterionErrors({});
      setActionError(null);
      return;
    }

    const isManualErrorMode = detail.submission.status === 'grading_error';
    const scoreByCrit = new Map(detail.scores.map((s) => [s.criterionId, s]));
    const nextMap: Record<string, EditableScoreState> = {};

    for (const crit of detail.rubric.criteria) {
      const sc = scoreByCrit.get(crit.id);
      const initialScore =
        sc?.finalScore !== null && sc?.finalScore !== undefined
          ? formatScoreDisplay(sc.finalScore)
          : !isManualErrorMode && sc?.aiScore !== null && sc?.aiScore !== undefined
            ? formatScoreDisplay(sc.aiScore)
            : '';

      const initialFeedback = sc?.lecturerFeedback ?? sc?.aiFeedback ?? '';

      nextMap[crit.id] = {
        criterionId: crit.id,
        finalScore: initialScore,
        lecturerFeedback: initialFeedback,
      };
    }

    setEditMap(nextMap);
    setAdjustReason('');
    setIsDirty(false);
    setCriterionErrors({});
    setActionError(null);
    setLocalSuccess(null);
  }, [detail]);

  const gradableSubmissions = useMemo(
    () =>
      submissions.filter(
        (s): s is SubmissionListItem & { submissionId: string } => Boolean(s.submissionId),
      ),
    [submissions],
  );
  const currentIndex = useMemo(
    () => gradableSubmissions.findIndex((s) => s.submissionId === activeSubmissionId),
    [gradableSubmissions, activeSubmissionId],
  );
  const prevItem = currentIndex > 0 ? gradableSubmissions[currentIndex - 1] : null;
  const nextItem =
    currentIndex >= 0 && currentIndex < gradableSubmissions.length - 1
      ? gradableSubmissions[currentIndex + 1]
      : null;

  const isPostPublishStatus =
    detail?.submission.status === 'published' || detail?.submission.status === 'republished';

  // Map lịch sử sửa điểm mới nhất theo tiêu chí để hiển thị điểm cũ & bôi đỏ (`BR-11`)
  const latestChangeByCriterion = useMemo(() => {
    const map = new Map<string, { oldScore: string; newScore: string; reason: string }>();
    for (const entry of detail?.scoreChangeLog ?? []) {
      map.set(entry.criterionId, {
        oldScore: entry.oldScore,
        newScore: entry.newScore,
        reason: entry.reason,
      });
    }
    return map;
  }, [detail?.scoreChangeLog]);

  // Tính tổng điểm chốt hiện tại bằng số nguyên phần trăm điểm
  const liveTotalCents = useMemo(() => {
    if (!detail) return null;
    let sum = 0;
    let hasAny = false;
    for (const crit of detail.rubric.criteria) {
      const raw = editMap[crit.id]?.finalScore ?? '';
      const cents = scoreToCents(raw);
      if (cents !== null && cents >= 0) {
        sum += cents;
        hasAny = true;
      }
    }
    return hasAny ? sum : null;
  }, [detail, editMap]);

  const publishableCount = useMemo(
    () =>
      submissions.filter((s) => s.status === 'pending_review' || s.status === 'approved').length,
    [submissions],
  );

  const requestNavigation = (target: { type: 'submission'; id: string } | { type: 'back' }) => {
    if (isDirty) {
      setPendingNavTarget(target);
      return;
    }
    if (target.type === 'back') {
      onBackToCourse();
    } else {
      onSelectSubmission(target.id);
    }
  };

  const confirmDiscardAndNavigate = () => {
    const target = pendingNavTarget;
    setPendingNavTarget(null);
    setIsDirty(false);
    if (!target) return;
    if (target.type === 'back') {
      onBackToCourse();
    } else {
      onSelectSubmission(target.id);
    }
  };

  const handleScoreChange = (criterionId: string, value: string) => {
    setEditMap((prev) => ({
      ...prev,
      [criterionId]: {
        ...(prev[criterionId] ?? { criterionId, lecturerFeedback: '' }),
        finalScore: value,
      },
    }));
    setIsDirty(true);
    setLocalSuccess(null);
    if (criterionErrors[criterionId]) {
      setCriterionErrors((prev) => {
        const copy = { ...prev };
        delete copy[criterionId];
        return copy;
      });
    }
  };

  const handleFeedbackChange = (criterionId: string, value: string) => {
    setEditMap((prev) => ({
      ...prev,
      [criterionId]: {
        ...(prev[criterionId] ?? { criterionId, finalScore: '' }),
        lecturerFeedback: value,
      },
    }));
    setIsDirty(true);
    setLocalSuccess(null);
  };

  const handleResetToAiScores = () => {
    if (!detail) return;
    const scoreByCrit = new Map(detail.scores.map((s) => [s.criterionId, s]));
    const nextMap: Record<string, EditableScoreState> = {};
    for (const crit of detail.rubric.criteria) {
      const sc = scoreByCrit.get(crit.id);
      nextMap[crit.id] = {
        criterionId: crit.id,
        finalScore: sc?.aiScore !== null && sc?.aiScore !== undefined ? formatScoreDisplay(sc.aiScore) : '',
        lecturerFeedback: sc?.aiFeedback ?? '',
      };
    }
    setEditMap(nextMap);
    setCriterionErrors({});
    setIsDirty(true);
  };

  const validateAndBuildInputs = (): CriterionScoreInput[] | null => {
    if (!detail) return null;
    const nextCritErrors: Record<string, string> = {};
    const result: CriterionScoreInput[] = [];

    for (const crit of detail.rubric.criteria) {
      const maxCents = scoreToCents(crit.maxScore) ?? 0;
      const raw = editMap[crit.id]?.finalScore ?? '';
      const valCents = scoreToCents(raw);

      if (valCents === null || valCents < 0 || valCents > maxCents) {
        nextCritErrors[crit.id] =
          `Vui lòng nhập điểm hợp lệ từ 0.0 đến ${formatScoreDisplay(crit.maxScore)} đ.`;
      } else {
        const normalized = normalizeOneDecimalString(raw) ?? formatScoreDisplay(valCents / 100);
        result.push({
          criterionId: crit.id,
          finalScore: normalized,
          lecturerFeedback: editMap[crit.id]?.lecturerFeedback?.trim() || undefined,
        });
      }
    }

    setCriterionErrors(nextCritErrors);
    if (Object.keys(nextCritErrors).length > 0) {
      setActionError('Có tiêu chí chưa nhập điểm hợp lệ. Vui lòng kiểm tra các ô được đánh dấu đỏ.');
      return null;
    }

    setActionError(null);
    return result;
  };

  const handleSaveDraftClick = async () => {
    if (!detail || isOffline) return;
    const inputs = validateAndBuildInputs();
    if (!inputs) return;

    setSaving(true);
    setActionError(null);
    try {
      await onSaveDraftScores?.(detail.submission.id, inputs);
      setIsDirty(false);
      setLocalSuccess('Đã lưu tạm bảng điểm và nhận xét của bài nộp.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : errorMessage('E-SYS-500'));
    } finally {
      setSaving(false);
    }
  };

  const handleApproveClick = async (goNextAfter: boolean) => {
    if (!detail || isOffline) return;
    const inputs = validateAndBuildInputs();
    if (!inputs) return;

    setSaving(true);
    setActionError(null);
    try {
      await onApproveSubmission?.(detail.submission.id, inputs);
      setIsDirty(false);
      setLocalSuccess('Đã lưu đánh giá và chuyển trạng thái bài nộp sang Đã duyệt.');
      if (goNextAfter && nextItem) {
        onSelectSubmission(nextItem.submissionId);
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : errorMessage('E-SYS-500'));
    } finally {
      setSaving(false);
    }
  };

  const handleSavePostPublishClick = async () => {
    if (!detail || isOffline) return;
    const inputs = validateAndBuildInputs();
    if (!inputs) return;

    // FC.CBTL.KGC.NL.03 / BR-11: Lý do sửa điểm sau công bố bắt buộc >= 10 ký tự
    if (adjustReason.trim().length < 10) {
      setActionError(
        'Vui lòng nhập lý do điều chỉnh điểm tối thiểu 10 ký tự để lưu vết kiểm toán và thông báo minh bạch cho sinh viên.',
      );
      return;
    }

    setSaving(true);
    setActionError(null);
    try {
      await onSavePublishedAdjustment?.(detail.submission.id, inputs, adjustReason.trim());
      setIsDirty(false);
      setAdjustReason('');
      setLocalSuccess('Đã lưu điều chỉnh điểm sau công bố (điểm mới đã được bôi đỏ và lưu vết).');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : errorMessage('E-SYS-500'));
    } finally {
      setSaving(false);
    }
  };

  const handleRegradeAiClick = async (submissionId: string) => {
    if (isOffline || !onRegradeAi) return;
    setRegradingId(submissionId);
    setActionError(null);
    try {
      await onRegradeAi(submissionId);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : errorMessage('E-SYS-500'));
    } finally {
      setRegradingId(null);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-hust-page font-sans">
      {/* FC.CBTL.KGC.01 — Thanh thông tin bài tập, chuyển bài trước/sau & nút công bố điểm */}
      <header className="flex min-h-14 w-full shrink-0 flex-wrap items-center justify-between gap-3 border-b border-hust-subtle bg-white px-5 py-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => requestNavigation({ type: 'back' })}
            className="flex h-8 shrink-0 items-center rounded-md border border-hust-subtle bg-white px-3 text-xs font-medium text-hust-ink hover:bg-hust-support transition-colors"
          >
            ← Quay lại môn học
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            className="flex h-8 shrink-0 items-center rounded-md border border-hust-subtle bg-hust-page px-3 text-xs font-semibold text-hust-ink hover:bg-hust-support transition-colors"
          >
            {sidebarOpen ? 'Ẩn danh sách' : 'Hiện danh sách'} ({submissions.length}/{totalStudents})
          </button>
          <div className="hidden h-4 w-px bg-hust-subtle lg:block" />
          <span className="hidden truncate text-xs text-hust-secondary lg:inline">
            {courseCode ? `${courseCode}${courseName ? ` · ${courseName}` : ''} / ` : ''}
            <strong className="font-semibold text-hust-ink">{assignment.title}</strong>
          </span>
        </div>

        {/* Bộ điều hướng bài trước / bài sau */}
        {detail && (
          <div className="flex items-center gap-2 rounded-md border border-hust-subtle bg-hust-page px-2.5 py-1">
            <button
              type="button"
              disabled={!prevItem}
              onClick={() => prevItem && requestNavigation({ type: 'submission', id: prevItem.submissionId })}
              className="rounded border border-hust-subtle bg-white px-2 py-0.5 text-xs font-medium text-hust-ink hover:bg-hust-support disabled:opacity-35"
            >
              ← Bài trước
            </button>
            <span className="px-1.5 text-xs font-semibold text-hust-ink">
              {currentIndex >= 0 ? `SV ${currentIndex + 1}/${submissions.length}: ` : ''}
              <span className="font-mono">{detail.student.studentCode}</span> — {detail.student.fullName}
            </span>
            {detail.submission.isLate && (
              <span className="rounded border border-amber-300 bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                Nộp trễ
              </span>
            )}
            <span
              className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${
                ESSAY_SUBMISSION_BADGE_STYLE[detail.submission.status]
              }`}
            >
              {ESSAY_SUBMISSION_STATUS_LABEL[detail.submission.status]}
            </span>
            <button
              type="button"
              disabled={!nextItem}
              onClick={() => nextItem && requestNavigation({ type: 'submission', id: nextItem.submissionId })}
              className="rounded border border-hust-subtle bg-white px-2 py-0.5 text-xs font-medium text-hust-ink hover:bg-hust-support disabled:opacity-35"
            >
              Bài tiếp theo →
            </button>
          </div>
        )}

        {/* Mục 3.1 — Nút Duyệt tất cả và Công bố điểm đặt ngay trên SCR-EG-04 */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={isOffline}
            onClick={onOpenPublishModal}
            className="flex h-8 items-center rounded-md bg-hust-action px-3.5 text-xs font-semibold text-white shadow-sm hover:opacity-90 disabled:opacity-40 transition-opacity"
          >
            Duyệt tất cả và Công bố điểm
            {publishableCount > 0 ? ` (${publishableCount})` : ''}
          </button>
        </div>
      </header>

      {/* FC.CBTL.KGC.12 — Thanh cảnh báo mất kết nối mạng tạm thời (`NL.02`) */}
      {isOffline && (
        <div
          role="alert"
          className="border-b border-amber-300 bg-amber-100 px-6 py-2.5 text-xs font-semibold text-amber-950"
        >
          Mất kết nối mạng — Đang chờ kết nối lại. Dữ liệu đang nhập trên màn hình vẫn được bảo toàn.
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="border-b border-hust-successborder bg-hust-successbg px-6 py-2 text-xs font-semibold text-hust-success"
        >
          {notice}
        </div>
      )}

      {/* Thanh xem nhanh đề bài & tệp PDF đính kèm đề bài trên không gian chấm */}
      {(assignment.prompt || assignment.promptAttachment) && (
        <div className="border-b border-hust-subtle bg-white px-5 py-2 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-3 min-w-0">
              {assignment.prompt && (
                <button
                  type="button"
                  onClick={() => setShowPromptBar((v) => !v)}
                  className="font-semibold text-hust-secondary hover:text-hust-ink underline"
                >
                  {showPromptBar ? 'Ẩn nội dung đề bài ▲' : 'Xem nội dung đề bài ▼'}
                </button>
              )}

              {assignment.promptAttachment && (
                <button
                  type="button"
                  onClick={() => void onDownloadPromptAttachment?.(assignment.promptAttachment!)}
                  className="inline-flex items-center gap-1.5 rounded border border-hust-subtle bg-hust-page px-2.5 py-1 font-medium text-hust-ink hover:bg-hust-support transition-colors"
                >
                  <span aria-hidden="true">📎</span>
                  <span className="truncate max-w-[320px] font-semibold">
                    {assignment.promptAttachment.fileName}
                  </span>
                  <span className="text-hust-secondary">
                    ({formatFileSize(assignment.promptAttachment.sizeBytes)})
                  </span>
                </button>
              )}
            </div>
          </div>

          {showPromptBar && assignment.prompt && (
            <div className="mt-2.5 rounded-md border border-hust-subtle bg-hust-page p-3.5 text-xs leading-relaxed text-hust-ink">
              <TutorMarkdownContent text={assignment.prompt} />
            </div>
          )}
        </div>
      )}

      {/* Bố cục chính trải hết khung: [Thanh danh sách bài nộp đơn giản] + [Cột trái Bài làm] + [Cột phải Barem] */}
      <div className="flex flex-1 min-h-0">
        {/* Thanh danh sách bài nộp đơn giản bên trái (Mục 3.1 — không có thanh tiến độ lớp) */}
        {sidebarOpen && (
          <aside className="flex w-[300px] shrink-0 flex-col border-r border-hust-subtle bg-white">
            <div className="border-b border-hust-subtle bg-hust-page px-4 py-3">
              <h2 className="text-xs font-bold uppercase tracking-wide text-hust-secondary">
                Danh sách bài nộp ({submissions.length}/{totalStudents} SV)
              </h2>
            </div>

            {submissions.length === 0 ? (
              <div className="p-6 text-center text-xs text-hust-secondary">
                Chưa có sinh viên nào nộp bài cho bài tập này.
              </div>
            ) : (
              <ul className="flex-1 divide-y divide-hust-subtle overflow-y-auto">
                {submissions.map((item) => {
                  const subId = item.submissionId;
                  const hasSubmission = Boolean(subId);
                  const isSelected = hasSubmission && subId === activeSubmissionId;
                  const isError = item.status === 'grading_error';
                  const displayScore =
                    item.finalTotalScore !== null
                      ? formatScoreDisplay(item.finalTotalScore)
                      : item.aiTotalScore !== null
                        ? `AI: ${formatScoreDisplay(item.aiTotalScore)}`
                        : null;

                  return (
                    <li
                      key={item.submissionId ?? item.studentId}
                      className={`p-3.5 transition-colors ${
                        isSelected
                          ? 'bg-hust-support/80 border-l-4 border-l-hust-action'
                          : hasSubmission
                            ? 'hover:bg-hust-page'
                            : 'opacity-70'
                      }`}
                    >
                      <button
                        type="button"
                        disabled={!hasSubmission}
                        onClick={() =>
                          item.submissionId &&
                          requestNavigation({ type: 'submission', id: item.submissionId })
                        }
                        className="flex w-full flex-col gap-1.5 text-left outline-none disabled:cursor-default"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-hust-ink">
                              {item.studentName}
                            </p>
                            <p className="font-mono text-[11px] text-hust-secondary">
                              {item.studentCode}
                            </p>
                          </div>

                          {displayScore && (
                            <span
                              className={`shrink-0 font-mono text-xs font-bold ${
                                item.changedAfterPublish ? 'text-red-700' : 'text-hust-ink'
                              }`}
                            >
                              {displayScore}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                              ESSAY_SUBMISSION_BADGE_STYLE[item.status]
                            }`}
                          >
                            {ESSAY_SUBMISSION_STATUS_LABEL[item.status]}
                          </span>
                          {item.isLate && (
                            <span className="rounded border border-amber-300 bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                              Nộp trễ
                            </span>
                          )}
                        </div>
                      </button>

                      {/* Mục 2.4 & AC.06 — Trên dòng Chấm lỗi hiện E-EG-06 kèm 2 nút Chấm lại bằng AI & Chấm thủ công */}
                      {isError && subId && (
                        <div className="mt-2.5 rounded-md border border-hust-errorborder bg-hust-errorbg p-2.5 text-[11px] text-hust-error">
                          <p className="font-medium leading-4">
                            {errorMessage(item.gradingError || 'E-EG-06')}
                          </p>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {onRegradeAi && (
                              <button
                                type="button"
                                disabled={isOffline || regradingId === subId}
                                onClick={() => void handleRegradeAiClick(subId)}
                                className="rounded border border-red-300 bg-white px-2 py-1 text-[11px] font-semibold text-hust-error hover:bg-red-50 disabled:opacity-40"
                              >
                                {regradingId === subId
                                  ? 'Đang gửi…'
                                  : 'Chấm lại bằng AI'}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                requestNavigation({ type: 'submission', id: subId })
                              }
                              className="rounded bg-hust-action px-2.5 py-1 text-[11px] font-semibold text-white hover:opacity-90"
                            >
                              Chấm thủ công
                            </button>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </aside>
        )}

        {/* Khu vực 2 cột chính (720px + 720px tương đương grid-cols-1 lg:grid-cols-2 trải hết khung) */}
        {loadingDetail ? (
          <div className="flex flex-1 items-center justify-center p-12 text-sm text-hust-secondary">
            Đang tải chi tiết bài nộp và kết quả phân tích barem…
          </div>
        ) : !detail ? (
          <div className="flex flex-1 items-center justify-center p-12 text-center text-sm text-hust-secondary">
            Chọn một bài nộp ở thanh danh sách bên trái để bắt đầu thẩm định và chấm điểm.
          </div>
        ) : (
          <div className="grid flex-1 grid-cols-1 lg:grid-cols-2 min-w-0">
            {/* CỘT TRÁI — Toàn văn bài làm sinh viên (Mục 3.3: KHÔNG có vùng tô màu tương tác) */}
            <section className="flex flex-col border-b border-hust-subtle bg-white lg:border-b-0 lg:border-r">
              <div className="flex min-h-11 items-center justify-between gap-2 border-b border-hust-subtle bg-hust-page px-6 py-2 text-xs text-hust-secondary">
                <span className="font-semibold text-hust-ink">
                  Toàn văn bài làm của sinh viên
                </span>
                {detail.submission.submittedAt && (
                  <span>Nộp lúc: {formatDateTimeVi(detail.submission.submittedAt)}</span>
                )}
              </div>

              <div className="flex-1 overflow-y-auto p-6 lg:p-8">
                {detail.submission.fileName && (
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-hust-subtle bg-hust-page px-4 py-2.5 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span aria-hidden="true">📄</span>
                      <span>
                        Tệp bài nộp:{' '}
                        <strong className="font-mono text-hust-ink">
                          {detail.submission.fileName}
                        </strong>
                      </span>
                    </div>
                    {detail.submission.fileType === 'pdf' && onDownloadSubmissionFile ? (
                      <button
                        type="button"
                        onClick={() =>
                          void onDownloadSubmissionFile(
                            detail.submission.id,
                            detail.submission.fileName!,
                          )
                        }
                        className="shrink-0 rounded-md border border-hust-line bg-white px-3 py-1.5 text-xs font-semibold text-hust-ink hover:bg-hust-support transition-colors"
                      >
                        Tải tệp PDF bài nộp
                      </button>
                    ) : (
                      <span className="text-[11px] text-hust-secondary">
                        Văn bản trích xuất bên dưới
                      </span>
                    )}
                  </div>
                )}

                {detail.submission.contentText?.trim() ? (
                  <div className="prose prose-stone max-w-none text-sm leading-7 text-hust-ink whitespace-pre-wrap">
                    <TutorMarkdownContent text={detail.submission.contentText} />
                  </div>
                ) : detail.submission.fileType === 'pdf' && detail.submission.fileName ? (
                  <p className="text-xs leading-5 text-hust-secondary">
                    Sinh viên nộp bài dưới dạng tệp PDF. Bấm &ldquo;Tải tệp PDF bài nộp&rdquo; ở trên để mở xem toàn văn bài làm gốc.
                  </p>
                ) : (
                  <p className="text-xs italic text-hust-placeholder">
                    Bài nộp không có nội dung văn bản hiển thị.
                  </p>
                )}
              </div>
            </section>

            {/* CỘT PHẢI — Bảng tiêu chí Barem, Bằng chứng trích dẫn văn bản & Điểm chốt */}
            <section className="flex flex-col bg-hust-page">
              {/* FC.CBTL.KGC.10 — Thanh tổng hợp điểm trên thang 10.0 */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hust-subtle bg-white px-6 py-3.5">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wide text-hust-secondary">
                    Tổng hợp điểm theo Barem 10.0
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-hust-secondary">
                    <span>
                      AI đề xuất:{' '}
                      <strong className="font-mono text-hust-ink">
                        {detail.aiTotalScore !== null
                          ? `${formatScoreDisplay(detail.aiTotalScore)} / 10.0`
                          : 'Chấm thủ công'}
                      </strong>
                    </span>
                    <span>•</span>
                    <span>
                      Tổng điểm chốt:{' '}
                      <strong
                        className={`font-mono text-base font-bold ${
                          detail.submission.changedAfterPublish
                            ? 'text-red-700'
                            : 'text-hust-ink'
                        }`}
                      >
                        {liveTotalCents !== null
                          ? formatScoreDisplay(liveTotalCents / 100)
                          : '—'}{' '}
                        / 10.0
                      </strong>
                      {detail.submission.changedAfterPublish && (
                        <span className="ml-1.5 rounded border border-red-300 bg-red-50 px-1.5 py-0.5 text-[10px] font-bold text-red-700">
                          Đã sửa sau công bố
                        </span>
                      )}
                    </span>
                  </div>
                </div>

                {detail.aiTotalScore !== null && !isPostPublishStatus && (
                  <button
                    type="button"
                    onClick={handleResetToAiScores}
                    className="rounded-md border border-hust-subtle bg-white px-3 py-1.5 text-xs font-medium text-hust-secondary hover:bg-hust-support transition-colors"
                  >
                    Đặt lại theo điểm AI
                  </button>
                )}
              </div>

              {detail.submission.status === 'grading_error' && (
                <div
                  role="alert"
                  className="mx-6 mt-4 rounded-md border border-hust-errorborder bg-hust-errorbg px-4 py-3 text-xs text-hust-error"
                >
                  <p className="font-semibold">
                    {errorMessage(detail.gradingError || 'E-EG-06')}
                  </p>
                  <p className="mt-1 text-hust-ink">
                    Bạn đang ở chế độ <strong>Chấm thủ công</strong> (`BR-15`): nhập điểm và nhận xét trực tiếp vào các tiêu chí bên dưới rồi bấm Lưu đánh giá để chuyển thẳng sang <strong>Đã duyệt</strong>.
                  </p>
                </div>
              )}

              {actionError && (
                <div
                  role="alert"
                  className="mx-6 mt-4 rounded-md border border-hust-errorborder bg-hust-errorbg px-4 py-2.5 text-xs font-medium text-hust-error"
                >
                  {actionError}
                </div>
              )}

              {localSuccess && (
                <div
                  role="status"
                  className="mx-6 mt-4 rounded-md border border-hust-successborder bg-hust-successbg px-4 py-2.5 text-xs font-medium text-hust-success"
                >
                  {localSuccess}
                </div>
              )}

              {/* Danh sách thẻ tiêu chí barem (`FC.CBTL.KGC.05` – `KGC.08`) */}
              <div className="flex-1 space-y-4 overflow-y-auto p-6">
                {detail.rubric.criteria.map((crit) => {
                  const sc = detail.scores.find((s) => s.criterionId === crit.id);
                  const editState = editMap[crit.id] ?? {
                    criterionId: crit.id,
                    finalScore: '',
                    lecturerFeedback: '',
                  };
                  const critError = criterionErrors[crit.id];
                  const changeEntry = latestChangeByCriterion.get(crit.id);
                  const isManualMode =
                    detail.submission.status === 'grading_error' ||
                    Boolean(sc?.isManual && sc?.aiScore === null);

                  // Bôi đỏ ô điểm khi tiêu chí đã sửa sau công bố (`BR-11`, `KGC.07`)
                  const isRedAfterPublish =
                    Boolean(changeEntry) ||
                    Boolean(
                      detail.submission.changedAfterPublish &&
                        sc?.finalScore !== null &&
                        sc?.aiScore !== null &&
                        scoreToCents(sc?.finalScore) !== scoreToCents(sc?.aiScore),
                    );

                  return (
                    <article
                      key={crit.id}
                      className={`rounded-lg border bg-white p-4 shadow-sm ${
                        critError
                          ? 'border-hust-error'
                          : isRedAfterPublish
                            ? 'border-red-300'
                            : 'border-hust-subtle'
                      }`}
                    >
                      {/* KGC.05 — Tiêu đề tiêu chí & Điểm AI đề xuất */}
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hust-subtle pb-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-hust-ink">
                              {crit.code}
                            </span>
                            {crit.outcomeCode && (
                              <span className="rounded border border-stone-200 bg-stone-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-stone-700">
                                {crit.outcomeCode}
                              </span>
                            )}
                            <span className="rounded border border-hust-subtle bg-hust-page px-2 py-0.5 text-[11px] font-semibold text-hust-secondary">
                              {isManualMode
                                ? 'Chấm thủ công'
                                : `AI đề xuất: ${formatScoreDisplay(sc?.aiScore)}/${formatScoreDisplay(crit.maxScore)} đ`}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs leading-5 text-hust-ink">{crit.description}</p>
                        </div>

                        {/* KGC.07 — Ô nhập Điểm chốt của Giảng viên */}
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <div className="flex items-center gap-1.5 text-xs">
                            <label
                              htmlFor={`score-${crit.id}`}
                              className={`font-semibold ${
                                isRedAfterPublish ? 'text-red-700' : 'text-hust-ink'
                              }`}
                            >
                              Điểm chốt:
                            </label>
                            <input
                              id={`score-${crit.id}`}
                              type="number"
                              step="0.1"
                              min="0"
                              max={crit.maxScore}
                              placeholder="0.0"
                              value={editState.finalScore}
                              onChange={(e) => handleScoreChange(crit.id, e.target.value)}
                              className={`h-8 w-20 rounded border px-2 text-right font-mono text-xs font-bold outline-none ${
                                critError
                                  ? 'border-hust-error bg-hust-errorbg text-hust-error'
                                  : isRedAfterPublish
                                    ? 'border-red-600 bg-red-50 text-red-700'
                                    : 'border-hust-line bg-white text-hust-ink focus:border-hust-action'
                              }`}
                            />
                            <span className="font-mono text-hust-secondary">
                              / {formatScoreDisplay(crit.maxScore)} đ
                            </span>
                          </div>
                          {changeEntry && (
                            <span className="font-mono text-[11px] font-semibold text-red-700">
                              (Điểm cũ: {formatScoreDisplay(changeEntry.oldScore)} đ)
                            </span>
                          )}
                        </div>
                      </div>

                      {critError && (
                        <p role="alert" className="mt-2 text-xs font-medium text-hust-error">
                          {critError}
                        </p>
                      )}

                      {/* KGC.06 — Khối trích dẫn bằng chứng dạng văn bản (Mục 3.3 của brief) */}
                      <div className="mt-3">
                        <span className="text-[11px] font-semibold text-hust-secondary">
                          Bằng chứng trích dẫn từ bài làm:
                        </span>
                        {sc?.evidenceText?.trim() ? (
                          <blockquote className="mt-1 rounded-md border-l-4 border-amber-500 bg-amber-50/70 px-3 py-2 text-xs italic leading-5 text-stone-800">
                            &ldquo;{sc.evidenceText}&rdquo;
                          </blockquote>
                        ) : isManualMode ? (
                          <p className="mt-1 rounded-md border border-hust-subtle bg-hust-page px-3 py-2 text-xs text-hust-secondary">
                            Chấm thủ công — giảng viên nhập điểm trực tiếp không cần trích dẫn tự động.
                          </p>
                        ) : (
                          <p className="mt-1 rounded-md border border-stone-200 bg-stone-100 px-3 py-2 text-xs font-medium text-stone-600">
                            Không tìm thấy bằng chứng trong bài làm
                          </p>
                        )}
                      </div>

                      {/* KGC.08 — Ô Nhận xét & Lý do trừ điểm */}
                      <div className="mt-3 flex flex-col gap-1">
                        <label
                          htmlFor={`feedback-${crit.id}`}
                          className="text-[11px] font-semibold text-hust-secondary"
                        >
                          Nhận xét & Lý do trừ điểm của tiêu chí:
                        </label>
                        <textarea
                          id={`feedback-${crit.id}`}
                          rows={2}
                          maxLength={1000}
                          placeholder="Nhập nhận xét hoặc lý do trừ điểm cho sinh viên..."
                          value={editState.lecturerFeedback}
                          onChange={(e) => handleFeedbackChange(crit.id, e.target.value)}
                          className="w-full rounded-md border border-hust-line bg-white p-2.5 text-xs leading-5 text-hust-ink outline-none focus:border-hust-action"
                        />
                      </div>
                    </article>
                  );
                })}

                {/* Lịch sử sửa điểm sau công bố (`BR-11`) */}
                {detail.scoreChangeLog.length > 0 && (
                  <div className="rounded-lg border border-red-200 bg-red-50/60 p-4 text-xs">
                    <h3 className="font-bold text-red-900">
                      Nhật ký điều chỉnh điểm sau công bố (`BR-11`)
                    </h3>
                    <ul className="mt-2 space-y-1.5 text-red-950">
                      {detail.scoreChangeLog.map((log, idx) => (
                        <li key={`${log.criterionId}-${idx}`} className="leading-5">
                          <span className="font-mono font-bold">{log.criterionCode}</span>:{' '}
                          <span className="font-mono">{formatScoreDisplay(log.oldScore)}</span> →{' '}
                          <strong className="font-mono text-red-700">
                            {formatScoreDisplay(log.newScore)} đ
                          </strong>{' '}
                          • Lý do: <em>{log.reason}</em> ({formatDateTimeVi(log.changedAt)})
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Chân cột phải — KGC.09 (Lý do sửa sau công bố) & KGC.11 (Nhóm nút Lưu) */}
              <div className="border-t border-hust-subtle bg-white px-6 py-4">
                {isPostPublishStatus && (
                  <div className="mb-3 flex flex-col gap-1">
                    <label
                      htmlFor="post-publish-reason"
                      className="text-xs font-semibold text-red-800"
                    >
                      Lý do điều chỉnh điểm sau công bố (Bắt buộc tối thiểu 10 ký tự — `BR-11`){' '}
                      <span className="text-hust-error">*</span>
                    </label>
                    <textarea
                      id="post-publish-reason"
                      rows={2}
                      maxLength={500}
                      placeholder="Nhập lý do điều chỉnh điểm để lưu vết kiểm toán và gửi thông báo cho sinh viên..."
                      value={adjustReason}
                      onChange={(e) => {
                        setAdjustReason(e.target.value);
                        if (actionError) setActionError(null);
                      }}
                      className="w-full rounded-md border border-red-300 bg-white p-2.5 text-xs text-hust-ink outline-none focus:border-red-600"
                    />
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[11px] text-hust-secondary">
                    Điểm AI đề xuất chỉ có hiệu lực cho sinh viên sau khi Giảng viên duyệt và Công bố điểm (`BR-05`).
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    {isPostPublishStatus ? (
                      <button
                        type="button"
                        disabled={saving || isOffline}
                        onClick={() => void handleSavePostPublishClick()}
                        className="h-9 rounded-md bg-red-700 px-4 text-xs font-semibold text-white shadow-sm hover:bg-red-800 disabled:opacity-40 transition-colors"
                      >
                        {saving ? 'Đang lưu…' : 'Lưu điều chỉnh điểm (Bôi đỏ)'}
                      </button>
                    ) : (
                      <>
                        {onSaveDraftScores && (
                          <button
                            type="button"
                            disabled={saving || isOffline}
                            onClick={() => void handleSaveDraftClick()}
                            className="h-9 rounded-md border border-hust-line bg-white px-3.5 text-xs font-semibold text-hust-ink hover:bg-hust-support disabled:opacity-40 transition-colors"
                          >
                            Lưu tạm
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={saving || isOffline}
                          onClick={() => void handleApproveClick(false)}
                          className="h-9 rounded-md border border-hust-action bg-white px-4 text-xs font-semibold text-hust-action hover:bg-hust-support disabled:opacity-40 transition-colors"
                        >
                          {saving ? 'Đang lưu…' : 'Lưu đánh giá bài này'}
                        </button>
                        {nextItem && (
                          <button
                            type="button"
                            disabled={saving || isOffline}
                            onClick={() => void handleApproveClick(true)}
                            className="h-9 rounded-md bg-hust-action px-4 text-xs font-semibold text-white shadow-sm hover:opacity-90 disabled:opacity-40 transition-opacity"
                          >
                            Lưu & Bài tiếp theo →
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}
      </div>

      {/* Hộp thoại xác nhận khi có thay đổi điểm chưa lưu (`FC.CBTL.KGC.NL.04`) */}
      {pendingNavTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="flex w-full max-w-[440px] flex-col gap-3 rounded-lg border border-hust-subtle bg-white p-6 shadow-xl">
            <h3 className="text-sm font-bold text-hust-ink">
              Bạn có thay đổi điểm/nhận xét chưa lưu
            </h3>
            <p className="text-xs leading-5 text-hust-secondary">
              Bạn muốn ở lại để Lưu đánh giá trước khi chuyển bài hay Bỏ qua các thay đổi vừa nhập?
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setPendingNavTarget(null)}
                className="rounded-md border border-hust-subtle bg-white px-3.5 py-2 text-xs font-semibold text-hust-ink hover:bg-hust-support"
              >
                Ở lại để lưu
              </button>
              <button
                type="button"
                onClick={confirmDiscardAndNavigate}
                className="rounded-md bg-hust-error px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
              >
                Bỏ qua thay đổi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EssayGradingWorkspace;
