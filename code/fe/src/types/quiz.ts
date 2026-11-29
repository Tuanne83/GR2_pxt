/**
 * Các kiểu dữ liệu cốt lõi cho phân hệ Quản lý & Sinh đề trắc nghiệm AI (QLTN - Sprint 5).
 * Tuân thủ SRS: FC.QLTN.{TBG, TTD, DUY, XBN, LAM, KQ} và Figma 42:328 (43:416, 43:328).
 */

export type BloomLevel = 'nhan_biet' | 'thong_hieu' | 'van_dung';

export interface BloomDistribution {
  nhanBietPercent: number;
  thongHieuPercent: number;
  vanDungPercent: number;
  nhanBietCount: number;
  thongHieuCount: number;
  vanDungCount: number;
}

export interface QuizOption {
  id: string;
  label: 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
  content: string;
  isCorrect: boolean;
}

export interface QuizQuestion {
  id: string;
  number: number;
  bloomLevel: BloomLevel;
  sourceDocName: string;
  sourcePageNumber: number;
  sourceSection?: string;
  stem: string;
  options: QuizOption[];
  explanation: string;
  isDuplicateWarning?: boolean;
  duplicateSimilarity?: number;
  learningOutcomeCode?: string;
}

export interface QuizGenerationConfigState {
  sourceDocId: string;
  sourceDocName: string;
  totalDocPages: number;
  fromPage: number;
  toPage: number;
  scopeSummary: string;
  totalQuestions: number;
  bloomDistribution: BloomDistribution;
  autoDetailedExplanation: boolean;
  semanticDeduplicationCheck: boolean;
  aiFocusNote: string;
}

export type GenerationTaskStatus = 'queue' | 'processing' | 'completed' | 'error';

export interface GenerationTask {
  taskId: string;
  classId: string;
  courseCode: string;
  courseName: string;
  sourceDocName: string;
  status: GenerationTaskStatus;
  progressPercent: number;
  currentStep: string;
  questionCount: number;
  createdAt: string;
  errorMessage?: string;
}

export interface ExclusiveLockState {
  isLocked: boolean;
  lockedBy: string;
  expiresInSeconds: number;
  extensionCount: number;
  maxExtensions: number;
}

export interface StudentAnswerSubmission {
  questionId: string;
  selectedOptionIds: string[];
}

export interface QuizExamSnapshot {
  id: string;
  title: string;
  courseCode: string;
  courseName: string;
  totalQuestions: number;
  questions: QuizQuestion[];
}

export interface QuizExamResult {
  examId: string;
  score: number;
  totalScore: number;
  correctCount: number;
  totalCount: number;
  bloomBreakdown: {
    nhanBiet: { correct: number; total: number };
    thongHieu: { correct: number; total: number };
    vanDung: { correct: number; total: number };
  };
  studentAnswers: Record<string, string[]>;
}
