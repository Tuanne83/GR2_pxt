import calendarIcon from '@/assets/dashboard/calendar.svg';
import botIcon from '@/assets/dashboard/bot.svg';
import arrowIcon from '@/assets/dashboard/arrow.svg';
import { cn } from '@/lib/utils';

export interface CourseCardData {
  id: string;
  /** Mã môn học, ví dụ IT3070 */
  code: string;
  credits: number;
  title: string;
  /** Dòng phụ dưới tên môn: mã lớp, giảng viên hoặc học kỳ */
  meta: string;
  schedule: string;
  /** Trạng thái lớp học phần để lọc theo tab (mặc định 'active') */
  status?: 'active' | 'archived';
  /** Các dòng thông tin thêm (sĩ số, tình trạng bài nộp, ...) */
  lines?: string[];
  /** Tiến độ lộ trình AI của sinh viên */
  progress?: { label: string; percent: number };
  /** Cảnh báo việc cần làm — đỏ: sắp đến hạn, vàng: chờ duyệt điểm */
  alert?: { tone: 'error' | 'warning'; text: string };
  /** Cờ rủi ro (Giảng viên): sinh viên cần trợ giúp */
  flag?: string;
  aiLabel: string;
  /** Huy hiệu các phân hệ AI đang khả dụng thật cho lớp (máy chủ đã lọc sẵn) */
  aiBadges?: string[];
}

interface CourseCardProps {
  course: CourseCardData;
  /** Chiều cao tối thiểu để các thẻ cùng hàng thẳng nhau */
  minHeightClass?: string;
  onEnter?: (course: CourseCardData) => void;
}

/** Thẻ lớp học phần ở SCR-02 — dùng chung cho Sinh viên và Giảng viên */
export function CourseCard({ course, minHeightClass = 'min-h-[286px]', onEnter }: CourseCardProps) {
  const border =
    course.alert?.tone === 'error'
      ? 'border-hust-errorborder'
      : course.alert?.tone === 'warning'
        ? 'border-hust-amberborder'
        : 'border-hust-subtle';

  const progressPct = course.progress
    ? Math.min(100, Math.max(0, Number.isFinite(course.progress.percent) ? course.progress.percent : 0))
    : 0;

  return (
    <article
      className={cn(
        'flex flex-col rounded-lg border bg-white shadow-[0_1px_1px_rgba(0,0,0,0.03)] transition-shadow hover:border-hust-muted hover:shadow-[0_4px_6px_rgba(0,0,0,0.05)]',
        border,
        minHeightClass
      )}
    >
      <div className="flex flex-col gap-2 border-b border-hust-support px-5 pb-3 pt-4">
        <div className="flex h-[22px] items-center gap-2">
          <span className="flex-1 font-mono text-xs font-medium leading-4 text-hust-secondary">{course.code}</span>
          {course.status === 'archived' && (
            <span className="flex h-[22px] items-center rounded border border-hust-line px-2 text-[11px] font-medium leading-[14px] text-hust-secondary">
              Đã kết thúc
            </span>
          )}
          <span className="flex h-[22px] items-center rounded bg-hust-support px-2 text-[11px] font-medium leading-[14px] text-hust-ink">
            {course.credits} Tín chỉ
          </span>
        </div>
        <h3 className="text-base font-semibold leading-[22px] text-hust-ink">{course.title}</h3>
        <p className="text-xs leading-4 text-hust-placeholder">{course.meta}</p>
      </div>

      <div className="flex flex-1 flex-col gap-2.5 px-5 py-3.5">
        <div className="flex h-[18px] items-center gap-1.5">
          <img src={calendarIcon} alt="" className="size-3.5" />
          <span className="flex-1 text-xs leading-4 text-hust-secondary">{course.schedule}</span>
        </div>

        {course.lines?.map((line, idx) => (
          <p key={`${course.id}-line-${idx}`} className="text-xs leading-[18px] text-hust-secondary">
            {line}
          </p>
        ))}

        {course.progress && (
          <div className="flex flex-col gap-2.5">
            <p className="text-xs leading-[18px] text-hust-secondary">{course.progress.label}</p>
            <div
              role="progressbar"
              aria-valuenow={progressPct}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-1 overflow-hidden rounded-sm bg-hust-subtle"
            >
              <div className="h-1 rounded-sm bg-hust-action" style={{ width: `${progressPct}%` }} />
            </div>
          </div>
        )}

        {course.alert && (
          <div
            className={cn(
              'rounded border px-2.5 py-1.5',
              course.alert.tone === 'error'
                ? 'border-hust-errorborder bg-hust-errorbg'
                : 'border-hust-amberborder bg-hust-amberbg'
            )}
          >
            <p
              className={cn(
                'text-xs font-semibold leading-[18px]',
                course.alert.tone === 'error' ? 'text-hust-error' : 'text-hust-warning'
              )}
            >
              {course.alert.text}
            </p>
          </div>
        )}

        {course.aiBadges && course.aiBadges.length > 0 && (
          <ul aria-label="Phân hệ AI đang bật" className="flex flex-wrap gap-1.5">
            {course.aiBadges.map((b) => (
              <li
                key={b}
                className="flex h-[22px] items-center rounded border border-hust-infoborder bg-hust-infobg px-2 text-[11px] font-medium leading-[14px] text-hust-info"
              >
                {b}
              </li>
            ))}
          </ul>
        )}

        {course.flag && (
          <span className="flex h-[22px] w-fit items-center rounded border border-hust-errorborder bg-hust-errorbg px-2 text-[11px] font-medium leading-[14px] text-hust-error">
            {course.flag}
          </span>
        )}
      </div>

      <div className="flex h-[60px] items-center gap-2.5 px-5 pb-4 pt-3">
        <div className="flex h-5 min-w-0 flex-1 items-center gap-1.5">
          <img src={botIcon} alt="" className="size-[13px]" />
          <span className="flex-1 truncate text-xs leading-4 text-hust-secondary">{course.aiLabel}</span>
        </div>
        <button
          type="button"
          onClick={() => onEnter?.(course)}
          className="flex h-8 items-center gap-1.5 rounded bg-hust-action px-3.5 text-xs font-medium leading-4 text-white outline-none hover:opacity-90 focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.25)]"
        >
          {course.status === 'archived' ? 'Xem lớp học' : 'Vào lớp học'}
          <img src={arrowIcon} alt="" className="size-3" />
        </button>
      </div>
    </article>
  );
}
