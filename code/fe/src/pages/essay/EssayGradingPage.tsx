import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  approveSubmission,
  downloadPromptAttachment,
  downloadSubmissionFile,
  getAssignment,
  getSubmissionDetail,
  listSubmissions,
  publishScores,
  regradeByAi,
  saveScores,
} from '@/api/essay';
import type { SubmissionDetail, SubmissionList } from '@/types/essay';
import { apiErrorMessage } from '@/lib/errors';
import { EssayGradingWorkspace } from '@/components/essay/EssayGradingWorkspace';
import { PublishScoresModal } from '@/components/essay/PublishScoresModal';

export interface EssayGradingPageProps {
  classId?: string;
  assignmentId?: string;
  initialSubmissionId?: string;
  courseCode?: string;
  courseName?: string;
  onBackToCourse?: () => void;
}

export const EssayGradingPage: React.FC<EssayGradingPageProps> = ({
  classId: propClassId,
  assignmentId: propAssignmentId,
  initialSubmissionId,
  courseCode,
  courseName,
  onBackToCourse,
}) => {
  const params = useParams();
  const navigate = useNavigate();

  const classId = propClassId ?? params.classId ?? '';
  const assignmentId = propAssignmentId ?? params.assignmentId ?? '';

  const [listData, setListData] = useState<SubmissionList | null>(null);
  const [activeSubmissionId, setActiveSubmissionId] = useState<string | null>(
    initialSubmissionId ?? null,
  );
  const [detail, setDetail] = useState<SubmissionDetail | null>(null);

  const [loadingList, setLoadingList] = useState<boolean>(Boolean(assignmentId));
  const [loadingDetail, setLoadingDetail] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [publishModalOpen, setPublishModalOpen] = useState<boolean>(false);
  const [publishing, setPublishing] = useState<boolean>(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadList = useCallback(
    async (preferredSubId?: string | null) => {
      if (!assignmentId) return;
      setLoadingList(true);
      setError(null);
      try {
        // `listSubmissions` chỉ trả `AssignmentRef` rút gọn; nạp song song `getAssignment`
        // để có đầy đủ `prompt` và `promptAttachment` (đã lọc `storageKey`).
        const [res, fullAssignmentRes] = await Promise.all([
          listSubmissions(assignmentId),
          getAssignment(assignmentId).catch(() => null),
        ]);
        const mergedList: SubmissionList = fullAssignmentRes
          ? { ...res, assignment: fullAssignmentRes.assignment }
          : res;
        setListData(mergedList);
        setActiveSubmissionId((prev) => {
          const candidate = preferredSubId ?? prev;
          if (
            candidate &&
            mergedList.submissions.some((s) => Boolean(s.submissionId) && s.submissionId === candidate)
          ) {
            return candidate;
          }
          return mergedList.submissions.find((s) => Boolean(s.submissionId))?.submissionId ?? null;
        });
      } catch (err) {
        setError(apiErrorMessage(err));
      } finally {
        setLoadingList(false);
      }
    },
    [assignmentId],
  );

  useEffect(() => {
    void loadList(initialSubmissionId ?? null);
  }, [loadList, initialSubmissionId]);

  const loadDetail = useCallback(async (submissionId: string | null) => {
    if (!submissionId) {
      setDetail(null);
      return;
    }
    setLoadingDetail(true);
    try {
      const d = await getSubmissionDetail(submissionId);
      setDetail(d);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  useEffect(() => {
    void loadDetail(activeSubmissionId);
  }, [activeSubmissionId, loadDetail]);

  const handleBack = () => {
    if (onBackToCourse) {
      onBackToCourse();
    } else {
      navigate(`/classes/${classId}?tab=bai-tu-luan`);
    }
  };

  if (loadingList) {
    return (
      <div className="p-8 text-sm text-hust-secondary">
        Đang tải danh sách bài nộp của lớp học phần…
      </div>
    );
  }

  if (error && !listData) {
    return (
      <div className="flex flex-col items-start gap-3 p-8">
        <p role="alert" className="text-sm text-hust-error">
          {error}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadList(activeSubmissionId)}
            className="rounded-md border border-hust-subtle bg-white px-3 py-1.5 text-xs font-medium hover:bg-hust-support"
          >
            Thử lại
          </button>
          <button
            type="button"
            onClick={handleBack}
            className="rounded-md border border-hust-subtle bg-white px-3 py-1.5 text-xs font-medium hover:bg-hust-support"
          >
            ← Quay lại môn học
          </button>
        </div>
      </div>
    );
  }

  if (!listData) return null;

  return (
    <>
      <EssayGradingWorkspace
        courseCode={courseCode}
        courseName={courseName}
        assignment={listData.assignment}
        submissions={listData.submissions}
        totalStudents={listData.totalStudents}
        activeSubmissionId={activeSubmissionId}
        detail={detail}
        loadingDetail={loadingDetail}
        notice={notice}
        onBackToCourse={handleBack}
        onSelectSubmission={(id) => setActiveSubmissionId(id)}
        onSaveDraftScores={async (submissionId, scores) => {
          await saveScores(submissionId, scores);
          await Promise.all([loadList(submissionId), loadDetail(submissionId)]);
        }}
        onApproveSubmission={async (submissionId, scores) => {
          await saveScores(submissionId, scores);
          await approveSubmission(submissionId);
          await Promise.all([loadList(submissionId), loadDetail(submissionId)]);
        }}
        onSavePublishedAdjustment={async (submissionId, scores, reason) => {
          await saveScores(submissionId, scores, reason);
          await Promise.all([loadList(submissionId), loadDetail(submissionId)]);
        }}
        onRegradeAi={async (submissionId) => {
          await regradeByAi(submissionId);
          await loadList(submissionId);
          if (activeSubmissionId === submissionId) {
            await loadDetail(submissionId);
          }
        }}
        onDownloadPromptAttachment={async (attachment) => {
          try {
            await downloadPromptAttachment(assignmentId, attachment);
          } catch (err) {
            setError(apiErrorMessage(err));
          }
        }}
        onDownloadSubmissionFile={async (submissionId, fileName) => {
          try {
            await downloadSubmissionFile(submissionId, fileName);
          } catch (err) {
            setError(apiErrorMessage(err));
          }
        }}
        onOpenPublishModal={() => {
          setPublishError(null);
          setPublishModalOpen(true);
        }}
      />

      <PublishScoresModal
        open={publishModalOpen}
        assignmentTitle={listData.assignment.title}
        submissions={listData.submissions}
        publishing={publishing}
        error={publishError}
        onClose={() => setPublishModalOpen(false)}
        onConfirmPublish={async () => {
          setPublishing(true);
          setPublishError(null);
          try {
            const res = await publishScores(assignmentId);
            setPublishModalOpen(false);
            const heldText =
              res.heldBackCount > 0
                ? ` (${res.heldBackCount} bài Chấm lỗi được giữ lại để xử lý sau)`
                : '';
            setNotice(
              `Đã công bố điểm cho ${res.publishedCount} sinh viên trong lớp.${heldText}`,
            );
            await Promise.all([loadList(activeSubmissionId), loadDetail(activeSubmissionId)]);
          } catch (err) {
            setPublishError(apiErrorMessage(err));
          } finally {
            setPublishing(false);
          }
        }}
      />
    </>
  );
};

export default EssayGradingPage;
