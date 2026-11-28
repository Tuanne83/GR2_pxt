import { request } from './client';
import type { UserRole } from './session';

/**
 * FC.LMSC.MLH — mở lớp học phần và phân công giảng viên (`SCR-AD-02`,
 * hộp thoại `SCR-AD-02-M1`). Chỉ Quản trị viên.
 *
 * Ba điều giao diện cần biết:
 * - **Học kỳ, Môn học gốc và Mã lớp không sửa được sau khi mở** — chúng là định
 *   danh học vụ của lớp. `UpdateClassInput` cố ý không có ba trường đó.
 * - **Khoa/Viện quản lý là trường chỉ đọc**, máy chủ suy ra từ Môn học gốc.
 * - Cùng một mã lớp ở **hai học kỳ khác nhau là hợp lệ**; chỉ trùng trong cùng
 *   một kỳ mới trả `E-LM-04`.
 */

export type ClassStatus = 'active' | 'ended';

export interface CourseClass {
  id: string;
  classCode: string;
  name: string;

  semesterId: string;
  semesterCode: string;
  courseId: string;
  courseCode: string;
  courseName: string;
  /** Suy ra từ Môn học gốc — hiển thị chỉ đọc trên hộp thoại. */
  departmentName: string;

  instructorId: string;
  instructorName: string;
  instructorCode: string;

  schedule: string | null;
  room: string | null;

  currentEnrollment: number;
  maxStudents: number;
  status: ClassStatus;

  aiTutorEnabled: boolean;
  aiEssayEnabled: boolean;
  aiQuizEnabled: boolean;
  aiPathEnabled: boolean;

  createdAt: string;
}

/** `BR.MLH.02`: sĩ số tối đa từ 1 đến 300, mặc định 60. */
export const MAX_STUDENTS_MIN = 1;
export const MAX_STUDENTS_MAX = 300;
export const MAX_STUDENTS_DEFAULT = 60;

export interface OpenClassInput {
  semesterId: string;
  courseId: string;
  classCode: string;
  name: string;
  instructorId: string;
  schedule?: string;
  room?: string;
  /** Bỏ trống thì máy chủ dùng 60. */
  maxStudents?: number;
  /** Bỏ trống thì máy chủ BẬT — lớp mở ra là để dùng được ngay. */
  aiTutorEnabled?: boolean;
  aiEssayEnabled?: boolean;
  aiQuizEnabled?: boolean;
  aiPathEnabled?: boolean;
}

export type UpdateClassInput = Partial<
  Pick<
    OpenClassInput,
    | 'name'
    | 'instructorId'
    | 'schedule'
    | 'room'
    | 'maxStudents'
    | 'aiTutorEnabled'
    | 'aiEssayEnabled'
    | 'aiQuizEnabled'
    | 'aiPathEnabled'
  >
>;

export type ListClassesQuery = {
  keyword?: string;
  semesterId?: string;
  courseId?: string;
  instructorId?: string;
  status?: ClassStatus;
};

export function listClasses(query: ListClassesQuery = {}): Promise<CourseClass[]> {
  return request<CourseClass[]>('/academic/classes', { query });
}

export interface OpenClassResult {
  message: string;
  courseClass: CourseClass;
}

/**
 * Mở lớp — lớp khởi tạo **trống**, giảng viên nhận thông báo nội bộ.
 *
 * Việc ghi danh sinh viên (`FC.LMSC.GDS`) không thuộc phạm vi GR2, nên hộp thoại
 * không có bước tải danh sách sinh viên.
 */
export function openClass(input: OpenClassInput): Promise<OpenClassResult> {
  return request<OpenClassResult>('/academic/classes', { method: 'POST', body: input });
}

/**
 * Sửa lớp. Đổi `instructorId` thì **cả giảng viên cũ và mới đều nhận thông báo**.
 *
 * Hạ `maxStudents` xuống dưới `currentEnrollment` sẽ bị từ chối với `E-LM-05` —
 * dùng `currentEnrollment` để đặt mức sàn cho ô nhập ngay trên giao diện.
 */
export function updateClass(id: string, input: UpdateClassInput): Promise<CourseClass> {
  return request<CourseClass>(`/academic/classes/${id}`, { method: 'PATCH', body: input });
}

/**
 * Kết thúc / lưu trữ lớp. Chỉ đổi trạng thái: giảng viên và sinh viên **vẫn xem
 * được** học liệu và sổ điểm.
 */
export function endClass(id: string): Promise<CourseClass> {
  return request<CourseClass>(`/academic/classes/${id}/end`, { method: 'POST', body: {} });
}

/**
 * Xóa lớp mở nhầm. Lớp đã có sinh viên hoặc học liệu bị chặn với `E-LM-03` —
 * lúc đó dùng `endClass` thay vì xóa.
 */
export function deleteClass(id: string): Promise<void> {
  return request<void>(`/academic/classes/${id}`, { method: 'DELETE' });
}

export interface Instructor {
  id: string;
  loginCode: string;
  fullName: string;
  email: string;
  departmentName: string;
  role?: UserRole;
  status: 'active' | 'pending_activation' | 'locked';
  activeClassCount: number;
}

/**
 * Danh bạ Giảng viên cho hộp thoại phân công.
 *
 * Máy chủ đã loại tài khoản **Đã khóa**. Tài khoản *Chờ kích hoạt* VẪN còn
 * trong danh bạ — giảng viên mới được cấp tài khoản phải nhận được lớp trước
 * khi họ đăng nhập lần đầu.
 */
export function listInstructors(): Promise<Instructor[]> {
  return request<Instructor[]>('/academic/instructors');
}
