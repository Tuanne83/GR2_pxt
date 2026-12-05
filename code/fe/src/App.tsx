import { useCallback } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import LoginPage from '@/pages/auth/LoginPage';
import AdminUsersRoute from '@/routes/AdminUsersRoute';
import AdminCatalogRoute from '@/routes/AdminCatalogRoute';
import DashboardRoute from '@/routes/DashboardRoute';
import ClassWorkspaceRoute from '@/routes/ClassWorkspaceRoute';
import { QuizConfigRoute, QuizEditorRoute, StudentQuizRoute } from '@/routes/QuizRoute';
import {
  EssayCreateRoute,
  EssayEditRoute,
  EssayGradingRoute,
  StudentEssayRoute,
} from '@/routes/EssayRoute';
import AdminConfigRoute from '@/routes/AdminConfigRoute';

import { activateFirstPassword, getCurrentUser, login, type UserRole } from '@/api/auth';

/**
 * Trang chủ theo vai trò — `BR-11` của `MD.AUTH`.
 *
 * Máy chủ trả về MÃ MÀN HÌNH (`SCR-AD-01`, `SCR-02`) chứ không phải đường dẫn,
 * vì tài liệu nghiệp vụ định nghĩa bằng mã màn còn đường dẫn là lựa chọn của
 * bên giao diện. Không dùng thẳng mã đó để chọn đường được: Giảng viên và Sinh
 * viên CÙNG về `SCR-02` nhưng hai màn khác nhau, nên phải tra theo vai trò.
 */
const HOME_ROUTE: Record<UserRole, string> = {
  admin: '/admin/users',
  instructor: '/instructor/courses',
  student: '/student/courses',
};

/**
 * Nối `SCR-01` với backend — `FC.AUTH.DNH` và `FC.AUTH.DMK`.
 *
 * Tách thành component riêng vì `useNavigate` chỉ dùng được bên trong cây
 * định tuyến.
 */
function LoginRoute() {
  const navigate = useNavigate();

  const goHome = useCallback(() => {
    const user = getCurrentUser();
    navigate(user ? HOME_ROUTE[user.role] : '/', { replace: true });
  }, [navigate]);

  return (
    <LoginPage
      onLogin={async ({ identifier, password, remember }) => {
        const result = await login({ identifier, password, remember });
        // Còn cờ bắt buộc đổi mật khẩu thì `LoginPage` mở hộp thoại kích hoạt
        // thay vì điều hướng — phiên lúc này mới là phiên tạm.
        return { requirePasswordChange: result.mustChangePassword };
      }}
      onActivate={async (newPassword) => {
        await activateFirstPassword(newPassword);
        // Hộp thoại không tự điều hướng, nên chuyển màn ở đây sau khi phiên tạm
        // đã được nâng thành phiên chính thức.
        goHome();
      }}
      onSuccess={goHome}
    />
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LoginRoute />} />
        <Route path="/admin/users" element={<AdminUsersRoute />} />
        <Route path="/admin/catalog" element={<AdminCatalogRoute />} />
        <Route path="/admin/config" element={<AdminConfigRoute />} />
        <Route path="/student/courses" element={<DashboardRoute />} />
        <Route path="/instructor/courses" element={<DashboardRoute />} />
        <Route path="/classes/:classId" element={<ClassWorkspaceRoute />} />
        <Route path="/classes/:classId/quiz" element={<QuizConfigRoute />} />
        <Route path="/classes/:classId/quiz/sets/:setId" element={<QuizEditorRoute />} />
        <Route path="/classes/:classId/quiz/exams/:examId" element={<StudentQuizRoute />} />
        <Route path="/classes/:classId/essays/new" element={<EssayCreateRoute />} />
        <Route path="/classes/:classId/essays/:assignmentId/edit" element={<EssayEditRoute />} />
        <Route path="/classes/:classId/essays/:assignmentId/grade" element={<EssayGradingRoute />} />
        <Route path="/classes/:classId/essays/:assignmentId" element={<StudentEssayRoute />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
