import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  confirmSubmission,
  downloadPromptAttachment,
  downloadSubmissionFile,
  getMySubmission,
  saveDraft,
  submitFile,
  submitText,
} from '@/api/essay';
import type { MySubmissionView } from '@/types/essay';
import { apiErrorMessage } from '@/lib/errors';
import { StudentEssayWorkspace } from '@/components/essay/StudentEssayWorkspace';

export interface StudentEssayPageProps {
  classId?: string;
  assignmentId?: string;
  courseCode?: string;
  courseName?: string;
  onBackToCourse?: () => void;
}

export const StudentEssayPage: React.FC<StudentEssayPageProps> = ({
  classId: propClassId,
  assignmentId: propAssignmentId,
  courseCode,
  courseName,
  onBackToCourse,
}) => {
  const params = useParams();
  const navigate = useNavigate();

  const classId = propClassId ?? params.classId ?? '';
  const assignmentId = propAssignmentId ?? params.assignmentId ?? '';

  const [view, setView] = useState<MySubmissionView | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(assignmentId));
  const [error, setError] = useState<string | null>(null);

  const loadView = useCallback(async () => {
    if (!assignmentId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await getMySubmission(assignmentId);
      setView(res);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [assignmentId]);

  useEffect(() => {
    void loadView();
  }, [loadView]);

  const handleBack = () => {
    if (onBackToCourse) {
      onBackToCourse();
    } else {
      navigate(`/classes/${classId}?tab=bai-tu-luan`);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-sm text-hust-secondary">
        Đang tải đề bài tự luận và trạng thái bài nộp…
      </div>
    );
  }

  if (error || !view) {
    return (
      <div className="flex flex-col items-start gap-3 p-8">
        <p role="alert" className="text-sm text-hust-error">
          {error ?? 'Không tải được thông tin bài tập tự luận.'}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadView()}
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

  return (
    <StudentEssayWorkspace
      courseCode={courseCode}
      courseName={courseName}
      view={view}
      onBackToCourse={handleBack}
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
      onSaveDraft={(draftText) => saveDraft(assignmentId, draftText)}
      onSubmitText={async (text) => {
        await submitText(assignmentId, text);
        const refreshed = await getMySubmission(assignmentId);
        setView(refreshed);
      }}
      onSubmitFile={async (file) => {
        await submitFile(assignmentId, file);
        const refreshed = await getMySubmission(assignmentId);
        setView(refreshed);
      }}
      onConfirmSubmission={async (submissionId) => {
        await confirmSubmission(submissionId);
        const refreshed = await getMySubmission(assignmentId);
        setView(refreshed);
      }}
    />
  );
};

export default StudentEssayPage;
