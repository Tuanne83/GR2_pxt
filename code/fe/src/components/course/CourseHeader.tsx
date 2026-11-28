import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import bookIcon from '@/assets/tutor/book.svg';
import bellIcon from '@/assets/tutor/bell.svg';
import botTabIcon from '@/assets/tutor/bot-tab.svg';
import penIcon from '@/assets/tutor/pen.svg';
import testIcon from '@/assets/tutor/test.svg';
import targetIcon from '@/assets/tutor/target.svg';
import folderIcon from '@/assets/tutor/folder.svg';
import checkIcon from '@/assets/tutor/check.svg';
import activeIcon from '@/assets/tutor/active.svg';
import pinIcon from '@/assets/tutor/pin.svg';
import { UserMenu } from '@/components/layout/UserMenu';

export type CourseTabId = 'tutor' | 'essay' | 'quiz' | 'roadmap' | 'materials';

/** Tab động do máy chủ trả về (`ClassWorkspace.tabs`) */
export interface HeaderTabItem {
  key: string;
  label: string;
  /** Sai nghĩa là phân hệ AI đang tạm ngưng — VẪN hiện tab kèm nhãn (FC.LMSC.KGL.NL.02) */
  available?: boolean;
}

export interface CourseHeaderProps {
  courseCode: string;
  courseName: string;
  semester: string;
  classCode: string;
  /** Không truyền thì ẩn thanh tiến độ (chưa có nguồn dữ liệu thật) */
  progress?: number;
  userName: string;
  pendingAssignments?: number;
  activeTab: string;
  /** Khai báo dạng phương thức để `Dispatch<SetStateAction<CourseTabId>>` vẫn gán được */
  onTabChange?(tab: string): void;
  /** Có `tabs` thì dựng thanh tab từ danh sách này thay cho 5 tab Figma cố định */
  tabs?: HeaderTabItem[];
  /** Nhãn trạng thái cạnh học kỳ, vd *Đã kết thúc* */
  statusBadge?: string;
  /** Thay chuông tĩnh bằng chuông có hộp thư */
  bell?: ReactNode;
  homeHref?: string;
  homeLabel?: string;
}

const TAB_ICONS: Record<string, string> = {
  'tong-quan': pinIcon,
  'tai-lieu': folderIcon,
  'chuan-dau-ra': checkIcon,
  'de-trac-nghiem': testIcon,
  'bai-tu-luan': penIcon,
  'lo-trinh': targetIcon,
  'tro-giang': botTabIcon,
  'bao-cao': activeIcon,
};

const TABS: { id: CourseTabId; label: string; icon: string }[] = [
  { id: 'tutor', label: 'Trợ giảng AI (RAG)', icon: botTabIcon },
  { id: 'essay', label: 'Chấm tự luận Barem', icon: penIcon },
  { id: 'quiz', label: 'Đề trắc nghiệm AI', icon: testIcon },
  { id: 'roadmap', label: 'Lộ trình cá nhân hóa', icon: targetIcon },
  { id: 'materials', label: 'Tài liệu & Bài giảng', icon: folderIcon },
];

