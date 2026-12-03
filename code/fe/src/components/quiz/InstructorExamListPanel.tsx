import React from 'react';
import type { ExamAvailability, ExamPurpose } from '@/types/quiz';
import type { InstructorExamOverview, InstructorExamOverviewItem } from '@/api/quiz';

export interface InstructorExamListPanelProps {
  overview: InstructorExamOverview;
  onOpenQuizManager: () => void;
  onRefresh?: () => void;
}

const PURPOSE_LABEL: Record<ExamPurpose, string> = {
  formative_weekly: 'Đánh giá quá trình',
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

export const InstructorExamListPanel: React.FC<InstructorExamListPanelProps> = ({
  overview,
  onOpenQuizManager,
  onRefresh,
}) => {
  const { exams, totalStudents } = overview;

  return (
    <div className="flex flex-col gap-5">
      {/* Khối quản trị & nút mở màn tạo/duyệt */}
      <div className="flex flex-col justify-between gap-4 rounded-lg border border-hust-subtle bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-semibold text-hust-ink">Đề trắc nghiệm AI</h2>
          <p className="mt-1 text-sm text-hust-secondary">
            Danh sách các đề trắc nghiệm đã xuất bản cho lớp. Quản lý tác vụ tạo đề và duyệt bộ câu hỏi nháp tại màn Quản lý trắc nghiệm.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="rounded-md border border-hust-subtle bg-white px-3 py-2 text-xs font-medium text-hust-secondary hover:bg-hust-support transition-colors"
            >
              Làm mới
            </button>
          )}
          <button
            type="button"
            onClick={onOpenQuizManager}
            className="rounded-md bg-hust-action px-4 py-2 text-sm font-medium text-white shadow-sm hover:opacity-90 transition-opacity"
          >
            Mở quản lý trắc nghiệm
          </button>
        </div>
      </div>

      {/* Bảng danh sách đề đã xuất bản */}
      {exams.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-hust-subtle bg-white p-10 text-center shadow-sm">
          <p className="text-sm font-semibold text-hust-ink">
            Lớp chưa xuất bản đề trắc nghiệm nào.
          </p>
          <p className="max-w-md text-xs leading-5 text-hust-secondary">
            Bấm &ldquo;Mở quản lý trắc nghiệm&rdquo; ở trên để tạo đề từ tài liệu hoặc xuất bản bộ đề đã duyệt.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-hust-subtle bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-hust-subtle bg-hust-page text-xs font-semibold text-hust-secondary">
                  <th scope="col" className="px-4 py-3 min-w-[220px]">Tên bài</th>
                  <th scope="col" className="px-4 py-3 whitespace-nowrap">Loại đề</th>
                  <th scope="col" className="px-4 py-3 whitespace-nowrap">Hạn nộp</th>
                  <th scope="col" className="px-4 py-3 whitespace-nowrap">Hạn đóng</th>
                  <th scope="col" className="px-4 py-3 whitespace-nowrap">Trạng thái mở</th>
                  <th scope="col" className="px-4 py-3 whitespace-nowrap">Đã làm</th>
                  <th scope="col" className="px-4 py-3 whitespace-nowrap text-right">Số câu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hust-subtle">
                {exams.map((exam: InstructorExamOverviewItem) => (
                  <tr key={exam.id} className="hover:bg-hust-support/50 transition-colors">
                    <td className="px-4 py-3.5 font-medium text-hust-ink">
                      <div className="line-clamp-2" title={exam.title}>
                        {exam.title}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-block rounded border px-2 py-0.5 text-xs font-medium ${
                          PURPOSE_BADGE_STYLE[exam.purpose]
                        }`}
                      >
                        {PURPOSE_LABEL[exam.purpose]}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-xs text-hust-secondary">
                      {formatDateTime(exam.dueAt)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-xs text-hust-ink">
                      {formatDateTime(exam.closeAt)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-block rounded border px-2 py-0.5 text-xs font-medium ${
                          AVAILABILITY_BADGE_STYLE[exam.availability]
                        }`}
                      >
                        {AVAILABILITY_LABEL[exam.availability]}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-xs">
                      <span className="font-semibold text-hust-ink">
                        {exam.completedCount}/{totalStudents}
                      </span>{' '}
                      <span className="text-hust-secondary">sinh viên</span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-right text-xs font-medium text-hust-ink">
                      {exam.questionCount} câu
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

export default InstructorExamListPanel;
