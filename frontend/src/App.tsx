import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { useAuth } from '@/context/AuthContext';
import { LoginPage } from '@/pages/LoginPage';

// 페이지별 Lazy Loading(코드 스플리팅)으로 초기 번들 크기를 대폭 줄입니다.
const HomePage = lazy(() => import('@/pages/HomePage').then((m) => ({ default: m.HomePage })));
const CalendarPage = lazy(() =>
  import('@/pages/CalendarPage').then((m) => ({ default: m.CalendarPage })),
);
const ApprovalPage = lazy(() =>
  import('@/pages/ApprovalPage').then((m) => ({ default: m.ApprovalPage })),
);
const OrganizationPage = lazy(() =>
  import('@/pages/OrganizationPage').then((m) => ({ default: m.OrganizationPage })),
);
const AdminDepartmentPage = lazy(() =>
  import('@/pages/AdminDepartmentPage').then((m) => ({ default: m.AdminDepartmentPage })),
);
const AdminMemberPage = lazy(() =>
  import('@/pages/AdminMemberPage').then((m) => ({ default: m.AdminMemberPage })),
);
const NoticePage = lazy(() =>
  import('@/pages/NoticePage').then((m) => ({ default: m.NoticePage })),
);
const HolidayApplyPage = lazy(() =>
  import('@/pages/HolidayApplyPage').then((m) => ({ default: m.HolidayApplyPage })),
);
const HolidayCheckPage = lazy(() =>
  import('@/pages/HolidayCheckPage').then((m) => ({ default: m.HolidayCheckPage })),
);
const AdminHolidayPage = lazy(() =>
  import('@/pages/AdminHolidayPage').then((m) => ({ default: m.AdminHolidayPage })),
);
const AttendancePage = lazy(() =>
  import('@/pages/AttendancePage').then((m) => ({ default: m.AttendancePage })),
);
const AdminAttendancePage = lazy(() =>
  import('@/pages/AdminAttendancePage').then((m) => ({ default: m.AdminAttendancePage })),
);
const TeamSchedulePage = lazy(() =>
  import('@/pages/TeamSchedulePage').then((m) => ({ default: m.TeamSchedulePage })),
);
const PersonalTaskPage = lazy(() =>
  import('@/pages/PersonalTaskPage').then((m) => ({ default: m.PersonalTaskPage })),
);
const MessengerPage = lazy(() =>
  import('@/pages/MessengerPage').then((m) => ({ default: m.MessengerPage })),
);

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

function PageLoader() {
  return (
    <div className="flex min-h-[320px] items-center justify-center">
      <div className="flex flex-col items-center gap-2.5">
        <div className="h-7 w-7 animate-spin rounded-full border-3 border-indigo-200 border-t-indigo-600" />
        <span className="text-xs font-medium text-slate-400">화면을 불러오는 중...</span>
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
    <Suspense fallback={<PageLoader />}>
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
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/approvals" element={<ApprovalPage />} />

          {/* 근태 관리 (나의 월간 근무 리포트 / 관리자 전 직원 출근 현황) */}
          <Route path="/userAttendance" element={<AttendancePage />} />
          <Route
            path="/adminAttendance"
            element={
              <AdminRoute>
                <AdminAttendancePage />
              </AdminRoute>
            }
          />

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

          {/* 7-4: 휴가 관리 (신청 / 조회 / 관리자 결재) */}
          <Route path="/userHolidayApply" element={<HolidayApplyPage />} />
          <Route path="/userHolidayCheck" element={<HolidayCheckPage />} />
          <Route
            path="/adminHoliday"
            element={
              <AdminRoute>
                <AdminHolidayPage />
              </AdminRoute>
            }
          />

          {/* 7-5: 팀 일정/프로젝트 + 나의 업무일지 + 부서 실시간 메신저 */}
          <Route path="/userTeamSchedule" element={<TeamSchedulePage />} />
          <Route path="/userTask" element={<PersonalTaskPage />} />
          <Route path="/chatting" element={<MessengerPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/home" replace />} />
      </Routes>
    </Suspense>
  );
}
