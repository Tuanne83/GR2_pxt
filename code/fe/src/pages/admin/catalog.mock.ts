/**
 * Dữ liệu mẫu cho màn hình SCR-AD-02 (Danh mục Học phần & Phân lớp theo Học kỳ)
 * và SCR-AD-02-M1 (Mở lớp học phần mới & Phân công giảng viên) — FC.LMSC.DMH, FC.LMSC.MLH.
 */

export interface AiModulesConfig {
  rag: boolean;
  barem: boolean;
  quiz: boolean;
  roadmap: boolean;
}

export interface CatalogDepartment {
  id: string;
  code: string;
  name: string;
  /** Số tài khoản và môn học đang trỏ tới. Lớn hơn 0 thì không xóa được (E-LM-03). */
  referenceCount: number;
}

export interface CatalogSemester {
  id: string;
  code: string;
  label: string;
  fullLabel: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  /** Số lớp học phần đã mở trong kỳ. Lớn hơn 0 thì không xóa được (E-LM-03). */
  classCount?: number;
}

export interface CatalogCourse {
  id: string;
  code: string;
  name: string;
  credits: number;
  departmentId?: string;
  departmentName: string;
  departmentDisplay: string;
  description?: string | null;
  /** Số lớp đã mở từ môn này. Lớn hơn 0 thì khóa ô Mã môn và làm mờ nút Xóa (BR.DMH.03). */
  classCount?: number;
  topicCount?: number;
}

export interface CatalogInstructor {
  id: string;
  name: string;
  initials: string;
  email: string;
  unitShort: string;
  unitDisplay: string;
  active: boolean;
}

export interface CourseClassRow {
  id: string;
  semesterCode: string;
  courseCode: string;
  courseName: string;
  credits: number;
  classCode: string;
  displayName: string;
  departmentName: string;
  instructorName: string;
  instructorInitials: string;
  /** Nhãn bộ môn hiển thị phụ dưới tên giảng viên (VD: "• BM KHMT") */
  instructorUnit?: string;
  enrolledCount: number;
  maxCapacity: number;
  schedule: string;
  room: string;
  aiModules: AiModulesConfig;
  status: 'open' | 'closed';
}

export const MOCK_DEPARTMENTS: CatalogDepartment[] = [
  {
    id: 'dept-soict',
    code: 'SOICT',
    name: 'Trường Công nghệ Thông tin và Truyền thông',
    referenceCount: 11,
  },
  {
    id: 'dept-seee',
    code: 'SEEE',
    name: 'Trường Điện — Điện tử',
    referenceCount: 3,
  },
  {
    id: 'dept-fami',
    code: 'FAMI',
    name: 'Khoa Toán — Tin',
    referenceCount: 0,
  },
];

export const MOCK_SEMESTERS: CatalogSemester[] = [
  {
    id: 'sem-2025-2',
    code: '2025.2',
    label: 'Học kỳ 2025.2',
    fullLabel: 'Học kỳ 2025.2 (Kỳ 2 năm 2025-2026)',
    startDate: '2026-02-15',
    endDate: '2026-06-30',
    isCurrent: true,
    classCount: 3,
  },
  {
    id: 'sem-2025-1',
    code: '2025.1',
    label: 'Học kỳ 2025.1',
    fullLabel: 'Học kỳ 2025.1 (Kỳ 1 năm 2025-2026)',
    startDate: '2025-09-02',
    endDate: '2026-01-18',
    isCurrent: false,
    classCount: 2,
  },
];

export const MOCK_CATALOG_COURSES: CatalogCourse[] = [
  {
    id: 'crs-it4010',
    code: 'IT4010',
    name: 'Mạng máy tính nâng cao',
    credits: 3,
    departmentId: 'dept-soict',
    departmentName: 'Trường Công nghệ Thông tin và Truyền thông',
    departmentDisplay: 'Trường Công nghệ Thông tin và Truyền thông',
    description: 'Kiến trúc mạng phân tán, định tuyến BGP/OSPF và an toàn giao thức.',
    classCount: 0,
    topicCount: 4,
  },
  {
    id: 'crs-cs101',
    code: 'CS101',
    name: 'Cấu trúc Dữ liệu & Giải thuật',
    credits: 3,
    departmentId: 'dept-soict',
    departmentName: 'Trường Công nghệ Thông tin và Truyền thông',
    departmentDisplay: 'Trường Công nghệ Thông tin và Truyền thông',
    description: 'Cây tìm kiếm nhị phân, AVL, đồ thị, quy hoạch động và độ phức tạp.',
    classCount: 1,
    topicCount: 6,
  },
  {
    id: 'crs-it3080',
    code: 'IT3080',
    name: 'Mạng máy tính',
    credits: 3,
    departmentId: 'dept-soict',
    departmentName: 'Trường Công nghệ Thông tin và Truyền thông',
    departmentDisplay: 'Trường Công nghệ Thông tin và Truyền thông',
    description: 'Mô hình TCP/IP, tầng ứng dụng, vận chuyển, mạng và liên kết dữ liệu.',
    classCount: 2,
    topicCount: 4,
  },
  {
    id: 'crs-it4440',
    code: 'IT4440',
    name: 'Kiến trúc Phần mềm',
    credits: 4,
    departmentId: 'dept-soict',
    departmentName: 'Trường Công nghệ Thông tin và Truyền thông',
    departmentDisplay: 'Trường Công nghệ Thông tin và Truyền thông',
    description: 'Mẫu kiến trúc Microservices, Event-driven, Clean Architecture và DDD.',
    classCount: 1,
    topicCount: 5,
  },
];

