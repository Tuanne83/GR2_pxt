import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { QuizGenerationConfig } from '@/components/quiz/QuizGenerationConfig';
import { QuizGenerationProgress } from '@/components/quiz/QuizGenerationProgress';
import { listMaterials, type Material } from '@/api/materials';
import {
  cancelQuestionSet,
  createQuestionSet,
  listQuestionSets,
  retryQuestionSet,
} from '@/api/quiz';
import { apiErrorMessage } from '@/lib/errors';
import type { GenerationTask, QuizGenerationConfigState } from '@/types/quiz';

export interface QuizConfigPageProps {
  classId?: string;
  courseId?: string;
  onOpenReview?: (setId: string) => void;
  onCancel?: () => void;
}

const DEFAULT_EMPTY_CONFIG: QuizGenerationConfigState = {
  sourceDocId: '',
  sourceDocName: '',
  totalDocPages: null,
  hasTextLayer: true,
  fromPage: 1,
  toPage: 10,
  scopeSummary: '',
  totalQuestions: 20,
  bloomDistribution: {
    recognizePercent: 30,
    understandPercent: 40,
    applyPercent: 30,
    recognizeCount: 6,
    understandCount: 8,
    applyCount: 6,
  },
  language: 'vi',
  autoDetailedExplanation: true,
  aiFocusNote: '',
};

