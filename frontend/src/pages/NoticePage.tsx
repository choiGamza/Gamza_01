import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Megaphone,
  Newspaper,
  PenSquare,
  Search,
  X,
} from 'lucide-react';
import { createNotice, fetchNoticeList } from '@/api/notice';
import { uploadNoticeFiles } from '@/api/file';
import { extractErrorMessage } from '@/api/client';
import { NoticeDetailView } from '@/components/notice/NoticeDetailView';
import { NoticeEditorModal } from '@/components/notice/NoticeEditorModal';
import type { Notice, NoticeSavePayload } from '@/types/notice';

export function NoticePage() {
  const [searchParams, setSearchParams] = useSearchParams();

  // URL 쿼리 파라미터와 상태 동기화 (?bid=123 → 상세 보기, ?page=2 → 2페이지)
  const bidParam = searchParams.get('bid');
  const activeBid = bidParam ? Number(bidParam) : null;
  const currentPage = Math.max(Number(searchParams.get('page')) || 1, 1);
  const currentSearchType = (searchParams.get('searchType') === 'name' ? 'name' : 'title') as
    | 'title'
    | 'name';
  const currentKeyword = searchParams.get('keyword') || '';

  // 검색 입력 폼 상태
  const [searchTypeInput, setSearchTypeInput] = useState<'title' | 'name'>(currentSearchType);
  const [keywordInput, setKeywordInput] = useState(currentKeyword);
  const [pageSize, setPageSize] = useState(10);

  // 목록 데이터 상태
  const [notices, setNotices] = useState<Notice[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // 글쓰기 모달 상태
  const [createOpen, setCreateOpen] = useState(false);

  // URL 검색 파라미터가 바뀌면 입력창도 동기화
  useEffect(() => {
    setSearchTypeInput(currentSearchType);
    setKeywordInput(currentKeyword);
  }, [currentSearchType, currentKeyword]);

  const loadList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchNoticeList({
        searchType: currentSearchType,
        keyword: currentKeyword,
        page: currentPage,
        size: pageSize,
      });
      setNotices(res.data);
      setTotalCount(res.totalCount);
      setTotalPages(res.totalPages);
    } catch (err) {
      setError(extractErrorMessage(err, '게시글 목록을 불러오지 못했습니다.'));
    } finally {
      setLoading(false);
    }
  }, [currentSearchType, currentKeyword, currentPage, pageSize]);

  // 목록 화면일 때만 목록 조회
  useEffect(() => {
    if (activeBid) return;
    loadList();
  }, [activeBid, loadList]);

  const updateListParams = (next: {
    page?: number;
    searchType?: 'title' | 'name';
    keyword?: string;
  }) => {
    const params: Record<string, string> = {};
    const page = next.page ?? 1;
    const st = next.searchType ?? currentSearchType;
    const kw = next.keyword !== undefined ? next.keyword : currentKeyword;
    if (page > 1) params.page = String(page);
    if (kw.trim()) {
      params.searchType = st;
      params.keyword = kw.trim();
    }
    setSearchParams(params);
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    updateListParams({ page: 1, searchType: searchTypeInput, keyword: keywordInput });
  };

  const handleResetSearch = () => {
    setSearchTypeInput('title');
    setKeywordInput('');
    setSearchParams({});
  };

  const handleOpenDetail = (bid: number) => {
    const next = new URLSearchParams(searchParams);
    next.set('bid', String(bid));
    setSearchParams(next);
  };

  const handleBackToList = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('bid');
    setSearchParams(next);
  };

  const handleCreatePost = async (payload: NoticeSavePayload, newFiles: File[]) => {
    const created = await createNotice(payload);
    if (created?.bid && newFiles.length > 0) {
      await uploadNoticeFiles(created.bid, newFiles);
      setToast(`새 게시글과 첨부파일 ${newFiles.length}건이 등록되었습니다.`);
    } else {
      setToast('새 게시글이 등록되었습니다.');
    }
    // 등록 직후 해당 글 상세로 바로 이동하거나 목록 1페이지로 갱신
    if (created?.bid) {
      setSearchParams({ bid: String(created.bid) });
    } else {
      updateListParams({ page: 1 });
      await loadList();
    }
  };

  // 상세 보기 모드 (?bid=123)
  if (activeBid && !Number.isNaN(activeBid)) {
    return (
      <NoticeDetailView
        bid={activeBid}
        onBack={handleBackToList}
        onDeleted={() => {
          setToast('게시글이 삭제되었습니다.');
          handleBackToList();
        }}
      />
    );
  }

  // 페이지네이션 번호 계산 (현재 페이지 주변 최대 5개)
  const pageNumbers: number[] = [];
  const startPage = Math.max(1, Math.min(currentPage - 2, totalPages - 4));
  const endPage = Math.min(totalPages, startPage + 4);
  for (let p = startPage; p <= endPage; p++) {
    pageNumbers.push(p);
  }

  return (
    <div className="space-y-6">
      {/* 페이지 헤더 */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            공지사항 / 게시판
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            사내 중요 공지와 자유로운 팀 소식을 한눈에 확인하고 댓글로 소통하세요.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-500/20 transition-colors hover:bg-indigo-700"
        >
          <PenSquare className="h-4 w-4" />
          글쓰기
        </button>
      </div>

      {/* 성공 알림 */}
      {toast && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{toast}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="rounded-lg p-1 opacity-70 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      {/* 검색 & 페이지 크기 컨트롤 바 */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <form onSubmit={handleSearchSubmit} className="flex flex-1 flex-wrap items-center gap-2">
            <select
              value={searchTypeInput}
              onChange={(e) => setSearchTypeInput(e.target.value as 'title' | 'name')}
              className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm font-medium text-slate-700 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
            >
              <option value="title">제목</option>
              <option value="name">작성자</option>
            </select>

            <div className="relative min-w-[200px] flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={keywordInput}
                onChange={(e) => setKeywordInput(e.target.value)}
                placeholder={
                  searchTypeInput === 'name' ? '작성자 이름으로 검색...' : '게시글 제목으로 검색...'
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-8 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
              {keywordInput && (
                <button
                  type="button"
                  onClick={handleResetSearch}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-600"
                  aria-label="검색 초기화"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <button
              type="submit"
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
            >
              검색
            </button>
          </form>

          <div className="flex items-center justify-between gap-3 lg:justify-end">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Newspaper className="h-4 w-4 text-indigo-500" />
              총 <strong className="text-slate-900">{totalCount}</strong>건
            </span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                updateListParams({ page: 1 });
              }}
              className="rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-xs font-semibold text-slate-600 focus:border-indigo-400 focus:outline-none"
            >
              <option value={10}>10개씩 보기</option>
              <option value={20}>20개씩 보기</option>
            </select>
          </div>
        </div>
      </section>

      {/* 게시글 목록 테이블 */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        {loading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="h-12 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        ) : notices.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Newspaper className="h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-600">
              {currentKeyword
                ? `'${currentKeyword}' 검색 결과가 없습니다.`
                : '등록된 게시글이 없습니다.'}
            </p>
            {currentKeyword && (
              <button
                type="button"
                onClick={handleResetSearch}
                className="mt-3 rounded-xl border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
              >
                전체 목록으로 돌아가기
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="w-24 px-5 py-3.5 text-center">구분</th>
                  <th className="px-5 py-3.5">제목</th>
                  <th className="w-32 px-5 py-3.5">작성자</th>
                  <th className="w-32 px-5 py-3.5">작성일</th>
                  <th className="w-24 px-5 py-3.5 text-center">조회수</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {notices.map((item) => {
                  const isImportant = item.important === 'true';
                  return (
                    <tr
                      key={item.bid}
                      onClick={() => handleOpenDetail(item.bid)}
                      className={`cursor-pointer transition-colors ${
                        isImportant
                          ? 'bg-indigo-50/35 hover:bg-indigo-50/70'
                          : 'hover:bg-slate-50/90'
                      }`}
                    >
                      <td className="px-5 py-3.5 text-center">
                        {isImportant ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                            <Megaphone className="h-3 w-3" />
                            공지
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-slate-400">{item.bid}</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <div
                          className={`truncate font-semibold ${
                            isImportant ? 'text-indigo-950' : 'text-slate-800'
                          }`}
                        >
                          {item.title}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-xs font-medium text-slate-600">
                        {item.name}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-400">{item.rdate || '-'}</td>
                      <td className="px-5 py-3.5 text-center text-xs font-medium text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Eye className="h-3.5 w-3.5 text-slate-300" />
                          {item.hit}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* 페이지네이션 바 */}
        {!loading && notices.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/40 px-6 py-3.5">
            <span className="text-xs font-medium text-slate-500">
              {currentPage} / {totalPages} 페이지
            </span>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => updateListParams({ page: currentPage - 1 })}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="이전 페이지"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              {pageNumbers.map((pageNum) => (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => updateListParams({ page: pageNum })}
                  className={`inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-xs font-bold transition-colors ${
                    pageNum === currentPage
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'border border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600'
                  }`}
                >
                  {pageNum}
                </button>
              ))}

              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => updateListParams({ page: currentPage + 1 })}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="다음 페이지"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 새 글 작성 모달 */}
      <NoticeEditorModal
        open={createOpen}
        mode="create"
        onClose={() => setCreateOpen(false)}
        onSubmit={handleCreatePost}
      />
    </div>
  );
}
