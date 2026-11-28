import { useEffect, useId, useState, type FormEvent } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { errorMessage } from '@/api/errors';
import { extractErrorCode } from '@/lib/errors';
import { cn } from '@/lib/utils';
import type {
  AiModulesConfig,
  CatalogCourse,
  CatalogInstructor,
  CatalogSemester,
  CourseClassRow,
} from '@/pages/admin/catalog.mock';
import closeIcon from '@/assets/admin/close.svg';
import chevron from '@/assets/admin/chevron-down-sm.svg';
import checkIcon from '@/assets/admin/check.svg';
import radioSelected from '@/assets/admin/radio-selected.svg';
import plusWhite from '@/assets/admin/plus-white.svg';

export type EnrollmentMethod = 'empty' | 'excel';

export interface NewCourseClassInput {
  semesterCode: string;
  courseId: string;
  classCode: string;
  displayName: string;
  instructorId: string;
  schedule: string;
  room: string;
  maxCapacity: number;
  enrollmentMethod: EnrollmentMethod;
  aiModules: AiModulesConfig;
}

interface OpenCourseClassDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  semesters: CatalogSemester[];
  courses: CatalogCourse[];
  instructors: CatalogInstructor[];
  existingClasses?: CourseClassRow[];
  defaultSemesterCode?: string;
  /** Xử lý tạo lớp học phần; ném lỗi có `code` (E-LM-04, E-LM-05, ...) nếu vi phạm */
  onSubmit?: (input: NewCourseClassInput) => Promise<void> | void;
}

/** Gợi ý mã lớp tiếp theo chưa dùng trong học kỳ (VD: IT4010-01 -> IT4010-02) */
function suggestNextClassCode(
  courseCode: string,
  semesterCode: string,
  existingClasses: CourseClassRow[],
): string {
  const used = new Set(
    existingClasses
      .filter((c) => c.semesterCode === semesterCode)
      .map((c) => c.classCode.toUpperCase()),
  );
  for (let i = 1; i <= 99; i++) {
    const candidate = `${courseCode}-${String(i).padStart(2, '0')}`;
    if (!used.has(candidate.toUpperCase())) return candidate;
  }
  return `${courseCode}-01`;
}

const AI_CAPABILITIES: { key: keyof AiModulesConfig; title: string; description: string }[] = [
  {
    key: 'rag',
    title: 'Trợ giảng RAG Tri thức',
    description: 'Hỏi đáp tài liệu giáo trình và slide bài giảng của lớp.',
  },
  {
    key: 'barem',
    title: 'Chấm Tự luận theo Rubric',
    description: 'AI hỗ trợ chấm trước, giảng viên phê duyệt Teacher-in-the-loop.',
  },
  {
    key: 'quiz',
    title: 'Sinh đề thi Trắc nghiệm',
    description: 'Tự động sinh đề theo ma trận Bloom từ tài liệu nạp.',
  },
  {
    key: 'roadmap',
    title: 'Đánh giá Năng lực & Lộ trình',
    description: 'Chẩn đoán điểm yếu kiến thức và mở bài kiểm tra vượt cấp.',
  },
];

const ENROLLMENT_OPTIONS: {
  value: EnrollmentMethod;
  title: string;
  description: string;
  disabled?: boolean;
  badge?: string;
}[] = [
  {
    value: 'empty',
    title: 'Thêm sinh viên sau (Khởi tạo lớp trống)',
    description: 'Giảng viên hoặc Admin sẽ import danh sách SV hoặc gửi mã lớp sau.',
  },
  {
    value: 'excel',
    title: 'Tải lên file danh sách sinh viên Excel (.xlsx / .csv)',
    description: 'Hệ thống tự động ánh xạ MSSV vào lớp và kiểm tra tài khoản đã tồn tại.',
    disabled: true,
    badge: 'Sẽ có ở GR3',
  },
];

