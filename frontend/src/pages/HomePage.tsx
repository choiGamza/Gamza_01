import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck2,
  ClipboardList,
  FolderKanban,
  MessageSquareText,
  Newspaper,
  StickyNote,
} from 'lucide-react';
import { fetchRecentCommunity } from '@/api/auth';
import { fetchMyHolidays } from '@/api/holiday';
import { fetchMyProjects, fetchPersonalTasks } from '@/api/task';
import { AttendanceWidget } from '@/components/home/AttendanceWidget';
import { DailyBriefingWidget } from '@/components/home/DailyBriefingWidget';
import { MiniCalendarWidget } from '@/components/home/MiniCalendarWidget';
import { TeamProjectsWidget } from '@/components/home/TeamProjectsWidget';
import { STICKY_THEMES } from '@/components/task/StickyNoteCard';
import { useAuth } from '@/context/AuthContext';
import type { NoticeSummary } from '@/types/auth';
import type { Holiday } from '@/types/holiday';
import type { PersonalTaskItem, ProjectSummary } from '@/types/task';

export function HomePage() {
  const { user } = useAuth();
  const [notices, setNotices] = useState<NoticeSummary[]>([]);
  const [boards, setBoards] = useState<NoticeSummary[]>([]);
  const [tasks, setTasks] = useState<PersonalTaskItem[]>([]);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      fetchRecentCommunity(),
      fetchPersonalTasks(),
      fetchMyProjects(),
      fetchMyHolidays(),
    ])
      .then(([communityRes, tasksRes, projectsRes, holidaysRes]) => {
        if (!active) return;
        if (communityRes.status === 'fulfilled') {
          setNotices(communityRes.value.notices);
          setBoards(communityRes.value.boards);
        }
        if (tasksRes.status === 'fulfilled') {
          setTasks(tasksRes.value);
        }
        if (projectsRes.status === 'fulfilled') {
          setProjects(projectsRes.value);
        }
        if (holidaysRes.status === 'fulfilled') {
          setHolidays(holidaysRes.value);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const pendingHolidayCount = holidays.filter((h) => !h.result || h.result === '대기').length;

  return (
    <div className="space-y-6">
      {/* 환영 헤더 + 빠른 현황 요약 배지 */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            워크스페이스 홈
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {user?.department || '감자 코딩국'} · {user?.userName} {user?.position || ''}님의 오늘 현황입니다.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <Link
            to="/userTeamSchedule"
            className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-indigo-50/70 px-3 py-1.5 text-indigo-700 transition-colors hover:bg-indigo-100"
          >
            <FolderKanban className="h-3.5 w-3.5" />
            프로젝트 {projects.length}
          </Link>
          <Link
            to="/userTask"
            className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/80 bg-amber-50/80 px-3 py-1.5 text-amber-800 transition-colors hover:bg-amber-100"
          >
            <StickyNote className="h-3.5 w-3.5" />
            스티커 메모 {tasks.length}
          </Link>
          <Link
            to="/userHolidayCheck"
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50/80 px-3 py-1.5 text-emerald-700 transition-colors hover:bg-emerald-100"
          >
            <CalendarCheck2 className="h-3.5 w-3.5" />
            대기 휴가 {pendingHolidayCount}
          </Link>
        </div>
      </div>

      {/* Row 1: 출퇴근 · 월간 캘린더 · 데일리 브리핑(날씨/집중/점심) 3단 허브 */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <AttendanceWidget userId={user?.userId} holidays={holidays} />
        <MiniCalendarWidget holidays={holidays} />
        <DailyBriefingWidget />
      </div>

      {/* Row 2: 팀 프로젝트 진행률 + 나의 업무일지(스티커 프리뷰) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <TeamProjectsWidget projects={projects} loading={loading} />

        {/* 나의 업무일지 */}
        <section className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-shadow hover:shadow-md">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <ClipboardList className="h-[18px] w-[18px] text-indigo-600" />
              <span>나의 업무일지</span>
              {!loading && tasks.length > 0 && (
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                  {tasks.length}
                </span>
              )}
            </div>
            <Link
              to="/userTask"
              className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-600 transition-colors hover:bg-indigo-600 hover:text-white"
            >
              스티커 보드 <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="flex-1 divide-y divide-slate-100 px-6 py-2">
            {loading ? (
              <div className="py-10 text-center text-sm text-slate-400">불러오는 중...</div>
            ) : tasks.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-400">등록된 업무일지가 없습니다.</div>
            ) : (
              tasks.slice(0, 5).map((item, idx) => {
                const theme = STICKY_THEMES[item.color] ?? STICKY_THEMES.yellow;
                return (
                  <Link
                    key={item.bid ?? idx}
                    to="/userTask"
                    className="group flex items-center justify-between gap-3 py-3 text-sm transition-colors"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`h-3 w-3 shrink-0 rounded-full border border-slate-300 ${theme.swatch}`}
                        title={`스티커 색상: ${theme.label}`}
                      />
                      <span className="truncate font-medium text-slate-800 transition-colors group-hover:text-indigo-600">
                        {item.task}
                      </span>
                    </div>
                    <span className="shrink-0 text-xs text-slate-400">{item.rdate}</span>
                  </Link>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* Row 3: 공지사항 + 자유 게시판 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 공지사항 */}
        <section className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-shadow hover:shadow-md">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <Newspaper className="h-[18px] w-[18px] text-indigo-600" />
              <span>공지사항</span>
            </div>
            <Link
              to="/notice"
              className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-600 transition-colors hover:bg-indigo-600 hover:text-white"
            >
              더 보기 <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="flex-1 divide-y divide-slate-100 px-6 py-2">
            {loading ? (
              <div className="py-10 text-center text-sm text-slate-400">불러오는 중...</div>
            ) : notices.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-400">등록된 공지사항이 없습니다.</div>
            ) : (
              notices.map((item) => (
                <Link
                  key={item.bid}
                  to={`/notice?bid=${item.bid}`}
                  className="group flex items-center justify-between gap-3 py-3 text-sm transition-colors"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-600">
                      공지
                    </span>
                    <span className="truncate font-medium text-slate-800 transition-colors group-hover:text-indigo-600">
                      {item.title}
                    </span>
                  </div>
                  <span className="shrink-0 text-xs text-slate-400">{item.rdate}</span>
                </Link>
              ))
            )}
          </div>
        </section>

        {/* 자유 게시판 */}
        <section className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-shadow hover:shadow-md">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <MessageSquareText className="h-[18px] w-[18px] text-indigo-600" />
              <span>게시판</span>
            </div>
            <Link
              to="/notice"
              className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-600 transition-colors hover:bg-indigo-600 hover:text-white"
            >
              더 보기 <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="flex-1 divide-y divide-slate-100 px-6 py-2">
            {loading ? (
              <div className="py-10 text-center text-sm text-slate-400">불러오는 중...</div>
            ) : boards.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-400">등록된 게시글이 없습니다.</div>
            ) : (
              boards.map((item) => (
                <Link
                  key={item.bid}
                  to={`/notice?bid=${item.bid}`}
                  className="group flex items-center justify-between gap-3 py-3 text-sm transition-colors"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-slate-300 transition-colors group-hover:bg-indigo-500" />
                    <span className="truncate font-medium text-slate-800 transition-colors group-hover:text-indigo-600">
                      {item.title}
                    </span>
                  </div>
                  <span className="shrink-0 text-xs text-slate-400">{item.rdate}</span>
                </Link>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
