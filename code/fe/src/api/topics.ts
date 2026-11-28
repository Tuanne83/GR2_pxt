import { request } from './client';

/**
 * FC.LMSC.DMC — danh mục chương môn học, khu vực *Tài liệu học phần* của `SCR-03`.
 *
 * Khác các lớp API khác: **tác nhân là Giảng viên**, không phải Quản trị viên.
 *
 * Danh mục gắn với **Môn học gốc** nên mọi lớp của cùng một môn dùng chung.
 * Quyền sửa hẹp hơn mọi vai trò đơn lẻ: phải là Giảng viên *đang phụ trách ít
 * nhất một lớp Đang hoạt động của chính môn đó*. Vì thế đừng tự suy quyền từ
 * vai trò — **dùng cờ `canEdit`** mà máy chủ trả về để quyết định có hiện nút
 * thao tác hay không. Quản trị viên và sinh viên luôn nhận `canEdit: false`.
 */

export type TopicStatus = 'active' | 'hidden';

/** `BR.DMC.02`: mã tối đa 10 ký tự, tên 1–150, mỗi môn tối đa 50 chương. */
export const TOPIC_CODE_MAX = 10;
export const TOPIC_NAME_MAX = 150;
export const TOPICS_PER_COURSE_MAX = 50;

export interface Topic {
  id: string;
  code: string;
  name: string;
  /** Thứ tự trong danh mục, đếm từ 1 và luôn liên tục. */
  orderNo: number;
  /** `hidden` thì làm mờ dòng — chương vẫn hiển thị, chỉ không chọn được cho dữ liệu mới. */
  status: TopicStatus;
  createdByCode: string;
  /** Lớn hơn 0 thì **chỉ ẩn được, không xóa được** — dùng để làm mờ nút Xóa. */
  referenceCount: number;
}

export interface TopicList {
  /** Người đang đăng nhập có được sửa danh mục này không. */
  canEdit: boolean;
  courseCode: string;
  /** Đã đạt 50 chương — làm mờ nút Thêm. */
  atCapacity: boolean;
  /** Gồm cả chương đang ẩn, theo thứ tự. */
  topics: Topic[];
}

/** Xem được với mọi người đã đăng nhập; cờ `canEdit` nói ai sửa được. */
export function listTopics(courseId: string): Promise<TopicList> {
  return request<TopicList>(`/academic/courses/${courseId}/topics`);
}

export interface TopicResult {
  message: string;
  topic: Topic;
}

/** Thêm chương vào **cuối** danh mục. Trùng mã trong cùng môn trả `E-LM-11`. */
export function createTopic(
  courseId: string,
  input: { code: string; name: string },
): Promise<TopicResult> {
  return request<TopicResult>(`/academic/courses/${courseId}/topics`, {
    method: 'POST',
    body: input,
  });
}

export function updateTopic(
  topicId: string,
  input: { code?: string; name?: string },
): Promise<Topic> {
  return request<Topic>(`/academic/topics/${topicId}`, { method: 'PATCH', body: input });
}

/**
 * Ẩn chương. Câu hỏi, chặng lộ trình và tài liệu cũ đã gắn chương **vẫn giữ
 * nguyên nhãn**; chương ẩn chỉ không chọn được cho dữ liệu mới.
 */
export function hideTopic(topicId: string): Promise<Topic> {
  return request<Topic>(`/academic/topics/${topicId}/hide`, { method: 'POST', body: {} });
}

export function showTopic(topicId: string): Promise<Topic> {
  return request<Topic>(`/academic/topics/${topicId}/show`, { method: 'POST', body: {} });
}

/**
 * Sắp xếp lại thứ tự sau khi kéo-thả.
 *
 * Gửi **toàn bộ** danh sách theo thứ tự mới, không gửi riêng chương vừa kéo.
 * Thiếu hoặc thừa một mã thì máy chủ từ chối cả lượt — ghi một phần sẽ để lại
 * thứ tự lẫn lộn.
 */
export function reorderTopics(courseId: string, topicIds: string[]): Promise<TopicList> {
  return request<TopicList>(`/academic/courses/${courseId}/topics/reorder`, {
    method: 'POST',
    body: { topicIds },
  });
}

/**
 * Xóa chương chưa được dùng. Chương đã có tham chiếu trả `E-LM-03` — lúc đó
 * dùng `hideTopic` thay vì xóa.
 */
export function deleteTopic(topicId: string): Promise<void> {
  return request<void>(`/academic/topics/${topicId}`, { method: 'DELETE' });
}
