import { request } from './client';
import type {
  AttemptSavedAnswer,
  BloomLevel,
  ExamPurpose,
  GenerationTask,
  GenerationTaskStatus,
  OutcomeQuotaInput,
  PublishedQuizExamItem,
  QuizExamResult,
  QuizExamSnapshot,
  QuizQuestion,
} from '@/types/quiz';

/**
 * Tầng gọi API phân hệ Quản lý & Sinh đề trắc nghiệm AI (`MD.QLTN`).
 *
 * Tất cả các yêu cầu đều đi qua cổng Core (`/api/quiz/...`), đính kèm
 * `Authorization: Bearer <token>` tự động qua `request()` của `./client`.
 */

export interface CreateSetInput {
  pageFrom: number;
  pageTo: number;
  requestedCount: number;
  ratioRecognize: number;
  ratioUnderstand: number;
  ratioApply: number;
  language?: 'vi' | 'en';
  aiFocusNote?: string;
  outcomeQuotas?: OutcomeQuotaInput[];
}

export interface CreateSetResponse {
  questionSetId: string;
  status: GenerationTaskStatus;
}

export interface QuestionOptionInput {
  content: string;
  isCorrect: boolean;
}

export interface CreateQuestionInput {
  stem: string;
  explanation: string;
  bloomLevel: BloomLevel;
  outcomeId?: string;
  options: QuestionOptionInput[];
}

export interface PatchQuestionInput {
  stem?: string;
  explanation?: string;
  bloomLevel?: BloomLevel;
  outcomeId?: string;
  orderNo?: number;
  options?: QuestionOptionInput[];
}

export interface PublishExamInput {
  classId: string;
  title: string;
  purpose: ExamPurpose;
  durationMinutes: number;
  dueAt?: string;
  closeAt: string;
  confirmMissingOutcomes?: boolean;
}

export type PublishExamResponse =
  | {
      requiresConfirmation: true;
      missingOutcomeCodes: string[];
    }
  | {
      requiresConfirmation?: false;
      examId: string;
      status: 'published';
      missingOutcomeCodes: string[];
    };

export interface StartAttemptResponse {
  attemptId: string;
  submitted?: boolean;
  questions?: QuizQuestion[];
  answers?: AttemptSavedAnswer[];
}

// ──────────────── 1. Tác vụ sinh đề & Duyệt câu hỏi nháp (Giảng viên) ────────────────

/**
 * Tạo tác vụ sinh đề mới từ tài liệu của lớp (`FC.QLTN.TBG`).
 * Lưu ý: Sẽ đẩy job thật vào hàng đợi `qltn.generate` và gọi dịch vụ AI.
 */
export function createQuestionSet(
  classId: string,
  materialId: string,
  body: CreateSetInput,
): Promise<CreateSetResponse> {
  return request<CreateSetResponse>(
    `/quiz/classes/${classId}/materials/${materialId}/sets`,
    {
      method: 'POST',
      body,
    },
  );
}

/** Danh sách các tác vụ sinh đề của lớp (`FC.QLTN.TTD`), đã kèm sẵn `materialName`. */
export function listQuestionSets(classId: string): Promise<{ sets: GenerationTask[] }> {
  return request<{ sets: GenerationTask[] }>(`/quiz/classes/${classId}/sets`);
}

/** Xem chi tiết 1 tác vụ kèm danh sách câu hỏi nháp (`FC.QLTN.DUY`). */
export function getQuestionSet(setId: string): Promise<GenerationTask> {
  return request<GenerationTask>(`/quiz/sets/${setId}`);
}

/** Thêm câu hỏi thủ công vào bản nháp (`FC.QLTN.DUY`). */
export function addDraftQuestion(
  setId: string,
  body: CreateQuestionInput,
): Promise<{ id: string }> {
  return request<{ id: string }>(`/quiz/sets/${setId}/questions`, {
    method: 'POST',
    body,
  });
}

