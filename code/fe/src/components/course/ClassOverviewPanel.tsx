import { AI_MODULE_LABEL, type AiFlagKey, type ClassMember, type ClassWorkspace } from '@/api/workspace';
import { getInitials } from '@/lib/format';
import { cn } from '@/lib/utils';

/** Tab *Tổng quan & Thành viên* của SCR-03 (FC.LMSC.KGL.CB.05) */

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-[11px] font-medium leading-4 text-hust-placeholder">{label}</dt>
      <dd className="text-[13px] leading-5 text-hust-ink">{value}</dd>
    </div>
  );
}

function MemberRow({ m, role }: { m: ClassMember; role?: string }) {
  return (
    <li className="flex items-center gap-3 border-b border-hust-support px-5 py-2.5 last:border-b-0">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-hust-line bg-hust-subtle text-[11px] font-semibold text-hust-secondary">
        {getInitials(m.fullName)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-medium leading-5 text-hust-ink">{m.fullName}</p>
        <p className="truncate text-xs leading-4 text-hust-secondary">{m.email}</p>
      </div>
      {role && (
        <span className="flex h-5 items-center rounded bg-hust-support px-2 text-[11px] font-medium text-hust-secondary">
          {role}
        </span>
      )}
      <span className="font-mono text-xs leading-4 text-hust-secondary">{m.loginCode}</span>
    </li>
  );
}

export function ClassOverviewPanel({ ws }: { ws: ClassWorkspace }) {
  const flags = Object.keys(ws.aiFlags) as AiFlagKey[];

  return (
    <div className="grid flex-1 items-start gap-6 lg:grid-cols-[360px_1fr]">
      <section aria-label="Thông tin lớp học phần" className="flex flex-col gap-5 rounded-lg border border-hust-subtle bg-white p-5">
        <h2 className="text-sm font-semibold leading-5 text-hust-ink">Thông tin lớp học phần</h2>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3.5">
          <Info label="Môn học" value={`${ws.courseCode} — ${ws.courseName}`} />
          <Info label="Số tín chỉ" value={`${ws.credits} tín chỉ`} />
          <Info label="Khoa / Viện" value={ws.departmentName} />
          <Info label="Học kỳ" value={ws.semesterName} />
          <Info label="Lịch học" value={ws.schedule || 'Chưa có lịch học'} />
          <Info label="Phòng học" value={ws.room || '—'} />
          <Info label="Sĩ số" value={`${ws.enrolledCount}/${ws.maxStudents} sinh viên`} />
          <Info label="Trạng thái" value={ws.status === 'active' ? 'Đang hoạt động' : 'Đã kết thúc'} />
        </dl>

        <div className="flex flex-col gap-2 border-t border-hust-support pt-4">
          <h3 className="text-xs font-semibold leading-4 text-hust-ink">Phân hệ AI của lớp</h3>
          <ul className="flex flex-col gap-1.5">
            {flags.map((k) => (
              <li key={k} className="flex items-center justify-between text-xs leading-4">
                <span className="text-hust-secondary">{AI_MODULE_LABEL[k]}</span>
                <span
                  className={cn(
                    'flex h-5 items-center rounded px-2 text-[11px] font-medium',
                    ws.aiFlags[k]
                      ? 'bg-hust-successbg text-hust-success'
                      : 'bg-hust-support text-hust-placeholder',
                  )}
                >
                  {ws.aiFlags[k] ? 'Đang bật' : 'Tạm ngưng'}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-label="Thành viên lớp" className="flex flex-col overflow-hidden rounded-lg border border-hust-subtle bg-white">
        <div className="flex h-12 items-center justify-between border-b border-hust-subtle px-5">
          <h2 className="text-sm font-semibold leading-5 text-hust-ink">Thành viên lớp</h2>
          <span className="text-xs leading-4 text-hust-secondary">
            1 giảng viên • {ws.students.length} sinh viên
          </span>
        </div>
        <ul>
          <MemberRow m={ws.instructor} role="Giảng viên phụ trách" />
          {ws.students.map((s) => (
            <MemberRow key={s.id} m={s} />
          ))}
        </ul>
        {ws.students.length === 0 && (
          <p className="px-5 py-8 text-center text-xs leading-5 text-hust-placeholder">
            Lớp chưa có sinh viên nào ghi danh.
          </p>
        )}
      </section>
    </div>
  );
}
