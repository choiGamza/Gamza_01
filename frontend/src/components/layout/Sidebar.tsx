import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Building2,
  CalendarCheck,
  CalendarDays,
  ChevronDown,
  ClipboardList,
  Clock,
  FileCheck2,
  Home,
  Newspaper,
  Settings,
  Sparkles,
  Users,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

interface MenuItem {
  id: string;
  label: string;
  to?: string;
  icon?: ReactNode;
  adminOnly?: boolean;
  children?: MenuItem[];
}

const MENU_ITEMS: MenuItem[] = [
  {
    id: 'home',
    label: '홈',
    icon: <Home className="h-[18px] w-[18px]" />,
    to: '/home',
  },
  {
    id: 'calendar',
    label: '공유 캘린더',
    icon: <CalendarDays className="h-[18px] w-[18px]" />,
    to: '/calendar',
  },
  {
    id: 'approvals',
    label: '전자결재',
    icon: <FileCheck2 className="h-[18px] w-[18px]" />,
    to: '/approvals',
  },
  {
    id: 'user-attendance',
    label: '근태 리포트',
    icon: <Clock className="h-[18px] w-[18px]" />,
    to: '/userAttendance',
  },
  {
    id: 'user-org',
    label: '회사 조직도',
    icon: <Building2 className="h-[18px] w-[18px]" />,
    to: '/userOrganization',
  },
  {
    id: 'task',
    label: '업무 관리',
    icon: <ClipboardList className="h-[18px] w-[18px]" />,
    children: [
      { id: 'team-schedule', label: '팀 일정', to: '/userTeamSchedule' },
      { id: 'my-task', label: '나의 업무일지', to: '/userTask' },
    ],
  },
  {
    id: 'holiday',
    label: '휴가 관리',
    icon: <CalendarCheck className="h-[18px] w-[18px]" />,
    children: [
      { id: 'holiday-apply', label: '휴가 신청', to: '/userHolidayApply' },
      { id: 'holiday-check', label: '휴가 조회', to: '/userHolidayCheck' },
    ],
  },
  {
    id: 'community',
    label: '커뮤니티',
    icon: <Newspaper className="h-[18px] w-[18px]" />,
    children: [{ id: 'notice', label: '공지사항 / 게시판', to: '/notice' }],
  },
  {
    id: 'admin',
    label: '관리자 메뉴',
    icon: <Settings className="h-[18px] w-[18px]" />,
    adminOnly: true,
    children: [
      {
        id: 'admin-attendance',
        label: '전 직원 근태 현황',
        to: '/adminAttendance',
      },
      {
        id: 'admin-org',
        label: '조직 관리',
        icon: <Users className="h-4 w-4" />,
        children: [
          { id: 'admin-dept', label: '부서 관리', to: '/adminOrganization' },
          { id: 'admin-register', label: '회원 등록/삭제', to: '/adminRegister' },
        ],
      },
      {
        id: 'admin-holiday',
        label: '휴가 관리(관리자)',
        to: '/adminHoliday',
      },
    ],
  },
];

/** 현재 경로에 해당하는 하위 메뉴의 상위 그룹 ID들을 자동으로 찾아 펼칩니다. */
function findAncestorIds(items: MenuItem[], pathname: string, parents: string[] = []): string[] {
  for (const item of items) {
    if (item.to && (pathname === item.to || pathname.startsWith(item.to + '/'))) {
      return parents;
    }
    if (item.children) {
      const found = findAncestorIds(item.children, pathname, [...parents, item.id]);
      if (found.length > 0) return found;
    }
  }
  return [];
}

export function Sidebar() {
  const { isAdmin } = useAuth();
  const { pathname } = useLocation();
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});

  // URL 이동 시 해당 하위 메뉴의 상위 그룹만 자연스럽게 열어둠
  useEffect(() => {
    const ancestors = findAncestorIds(MENU_ITEMS, pathname);
    if (ancestors.length > 0) {
      setOpenIds((prev) => {
        const next = { ...prev };
        ancestors.forEach((id) => {
          next[id] = true;
        });
        return next;
      });
    }
  }, [pathname]);

  const toggleGroup = (id: string) => {
    setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const renderItems = (items: MenuItem[], depth = 0) => {
    return items
      .filter((item) => !item.adminOnly || isAdmin)
      .map((item) => {
        const hasChildren = Boolean(item.children && item.children.length > 0);
        const isOpen = Boolean(openIds[item.id]);
        const isActive = Boolean(
          item.to && (pathname === item.to || pathname.startsWith(item.to + '/')),
        );

        if (hasChildren) {
          return (
            <div key={item.id} className="mb-0.5">
              <button
                type="button"
                onClick={() => toggleGroup(item.id)}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[14px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
              >
                {item.icon && <span className="shrink-0 text-slate-400">{item.icon}</span>}
                <span className="flex-1 truncate">{item.label}</span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-indigo-500' : ''
                  }`}
                />
              </button>

              {/* CSS Grid 애니메이션으로 jQuery 지연 없이 부드럽게 열림/닫힘 */}
              <div
                className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                  isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                }`}
              >
                <div className="overflow-hidden">
                  <div className="ml-4 mt-0.5 space-y-0.5 border-l-2 border-slate-200 pl-2.5">
                    {renderItems(item.children!, depth + 1)}
                  </div>
                </div>
              </div>
            </div>
          );
        }

        // 실제 이동하는 하위/단독 메뉴에만 활성 색상 적용!
        return (
          <Link
            key={item.id}
            to={item.to!}
            className={`mb-0.5 flex items-center gap-2.5 rounded-xl px-3 transition-colors ${
              depth === 0 ? 'py-2.5 text-[14px]' : 'py-2 text-[13.5px]'
            } ${
              isActive
                ? 'bg-indigo-50 font-semibold text-indigo-600'
                : 'font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {item.icon && (
              <span className={`shrink-0 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`}>
                {item.icon}
              </span>
            )}
            <span className="truncate">{item.label}</span>
          </Link>
        );
      });
  };

  return (
    <aside className="sticky top-0 flex h-screen w-[252px] shrink-0 flex-col border-r border-slate-200/80 bg-white px-3 py-4">
      {/* 브랜드 헤더 */}
      <Link
        to="/home"
        className="mb-4 flex items-center gap-2.5 border-b border-slate-100 px-2.5 pb-4"
      >
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-indigo-500 text-white shadow-md shadow-indigo-500/25">
          <Sparkles className="h-5 w-5" />
        </div>
        <div>
          <div className="text-[16px] font-extrabold tracking-tight text-slate-900">
            감자 코딩국
          </div>
          <div className="text-[11px] font-medium text-indigo-500">Groupware Workspace</div>
        </div>
      </Link>

      {/* 네비게이션 */}
      <nav className="flex-1 overflow-y-auto pr-0.5">{renderItems(MENU_ITEMS)}</nav>
    </aside>
  );
}
