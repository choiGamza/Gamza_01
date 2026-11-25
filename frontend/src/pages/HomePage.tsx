import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ClipboardList, MessageSquareText, Newspaper, PlayCircle } from 'lucide-react';
import { fetchMyTasks, fetchRecentCommunity } from '@/api/auth';
import { useAuth } from '@/context/AuthContext';
import type { NoticeSummary, PersonalTask } from '@/types/auth';

export function HomePage() {
  const { user } = useAuth();
  const [notices, setNotices] = useState<NoticeSummary[]>([]);
  const [boards, setBoards] = useState<NoticeSummary[]>([]);
  const [tasks, setTasks] = useState<PersonalTask[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.allSettled([fetchRecentCommunity(), fetchMyTasks()])
      .then(([communityRes, tasksRes]) => {
        if (!active) return;
        if (communityRes.status === 'fulfilled') {
          setNotices(communityRes.value.notices);
          setBoards(communityRes.value.boards);
        }
        if (tasksRes.status === 'fulfilled') {
          setTasks(tasksRes.value.slice(0, 5));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      {/* 환영 헤더 */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            워크스페이스 홈
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {user?.department || '감자 코딩국'} · {user?.userName} {user?.position || ''}님의 오늘 현황입니다.
          </p>
        </div>
      </div>

      {/* 2x2 대시보드 카드 그리드 */}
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

        {/* 매일뉴스 */}
        <section className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-shadow hover:shadow-md">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <PlayCircle className="h-[18px] w-[18px] text-indigo-600" />
              <span>매일뉴스</span>
            </div>
          </div>
          <div className="p-5">
            <iframe
              title="매일뉴스"
              className="h-[290px] w-full rounded-xl border-0"
              src="https://www.youtube.com/embed/RBTFuGM6PAc"
              allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        </section>

        {/* 나의 업무일지 */}
        <section className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-shadow hover:shadow-md">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <ClipboardList className="h-[18px] w-[18px] text-indigo-600" />
              <span>나의 업무일지</span>
            </div>
            <Link
              to="/userTask"
              className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-600 transition-colors hover:bg-indigo-600 hover:text-white"
            >
              더 보기 <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="flex-1 divide-y divide-slate-100 px-6 py-2">
            {loading ? (
              <div className="py-10 text-center text-sm text-slate-400">불러오는 중...</div>
            ) : tasks.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-400">등록된 업무일지가 없습니다.</div>
            ) : (
              tasks.map((item, idx) => (
                <div key={item.bid ?? idx} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <span className="truncate font-medium text-slate-800">{item.task}</span>
                  <span className="shrink-0 text-xs text-slate-400">{item.rdate}</span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
