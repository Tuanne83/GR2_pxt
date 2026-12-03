import { assessment_form, bloom_level, contribution_level, syllabus_status } from '@prisma/client';

/**
 * `FC.LMSC.CDR` — tầng công khai (giảng viên) của đề cương môn học.
 *
 * Khác `syllabus-extraction.dto.ts` (service-to-service, nhận kết quả thô từ
 * `ai-quiz-service`): các DTO ở đây là hình dạng trả về cho `fe/src/api/`,
 * đọc thẳng từ bốn bảng chính thức đã có dữ liệu (xem `SyllabusExtractionService`
 * về lý do ghi thẳng, không qua bảng nháp riêng).
 *
 * Phạm vi MVP (chốt cùng chủ dự án 2026-11-30): KHÔNG làm `TD.04` (thay đề
 * cương mới rồi hợp nhất theo mã chuẩn) và `NL.07` (khóa nút Duyệt khi còn
 * chương chưa khớp danh mục) — `unmatchedTopicCount` chỉ hiển thị thông tin,
 * KHÔNG chặn `approve()`. Xem `syllabus.service.ts` để biết từng quyết định.
 */

export interface SyllabusOutcomeRowDto {
  id: string;
  code: string;
  statementVi: string;
  statementEn: string | null;
  linkedPlo: string | null;
  contributionLevel: contribution_level;
  bloomLevel: bloom_level | null;
  isManual: boolean;
}

export interface SyllabusTopicMappingRowDto {
  outcomeId: string;
  outcomeCode: string;
  topicId: string;
  topicCode: string;
  topicName: string;
}

export interface SyllabusAssessmentComponentRowDto {
  id: string;
  name: string;
  weightPercent: number;
  timing: string | null;
}

export interface SyllabusOutcomeAssessmentRowDto {
  outcomeId: string;
  outcomeCode: string;
  componentId: string;
  componentName: string;
  form: assessment_form;
}

/** Chỉ có mặt khi đề cương đang ở trạng thái `pending_review` — `CB.06`. */
export interface SyllabusReviewDto {
  outcomes: SyllabusOutcomeRowDto[];
  topicMappings: SyllabusTopicMappingRowDto[];
  /** Số dòng chương bóc được nhưng KHÔNG khớp danh mục chương của môn (`NL.07`).
   *  MVP chỉ hiển thị con số này để giảng viên biết, KHÔNG có màn xử lý riêng
   *  và KHÔNG chặn `Duyệt danh sách` — xem ghi chú phạm vi ở đầu file. */
  unmatchedTopicCount: number;
  assessmentComponents: SyllabusAssessmentComponentRowDto[];
  outcomeAssessments: SyllabusOutcomeAssessmentRowDto[];
}

export interface SyllabusSummaryDto {
  id: string;
  fileName: string;
  versionNo: number;
  status: syllabus_status;
  uploadedAt: string;
  extractedCount: number | null;
  failureReason: string | null;
  /** Non-null CHỈ khi `status === 'pending_review'`. */
  review: SyllabusReviewDto | null;
}

export interface SyllabusStatusDto {
  courseId: string;
  courseCode: string;
  courseName: string;
  /** `false` → chỉ xem, ẩn mọi nút tải/duyệt (`NL.05`, `E-LM-12`). */
  canEdit: boolean;
  /** `null` = môn chưa từng có đề cương nào — giao diện ẩn khung thông tin (`FC.LMSC.CDR.01`). */
  syllabus: SyllabusSummaryDto | null;
}

export interface SyllabusActionResultDto {
  message: string;
  syllabusId: string;
  status: syllabus_status;
}
