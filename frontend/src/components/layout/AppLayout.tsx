import { Outlet } from 'react-router-dom';
import { FloatingMessengerWidget } from './FloatingMessengerWidget';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

/**
 * SPA 고정 레이아웃
 * - 사이드바와 상단바는 마운트된 채로 유지되고, 우측 본문(<Outlet />)만 즉시 교체됩니다.
 * - 와이드 모니터에서도 양옆이 과하게 비지 않도록 max-w-[1720px] + 균형 잡힌 좌우 패딩 적용
 * - 우측 하단 원형 플로팅 메신저 위젯을 전역으로 마운트해 어느 메뉴에서나 실시간 대화 가능
 */
export function AppLayout() {
  return (
    <div className="flex min-h-screen bg-[#f6f8fb]">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="mx-auto w-full max-w-[1720px] flex-1 px-5 py-6 sm:px-8 lg:px-10">
          <Outlet />
        </main>
        <footer className="border-t border-slate-200/70 py-4 text-center text-xs text-slate-400">
          Copyright &copy; Gamza WorkSpace
        </footer>
      </div>

      <FloatingMessengerWidget />
    </div>
  );
}
