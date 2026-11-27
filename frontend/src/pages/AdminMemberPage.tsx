import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertTriangle,
  Building2,
  Camera,
  CheckCircle2,
  Mail,
  Pencil,
  Phone,
  RotateCcw,
  Search,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { resetMemberProfileImage, uploadMemberProfileImage } from '@/api/file';
import {
  deleteMember,
  fetchDepartments,
  fetchMembers,
  getMemberAvatarUrl,
  registerMember,
  updateMemberRole,
} from '@/api/organization';
import { extractErrorMessage } from '@/api/client';
import { useAuth } from '@/context/AuthContext';
import type { User } from '@/types/auth';
import type { Department, MemberRegisterPayload } from '@/types/organization';

const POSITION_SUGGESTIONS = ['사원', '주임', '대리', '과장', '차장', '팀장', '부장'];

const INITIAL_REGISTER_FORM: MemberRegisterPayload = {
  userId: '',
  userPw: '',
  userName: '',
  department: '',
  position: '사원',
  sex: '남',
  registernum: '',
  phonenum: '',
  address: '',
  email: '',
};

interface MemberEditFormState {
  userName: string;
  department: string;
  position: string;
  sex: string;
  registernum: string;
  phonenum: string;
  address: string;
  email: string;
  userPw: string;
}

const INITIAL_EDIT_FORM: MemberEditFormState = {
  userName: '',
  department: '',
  position: '',
  sex: '남',
  registernum: '',
  phonenum: '',
  address: '',
  email: '',
  userPw: '',
};

