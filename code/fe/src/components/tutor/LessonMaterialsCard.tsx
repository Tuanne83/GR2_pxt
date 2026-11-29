import pdf1 from '@/assets/tutor/pdf1.svg';
import pdf2 from '@/assets/tutor/pdf2.svg';
import codeIcon from '@/assets/tutor/code.svg';
import checkIcon from '@/assets/tutor/check.svg';

export interface LessonDoc {
  id: string;
  name: string;
  /** vd: "Trang 12–28"; không có thì không hiển thị dòng phụ */
  pages?: string;
  kind: 'pdf' | 'code';
}

interface Props {
  chapterTitle: string;
  docs: LessonDoc[];
  selectedId: string;
  onSelect: (id: string) => void;
  indexedCount: number;
}

/** Cột trái SCR-03: tài liệu bài học + trạng thái đồng bộ RAG */
export function LessonMaterialsCard({ chapterTitle, docs, selectedId, onSelect, indexedCount }: Props) {
  return (
    <div className="flex w-[360px] shrink-0 flex-col gap-5 self-start rounded-lg border border-hust-subtle bg-white p-5">
      <div className="flex flex-col gap-1.5">
        <h2 className="text-sm font-semibold leading-5 text-hust-ink">Nội dung bài học</h2>
        <p className="text-xs leading-[18px] text-hust-placeholder">{chapterTitle}</p>
      </div>

      {docs.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-1.5 rounded border border-dashed border-hust-line py-8 px-4 text-center">
          <p className="text-xs font-medium text-hust-secondary">Chưa có tài liệu nào</p>
          <p className="text-[11px] leading-4 text-hust-placeholder">Học phần chưa có tài liệu được đưa lên kho tri thức.</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-2" aria-label="Tài liệu tham chiếu">
          {docs.map((d) => {
            const active = d.id === selectedId;
            const icon = d.kind === 'code' ? codeIcon : active ? pdf1 : pdf2;
            return (
              <li key={d.id}>
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelect(d.id)}
                  className={`flex w-full items-center gap-2.5 rounded px-3 py-2 text-left outline-none focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.15)] ${
                    active ? 'border-l-2 border-hust-action bg-hust-support' : 'hover:bg-hust-support'
                  }`}
                >
                  <img src={icon} alt="" className="size-[18px] shrink-0" />
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span
                      className={`truncate text-[13px] leading-[18px] ${
                        active ? 'font-medium text-hust-action' : 'text-hust-secondary'
                      }`}
                    >
                      {d.name}
                    </span>
                    {d.pages && <span className="text-[11px] leading-[14px] text-hust-placeholder">{d.pages}</span>}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="flex items-center gap-2 rounded-md border border-hust-subtle bg-hust-page px-3 py-2.5">
        <img src={checkIcon} alt="" className="size-1.5 shrink-0" />
        <p className="flex-1 text-[11px] font-medium leading-4 text-hust-secondary">
          Dữ liệu RAG đồng bộ: {indexedCount}/{docs.length} tài liệu đã index vector
        </p>
      </div>
    </div>
  );
}
