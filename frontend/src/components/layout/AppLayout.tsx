import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

/**
 * SPA 고정 레이아웃
 * - 사이드바와 상단바는 마운트된 채로 유지되고, 우측 본문(<Outlet />)만 즉시 교체됩니다.
 */
export function AppLayout() {
  return (
    <div className="flex min-h-screen bg-[#f6f8fb]">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="mx-auto w-full max-w-[1400px] flex-1 px-7 py-7">
          <Outlet />
        </main>
        <footer className="border-t border-slate-200/70 py-4 text-center text-xs text-slate-400">
          Copyright &copy; Gamza WorkSpace
        </footer>
      </div>
    </div>
  );
}
