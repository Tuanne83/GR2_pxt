import { request } from './client';

/**
 * FC.LMSC.DMH — danh mục Khoa/Viện, Học kỳ và Môn học gốc trên `SCR-AD-02`.
 *
 * Chỉ Quản trị viên gọi được; vai trò khác nhận `E-AU-08`.
 *
 * Ba quy tắc mà giao diện cần biết để báo lỗi đúng chỗ:
 * - Mã danh mục được máy chủ **tự viết hoa và cắt khoảng trắng**, trùng thì trả
 *   `E-LM-01` kèm `field: 'code'`.
 * - Học kỳ phải có ngày kết thúc **sau** ngày bắt đầu, môn học phải có số tín
 *   chỉ nguyên trong khoảng 1–10 — vi phạm trả `E-LM-02`.
 * - Danh mục đã có dữ liệu tham chiếu thì **không xóa được**, trả `E-LM-03`.
 *   Dùng `referenceCount` / `classCount` để làm mờ nút Xóa trước khi người dùng
 *   bấm, thay vì để họ bấm rồi nhận lỗi.
 */

// ──────────────── Khoa / Viện ────────────────

export interface Department {
  id: string;
  code: string;
  name: string;
  /** Số tài khoản và môn học đang trỏ tới. Lớn hơn 0 thì không xóa được. */
  referenceCount: number;
}

export function listDepartments(): Promise<Department[]> {
  return request<Department[]>('/academic/departments');
}

export function createDepartment(input: { code: string; name: string }): Promise<Department> {
  return request<Department>('/academic/departments', { method: 'POST', body: input });
}

export function updateDepartment(
  id: string,
  input: { code?: string; name?: string },
): Promise<Department> {
  return request<Department>(`/academic/departments/${id}`, { method: 'PATCH', body: input });
}

export function deleteDepartment(id: string): Promise<void> {
  return request<void>(`/academic/departments/${id}`, { method: 'DELETE' });
}

// ──────────────── Học kỳ ────────────────

export interface Semester {
  id: string;
  code: string;
  name: string;
  startDate: string;
  endDate: string;
  /** Tối đa một học kỳ mang cờ này trên toàn hệ thống. */
  isCurrent: boolean;
  classCount: number;
}

export interface SemesterInput {
  code: string;
  name: string;
  /** Dạng `YYYY-MM-DD`. */
  startDate: string;
  endDate: string;
  isCurrent?: boolean;
}

/** Mới nhất trước — Quản trị viên làm việc với kỳ gần nhất. */
export function listSemesters(): Promise<Semester[]> {
  return request<Semester[]>('/academic/semesters');
}

export function createSemester(input: SemesterInput): Promise<Semester> {
  return request<Semester>('/academic/semesters', { method: 'POST', body: input });
}

/**
 * Bật `isCurrent` sẽ **tự gỡ cờ của học kỳ cũ** ở phía máy chủ, trong cùng một
 * giao dịch. Giao diện không cần gỡ cờ thủ công, chỉ cần tải lại danh sách.
 */
export function updateSemester(id: string, input: Partial<SemesterInput>): Promise<Semester> {
  return request<Semester>(`/academic/semesters/${id}`, { method: 'PATCH', body: input });
}

export function deleteSemester(id: string): Promise<void> {
  return request<void>(`/academic/semesters/${id}`, { method: 'DELETE' });
}

// ──────────────── Môn học gốc ────────────────

export interface Course {
  id: string;
  code: string;
  name: string;
  credits: number;
  departmentId: string;
  departmentName: string;
  description: string | null;
  /** Số lớp học phần đã mở từ môn này. Lớn hơn 0 thì **mã môn khóa lại**. */
  classCount: number;
  topicCount: number;
}

export interface CourseInput {
  code: string;
  name: string;
  /** Số nguyên từ 1 đến 10. */
  credits: number;
  departmentId: string;
  description?: string;
}

export function listCourses(
  query: { keyword?: string; departmentId?: string } = {},
): Promise<Course[]> {
  return request<Course[]>('/academic/courses', { query });
}

export function createCourse(input: CourseInput): Promise<Course> {
  return request<Course>('/academic/courses', { method: 'POST', body: input });
}

/**
 * Sửa môn học. **Mã môn không sửa được sau khi môn đã có lớp học phần** — lúc
 * đó máy chủ trả 409; dùng `classCount` để vô hiệu hóa ô mã từ trước.
 */
export function updateCourse(id: string, input: Partial<CourseInput>): Promise<Course> {
  return request<Course>(`/academic/courses/${id}`, { method: 'PATCH', body: input });
}

export function deleteCourse(id: string): Promise<void> {
  return request<void>(`/academic/courses/${id}`, { method: 'DELETE' });
}
