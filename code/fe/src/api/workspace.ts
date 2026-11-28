import { request } from './client';

/**
 * FC.LMSC.KGL — Dashboard `SCR-02` và Không gian lớp học `SCR-03`.
 *
 * Hai điều quan trọng cho bên dựng màn hình:
 *
 * 1. **Đừng tự suy quyền từ vai trò.** Máy chủ trả `membership` và `canManage`;
 *    dùng hai cờ đó. Quản trị viên xem được lớp nhưng `canManage` vẫn là `false`,
 *    còn giảng viên của lớp *Đã kết thúc* cũng vậy.
 * 2. **Đừng tự tính xem phân hệ AI có bật hay không.** Trạng thái thật là phép
 *    giao ba tầng (công tắc toàn trường, phạm vi lớp áp dụng, cờ cấp lớp) nên
 *    chỉ máy chủ tính được — dùng `aiFlags` và `tabs` trả về.
 */

export type ClassStatus = 'active' | 'ended';
export type Membership = 'instructor' | 'student' | 'admin' | 'outsider';

export type AiFlagKey =
  | 'FLAG_AI_TUTOR_RAG'
  | 'FLAG_AI_ESSAY_GRADING'
  | 'FLAG_AI_QUIZ_GEN'
  | 'FLAG_AI_LEARNING_PATH';

/** Tên tiếng Việt của bốn phân hệ, để gắn huy hiệu trên thẻ lớp. */
export const AI_MODULE_LABEL: Record<AiFlagKey, string> = {
  FLAG_AI_TUTOR_RAG: 'Trợ giảng AI',
  FLAG_AI_ESSAY_GRADING: 'Chấm tự luận',
  FLAG_AI_QUIZ_GEN: 'Sinh đề trắc nghiệm',
  FLAG_AI_LEARNING_PATH: 'Lộ trình học tập',
};

export interface SemesterChoice {
  id: string;
  code: string;
  name: string;
  isCurrent: boolean;
}

export interface ClassCard {
  id: string;
  classCode: string;
  name: string;
  courseCode: string;
  courseName: string;
  credits: number;
  departmentName: string;
  semesterCode: string;
  instructorName: string;
  schedule: string | null;
  room: string | null;
  enrolledCount: number;
  maxStudents: number;
  status: ClassStatus;
  /** Chỉ các phân hệ đang KHẢ DỤNG THẬT cho lớp — dùng trực tiếp làm huy hiệu. */
  activeAiModules: AiFlagKey[];
}

export interface Dashboard {
  role: 'admin' | 'instructor' | 'student';
  semesters: SemesterChoice[];
  selectedSemesterId: string | null;
  classes: ClassCard[];
  unreadCount: number;
  /**
   * Câu hiển thị ở khung trạng thái trống. Khác `null` nghĩa là **không có lớp
   * nào** — hiện câu này thay vì bảng rỗng, và đừng tự viết lại câu khác.
   */
  emptyMessage: string | null;
}

/**
 * Danh sách lớp theo học kỳ.
 *
 * Không truyền `semesterId` thì máy chủ tự chọn học kỳ hiện hành. Mã học kỳ lạ
 * cũng rơi về kỳ mặc định chứ không trả rỗng, nên danh sách rỗng luôn có nghĩa
 * thật là "người này không có lớp nào trong kỳ".
 */
export function getDashboard(params?: {
  semesterId?: string;
  keyword?: string;
}): Promise<Dashboard> {
  return request<Dashboard>('/workspace/dashboard', { query: params });
}

export interface ClassMember {
  id: string;
  loginCode: string;
  fullName: string;
  email: string;
}

export interface WorkspaceTab {
  /** Khóa ổn định để định tuyến: `tong-quan`, `tai-lieu`, `tro-giang`, ... */
  key: string;
  label: string;
  /**
   * Sai nghĩa là phân hệ AI đang tạm ngưng — **vẫn hiện tab** kèm nhãn *Tạm
   * ngưng / Bảo trì* và câu `unavailableMessage`. Ẩn tab đi thì người dùng
   * tưởng tính năng không tồn tại (`NL.02`).
   */
  available: boolean;
  unavailableMessage: string | null;
}

export interface ClassWorkspace {
  id: string;
  classCode: string;
  name: string;
  /** Mã môn học gốc — cần để gọi danh mục chương và chuẩn đầu ra của tab trong `SCR-03`. */
  courseId: string;
  courseCode: string;
  courseName: string;
  credits: number;
  departmentName: string;
  semesterCode: string;
  semesterName: string;
  schedule: string | null;
  room: string | null;
  status: ClassStatus;
  enrolledCount: number;
  maxStudents: number;
  membership: Membership;
  /** Chỉ giảng viên phụ trách lớp *Đang hoạt động* mới `true`. */
  canManage: boolean;
  instructor: ClassMember;
  students: ClassMember[];
  aiFlags: Record<AiFlagKey, boolean>;
  /** Thanh tab đã lọc theo vai trò — dựng thẳng, không cần tự thêm bớt. */
  tabs: WorkspaceTab[];
}

/** Không phải thành viên lớp thì trả `E-LM-07` — điều hướng về `SCR-02`. */
export function getClassWorkspace(classId: string): Promise<ClassWorkspace> {
  return request<ClassWorkspace>(`/workspace/classes/${classId}`);
}
