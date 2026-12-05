import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '@/api/client';
import { errorMessage } from '@/api/errors';
import {
  completePathTopic,
  createLearningPath,
  fetchCurrentLearningPath,
  fetchPathEligibility,
  fetchPathJobStatus,
  markPathReadingViewed,
} from '@/api/path';
import { PathGoalScreen } from '@/components/path/PathGoalScreen';
import { PathPdfViewer } from '@/components/path/PathPdfViewer';
import { PathTimelineScreen } from '@/components/path/PathTimelineScreen';
import type { TutorChat } from '@/lib/useTutorChat';
import type {
  CreatePathPayload,
  LearningPath,
  PathEligibility,
  PathTopicItem,
} from '@/types/path';

interface PathPageProps {
  classId: string;
  tutorAvailable: boolean;
  chat: TutorChat;
  onGoToExams?: () => void;
}

const MSG_E_LP_04 =
  'Hệ thống AI đang bận hoặc gặp sự cố khi tạo lộ trình. Vui lòng thử lại sau ít phút (lượt tạo của bạn không bị trừ).';

/**
 * Trang điều phối tính năng Lộ trình học tập (`FC.LTHT.TMT`, `TDT`, `HTG`).
 * Quản lý điều kiện tiên quyết, khởi tạo lộ trình (polling 2s), đọc tài liệu PDF,
 * hoàn thành tuần và ngăn kéo Trợ giảng AI.
 */