export const MOCK_INSTRUCTORS: CatalogInstructor[] = [
  {
    id: 'ins-1',
    name: 'TS. Nguyễn Văn Hùng',
    initials: 'NH',
    email: 'hung.nv@hust.edu.vn',
    unitShort: '• Khoa MMT & TT',
    unitDisplay: 'Khoa MMT & TT',
    active: true,
  },
  {
    id: 'ins-2',
    name: 'TS. Nguyễn Văn An',
    initials: 'NA',
    email: 'an.nv@hust.edu.vn',
    unitShort: '• BM KHMT',
    unitDisplay: 'BM KHMT',
    active: true,
  },
  {
    id: 'ins-3',
    name: 'PGS. Trần Hoàng Nam',
    initials: 'TH',
    email: 'nam.th@hust.edu.vn',
    unitShort: '',
    unitDisplay: 'Khoa KTMT',
    active: true,
  },
  {
    id: 'ins-4',
    name: 'TS. Vũ Đình Tuấn',
    initials: 'VD',
    email: 'tuan.vd@hust.edu.vn',
    unitShort: '',
    unitDisplay: 'BM CNPM',
    active: true,
  },
];

export const MOCK_COURSE_CLASSES: CourseClassRow[] = [
  {
    id: 'cls-148290',
    semesterCode: '2025.2',
    courseCode: 'CS101',
    courseName: 'Cấu trúc Dữ liệu & Giải thuật',
    credits: 3,
    classCode: '148290',
    displayName: 'Lớp Cấu trúc Dữ liệu & Giải thuật — Thứ 2 Kíp 1',
    departmentName: 'Trường Công nghệ Thông tin và Truyền thông',
    instructorName: 'TS. Nguyễn Văn An',
    instructorInitials: 'NA',
    instructorUnit: '• BM KHMT',
    enrolledCount: 48,
    maxCapacity: 60,
    schedule: 'Thứ 2 (Tiết 1-3)',
    room: 'D9-301',
    aiModules: { rag: true, barem: true, quiz: true, roadmap: true },
    status: 'open',
  },
  {
    id: 'cls-148291',
    semesterCode: '2025.2',
    courseCode: 'IT3080',
    courseName: 'Mạng máy tính',
    credits: 3,
    classCode: '148291',
    displayName: 'Lớp Mạng máy tính — Thứ 3 Kíp 1',
    departmentName: 'Trường Công nghệ Thông tin và Truyền thông',
    instructorName: 'PGS. Trần Hoàng Nam',
    instructorInitials: 'TH',
    enrolledCount: 54,
    maxCapacity: 60,
    schedule: 'Thứ 3 (Tiết 1-3)',
    room: 'D9-402',
    aiModules: { rag: true, barem: true, quiz: true, roadmap: true },
    status: 'open',
  },
  {
    id: 'cls-148292',
    semesterCode: '2025.2',
    courseCode: 'IT4440',
    courseName: 'Kiến trúc Phần mềm',
    credits: 4,
    classCode: '148292',
    displayName: 'Lớp Kiến trúc Phần mềm — Thứ 4 Kíp 1',
    departmentName: 'Trường Công nghệ Thông tin và Truyền thông',
    instructorName: 'TS. Vũ Đình Tuấn',
    instructorInitials: 'VD',
    enrolledCount: 42,
    maxCapacity: 50,
    schedule: 'Thứ 4 (Tiết 1-3)',
    room: 'D9-401',
    aiModules: { rag: true, barem: true, quiz: true, roadmap: true },
    status: 'open',
  },
];