/** Sửa 1 câu hỏi nháp và đáp án (`FC.QLTN.DUY`). Chỉ cần gửi trường cần sửa. */
export function updateDraftQuestion(
  setId: string,
  questionId: string,
  body: PatchQuestionInput,
): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>(`/quiz/sets/${setId}/questions/${questionId}`, {
    method: 'PATCH',
    body,
  });
}

/** Xóa mềm 1 câu hỏi khỏi bản nháp (`FC.QLTN.DUY`). */
export function deleteDraftQuestion(
  setId: string,
  questionId: string,
): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>(`/quiz/sets/${setId}/questions/${questionId}`, {
    method: 'DELETE',
  });
}

/** Hủy tác vụ sinh đề đang chờ/đang chạy/lỗi (`FC.QLTN.TTD`). */
export function cancelQuestionSet(setId: string): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>(`/quiz/sets/${setId}/cancel`, {
    method: 'POST',
  });
}

/** Thử lại tác vụ sinh đề đã lỗi (`FC.QLTN.TTD`). */
export function retryQuestionSet(setId: string): Promise<CreateSetResponse> {
  return request<CreateSetResponse>(`/quiz/sets/${setId}/retry`, {
    method: 'POST',
  });
}

/**
 * Xuất bản bộ câu hỏi nháp thành bài kiểm tra của lớp (`FC.QLTN.XBN`).
 * Có thể trả `{ requiresConfirmation: true, missingOutcomeCodes: [...] }` (`XBN.CB.04b`).
 */
export function publishQuestionSet(
  setId: string,
  body: PublishExamInput,
): Promise<PublishExamResponse> {
  return request<PublishExamResponse>(`/quiz/sets/${setId}/publish`, {
    method: 'POST',
    body,
  });
}

// ──────────────── 2. Quản lý đề đã xuất bản (Giảng viên) ────────────────

export interface InstructorExamOverviewItem {
  id: string;
  title: string;
  purpose: ExamPurpose;
  durationMinutes: number;
  dueAt: string | null;
  closeAt: string;
  publishedAt: string;
  closedEarlyAt: string | null;
  questionCount: number;
  /** Số sinh viên KHÁC NHAU đã nộp (status submitted/graded) — đếm theo đầu người. */
  completedCount: number;
  availability: 'upcoming' | 'open' | 'closed';
}

export interface InstructorExamOverview {
  exams: InstructorExamOverviewItem[];
  /** Sĩ số hiện tại của lớp — mẫu số cho "X/Y sinh viên đã làm". */
  totalStudents: number;
}

/**
 * Danh sách đề đã xuất bản của lớp kèm số liệu hoàn thành — màn giảng viên theo dõi
 * (`GET /quiz/classes/:classId/exams/overview`). Khác `listPublishedExams` (dành cho
 * sinh viên, trả theo đúng 1 người) — hàm này trả tổng hợp cho vai giảng viên.
 */
export function listInstructorExams(classId: string): Promise<InstructorExamOverview> {
  return request<InstructorExamOverview>(`/quiz/classes/${classId}/exams/overview`);
}

/** Xem thông tin bài kiểm tra đã xuất bản. */
export function getExam(examId: string): Promise<QuizExamSnapshot> {
  return request<QuizExamSnapshot>(`/quiz/exams/${examId}`);
}

/** Đóng bài kiểm tra sớm và mở kết quả cho sinh viên (`FC.QLTN.XBN`). */
export function closeExamEarly(examId: string): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>(`/quiz/exams/${examId}/close-early`, {
    method: 'POST',
  });
}

/** Sửa đáp án đúng trên bản chụp đề đã xuất bản và chấm lại toàn bộ bài nộp (`FC.QLTN.XBN`). */
export function regradeExamQuestion(
  examId: string,
  questionId: string,
  correctLabels: string,
): Promise<{ ok: boolean; affectedAttempts: number }> {
  return request<{ ok: boolean; affectedAttempts: number }>(
    `/quiz/exams/${examId}/questions/${questionId}/regrade`,
    {
      method: 'POST',
      body: { correctLabels },
    },
  );
}