export function AdminMemberPage() {
  const { user: currentUser, refreshUser } = useAuth();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [members, setMembers] = useState<User[]>([]);
  const [selectedDept, setSelectedDept] = useState('');
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // 신규 등록 모달 상태
  const [registerOpen, setRegisterOpen] = useState(false);
  const [registerForm, setRegisterForm] = useState<MemberRegisterPayload>(INITIAL_REGISTER_FORM);
  const [registerError, setRegisterError] = useState<string | null>(null);
  const [registerSubmitting, setRegisterSubmitting] = useState(false);

  // 회원 정보 수정 모달 상태 (부서/직급 + 개인정보 + 비밀번호 초기화)
  const [editTarget, setEditTarget] = useState<User | null>(null);
  const [editForm, setEditForm] = useState<MemberEditFormState>(INITIAL_EDIT_FORM);
  const [editError, setEditError] = useState<string | null>(null);
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  // 삭제 확인 모달 상태
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [deptList, memberList] = await Promise.all([fetchDepartments(), fetchMembers()]);
      setDepartments(deptList);
      setMembers(memberList);
    } catch (err) {
      setBanner({
        type: 'error',
        text: extractErrorMessage(err, '직원 목록을 불러오지 못했습니다.'),
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // 선택 가능한 실제 부서 목록
  const selectableDepartments = useMemo(
    () => departments.filter((d) => d.department && d.department !== '관리자'),
    [departments],
  );

  // 실시간 부서 + 키워드 필터
  const filteredMembers = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return members.filter((m) => {
      if (selectedDept && m.department !== selectedDept) return false;
      if (!q) return true;
      return (
        (m.userName ?? '').toLowerCase().includes(q) ||
        (m.userId ?? '').toLowerCase().includes(q) ||
        (m.department ?? '').toLowerCase().includes(q) ||
        (m.position ?? '').toLowerCase().includes(q) ||
        (m.email ?? '').toLowerCase().includes(q)
      );
    });
  }, [members, selectedDept, keyword]);

  const openRegisterModal = () => {
    setRegisterForm({
      ...INITIAL_REGISTER_FORM,
      department: selectableDepartments[0]?.department ?? '',
    });
    setRegisterError(null);
    setRegisterOpen(true);
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!registerForm.userId.trim()) {
      setRegisterError('아이디를 입력해 주세요.');
      return;
    }
    if (registerForm.userPw.trim().length < 4) {
      setRegisterError('비밀번호는 4자 이상 입력해 주세요.');
      return;
    }
    if (!registerForm.userName.trim()) {
      setRegisterError('이름을 입력해 주세요.');
      return;
    }

    setRegisterSubmitting(true);
    setRegisterError(null);
    try {
      await registerMember({
        ...registerForm,
        userId: registerForm.userId.trim(),
        userPw: registerForm.userPw.trim(),
        userName: registerForm.userName.trim(),
        department: registerForm.department?.trim() || undefined,
        position: registerForm.position?.trim() || undefined,
        phonenum: registerForm.phonenum?.trim() || undefined,
        email: registerForm.email?.trim() || undefined,
        address: registerForm.address?.trim() || undefined,
        registernum: registerForm.registernum?.trim() || undefined,
      });
      const createdName = registerForm.userName.trim();
      setRegisterOpen(false);
      setBanner({ type: 'success', text: `'${createdName}' 직원이 등록되었습니다.` });
      await loadData();
    } catch (err) {
      setRegisterError(extractErrorMessage(err, '신규 회원 등록에 실패했습니다.'));
    } finally {
      setRegisterSubmitting(false);
    }
  };

  const openEditModal = (member: User) => {
    setEditTarget(member);
    setEditForm({
      userName: member.userName || '',
      department: member.department || selectableDepartments[0]?.department || '',
      position: member.position || '',
      sex: member.sex || '남',
      registernum: member.registernum || '',
      phonenum: member.phonenum || '',
      address: member.address || '',
      email: member.email || '',
      userPw: '',
    });
    setEditError(null);
  };

  const handleEditSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    if (!editForm.userName.trim()) {
      setEditError('이름을 입력해 주세요.');
      return;
    }
    if (!editForm.department.trim() || !editForm.position.trim()) {
      setEditError('부서와 직급을 모두 입력해 주세요.');
      return;
    }
    if (editForm.userPw.trim() && editForm.userPw.trim().length < 4) {
      setEditError('새 비밀번호는 4자 이상 입력해 주세요.');
      return;
    }

    setEditSubmitting(true);
    setEditError(null);
    try {
      const updated = await updateMemberRole(editTarget.userId, {
        userName: editForm.userName.trim(),
        department: editForm.department.trim(),
        position: editForm.position.trim(),
        sex: editForm.sex.trim(),
        registernum: editForm.registernum.trim(),
        phonenum: editForm.phonenum.trim(),
        address: editForm.address.trim(),
        email: editForm.email.trim(),
        userPw: editForm.userPw.trim() || undefined,
      });
      const updatedName = updated?.userName || editForm.userName.trim();
      if (currentUser?.userId === editTarget.userId) {
        await refreshUser();
      }
      setEditTarget(null);
      setBanner({
        type: 'success',
        text: `'${updatedName}' 직원의 정보가 수정되었습니다.`,
      });
      await loadData();
    } catch (err) {
      setEditError(extractErrorMessage(err, '직원 정보 수정에 실패했습니다.'));
    } finally {
      setEditSubmitting(false);
    }
  };

  const handleProfileImageChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editTarget) return;

    if (!file.type.startsWith('image/')) {
      setEditError('JPG, PNG, GIF, WEBP 이미지 파일만 업로드할 수 있습니다.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setEditError('프로필 이미지는 최대 5MB까지 업로드할 수 있습니다.');
      return;
    }

    setAvatarBusy(true);
    setEditError(null);
    try {
      const updated = await uploadMemberProfileImage(editTarget.userId, file);
      setEditTarget(updated);
      setMembers((prev) =>
        prev.map((m) => (m.userId === updated.userId ? { ...m, profileimg: updated.profileimg } : m)),
      );
      if (currentUser?.userId === updated.userId) {
        await refreshUser();
      }
      setBanner({
        type: 'success',
        text: `'${updated.userName}' 직원의 프로필 사진이 변경되었습니다.`,
      });
    } catch (err) {
      setEditError(extractErrorMessage(err, '프로필 사진 업로드에 실패했습니다.'));
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleResetProfileImage = async () => {
    if (!editTarget) return;
    setAvatarBusy(true);
    setEditError(null);
    try {
      const updated = await resetMemberProfileImage(editTarget.userId);
      setEditTarget(updated);
      setMembers((prev) =>
        prev.map((m) => (m.userId === updated.userId ? { ...m, profileimg: updated.profileimg } : m)),
      );
      if (currentUser?.userId === updated.userId) {
        await refreshUser();
      }
      setBanner({
        type: 'success',
        text: `'${updated.userName}' 직원의 프로필 사진이 기본 이미지로 복원되었습니다.`,
      });
    } catch (err) {
      setEditError(extractErrorMessage(err, '프로필 사진 초기화에 실패했습니다.'));
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteMember(deleteTarget.userId);
      const removedName = deleteTarget.userName;
      setDeleteTarget(null);
      setBanner({ type: 'success', text: `'${removedName}' 직원이 삭제되었습니다.` });
      await loadData();
    } catch (err) {
      setDeleteTarget(null);
      setBanner({
        type: 'error',
        text: extractErrorMessage(err, '직원 삭제에 실패했습니다.'),
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 헤더 */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-600">
            관리자 전용
          </div>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900">
            회원 등록 / 관리
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            신규 직원을 등록하거나 기존 직원의 프로필 사진·개인정보·부서·직급을 수정하고 퇴사 처리할 수 있습니다.
          </p>
        </div>

        <button
          type="button"
          onClick={openRegisterModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-500/20 transition-colors hover:bg-indigo-700"
        >
          <UserPlus className="h-4 w-4" />
          신규 회원 등록
        </button>
      </div>

      {/* 알림 배너 */}
      {banner && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${
            banner.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}
        >
          <div className="flex items-center gap-2">
            {banner.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
            )}
            <span>{banner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="rounded-lg p-1 opacity-70 hover:opacity-100"
            aria-label="닫기"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* 필터 & 검색 바 */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative">
              <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-8 text-sm font-medium text-slate-700 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 sm:w-44"
              >
                <option value="">전체 부서</option>
                {selectableDepartments.map((d) => (
                  <option key={d.department} value={d.department}>
                    {d.department} ({d.totalnum}명)
                  </option>
                ))}
              </select>
            </div>

            <div className="relative flex-1 sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="이름, 아이디, 직급, 이메일 검색..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-8 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
              {keyword && (
                <button
                  type="button"
                  onClick={() => setKeyword('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <Users className="h-4 w-4 text-indigo-500" />
            검색 결과 <strong className="text-slate-900">{filteredMembers.length}</strong>명 / 전체{' '}
            {members.length}명
          </div>
        </div>
      </section>

      {/* 회원 목록 테이블 */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        {loading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-14 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        ) : filteredMembers.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 text-center">
            <Users className="h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-600">
              조건에 맞는 직원이 없습니다.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">직원</th>
                  <th className="px-6 py-3.5">부서 / 직급</th>
                  <th className="px-6 py-3.5">연락처</th>
                  <th className="px-6 py-3.5 text-right">관리</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMembers.map((member, idx) => {
                  const isSystemAdmin = member.userId === 'admin';
                  return (
                    <tr key={member.userId} className="transition-colors hover:bg-slate-50/80">
                      <td className="px-6 py-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={getMemberAvatarUrl(member, idx)}
                            alt={member.userName}
                            className="h-10 w-10 shrink-0 rounded-full border border-indigo-100 object-cover"
                            onError={(e) => {
                              e.currentTarget.src = '/resources/profileimg/human.png';
                            }}
                          />
                          <div>
                            <div className="flex items-center gap-1.5 font-bold text-slate-900">
                              <span>{member.userName}</span>
                              {isSystemAdmin && (
                                <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                                  ADMIN
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-400">@{member.userId}</div>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                            {member.department || '미배정'}
                          </span>
                          <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                            {member.position || '-'}
                          </span>
                        </div>
                      </td>

                      <td className="px-6 py-3.5 text-xs text-slate-500">
                        <div className="flex items-center gap-1.5">
                          <Mail className="h-3.5 w-3.5 text-slate-400" />
                          <span>{member.email || '-'}</span>
                        </div>
                        <div className="mt-1 flex items-center gap-1.5">
                          <Phone className="h-3.5 w-3.5 text-slate-400" />
                          <span>{member.phonenum || '-'}</span>
                        </div>
                      </td>

                      <td className="px-6 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(member)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            정보 수정
                          </button>
                          <button
                            type="button"
                            disabled={isSystemAdmin}
                            onClick={() => setDeleteTarget(member)}
                            title={
                              isSystemAdmin ? '기본 관리자 계정은 삭제할 수 없습니다.' : '직원 삭제'
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-100 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            삭제
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 1. 신규 회원 등록 모달 */}
      {registerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
          onClick={() => setRegisterOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">신규 회원 등록</h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  필수 정보(*)를 입력하면 새 직원이 즉시 로그인할 수 있습니다.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRegisterOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleRegisterSubmit} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    아이디 <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={registerForm.userId}
                    onChange={(e) =>
                      setRegisterForm((prev) => ({ ...prev, userId: e.target.value }))
                    }
                    placeholder="예: dev3"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    초기 비밀번호 (4자 이상) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="password"
                    required
                    minLength={4}
                    value={registerForm.userPw}
                    onChange={(e) =>
                      setRegisterForm((prev) => ({ ...prev, userPw: e.target.value }))
                    }
                    placeholder="4자 이상 입력"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    이름 <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={registerForm.userName}
                    onChange={(e) =>
                      setRegisterForm((prev) => ({ ...prev, userName: e.target.value }))
                    }
                    placeholder="예: 박지민"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">성별</label>
                  <select
                    value={registerForm.sex || '남'}
                    onChange={(e) => setRegisterForm((prev) => ({ ...prev, sex: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  >
                    <option value="남">남</option>
                    <option value="여">여</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">부서</label>
                  <select
                    value={registerForm.department || ''}
                    onChange={(e) =>
                      setRegisterForm((prev) => ({ ...prev, department: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  >
                    <option value="">부서 선택</option>
                    {selectableDepartments.map((d) => (
                      <option key={d.department} value={d.department}>
                        {d.department}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">직급</label>
                  <input
                    type="text"
                    list="position-suggestions"
                    value={registerForm.position || ''}
                    onChange={(e) =>
                      setRegisterForm((prev) => ({ ...prev, position: e.target.value }))
                    }
                    placeholder="예: 사원, 대리, 팀장"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                  <datalist id="position-suggestions">
                    {POSITION_SUGGESTIONS.map((pos) => (
                      <option key={pos} value={pos} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">이메일</label>
                  <input
                    type="email"
                    value={registerForm.email || ''}
                    onChange={(e) =>
                      setRegisterForm((prev) => ({ ...prev, email: e.target.value }))
                    }
                    placeholder="example@gamza.co.kr"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    전화번호
                  </label>
                  <input
                    type="text"
                    value={registerForm.phonenum || ''}
                    onChange={(e) =>
                      setRegisterForm((prev) => ({ ...prev, phonenum: e.target.value }))
                    }
                    placeholder="010-1234-5678"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    생년월일 / 사번
                  </label>
                  <input
                    type="text"
                    value={registerForm.registernum || ''}
                    onChange={(e) =>
                      setRegisterForm((prev) => ({ ...prev, registernum: e.target.value }))
                    }
                    placeholder="예: 950101-1******"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">주소</label>
                  <input
                    type="text"
                    value={registerForm.address || ''}
                    onChange={(e) =>
                      setRegisterForm((prev) => ({ ...prev, address: e.target.value }))
                    }
                    placeholder="서울시 강남구..."
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                </div>
              </div>

              {registerError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {registerError}
                </div>
              )}

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setRegisterOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  취소
                </button>
                <button
                  type="submit"
                  disabled={registerSubmitting}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {registerSubmitting ? '등록 중...' : '회원 등록'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. 회원 정보 수정 모달 (프로필 사진 + 개인정보 + 부서/직급 + 비밀번호 초기화) */}
      {editTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
          onClick={() => setEditTarget(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <img
                    src={getMemberAvatarUrl(editTarget)}
                    alt={editTarget.userName}
                    className="h-14 w-14 rounded-full border-2 border-indigo-100 object-cover"
                    onError={(e) => {
                      e.currentTarget.src = '/resources/profileimg/human.png';
                    }}
                  />
                  <button
                    type="button"
                    disabled={avatarBusy}
                    onClick={() => avatarInputRef.current?.click()}
                    title="프로필 사진 변경 (관리자 전용)"
                    className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-white shadow-sm ring-2 ring-white transition-colors hover:bg-indigo-700 disabled:opacity-50"
                  >
                    <Camera className="h-3.5 w-3.5" />
                  </button>
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/gif,image/webp"
                    onChange={handleProfileImageChange}
                    className="hidden"
                  />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    {editTarget.userName} 정보 수정
                  </h3>
                  <p className="text-xs text-slate-400">@{editTarget.userId}</p>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={avatarBusy}
                      onClick={() => avatarInputRef.current?.click()}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-600 transition-colors hover:bg-indigo-100 disabled:opacity-50"
                    >
                      <Camera className="h-3 w-3" />
                      {avatarBusy ? '처리 중...' : '사진 변경'}
                    </button>
                    {editTarget.profileimg?.startsWith('/api/files/') && (
                      <button
                        type="button"
                        disabled={avatarBusy}
                        onClick={() => void handleResetProfileImage()}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 transition-colors hover:bg-slate-200 disabled:opacity-50"
                      >
                        <RotateCcw className="h-3 w-3" />
                        기본 복원
                      </button>
                    )}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    이름 <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editForm.userName}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, userName: e.target.value }))
                    }
                    placeholder="이름 입력"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">성별</label>
                  <select
                    value={editForm.sex || '남'}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, sex: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  >
                    <option value="남">남</option>
                    <option value="여">여</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    소속 부서 <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={editForm.department}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, department: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  >
                    {!selectableDepartments.some((d) => d.department === editForm.department) &&
                      editForm.department && (
                        <option value={editForm.department}>{editForm.department}</option>
                      )}
                    {selectableDepartments.map((d) => (
                      <option key={d.department} value={d.department}>
                        {d.department}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    직급 <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    list="edit-position-suggestions"
                    value={editForm.position}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, position: e.target.value }))
                    }
                    placeholder="예: 대리, 과장, 팀장"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                  <datalist id="edit-position-suggestions">
                    {POSITION_SUGGESTIONS.map((pos) => (
                      <option key={pos} value={pos} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">이메일</label>
                  <input
                    type="email"
                    value={editForm.email}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, email: e.target.value }))}
                    placeholder="example@gamza.co.kr"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    전화번호
                  </label>
                  <input
                    type="text"
                    value={editForm.phonenum}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, phonenum: e.target.value }))
                    }
                    placeholder="010-1234-5678"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    생년월일 / 사번
                  </label>
                  <input
                    type="text"
                    value={editForm.registernum}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, registernum: e.target.value }))
                    }
                    placeholder="예: 950101-1******"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">주소</label>
                  <input
                    type="text"
                    value={editForm.address}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, address: e.target.value }))
                    }
                    placeholder="서울시 강남구..."
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    새 비밀번호 초기화 (변경 시에만 입력, 4자 이상)
                  </label>
                  <input
                    type="password"
                    value={editForm.userPw}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, userPw: e.target.value }))}
                    placeholder="비워두면 기존 비밀번호가 유지됩니다"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                </div>
              </div>

              {editError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {editError}
                </div>
              )}

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  취소
                </button>
                <button
                  type="submit"
                  disabled={editSubmitting}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {editSubmitting ? '저장 중...' : '변경 저장'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. 회원 삭제 확인 모달 */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-extrabold text-slate-900">
              &apos;{deleteTarget.userName}&apos; 직원을 삭제할까요?
            </h3>
            <p className="mt-1.5 text-sm text-slate-500">
              계정(@{deleteTarget.userId})이 비활성화되며 조직도와 로그인 목록에서 제외됩니다.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                취소
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {deleting ? '삭제 중...' : '삭제'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
