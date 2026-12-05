import { useEffect, useState, type FormEvent } from 'react';
import type { CreatePathPayload, PathEligibility } from '@/types/path';

interface PathGoalScreenProps {
  eligibility: PathEligibility;
  targetScore: number;
  durationWeeks: number;
  hoursPerWeek: number;
  onChangeParams: (next: {
    targetScore: number;
    durationWeeks: number;
    hoursPerWeek: number;
  }) => void;
  onSubmit: (payload: CreatePathPayload) => void;
  submitting: boolean;
  isGenerating: boolean;
  infeasibleHours: number | null;
  onDismissInfeasible: () => void;
  errorMessage: string | null;
  onGoToExams?: () => void;
}

const MSG_E_LP_01 =
  'Bạn chưa có đủ dữ liệu đánh giá năng lực. Vui lòng hoàn thành ít nhất 01 bài kiểm tra trắc nghiệm trong lớp học phần này để AI có thể thiết kế lộ trình phù hợp.';
const MSG_NO_MATERIAL =
  'Lớp học phần chưa có đủ học liệu để AI lập lộ trình học tập.';
const MSG_E_LP_03 =
  'Bạn đã sử dụng hết 3 lượt tạo lộ trình học tập trong học kỳ này.';
const MSG_E_LP_02_BOUNDS =
  'Thông số mục tiêu không hợp lệ. Vui lòng nhập điểm từ 5.0–10.0, thời hạn 1–16 tuần và thời lượng 1–40 giờ/tuần.';

/**
 * `SCR-LP-01` (`FC.LTHT.TMT`) — Màn hình Kiểm tra điều kiện tiên quyết,
 * Thiết lập mục tiêu học tập & Chờ AI sinh lộ trình.
 */
