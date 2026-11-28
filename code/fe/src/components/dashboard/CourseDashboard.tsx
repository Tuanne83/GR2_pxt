import { useEffect, useState, type ReactNode } from 'react';
import { AppTopNav, type NavUser } from '@/components/layout/AppTopNav';
import type { NotificationBellProps } from '@/components/layout/NotificationBell';
import { CourseCard, type CourseCardData } from '@/components/dashboard/CourseCard';
import { DashboardSidebar, type DeadlineItemData } from '@/components/dashboard/DashboardSidebar';
import { FilterSelect } from '@/components/ui/admin-primitives';

export interface CourseDashboardSidebar {
  title: string;
  deadlines: DeadlineItemData[];
  aiHint: string;
  onContinueChat?: () => void;
}

export interface CourseDashboardProps {
  user: NavUser;
  unreadCount?: number;
  notifications?: NotificationBellProps;
  /** Dòng tóm tắt dưới tiêu đề */
  summary: string;
  courses: CourseCardData[];
  /** Bộ lọc Học kỳ đào tạo (FC.LMSC.KGL.CB.02) */
  semesters?: { value: string; label: string }[];
  semesterId?: string;
  onSemesterChange?: (semesterId: string) => void;
  /** Gọi khi người dùng gõ vào ô tìm — máy chủ lọc theo mã lớp và tên lớp (TD.01) */
  onSearch?: (keyword: string) => void;
  /** Khác `null` nghĩa là không có lớp nào — hiện nguyên văn câu này (TD.04) */
  emptyMessage?: string | null;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  /** Thông báo chuyển hướng, vd bị chặn khỏi lớp (E-LM-07) */
  notice?: string | null;
  onDismissNotice?: () => void;
  /** Cột phụ — chỉ dựng khi có dữ liệu thật */
  sidebar?: CourseDashboardSidebar;
  /** Chiều cao tối thiểu của thẻ: Sinh viên 286px, Giảng viên 314px */
  cardMinHeightClass?: string;
  onEnterCourse?: (course: CourseCardData) => void;
  extraHeader?: ReactNode;
}

/** Khung SCR-02 — Dashboard Lớp học phần, dùng chung cho Sinh viên và Giảng viên (FC.LMSC.KGL) */
export function CourseDashboard({
  user,
  unreadCount,
  notifications,
  summary,
  courses,
  semesters = [],
  semesterId,
  onSemesterChange,
  onSearch,
  emptyMessage,
  loading = false,
  error,
  onRetry,
  notice,
  onDismissNotice,
  sidebar,
  cardMinHeightClass = 'min-h-[286px]',
  onEnterCourse,
}: CourseDashboardProps) {
  const [searchQuery, setSearchQuery] = useState('');

  // Mỗi lần gõ chỉ báo ra ngoài sau 300ms — tránh bắn một lời gọi cho từng phím.
  useEffect(() => {
    const t = window.setTimeout(() => onSearch?.(searchQuery.trim()), 300);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery]);

  return (
    <div className="min-h-screen bg-hust-page font-sans text-hust-ink">
      <AppTopNav
        user={user}
        unreadCount={unreadCount}
        notifications={notifications}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      <main className="mx-auto w-full max-w-[1240px] px-6 pb-12 pt-8">
        {notice && (
          <div
            role="alert"
            className="mb-5 flex items-start justify-between gap-4 rounded-md border border-hust-warningborder bg-hust-warningbg px-4 py-3 text-xs leading-5 text-hust-warningtext"
          >
            <span>{notice}</span>
            <button
              type="button"
              onClick={onDismissNotice}
              className="shrink-0 font-medium underline outline-none hover:opacity-80"
            >
              Đóng
            </button>
          </div>
        )}

        <div className="flex min-h-10 flex-wrap items-center justify-between gap-3">
          <h1 className="text-[22px] font-semibold leading-7">Lớp học phần</h1>
          {semesters.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs leading-4 text-hust-secondary">Học kỳ đào tạo</span>
              <FilterSelect
                label="Học kỳ đào tạo"
                value={semesterId ?? ''}
                onChange={(v) => onSemesterChange?.(v)}
                options={semesters}
                className="min-w-[180px]"
              />
            </div>
          )}
        </div>

        <p className="mt-3 text-[13px] leading-[18px] text-hust-secondary" aria-live="polite">
          {summary}
        </p>

        <div className={sidebar ? 'mt-7 grid gap-5 lg:grid-cols-[1fr_340px]' : 'mt-7'}>
          <section
            aria-label="Danh sách lớp học phần"
            aria-busy={loading}
            className={
              sidebar
                ? 'grid auto-rows-min gap-5 md:grid-cols-2'
                : 'grid auto-rows-min gap-5 md:grid-cols-2 lg:grid-cols-3'
            }
          >
            {error ? (
              <div
                role="alert"
                className="col-span-full flex flex-col items-start gap-3 rounded-lg border border-hust-errorborder bg-hust-errorbg px-6 py-5"
              >
                <p className="text-xs leading-5 text-hust-error">{error}</p>
                {onRetry && (
                  <button
                    type="button"
                    onClick={onRetry}
                    className="rounded-md border border-hust-subtle bg-white px-3 py-1.5 text-xs font-medium hover:bg-hust-support"
                  >
                    Thử lại
                  </button>
                )}
              </div>
            ) : loading && courses.length === 0 ? (
              <>
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    aria-hidden
                    className={`animate-pulse rounded-lg border border-hust-subtle bg-white ${cardMinHeightClass}`}
                  />
                ))}
              </>
            ) : (
              courses.map((c) => (
                <CourseCard key={c.id} course={c} minHeightClass={cardMinHeightClass} onEnter={onEnterCourse} />
              ))
            )}
            {!error && !loading && courses.length === 0 && (
              <div className="col-span-full rounded-lg border border-hust-subtle bg-white px-6 py-12 text-center text-xs leading-5 text-hust-placeholder">
                {emptyMessage ?? 'Chưa có lớp học phần nào trong mục này.'}
              </div>
            )}
          </section>
          {sidebar && (
            <DashboardSidebar
              title={sidebar.title}
              items={sidebar.deadlines}
              aiHint={sidebar.aiHint}
              onContinueChat={sidebar.onContinueChat}
            />
          )}
        </div>
      </main>
    </div>
  );
}
