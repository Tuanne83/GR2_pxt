import { useEffect, useState } from 'react';
import { TutorChatPanel } from '@/components/tutor/TutorChatPanel';
import type { TutorChat } from '@/lib/useTutorChat';
import type { LearningPath, PathTopicItem } from '@/types/path';

interface PathTimelineScreenProps {
  path: LearningPath;
  usedQuota: number;
  quotaLimit: number;
  tutorAvailable: boolean;
  chat: TutorChat;
  completingTopicId: string | null;
  actionError: string | null;
  onOpenReading: (topic: PathTopicItem) => void;
  onCompleteWeek: (pathTopicId: string) => void;
}

const STATUS_META: Record<
  PathTopicItem['status'],
  { label: string; badgeClass: string; borderClass: string }
> = {
  completed: {
    label: 'Đã hoàn thành',
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    borderClass: 'border-emerald-200 bg-white',
  },
  learning: {
    label: 'Đang học',
    badgeClass: 'border-blue-200 bg-blue-50 text-blue-700',
    borderClass: 'border-zinc-900 bg-white shadow-sm',
  },
  locked: {
    label: 'Chưa mở khóa',
    badgeClass: 'border-zinc-200 bg-zinc-100 text-zinc-500',
    borderClass: 'border-zinc-200 bg-zinc-50/70',
  },
};

/**
 * `SCR-LP-02` (`FC.LTHT.TDT`) & `SCR-LP-02-D1` (`FC.LTHT.HTG`)
 * Theo dõi lộ trình theo tuần (strictly 3 trạng thái: `locked`, `learning`, `completed`)
 * và Ngăn kéo Hỏi Trợ giảng AI.
 */
