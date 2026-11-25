import { Link } from 'react-router-dom';
import { ArrowRight, FolderKanban, Plus } from 'lucide-react';
import type { ProjectSummary } from '@/types/task';

interface TeamProjectsWidgetProps {
  projects: ProjectSummary[];
  loading: boolean;
}

function getProgressBarColor(progress: number): string {
  if (progress >= 100) return 'bg-emerald-500';
  if (progress >= 50) return 'bg-indigo-600';
  return 'bg-amber-500';
}

function getProgressBadgeStyle(progress: number): string {
  if (progress >= 100) return 'bg-emerald-50 text-emerald-700';
  if (progress >= 50) return 'bg-indigo-50 text-indigo-700';
  return 'bg-amber-50 text-amber-700';
}

export function TeamProjectsWidget({ projects, loading }: TeamProjectsWidgetProps) {
  return (
    <section className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-shadow hover:shadow-md">
      {/* 헤더 */}
      <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
        <div className="flex items-center gap-2 font-bold text-slate-900">
          <FolderKanban className="h-[18px] w-[18px] text-indigo-600" />
          <span>참여 중인 팀 프로젝트</span>
          {!loading && projects.length > 0 && (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
              {projects.length}
            </span>
          )}
        </div>
        <Link
          to="/userTeamSchedule"
          className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-600 transition-colors hover:bg-indigo-600 hover:text-white"
        >
          전체 보기 <ArrowRight className="h-3 w-3" />
        </Link>
      </div>

      {/* 본문 */}
      <div className="flex-1 divide-y divide-slate-100 px-6 py-2">
        {loading ? (
          <div className="py-10 text-center text-sm text-slate-400">프로젝트 불러오는 중...</div>
        ) : projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-9 text-center">
            <p className="text-sm font-medium text-slate-400">참여 중인 팀 프로젝트가 없습니다.</p>
            <Link
              to="/userTeamSchedule"
              className="mt-3 inline-flex items-center gap-1 rounded-xl bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-600 transition-colors hover:bg-indigo-600 hover:text-white"
            >
              <Plus className="h-3.5 w-3.5" />새 프로젝트 시작하기
            </Link>
          </div>
        ) : (
          projects.slice(0, 4).map((proj) => {
            const pct = Math.min(100, Math.max(0, Number(proj.progress) || 0));
            return (
              <Link
                key={proj.number}
                to="/userTeamSchedule"
                className="group block py-3.5 transition-colors"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="truncate text-sm font-bold text-slate-800 transition-colors group-hover:text-indigo-600">
                    {proj.title}
                  </span>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-[11px] text-slate-400">{proj.date}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${getProgressBadgeStyle(pct)}`}
                    >
                      {pct}%
                    </span>
                  </div>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${getProgressBarColor(pct)}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </Link>
            );
          })
        )}
      </div>
    </section>
  );
}
