import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { getCurrentUser } from '@/api/auth';
import { getClassWorkspace, type ClassWorkspace } from '@/api/workspace';
import { apiErrorMessage } from '@/lib/errors';
import QuizConfigPage from '@/pages/quiz/QuizConfigPage';
import QuizEditorPage from '@/pages/quiz/QuizEditorPage';
import StudentQuizPage from '@/pages/quiz/StudentQuizPage';

/**
 * Nạp quyền lớp theo cùng hợp đồng với ClassWorkspaceRoute. API Core vẫn kiểm
 * quyền ở từng thao tác; lớp này giữ điều hướng đúng vai trò và không mở màn
 * chỉnh sửa cho sinh viên khi họ gõ URL trực tiếp.
 */
function useQuizWorkspace(classId: string) {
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

function QuizFrame({
  role,
  children,
}: {
  role: 'instructor' | 'student';
  children: (ws: ClassWorkspace) => React.ReactNode;
}) {
  const { classId = '' } = useParams();
  const user = getCurrentUser();
  const { ws, error } = useQuizWorkspace(classId);

  if (!user) return <Navigate to="/" replace />;
  if (user.role !== role) return <Navigate to={`/classes/${classId}`} replace />;
  if (error) return <p role="alert" className="p-8 text-sm text-hust-error">{error}</p>;
  if (!ws) return <p className="p-8 text-sm text-hust-secondary">Đang tải lớp học phần…</p>;
  if (!ws.tabs.some((tab) => tab.key === 'de-trac-nghiem')) {
    return <Navigate to={`/classes/${classId}`} replace />;
  }
  return <>{children(ws)}</>;
}

export function QuizConfigRoute() {
  const { classId = '' } = useParams();
  const navigate = useNavigate();
  return (
    <QuizFrame role="instructor">
      {(ws) => (
        <QuizConfigPage
          classId={classId}
          courseId={ws.courseId}
          onOpenReview={(setId) => navigate(`/classes/${classId}/quiz/sets/${setId}`)}
          onCancel={() => navigate(`/classes/${classId}?tab=de-trac-nghiem`)}
        />
      )}
    </QuizFrame>
  );
}

export function QuizEditorRoute() {
  const { classId = '', setId = '' } = useParams();
  const navigate = useNavigate();
  return (
    <QuizFrame role="instructor">
      {(ws) => (
        <QuizEditorPage
          classId={classId}
          courseId={ws.courseId}
          setId={setId}
          onBackToConfig={() => navigate(`/classes/${classId}/quiz`)}
          onPublished={() => navigate(`/classes/${classId}?tab=de-trac-nghiem`)}
        />
      )}
    </QuizFrame>
  );
}

export function StudentQuizRoute() {
  const { classId = '', examId = '' } = useParams();
  const navigate = useNavigate();
  return (
    <QuizFrame role="student">
      {(ws) => (
        <StudentQuizPage
          classId={classId}
          examId={examId}
          courseCode={ws.courseCode}
          courseName={ws.courseName}
          onBackToCourse={() => navigate(`/classes/${classId}?tab=de-trac-nghiem`)}
        />
      )}
    </QuizFrame>
  );
}
