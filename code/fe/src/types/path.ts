/**
 * Kiểu dữ liệu cho tính năng Lộ trình học tập (`FC.LTHT.TMT`, `FC.LTHT.TDT`, `FC.LTHT.HTG`).
 * Khớp 1-1 với hợp đồng API từ `core-service` (`path.controller.ts`).
 */

export type PathBlockReason = 'E-LP-01' | 'NO_MATERIAL' | 'NO_TOPIC' | 'E-LP-03' | null;

export interface PathEligibility {
  eligible: boolean;
  blockedReason: PathBlockReason;
  attemptCount: number;
  averageScore: number;
  weakTopicCount: number;
  usedQuota: number;
  quotaLimit: number;
  hasActivePath: boolean;
  runningJobId: string | null;
  recommendedHoursPerWeek: number;
  defaults: {
    targetScore: number;
    durationWeeks: number;
    hoursPerWeek: number;
  };
}

export interface CreatePathPayload {
  targetScore: number;
  durationWeeks: number;
  hoursPerWeek: number;
  acknowledgedInfeasible: boolean;
}

export interface CreatePathAccepted {
  jobId: string;
  status: string;
}

export type PathJobStatus = 'queued' | 'processing' | 'succeeded' | 'failed';

export interface PathJobStatusResponse {
  jobId: string;
  status: PathJobStatus;
  errorCode: string | null;
  pathId: string | null;
}

export type PathTopicStatus = 'locked' | 'learning' | 'completed';

export interface PathTopicItem {
  id: string;
  weekNo: number;
  topicId: string;
  topicName: string;
  /** Trạng thái tuần: strictly 3 trạng thái trong phạm vi GR2 (`locked`, `learning`, `completed`). */
  status: PathTopicStatus;
  materialId: string;
  fileName: string | null;
  pageFrom: number;
  pageTo: number;
  readingViewed: boolean;
  suggestedQuestions: string[];
}

export interface LearningPath {
  id: string;
  targetScore: number;
  durationWeeks: number;
  hoursPerWeek: number;
  /** `active | completed` (`archived` chỉ phát sinh khi FC.LTHT.TLL — đã cắt khỏi phạm vi). */
  status: string;
  /** Tỉ lệ hoàn thành 0–100, tính sẵn ở `ai-path-service` (BR-05) — KHÔNG tự suy lại ở FE. */
  progressPercent: number;
  topics: PathTopicItem[];
}

export interface CurrentPathResponse {
  path: LearningPath | null;
}

export interface CompleteTopicResponse {
  path: LearningPath;
}
