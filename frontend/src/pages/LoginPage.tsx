import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, Moon, Phone, Sparkles, Sun, X } from 'lucide-react';
import { findPasswordApi } from '@/api/auth';
import { extractErrorMessage } from '@/api/client';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';

export function LoginPage() {
  const { login } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [userId, setUserId] = useState('');
  const [userPw, setUserPw] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [findId, setFindId] = useState('');
  const [findName, setFindName] = useState('');
  const [findEmail, setFindEmail] = useState('');
  const [findSubmitting, setFindSubmitting] = useState(false);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!userId.trim() || !userPw.trim()) {
      setError('아이디와 비밀번호를 모두 입력해 주세요.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const res = await login({ userId: userId.trim(), userPw });
      if (res.success) {
        navigate('/home', { replace: true });
      } else {
        setError(res.message || '아이디 또는 비밀번호가 일치하지 않습니다.');
      }
    } catch (err) {
      setError(extractErrorMessage(err, '로그인 요청 중 오류가 발생했습니다.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleFindPassword = async (e: FormEvent) => {
    e.preventDefault();
    setFindSubmitting(true);
    try {
      const res = await findPasswordApi({
        userId: findId.trim(),
        userName: findName.trim(),
        email: findEmail.trim(),
      });
      alert(res.message || (res.success ? '임시 비밀번호가 발송되었습니다.' : '일치하는 회원 정보가 없습니다.'));
      if (res.success) {
        setPwModalOpen(false);
        setFindId('');
        setFindName('');
        setFindEmail('');
      }
    } catch (err) {
      alert(extractErrorMessage(err, '비밀번호 찾기 요청 중 오류가 발생했습니다.'));
    } finally {
      setFindSubmitting(false);
    }
  };

  return (
    <div className="login-aurora-bg relative flex min-h-screen items-center justify-center p-4">
      {/* 우측 상단 라이트/다크 테마 전환 버튼 */}
      <button
        type="button"
        onClick={toggleTheme}
        title={isDark ? '라이트 모드로 전환' : '다크 모드로 전환'}
        aria-label={isDark ? '라이트 모드로 전환' : '다크 모드로 전환'}
        className="fixed right-6 top-6 flex h-10 items-center gap-1.5 rounded-full border border-slate-200 bg-white/90 px-3.5 text-xs font-semibold text-slate-600 shadow-sm backdrop-blur-md transition-all hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-800/90 dark:text-amber-300 dark:hover:border-amber-400/50"
      >
        {isDark ? (
          <>
            <Sun className="h-4 w-4" />
            <span>라이트</span>
          </>
        ) : (
          <>
            <Moon className="h-4 w-4" />
            <span>다크</span>
          </>
        )}
      </button>

      <div className="w-full max-w-[420px] rounded-3xl border border-slate-200 bg-white p-9 shadow-xl shadow-slate-900/5">
        <div className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-indigo-500 text-white shadow-lg shadow-indigo-500/30">
          <Sparkles className="h-6 w-6" />
        </div>

        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Gamza WorkSpace</h1>
        <p className="mt-1.5 text-sm text-slate-500">감자 코딩국 사내 그룹웨어에 로그인하세요.</p>

        {error && (
          <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-600">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="mt-6 space-y-3.5">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">아이디</label>
            <input
              type="text"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              placeholder="아이디를 입력하세요"
              autoComplete="username"
              className="h-11 w-full rounded-xl border border-slate-300 bg-slate-50/70 px-3.5 text-sm text-slate-900 transition-all focus:border-indigo-500 focus:bg-white focus:ring-3 focus:ring-indigo-500/15 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">비밀번호</label>
            <input
              type="password"
              value={userPw}
              onChange={(e) => setUserPw(e.target.value)}
              placeholder="비밀번호를 입력하세요"
              autoComplete="current-password"
              className="h-11 w-full rounded-xl border border-slate-300 bg-slate-50/70 px-3.5 text-sm text-slate-900 transition-all focus:border-indigo-500 focus:bg-white focus:ring-3 focus:ring-indigo-500/15 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 h-11 w-full rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 text-sm font-bold text-white shadow-md shadow-indigo-500/25 transition-all hover:brightness-105 active:scale-[0.99] disabled:opacity-60"
          >
            {submitting ? '로그인 중...' : '로그인'}
          </button>
        </form>

        <button
          type="button"
          onClick={() => setPwModalOpen(true)}
          className="mt-3 flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
        >
          <KeyRound className="h-3.5 w-3.5" />
          비밀번호 재설정
        </button>

        <div className="mt-6 rounded-xl bg-slate-50 px-3.5 py-2.5 text-[11px] text-slate-500">
          로컬 테스트 계정: <strong className="text-slate-700">admin / admin</strong> ·{' '}
          <strong className="text-slate-700">dev1 / 1234</strong>
        </div>
      </div>

      {/* 우측 하단 비상연락망 플로팅 버튼 */}
      <button
        type="button"
        onClick={() => setContactModalOpen(true)}
        title="비상연락망"
        className="fixed right-6 bottom-6 flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-md transition-all hover:-translate-y-0.5 hover:border-indigo-500 hover:bg-indigo-600 hover:text-white"
      >
        <Phone className="h-4 w-4" />
      </button>

      {/* 비상연락망 모달 */}
      {contactModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-xs overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-bold text-slate-900">비상연락망</h3>
              <button
                type="button"
                onClick={() => setContactModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2 px-5 py-4 text-sm text-slate-600">
              <p><strong className="text-slate-900">인사과</strong> : 02-255-1515</p>
              <p><strong className="text-slate-900">개발팀</strong> : 02-255-1516</p>
              <p><strong className="text-slate-900">행정팀</strong> : 02-255-1517</p>
              <p><strong className="text-slate-900">사장실</strong> : 02-255-1518</p>
            </div>
            <div className="border-t border-slate-100 bg-slate-50 px-5 py-3 text-right">
              <button
                type="button"
                onClick={() => setContactModalOpen(false)}
                className="rounded-lg bg-slate-200/80 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 비밀번호 재설정 모달 */}
      {pwModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h3 className="text-base font-bold text-slate-900">비밀번호 재설정</h3>
              <button
                type="button"
                onClick={() => setPwModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleFindPassword}>
              <div className="space-y-3.5 px-6 py-5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">아이디</label>
                  <input
                    type="text"
                    required
                    value={findId}
                    onChange={(e) => setFindId(e.target.value)}
                    placeholder="아이디를 입력하세요"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:ring-3 focus:ring-indigo-500/15 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">이름</label>
                  <input
                    type="text"
                    required
                    value={findName}
                    onChange={(e) => setFindName(e.target.value)}
                    placeholder="이름을 입력하세요"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:ring-3 focus:ring-indigo-500/15 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">이메일</label>
                  <input
                    type="email"
                    required
                    value={findEmail}
                    onChange={(e) => setFindEmail(e.target.value)}
                    placeholder="등록된 이메일을 입력하세요"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:ring-3 focus:ring-indigo-500/15 focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50 px-6 py-3.5">
                <button
                  type="button"
                  onClick={() => setPwModalOpen(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
                >
                  닫기
                </button>
                <button
                  type="submit"
                  disabled={findSubmitting}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {findSubmitting ? '발송 중...' : '임시 비밀번호 발송'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