// ──────────────── 3. Sinh viên làm bài & Xem kết quả (`FC.QLTN.LAM`, `FC.QLTN.KQ`) ────────────────

/**
 * Danh sách đề đã xuất bản của lớp và trạng thái bài làm của sinh viên đăng nhập
 * (`GET /quiz/classes/:classId/exams`). Chỉ gọi cho vai trò sinh viên của lớp.
 */
export function listPublishedExams(
  classId: string,
): Promise<{ exams: PublishedQuizExamItem[] }> {
  return request<{ exams: PublishedQuizExamItem[] }>(`/quiz/classes/${classId}/exams`);
}

/** Bắt đầu hoặc tiếp tục bài làm đang dở (gọi lại nhiều lần an toàn). */
export function startOrResumeAttempt(
  classId: string,
  examId: string,
): Promise<StartAttemptResponse> {
  return request<StartAttemptResponse>(
    `/quiz/classes/${classId}/exams/${examId}/attempts`,
    {
      method: 'POST',
    },
  );
}

/** Lưu ngay lựa chọn của 1 câu hỏi (`selectedLabels`, vd `"A"` hoặc `"AC"`). */
export function saveAttemptAnswer(
  attemptId: string,
  questionId: string,
  selectedLabels: string,
): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>(
    `/quiz/attempts/${attemptId}/answers/${questionId}`,
    {
      method: 'PUT',
      body: { selectedLabels },
    },
  );
}

/** Nộp bài và chấm điểm. */
export function submitAttempt(attemptId: string): Promise<QuizExamResult> {
  return request<QuizExamResult>(`/quiz/attempts/${attemptId}/submit`, {
    method: 'POST',
  });
}

/** Xem kết quả bài làm theo thời điểm mở đáp án của đề. */
export function getAttemptResult(attemptId: string): Promise<QuizExamResult> {
  return request<QuizExamResult>(`/quiz/attempts/${attemptId}/result`);
}

// ──────────────── 4. Adapter chuyển đổi định dạng đáp án (Mục 3.4 & 3.5) ────────────────

/**
 * Chuyển danh sách `optionId` (hoặc `label`) đã chọn của một câu hỏi sang chuỗi `selectedLabels`
 * gửi lên API `PUT /quiz/attempts/:attemptId/answers/:questionId` (vd: `["opt-1a", "opt-1c"]` → `"AC"`).
 */
export function optionIdsToSelectedLabels(
  question: QuizQuestion,
  selectedIdsOrLabels: string[],
): string {
  const labels = new Set<string>();
  for (const token of selectedIdsOrLabels) {
    const matchedOpt = question.options.find(
      (opt) => opt.id === token || opt.label === token,
    );
    if (matchedOpt) {
      labels.add(matchedOpt.label);
    } else if (/^[A-F]$/.test(token)) {
      labels.add(token);
    }
  }
  return Array.from(labels).sort().join('');
}

/**
 * Chuyển chuỗi `selectedLabels` từ API (vd `"AC"`) sang mảng `option.id` (hoặc `option.label` nếu thiếu id)
 * để đồng bộ với state lựa chọn của giao diện.
 */
export function selectedLabelsToOptionIds(
  question: QuizQuestion,
  selectedLabels: string | null | undefined,
): string[] {
  if (!selectedLabels) return [];
  const labelSet = new Set(selectedLabels.split(''));
  return question.options
    .filter((opt) => labelSet.has(opt.label))
    .map((opt) => opt.id ?? opt.label);
}

/**
 * Gom mảng `answers: [{ examQuestionId, selectedLabels, isCorrect }]` từ API
 * thành bản đồ tra cứu nhanh theo `examQuestionId`.
 */
export function groupAnswersByQuestionId(
  answers: AttemptSavedAnswer[] | undefined,
): Record<string, AttemptSavedAnswer> {
  const map: Record<string, AttemptSavedAnswer> = {};
  if (!answers) return map;
  for (const ans of answers) {
    map[ans.examQuestionId] = ans;
  }
  return map;
}
