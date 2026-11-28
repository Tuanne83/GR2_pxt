import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AdminTopNav } from '@/components/admin/AdminTopNav';
import {
  OpenCourseClassDialog,
  type NewCourseClassInput,
} from '@/components/admin/OpenCourseClassDialog';
import {
  ConfirmDeleteCatalogDialog,
  CourseFormDialog,
  DepartmentFormDialog,
  SemesterFormDialog,
  type CourseFormInput,
  type DepartmentFormInput,
  type SemesterFormInput,
} from '@/components/admin/CatalogManageDialogs';
import { IconButton } from '@/components/ui/admin-primitives';
import {
  MOCK_CATALOG_COURSES,
  MOCK_COURSE_CLASSES,
  MOCK_DEPARTMENTS,
  MOCK_INSTRUCTORS,
  MOCK_SEMESTERS,
  type AiModulesConfig,
  type CatalogCourse,
  type CatalogDepartment,
  type CatalogInstructor,
  type CatalogSemester,
  type CourseClassRow,
} from '@/pages/admin/catalog.mock';
import { errorMessage } from '@/api/errors';
import { normalizeVi } from '@/lib/format';
import { cn } from '@/lib/utils';
import chevron from '@/assets/admin/chevron-down-sm.svg';
import searchIcon from '@/assets/admin/search.svg';
import checkIcon from '@/assets/admin/check.svg';
import editIcon from '@/assets/admin/edit.svg';
import deleteIcon from '@/assets/admin/delete.svg';
import courseBookIcon from '@/assets/admin/course-book.svg';
import aiCheckBadge from '@/assets/admin/ai-check-badge.svg';
import aiRagIcon from '@/assets/admin/ai-rag.svg';
import aiBaremIcon from '@/assets/admin/ai-barem.svg';
import aiQuizIcon from '@/assets/admin/ai-quiz.svg';
import aiRoadmapIcon from '@/assets/admin/ai-roadmap.svg';

/** Độ rộng từng cột bảng lớp học phần khớp thiết kế Figma node `53:1230` */
const COL = {
  course: 'w-[330px]',
  classCode: 'w-[120px]',
  instructor: 'w-[230px]',
  enrollment: 'w-[140px]',
  aiModules: 'w-[250px]',
  actions: 'w-[266px]',
} as const;

const AI_ICONS: { key: keyof AiModulesConfig; label: string; icon: string }[] = [
  { key: 'rag', label: 'Trợ giảng RAG', icon: aiRagIcon },
  { key: 'barem', label: 'Chấm tự luận Barem', icon: aiBaremIcon },
  { key: 'quiz', label: 'Sinh đề trắc nghiệm', icon: aiQuizIcon },
  { key: 'roadmap', label: 'Lộ trình cá nhân hóa', icon: aiRoadmapIcon },
];

export type CatalogSubTab = 'classes' | 'courses' | 'semesters' | 'departments';

export interface AdminCatalogStats {
  openClassesCount: number;
  openClassesNote: string;
  fullAiClassesCount: number;
  totalEnrollments: string;
  enrollmentNote: string;
}

export interface AdminCatalogPageProps {
  semesters?: CatalogSemester[];
  courses?: CatalogCourse[];
  instructors?: CatalogInstructor[];
  departments?: CatalogDepartment[];
  initialClasses?: CourseClassRow[];
  stats?: AdminCatalogStats;
  /**
   * Gọi API mở lớp (FC.LMSC.MLH). Ném lỗi có `code` nếu máy chủ từ chối.
   * Truyền prop này thì màn hình KHÔNG tự thêm dòng vào bảng — lớp bọc gọi API
   * sẽ tải lại danh sách, nên thêm tại chỗ sẽ đếm trùng ở thẻ thống kê.
   */
  onOpenClass?: (input: NewCourseClassInput) => Promise<void>;
  onCreateSemester?: (input: SemesterFormInput) => Promise<void>;
  onUpdateSemester?: (id: string, input: Partial<SemesterFormInput>) => Promise<void>;
  onDeleteSemester?: (id: string) => Promise<void>;
  onCreateDepartment?: (input: DepartmentFormInput) => Promise<void>;
  onUpdateDepartment?: (id: string, input: Partial<DepartmentFormInput>) => Promise<void>;
  onDeleteDepartment?: (id: string) => Promise<void>;
  onCreateCourse?: (input: CourseFormInput) => Promise<void>;
  onUpdateCourse?: (id: string, input: Partial<CourseFormInput>) => Promise<void>;
  onDeleteCourse?: (id: string) => Promise<void>;
}

