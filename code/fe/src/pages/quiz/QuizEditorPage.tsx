import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { QuizReviewEditor } from '@/components/quiz/QuizReviewEditor';
import {
  addDraftQuestion,
  deleteDraftQuestion,
  getQuestionSet,
  publishQuestionSet,
  updateDraftQuestion,
  type CreateQuestionInput,
  type PatchQuestionInput,
  type PublishExamInput,
  type PublishExamResponse,
} from '@/api/quiz';
import { listOutcomes, type Outcome } from '@/api/outcomes';
import { apiErrorMessage } from '@/lib/errors';
import type { GenerationTask } from '@/types/quiz';

export interface QuizEditorPageProps {
  setId?: string;
  classId?: string;
  courseId?: string;
  onBackToConfig?: () => void;
  onPublished?: (examId: string) => void;
}

export const QuizEditorPage: React.FC<QuizEditorPageProps> = ({
  setId: propSetId,
  classId: propClassId,
  courseId: propCourseId,
  onBackToConfig,
  onPublished,
}) => {
  const params = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const setId = propSetId ?? params.setId ?? searchParams.get('setId') ?? '';
  const classId = propClassId ?? params.classId ?? searchParams.get('classId') ?? '';
  const courseId = propCourseId ?? params.courseId ?? searchParams.get('courseId') ?? '';

  const [taskSet, setTaskSet] = useState<GenerationTask | null>(null);
  const [outcomes, setOutcomes] = useState<Outcome[]>([]);
  const [loading, setLoading] = useState<boolean>(Boolean(setId));
  const [error, setError] = useState<string | null>(null);
  const [publishedExamId, setPublishedExamId] = useState<string | null>(null);

  const loadSetAndOutcomes = useCallback(async () => {
    if (!setId) return;
    setLoading(true);
    setError(null);
    try {
      const [detail, outcomeList] = await Promise.all([
        getQuestionSet(setId),
        courseId ? listOutcomes(courseId).catch(() => null) : Promise.resolve(null),
      ]);
      setTaskSet(detail);
      if (outcomeList) {
        setOutcomes(outcomeList.outcomes);
      }
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [setId, courseId]);

  useEffect(() => {
    void loadSetAndOutcomes();
  }, [loadSetAndOutcomes]);

  const handleAddQuestion = async (input: CreateQuestionInput) => {
    if (!setId) return;
    return await addDraftQuestion(setId, input);
  };

  const handleUpdateQuestion = async (questionId: string, patch: PatchQuestionInput) => {
    if (!setId) return;
    await updateDraftQuestion(setId, questionId, patch);
  };

  const handleDeleteQuestion = async (questionId: string) => {
    if (!setId) return;
    await deleteDraftQuestion(setId, questionId);
  };

  const handlePublishExam = async (
    input: Omit<PublishExamInput, 'classId'> & { classId?: string },
  ): Promise<PublishExamResponse | void> => {
    if (!setId) return;
    const targetClassId = input.classId || classId || taskSet?.classId || '';
    const res = await publishQuestionSet(setId, {
      ...input,
      classId: targetClassId,
    });
    if (!res.requiresConfirmation && 'examId' in res) {
      setPublishedExamId(res.examId);
      onPublished?.(res.examId);
    }
    return res;
  };

  if (!setId) {
    return (
      <div className="min-h-screen bg-[#fafaf9] p-8 text-center text-xs text-hust-secondary">
        Vui lòng chọn một bộ câu hỏi nháp để duyệt và chỉnh sửa.
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#fafaf9] p-8 text-center text-xs text-hust-placeholder">
        Đang tải bộ câu hỏi nháp…
      </div>
    );
  }

  if (error || !taskSet) {
    return (
      <div className="mx-auto max-w-[960px] p-8">
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-lg border border-hust-errorborder bg-hust-errorbg p-5"
        >
          <p className="text-xs leading-5 text-hust-error">
            {error ?? 'Không tìm thấy tác vụ sinh đề.'}
          </p>
          <button
            type="button"
            onClick={() => void loadSetAndOutcomes()}
            className="rounded-md border border-hust-subtle bg-white px-3 py-1.5 text-xs font-medium hover:bg-hust-support"
          >
            Thử lại
          </button>
        </div>
      </div>
    );
  }

  const title = taskSet.materialName
    ? `Đề trắc nghiệm: ${taskSet.materialName} (Trang ${taskSet.pageFrom}–${taskSet.pageTo})`
    : `Bộ câu hỏi nháp (Trang ${taskSet.pageFrom}–${taskSet.pageTo})`;

  return (
    <div className="min-h-screen bg-[#fafaf9]">
      {publishedExamId && (
        <div
          role="status"
          className="mx-auto mt-4 max-w-[960px] rounded-lg border border-hust-successborder bg-hust-successbg px-4 py-3 text-xs font-medium text-hust-success"
        >
          ✓ Đã xuất bản bài kiểm tra thành công (Mã đề: {publishedExamId}).
        </div>
      )}

      <QuizReviewEditor
        quizTitle={title}
        materialName={taskSet.materialName}
        classId={classId}
        initialQuestions={taskSet.questions ?? []}
        outcomes={outcomes}
        onBackToConfig={() => (onBackToConfig ? onBackToConfig() : navigate(-1))}
        onAddQuestion={handleAddQuestion}
        onUpdateQuestion={handleUpdateQuestion}
        onDeleteQuestion={handleDeleteQuestion}
        onPublishExam={handlePublishExam}
      />
    </div>
  );
};
export default QuizEditorPage;
