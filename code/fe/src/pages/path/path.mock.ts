import type { LearningPath, PathEligibility } from '@/types/path';

/**
 * Dữ liệu mẫu cô lập cho tính năng Lộ trình học tập (`FC.LTHT.TMT`, `TDT`, `HTG`).
 * Chỉ phục vụ preview / unit test (`tutor-render.tsx`), KHÔNG import vào logic gọi API thật.
 */

export const MOCK_ELIGIBILITY_READY: PathEligibility = {
  eligible: true,
  blockedReason: null,
  attemptCount: 2,
  averageScore: 6.2,
  weakTopicCount: 3,
  usedQuota: 1,
  quotaLimit: 3,
  hasActivePath: false,
  runningJobId: null,
  recommendedHoursPerWeek: 8,
  defaults: {
    targetScore: 8.5,
    durationWeeks: 4,
    hoursPerWeek: 6,
  },
};

export const MOCK_ELIGIBILITY_BLOCKED_ATTEMPT: PathEligibility = {
  ...MOCK_ELIGIBILITY_READY,
  eligible: false,
  blockedReason: 'E-LP-01',
  attemptCount: 0,
  averageScore: 0,
  weakTopicCount: 0,
};

export const MOCK_ELIGIBILITY_BLOCKED_NO_MATERIAL: PathEligibility = {
  ...MOCK_ELIGIBILITY_READY,
  eligible: false,
  blockedReason: 'NO_MATERIAL',
};

export const MOCK_ELIGIBILITY_BLOCKED_QUOTA: PathEligibility = {
  ...MOCK_ELIGIBILITY_READY,
  eligible: false,
  blockedReason: 'E-LP-03',
  usedQuota: 3,
  quotaLimit: 3,
};

export const MOCK_ACTIVE_PATH: LearningPath = {
  id: 'lp-demo-01',
  targetScore: 8.5,
  durationWeeks: 4,
  hoursPerWeek: 6,
  status: 'active',
  // 1/3 tuần đã hoàn thành — khớp cách ai-path-service tính (BR-05).
  progressPercent: 33.33,
  topics: [
    {
      id: 'pt-week-1',
      weekNo: 1,
      topicId: 'topic-1',
      topicName: 'Chương 1: Kiến trúc Microservice & Giao tiếp dịch vụ',
      status: 'completed',
      materialId: 'mat-1',
      fileName: 'Slide_Chuong1_Microservice.pdf',
      pageFrom: 1,
      pageTo: 18,
      readingViewed: true,
      suggestedQuestions: [
        'Sự khác biệt giữa REST đồng bộ và Message Queue bất đồng bộ là gì?',
        'Khi nào nên tách một Bounded Context thành Microservice riêng?',
      ],
    },
    {
      id: 'pt-week-2',
      weekNo: 2,
      topicId: 'topic-2',
      topicName: 'Chương 2: Hàng đợi thông điệp & RabbitMQ',
      status: 'learning',
      materialId: 'mat-2',
      fileName: 'Slide_Chuong2_RabbitMQ.pdf',
      pageFrom: 12,
      pageTo: 24,
      readingViewed: false,
      suggestedQuestions: [
        'Giải thích cơ chế Exchange và Routing Key trong RabbitMQ.',
        'Tại sao cần Dead Letter Queue (DLQ) khi xử lý tác vụ AI bất đồng bộ?',
      ],
    },
    {
      id: 'pt-week-3',
      weekNo: 3,
      topicId: 'topic-3',
      topicName: 'Chương 3: Bảo mật API & Xác thực JWT',
      status: 'locked',
      materialId: 'mat-3',
      fileName: 'Slide_Chuong3_JWT.pdf',
      pageFrom: 5,
      pageTo: 19,
      readingViewed: false,
      suggestedQuestions: [
        'Access Token và Refresh Token khác nhau thế nào về thời gian sống?',
      ],
    },
  ],
};