/** SCR-AD-02 — Danh mục Học phần & Phân lớp theo Học kỳ (FC.LMSC.DMH, FC.LMSC.MLH) */
export default function AdminCatalogPage({
  semesters = MOCK_SEMESTERS,
  courses = MOCK_CATALOG_COURSES,
  instructors = MOCK_INSTRUCTORS,
  departments: initialDepartments = MOCK_DEPARTMENTS,
  initialClasses = MOCK_COURSE_CLASSES,
  stats,
  onOpenClass,
  onCreateSemester,
  onUpdateSemester,
  onDeleteSemester,
  onCreateDepartment,
  onUpdateDepartment,
  onDeleteDepartment,
  onCreateCourse,
  onUpdateCourse,
  onDeleteCourse,
}: AdminCatalogPageProps) {
  const navigate = useNavigate();
  const [subTab, setSubTab] = useState<CatalogSubTab>('classes');
  const [classes, setClasses] = useState<CourseClassRow[]>(initialClasses);
  const [localSemesters, setLocalSemesters] = useState<CatalogSemester[]>(semesters);
  const [localCourses, setLocalCourses] = useState<CatalogCourse[]>(courses);
  const [localDepartments, setLocalDepartments] = useState<CatalogDepartment[]>(initialDepartments);

  const [selectedSemesterCode, setSelectedSemesterCode] = useState(
    semesters.find((s) => s.isCurrent)?.code ?? semesters[0]?.code ?? '2025.2',
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [onlyOpen, setOnlyOpen] = useState(true);
  const [bannerError, setBannerError] = useState<string | null>(null);

  // Trạng thái các hộp thoại Mở lớp & Quản lý 3 danh mục (DMH)
  const [openModal, setOpenModal] = useState(false);
  const [semDialog, setSemDialog] = useState<{ open: boolean; item: CatalogSemester | null }>({
    open: false,
    item: null,
  });
  const [deptDialog, setDeptDialog] = useState<{ open: boolean; item: CatalogDepartment | null }>({
    open: false,
    item: null,
  });
  const [courseDialog, setCourseDialog] = useState<{ open: boolean; item: CatalogCourse | null }>({
    open: false,
    item: null,
  });
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    type: 'Học kỳ' | 'Khoa / Viện' | 'Môn học gốc';
    code: string;
    name: string;
    onConfirm: () => Promise<void> | void;
  }>({
    open: false,
    type: 'Môn học gốc',
    code: '',
    name: '',
    onConfirm: () => {},
  });

  useEffect(() => {
    setClasses(initialClasses);
  }, [initialClasses]);
  useEffect(() => {
    setLocalSemesters(semesters);
  }, [semesters]);
  useEffect(() => {
    setLocalCourses(courses);
  }, [courses]);
  useEffect(() => {
    setLocalDepartments(initialDepartments);
  }, [initialDepartments]);

  const currentSemester =
    localSemesters.find((s) => s.code === selectedSemesterCode) ?? localSemesters[0];

  const addedClasses = classes.slice(0, Math.max(0, classes.length - initialClasses.length));
  const addedOpenCount = addedClasses.filter((c) => c.status === 'open').length;
  const addedFullAiCount = addedClasses.filter(
    (c) => c.status === 'open' && Object.values(c.aiModules).every(Boolean),
  ).length;
  const openClassesTotal = (stats?.openClassesCount ?? 24) + addedOpenCount;
  const fullAiTotal = (stats?.fullAiClassesCount ?? 24) + addedFullAiCount;
  const fullAiPct = openClassesTotal > 0 ? Math.round((fullAiTotal / openClassesTotal) * 100) : 0;

  // Danh sách Khoa/Viện suy từ dữ liệu hiện có
  const departmentNames = useMemo(() => {
    const set = new Set<string>();
    localDepartments.forEach((d) => set.add(d.name));
    localCourses.forEach((c) => set.add(c.departmentName));
    classes.forEach((c) => set.add(c.departmentName));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [localDepartments, localCourses, classes]);

  const filteredClasses = useMemo(() => {
    const q = normalizeVi(searchQuery.trim());
    return classes.filter((row) => {
      if (row.semesterCode !== selectedSemesterCode) return false;
      if (onlyOpen && row.status !== 'open') return false;
      if (selectedDepartment && row.departmentName !== selectedDepartment) return false;
      if (!q) return true;
      return (
        normalizeVi(row.courseCode).includes(q) ||
        normalizeVi(row.courseName).includes(q) ||
        normalizeVi(row.classCode).includes(q) ||
        normalizeVi(row.instructorName).includes(q)
      );
    });
  }, [classes, selectedSemesterCode, onlyOpen, selectedDepartment, searchQuery]);

  const filteredCourses = useMemo(() => {
    const q = normalizeVi(searchQuery.trim());
    return localCourses.filter((c) => {
      if (selectedDepartment && c.departmentName !== selectedDepartment) return false;
      if (!q) return true;
      return normalizeVi(c.code).includes(q) || normalizeVi(c.name).includes(q);
    });
  }, [localCourses, selectedDepartment, searchQuery]);

  // ─────── Xử lý Mở lớp học phần (FC.LMSC.MLH) ───────
  async function handleCreateClass(input: NewCourseClassInput) {
    const duplicate = classes.some(
      (c) =>
        c.semesterCode === input.semesterCode &&
        c.classCode.toLowerCase() === input.classCode.toLowerCase(),
    );
    if (duplicate) {
      throw { code: 'E-LM-04' };
    }

    const course = localCourses.find((c) => c.id === input.courseId);
    const instructor = instructors.find((i) => i.id === input.instructorId);
    if (!course || !instructor || !instructor.active) {
      throw { code: 'E-LM-05' };
    }

    if (onOpenClass) {
      await onOpenClass(input);
      setSelectedSemesterCode(input.semesterCode);
      return;
    }

    const created: CourseClassRow = {
      id: typeof crypto?.randomUUID === 'function' ? crypto.randomUUID() : `cls-${Date.now()}`,
      semesterCode: input.semesterCode,
      courseCode: course.code,
      courseName: course.name,
      credits: course.credits,
      classCode: input.classCode,
      displayName: input.displayName,
      departmentName: course.departmentName,
      instructorName: instructor.name,
      instructorInitials: instructor.initials,
      instructorUnit: instructor.unitShort || undefined,
      enrolledCount: 0,
      maxCapacity: input.maxCapacity,
      schedule: input.schedule,
      room: input.room,
      aiModules: input.aiModules,
      status: 'open',
    };

    setClasses((prev) => [created, ...prev]);
    setSelectedSemesterCode(input.semesterCode);
  }

  // ─────── Xử lý Học kỳ đào tạo (FC.LMSC.DMH) ───────
  async function handleSaveSemester(input: SemesterFormInput, editId?: string) {
    const duplicate = localSemesters.some(
      (s) => s.id !== editId && s.code.toUpperCase() === input.code.toUpperCase(),
    );
    if (duplicate) throw { code: 'E-LM-01' };

    if (editId && onUpdateSemester) {
      await onUpdateSemester(editId, input);
      return;
    }
    if (!editId && onCreateSemester) {
      await onCreateSemester(input);
      return;
    }

    setLocalSemesters((prev) => {
      const base = input.isCurrent ? prev.map((s) => ({ ...s, isCurrent: false })) : prev;
      if (editId) {
        return base.map((s) =>
          s.id === editId
            ? {
                ...s,
                code: input.code,
                label: `Học kỳ ${input.code}`,
                fullLabel: input.name,
                startDate: input.startDate,
                endDate: input.endDate,
                isCurrent: input.isCurrent,
              }
            : s,
        );
      }
      return [
        {
          id: `sem-${Date.now()}`,
          code: input.code,
          label: `Học kỳ ${input.code}`,
          fullLabel: input.name,
          startDate: input.startDate,
          endDate: input.endDate,
          isCurrent: input.isCurrent,
          classCount: 0,
        },
        ...base,
      ];
    });
  }

  function requestDeleteSemester(sem: CatalogSemester) {
    setBannerError(null);
    if ((sem.classCount ?? 0) > 0) {
      setBannerError(errorMessage('E-LM-03'));
      return;
    }
    setDeleteDialog({
      open: true,
      type: 'Học kỳ',
      code: sem.code,
      name: sem.fullLabel,
      onConfirm: async () => {
        if (onDeleteSemester) {
          await onDeleteSemester(sem.id);
          return;
        }
        setLocalSemesters((prev) => prev.filter((s) => s.id !== sem.id));
      },
    });
  }

  // ─────── Xử lý Khoa / Viện (FC.LMSC.DMH) ───────
  async function handleSaveDepartment(input: DepartmentFormInput, editId?: string) {
    const duplicate = localDepartments.some(
      (d) => d.id !== editId && d.code.toUpperCase() === input.code.toUpperCase(),
    );
    if (duplicate) throw { code: 'E-LM-01' };

    if (editId && onUpdateDepartment) {
      await onUpdateDepartment(editId, input);
      return;
    }
    if (!editId && onCreateDepartment) {
      await onCreateDepartment(input);
      return;
    }

    setLocalDepartments((prev) =>
      editId
        ? prev.map((d) => (d.id === editId ? { ...d, code: input.code, name: input.name } : d))
        : [{ id: `dept-${Date.now()}`, code: input.code, name: input.name, referenceCount: 0 }, ...prev],
    );
  }

  function requestDeleteDepartment(dept: CatalogDepartment) {
    setBannerError(null);
    if (dept.referenceCount > 0) {
      setBannerError(errorMessage('E-LM-03'));
      return;
    }
    setDeleteDialog({
      open: true,
      type: 'Khoa / Viện',
      code: dept.code,
      name: dept.name,
      onConfirm: async () => {
        if (onDeleteDepartment) {
          await onDeleteDepartment(dept.id);
          return;
        }
        setLocalDepartments((prev) => prev.filter((d) => d.id !== dept.id));
      },
    });
  }

  // ─────── Xử lý Môn học gốc (FC.LMSC.DMH) ───────
  async function handleSaveCourse(input: CourseFormInput, editId?: string) {
    const duplicate = localCourses.some(
      (c) => c.id !== editId && c.code.toUpperCase() === input.code.toUpperCase(),
    );
    if (duplicate) throw { code: 'E-LM-01' };

    if (editId && onUpdateCourse) {
      await onUpdateCourse(editId, input);
      return;
    }
    if (!editId && onCreateCourse) {
      await onCreateCourse(input);
      return;
    }

    setLocalCourses((prev) =>
      editId
        ? prev.map((c) =>
            c.id === editId
              ? {
                  ...c,
                  code: input.code,
                  name: input.name,
                  credits: input.credits,
                  departmentId: input.departmentId,
                  departmentName: input.departmentName,
                  departmentDisplay: input.departmentName,
                  description: input.description ?? null,
                }
              : c,
          )
        : [
            {
              id: `crs-${Date.now()}`,
              code: input.code,
              name: input.name,
              credits: input.credits,
              departmentId: input.departmentId,
              departmentName: input.departmentName,
              departmentDisplay: input.departmentName,
              description: input.description ?? null,
              classCount: 0,
              topicCount: 0,
            },
            ...prev,
          ],
    );
  }

  function requestDeleteCourse(course: CatalogCourse) {
    setBannerError(null);
    if ((course.classCount ?? 0) > 0) {
      setBannerError(errorMessage('E-LM-03'));
      return;
    }
    setDeleteDialog({
      open: true,
      type: 'Môn học gốc',
      code: course.code,
      name: course.name,
      onConfirm: async () => {
        if (onDeleteCourse) {
          await onDeleteCourse(course.id);
          return;
        }
        setLocalCourses((prev) => prev.filter((c) => c.id !== course.id));
      },
    });
  }

  return (
    <div className="min-h-screen bg-hust-page font-sans text-hust-ink">
      <AdminTopNav activeSection="Danh mục & Lớp học" />

      <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-4 px-8 pb-12 pt-6">
        {/* Tiêu đề trang + Bộ chọn Học kỳ & Nút Mở lớp học phần mới (53:1222) */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-xl font-bold leading-6 tracking-[-0.4px] text-hust-ink">
              Danh mục Học phần &amp; Phân lớp theo Học kỳ
            </h1>
            <p className="text-xs leading-4 text-hust-secondary">
              Quản lý mã học phần, gán giảng viên phụ trách lớp và kích hoạt không gian học tập tích hợp AI.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex h-9 items-center">
              <select
                aria-label="Chọn học kỳ đào tạo"
                value={selectedSemesterCode}
                onChange={(e) => setSelectedSemesterCode(e.target.value)}
                className="h-9 appearance-none rounded-md border border-hust-line bg-white pl-3 pr-8 text-xs font-semibold leading-4 text-hust-ink outline-none focus:border-hust-action"
              >
                {localSemesters.map((s) => (
                  <option key={s.id} value={s.code}>
                    Chọn học kỳ: {s.label}
                    {s.isCurrent ? ' (Hiện tại)' : ''}
                  </option>
                ))}
              </select>
              <img src={chevron} alt="" className="pointer-events-none absolute right-3 size-3" />
            </div>

            <button
              type="button"
              onClick={() => setOpenModal(true)}
              className="flex h-9 items-center justify-center rounded-md bg-hust-action px-4 text-xs font-semibold leading-4 text-white outline-none hover:opacity-90 focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.25)]"
            >
              + Mở lớp học phần mới
            </button>
          </div>
        </div>

        {/* 4 Thẻ KPI Thống kê học kỳ & lớp học phần (53:1223) */}
        <section
          aria-label="Thống kê học kỳ và lớp học phần"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div className="flex h-[108px] flex-col gap-1 rounded-lg border border-hust-subtle bg-white px-5 py-4">
            <p className="text-[11px] font-medium leading-4 text-hust-placeholder">Học kỳ đang diễn ra</p>
            <p className="text-lg font-bold leading-6 text-hust-ink">
              {currentSemester?.label ?? 'Học kỳ 2025.2'}
            </p>
            <p className="text-[11px] leading-4 text-hust-secondary">
              Bắt đầu: {currentSemester?.startDate ?? '15/02/2026'} • Kết thúc:{' '}
              {currentSemester?.endDate ?? '30/06/2026'}
            </p>
          </div>

          <div className="flex h-[108px] flex-col gap-1 rounded-lg border border-hust-subtle bg-white px-5 py-4 tabular-nums">
            <p className="text-[11px] font-medium leading-4 text-hust-placeholder">Số lớp học phần đang mở</p>
            <p className="text-xl font-bold leading-6 text-hust-ink">{openClassesTotal} lớp</p>
            <p className="text-[11px] leading-4 text-hust-secondary">
              {stats?.openClassesNote ?? 'Bao gồm 8 môn chuyên ngành'}
            </p>
          </div>

          <div className="flex h-[108px] flex-col gap-1 rounded-lg border border-hust-subtle bg-white px-5 py-4 tabular-nums">
            <p className="text-[11px] font-medium leading-4 text-hust-placeholder">
              Lớp đã kích hoạt đầy đủ 4 AI
            </p>
            <p className="text-lg font-bold leading-6 text-hust-success">
              {fullAiTotal} / {openClassesTotal} lớp ({fullAiPct}%)
            </p>
            <p className="text-[11px] leading-4 text-hust-success">RAG, Barem, Quiz, Roadmap</p>
          </div>

          <div className="flex h-[108px] flex-col gap-1 rounded-lg border border-hust-subtle bg-white px-5 py-4 tabular-nums">
            <p className="text-[11px] font-medium leading-4 text-hust-placeholder">
              Tổng lượt đăng ký sinh viên
            </p>
            <p className="text-xl font-bold leading-6 text-hust-ink">
              {stats?.totalEnrollments ?? '1,340'} lượt
            </p>
            <p className="text-[11px] leading-4 text-hust-secondary">
              {stats?.enrollmentNote ?? 'Trung bình 56 SV / lớp'}
            </p>
          </div>
        </section>

        {/* Thanh chuyển phân mục Quản trị Lớp học phần (FC.LMSC.MLH) & 3 Danh mục Học vụ (FC.LMSC.DMH) */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hust-subtle">
          <div role="tablist" aria-label="Danh mục học vụ và phân lớp" className="flex items-center gap-6">
            {(
              [
                { id: 'classes', label: 'Phân lớp học phần', count: classes.length },
                { id: 'courses', label: 'Danh mục Môn học gốc', count: localCourses.length },
                { id: 'semesters', label: 'Danh mục Học kỳ đào tạo', count: localSemesters.length },
                { id: 'departments', label: 'Danh mục Khoa / Viện', count: localDepartments.length },
              ] as const
            ).map((t) => {
              const active = subTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setSubTab(t.id);
                    setBannerError(null);
                  }}
                  className={cn(
                    'flex h-10 items-center gap-1.5 border-b-2 text-xs leading-4 outline-none',
                    active
                      ? 'border-hust-action font-semibold text-hust-ink'
                      : 'border-transparent font-medium text-hust-secondary hover:text-hust-ink',
                  )}
                >
                  {t.label}
                  <span className="rounded bg-hust-support px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-hust-secondary">
                    {t.count}
                  </span>
                </button>
              );
            })}
          </div>

          {subTab === 'courses' && (
            <button
              type="button"
              onClick={() => setCourseDialog({ open: true, item: null })}
              className="flex h-8 items-center rounded-md border border-hust-action bg-white px-3 text-xs font-semibold text-hust-action hover:bg-hust-support"
            >
              + Thêm Môn học mới
            </button>
          )}
          {subTab === 'semesters' && (
            <button
              type="button"
              onClick={() => setSemDialog({ open: true, item: null })}
              className="flex h-8 items-center rounded-md border border-hust-action bg-white px-3 text-xs font-semibold text-hust-action hover:bg-hust-support"
            >
              + Thêm Học kỳ mới
            </button>
          )}
          {subTab === 'departments' && (
            <button
              type="button"
              onClick={() => setDeptDialog({ open: true, item: null })}
              className="flex h-8 items-center rounded-md border border-hust-action bg-white px-3 text-xs font-semibold text-hust-action hover:bg-hust-support"
            >
              + Thêm Khoa / Viện
            </button>
          )}
        </div>

        {bannerError && (
          <div
            role="alert"
            className="rounded-md border border-hust-errorborder bg-hust-errorbg px-4 py-2.5 text-xs leading-4 text-hust-error"
          >
            {bannerError}
          </div>
        )}

        {/* TAB 1: Bảng danh sách lớp học phần & phân công giảng viên (FC.LMSC.MLH — 53:1228) */}
        {subTab === 'classes' && (
          <section
            aria-label="Danh sách lớp học phần và phân công giảng viên"
            className="overflow-hidden rounded-lg border border-hust-subtle bg-white"
          >
            <div className="flex h-[52px] flex-wrap items-center justify-between gap-3 border-b border-hust-subtle px-5">
              <label className="flex h-8 w-[360px] items-center gap-2 rounded-md border border-hust-line bg-white px-2.5 focus-within:border-hust-action">
                <img src={searchIcon} alt="" className="size-3.5 shrink-0" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm kiếm môn học, mã lớp hoặc giảng viên..."
                  className="min-w-0 flex-1 bg-transparent text-xs leading-4 text-hust-ink outline-none placeholder:text-hust-placeholder"
                />
              </label>

              <div className="flex items-center gap-5">
                <div className="relative flex items-center">
                  <select
                    aria-label="Lọc theo Khoa / Viện"
                    value={selectedDepartment}
                    onChange={(e) => setSelectedDepartment(e.target.value)}
                    className="appearance-none bg-transparent pr-5 text-xs leading-4 text-hust-secondary outline-none hover:text-hust-ink"
                  >
                    <option value="">Tất cả Khoa / Viện</option>
                    {departmentNames.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                  <img src={chevron} alt="" className="pointer-events-none absolute right-0 size-3" />
                </div>

                <button
                  type="button"
                  role="checkbox"
                  aria-checked={onlyOpen}
                  onClick={() => setOnlyOpen((v) => !v)}
                  className="flex items-center gap-2 text-xs leading-4 text-hust-secondary outline-none hover:text-hust-ink"
                >
                  <span
                    className={cn(
                      'flex size-3.5 items-center justify-center rounded-[3px]',
                      onlyOpen ? 'bg-hust-action' : 'border border-hust-line bg-white',
                    )}
                  >
                    {onlyOpen && <img src={checkIcon} alt="" className="size-2.5" />}
                  </span>
                  Chỉ xem lớp đang mở
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <div role="table" aria-label="Bảng phân lớp theo học kỳ" className="min-w-[1336px]">
                <div role="rowgroup">
                  <div
                    role="row"
                    className="flex h-10 items-center border-b border-hust-subtle bg-hust-page px-5 text-[11px] font-semibold leading-4 text-hust-placeholder"
                  >
                    <div role="columnheader" className={cn('shrink-0', COL.course)}>
                      MÃ HỌC PHẦN &amp; TÊN MÔN HỌC
                    </div>
                    <div role="columnheader" className={cn('shrink-0', COL.classCode)}>
                      MÃ LỚP KỲ
                    </div>
                    <div role="columnheader" className={cn('shrink-0', COL.instructor)}>
                      GIẢNG VIÊN PHỤ TRÁCH
                    </div>
                    <div role="columnheader" className={cn('shrink-0', COL.enrollment)}>
                      SĨ SỐ SINH VIÊN
                    </div>
                    <div role="columnheader" className={cn('shrink-0', COL.aiModules)}>
                      MÔ-ĐUN AI ĐANG KÍCH HOẠT
                    </div>
                    <div role="columnheader" className={cn('flex shrink-0 justify-end', COL.actions)}>
                      QUẢN LÝ LỚP HỌC
                    </div>
                  </div>
                </div>

                <div role="rowgroup">
                  {filteredClasses.map((row) => {
                    const enabledCount = Object.values(row.aiModules).filter(Boolean).length;
                    const isPrimaryRow = row.courseCode === 'CS101';
                    return (
                      <div
                        key={row.id}
                        role="row"
                        className="flex h-[62px] items-center border-b border-hust-subtle px-5 last:border-b-0 hover:bg-hust-page/50"
                      >
                        <div role="cell" className={cn('flex shrink-0 items-center gap-2.5', COL.course)}>
                          <img src={courseBookIcon} alt="" className="size-5 shrink-0" />
                          <div className="flex min-w-0 flex-col">
                            <span className="truncate text-[13px] font-bold leading-5 text-hust-ink">
                              {row.courseCode} — {row.courseName}
                            </span>
                            <span className="text-[11px] leading-4 text-hust-placeholder">
                              ({row.credits} tín chỉ)
                            </span>
                          </div>
                        </div>

                        <div role="cell" className={cn('flex shrink-0 items-center', COL.classCode)}>
                          <span
                            className={cn(
                              'rounded bg-hust-support px-1.5 py-0.5 text-[11px] leading-4',
                              isPrimaryRow ? 'font-bold text-hust-ink' : 'font-medium text-hust-secondary',
                            )}
                          >
                            Mã: {row.classCode}
                          </span>
                        </div>

                        <div role="cell" className={cn('flex shrink-0 items-center gap-2', COL.instructor)}>
                          <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-hust-subtle bg-hust-support text-[10px] font-semibold leading-4 text-hust-secondary">
                            {row.instructorInitials}
                          </span>
                          <div className="flex min-w-0 flex-col">
                            <span className="truncate text-[13px] font-semibold leading-5 text-hust-ink">
                              {row.instructorName}
                            </span>
                            {row.instructorUnit && (
                              <span className="text-[11px] leading-4 text-hust-placeholder">
                                {row.instructorUnit}
                              </span>
                            )}
                          </div>
                        </div>

                        <div role="cell" className={cn('flex shrink-0 items-center', COL.enrollment)}>
                          <span className="text-xs font-medium leading-4 tabular-nums text-hust-ink">
                            {row.enrolledCount} / {row.maxCapacity} sinh viên
                          </span>
                        </div>

                        <div role="cell" className={cn('flex shrink-0 items-center gap-2', COL.aiModules)}>
                          <div className="flex items-center gap-0.5">
                            {AI_ICONS.map((m) => {
                              const active = row.aiModules[m.key];
                              return (
                                <span
                                  key={m.key}
                                  title={`${m.label}: ${active ? 'Đã bật' : 'Tắt'}`}
                                  className={cn('relative h-6 w-[26px]', !active && 'opacity-35')}
                                >
                                  <img src={m.icon} alt={m.label} className="absolute left-0.5 top-0.5 size-4" />
                                  {active && (
                                    <span className="absolute left-4 top-3.5 flex size-[9px] items-center justify-center rounded-full bg-white">
                                      <img src={aiCheckBadge} alt="" className="size-[9px]" />
                                    </span>
                                  )}
                                </span>
                              );
                            })}
                          </div>
                          <span
                            className={cn(
                              'text-[11px] font-medium leading-4',
                              enabledCount === 4 ? 'text-hust-success' : 'text-hust-secondary',
                            )}
                          >
                            {enabledCount === 4 ? 'Full 4 AI' : `${enabledCount}/4 AI`}
                          </span>
                        </div>

                        <div
                          role="cell"
                          className={cn('flex shrink-0 items-center justify-end gap-3', COL.actions)}
                        >
                          <button
                            type="button"
                            onClick={() => navigate('/admin/users')}
                            className="flex h-7 items-center text-[11px] font-medium leading-4 text-hust-secondary outline-none hover:text-hust-ink"
                          >
                            Xem danh sách SV
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate('/courses/cs101/tutor')}
                            className="flex h-7 items-center justify-center rounded border border-hust-action bg-white px-2.5 text-[11px] font-semibold leading-4 text-hust-action outline-none hover:bg-hust-support focus-visible:shadow-[0_0_0_3px_rgba(24,24,27,0.15)]"
                          >
                            Vào không gian lớp
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {filteredClasses.length === 0 && (
                    <div className="px-5 py-10 text-center text-xs leading-5 text-hust-placeholder">
                      Không tìm thấy lớp học phần nào khớp với bộ lọc hiện tại.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* TAB 2: Bảng Danh mục Môn học gốc (FC.LMSC.DMH.05) */}
        {subTab === 'courses' && (
          <section
            aria-label="Danh mục Môn học gốc"
            className="overflow-hidden rounded-lg border border-hust-subtle bg-white"
          >
            <div className="flex h-[52px] flex-wrap items-center justify-between gap-3 border-b border-hust-subtle px-5">
              <label className="flex h-8 w-[360px] items-center gap-2 rounded-md border border-hust-line bg-white px-2.5 focus-within:border-hust-action">
                <img src={searchIcon} alt="" className="size-3.5 shrink-0" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm kiếm theo mã học phần hoặc tên môn học..."
                  className="min-w-0 flex-1 bg-transparent text-xs leading-4 text-hust-ink outline-none placeholder:text-hust-placeholder"
                />
              </label>

              <div className="relative flex items-center">
                <select
                  aria-label="Lọc môn học theo Khoa / Viện"
                  value={selectedDepartment}
                  onChange={(e) => setSelectedDepartment(e.target.value)}
                  className="appearance-none bg-transparent pr-5 text-xs leading-4 text-hust-secondary outline-none hover:text-hust-ink"
                >
                  <option value="">Tất cả Khoa / Viện quản lý</option>
                  {departmentNames.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
                <img src={chevron} alt="" className="pointer-events-none absolute right-0 size-3" />
              </div>
            </div>

            <div className="overflow-x-auto">
              <div role="table" aria-label="Bảng danh mục Môn học gốc" className="min-w-[1100px]">
                <div role="rowgroup">
                  <div
                    role="row"
                    className="flex h-10 items-center border-b border-hust-subtle bg-hust-page px-5 text-[11px] font-semibold leading-4 text-hust-placeholder"
                  >
                    <div role="columnheader" className="w-[130px] shrink-0">
                      MÃ HỌC PHẦN
                    </div>
                    <div role="columnheader" className="w-[270px] shrink-0">
                      TÊN MÔN HỌC
                    </div>
                    <div role="columnheader" className="w-[100px] shrink-0">
                      SỐ TÍN CHỈ
                    </div>
                    <div role="columnheader" className="w-[260px] shrink-0">
                      KHOA / VIỆN QUẢN LÝ
                    </div>
                    <div role="columnheader" className="min-w-0 flex-1">
                      MÔ TẢ TÓM TẮT &amp; THAM CHIẾU
                    </div>
                    <div role="columnheader" className="w-[120px] shrink-0 text-right">
                      THAO TÁC
                    </div>
                  </div>
                </div>

                <div role="rowgroup">
                  {filteredCourses.map((c) => {
                    const hasRef = (c.classCount ?? 0) > 0;
                    return (
                      <div
                        key={c.id}
                        role="row"
                        className="flex h-14 items-center border-b border-hust-subtle px-5 last:border-b-0 hover:bg-hust-page/50"
                      >
                        <div role="cell" className="w-[130px] shrink-0">
                          <span className="rounded bg-hust-support px-2 py-0.5 font-mono text-xs font-bold text-hust-ink">
                            {c.code}
                          </span>
                        </div>
                        <div role="cell" className="w-[270px] shrink-0 pr-3">
                          <span className="truncate text-[13px] font-semibold text-hust-ink">{c.name}</span>
                        </div>
                        <div role="cell" className="w-[100px] shrink-0 text-xs tabular-nums text-hust-secondary">
                          {c.credits} tín chỉ
                        </div>
                        <div role="cell" className="w-[260px] shrink-0 truncate pr-3 text-xs text-hust-secondary">
                          {c.departmentName}
                        </div>
                        <div role="cell" className="min-w-0 flex-1 truncate pr-3 text-xs text-hust-placeholder">
                          {c.description || '—'} ({c.classCount ?? 0} lớp đã mở)
                        </div>
                        <div role="cell" className="flex w-[120px] shrink-0 items-center justify-end gap-2">
                          <IconButton
                            title="Chỉnh sửa môn học gốc (FC.LMSC.DMH.TD.01)"
                            icon={editIcon}
                            onClick={() => setCourseDialog({ open: true, item: c })}
                          />
                          <IconButton
                            title={
                              hasRef
                                ? `Không thể xóa môn học đã có ${c.classCount} lớp học phần kế thừa (E-LM-03)`
                                : 'Xóa môn học gốc (FC.LMSC.DMH.TD.02)'
                            }
                            icon={deleteIcon}
                            disabled={hasRef}
                            tone="danger"
                            onClick={() => requestDeleteCourse(c)}
                          />
                        </div>
                      </div>
                    );
                  })}

                  {filteredCourses.length === 0 && (
                    <div className="px-5 py-10 text-center text-xs leading-5 text-hust-placeholder">
                      Không tìm thấy môn học gốc nào khớp với điều kiện lọc.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* TAB 3: Bảng Danh mục Học kỳ đào tạo (FC.LMSC.DMH.01) */}
        {subTab === 'semesters' && (
          <section
            aria-label="Danh mục Học kỳ đào tạo"
            className="overflow-hidden rounded-lg border border-hust-subtle bg-white"
          >
            <div className="overflow-x-auto">
              <div role="table" aria-label="Bảng danh mục Học kỳ" className="min-w-[960px]">
                <div role="rowgroup">
                  <div
                    role="row"
                    className="flex h-10 items-center border-b border-hust-subtle bg-hust-page px-5 text-[11px] font-semibold leading-4 text-hust-placeholder"
                  >
                    <div role="columnheader" className="w-[150px] shrink-0">
                      MÃ HỌC KỲ
                    </div>
                    <div role="columnheader" className="min-w-0 flex-1">
                      TÊN HIỂN THỊ HỌC KỲ
                    </div>
                    <div role="columnheader" className="w-[160px] shrink-0">
                      NGÀY BẮT ĐẦU
                    </div>
                    <div role="columnheader" className="w-[160px] shrink-0">
                      NGÀY KẾT THÚC
                    </div>
                    <div role="columnheader" className="w-[180px] shrink-0">
                      TRẠNG THÁI
                    </div>
                    <div role="columnheader" className="w-[120px] shrink-0 text-right">
                      THAO TÁC
                    </div>
                  </div>
                </div>

                <div role="rowgroup">
                  {localSemesters.map((s) => {
                    const hasRef = (s.classCount ?? 0) > 0;
                    return (
                      <div
                        key={s.id}
                        role="row"
                        className="flex h-14 items-center border-b border-hust-subtle px-5 last:border-b-0 hover:bg-hust-page/50"
                      >
                        <div role="cell" className="w-[150px] shrink-0">
                          <span className="rounded bg-hust-support px-2 py-0.5 font-mono text-xs font-bold text-hust-ink">
                            {s.code}
                          </span>
                        </div>
                        <div role="cell" className="min-w-0 flex-1 pr-3 text-[13px] font-semibold text-hust-ink">
                          {s.fullLabel}
                        </div>
                        <div role="cell" className="w-[160px] shrink-0 font-mono text-xs text-hust-secondary">
                          {s.startDate}
                        </div>
                        <div role="cell" className="w-[160px] shrink-0 font-mono text-xs text-hust-secondary">
                          {s.endDate}
                        </div>
                        <div role="cell" className="w-[180px] shrink-0">
                          {s.isCurrent ? (
                            <span className="inline-flex items-center rounded-full border border-hust-successborder bg-hust-successbg px-2.5 py-0.5 text-[11px] font-semibold text-hust-success">
                              Học kỳ hiện hành
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full border border-hust-subtle bg-hust-support px-2.5 py-0.5 text-[11px] font-medium text-hust-secondary">
                              Đã lưu ({s.classCount ?? 0} lớp)
                            </span>
                          )}
                        </div>
                        <div role="cell" className="flex w-[120px] shrink-0 items-center justify-end gap-2">
                          <IconButton
                            title="Chỉnh sửa học kỳ (FC.LMSC.DMH.TD.01)"
                            icon={editIcon}
                            onClick={() => setSemDialog({ open: true, item: s })}
                          />
                          <IconButton
                            title={
                              hasRef
                                ? `Không thể xóa học kỳ đã có ${s.classCount} lớp học phần (E-LM-03)`
                                : 'Xóa học kỳ (FC.LMSC.DMH.TD.02)'
                            }
                            icon={deleteIcon}
                            disabled={hasRef}
                            tone="danger"
                            onClick={() => requestDeleteSemester(s)}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* TAB 4: Bảng Danh mục Khoa / Viện (FC.LMSC.DMH.05) */}
        {subTab === 'departments' && (
          <section
            aria-label="Danh mục Khoa Viện"
            className="overflow-hidden rounded-lg border border-hust-subtle bg-white"
          >
            <div className="overflow-x-auto">
              <div role="table" aria-label="Bảng danh mục Khoa Viện" className="min-w-[820px]">
                <div role="rowgroup">
                  <div
                    role="row"
                    className="flex h-10 items-center border-b border-hust-subtle bg-hust-page px-5 text-[11px] font-semibold leading-4 text-hust-placeholder"
                  >
                    <div role="columnheader" className="w-[160px] shrink-0">
                      MÃ KHOA / VIỆN
                    </div>
                    <div role="columnheader" className="min-w-0 flex-1">
                      TÊN ĐẦY ĐỦ KHOA / VIỆN
                    </div>
                    <div role="columnheader" className="w-[220px] shrink-0">
                      DỮ LIỆU THAM CHIẾU
                    </div>
                    <div role="columnheader" className="w-[120px] shrink-0 text-right">
                      THAO TÁC
                    </div>
                  </div>
                </div>

                <div role="rowgroup">
                  {localDepartments.map((d) => {
                    const hasRef = d.referenceCount > 0;
                    return (
                      <div
                        key={d.id}
                        role="row"
                        className="flex h-14 items-center border-b border-hust-subtle px-5 last:border-b-0 hover:bg-hust-page/50"
                      >
                        <div role="cell" className="w-[160px] shrink-0">
                          <span className="rounded bg-hust-support px-2 py-0.5 font-mono text-xs font-bold text-hust-ink">
                            {d.code}
                          </span>
                        </div>
                        <div role="cell" className="min-w-0 flex-1 pr-3 text-[13px] font-semibold text-hust-ink">
                          {d.name}
                        </div>
                        <div role="cell" className="w-[220px] shrink-0 text-xs tabular-nums text-hust-secondary">
                          {d.referenceCount} tài khoản / môn học
                        </div>
                        <div role="cell" className="flex w-[120px] shrink-0 items-center justify-end gap-2">
                          <IconButton
                            title="Chỉnh sửa Khoa / Viện (FC.LMSC.DMH.TD.01)"
                            icon={editIcon}
                            onClick={() => setDeptDialog({ open: true, item: d })}
                          />
                          <IconButton
                            title={
                              hasRef
                                ? `Không thể xóa Khoa/Viện đã có ${d.referenceCount} dữ liệu tham chiếu (E-LM-03)`
                                : 'Xóa Khoa / Viện (FC.LMSC.DMH.TD.02)'
                            }
                            icon={deleteIcon}
                            disabled={hasRef}
                            tone="danger"
                            onClick={() => requestDeleteDepartment(d)}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      <OpenCourseClassDialog
        open={openModal}
        onOpenChange={setOpenModal}
        semesters={localSemesters}
        courses={localCourses}
        instructors={instructors}
        existingClasses={classes}
        defaultSemesterCode={selectedSemesterCode}
        onSubmit={handleCreateClass}
      />

      <SemesterFormDialog
        open={semDialog.open}
        initial={semDialog.item}
        onOpenChange={(open) => setSemDialog((prev) => ({ ...prev, open }))}
        onSubmit={handleSaveSemester}
      />

      <DepartmentFormDialog
        open={deptDialog.open}
        initial={deptDialog.item}
        onOpenChange={(open) => setDeptDialog((prev) => ({ ...prev, open }))}
        onSubmit={handleSaveDepartment}
      />

      <CourseFormDialog
        open={courseDialog.open}
        initial={courseDialog.item}
        departments={localDepartments}
        onOpenChange={(open) => setCourseDialog((prev) => ({ ...prev, open }))}
        onSubmit={handleSaveCourse}
      />

      <ConfirmDeleteCatalogDialog
        open={deleteDialog.open}
        itemType={deleteDialog.type}
        itemCode={deleteDialog.code}
        itemName={deleteDialog.name}
        onOpenChange={(open) => setDeleteDialog((prev) => ({ ...prev, open }))}
        onConfirm={deleteDialog.onConfirm}
      />
    </div>
  );
}
