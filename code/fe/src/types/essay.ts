/**
 * Các kiểu dữ liệu cốt lõi cho phân hệ Chấm bài tự luận theo barem (CBTL - Sprint 6).
 *
 * Nguồn hợp đồng: `be/core-service/src/essay/` (cổng Core) và `be/ai-grading-service/`
 * (sở hữu dữ liệu `gr2_cbtl`). Giá trị các kiểu hợp (`union`) dưới đây lấy nguyên từ
 * enum trong `docs/ai-essay-grading/dbdiagram/ai-essay-grading.sql` — thêm giá trị mới
 * phải sửa schema trước, không khai thêm ở đây.
 *
 * Phạm vi S6 đã cắt luồng phúc khảo (`XPK`, `GPK`), đo tương đồng (`DCD`) và OCR chữ
 * viết tay. Các trường phục vụ những phần đó KHÔNG có trong file này dù cột vẫn tồn tại
 * trong schema: khai ra là mời giao diện vẽ thứ backend chưa trả.
 */

/** `eg_assignment_status`. */
export type EssayAssignmentStatus = 'draft' | 'published' | 'closed';

/**
 * `eg_submission_status` — mười trạng thái, quyết định nhãn và nút nào hiện.
 *
 * Nhãn tiếng Việt tương ứng ở `docs/ai-essay-grading/srs/ai-essay-grading-states.md`;
 * đừng tự đặt tên mới.
 *
 * - `not_submitted` chưa nộp, còn trong hạn · `no_submission` quá hạn đóng mà không nộp
 * - `submitted` đã nộp, còn sửa được · `grading` đã khóa, đang chấm
 * - `pending_review` AI xong, chờ giảng viên duyệt · `approved` giảng viên đã duyệt
 * - `grading_error` chấm lỗi sau 3 lượt thử (`E-EG-06`)
 * - `published` đã công bố cho sinh viên · `republished` điểm đã sửa sau công bố
 * - `regrading` đang phúc khảo — **không phát sinh ở S6**, giữ trong kiểu để khớp schema
 */
export type EssaySubmissionStatus =
  | 'not_submitted'
  | 'no_submission'
  | 'submitted'
  | 'grading'
  | 'pending_review'
  | 'approved'
  | 'grading_error'
  | 'published'
  | 'regrading'
  | 'republished';

/** `eg_score_change_source` — vì sao một điểm đã công bố bị sửa (`BR-11`). */
export type EssayScoreChangeSource = 'regrade' | 'manual_adjust';

// ──────────────── 1. Đề bài và bảng barem (FC.CBTL.TDB) ────────────────

/**
 * Một tiêu chí trên bảng barem.
 *
 * `maxScore` là **chuỗi**, không phải `number`: cột là `decimal(4,2)` và `BR-01` đòi tổng
 * các tiêu chí bằng chính xác `10.0`. Cộng `number` của JavaScript thì `2.5` bốn lần có
 * thể không ra đúng `10`, và giảng viên nhận `E-EG-01` trên một bảng barem đúng. Giao
 * diện cộng bằng số nguyên phần trăm điểm hoặc bằng thư viện số thập phân, rồi gửi lại
 * nguyên chuỗi.
 */
export interface RubricCriterion {
  id: string;
  /** Mã phân cấp giảng viên tự đặt: `C1.1`, `C1.2`... (`BR-01`). */
  code: string;
  description: string;
  maxScore: string;
  orderNo: number;
  /** Đúng một chuẩn đầu ra cho mỗi tiêu chí, hoặc để trống (`BR-13`). */
  outcomeId: string | null;
  outcomeCode?: string | null;
  /** AI gợi ý tiêu chí này, giảng viên chưa sửa (`TDB` nút *AI gợi ý tiêu chí barem*). */
  aiSuggested: boolean;
  /** Đề cương không đánh giá chuẩn đã gắn bằng hình thức bài luận (`BR-14`, `AC.17`). */
  warnFormMismatch: boolean;
}

/** Tiêu chí lúc gửi lên — chưa có `id` vì cả bảng được ghi lại một lượt. */
export interface RubricCriterionInput {
  code: string;
  description: string;
  maxScore: string;
  outcomeId?: string | null;
}

/**
 * Một dòng của bảng độ phủ chuẩn đầu ra (`AC.16`).
 *
 * `points` là tổng điểm các tiêu chí gắn chuẩn này, trên thang 10. Chuẩn chưa có tiêu chí
 * nào vẫn xuất hiện với `points` bằng `"0.00"` — giảng viên cần thấy chỗ trống.
 */
