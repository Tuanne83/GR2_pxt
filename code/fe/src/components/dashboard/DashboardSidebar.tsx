import sparklesIcon from '@/assets/dashboard/sparkles.svg';
import { cn } from '@/lib/utils';

export interface DeadlineItemData {
  id: string;
  /** Loại việc, in hoa nhỏ: BÀI TỰ LUẬN, QUIZ TUẦN, ... */
  kind: string;
  title: string;
  course: string;
  /** Nhãn hạn: "Hôm nay, 23:59" */
  due: string;
  urgency: 'urgent' | 'soon' | 'later';
}

interface DashboardSidebarProps {
  title: string;
  items: DeadlineItemData[];
  /** Gợi ý hỏi tiếp trong khung Trợ giảng AI môn học */
  aiHint: string;
  onContinueChat?: () => void;
}

const DUE_STYLE: Record<DeadlineItemData['urgency'], string> = {
  urgent: 'bg-hust-errorbg text-hust-error',
  soon: 'bg-hust-amberbg text-hust-warning',
  later: 'bg-hust-support text-hust-secondary',
};

/** Cột bên phải SCR-02: việc sắp đến hạn và lối tắt tới Trợ giảng AI */
export function DashboardSidebar({ title, items, aiHint, onContinueChat }: DashboardSidebarProps) {
  return (
    <aside className="flex flex-col gap-6 self-start rounded-lg border border-hust-subtle bg-white p-5">
      <h2 className="text-sm font-semibold leading-5 text-hust-ink">{title}</h2>

      <ul className="flex flex-col">
        {items.map((item) => (
          <li key={item.id} className="flex flex-col items-start gap-1.5 pb-[18px]">
            <span className="text-[10px] font-medium uppercase leading-[14px] tracking-[0.4px] text-hust-placeholder">
              {item.kind}
            </span>
            <span className="text-[13px] font-medium leading-[18px] text-hust-ink">{item.title}</span>
            <span className="text-xs leading-4 text-hust-secondary">{item.course}</span>
            <span
              className={cn(
                'flex h-[22px] items-center rounded px-2 text-[11px] font-medium leading-[14px]',
                DUE_STYLE[item.urgency]
              )}
            >
              {item.due}
            </span>
          </li>
        ))}
      </ul>

      <div className="flex flex-col gap-2.5 rounded-md border border-hust-subtle bg-hust-page p-3.5">
        <div className="flex h-[18px] items-center gap-[7px]">
          <img src={sparklesIcon} alt="" className="size-3.5" />
          <span className="flex-1 text-xs font-medium leading-[18px] text-hust-ink">Trợ giảng AI môn học</span>
        </div>
        <p className="text-xs italic leading-[18px] text-hust-secondary">{aiHint}</p>
        <button
          type="button"
          onClick={onContinueChat}
          className="w-fit text-left text-xs font-medium leading-[18px] text-hust-ink underline outline-none hover:text-hust-action focus-visible:rounded focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.15)]"
        >
          Tiếp tục trò chuyện
        </button>
      </div>
    </aside>
  );
}
