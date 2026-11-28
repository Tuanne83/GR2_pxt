import { useCallback, useEffect, useMemo, useState } from 'react';
import AdminCatalogPage, { type AdminCatalogStats } from '@/pages/admin/AdminCatalogPage';
import type {
  CatalogCourse,
  CatalogDepartment,
  CatalogInstructor,
  CatalogSemester,
  CourseClassRow,
} from '@/pages/admin/catalog.mock';
import type { NewCourseClassInput } from '@/components/admin/OpenCourseClassDialog';
import type {
  CourseFormInput,
  DepartmentFormInput,
  SemesterFormInput,
} from '@/components/admin/CatalogManageDialogs';
import {
  createCourse,
  createDepartment,
  createSemester,
  deleteCourse,
  deleteDepartment,
  deleteSemester,
  listCourses,
  listDepartments,
  listSemesters,
  updateCourse,
  updateDepartment,
  updateSemester,
  type Course,
  type Department,
  type Semester,
} from '@/api/catalog';
import {
  listClasses,
  listInstructors,
  openClass,
  type CourseClass,
  type Instructor,
} from '@/api/classes';
import { ApiError } from '@/api/client';
import { errorMessage } from '@/api/errors';
import { getInitials } from '@/lib/format';

/**
 * Nối `SCR-AD-02` với backend — `FC.LMSC.DMH` và `FC.LMSC.MLH`.
 *
 * Cùng khuôn với `AdminUsersRoute`: màn hình chỉ dựng hình và nhận dữ liệu qua
 * props, chỗ này lo gọi API và chuyển đổi hình dạng. Hai bên sửa độc lập được.
 */

function toSemester(s: Semester): CatalogSemester {
  return {
    id: s.id,
    code: s.code,
    label: s.code,
    fullLabel: s.name,
    startDate: s.startDate,
    endDate: s.endDate,
    isCurrent: s.isCurrent,
    classCount: s.classCount,
  };
}

function toDepartment(d: Department): CatalogDepartment {
  return {
    id: d.id,
    code: d.code,
    name: d.name,
    referenceCount: d.referenceCount,
  };
}

function toCourse(c: Course): CatalogCourse {
  return {
    id: c.id,
    code: c.code,
    name: c.name,
    credits: c.credits,
    departmentId: c.departmentId,
    departmentName: c.departmentName,
    departmentDisplay: c.departmentName,
    description: c.description,
    classCount: c.classCount,
    topicCount: c.topicCount,
  };
}

function toInstructor(i: Instructor): CatalogInstructor {
  return {
    id: i.id,
    name: i.fullName,
    initials: getInitials(i.fullName, 'last2'),
    email: i.email,
    unitShort: i.departmentName,
    unitDisplay: i.departmentName,
    // Máy chủ đã loại tài khoản Đã khóa khỏi danh bạ, nên mọi người ở đây đều
    // phân công được — kể cả tài khoản Chờ kích hoạt.
    active: i.status !== 'locked',
  };
}

function toClassRow(c: CourseClass): CourseClassRow {
  return {
    id: c.id,
    semesterCode: c.semesterCode,
    courseCode: c.courseCode,
    courseName: c.courseName,
    credits: 0, // điền lại ở `buildRows` từ danh mục môn học
    classCode: c.classCode,
    displayName: c.name,
    departmentName: c.departmentName,
    instructorName: c.instructorName,
    instructorInitials: getInitials(c.instructorName, 'last2'),
    instructorUnit: c.instructorCode,
    enrolledCount: c.currentEnrollment,
    maxCapacity: c.maxStudents,
    schedule: c.schedule ?? '',
    room: c.room ?? '',
    aiModules: {
      rag: c.aiTutorEnabled,
      barem: c.aiEssayEnabled,
      quiz: c.aiQuizEnabled,
      roadmap: c.aiPathEnabled,
    },
    status: c.status === 'active' ? 'open' : 'closed',
  };
}

function buildStats(classes: CourseClass[]): AdminCatalogStats {
  const open = classes.filter((c) => c.status === 'active');
  const fullAi = open.filter(
    (c) => c.aiTutorEnabled && c.aiEssayEnabled && c.aiQuizEnabled && c.aiPathEnabled,
  );
  const enrollments = classes.reduce((sum, c) => sum + c.currentEnrollment, 0);

  return {
    openClassesCount: open.length,
    openClassesNote: `${classes.length - open.length} lớp đã kết thúc`,
    fullAiClassesCount: fullAi.length,
    totalEnrollments: String(enrollments),
    enrollmentNote: `trên ${classes.length} lớp học phần`,
  };
}