export function PathGoalScreen({
  eligibility,
  targetScore,
  durationWeeks,
  hoursPerWeek,
  onChangeParams,
  onSubmit,
  submitting,
  isGenerating,
  infeasibleHours,
  onDismissInfeasible,
  errorMessage,
  onGoToExams,
}: PathGoalScreenProps) {
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    setValidationError(null);
  }, [targetScore, durationWeeks, hoursPerWeek]);

  const remainingQuota = Math.max(0, eligibility.quotaLimit - eligibility.usedQuota);

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (
      Number.isNaN(targetScore) ||
      targetScore < 5.0 ||
      targetScore > 10.0 ||
      Number.isNaN(durationWeeks) ||
      !Number.isInteger(durationWeeks) ||
      durationWeeks < 1 ||
      durationWeeks > 16 ||
      Number.isNaN(hoursPerWeek) ||
      !Number.isInteger(hoursPerWeek) ||
      hoursPerWeek < 1 ||
      hoursPerWeek > 40
    ) {
      setValidationError(MSG_E_LP_02_BOUNDS);
      return;
    }
    setValidationError(null);
    onSubmit({
      targetScore,
      durationWeeks,
      hoursPerWeek,
      acknowledgedInfeasible: false,
    });
  };

  // Trạng thái 3: Đang chờ AI sinh lộ trình (polling 2s)
  if (isGenerating) {
    return (
      <section
        className="mx-auto max-w-2xl rounded-[8px] border border-zinc-200 bg-white p-8 text-center shadow-sm"
        aria-live="polite"
      >
        <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-zinc-200 border-t-zinc-900" />
        <h2 className="text-lg font-semibold text-zinc-900">
          Đang khởi tạo lộ trình học tập cá nhân hóa
        </h2>
        <p className="mt-2 text-sm text-zinc-600">
          AI đang phân tích kết quả học tập, đối chiếu học liệu và phân bổ kế hoạch theo từng tuần.
          Vui lòng đợi trong giây lát...
        </p>
        <p className="mt-3 text-xs text-zinc-500">
          Mục tiêu: {targetScore.toFixed(1)} điểm · {durationWeeks} tuần · {hoursPerWeek} giờ/tuần
        </p>
      </section>
    );
  }

  // Trạng thái 1: Chưa đủ điều kiện tiên quyết
  if (!eligibility.eligible) {
    const reason = eligibility.blockedReason;
    let title = 'Chưa thể tạo lộ trình học tập';
    let description = MSG_E_LP_01;
    let showExamCta = false;

    if (reason === 'E-LP-01') {
      title = 'Cần hoàn thành ít nhất 01 bài kiểm tra trắc nghiệm';
      description = MSG_E_LP_01;
      showExamCta = true;
    } else if (reason === 'NO_MATERIAL' || reason === 'NO_TOPIC') {
      title = 'Lớp học phần chưa đủ học liệu';
      description = MSG_NO_MATERIAL;
    } else if (reason === 'E-LP-03') {
      title = 'Đã hết lượt tạo lộ trình trong học kỳ';
      description = MSG_E_LP_03;
    }

    return (
      <section className="mx-auto max-w-2xl rounded-[8px] border border-amber-200 bg-amber-50/60 p-6">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-zinc-900">{title}</h2>
            <span className="rounded-full border border-zinc-300 bg-white px-3 py-1 text-xs font-medium text-zinc-700">
              Còn {remainingQuota}/{eligibility.quotaLimit} lượt tạo trong kỳ
            </span>
          </div>
          <p className="text-sm leading-relaxed text-zinc-700">{description}</p>
          {showExamCta && onGoToExams && (
            <div className="pt-2">
              <button
                type="button"
                onClick={onGoToExams}
                className="rounded-[6px] bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
              >
                Làm bài kiểm tra ngay
              </button>
            </div>
          )}
        </div>
      </section>
    );
  }

  // Trạng thái 2: Biểu mẫu thiết lập mục tiêu học tập
  const activeError = validationError ?? errorMessage;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <section className="rounded-[8px] border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-100 pb-4">
          <div>
            <h2 className="text-lg font-semibold text-zinc-900">
              Thiết lập lộ trình học tập AI
            </h2>
            <p className="mt-1 text-sm text-zinc-600">
              Hệ thống đã phân tích {eligibility.attemptCount} bài kiểm tra (điểm trung bình{' '}
              <span className="font-medium text-zinc-900">
                {eligibility.averageScore.toFixed(1)}
              </span>
              , {eligibility.weakTopicCount} chủ đề cần củng cố).
            </p>
          </div>
          <span className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-medium text-zinc-700">
            Còn {remainingQuota}/{eligibility.quotaLimit} lượt tạo trong kỳ
          </span>
        </div>

        <form onSubmit={handleFormSubmit} className="mt-5 space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="ltht-target-score"
                className="block text-sm font-medium text-zinc-800"
              >
                Điểm mục tiêu (5.0–10.0)
              </label>
              <input
                id="ltht-target-score"
                type="number"
                step="0.5"
                min={5}
                max={10}
                value={Number.isNaN(targetScore) ? '' : targetScore}
                onChange={(e) =>
                  onChangeParams({
                    targetScore: parseFloat(e.target.value),
                    durationWeeks,
                    hoursPerWeek,
                  })
                }
                className="mt-1.5 w-full rounded-[6px] border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="ltht-duration-weeks"
                className="block text-sm font-medium text-zinc-800"
              >
                Thời hạn (1–16 tuần)
              </label>
              <input
                id="ltht-duration-weeks"
                type="number"
                step="1"
                min={1}
                max={16}
                value={Number.isNaN(durationWeeks) ? '' : durationWeeks}
                onChange={(e) =>
                  onChangeParams({
                    targetScore,
                    durationWeeks: parseInt(e.target.value, 10),
                    hoursPerWeek,
                  })
                }
                className="mt-1.5 w-full rounded-[6px] border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="ltht-hours-per-week"
                className="block text-sm font-medium text-zinc-800"
              >
                Thời lượng (1–40 giờ/tuần)
              </label>
              <input
                id="ltht-hours-per-week"
                type="number"
                step="1"
                min={1}
                max={40}
                value={Number.isNaN(hoursPerWeek) ? '' : hoursPerWeek}
                onChange={(e) =>
                  onChangeParams({
                    targetScore,
                    durationWeeks,
                    hoursPerWeek: parseInt(e.target.value, 10),
                  })
                }
                className="mt-1.5 w-full rounded-[6px] border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
            </div>
          </div>

          {activeError && (
            <div
              role="alert"
              className="rounded-[6px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {activeError}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-[6px] bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Đang gửi yêu cầu...' : 'Tạo lộ trình AI'}
            </button>
          </div>
        </form>
      </section>

      {/* Hộp thoại cảnh báo khả thi (409 LP_INFEASIBLE) */}
      {infeasibleHours !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ltht-infeasible-title"
        >
          <div className="w-full max-w-md rounded-[8px] border border-zinc-200 bg-white p-6 shadow-xl">
            <h3 id="ltht-infeasible-title" className="text-base font-semibold text-zinc-900">
              Thời lượng học tập hiện tại có thể chưa đủ
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600">
              Với mục tiêu {targetScore.toFixed(1)} điểm trong {durationWeeks} tuần, hệ thống khuyến
              nghị bạn nên dành tối thiểu{' '}
              <span className="font-semibold text-zinc-900">{infeasibleHours} giờ/tuần</span> để
              đạt hiệu quả tốt nhất.
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  onChangeParams({
                    targetScore,
                    durationWeeks,
                    hoursPerWeek: infeasibleHours,
                  });
                  onDismissInfeasible();
                }}
                className="rounded-[6px] border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50"
              >
                Điều chỉnh lên {infeasibleHours} giờ/tuần
              </button>
              <button
                type="button"
                onClick={() =>
                  onSubmit({
                    targetScore,
                    durationWeeks,
                    hoursPerWeek,
                    acknowledgedInfeasible: true,
                  })
                }
                className="rounded-[6px] bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
              >
                Vẫn tiếp tục tạo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
