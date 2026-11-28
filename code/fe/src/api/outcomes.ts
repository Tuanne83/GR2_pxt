import { request } from './client';

/**
 * FC.LMSC.CDR — chuẩn đầu ra môn học, tab *Chuẩn đầu ra môn học* của `SCR-03`.
 *
 * Nhịp này chỉ có **phần nhập tay**: giảng viên tự khai từng chuẩn, sửa, ẩn, xóa.
 * Phần tải đề cương lên và bóc tách bằng AI (`CB.03`–`CB.08`) làm ở nhịp sau —
 * đừng dựng nút *Tải đề cương* trỏ vào đây, chưa có điểm cuối nào nhận nó.
 *
 * Chuẩn gắn với **Môn học gốc**, dùng chung cho mọi lớp của môn — giống danh mục
 * chương. Quyền sửa: giảng viên đang phụ trách ít nhất một lớp *Đang hoạt động*
 * của môn; dùng cờ `canEdit`, đừng suy từ vai trò.
 */

export type OutcomeStatus = 'active' | 'hidden';

/** Mức độ đóng góp theo đề cương Bách Khoa: I Giới thiệu · R Củng cố · M Thành thạo. */
export type ContributionLevel = 'I' | 'R' | 'M';

/** Thang Bloom dùng chung với `MD.QLTN` để đối chiếu độ khó câu hỏi. */
export type BloomLevel = 'recognize' | 'understand' | 'apply';

export const CONTRIBUTION_LABEL: Record<ContributionLevel, string> = {
  I: 'Giới thiệu',
  R: 'Củng cố',
  M: 'Thành thạo',
};

export const BLOOM_LABEL: Record<BloomLevel, string> = {
  recognize: 'Nhận biết',
  understand: 'Thông hiểu',
  apply: 'Vận dụng',
};

/** `BR.CDR.03`: mã tối đa 10 ký tự, phát biểu 1–500, mỗi môn tối đa 20 chuẩn. */
export const OUTCOME_CODE_MAX = 10;
export const OUTCOME_STATEMENT_MAX = 500;
export const OUTCOMES_PER_COURSE_MAX = 20;

export interface Outcome {
  id: string;
  code: string;
  statementVi: string;
  statementEn: string | null;
  linkedPlo: string | null;
  contributionLevel: ContributionLevel;
  bloomLevel: BloomLevel;
  orderNo: number;
  /** Chuẩn do giảng viên nhập hoặc sửa tay, không phải do AI bóc tách. */
  isManual: boolean;
  /** `hidden` thì làm mờ dòng — chuẩn vẫn hiển thị, chỉ không chọn được cho dữ liệu mới. */
  status: OutcomeStatus;
  /** Lớn hơn 0 thì **chỉ ẩn được, không xóa được** — làm mờ nút Xóa. */
  referenceCount: number;
  createdByCode: string;
}

export interface OutcomeList {
  courseId: string;
  courseCode: string;
  courseName: string;
  canEdit: boolean;
  /** Đã đạt 20 chuẩn — làm mờ nút Thêm. */
  atCapacity: boolean;
  /** Gồm cả chuẩn đang ẩn, theo thứ tự. */
  outcomes: Outcome[];
  /**
   * Nói rõ `referenceCount` chỉ đếm được dữ liệu trong CSDL của Core. Hiện câu
   * này cạnh nút Xóa để giảng viên biết con số 0 không đảm bảo là không ai dùng.
   */
  referenceNote: string;
}

export function listOutcomes(courseId: string): Promise<OutcomeList> {
  return request<OutcomeList>(`/academic/courses/${courseId}/outcomes`);
}

export interface OutcomeResult {
  message: string;
  outcome: Outcome;
}

export interface CreateOutcomeInput {
  code: string;
  statementVi: string;
  statementEn?: string;
  linkedPlo?: string;
  contributionLevel: ContributionLevel;
  /**
   * Bắt buộc, dù đề cương không ghi mức Bloom.
   *
   * Chuẩn nhập tay có hiệu lực ngay nên phải đủ dữ liệu để `MD.QLTN` đối chiếu
   * độ khó câu hỏi (`BR.CDR.03`). Hộp chọn nên mặc định *Thông hiểu* và ghi rõ
   * đây là mức do giảng viên chốt, không trích từ đề cương.
   */
  bloomLevel: BloomLevel;
}

/** Trùng mã trong môn, hoặc môn đã đủ 20 chuẩn, đều trả `E-LM-14`. */
export function createOutcome(
  courseId: string,
  input: CreateOutcomeInput,
): Promise<OutcomeResult> {
  return request<OutcomeResult>(`/academic/courses/${courseId}/outcomes`, {
    method: 'POST',
    body: input,
  });
}

/**
 * Sửa chuẩn — `TD.02`.
 *
 * Truyền chuỗi rỗng cho `statementEn` hoặc `linkedPlo` để **xóa** giá trị đó.
 * Sửa nội dung KHÔNG làm mất nhãn chuẩn trên câu hỏi và tiêu chí barem cũ.
 */
export function updateOutcome(
  outcomeId: string,
  input: Partial<CreateOutcomeInput>,
): Promise<OutcomeResult> {
  return request<OutcomeResult>(`/academic/outcomes/${outcomeId}`, {
    method: 'PATCH',
    body: input,
  });
}

/** Ẩn chuẩn không còn dùng — dữ liệu đã gắn vẫn giữ nguyên nhãn (`TD.03`). */
export function hideOutcome(outcomeId: string): Promise<OutcomeResult> {
  return request<OutcomeResult>(`/academic/outcomes/${outcomeId}/hide`, { method: 'POST' });
}

export function showOutcome(outcomeId: string): Promise<OutcomeResult> {
  return request<OutcomeResult>(`/academic/outcomes/${outcomeId}/show`, { method: 'POST' });
}

/** Chuẩn đã có tham chiếu thì trả `E-LM-03` — gợi ý người dùng dùng *Ẩn*. */
export function deleteOutcome(outcomeId: string): Promise<void> {
  return request<void>(`/academic/outcomes/${outcomeId}`, { method: 'DELETE' });
}