export interface OutcomeCoverageRow {
  outcomeId: string;
  outcomeCode: string;
  points: string;
  criterionCount: number;
}

export interface EssayRubric {
  criteria: RubricCriterion[];
  coverage: OutcomeCoverageRow[];
  /** Tổng điểm hiện tại của bảng. Khác `"10.00"` thì chưa xuất bản được (`BR-01`). */
  totalScore: string;
  /** Số tiêu chí chưa gắn chuẩn đầu ra — bôi vàng trên giao diện (`AC.16`). */
  unmappedCriterionCount: number;
}

/**
 * Tệp PDF minh họa đề bài (`FC.CBTL.TDB.08`), đính kèm bởi giảng viên.
 *
 * Không có `storageKey` ở đây — Core luôn giữ khóa kho ở lại phía mình và chỉ cho tải
 * tệp qua `downloadPromptAttachment()`, không lộ ra client nào, kể cả giảng viên.
 */
export interface PromptAttachment {
  fileName: string;
  sizeBytes: number;
}

export interface EssayAssignment {
  id: string;
  classId: string;
  title: string;
  prompt: string;
  /** Đáp án tóm tắt — đầu vào của nút AI gợi ý barem, không hiện cho sinh viên. */
  modelAnswer: string | null;
  /** `null` khi đề bài chưa đính kèm tệp minh họa nào. */
  promptAttachment: PromptAttachment | null;
  dueAt: string;
  closeAt: string;
  /** Thời hạn nhận phúc khảo, mặc định 7 ngày (`BR-10`). S6 chưa dùng tới. */
  regradeWindowDays: number;
  status: EssayAssignmentStatus;
  publishedAt: string | null;
  scoresPublishedAt: string | null;
  createdAt?: string;
}

export interface CreateAssignmentInput {
  title: string;
  prompt: string;
  modelAnswer?: string;
  dueAt: string;
  closeAt: string;
  regradeWindowDays?: number;
}

export type PatchAssignmentInput = Partial<CreateAssignmentInput>;

// ──────────────── 2. Bài nộp của sinh viên (FC.CBTL.LNB) ────────────────

/**
 * Bài nộp, ở góc nhìn của chính sinh viên đó.
 *
 * `draftText` cùng `draftSavedAt` là nguồn cho thanh khôi phục bản nháp (`BR-03`):
 * mở lại trang mà `draftSavedAt` mới hơn `submittedAt` thì có bản nháp chưa nộp.
 */
export interface EssaySubmission {
  id: string;
  assignmentId: string;
  studentId: string;
  status: EssaySubmissionStatus;
  draftText: string | null;
  draftSavedAt: string | null;
  /** `null` cho bài nộp dạng tệp — PDF không có lớp văn bản trích sẵn để hiển thị. */
  contentText: string | null;
  fileName: string | null;
  /**
   * `'pdf'` thì có tệp để xem/tải qua `downloadSubmissionFile()`; `null` là bài nộp
   * dạng văn bản (`contentText`). Không có `storageKey` ở đây — Core luôn giữ khóa kho
   * ở lại phía mình, cùng nguyên tắc với `PromptAttachment` (`BR-16`).
   */
  fileType: 'pdf' | null;
  submittedAt: string | null;
  /** Nộp sau hạn nộp nhưng trước hạn đóng — nhãn cam *Nộp trễ* (`BR-02`). */
  isLate: boolean;
  lockedAt: string | null;
  /** Số lần nộp đè. Bản đầu là `1`. */
  version: number;
  finalTotalScore: string | null;
  /** Điểm đã sửa sau khi công bố — bôi đỏ trên cả hai phía (`BR-11`). */
  changedAfterPublish: boolean;
  publishedAt: string | null;
}

/**
 * Phản hồi của `GET /essay/assignments/:id/my-submission`.
 *
 * `criterionScores` chỉ có khi `submission.status` là `published` hoặc `republished` —
 * `BR-05` cấm cho sinh viên thấy điểm trước khi giảng viên công bố, nên cổng Core cắt
 * trường này ở các trạng thái khác thay vì để giao diện tự nhớ ẩn.
 */
export interface MySubmissionView {
  assignment: EssayAssignment;
  rubric: EssayRubric;
  submission: EssaySubmission | null;
  criterionScores?: StudentCriterionScore[];
}

/**
 * Điểm từng tiêu chí ở góc nhìn sinh viên.
 *
 * KHÔNG có `evidenceText`: đó là phần `FC.CBTL.XPK` đã cắt khỏi S6. Thêm lại về sau chỉ
 * là thêm một trường vào đây, nên bảng hiển thị nên để sẵn chỗ cho một cột nữa.
 */
