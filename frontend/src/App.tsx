import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { useAuth } from '@/context/AuthContext';
import { AdminDepartmentPage } from '@/pages/AdminDepartmentPage';
import { AdminMemberPage } from '@/pages/AdminMemberPage';
import { ComingSoonPage } from '@/pages/ComingSoonPage';
import { HomePage } from '@/pages/HomePage';
import { LoginPage } from '@/pages/LoginPage';
import { NoticePage } from '@/pages/NoticePage';
import { OrganizationPage } from '@/pages/OrganizationPage';

function FullScreenLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f6f8fb]">
      <div className="flex flex-col items-center gap-3">
        <div className="h-9 w-9 animate-spin rounded-full border-3 border-indigo-200 border-t-indigo-600" />
        <span className="text-sm font-medium text-slate-500">워크스페이스 불러오는 중...</span>
      </div>
    </div>
  );
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <FullScreenLoader />;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  const { isAdmin, isLoading } = useAuth();
  if (isLoading) return <FullScreenLoader />;
  if (!isAdmin) return <Navigate to="/home" replace />;
  return <>{children}</>;
}

function PublicOnlyRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <FullScreenLoader />;
  if (user) return <Navigate to="/home" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <PublicOnlyRoute>
            <LoginPage />
          </PublicOnlyRoute>
        }
      />

      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/home" element={<HomePage />} />

        {/* 7-2: 회사 조직도 + 관리자 부서/회원 관리 */}
        <Route path="/userOrganization" element={<OrganizationPage />} />
        <Route
          path="/adminOrganization"
          element={
            <AdminRoute>
              <AdminDepartmentPage />
            </AdminRoute>
          }
        />
        <Route
          path="/adminRegister"
          element={
            <AdminRoute>
              <AdminMemberPage />
            </AdminRoute>
          }
        />

        {/* 7-3: 공지사항 / 게시판 */}
        <Route path="/notice" element={<NoticePage />} />

        {/* 다음 단계(7-4 ~ 7-5)에서 순차적으로 실제 React 페이지로 교체 */}
        <Route
          path="/userHolidayApply"
          element={<ComingSoonPage title="휴가 신청" jspPath="/userHolidayApply" stageLabel="7-4" />}
        />
        <Route
          path="/userHolidayCheck"
          element={<ComingSoonPage title="휴가 조회" jspPath="/userHolidayCheck" stageLabel="7-4" />}
        />
        <Route
          path="/adminHoliday"
          element={<ComingSoonPage title="휴가 관리 (관리자)" jspPath="/adminHoliday" stageLabel="7-4" />}
        />
        <Route
          path="/userTeamSchedule"
          element={<ComingSoonPage title="팀 일정 / 프로젝트" jspPath="/userTeamSchedule" stageLabel="7-5" />}
        />
        <Route
          path="/userTask"
          element={<ComingSoonPage title="나의 업무일지" jspPath="/userTask" stageLabel="7-5" />}
        />
        <Route
          path="/chatting"
          element={<ComingSoonPage title="부서 실시간 메신저" jspPath="/chatting" stageLabel="7-5" />}
        />
      </Route>

      <Route path="*" element={<Navigate to="/home" replace />} />
    </Routes>
  );
}