export function PathPage({ classId, tutorAvailable, chat, onGoToExams }: PathPageProps) {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [eligibility, setEligibility] = useState<PathEligibility | null>(null);
  const [currentPath, setCurrentPath] = useState<LearningPath | null>(null);

  // Giữ nguyên 3 tham số người dùng nhập qua các lần thử lại khi AI lỗi (`E-LP-04`)
  const [targetScore, setTargetScore] = useState(8.5);
  const [durationWeeks, setDurationWeeks] = useState(4);
  const [hoursPerWeek, setHoursPerWeek] = useState(6);

  const [submitting, setSubmitting] = useState(false);
  const [runningJobId, setRunningJobId] = useState<string | null>(null);
  const [infeasibleHours, setInfeasibleHours] = useState<number | null>(null);
  const [goalError, setGoalError] = useState<string | null>(null);

  const [completingTopicId, setCompletingTopicId] = useState<string | null>(null);
  const [timelineError, setTimelineError] = useState<string | null>(null);
  const [readingTopic, setReadingTopic] = useState<PathTopicItem | null>(null);

  const loadInitial = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [elig, cur] = await Promise.all([
        fetchPathEligibility(classId),
        fetchCurrentLearningPath(classId),
      ]);
      setEligibility(elig);
      setCurrentPath(cur.path);
      setTargetScore(elig.defaults.targetScore);
      setDurationWeeks(elig.defaults.durationWeeks);
      setHoursPerWeek(elig.defaults.hoursPerWeek);
      if (!cur.path && elig.runningJobId) {
        setRunningJobId(elig.runningJobId);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setLoadError(err.message || errorMessage(err.code));
      } else {
        setLoadError('Không thể tải dữ liệu lộ trình học tập.');
      }
    } finally {
      setLoading(false);
    }
  }, [classId]);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  // Polling trạng thái job AI mỗi 2 giây
  useEffect(() => {
    if (!runningJobId) return;
    let active = true;

    const pollOnce = async () => {
      try {
        const res = await fetchPathJobStatus(classId, runningJobId);
        if (!active) return;

        if (res.status === 'succeeded') {
          setRunningJobId(null);
          const [elig, cur] = await Promise.all([
            fetchPathEligibility(classId),
            fetchCurrentLearningPath(classId),
          ]);
          if (!active) return;
          setEligibility(elig);
          setCurrentPath(cur.path);
          setGoalError(null);
        } else if (res.status === 'failed') {
          setRunningJobId(null);
          setGoalError(res.errorCode ? errorMessage(res.errorCode) : MSG_E_LP_04);
        }
      } catch (err) {
        if (!active) return;
        setRunningJobId(null);
        setGoalError(err instanceof ApiError ? err.message || MSG_E_LP_04 : MSG_E_LP_04);
      }
    };

    const timer = window.setInterval(pollOnce, 2000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [classId, runningJobId]);

  const handleSubmitGoal = async (payload: CreatePathPayload) => {
    setSubmitting(true);
    setGoalError(null);
    try {
      const res = await createLearningPath(classId, payload);
      setInfeasibleHours(null);
      setRunningJobId(res.jobId);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'LP_INFEASIBLE') {
          const rec =
            typeof err.data?.recommendedHoursPerWeek === 'number'
              ? err.data.recommendedHoursPerWeek
              : eligibility?.recommendedHoursPerWeek ?? hoursPerWeek + 2;
          setInfeasibleHours(rec);
        } else if (err.code === 'LP_JOB_RUNNING') {
          setInfeasibleHours(null);
          const jobId = typeof err.data?.jobId === 'string' ? err.data.jobId : null;
          if (jobId) {
            setRunningJobId(jobId);
          } else {
            setGoalError('Hệ thống đang xử lý yêu cầu tạo lộ trình trước đó.');
          }
        } else {
          setInfeasibleHours(null);
          setGoalError(err.message || errorMessage(err.code));
        }
      } else {
        setInfeasibleHours(null);
        setGoalError(MSG_E_LP_04);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenReading = (topic: PathTopicItem) => {
    setReadingTopic(topic);
    if (!topic.readingViewed) {
      setCurrentPath((prev) =>
        prev
          ? {
              ...prev,
              topics: prev.topics.map((t) =>
                t.id === topic.id ? { ...t, readingViewed: true } : t,
              ),
            }
          : prev,
      );
      markPathReadingViewed(classId, topic.id).catch(() => {
        // Ghi nhận đã xem tài liệu không chặn việc đọc PDF
      });
    }
  };

  const handleCompleteWeek = async (pathTopicId: string) => {
    setCompletingTopicId(pathTopicId);
    setTimelineError(null);
    try {
      const res = await completePathTopic(classId, pathTopicId);
      setCurrentPath(res.path);
    } catch (err) {
      if (err instanceof ApiError) {
        setTimelineError(err.message || errorMessage(err.code));
      } else {
        setTimelineError('Không thể cập nhật tiến độ tuần. Vui lòng thử lại.');
      }
    } finally {
      setCompletingTopicId(null);
    }
  };

  if (loading) {
    return (
      <div className="rounded-[8px] border border-zinc-200 bg-white p-8 text-center text-sm text-zinc-600">
        Đang tải lộ trình học tập...
      </div>
    );
  }

  if (loadError || !eligibility) {
    return (
      <div className="rounded-[8px] border border-red-200 bg-red-50 p-6 text-center">
        <p className="text-sm text-red-700">
          {loadError ?? 'Không thể tải thông tin lộ trình học tập.'}
        </p>
        <button
          type="button"
          onClick={loadInitial}
          className="mt-3 rounded-[6px] bg-zinc-900 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800"
        >
          Thử lại
        </button>
      </div>
    );
  }

  if (currentPath) {
    return (
      <>
        <PathTimelineScreen
          path={currentPath}
          usedQuota={eligibility.usedQuota}
          quotaLimit={eligibility.quotaLimit}
          tutorAvailable={tutorAvailable}
          chat={chat}
          completingTopicId={completingTopicId}
          actionError={timelineError}
          onOpenReading={handleOpenReading}
          onCompleteWeek={handleCompleteWeek}
        />
        {readingTopic && (
          <PathPdfViewer
            classId={classId}
            materialId={readingTopic.materialId}
            fileName={readingTopic.fileName}
            pageFrom={readingTopic.pageFrom}
            pageTo={readingTopic.pageTo}
            onClose={() => setReadingTopic(null)}
          />
        )}
      </>
    );
  }

  return (
    <PathGoalScreen
      eligibility={eligibility}
      targetScore={targetScore}
      durationWeeks={durationWeeks}
      hoursPerWeek={hoursPerWeek}
      onChangeParams={(next) => {
        setTargetScore(next.targetScore);
        setDurationWeeks(next.durationWeeks);
        setHoursPerWeek(next.hoursPerWeek);
      }}
      onSubmit={handleSubmitGoal}
      submitting={submitting}
      isGenerating={runningJobId !== null}
      infeasibleHours={infeasibleHours}
      onDismissInfeasible={() => setInfeasibleHours(null)}
      errorMessage={goalError}
      onGoToExams={onGoToExams}
    />
  );
}