export interface StudentCriterionScore {
  criterionId: string;
  code: string;
  description: string;
  maxScore: string;
  finalScore: string;
  lecturerFeedback: string | null;
  /**
   * `true` nếu riêng tiêu chí này có lần sửa điểm sau công bố — cho giao diện bôi đỏ
   * ĐÚNG dòng đã đổi, thay vì bôi đỏ cả bảng chỉ vì `EssaySubmission.changedAfterPublish`
   * (cờ dính cấp bài nộp, không phân biệt được tiêu chí nào). Tùy chọn vì dịch vụ chấm
   * đang bổ sung — chưa có thì coi như `false`, KHÔNG suy diễn ngược từ cờ cấp bài nộp.
   */
  changedAfterPublish?: boolean;
}

// ──────────────── 3. Không gian chấm hai cột (FC.CBTL.KGC) ────────────────

/**
 * Một dòng trên danh sách bài nộp của lớp — đủ cho thanh điều hướng bên trái.
 *
 * `submissionId` là `null` cho sinh viên trong danh sách ghi danh nhưng CHƯA từng mở màn
 * nộp — Core ghép roster với bài nộp đã có (`EssayService.listSubmissions()`), và người
 * chưa nộp gì thì không có dòng bên dịch vụ chấm để lấy ID từ đó.
 */
export interface SubmissionListItem {
  submissionId: string | null;
  studentId: string;
  studentCode: string;
  studentName: string;
  status: EssaySubmissionStatus;
  isLate: boolean;
  submittedAt: string | null;
  aiTotalScore: string | null;
  finalTotalScore: string | null;
  changedAfterPublish: boolean;
  /** Mã lỗi khi `status` là `grading_error` — thường là `E-EG-06`. */
  gradingError: string | null;
}

export interface SubmissionList {
  assignment: EssayAssignment;
  submissions: SubmissionListItem[];
  /** Sĩ số lớp — mẫu số cho "đã chấm X trên Y bài". */
  totalStudents: number;
}

/**
 * Điểm một tiêu chí ở góc nhìn giảng viên: cả điểm AI đề xuất lẫn điểm chốt.
 *
 * `aiScore` và `finalScore` để riêng có chủ đích — `BR-05` buộc thấy được AI đề xuất gì
 * trước khi giảng viên sửa, và `AC.12` cần so điểm cũ với điểm mới. Gộp một trường là
 * mất khả năng đó.
 *
 * `evidenceText` là **câu trích nguyên văn** từ bài làm (`BR-04`). Rỗng nghĩa là bài làm
 * không đề cập tiêu chí này, hoặc câu bằng chứng mô hình trả về đã bị dịch vụ chấm loại
 * vì không khớp bài làm — cả hai cùng hiện nhãn *Không tìm thấy bằng chứng trong bài làm*.
 * Dịch vụ chấm **chưa trả vị trí ký tự**, nên không tô được đoạn tương ứng trên bài làm.
 */
export interface LecturerCriterionScore {
  criterionId: string;
  code: string;
  description: string;
  maxScore: string;
  aiScore: string | null;
  evidenceText: string | null;
  aiFeedback: string | null;
  finalScore: string | null;
  lecturerFeedback: string | null;
  /** Giảng viên tự nhập điểm, không có đề xuất AI (`BR-04`, `BR-15` lối ra b). */
  isManual: boolean;
}

/** Một lần sửa điểm sau công bố, cho phần lưu vết của `BR-11`. */
export interface ScoreChangeLogEntry {
  criterionId: string;
  criterionCode: string;
  oldScore: string;
  newScore: string;
  reason: string;
  source: EssayScoreChangeSource;
  changedBy: string;
  changedByName?: string;
  changedAt: string;
}

export interface SubmissionDetail {
  submission: EssaySubmission;
  student: { id: string; studentCode: string; fullName: string };
  rubric: { criteria: RubricCriterion[] };
  scores: LecturerCriterionScore[];
  aiTotalScore: string | null;
  /** Rỗng khi bài chưa từng bị sửa sau công bố. */
  scoreChangeLog: ScoreChangeLogEntry[];
  gradingError: string | null;
}

export interface CriterionScoreInput {
  criterionId: string;
  finalScore: string;
  lecturerFeedback?: string;
}

/** Phản hồi của `POST /essay/assignments/:id/publish-scores` (`AC.09`). */
export interface PublishScoresResult {
  publishedCount: number;
  /** Số bài tự giữ lại vì đang *Chấm lỗi* (`BR-08`). */
  heldBackCount: number;
  heldBack: Array<{ submissionId: string; studentName: string }>;
}
