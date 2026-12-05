import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { getCurrentUser } from '@/api/auth';
import { getClassWorkspace, type ClassWorkspace } from '@/api/workspace';
import { apiErrorMessage } from '@/lib/errors';
import { EssayConfigPage } from '@/pages/essay/EssayConfigPage';
import { EssayGradingPage } from '@/pages/essay/EssayGradingPage';
import { StudentEssayPage } from '@/pages/essay/StudentEssayPage';

/**
 * Nối ba trang CBTL (`fe/src/pages/essay/`) vào router — `FC.CBTL.TDB`, `LNB`, `KGC`.
 *
 * Cùng khuôn với `QuizRoute.tsx`: mỗi trang có route riêng dưới `/classes/:classId/essays/...`
 * thay vì đổi state cục bộ trong tab, để URL chia sẻ được và nút Back của trình duyệt
 * hoạt động đúng — nhất quán với cách `/classes/:classId/quiz/...` đã làm.
 */
function useEssayWorkspace(classId: string) {
  const [ws, setWs] = useState<ClassWorkspace | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getClassWorkspace(classId)
      .then((data) => {
        if (!cancelled) setWs(data);
      })
      .catch((err) => {
        if (!cancelled) setError(apiErrorMessage(err));
      });
    return () => { cancelled = true; };
  }, [classId]);

  return { ws, error };
}

function EssayFrame({
  role,
  children,
}: {
  role: 'instructor' | 'student';
  children: (ws: ClassWorkspace) => React.ReactNode;
}) {
  const { classId = '' } = useParams();
  const user = getCurrentUser();
  const { ws, error } = useEssayWorkspace(classId);

  if (!user) return <Navigate to="/" replace />;
  // Gõ thẳng URL sai vai trò (vd sinh viên vào `/essays/:id/edit`) thì đưa về tab
  // danh sách — API vẫn là lớp chặn thật (`BR-12`), đây chỉ tránh render nhầm màn.
  if (user.role !== role) return <Navigate to={`/classes/${classId}?tab=bai-tu-luan`} replace />;
  if (error) return <p role="alert" className="p-8 text-sm text-hust-error">{error}</p>;
  if (!ws) return <p className="p-8 text-sm text-hust-secondary">Đang tải lớp học phần…</p>;
  if (!ws.tabs.some((tab) => tab.key === 'bai-tu-luan')) {
    return <Navigate to={`/classes/${classId}`} replace />;
  }
  return <>{children(ws)}</>;
}

/** Tạo mới — `/classes/:classId/essays/new`. */
export function EssayCreateRoute() {
  const { classId = '' } = useParams();
  const navigate = useNavigate();
  return (
    <EssayFrame role="instructor">
      {(ws) => (
        <EssayConfigPage
          classId={classId}
          courseId={ws.courseId}
          courseCode={ws.courseCode}
          courseName={ws.courseName}
          onPublished={() => navigate(`/classes/${classId}?tab=bai-tu-luan`)}
          onCancel={() => navigate(`/classes/${classId}?tab=bai-tu-luan`)}
        />
      )}
    </EssayFrame>
  );
}

/** Sửa barem / xem lại cấu hình — `/classes/:classId/essays/:assignmentId/edit`. */
export function EssayEditRoute() {
  const { classId = '', assignmentId = '' } = useParams();
  const navigate = useNavigate();
  return (
    <EssayFrame role="instructor">
      {(ws) => (
        <EssayConfigPage
          classId={classId}
          courseId={ws.courseId}
          courseCode={ws.courseCode}
          courseName={ws.courseName}
          assignmentId={assignmentId}
          onPublished={() => navigate(`/classes/${classId}?tab=bai-tu-luan`)}
          onCancel={() => navigate(`/classes/${classId}?tab=bai-tu-luan`)}
        />
      )}
    </EssayFrame>
  );
}

/** Không gian chấm bài — `/classes/:classId/essays/:assignmentId/grade`, `FC.CBTL.KGC` + `CBD`. */
export function EssayGradingRoute() {
  const { classId = '', assignmentId = '' } = useParams();
  const navigate = useNavigate();
  return (
    <EssayFrame role="instructor">
      {(ws) => (
        <EssayGradingPage
          classId={classId}
          assignmentId={assignmentId}
          courseCode={ws.courseCode}
          courseName={ws.courseName}
          onBackToCourse={() => navigate(`/classes/${classId}?tab=bai-tu-luan`)}
        />
      )}
    </EssayFrame>
  );
}

/** Làm bài / xem điểm — `/classes/:classId/essays/:assignmentId`, `FC.CBTL.LNB`. */
export function StudentEssayRoute() {
  const { classId = '', assignmentId = '' } = useParams();
  const navigate = useNavigate();
  return (
    <EssayFrame role="student">
      {(ws) => (
        <StudentEssayPage
          classId={classId}
          assignmentId={assignmentId}
          courseCode={ws.courseCode}
          courseName={ws.courseName}
          onBackToCourse={() => navigate(`/classes/${classId}?tab=bai-tu-luan`)}
        />
      )}
    </EssayFrame>
  );
}
