import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  createAssignment,
  downloadPromptAttachment,
  getAssignment,
  listSubmissions,
  publishAssignment,
  removePromptAttachment,
  saveRubric,
  suggestRubric,
  updateAssignment,
  uploadPromptAttachment,
} from '@/api/essay';
import { listOutcomes, type Outcome } from '@/api/outcomes';
import type { EssayAssignment, EssayRubric } from '@/types/essay';
import { apiErrorMessage } from '@/lib/errors';
import {
  EssayAssignmentConfig,
  type EssayAssignmentConfigSavePayload,
} from '@/components/essay/EssayAssignmentConfig';

export interface EssayConfigPageProps {
  classId?: string;
  courseId?: string;
  courseCode?: string;
  courseName?: string;
  assignmentId?: string;
  onPublished?: (assignmentId: string) => void;
  onCancel?: () => void;
}

export const EssayConfigPage: React.FC<EssayConfigPageProps> = ({
  classId: propClassId,
  courseId,
  courseCode,
  courseName,
  assignmentId: propAssignmentId,
  onPublished,
  onCancel,
}) => {
  const params = useParams();
  const navigate = useNavigate();

  const classId = propClassId ?? params.classId ?? '';
  const initialId = propAssignmentId ?? params.assignmentId ?? '';

  const [currentAssignmentId, setCurrentAssignmentId] = useState<string>(initialId);
  const [assignment, setAssignment] = useState<EssayAssignment | null>(null);
  const [rubric, setRubric] = useState<EssayRubric | null>(null);
  const [outcomes, setOutcomes] = useState<Outcome[]>([]);
  const [rubricLocked, setRubricLocked] = useState<boolean>(false);

  const [loading, setLoading] = useState<boolean>(Boolean(initialId || courseId));
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const tasks: Promise<unknown>[] = [];

      if (courseId) {
        tasks.push(
          listOutcomes(courseId).then((res) => {
            setOutcomes(res.outcomes);
          }),
        );
      }

      if (initialId) {
        tasks.push(
          getAssignment(initialId).then(async (res) => {
            setAssignment(res.assignment);
            setRubric(res.rubric);
            setCurrentAssignmentId(res.assignment.id);
            if (res.assignment.status !== 'draft') {
              try {
                const subs = await listSubmissions(res.assignment.id);
                setRubricLocked(subs.submissions.length > 0);
              } catch {
                // Giữ mở nếu chưa tải được danh sách bài nộp
              }
            }
          }),
        );
      }

      await Promise.all(tasks);
    } catch (err) {
      setLoadError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [courseId, initialId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const ensureSavedAssignment = async (
    payload: EssayAssignmentConfigSavePayload['assignmentInput'],
  ): Promise<string> => {
    if (!currentAssignmentId) {
      const created = await createAssignment(classId, payload);
      setCurrentAssignmentId(created.id);
      setAssignment(created);
      return created.id;
    }
    const updated = await updateAssignment(currentAssignmentId, payload);
    setAssignment(updated);
    return updated.id;
  };

  if (loading) {
    return (
      <div className="p-8 text-sm text-hust-secondary">
        Đang tải cấu hình bài tập tự luận…
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex flex-col items-start gap-3 p-8">
        <p role="alert" className="text-sm text-hust-error">
          {loadError}
        </p>
        <button
          type="button"
          onClick={() => void loadData()}
          className="rounded-md border border-hust-subtle bg-white px-3 py-1.5 text-xs font-medium hover:bg-hust-support"
        >
          Thử lại
        </button>
      </div>
    );
  }

  return (
    <EssayAssignmentConfig
      courseCode={courseCode}
      courseName={courseName}
      initialAssignment={assignment}
      initialRubric={rubric}
      outcomes={outcomes}
      rubricLocked={rubricLocked}
      onSuggestRubric={async (draft) => {
        const targetId = await ensureSavedAssignment(draft);
        return suggestRubric(targetId);
      }}
      onUploadPromptAttachment={async (file, draft) => {
        let targetId = currentAssignmentId;
        if (!targetId) {
          const created = await createAssignment(classId, draft);
          targetId = created.id;
          setCurrentAssignmentId(created.id);
          setAssignment(created);
        }
        const updated = await uploadPromptAttachment(targetId, file);
        setAssignment((prev) =>
          prev ? { ...prev, promptAttachment: updated.promptAttachment } : updated,
        );
        return updated;
      }}
      onRemovePromptAttachment={async () => {
        if (!currentAssignmentId) return;
        const updated = await removePromptAttachment(currentAssignmentId);
        setAssignment((prev) =>
          prev ? { ...prev, promptAttachment: updated.promptAttachment } : updated,
        );
        return updated;
      }}
      onDownloadPromptAttachment={async (attachment) => {
        if (!currentAssignmentId) return;
        await downloadPromptAttachment(currentAssignmentId, attachment);
      }}
      onSaveDraft={async ({ assignmentInput, criteria }) => {
        const targetId = await ensureSavedAssignment(assignmentInput);
        const saved = await saveRubric(targetId, criteria);
        setRubric(saved);
        return saved;
      }}
      onPublish={async ({ assignmentInput, criteria }) => {
        const targetId = await ensureSavedAssignment(assignmentInput);
        const saved = await saveRubric(targetId, criteria);
        setRubric(saved);
        const pub = await publishAssignment(targetId);
        setAssignment(pub);
        if (onPublished) {
          onPublished(targetId);
        } else {
          navigate(`/classes/${classId}?tab=bai-tu-luan`);
        }
      }}
      onCancel={() => {
        if (onCancel) {
          onCancel();
        } else {
          navigate(`/classes/${classId}?tab=bai-tu-luan`);
        }
      }}
    />
  );
};

export default EssayConfigPage;
