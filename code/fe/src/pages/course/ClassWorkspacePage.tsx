import { useState, type ReactNode } from 'react';
import { CourseHeader } from '@/components/course/CourseHeader';
import { ClassOverviewPanel } from '@/components/course/ClassOverviewPanel';
import type { ClassWorkspace } from '@/api/workspace';
import { cn } from '@/lib/utils';

/**
 * SCR-03 — Không gian lớp học phần (FC.LMSC.KGL).
 *
 * Thanh tab dựng thẳng từ `ws.tabs`. Quyền sửa lấy từ `ws.canManage` do máy chủ
 * trả — không suy từ vai trò. Tab bị tạm ngưng VẪN hiện (NL.02).
 */

export interface ClassWorkspacePageProps {
  ws: ClassWorkspace;
  activeTab: string;
  onTabChange: (key: string) => void;
  userName: string;
  homeHref: string;
  bell?: ReactNode;
  /** Nội dung theo khóa tab; `tai-lieu` và `danh-muc-chuong` dùng chung một tab */
  panels: Partial<
    Record<
      | 'tai-lieu'
      | 'danh-muc-chuong'
      | 'chuan-dau-ra'
      | 'tro-giang'
      | 'de-trac-nghiem'
      | 'bai-tu-luan'
      | 'lo-trinh',
      ReactNode
    >
  >;
}

function Notice({ tone, children }: { tone: 'info' | 'warn'; children: ReactNode }) {
  return (
    <div
      role="status"
      className={cn(
        'rounded-md border px-4 py-2.5 text-xs leading-5',
        tone === 'warn'
          ? 'border-hust-amberborder bg-hust-amberbg text-hust-warningtext'
          : 'border-hust-infoborder bg-hust-infobg text-hust-info',
      )}
    >
      {children}
    </div>
  );
}

function Placeholder({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-lg border border-hust-subtle bg-white p-10 text-center">
      <p className="text-sm font-semibold text-hust-ink">{title}</p>
      <p className="max-w-[460px] text-xs leading-5 text-hust-secondary">{body}</p>
    </div>
  );
}

export default function ClassWorkspacePage({
  ws,
  activeTab,
  onTabChange,
  userName,
  homeHref,
  bell,
  panels,
}: ClassWorkspacePageProps) {
  const [materialsView, setMaterialsView] = useState<'docs' | 'topics'>('docs');
  const tab = ws.tabs.find((t) => t.key === activeTab) ?? ws.tabs[0];

  let readOnlyNote: string | null = null;
  if (!ws.canManage && ws.membership !== 'student') {
    readOnlyNote =
      ws.status === 'ended'
        ? 'Lớp học phần đã kết thúc — mọi tab ở chế độ chỉ xem.'
        : ws.membership === 'admin'
          ? 'Quản trị viên xem được lớp nhưng không chỉnh sửa nội dung lớp.'
          : 'Bạn không phải giảng viên phụ trách chính lớp này nên chỉ có quyền xem.';
  }

  function renderBody() {
    if (!tab) return <Placeholder title="Lớp học phần chưa có chức năng nào" body="Vui lòng liên hệ quản trị viên." />;

    // NL.02: tab của phân hệ AI đang tắt vẫn bấm vào được, và nói rõ vì sao chưa dùng.
    if (!tab.available) {
      return (
        <Placeholder
          title={`${tab.label} — Tạm ngưng / Bảo trì`}
          body={tab.unavailableMessage ?? 'Phân hệ này hiện chưa khả dụng cho lớp học phần.'}
        />
      );
    }

    switch (tab.key) {
      case 'tong-quan':
        return <ClassOverviewPanel ws={ws} />;
      case 'tai-lieu':
        return (
          <div className="flex flex-1 flex-col gap-4">
            <div
              role="group"
              aria-label="Chế độ xem"
              className="flex w-fit gap-1 rounded-md border border-hust-subtle bg-white p-1"
            >
              {(
                [
                  ['docs', 'Tài liệu'],
                  ['topics', 'Danh mục chương'],
                ] as const
              ).map(([v, label]) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={materialsView === v}
                  onClick={() => setMaterialsView(v)}
                  className={cn(
                    'h-7 rounded px-3 text-xs font-medium leading-4 outline-none focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.15)]',
                    materialsView === v
                      ? 'bg-hust-action text-white'
                      : 'text-hust-secondary hover:bg-hust-support hover:text-hust-ink',
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
            {materialsView === 'docs' ? panels['tai-lieu'] : panels['danh-muc-chuong']}
          </div>
        );
      case 'chuan-dau-ra':
        return panels['chuan-dau-ra'];
      case 'tro-giang':
        return panels['tro-giang'];
      case 'de-trac-nghiem':
        return panels['de-trac-nghiem'];
      case 'bai-tu-luan':
        return panels['bai-tu-luan'];
      case 'lo-trinh':
        return panels['lo-trinh'];
      default:
        return (
          <Placeholder
            title={`${tab.label} đang được hoàn thiện`}
            body="Phân hệ này sẽ có ở các nhịp phát triển tiếp theo. Các chức năng học vụ cốt lõi vẫn hoạt động bình thường."
          />
        );
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-hust-page font-sans">
      <CourseHeader
        courseCode={ws.courseCode}
        courseName={ws.courseName}
        semester={ws.semesterName}
        classCode={ws.classCode}
        userName={userName}
        statusBadge={ws.status === 'ended' ? 'Đã kết thúc' : undefined}
        tabs={ws.tabs}
        activeTab={tab?.key ?? ''}
        onTabChange={onTabChange}
        bell={bell}
        homeHref={homeHref}
        homeLabel="Lớp học phần"
      />
      <main
        id={`course-panel-${tab?.key}`}
        role="tabpanel"
        aria-labelledby={`course-tab-${tab?.key}`}
        className={cn(
          'mx-auto flex w-full flex-1 flex-col gap-4 px-10 py-6',
          tab?.key === 'tro-giang' ? 'max-w-[1440px]' : 'max-w-[1240px]',
        )}
      >
        {readOnlyNote && <Notice tone="info">{readOnlyNote}</Notice>}
        {renderBody()}
      </main>
    </div>
  );
}