/** Nav toàn cục + header lớp học phần + tab (SCR-03, FC.LMSC.KGL) */
export function CourseHeader({
  courseCode,
  courseName,
  semester,
  classCode,
  progress,
  userName,
  pendingAssignments = 0,
  activeTab,
  onTabChange,
  tabs: dynamicTabs,
  statusBadge,
  bell,
  homeHref = '/student/courses',
  homeLabel = 'Khóa học',
}: CourseHeaderProps) {
  const pct = progress === undefined ? null : Math.min(100, Math.max(0, progress));
  const tabs: (HeaderTabItem & { icon: string })[] = dynamicTabs
    ? dynamicTabs.map((t) => ({ ...t, icon: TAB_ICONS[t.key] ?? folderIcon }))
    : TABS.map((t) => ({ key: t.id, label: t.label, icon: t.icon, available: true }));

  return (
    <>
      <header className="flex h-14 items-center justify-between border-b border-hust-subtle bg-white px-10">
        <div className="flex h-8 items-center gap-5">
          <div className="flex h-8 items-center gap-2">
            <span className="flex size-4 items-center justify-center rounded-sm bg-hust-action">
              <img src={bookIcon} alt="" className="size-[11px]" />
            </span>
            <span className="text-sm font-semibold leading-5 text-hust-ink">AI Learning Platform</span>
          </div>
          <span className="h-4 w-px bg-hust-subtle" aria-hidden />
          <nav aria-label="Breadcrumb" className="flex items-center gap-2.5 text-[13px] leading-[18px]">
            <Link to={homeHref} className="font-medium text-hust-secondary hover:text-hust-ink">
              {homeLabel}
            </Link>
            <span className="text-hust-placeholder" aria-hidden>
              /
            </span>
            <span className="font-medium text-hust-secondary" aria-current="page">
              {courseCode}: {courseName}
            </span>
          </nav>
        </div>
        <div className="flex h-8 items-center gap-3">
          {bell ?? (
            <button
              type="button"
              aria-label="Thông báo"
              className="size-8 rounded-md outline-none hover:bg-hust-support focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.15)]"
            >
              <img src={bellIcon} alt="" className="size-8" />
            </button>
          )}
          <UserMenu name={userName} variant="compact" />
        </div>
      </header>

      <section className="flex h-20 items-center justify-between border-b border-hust-subtle bg-white px-10">
        <div className="flex flex-col gap-1.5">
          <div className="flex h-5 items-center gap-3">
            <span className="flex h-5 items-center rounded bg-hust-support px-2 text-[11px] font-semibold leading-4 text-hust-secondary">
              {semester}
            </span>
            <span className="text-xs leading-4 text-hust-placeholder">Mã lớp: {classCode}</span>
            {statusBadge && (
              <span className="flex h-5 items-center rounded border border-hust-line px-2 text-[11px] font-medium leading-4 text-hust-secondary">
                {statusBadge}
              </span>
            )}
          </div>
          <h1 className="text-xl font-bold leading-7 tracking-[-0.4px] text-hust-ink">
            {courseCode} — {courseName}
          </h1>
        </div>
        {pct !== null && (
        <div className="flex items-center gap-3">
          <span className="text-xs font-medium leading-[18px] text-hust-secondary">Tiến độ học tập: {pct}%</span>
          <div
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Tiến độ học tập"
            className="h-1.5 w-[120px] overflow-hidden rounded-[3px] bg-hust-support"
          >
            <div className="h-1.5 rounded-[3px] bg-hust-action" style={{ width: `${pct}%` }} />
          </div>
        </div>
        )}
      </section>

      <div role="tablist" aria-label="Chức năng lớp học phần" className="flex h-12 items-center gap-8 overflow-x-auto border-b border-hust-subtle bg-white px-10">
        {tabs.map((t) => {
          const active = t.key === activeTab;
          const paused = t.available === false;
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              id={`course-tab-${t.key}`}
              aria-controls={`course-panel-${t.key}`}
              aria-selected={active}
              onClick={() => onTabChange?.(t.key)}
              className={`flex h-12 items-center gap-2 text-sm leading-5 outline-none focus-visible:shadow-[inset_0_0_0_2px_rgba(24,24,27,0.25)] ${
                active
                  ? 'border-b-2 border-hust-action font-semibold text-hust-action'
                  : paused
                    ? 'font-normal text-hust-placeholder hover:text-hust-secondary'
                    : 'font-normal text-hust-secondary hover:text-hust-ink'
              }`}
            >
              <img src={t.icon} alt="" className="size-4" />
              {t.label}
              {paused && (
                <span className="flex h-5 items-center rounded border border-hust-amberborder bg-hust-amberbg px-1.5 text-[11px] font-medium leading-4 text-hust-warning">
                  Tạm ngưng / Bảo trì
                </span>
              )}
              {t.key === 'essay' && pendingAssignments > 0 && (
                <span className="flex h-5 items-center rounded bg-hust-support px-1.5 text-[11px] font-medium leading-4 text-hust-secondary">
                  {pendingAssignments} bài cần nộp
                </span>
              )}
            </button>
          );
        })}
      </div>
    </>
  );
}
