import React from 'react';
import type { ExamAvailability, ExamPurpose, PublishedQuizExamItem } from '@/types/quiz';

export interface StudentExamListPanelProps {
  exams: PublishedQuizExamItem[];
  onStartOrContinueExam: (exam: PublishedQuizExamItem) => void;
  onViewResult: (exam: PublishedQuizExamItem) => void;
  onRefresh?: () => void;
  notice?: string | null;
}

const PURPOSE_LABEL: Record<ExamPurpose, string> = {
  formative_weekly: 'Đánh giá quá trình (Quiz tuần)',
  official_exam: 'Đề thi chính thức',
};

const PURPOSE_BADGE_STYLE: Record<ExamPurpose, string> = {
  formative_weekly: 'border-[#bae6fd] bg-[#f0f9ff] text-[#0369a1]',
  official_exam: 'border-amber-300 bg-amber-50 text-amber-900',
};

const AVAILABILITY_LABEL: Record<ExamAvailability, string> = {
  open: 'Đang mở',
  upcoming: 'Chưa mở',
  closed: 'Đã đóng',
};

const AVAILABILITY_BADGE_STYLE: Record<ExamAvailability, string> = {
  open: 'border-hust-successborder bg-hust-successbg text-hust-success',
  upcoming: 'border-hust-infoborder bg-hust-infobg text-hust-info',
  closed: 'border-hust-subtle bg-hust-page text-hust-placeholder',
};

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const StudentExamListPanel: React.FC<StudentExamListPanelProps> = ({
  exams,
  onStartOrContinueExam,
  onViewResult,
  onRefresh,
  notice,
}) => {
  const renderAction = (exam: PublishedQuizExamItem) => {
    // 1. Có attemptId và resultAvailable=true -> "Xem kết quả"
    if (exam.attemptId && exam.resultAvailable) {
      return (
        <button
          type="button"
          onClick={() => onViewResult(exam)}
          className="rounded-md border border-hust-action bg-white px-4 py-2 text-xs font-semibold text-hust-action hover:bg-hust-support transition-colors"
        >
          Xem kết quả
        </button>
      );
    }

    // 2. attemptStatus=graded (hoặc submitted) nhưng resultAvailable=false -> "Đã nộp, chờ mở kết quả"
    if (
      (exam.attemptStatus === 'graded' || exam.attemptStatus === 'submitted') &&
      !exam.resultAvailable
    ) {
      return (
        <span
          aria-disabled="true"
          className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800"
        >
          Đã nộp, chờ mở kết quả
        </span>
      );
    }

    // 3. availability=open, attemptStatus=in_progress -> "Tiếp tục làm bài"
    if (exam.availability === 'open' && exam.attemptStatus === 'in_progress') {
      return (
        <button
          type="button"
          onClick={() => onStartOrContinueExam(exam)}
          className="rounded-md bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 shadow-sm transition-colors"
        >
          Tiếp tục làm bài
        </button>
      );
    }

    // 4. availability=open, attemptStatus=null -> "Bắt đầu làm bài"
    if (exam.availability === 'open' && exam.attemptStatus === null) {
      return (
        <button
          type="button"
          onClick={() => onStartOrContinueExam(exam)}
          className="rounded-md bg-hust-action px-4 py-2 text-xs font-semibold text-white hover:opacity-90 shadow-sm transition-colors"
        >
          Bắt đầu làm bài
        </button>
      );
    }

    // 5. availability=upcoming -> "Chưa mở"
    if (exam.availability === 'upcoming') {
      return (
        <span
          aria-disabled="true"
          className="inline-flex items-center rounded-md border border-hust-subtle bg-hust-page px-3.5 py-2 text-xs font-medium text-hust-placeholder"
        >
          Chưa mở
        </span>
      );
    }

    // 6. availability=closed, chưa có bài -> "Đã đóng"
    return (
      <span
        aria-disabled="true"
        className="inline-flex items-center rounded-md border border-hust-subtle bg-hust-page px-3.5 py-2 text-xs font-medium text-hust-placeholder"
      >
        Đã đóng
      </span>
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between rounded-lg border border-hust-subtle bg-white px-6 py-4 shadow-sm">
        <div>
          <h2 className="text-base font-bold text-hust-ink">
            Bài kiểm tra trắc nghiệm của lớp
          </h2>
          <p className="mt-0.5 text-xs text-hust-secondary">
            Danh sách các đề kiểm tra đã được giảng viên xuất bản cho lớp học phần.
          </p>
        </div>
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            className="rounded-md border border-hust-subtle bg-white px-3 py-1.5 text-xs font-medium text-hust-secondary hover:bg-hust-support hover:text-hust-ink"
          >
            Làm mới danh sách
          </button>
        )}
      </div>

      {notice && (
        <div
          role="alert"
          className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900"
        >
          {notice}
        </div>
      )}

      {exams.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-hust-subtle bg-white p-10 text-center">
          <p className="text-sm font-semibold text-hust-ink">
            Chưa có đề kiểm tra đã xuất bản
          </p>
          <p className="max-w-md text-xs leading-5 text-hust-secondary">
            Bài kiểm tra trắc nghiệm của lớp sẽ hiển thị tại đây ngay khi giảng viên xuất bản đề.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {exams.map((exam) => (
            <article
              key={exam.id}
              className="flex flex-col justify-between gap-4 rounded-lg border border-hust-subtle bg-white p-5 shadow-sm sm:flex-row sm:items-center"
            >
              <div className="flex flex-col gap-2 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${
                      AVAILABILITY_BADGE_STYLE[exam.availability]
                    }`}
                  >
                    {AVAILABILITY_LABEL[exam.availability]}
                  </span>
                  <span
                    className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${
                      PURPOSE_BADGE_STYLE[exam.purpose]
                    }`}
                  >
                    {PURPOSE_LABEL[exam.purpose]}
                  </span>
                  {exam.attemptStatus === 'in_progress' && (
                    <span className="rounded border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                      • Đang làm dở
                    </span>
                  )}
                </div>

                <h3 className="text-sm font-bold text-hust-ink">{exam.title}</h3>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-hust-secondary">
                  <span>
                    Số lượng: <strong className="text-hust-ink">{exam.questionCount} câu</strong>
                  </span>
                  <span>
                    Thời lượng:{' '}
                    <strong className="text-hust-ink">{exam.durationMinutes} phút</strong>
                  </span>
                  {exam.dueAt && (
                    <span>
                      Hạn nộp: <strong className="text-hust-ink">{formatDateTime(exam.dueAt)}</strong>
                    </span>
                  )}
                  <span>
                    Hạn đóng đề:{' '}
                    <strong className="text-hust-ink">{formatDateTime(exam.closeAt)}</strong>
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 items-center justify-end">
                {renderAction(exam)}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export default StudentExamListPanel;
