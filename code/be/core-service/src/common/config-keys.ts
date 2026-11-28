/**
 * Danh mục khóa cấu hình hệ thống — `FC.LMSC.CHH`.
 *
 * Tám khóa này là nguồn sự thật dùng chung của ba bên: màn `SCR-AD-03` ghi,
 * kho tài liệu (`FC.LMSC.TLH`) và không gian lớp (`FC.LMSC.KGL`) đọc. Khai ở
 * một chỗ vì biên hợp lệ và giá trị mặc định được nhắc ở cả `BR.CHH.02`,
 * `BR.TLH.02` và `FC.LMSC.CDR.NL.01` — để mỗi nơi tự gõ lại con số thì chúng
 * lệch nhau mà trình biên dịch không bắt được.
 */

/** Bốn công tắc phân hệ AI — `BR.CHH.01`. */
export const AI_FLAG_KEYS = [
  'FLAG_AI_TUTOR_RAG',
  'FLAG_AI_ESSAY_GRADING',
  'FLAG_AI_QUIZ_GEN',
  'FLAG_AI_LEARNING_PATH',
] as const;

export type AiFlagKey = (typeof AI_FLAG_KEYS)[number];

/**
 * Cột cờ cấp lớp tương ứng mỗi công tắc toàn trường.
 *
 * `BR.KGL.02` quy định trạng thái khả dụng là phép giao của cờ toàn trường,
 * phạm vi lớp áp dụng và cờ cấp lớp. Bảng này nối tầng toàn trường với tầng lớp;
 * thiếu nó thì không cách nào tính được phép giao đó.
 */
export const CLASS_FLAG_COLUMN: Record<AiFlagKey, 'ai_tutor_enabled' | 'ai_essay_enabled' | 'ai_quiz_enabled' | 'ai_path_enabled'> = {
  FLAG_AI_TUTOR_RAG: 'ai_tutor_enabled',
  FLAG_AI_ESSAY_GRADING: 'ai_essay_enabled',
  FLAG_AI_QUIZ_GEN: 'ai_quiz_enabled',
  FLAG_AI_LEARNING_PATH: 'ai_path_enabled',
};

export const AI_FLAG_DISPLAY: Record<AiFlagKey, string> = {
  FLAG_AI_TUTOR_RAG: 'Trợ giảng RAG Tri thức Lớp học',
  FLAG_AI_ESSAY_GRADING: 'Chấm điểm Tự luận theo Barem',
  FLAG_AI_QUIZ_GEN: 'Sinh đề thi Trắc nghiệm chuẩn Bloom',
  FLAG_AI_LEARNING_PATH: 'Đánh giá Năng lực và Lộ trình Thích ứng',
};

/** Bốn hạn mức vận hành kèm biên hợp lệ — `BR.CHH.02`. */
export interface QuotaSpec {
  key: QuotaKey;
  displayName: string;
  unit: string;
  default: number;
  min: number;
  max: number;
}

export const QUOTA_KEYS = [
  'QUOTA_RAG_PER_STUDENT_DAY',
  'LIMIT_SUBMISSION_MB',
  'LIMIT_TEXTBOOK_MB',
  'MAX_AI_RETRY',
] as const;

export type QuotaKey = (typeof QUOTA_KEYS)[number];

export const QUOTA_SPECS: Record<QuotaKey, QuotaSpec> = {
  QUOTA_RAG_PER_STUDENT_DAY: {
    key: 'QUOTA_RAG_PER_STUDENT_DAY',
    displayName: 'Hạn ngạch RAG mỗi Sinh viên',
    unit: 'câu/sinh viên/môn học/ngày',
    default: 50,
    min: 1,
    max: 500,
  },
  LIMIT_SUBMISSION_MB: {
    key: 'LIMIT_SUBMISSION_MB',
    displayName: 'Kích thước tệp Bài nộp Tự luận và Bài giảng Sinh đề',
    unit: 'MB/tệp',
    default: 20,
    min: 1,
    max: 50,
  },
  LIMIT_TEXTBOOK_MB: {
    key: 'LIMIT_TEXTBOOK_MB',
    displayName: 'Kích thước Giáo trình RAG',
    unit: 'MB/tệp',
    default: 50,
    min: 1,
    max: 100,
  },
  MAX_AI_RETRY: {
    key: 'MAX_AI_RETRY',
    displayName: 'Số lần Thử lại tối đa khi tác vụ AI lỗi',
    unit: 'lần thử',
    default: 3,
    min: 1,
    max: 5,
  },
};

/** Mọi khóa cấu hình hệ thống, dùng khi dựng dữ liệu mẫu và khi kiểm khóa lạ. */
export const ALL_CONFIG_KEYS: readonly string[] = [...AI_FLAG_KEYS, ...QUOTA_KEYS];

export function isAiFlagKey(key: string): key is AiFlagKey {
  return (AI_FLAG_KEYS as readonly string[]).includes(key);
}

export function isQuotaKey(key: string): key is QuotaKey {
  return (QUOTA_KEYS as readonly string[]).includes(key);
}
