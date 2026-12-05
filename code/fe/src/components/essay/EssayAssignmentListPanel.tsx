import React from 'react';
import type { EssayAssignment } from '@/types/essay';
import {
  ESSAY_ASSIGNMENT_BADGE_STYLE,
  ESSAY_ASSIGNMENT_STATUS_LABEL,
  formatDateTimeVi,
} from './essayHelpers';

export interface EssayAssignmentListPanelProps {
  role: 'instructor' | 'student';
  canManage?: boolean;
  assignments: EssayAssignment[];
  onRefresh?: () => void;
  onCreateAssignment?: () => void;
  onEditAssignment?: (assignment: EssayAssignment) => void;
  onOpenGrading?: (assignment: EssayAssignment) => void;
  onOpenStudentAssignment?: (assignment: EssayAssignment) => void;
}

export const EssayAssignmentListPanel: React.FC<EssayAssignmentListPanelProps> = ({
  role,
  canManage = role === 'instructor',
  assignments,
  onRefresh,
  onCreateAssignment,
  onEditAssignment,
  onOpenGrading,
  onOpenStudentAssignment,
}) => {
  if (role === 'student') {
    const visible = assignments.filter((a) => a.status !== 'draft');

    return (
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-hust-subtle bg-white p-5 shadow-sm">
          <div>
            <h2 className="text-base font-semibold text-hust-ink">Bài tập tự luận</h2>
            <p className="mt-1 text-xs text-hust-secondary">
              Soạn bài trực tiếp (tự động lưu nháp mỗi 30 giây) hoặc tải tệp PDF, theo dõi trạng thái chấm và xem điểm theo từng tiêu chí barem.
            </p>
          </div>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="rounded-md border border-hust-subtle bg-white px-3 py-1.5 text-xs font-medium text-hust-secondary hover:bg-hust-support"
            >
              Làm mới
            </button>
          )}
        </div>

        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-hust-subtle bg-white p-10 text-center shadow-sm">
            <p className="text-sm font-semibold text-hust-ink">
              Chưa có bài tập tự luận nào được xuất bản
            </p>
            <p className="max-w-md text-xs leading-5 text-hust-secondary">
              Bài tập tự luận của lớp sẽ hiển thị tại đây ngay khi giảng viên xuất bản đề bài.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {visible.map((item) => (
              <article
                key={item.id}
                className="flex flex-col justify-between gap-4 rounded-lg border border-hust-subtle bg-white p-5 shadow-sm sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${
                        ESSAY_ASSIGNMENT_BADGE_STYLE[item.status]
                      }`}
                    >
                      {ESSAY_ASSIGNMENT_STATUS_LABEL[item.status]}
                    </span>
                    {item.scoresPublishedAt && (
                      <span className="rounded border border-hust-successborder bg-hust-successbg px-2 py-0.5 text-[11px] font-semibold text-hust-success">
                        Đã công bố điểm
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-bold text-hust-ink">{item.title}</h3>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-hust-secondary">
                    <span>
                      Hạn nộp: <strong className="text-hust-ink">{formatDateTimeVi(item.dueAt)}</strong>
                    </span>
                    <span>
                      Hạn đóng cổng:{' '}
                      <strong className="text-hust-ink">{formatDateTimeVi(item.closeAt)}</strong>
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center justify-end">
                  <button
                    type="button"
                    onClick={() => onOpenStudentAssignment?.(item)}
                    className="rounded-md bg-hust-action px-4 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-90 transition-opacity"
                  >
                    {item.scoresPublishedAt ? 'Xem điểm & Nhận xét' : 'Mở bài tập tự luận →'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Nhánh Giảng viên / Quản lý lớp
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col justify-between gap-4 rounded-lg border border-hust-subtle bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-semibold text-hust-ink">
            Bài tập tự luận & Chấm điểm AI theo Barem
          </h2>
          <p className="mt-1 text-sm text-hust-secondary">
            Thiết lập đề bài kèm bảng barem tiêu chí thang 10.0, thẩm định kết quả AI trích xuất bằng chứng trên không gian 2 cột và công bố điểm cho lớp.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2.5">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="rounded-md border border-hust-subtle bg-white px-3 py-2 text-xs font-medium text-hust-secondary hover:bg-hust-support transition-colors"
            >
              Làm mới
            </button>
          )}
          {canManage && onCreateAssignment && (
            <button
              type="button"
              onClick={onCreateAssignment}
              className="rounded-md bg-hust-action px-4 py-2 text-sm font-medium text-white shadow-sm hover:opacity-90 transition-opacity"
            >
              + Tạo bài tập tự luận mới
            </button>
          )}
        </div>
      </div>

      {assignments.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-hust-subtle bg-white p-10 text-center shadow-sm">
          <p className="text-sm font-semibold text-hust-ink">
            Lớp chưa có bài tập tự luận nào.
          </p>
          <p className="max-w-md text-xs leading-5 text-hust-secondary">
            Bấm &ldquo;+ Tạo bài tập tự luận mới&rdquo; ở trên để soạn đề bài và cấu hình bảng barem chấm điểm.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-hust-subtle bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-hust-subtle bg-hust-page text-xs font-semibold text-hust-secondary">
                  <th scope="col" className="min-w-[240px] px-4 py-3">Tiêu đề bài tập</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3">Trạng thái</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3">Hạn nộp</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3">Hạn đóng</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hust-subtle">
                {assignments.map((item) => (
                  <tr key={item.id} className="hover:bg-hust-support/40 transition-colors">
                    <td className="px-4 py-3.5 font-medium text-hust-ink">
                      <div className="line-clamp-2" title={item.title}>
                        {item.title}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span
                        className={`inline-block rounded border px-2 py-0.5 text-xs font-medium ${
                          ESSAY_ASSIGNMENT_BADGE_STYLE[item.status]
                        }`}
                      >
                        {ESSAY_ASSIGNMENT_STATUS_LABEL[item.status]}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs text-hust-secondary">
                      {formatDateTimeVi(item.dueAt)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs text-hust-ink">
                      {formatDateTimeVi(item.closeAt)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        {canManage && onEditAssignment && (
                          <button
                            type="button"
                            onClick={() => onEditAssignment(item)}
                            className="rounded border border-hust-subtle bg-white px-2.5 py-1.5 text-xs font-medium text-hust-ink hover:bg-hust-support"
                          >
                            {item.status === 'draft' ? 'Thiết lập & Xuất bản' : 'Xem cấu hình'}
                          </button>
                        )}
                        {item.status !== 'draft' && onOpenGrading && (
                          <button
                            type="button"
                            onClick={() => onOpenGrading(item)}
                            className="rounded bg-hust-action px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                          >
                            Không gian chấm bài →
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default EssayAssignmentListPanel;