export const QuizConfigPage: React.FC<QuizConfigPageProps> = ({
  classId: propClassId,
  onOpenReview,
  onCancel,
}) => {
  const params = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const classId = propClassId ?? params.classId ?? searchParams.get('classId') ?? '';

  const [materials, setMaterials] = useState<Material[]>([]);
  const [loadingMaterials, setLoadingMaterials] = useState<boolean>(Boolean(classId));
  const [loadError, setLoadError] = useState<string | null>(null);

  const [sets, setSets] = useState<GenerationTask[]>([]);
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // 1. Nạp danh sách tài liệu của lớp (listMaterials) + danh sách tác vụ sinh đề (listQuestionSets)
  const loadData = useCallback(async () => {
    if (!classId) return;
    setLoadingMaterials(true);
    setLoadError(null);
    try {
      const [matList, setList] = await Promise.all([
        listMaterials(classId),
        listQuestionSets(classId),
      ]);
      const activeMats = matList.groups
        .flatMap((g) => g.materials)
        .filter((m) => m.status === 'active');
      setMaterials(activeMats);
      setSets(setList.sets);
    } catch (err) {
      setLoadError(apiErrorMessage(err));
    } finally {
      setLoadingMaterials(false);
    }
  }, [classId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // 2. Polling định kỳ mỗi 4 giây khi có tác vụ đang ở trạng thái `queued` hoặc `processing`
  const hasRunningTask = useMemo(
    () => sets.some((s) => s.status === 'queued' || s.status === 'processing'),
    [sets],
  );

  useEffect(() => {
    if (!classId || !hasRunningTask) return;
    const timer = setInterval(async () => {
      try {
        const res = await listQuestionSets(classId);
        setSets(res.sets);
      } catch {
        // Giữ nguyên danh sách hiện tại nếu một nhịp poll mạng chập chờn
      }
    }, 4000);
    return () => clearInterval(timer);
  }, [classId, hasRunningTask]);

  const initialConfig: QuizGenerationConfigState = useMemo(() => {
    const first = materials.find((m) => m.hasTextLayer) ?? materials[0];
    if (!first) return DEFAULT_EMPTY_CONFIG;
    const maxP = first.pageCount && first.pageCount > 0 ? first.pageCount : 20;
    return {
      ...DEFAULT_EMPTY_CONFIG,
      sourceDocId: first.id,
      sourceDocName: first.fileName || first.title,
      totalDocPages: first.pageCount,
      hasTextLayer: first.hasTextLayer,
      fromPage: 1,
      toPage: Math.min(maxP, 100),
      scopeSummary: first.topicName
        ? `${first.topicCode ? first.topicCode + ': ' : ''}${first.topicName}`
        : first.title,
    };
  }, [materials]);

  const activeTask = useMemo(
    () => sets.find((s) => s.id === activeTaskId) ?? sets[0] ?? null,
    [sets, activeTaskId],
  );

  const handleStartGeneration = async (config: QuizGenerationConfigState) => {
    if (!classId || !config.sourceDocId) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const created = await createQuestionSet(classId, config.sourceDocId, {
        pageFrom: config.fromPage,
        pageTo: config.toPage,
        requestedCount: config.totalQuestions,
        ratioRecognize: config.bloomDistribution.recognizePercent,
        ratioUnderstand: config.bloomDistribution.understandPercent,
        ratioApply: config.bloomDistribution.applyPercent,
        language: config.language ?? 'vi',
        aiFocusNote: config.aiFocusNote.trim() || undefined,
        outcomeQuotas: config.outcomeQuotas,
      });

      const refreshed = await listQuestionSets(classId);
      setSets(refreshed.sets);
      setActiveTaskId(created.questionSetId);
      setIsDrawerOpen(true);
    } catch (err) {
      setSubmitError(apiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetryTask = async (setId: string) => {
    setSubmitError(null);
    try {
      await retryQuestionSet(setId);
      if (classId) {
        const refreshed = await listQuestionSets(classId);
        setSets(refreshed.sets);
      }
    } catch (err) {
      setSubmitError(apiErrorMessage(err));
    }
  };

  const handleCancelTask = async (setId: string) => {
    setSubmitError(null);
    try {
      await cancelQuestionSet(setId);
      if (classId) {
        const refreshed = await listQuestionSets(classId);
        setSets(refreshed.sets);
      }
      setIsDrawerOpen(false);
    } catch (err) {
      setSubmitError(apiErrorMessage(err));
    }
  };

  const handleOpenReview = (setId: string) => {
    setIsDrawerOpen(false);
    if (onOpenReview) {
      onOpenReview(setId);
      return;
    }
    const next = new URLSearchParams(searchParams);
    next.set('setId', setId);
    setSearchParams(next);
  };

  if (loadingMaterials) {
    return (
      <div className="min-h-screen bg-[#fafaf9] p-8 text-center text-xs text-hust-placeholder">
        Đang tải danh sách tài liệu học phần và tác vụ sinh đề…
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-[960px] p-8">
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-lg border border-hust-errorborder bg-hust-errorbg p-5"
        >
          <p className="text-xs leading-5 text-hust-error">{loadError}</p>
          <button
            type="button"
            onClick={() => void loadData()}
            className="rounded-md border border-hust-subtle bg-white px-3 py-1.5 text-xs font-medium hover:bg-hust-support"
          >
            Thử lại
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#fafaf9]">
      <QuizGenerationConfig
        initialConfig={initialConfig}
        materials={materials}
        onBackToCourse={() => (onCancel ? onCancel() : navigate(-1))}
        onStart={handleStartGeneration}
        onCancel={() => (onCancel ? onCancel() : navigate(-1))}
        submitting={submitting}
        submitError={submitError}
      />

      {/* Danh sách tác vụ sinh đề gần đây của lớp (FC.QLTN.TTD) */}
      {sets.length > 0 && (
        <section
          aria-label="Danh sách tác vụ sinh đề của lớp"
          className="mx-auto mb-12 w-full max-w-[960px] rounded-lg border border-hust-subtle bg-white p-5 shadow-sm"
        >
          <div className="flex items-center justify-between pb-3 border-b border-hust-subtle">
            <h2 className="text-xs font-bold uppercase tracking-wider text-hust-ink">
              Tác vụ sinh đề của lớp ({sets.length})
            </h2>
            {hasRunningTask && (
              <span className="text-[11px] font-medium text-hust-info animate-pulse">
                • Đang tự động cập nhật tiến độ (mỗi 4 giây)…
              </span>
            )}
          </div>
          <div className="mt-3 divide-y divide-hust-subtle">
            {sets.slice(0, 5).map((task) => (
              <div
                key={task.id}
                className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <span className="font-semibold text-hust-ink">
                    {task.materialName || 'Tài liệu học phần'}
                  </span>
                  <span className="text-hust-placeholder">
                    (Trang {task.pageFrom}–{task.pageTo} • {task.generatedCount ?? 0}/
                    {task.requestedCount} câu)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTaskId(task.id);
                      setIsDrawerOpen(true);
                    }}
                    className="rounded border border-hust-subtle bg-white px-2.5 py-1 text-[11px] font-medium text-hust-secondary hover:bg-hust-support"
                  >
                    Xem tiến độ
                  </button>
                  {(task.status === 'pending_review' || task.status === 'approved') && (
                    <button
                      type="button"
                      onClick={() => handleOpenReview(task.id)}
                      className="rounded bg-hust-action px-3 py-1 text-[11px] font-semibold text-white hover:opacity-90"
                    >
                      Duyệt câu hỏi →
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Ngăn kéo / Modal theo dõi tiến độ tác vụ sinh đề (FC.QLTN.TTD) */}
      {isDrawerOpen && activeTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-2xl bg-white rounded-xl shadow-2xl overflow-hidden border border-stone-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-stone-100 bg-stone-50/50">
              <h2 className="text-sm font-bold text-stone-900">
                Tiến độ sinh câu hỏi trắc nghiệm (AI Worker)
              </h2>
              <button
                type="button"
                onClick={() => setIsDrawerOpen(false)}
                className="text-stone-400 hover:text-stone-700 text-sm font-semibold"
              >
                ✕ Đóng
              </button>
            </div>
            <div className="p-4">
              <QuizGenerationProgress
                task={activeTask}
                onOpenReview={handleOpenReview}
                onRetry={handleRetryTask}
                onCancel={handleCancelTask}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default QuizConfigPage;
