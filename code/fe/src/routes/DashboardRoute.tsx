import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { CourseDashboard } from '@/components/dashboard/CourseDashboard';
import type { CourseCardData } from '@/components/dashboard/CourseCard';
import { getCurrentUser } from '@/api/auth';
import { getDashboard, AI_MODULE_LABEL, type ClassCard, type Dashboard } from '@/api/workspace';
import { apiErrorMessage } from '@/lib/errors';
import { useNotificationBox } from '@/lib/useNotificationBox';

/**
 * Nối `SCR-02` với backend — `FC.LMSC.KGL`.
 *
 * Một màn cho cả Giảng viên và Sinh viên (và Quản trị viên khi xem): máy chủ đã
 * lọc lớp theo vai trò, nên không có nhánh riêng theo `role` ở đây ngoài nhãn.
 */

const ROLE_LABEL = { admin: 'Quản trị viên', instructor: 'Giảng viên', student: 'Sinh viên' } as const;

function toCard(c: ClassCard, role: Dashboard['role']): CourseCardData {
  const who = role === 'student' ? `Giảng viên: ${c.instructorName}` : c.semesterCode;
  const badges = c.activeAiModules.map((k) => AI_MODULE_LABEL[k]);
  return {
    id: c.id,
    code: c.courseCode,
    credits: c.credits,
    title: c.name,
    meta: `Mã lớp: ${c.classCode} • ${who}`,
    schedule: [c.schedule, c.room].filter(Boolean).join(' • ') || 'Chưa có lịch học',
    status: c.status === 'active' ? 'active' : 'archived',
    lines: [`${c.enrolledCount}/${c.maxStudents} sinh viên`],
    aiBadges: badges,
    aiLabel: badges.length > 0 ? `${badges.length} phân hệ AI đang bật` : 'Chưa bật phân hệ AI',
  };
}

export default function DashboardRoute() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = getCurrentUser();

  const [semesterId, setSemesterId] = useState<string | undefined>();
  const [keyword, setKeyword] = useState('');
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(
    (location.state as { notice?: string } | null)?.notice ?? null,
  );
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getDashboard({ semesterId, keyword: keyword || undefined })
      .then((d) => {
        if (cancelled) return;
        setData(d);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled) setError(apiErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [semesterId, keyword, reloadKey]);

  const bell = useNotificationBox(data?.unreadCount ?? 0);

  const semesters = useMemo(
    () => (data?.semesters ?? []).map((s) => ({ value: s.id, label: s.name })),
    [data],
  );
  const selected = data?.semesters.find((s) => s.id === data.selectedSemesterId);
  const role = data?.role ?? user?.role ?? 'student';

  const handleSearch = useCallback((k: string) => setKeyword(k), []);

  if (!user) return <Navigate to="/" replace />;

  const count = data?.classes.length ?? 0;
  const summary = loading && !data
    ? 'Đang tải danh sách lớp…'
    : `${count} lớp học phần${selected ? ` trong ${selected.name}` : ''}${keyword ? ` khớp "${keyword}"` : ''}`;

  return (
    <CourseDashboard
      user={{ name: user.fullName, code: user.loginCode, roleLabel: ROLE_LABEL[user.role], email: user.email }}
      notifications={bell}
      summary={summary}
      courses={(data?.classes ?? []).map((c) => toCard(c, role))}
      semesters={semesters}
      semesterId={data?.selectedSemesterId ?? undefined}
      onSemesterChange={setSemesterId}
      onSearch={handleSearch}
      emptyMessage={data?.emptyMessage}
      loading={loading}
      error={error}
      onRetry={() => setReloadKey((k) => k + 1)}
      notice={notice}
      onDismissNotice={() => setNotice(null)}
      cardMinHeightClass={user.role === 'instructor' ? 'min-h-[300px]' : 'min-h-[286px]'}
      onEnterCourse={(c) => navigate(`/classes/${c.id}`)}
    />
  );
}
