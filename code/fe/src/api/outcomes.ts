import { request } from './client';

/**
 * FC.LMSC.CDR — chuẩn đầu ra môn học, tab *Chuẩn đầu ra môn học* của `SCR-03`.
 *
 * Hai nguồn dữ liệu, 2 nhóm hàm trong file này:
 * 1. **Nhập tay** (Mục trên) — `listOutcomes`/`createOutcome`/`updateOutcome`/
 *    `hideOutcome`/`showOutcome`/`deleteOutcome`. Chuẩn nhập tay có hiệu lực
 *    NGAY, không qua bước duyệt.
 * 2. **Đề cương + AI bóc tách** (Mục dưới, `getSyllabusStatus`/`uploadSyllabus`/
 *    `retrySyllabus`/`approveSyllabus`) — kết quả AI ghi thẳng vào CÙNG 4 bảng
 *    với chuẩn nhập tay (qua `syllabus_id`), nhưng CHƯA có hiệu lực (không
 *    hiện trong `listOutcomes`... thực ra CÓ hiện, chỉ là chưa nên coi là
 *    "chốt" — xem ghi chú `canEdit`/trạng thái `pending_review` dưới) cho tới
 *    khi gọi `approveSyllabus`. Sau khi duyệt, 2 nguồn là MỘT danh sách chung,
 *    `listOutcomes` không phân biệt nguồn (chỉ cờ `isManual` cho biết).
 *
 * Chuẩn gắn với **Môn học gốc**, dùng chung cho mọi lớp của môn — giống danh mục
 * chương. Quyền sửa: giảng viên đang phụ trách ít nhất một lớp *Đang hoạt động*
 * của môn; dùng cờ `canEdit`, đừng suy từ vai trò.
 *
 * __Phạm vi MVP đã chốt (2026-11-30) — KHÔNG làm ở nhịp này:__
 * - `TD.04` (thay đề cương rồi hợp nhất theo mã chuẩn) — tải đề cương mới chỉ
 *   được khi KHÔNG còn bản nào đang `uploading`/`queued`/`processing`/
 *   `pending_review`; đề cương `approved` trước đó KHÔNG bị thay/ẩn tự động,
 *   chuẩn cũ và chuẩn mới cùng tồn tại (trùng mã thì `approve` chặn `E-LM-14`,
 *   giảng viên phải tự ẩn/sửa chuẩn cũ trước).
 * - `TD.05` (nút "Hủy kết quả bóc tách") — chưa có endpoint, đừng dựng nút này.
 * - `NL.07` (khóa nút Duyệt khi còn chương chưa khớp danh mục) — chỉ hiển thị
 *   `unmatchedTopicCount` làm thông tin, KHÔNG có màn xử lý riêng và KHÔNG
 *   chặn `approveSyllabus`.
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

// ──────────────── Đề cương + AI bóc tách (`CB.01`-`CB.08`, `NL.01`-`NL.05`) ────────────────

export type SyllabusStatus =
  | 'uploading'
  | 'queued'
  | 'processing'
  | 'pending_review'
  | 'approved'
  | 'failed'
  | 'cancelled'
  | 'replaced';

export interface SyllabusOutcomeRow {
  id: string;
  code: string;
  statementVi: string;
  statementEn: string | null;
  linkedPlo: string | null;
  contributionLevel: ContributionLevel;
  /** AI đề xuất — hiện chú thích "do hệ thống suy từ phát biểu chuẩn, không có trong đề cương". */
  bloomLevel: BloomLevel | null;
  isManual: boolean;
}

export interface SyllabusTopicMappingRow {
  outcomeId: string;
  outcomeCode: string;
  topicId: string;
  topicCode: string;
  topicName: string;
}

export interface SyllabusAssessmentComponentRow {
  id: string;
  name: string;
  weightPercent: number;
  timing: string | null;
}

export type AssessmentForm = 'quiz' | 'essay' | 'group_assignment' | 'participation' | 'other';

export const ASSESSMENT_FORM_LABEL: Record<AssessmentForm, string> = {
  quiz: 'Trắc nghiệm',
  essay: 'Bài luận',
  group_assignment: 'Bài tập nhóm',
  participation: 'Tham gia buổi học',
  other: 'Khác',
};

export interface SyllabusOutcomeAssessmentRow {
  outcomeId: string;
  outcomeCode: string;
  componentId: string;
  componentName: string;
  form: AssessmentForm;
}

/** Nội dung 3 thẻ đề xuất (`CB.06`) — chỉ có khi `syllabus.status === 'pending_review'`. */
export interface SyllabusReview {
  outcomes: SyllabusOutcomeRow[];
  topicMappings: SyllabusTopicMappingRow[];
  /** Số dòng chương bóc được nhưng không khớp danh mục chương của môn — CHỈ
   *  để hiển thị thông tin, KHÔNG chặn `approveSyllabus` (xem ghi chú phạm vi
   *  MVP ở đầu file, `NL.07` chưa làm). */
  unmatchedTopicCount: number;
  assessmentComponents: SyllabusAssessmentComponentRow[];
  outcomeAssessments: SyllabusOutcomeAssessmentRow[];
}

export interface SyllabusSummary {
  id: string;
  fileName: string;
  versionNo: number;
  status: SyllabusStatus;
  uploadedAt: string;
  extractedCount: number | null;
  /** Chỉ có khi `status === 'failed'` — nguyên văn `E-LM-15` hoặc lỗi hệ thống. */
  failureReason: string | null;
  review: SyllabusReview | null;
}

export interface SyllabusStatusResponse {
  courseId: string;
  courseCode: string;
  courseName: string;
  canEdit: boolean;
  /** `null` = môn chưa từng tải đề cương nào — ẩn khung thông tin (`FC.LMSC.CDR.01`). */
  syllabus: SyllabusSummary | null;
}

export interface SyllabusActionResult {
  message: string;
  syllabusId: string;
  status: SyllabusStatus;
}

/** `CB.02` — gọi lại định kỳ (polling) khi `status` là `processing`/`queued`/`uploading`. */
export function getSyllabusStatus(courseId: string): Promise<SyllabusStatusResponse> {
  return request<SyllabusStatusResponse>(`/academic/courses/${courseId}/syllabus`);
}

/**
 * `CB.03`-`CB.04` — tải đề cương mới (`.pdf`/`.docx`, tối đa theo
 * `LIMIT_SUBMISSION_MB`, mặc định 20 MB).
 *
 * Trả `409` kèm message nếu môn còn 1 đề cương đang xử lý/chờ duyệt — hiện
 * nguyên văn message đó, KHÔNG có mã `E-LM-*` riêng cho case này (xem
 * `SyllabusService.upload()` phía Core).
 */
export function uploadSyllabus(courseId: string, file: File): Promise<SyllabusActionResult> {
  const form = new FormData();
  form.append('file', file);
  return request<SyllabusActionResult>(`/academic/courses/${courseId}/syllabus`, {
    method: 'POST',
    body: form,
  });
}

/** `NL.03` — nút "Thử lại" khi đề cương ở trạng thái `failed` (`E-LM-15`). */
export function retrySyllabus(syllabusId: string): Promise<SyllabusActionResult> {
  return request<SyllabusActionResult>(`/academic/syllabi/${syllabusId}/retry`, { method: 'POST' });
}

/** `CB.08` — nút "Duyệt danh sách". Thất bại trả `E-LM-14`, hiện nguyên văn. */
export function approveSyllabus(syllabusId: string): Promise<SyllabusActionResult> {
  return request<SyllabusActionResult>(`/academic/syllabi/${syllabusId}/approve`, { method: 'POST' });
}
