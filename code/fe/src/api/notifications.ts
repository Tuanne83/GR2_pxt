import { request } from './client';

/**
 * Trung tâm thông báo nội bộ — `FC.LMSC.KGL.TD.02`, `BR.KGL.03`.
 *
 * Mọi thông báo nghiệp vụ của dự án đi qua kênh này; không có email hay tin
 * nhắn ngoài. Hộp thư là riêng của từng tài khoản, máy chủ tự lọc theo mã phiên.
 */

export interface Notification {
  id: string;
  /** Loại sự kiện, dùng để chọn biểu tượng: `CLASS_ASSIGNED`, `CLASS_ENDED`, ... */
  type: string;
  title: string;
  content: string;
  /** Đường dẫn nội bộ để điều hướng khi bấm vào dòng, vd `/classes/{id}`. */
  linkTarget: string | null;
  classId: string | null;
  classCode: string | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationList {
  /**
   * Số chưa đọc của TOÀN hộp thư — dùng cho con số đỏ trên biểu tượng chuông.
   * Không đổi theo `limit` hay bộ lọc, nên đừng đếm `items` để lấy số này.
   */
  unreadCount: number;
  items: Notification[];
  totalItems: number;
}

/** Mới nhất lên đầu. `limit` tối đa 100, mặc định 20. */
export function listNotifications(params?: {
  unreadOnly?: boolean;
  limit?: number;
}): Promise<NotificationList> {
  return request<NotificationList>('/notifications', {
    query: {
      unreadOnly: params?.unreadOnly ? 'true' : undefined,
      limit: params?.limit,
    },
  });
}

export interface MarkReadResult {
  message: string;
  /** Số dòng thực sự chuyển sang đã đọc — bấm lại lần hai trả `0`. */
  markedCount: number;
  unreadCount: number;
}

/**
 * Đánh dấu một thông báo là đã đọc.
 *
 * Gọi lại trên dòng đã đọc KHÔNG phải lỗi và không làm bộ đếm lệch, nên cứ gọi
 * mỗi lần người dùng bấm vào dòng rồi dùng `unreadCount` trả về làm nguồn sự
 * thật cho con số đỏ.
 */
export function markNotificationRead(notificationId: string): Promise<MarkReadResult> {
  return request<MarkReadResult>(`/notifications/${notificationId}/read`, { method: 'POST' });
}

export function markAllNotificationsRead(): Promise<MarkReadResult> {
  return request<MarkReadResult>('/notifications/read-all', { method: 'POST' });
}