export function PathTimelineScreen({
  path,
  usedQuota,
  quotaLimit,
  tutorAvailable,
  chat,
  completingTopicId,
  actionError,
  onOpenReading,
  onCompleteWeek,
}: PathTimelineScreenProps) {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const t of path.topics) {
      if (t.status === 'learning') initial[t.id] = true;
    }
    return initial;
  });

  // Tự mở tuần `learning` mới sau khi sinh viên bấm "Tôi đã hoàn thành tuần này"
  useEffect(() => {
    setExpandedIds((prev) => {
      const next = { ...prev };
      for (const t of path.topics) {
        if (t.status === 'learning') {
          next[t.id] = true;
        } else if (t.status === 'completed' && prev[t.id] === undefined) {
          next[t.id] = false;
        }
      }
      return next;
    });
  }, [path.topics]);

  const [drawerTopic, setDrawerTopic] = useState<PathTopicItem | null>(null);
  const [prefill, setPrefill] = useState<{ text: string; nonce: number } | null>(null);

  useEffect(() => {
    if (!drawerTopic) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerTopic(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerTopic]);

  const remainingQuota = Math.max(0, quotaLimit - usedQuota);
  // `progressPercent` tới từ API (BR-05, tính trong transaction của ai-path-service) —
  // KHÔNG tự suy lại ở đây, chỉ đếm số tuần để hiện nhãn "Hoàn thành X/Y tuần".
  const totalWeeks = path.topics.length;
  const completedWeeks = path.topics.filter((t) => t.status === 'completed').length;
  const progressPercent = Math.round(path.progressPercent);

  const toggleExpand = (topic: PathTopicItem) => {
    if (topic.status === 'locked') return;
    setExpandedIds((prev) => ({ ...prev, [topic.id]: !prev[topic.id] }));
  };

  const openTutorDrawer = (topic: PathTopicItem, question?: string) => {
    setDrawerTopic(topic);
    if (question) {
      setPrefill({ text: question, nonce: Date.now() });
    } else {
      setPrefill({
        text: `Giải thích giúp em trọng tâm của chủ đề "${topic.topicName}" trong tài liệu học tập.`,
        nonce: Date.now(),
      });
    }
  };

  return (
    <div className="space-y-5">
      {/* Đầu trang tóm tắt mục tiêu & tiến độ */}
      <section className="rounded-[8px] border border-zinc-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-zinc-900">
              Lộ trình học tập cá nhân hóa
            </h2>
            <p className="mt-1 text-sm text-zinc-600">
              Mục tiêu:{' '}
              <span className="font-medium text-zinc-900">
                {path.targetScore.toFixed(1)} điểm
              </span>{' '}
              · Thời hạn <span className="font-medium text-zinc-900">{path.durationWeeks} tuần</span>{' '}
              · <span className="font-medium text-zinc-900">{path.hoursPerWeek} giờ/tuần</span>
            </p>
          </div>
          <span className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-medium text-zinc-700">
            Còn {remainingQuota}/{quotaLimit} lượt tạo trong kỳ
          </span>
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-700">
            <span>
              Tiến độ: Hoàn thành {completedWeeks}/{totalWeeks} tuần
            </span>
            <span>{progressPercent}%</span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-zinc-100">
            <div
              className="h-full rounded-full bg-zinc-900 transition-all"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </section>

      {path.status === 'completed' && (
        <div className="rounded-[8px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          Chúc mừng! Bạn đã hoàn thành toàn bộ {totalWeeks} tuần trong lộ trình học tập.
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="rounded-[6px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {actionError}
        </div>
      )}

      {/* Danh sách tuần học (Accordion 3 trạng thái) */}
      <div className="space-y-3">
        {path.topics.map((topic) => {
          const meta = STATUS_META[topic.status];
          const isLocked = topic.status === 'locked';
          const isExpanded = !isLocked && Boolean(expandedIds[topic.id]);
          const isCompleting = completingTopicId === topic.id;

          return (
            <section
              key={topic.id}
              className={`rounded-[8px] border transition-colors ${meta.borderClass}`}
            >
              <button
                type="button"
                disabled={isLocked}
                aria-expanded={isExpanded}
                onClick={() => toggleExpand(topic)}
                className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left disabled:cursor-not-allowed"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                      Tuần {topic.weekNo}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                  </div>
                  <h3 className="mt-1 text-base font-semibold text-zinc-900">
                    {topic.topicName}
                  </h3>
                </div>
                <span className="shrink-0 text-xs font-medium text-zinc-500">
                  {isLocked ? 'Đã khóa' : isExpanded ? 'Thu gọn' : 'Mở rộng'}
                </span>
              </button>

              {isExpanded && (
                <div className="space-y-4 border-t border-zinc-100 px-5 py-4">
                  {/* Nhiệm vụ 1: Đọc tài liệu */}
                  <div className="rounded-[6px] border border-zinc-200 bg-zinc-50/60 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                          Nhiệm vụ 1 · Đọc tài liệu
                        </p>
                        <p className="mt-1 text-sm font-medium text-zinc-900">
                          {topic.fileName ?? 'Tài liệu học tập'} (trang {topic.pageFrom}–
                          {topic.pageTo})
                        </p>
                        {topic.readingViewed && (
                          <p className="mt-0.5 text-xs text-emerald-700">Đã mở xem tài liệu</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenReading(topic)}
                        className="rounded-[6px] border border-zinc-300 bg-white px-3.5 py-2 text-xs font-medium text-zinc-900 hover:bg-zinc-100"
                      >
                        Mở tài liệu trang {topic.pageFrom}
                      </button>
                    </div>
                  </div>

                  {/* Nhiệm vụ 2: Hỏi đáp Trợ giảng AI */}
                  <div className="rounded-[6px] border border-zinc-200 bg-zinc-50/60 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                        Nhiệm vụ 2 · Hỏi đáp Trợ giảng AI
                      </p>
                      {tutorAvailable && (
                        <button
                          type="button"
                          onClick={() => openTutorDrawer(topic)}
                          className="rounded-[6px] bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
                        >
                          Hỏi Trợ giảng về chủ đề này
                        </button>
                      )}
                    </div>

                    {!tutorAvailable ? (
                      <p className="mt-2 text-xs text-zinc-500">
                        Tính năng Trợ giảng AI hiện đang tắt ở lớp học phần này.
                      </p>
                    ) : topic.suggestedQuestions.length > 0 ? (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {topic.suggestedQuestions.map((q) => (
                          <button
                            key={q}
                            type="button"
                            onClick={() => openTutorDrawer(topic, q)}
                            className="rounded-full border border-zinc-300 bg-white px-3 py-1.5 text-left text-xs text-zinc-800 hover:border-zinc-900 hover:bg-zinc-50"
                          >
                            {q}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-2 text-xs text-zinc-600">
                        Bấm nút bên trên để trao đổi trực tiếp với Trợ giảng AI về chủ đề tuần này.
                      </p>
                    )}
                  </div>

                  {/* Nút xác nhận hoàn thành tuần */}
                  {topic.status === 'learning' && (
                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        disabled={isCompleting}
                        onClick={() => onCompleteWeek(topic.id)}
                        className="rounded-[6px] bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isCompleting ? 'Đang cập nhật...' : 'Tôi đã hoàn thành tuần này'}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* SCR-LP-02-D1: Ngăn kéo Trợ giảng AI trượt từ bên phải */}
      {drawerTopic && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/40"
          role="dialog"
          aria-modal="true"
          aria-label={`Trợ giảng AI — ${drawerTopic.topicName}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawerTopic(null);
          }}
        >
          <div className="flex h-full w-full flex-col bg-white shadow-2xl sm:w-[460px]">
            <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3">
              <div className="min-w-0 pr-2">
                <p className="text-xs font-medium text-zinc-500">Tuần {drawerTopic.weekNo}</p>
                <h3 className="truncate text-sm font-semibold text-zinc-900">
                  {drawerTopic.topicName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDrawerTopic(null)}
                className="shrink-0 rounded-[6px] border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
              >
                Đóng
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-hidden">
              <TutorChatPanel
                sessionTitle="Hỏi đáp theo lộ trình"
                messages={chat.messages}
                onSend={chat.send}
                quota={chat.quota}
                streaming={chat.streaming}
                onStop={chat.stop}
                prefillQuestion={prefill}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
