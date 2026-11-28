import { useNavigate } from 'react-router-dom';
import healthyDot from '@/assets/admin/healthy-dot.svg';
import { getInitials } from '@/lib/format';
import { UserMenu } from '@/components/layout/UserMenu';

const SECTIONS = ['Người dùng & Tài khoản', 'Danh mục & Lớp học', 'Cấu hình AI & Hệ thống'] as const;
export type AdminSection = (typeof SECTIONS)[number];

const SECTION_ROUTES: Partial<Record<AdminSection, string>> = {
  'Người dùng & Tài khoản': '/admin/users',
  'Danh mục & Lớp học': '/admin/catalog',
  'Cấu hình AI & Hệ thống': '/admin/config',
};

interface AdminTopNavProps {
  /** Mục đang mở, mặc định là "Người dùng & Tài khoản" */
  activeSection?: AdminSection;
  adminName?: string;
  /** Ký tự hiển thị trong avatar tròn, mặc định "AD" theo Figma */
  avatarLabel?: string;
  onSelectSection?: (section: AdminSection) => void;
}

/** Thanh điều hướng chung của Admin Console (dùng cho mọi màn SCR-AD-*) */
export function AdminTopNav({
  activeSection = SECTIONS[0],
  adminName = 'Quản trị viên Hệ thống',
  avatarLabel,
  onSelectSection,
}: AdminTopNavProps) {
  const navigate = useNavigate();
  const badge =
    avatarLabel ?? (adminName === 'Quản trị viên Hệ thống' ? 'AD' : getInitials(adminName, 'last2'));

  return (
    <header className="flex h-14 items-center justify-between border-b border-hust-subtle bg-white px-8">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <span className="size-4 bg-hust-action" aria-hidden />
          <span className="text-sm font-semibold leading-5 text-hust-ink">AI Learning Platform</span>
        </div>
        <span className="h-4 w-px bg-hust-subtle" aria-hidden />
        <span className="rounded bg-hust-action px-2 py-0.5 text-[11px] font-bold leading-4 text-white">
          ADMIN CONSOLE
        </span>
        <nav className="flex items-center gap-5" aria-label="Phân hệ quản trị">
          {SECTIONS.map((label) => {
            const active = label === activeSection;
            return (
              <button
                key={label}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  onSelectSection?.(label);
                  const target = SECTION_ROUTES[label];
                  if (target && !active) navigate(target);
                }}
                className={
                  active
                    ? 'relative flex h-14 items-center text-[13px] font-semibold leading-5 text-hust-action outline-none after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-hust-action focus-visible:text-hust-ink'
                    : 'flex h-14 items-center text-[13px] font-medium leading-5 text-hust-secondary outline-none hover:text-hust-ink focus-visible:text-hust-ink'
                }
              >
                {label}
              </button>
            );
          })}
        </nav>
      </div>
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5">
          <img src={healthyDot} alt="" className="size-2" />
          <span className="text-xs leading-4 text-hust-success">Hệ thống: Bình thường</span>
        </div>
        <UserMenu name={adminName} avatarLabel={badge} variant="compact" />
      </div>
    </header>
  );
}
