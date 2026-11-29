/**
 * Các kiểu dữ liệu cốt lõi cho phân hệ Quản lý & Sinh đề trắc nghiệm AI (QLTN - Sprint 5).
 * Đã đồng bộ 100% với hợp đồng API thật tại Core (`src/quiz/`) và `ai-quiz-service`.
 */

export type BloomLevel = 'recognize' | 'understand' | 'apply';

export type OutcomeSource = 'topic_map' | 'ai_inferred' | 'manual';

export type ExamPurpose = 'formative_weekly' | 'official_exam';

export type ExamAvailability = 'upcoming' | 'open' | 'closed';

export type AttemptStatus = 'in_progress' | 'submitted' | 'graded';

export interface PublishedQuizExamItem {
  id: string;
  title: string;
  purpose: ExamPurpose;
  durationMinutes: number;
  dueAt: string | null;
  closeAt: string;
  publishedAt: string;
  closedEarlyAt: string | null;
  questionCount: number;
  attemptId: string | null;
  attemptStatus: AttemptStatus | null;
  availability: ExamAvailability;
  resultAvailable: boolean;
}

export interface BloomDistribution {
  recognizePercent: number;
  understandPercent: number;
  applyPercent: number;
  recognizeCount: number;
  understandCount: number;
  applyCount: number;
}

export interface QuizOption {
  id?: string;
  label: 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
  content: string;
  /** Trong lúc sinh viên đang làm bài (reveal=false), backend ẩn trường này. */
  isCorrect?: boolean;
}

export interface QuizQuestion {
  id: string;
  questionSetId?: string;
  examId?: string;
  orderNo?: number;
  number?: number;
  bloomLevel: BloomLevel;
  stem: string;
  options: QuizOption[];
  /** Trong lúc sinh viên đang làm bài (reveal=false), backend ẩn trường này. */
  explanation?: string;
  sourceMaterialId?: string | null;
  sourcePage?: number | null;
  sourceSection?: string | null;
  outcomeId?: string | null;
  outcomeCode?: string | null;
  outcomeSource?: OutcomeSource | null;
  warnTopicMismatch?: boolean;
  warnFormMismatch?: boolean;
  warnBloomMismatch?: boolean;
  isMultiAnswer?: boolean;
  isManual?: boolean;
  status?: string;
}

export interface OutcomeQuotaInput {
  outcomeId: string;
  requestedCount: number;
}

export interface QuizGenerationConfigState {
  sourceDocId: string;
  sourceDocName: string;
  totalDocPages: number | null;
  hasTextLayer?: boolean;
  fromPage: number;
  toPage: number;
  scopeSummary?: string;
  totalQuestions: number;
  bloomDistribution: BloomDistribution;
  language?: 'vi' | 'en';
  autoDetailedExplanation: boolean;
  aiFocusNote: string;
  outcomeQuotas?: OutcomeQuotaInput[];
}

export type GenerationTaskStatus =
  | 'queued'
  | 'processing'
  | 'pending_review'
  | 'approved'
  | 'failed'
  | 'cancelled';

export interface GenerationTask {
  id: string;
  materialId: string;
  materialName?: string;
  classId?: string;
  courseCode?: string;
  courseName?: string;
  createdBy?: string;
  pageFrom: number;
  pageTo: number;
  requestedCount: number;
  generatedCount: number;
  ratioRecognize: number;
  ratioUnderstand: number;
  ratioApply: number;
  language?: 'vi' | 'en';
  aiFocusNote?: string | null;
  status: GenerationTaskStatus;
  failureReason?: string | null;
  retryCount?: number;
  createdAt?: string;
  startedAt?: string | null;
  completedAt?: string | null;
  questions?: QuizQuestion[];
}

export interface AttemptSavedAnswer {
  id?: string;
  attemptId?: string;
  examQuestionId: string;
  selectedLabels: string | null;
  isCorrect?: boolean | null;
  savedAt?: string;
}

export interface StudentAnswerSubmission {
  questionId: string;
  selectedLabels: string;
}

export interface QuizExamSnapshot {
  id: string;
  classId?: string;
  title: string;
  courseCode?: string;
  courseName?: string;
  purpose?: ExamPurpose;
  durationMinutes?: number;
  dueAt?: string | null;
  closeAt?: string;
  closedEarlyAt?: string | null;
  status?: string;
  publishedAt?: string;
  totalQuestions?: number;
  questions: QuizQuestion[];
}

export interface BloomBreakdown {
  recognize: { correct: number; total: number };
  understand: { correct: number; total: number };
  apply: { correct: number; total: number };
}

export interface QuizExamResult {
  id?: string;
  examId?: string;
  studentId?: string;
  status?: string;
  submitted?: boolean;
  /** true khi đề thi chính thức chưa tới hạn đóng — chỉ hiện banner đã nộp, ẩn điểm/đáp án. */
  locked?: boolean;
  score: number | null;
  previousScore?: number | null;
  totalScore?: number;
  correctCount?: number;
  totalCount?: number;
  submittedAt?: string;
  regradedAt?: string | null;
  bloomBreakdown?: BloomBreakdown;
  questions?: QuizQuestion[];
  answers?: AttemptSavedAnswer[];
}