/** SCR-AD-02-M1 — Hộp thoại Mở lớp học phần mới & Phân công giảng viên (FC.LMSC.MLH) */
export function OpenCourseClassDialog({
  open,
  onOpenChange,
  semesters,
  courses,
  instructors,
  existingClasses = [],
  defaultSemesterCode,
  onSubmit,
}: OpenCourseClassDialogProps) {
  const baseId = useId();
  const [semesterCode, setSemesterCode] = useState('');
  const [courseId, setCourseId] = useState('');
  const [classCode, setClassCode] = useState('IT4010-01');
  const [displayName, setDisplayName] = useState('Lớp Mạng máy tính — Thứ 2 Kíp 2');
  const [codeEdited, setCodeEdited] = useState(false);
  const [nameEdited, setNameEdited] = useState(false);
  const [instructorId, setInstructorId] = useState('');
  const [schedule, setSchedule] = useState('Thứ 2 (Tiết 3-5)');
  const [room, setRoom] = useState('D9-401');
  const [maxCapacity, setMaxCapacity] = useState('60');
  const [enrollmentMethod, setEnrollmentMethod] = useState<EnrollmentMethod>('empty');
  const [aiModules, setAiModules] = useState<AiModulesConfig>({
    rag: true,
    barem: true,
    quiz: true,
    roadmap: true,
  });
  const [invalid, setInvalid] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Reset form về trạng thái mặc định theo Figma `53:1727` và `FC.LMSC.MLH.CB.02` khi vừa mở modal
  useEffect(() => {
    if (!open) return;
    const defaultSem =
      semesters.find((s) => s.code === defaultSemesterCode) ??
      semesters.find((s) => s.isCurrent) ??
      semesters[0];
    const defaultCourse = courses[0];
    const semCode = defaultSem?.code ?? '';
    setSemesterCode(semCode);
    setCourseId(defaultCourse?.id ?? '');
    setClassCode(
      defaultCourse ? suggestNextClassCode(defaultCourse.code, semCode, existingClasses) : 'IT4010-01',
    );
    setDisplayName(
      defaultCourse ? `Lớp ${defaultCourse.name} — Thứ 2 Kíp 2` : 'Lớp Mạng máy tính — Thứ 2 Kíp 2',
    );
    setCodeEdited(false);
    setNameEdited(false);
    setInstructorId(instructors[0]?.id ?? '');
    setSchedule('Thứ 2 (Tiết 3-5)');
    setRoom('D9-401');
    setMaxCapacity('60');
    setEnrollmentMethod('empty');
    setAiModules({ rag: true, barem: true, quiz: true, roadmap: true });
    setInvalid(new Set());
    setError(null);
    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const selectedCourse = courses.find((c) => c.id === courseId) ?? courses[0];

  function toggleAiModule(key: keyof AiModulesConfig) {
    setAiModules((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(null);

    const bad = new Set<string>();
    if (!semesterCode) bad.add('semester');
    if (!courseId) bad.add('course');
    if (!classCode.trim()) bad.add('classCode');
    if (!displayName.trim()) bad.add('displayName');
    if (!instructorId) bad.add('instructor');
    if (!maxCapacity.trim()) bad.add('maxCapacity');

    if (bad.size > 0) {
      setInvalid(bad);
      setError('Vui lòng nhập đầy đủ các trường thông tin bắt buộc được đánh dấu (*).');
      return;
    }

    const cap = Number(maxCapacity);
    const instructor = instructors.find((i) => i.id === instructorId);
    if (!Number.isInteger(cap) || cap < 1 || cap > 300) bad.add('maxCapacity');
    if (!instructor || !instructor.active) bad.add('instructor');

    if (bad.size > 0) {
      setInvalid(bad);
      // FC.LMSC.MLH.NL.02 — E-LM-05
      setError(errorMessage('E-LM-05'));
      return;
    }

    setInvalid(new Set());
    setLoading(true);
    try {
      await onSubmit?.({
        semesterCode,
        courseId,
        classCode: classCode.trim(),
        displayName: displayName.trim(),
        instructorId,
        schedule: schedule.trim(),
        room: room.trim(),
        maxCapacity: cap,
        enrollmentMethod,
        aiModules,
      });
      onOpenChange(false);
    } catch (err) {
      const code = extractErrorCode(err);
      if (code === 'E-LM-04') setInvalid(new Set(['classCode']));
      if (code === 'E-LM-05') setInvalid(new Set(['instructor', 'maxCapacity']));
      setError(errorMessage(code ?? 'E-LM-04'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        hideClose
        aria-describedby={`${baseId}-desc`}
        className="flex max-h-[90vh] w-[720px] max-w-[95vw] flex-col gap-0 overflow-hidden rounded-xl border border-hust-subtle bg-white p-0 shadow-[0_25px_50px_-12px_rgba(0,0,0,0.25)]"
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-hust-subtle bg-[#fcfcfb] px-6">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <DialogTitle className="text-base font-bold leading-5 text-hust-ink">
              Mở lớp học phần mới &amp; Phân công giảng viên
            </DialogTitle>
            <DialogDescription id={`${baseId}-desc`} className="text-xs leading-4 text-hust-secondary">
              Tạo không gian lớp học theo học kỳ, phân công cán bộ giảng dạy và kích hoạt các tính năng AI.
            </DialogDescription>
          </div>
          <button
            type="button"
            aria-label="Đóng hộp thoại mở lớp"
            onClick={() => onOpenChange(false)}
            className="flex size-[30px] shrink-0 items-center justify-center rounded-md outline-none hover:bg-hust-support focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.15)]"
          >
            <img src={closeIcon} alt="" className="size-3.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
          <fieldset
            disabled={loading}
            className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-6 py-4"
          >
            {error && (
              <div
                role="alert"
                className="rounded-md border border-hust-errorborder bg-hust-errorbg px-3 py-2 text-xs leading-4 text-hust-error"
              >
                {error}
              </div>
            )}

            {/* Hàng 1: Học kỳ đào tạo (FC.LMSC.MLH.01) & Khoa / Viện quản lý chỉ đọc (FC.LMSC.MLH.02) */}
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label htmlFor={`${baseId}-sem`} className="text-xs font-semibold leading-4 text-hust-ink">
                  Học kỳ đào tạo *
                </label>
                <div className="relative">
                  <select
                    id={`${baseId}-sem`}
                    value={semesterCode}
                    onChange={(e) => {
                      const nextSem = e.target.value;
                      setSemesterCode(nextSem);
                      if (!codeEdited && selectedCourse) {
                        setClassCode(suggestNextClassCode(selectedCourse.code, nextSem, existingClasses));
                      }
                    }}
                    className="h-9 w-full appearance-none rounded-md border border-hust-line bg-white pl-3 pr-8 text-xs leading-4 text-hust-ink outline-none focus:border-hust-action"
                  >
                    {semesters.map((s) => (
                      <option key={s.id} value={s.code}>
                        {s.fullLabel}
                      </option>
                    ))}
                  </select>
                  <img
                    src={chevron}
                    alt=""
                    className="pointer-events-none absolute right-3 top-1/2 size-3 -translate-y-1/2"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor={`${baseId}-dept`} className="text-xs font-semibold leading-4 text-hust-ink">
                  Khoa / Viện quản lý
                </label>
                <div className="relative flex h-9 items-center justify-between rounded-md border border-hust-subtle bg-hust-support px-3">
                  <input
                    id={`${baseId}-dept`}
                    readOnly
                    tabIndex={-1}
                    value={selectedCourse?.departmentDisplay ?? 'Trường Công nghệ Thông tin & TT (SoICT)'}
                    className="min-w-0 flex-1 cursor-not-allowed bg-transparent text-xs leading-4 text-hust-placeholder outline-none"
                  />
                  <img src={chevron} alt="" className="size-3 opacity-60" />
                </div>
              </div>
            </div>

            {/* Hàng 2: Môn học / Học phần (FC.LMSC.MLH.03) & Giảng viên phụ trách chính (FC.LMSC.MLH.06) */}
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label htmlFor={`${baseId}-course`} className="text-xs font-semibold leading-4 text-hust-ink">
                  Môn học / Học phần trong Danh mục *
                </label>
                <div className="relative">
                  <select
                    id={`${baseId}-course`}
                    value={courseId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setCourseId(nextId);
                      const c = courses.find((item) => item.id === nextId);
                      if (c) {
                        if (!codeEdited) {
                          setClassCode(suggestNextClassCode(c.code, semesterCode, existingClasses));
                        }
                        if (!nameEdited) {
                          setDisplayName(`Lớp ${c.name} — Thứ 2 Kíp 2`);
                        }
                      }
                    }}
                    className="h-9 w-full appearance-none rounded-md border border-hust-line bg-white pl-3 pr-8 text-xs leading-4 text-hust-ink outline-none focus:border-hust-action"
                  >
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} — {c.name} ({c.credits} tín chỉ)
                      </option>
                    ))}
                  </select>
                  <img
                    src={chevron}
                    alt=""
                    className="pointer-events-none absolute right-3 top-1/2 size-3 -translate-y-1/2"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor={`${baseId}-instructor`}
                  className="text-xs font-semibold leading-4 text-hust-ink"
                >
                  Giảng viên phụ trách chính *
                </label>
                <div className="relative">
                  <select
                    id={`${baseId}-instructor`}
                    value={instructorId}
                    onChange={(e) => setInstructorId(e.target.value)}
                    aria-invalid={invalid.has('instructor') || undefined}
                    className={cn(
                      'h-9 w-full appearance-none rounded-md border bg-white pl-3 pr-8 text-xs leading-4 text-hust-ink outline-none',
                      invalid.has('instructor')
                        ? 'border-hust-error'
                        : 'border-hust-line focus:border-hust-action',
                    )}
                  >
                    {instructors.map((ins) => (
                      <option key={ins.id} value={ins.id}>
                        {ins.name} • {ins.email} ({ins.unitDisplay})
                      </option>
                    ))}
                  </select>
                  <img
                    src={chevron}
                    alt=""
                    className="pointer-events-none absolute right-3 top-1/2 size-3 -translate-y-1/2"
                  />
                </div>
              </div>
            </div>

            {/* Hàng 3: Mã lớp học phần (FC.LMSC.MLH.04) & Tên hiển thị lớp học (FC.LMSC.MLH.05) */}
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label htmlFor={`${baseId}-code`} className="text-xs font-semibold leading-4 text-hust-ink">
                  Mã lớp học phần *
                </label>
                <input
                  id={`${baseId}-code`}
                  value={classCode}
                  onChange={(e) => {
                    setClassCode(e.target.value);
                    setCodeEdited(true);
                  }}
                  aria-invalid={invalid.has('classCode') || undefined}
                  placeholder="VD: 148291 hoặc IT4010-01"
                  className={cn(
                    'h-9 w-full rounded-md border bg-white px-3 text-xs leading-4 text-hust-ink outline-none placeholder:text-hust-placeholder',
                    invalid.has('classCode')
                      ? 'border-hust-error'
                      : 'border-hust-line focus:border-hust-action',
                  )}
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor={`${baseId}-name`} className="text-xs font-semibold leading-4 text-hust-ink">
                  Tên hiển thị lớp học *
                </label>
                <input
                  id={`${baseId}-name`}
                  value={displayName}
                  onChange={(e) => {
                    setDisplayName(e.target.value);
                    setNameEdited(true);
                  }}
                  aria-invalid={invalid.has('displayName') || undefined}
                  placeholder="VD: Lớp Mạng máy tính — Thứ 2 Kíp 2"
                  className={cn(
                    'h-9 w-full rounded-md border bg-white px-3 text-xs leading-4 text-hust-ink outline-none placeholder:text-hust-placeholder',
                    invalid.has('displayName')
                      ? 'border-hust-error'
                      : 'border-hust-line focus:border-hust-action',
                  )}
                />
              </div>
            </div>

            {/* Hàng 4: Lịch học, Phòng học & Sĩ số tối đa (FC.LMSC.MLH.07) */}
            <div className="grid grid-cols-3 gap-3">
              <div className="flex flex-col gap-1">
                <label htmlFor={`${baseId}-sched`} className="text-xs font-semibold leading-4 text-hust-ink">
                  Lịch học
                </label>
                <input
                  id={`${baseId}-sched`}
                  value={schedule}
                  onChange={(e) => setSchedule(e.target.value)}
                  placeholder="Thứ 2 (Tiết 3-5)"
                  className="h-9 w-full rounded-md border border-hust-line bg-white px-3 text-xs leading-4 text-hust-ink outline-none focus:border-hust-action"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor={`${baseId}-room`} className="text-xs font-semibold leading-4 text-hust-ink">
                  Phòng học
                </label>
                <input
                  id={`${baseId}-room`}
                  value={room}
                  onChange={(e) => setRoom(e.target.value)}
                  placeholder="D9-401"
                  className="h-9 w-full rounded-md border border-hust-line bg-white px-3 text-xs leading-4 text-hust-ink outline-none focus:border-hust-action"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor={`${baseId}-cap`} className="text-xs font-semibold leading-4 text-hust-ink">
                  Sĩ số tối đa
                </label>
                <input
                  id={`${baseId}-cap`}
                  type="number"
                  min={1}
                  max={300}
                  value={maxCapacity}
                  onChange={(e) => setMaxCapacity(e.target.value)}
                  aria-invalid={invalid.has('maxCapacity') || undefined}
                  className={cn(
                    'h-9 w-full rounded-md border bg-white px-3 text-xs leading-4 text-hust-ink outline-none',
                    invalid.has('maxCapacity')
                      ? 'border-hust-error'
                      : 'border-hust-line focus:border-hust-action',
                  )}
                />
              </div>
            </div>

            {/* Hàng 5: Phương thức thêm danh sách sinh viên (FC.LMSC.MLH.08 — Grid 2 cột) */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold leading-4 text-hust-ink">
                  Phương thức thêm danh sách sinh viên
                </span>
                <span className="text-[11px] leading-4 text-hust-placeholder">
                  Có thể cập nhật sau khi lớp được tạo
                </span>
              </div>
              <div
                role="radiogroup"
                aria-label="Phương thức thêm danh sách sinh viên"
                className="grid grid-cols-2 gap-2.5"
              >
                {ENROLLMENT_OPTIONS.map((opt) => {
                  const selected = enrollmentMethod === opt.value;
                  const isDisabled = Boolean(opt.disabled);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      disabled={isDisabled}
                      aria-disabled={isDisabled || undefined}
                      aria-checked={selected}
                      tabIndex={selected && !isDisabled ? 0 : -1}
                      onClick={() => {
                        if (!isDisabled) setEnrollmentMethod(opt.value);
                      }}
                      className={cn(
                        'flex items-start gap-2 rounded-lg border p-2.5 text-left outline-none focus-visible:shadow-[0_0_0_2px_rgba(24,24,27,0.2)]',
                        isDisabled
                          ? 'cursor-not-allowed border-hust-subtle bg-hust-support/70 opacity-60'
                          : selected
                            ? 'border-hust-action bg-hust-page'
                            : 'border-hust-subtle bg-hust-page/60 hover:bg-hust-page',
                      )}
                    >
                      {selected ? (
                        <img src={radioSelected} alt="" className="mt-0.5 size-3.5 shrink-0" />
                      ) : (
                        <span className="mt-0.5 size-3.5 shrink-0 rounded-full border border-hust-line bg-white" />
                      )}
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={cn(
                              'text-xs leading-4 text-hust-ink',
                              selected ? 'font-semibold' : 'font-medium',
                            )}
                          >
                            {opt.title}
                          </span>
                          {opt.badge && (
                            <span className="rounded bg-hust-subtle px-1.5 py-0.5 text-[10px] font-semibold leading-3 text-hust-secondary">
                              {opt.badge}
                            </span>
                          )}
                        </span>
                        <span className="text-[11px] leading-4 text-hust-secondary">{opt.description}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Hàng 6: Kích hoạt các Module AI cho lớp học này (FC.LMSC.MLH.09 — Grid 2x2) */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold leading-4 text-hust-ink">
                  Kích hoạt các Module AI cho lớp học này
                </span>
                <span className="text-[11px] font-medium leading-4 text-hust-success">
                  ✓ Đồng bộ với Feature Flags
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {AI_CAPABILITIES.map((cap) => {
                  const checked = aiModules[cap.key];
                  return (
                    <button
                      key={cap.key}
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      onClick={() => toggleAiModule(cap.key)}
                      className="flex items-start gap-2 rounded-lg bg-[#f4f4f5] p-2.5 text-left outline-none hover:bg-hust-subtle/70 focus-visible:shadow-[0_0_0_2px_rgba(24,24,27,0.2)]"
                    >
                      <span
                        className={cn(
                          'mt-0.5 flex size-3.5 shrink-0 items-center justify-center rounded-[3px]',
                          checked ? 'bg-hust-action' : 'border border-hust-line bg-white',
                        )}
                      >
                        {checked && <img src={checkIcon} alt="" className="size-2.5" />}
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="text-xs font-semibold leading-4 text-hust-ink">{cap.title}</span>
                        <span className="text-[11px] leading-4 text-hust-secondary">{cap.description}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </fieldset>

          {/* Footer (FC.LMSC.MLH.10) */}
          <div className="flex h-14 shrink-0 items-center justify-between border-t border-hust-subtle bg-hust-page px-6 py-2.5">
            <button
              type="button"
              disabled={loading}
              onClick={() => onOpenChange(false)}
              className="flex h-9 items-center justify-center rounded-md border border-hust-subtle bg-white px-3.5 text-[13px] leading-5 text-hust-secondary outline-none hover:bg-hust-support"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex h-9 items-center justify-center gap-2 rounded-md bg-hust-action px-4 text-[13px] font-semibold leading-5 text-white outline-none hover:opacity-90 focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.25)] disabled:opacity-50"
            >
              <img src={plusWhite} alt="" className="size-3.5" />
              Mở lớp học phần &amp; Cấp phát không gian
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
