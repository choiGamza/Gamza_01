import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { getUserAvatarUrl, updateMyProfileApi } from '@/api/auth';
import { extractErrorMessage } from '@/api/client';
import { useAuth } from '@/context/AuthContext';

interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
}

export function ProfileModal({ open, onClose }: ProfileModalProps) {
  const { user, refreshUser } = useAuth();
  const [userPw, setUserPw] = useState('');
  const [phonenum, setPhonenum] = useState(user?.phonenum ?? '');
  const [address, setAddress] = useState(user?.address ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // 모달이 열리거나 로그인 사용자 정보가 갱신될 때마다 최신 개인정보로 폼 동기화
  useEffect(() => {
    if (open && user) {
      setUserPw('');
      setPhonenum(user.phonenum ?? '');
      setAddress(user.address ?? '');
      setEmail(user.email ?? '');
      setError('');
    }
  }, [open, user]);

  if (!open || !user) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (userPw.trim() && userPw.trim().length < 4) {
      setError('새 비밀번호는 4자 이상 입력해 주세요.');
      return;
    }
    setSubmitting(true);
    try {
      await updateMyProfileApi({
        userPw: userPw.trim(),
        phonenum: phonenum.trim(),
        address: address.trim(),
        email: email.trim(),
      });
      await refreshUser();
      setUserPw('');
      alert('회원 정보가 수정되었습니다.');
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err, '회원 정보 수정 중 오류가 발생했습니다.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h3 className="text-base font-bold text-slate-900">내 정보 변경</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="space-y-4 px-6 py-5">
            <div className="flex items-center gap-4 rounded-xl bg-slate-50 p-3.5">
              <img
                src={getUserAvatarUrl(user)}
                alt={user.userName}
                className="h-14 w-14 rounded-full border-2 border-indigo-100 object-cover"
                onError={(e) => {
                  e.currentTarget.src = '/resources/profileimg/human.png';
                }}
              />
              <div className="text-sm">
                <div className="font-bold text-slate-900">
                  {user.userName}{' '}
                  <span className="font-medium text-slate-500">({user.userId})</span>
                </div>
                <div className="mt-0.5 text-xs text-slate-500">
                  {user.department || '-'} · {user.position || '-'}
                </div>
                <div className="mt-1 text-[11px] text-slate-400">
                  프로필 사진은 관리자(회원 관리)만 변경할 수 있습니다.
                </div>
              </div>
            </div>

            {error && (
              <div className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-600">
                {error}
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                새 비밀번호 (변경 시에만 입력, 4자 이상)
              </label>
              <input
                type="password"
                value={userPw}
                onChange={(e) => setUserPw(e.target.value)}
                placeholder="변경할 비밀번호를 입력하세요"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:ring-3 focus:ring-indigo-500/15 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">전화번호</label>
              <input
                type="text"
                value={phonenum}
                onChange={(e) => setPhonenum(e.target.value)}
                placeholder="010-1234-5678"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:ring-3 focus:ring-indigo-500/15 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">주소</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="서울시 강남구..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:ring-3 focus:ring-indigo-500/15 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">이메일</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@gamza.co.kr"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:ring-3 focus:ring-indigo-500/15 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50 px-6 py-3.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
            >
              닫기
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? '저장 중...' : '변경 저장'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
