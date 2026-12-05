import { request, requestBlob } from './client';
import type {
  CompleteTopicResponse,
  CreatePathAccepted,
  CreatePathPayload,
  CurrentPathResponse,
  PathEligibility,
  PathJobStatusResponse,
} from '@/types/path';

/** `GET /api/path/classes/:classId/eligibility` — kiểm tra điều kiện tiên quyết & hạn mức. */
export function fetchPathEligibility(classId: string): Promise<PathEligibility> {
  return request<PathEligibility>(`/path/classes/${classId}/eligibility`);
}

/** `POST /api/path/classes/:classId/paths` — tạo lộ trình học tập (202 Accepted hoặc 409 LP_INFEASIBLE / LP_JOB_RUNNING). */
export function createLearningPath(
  classId: string,
  payload: CreatePathPayload,
): Promise<CreatePathAccepted> {
  return request<CreatePathAccepted>(`/path/classes/${classId}/paths`, {
    method: 'POST',
    body: payload,
  });
}

/** `GET /api/path/classes/:classId/jobs/:jobId` — theo dõi trạng thái tiến trình sinh lộ trình AI. */
export function fetchPathJobStatus(
  classId: string,
  jobId: string,
): Promise<PathJobStatusResponse> {
  return request<PathJobStatusResponse>(`/path/classes/${classId}/jobs/${jobId}`);
}

/** `GET /api/path/classes/:classId/current` — lấy lộ trình đang thực hiện của sinh viên trong lớp. */
export function fetchCurrentLearningPath(classId: string): Promise<CurrentPathResponse> {
  return request<CurrentPathResponse>(`/path/classes/${classId}/current`);
}

/** `POST /api/path/classes/:classId/topics/:pathTopicId/complete` — đánh dấu hoàn thành tuần và mở khóa tuần kế tiếp. */
export function completePathTopic(
  classId: string,
  pathTopicId: string,
): Promise<CompleteTopicResponse> {
  return request<CompleteTopicResponse>(`/path/classes/${classId}/topics/${pathTopicId}/complete`, {
    method: 'POST',
  });
}

/** `POST /api/path/classes/:classId/topics/:pathTopicId/reading-viewed` — ghi nhận sinh viên đã mở xem tài liệu tuần. */
export function markPathReadingViewed(classId: string, pathTopicId: string): Promise<void> {
  return request<void>(`/path/classes/${classId}/topics/${pathTopicId}/reading-viewed`, {
    method: 'POST',
  });
}

/** `GET /api/path/classes/:classId/materials/:materialId/view` — tải PDF học liệu qua Core để mở tại trang chỉ định. */
export function fetchPathMaterialDocument(
  classId: string,
  materialId: string,
): Promise<{ blob: Blob; fileName: string }> {
  return requestBlob(`/path/classes/${classId}/materials/${materialId}/view`);
}
