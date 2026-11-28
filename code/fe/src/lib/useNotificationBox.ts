import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type Notification,
} from '@/api/notifications';
import type { NotificationBellProps } from '@/components/layout/NotificationBell';
import { apiErrorMessage } from '@/lib/errors';

/**
 * Trạng thái chuông thông báo dùng chung cho Dashboard và Không gian lớp.
 *
 * `unreadCount` lấy từ máy chủ ở MỌI lần trả lời (danh sách, đánh dấu một dòng,
 * đánh dấu tất cả) — không tự cộng trừ ở giao diện, vì bấm lại dòng đã đọc
 * không phải lỗi và sẽ làm bộ đếm tự tính bị lệch.
 */
export function useNotificationBox(initialUnread = 0): NotificationBellProps {
  const navigate = useNavigate();
  const [items, setItems] = useState<Notification[]>([]);
  const [unread, setUnread] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onOpen = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const box = await listNotifications({ limit: 20 });
      setItems(box.items);
      setUnread(box.unreadCount);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  const onItemClick = useCallback(
    async (item: Notification) => {
      try {
        const res = await markNotificationRead(item.id);
        setUnread(res.unreadCount);
        setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)));
      } catch {
        // Không chặn điều hướng chỉ vì không đánh dấu được đã đọc.
      }
      if (item.linkTarget?.startsWith('/')) navigate(item.linkTarget);
      else if (item.classId) navigate(`/classes/${item.classId}`);
    },
    [navigate],
  );

  const onMarkAll = useCallback(async () => {
    try {
      const res = await markAllNotificationsRead();
      setUnread(res.unreadCount);
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  }, []);

  return {
    unreadCount: unread ?? initialUnread,
    items,
    loading,
    error,
    onOpen,
    onItemClick,
    onMarkAll,
  };
}