export default function AdminCatalogRoute() {
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [classes, setClasses] = useState<CourseClass[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    try {
      const [s, c, i, cl, depts] = await Promise.all([
        listSemesters(),
        listCourses(),
        listInstructors(),
        listClasses(),
        listDepartments(),
      ]);
      setSemesters(s);
      setCourses(c);
      setInstructors(i);
      setClasses(cl);
      setDepartments(depts);
      setError(null);
    } catch (err) {
      setError(errorMessage(err instanceof ApiError ? err.code : 'E-SYS-500'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  // Số tín chỉ nằm ở danh mục môn học, không ở bản ghi lớp — ghép lại để bảng
  // lớp hiện đủ thông tin mà không cần máy chủ trả trùng dữ liệu.
  const rows = useMemo(() => {
    const creditsByCode = new Map(courses.map((c) => [c.code, c.credits]));
    return classes.map((c) => ({
      ...toClassRow(c),
      credits: creditsByCode.get(c.courseCode) ?? 0,
    }));
  }, [classes, courses]);

  /**
   * Mở lớp — `FC.LMSC.MLH.CB.06`.
   */
  const handleOpenClass = useCallback(
    async (input: NewCourseClassInput) => {
      const semester = semesters.find((s) => s.code === input.semesterCode);
      if (!semester) throw { code: 'E-SYS-400' };

      await openClass({
        semesterId: semester.id,
        courseId: input.courseId,
        classCode: input.classCode,
        name: input.displayName,
        instructorId: input.instructorId,
        schedule: input.schedule || undefined,
        room: input.room || undefined,
        maxStudents: input.maxCapacity,
        aiTutorEnabled: input.aiModules.rag,
        aiEssayEnabled: input.aiModules.barem,
        aiQuizEnabled: input.aiModules.quiz,
        aiPathEnabled: input.aiModules.roadmap,
      });

      await reload();
    },
    [semesters, reload],
  );

  const handleCreateSemester = useCallback(
    async (input: SemesterFormInput) => {
      await createSemester(input);
      await reload();
    },
    [reload],
  );

  const handleUpdateSemester = useCallback(
    async (id: string, input: Partial<SemesterFormInput>) => {
      await updateSemester(id, input);
      await reload();
    },
    [reload],
  );

  const handleDeleteSemester = useCallback(
    async (id: string) => {
      await deleteSemester(id);
      await reload();
    },
    [reload],
  );

  const handleCreateDepartment = useCallback(
    async (input: DepartmentFormInput) => {
      await createDepartment(input);
      await reload();
    },
    [reload],
  );

  const handleUpdateDepartment = useCallback(
    async (id: string, input: Partial<DepartmentFormInput>) => {
      await updateDepartment(id, input);
      await reload();
    },
    [reload],
  );

  const handleDeleteDepartment = useCallback(
    async (id: string) => {
      await deleteDepartment(id);
      await reload();
    },
    [reload],
  );

  const handleCreateCourse = useCallback(
    async (input: CourseFormInput) => {
      await createCourse({
        code: input.code,
        name: input.name,
        credits: input.credits,
        departmentId: input.departmentId,
        description: input.description,
      });
      await reload();
    },
    [reload],
  );

  const handleUpdateCourse = useCallback(
    async (id: string, input: Partial<CourseFormInput>) => {
      await updateCourse(id, {
        code: input.code,
        name: input.name,
        credits: input.credits,
        departmentId: input.departmentId,
        description: input.description,
      });
      await reload();
    },
    [reload],
  );

  const handleDeleteCourse = useCallback(
    async (id: string) => {
      await deleteCourse(id);
      await reload();
    },
    [reload],
  );

  if (loading) {
    return <p className="p-8 text-sm text-hust-secondary">Đang tải danh mục học phần…</p>;
  }

  if (error) {
    return (
      <div className="flex flex-col items-start gap-3 p-8">
        <p className="text-sm text-hust-error">{error}</p>
        <button
          type="button"
          onClick={() => void reload()}
          className="rounded-md border border-hust-subtle bg-white px-3 py-1.5 text-xs font-medium hover:bg-hust-support"
        >
          Thử lại
        </button>
      </div>
    );
  }

  return (
    <AdminCatalogPage
      semesters={semesters.map(toSemester)}
      courses={courses.map(toCourse)}
      instructors={instructors.map(toInstructor)}
      departments={departments.map(toDepartment)}
      initialClasses={rows}
      stats={buildStats(classes)}
      onOpenClass={handleOpenClass}
      onCreateSemester={handleCreateSemester}
      onUpdateSemester={handleUpdateSemester}
      onDeleteSemester={handleDeleteSemester}
      onCreateDepartment={handleCreateDepartment}
      onUpdateDepartment={handleUpdateDepartment}
      onDeleteDepartment={handleDeleteDepartment}
      onCreateCourse={handleCreateCourse}
      onUpdateCourse={handleUpdateCourse}
      onDeleteCourse={handleDeleteCourse}
    />
  );
}
