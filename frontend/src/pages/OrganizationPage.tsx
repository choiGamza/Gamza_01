import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Briefcase,
  Building2,
  Crown,
  Mail,
  MapPin,
  Phone,
  Search,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import {
  fetchDepartments,
  fetchMembers,
  getMemberAvatarUrl,
} from '@/api/organization';
import { extractErrorMessage } from '@/api/client';
import type { User } from '@/types/auth';
import type { Department } from '@/types/organization';

/** 부서별 포인트 컬러 배지 스타일 */
function getDepartmentAccent(department?: string): string {
  switch (department) {
    case '개발팀':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200/80';
    case '기획팀':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200/80';
    case '관리팀':
      return 'bg-amber-50 text-amber-700 border-amber-200/80';
    default:
      return 'bg-sky-50 text-sky-700 border-sky-200/80';
  }
}

export function OrganizationPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedDept = searchParams.get('department') || '';

  const [departments, setDepartments] = useState<Department[]>([]);
  const [members, setMembers] = useState<User[]>([]);
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeMember, setActiveMember] = useState<User | null>(null);

  // 화면 진입 시 전체 부서와 전체 직원 목록을 병렬로 조회 (한 번만 불러와 부서 전환은 즉시 0ms!)
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    Promise.all([fetchDepartments(), fetchMembers()])
      .then(([deptList, memberList]) => {
        if (!active) return;
        // 기존 JSP 조직도와 동일하게 시스템 '관리자' 더미 부서는 제외
        const visibleDepts = deptList.filter((d) => d.department && d.department !== '관리자');
        setDepartments(visibleDepts);
        setMembers(memberList);
      })
      .catch((err) => {
        if (!active) return;
        setError(extractErrorMessage(err, '조직도 정보를 불러오지 못했습니다.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // 선택된 부서 + 검색어로 실시간 필터링 (서버 재요청 없이 즉시 반응!)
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

  const handleSelectDept = (deptName: string) => {
    if (!deptName || deptName === selectedDept) {
      setSearchParams({});
    } else {
      setSearchParams({ department: deptName });
    }
  };

  return (
    <div className="space-y-6">
      {/* 페이지 헤더 */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">회사 조직도</h1>
          <p className="mt-1 text-sm text-slate-500">
            부서를 클릭하면 새로고침 없이 해당 부서 구성원을 바로 확인할 수 있습니다.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 shadow-xs">
            <Building2 className="h-3.5 w-3.5 text-indigo-500" />
            부서 {departments.length}개
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 shadow-xs">
            <Users className="h-3.5 w-3.5 text-emerald-500" />
            전체 임직원 {members.length}명
          </span>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      {/* 1. CEO 대표이사 카드 */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-indigo-50/70 blur-2xl" />
        <div className="relative flex flex-col items-center gap-5 sm:flex-row sm:justify-between">
          <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
            <div className="relative">
              <img
                src="/resources/profileimg/master2.jpg"
                alt="John Smith 대표이사"
                className="h-20 w-20 rounded-full border-4 border-amber-200 object-cover shadow-md"
                onError={(e) => {
                  e.currentTarget.src = '/resources/profileimg/human.png';
                }}
              />
              <span className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-amber-400 text-white shadow-sm">
                <Crown className="h-3.5 w-3.5" />
              </span>
            </div>
            <div>
              <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                  대표이사 · CEO
                </span>
                <span className="text-xs font-medium text-slate-400">감자 코딩국 설립자</span>
              </div>
              <h2 className="mt-1 text-xl font-extrabold text-slate-900">John Smith</h2>
              <p className="mt-0.5 text-sm text-slate-500">
                모든 부서가 유기적으로 협업하는 감자 코딩국 워크스페이스를 이끕니다.
              </p>
            </div>
          </div>

          <div className="hidden h-14 w-px bg-slate-100 md:block" />

          <div className="flex items-center gap-6 text-center">
            <div>
              <div className="text-xs font-semibold text-slate-400">운영 부서</div>
              <div className="mt-0.5 text-2xl font-extrabold text-indigo-600">
                {departments.length}
              </div>
            </div>
            <div className="h-9 w-px bg-slate-100" />
            <div>
              <div className="text-xs font-semibold text-slate-400">총 인원</div>
              <div className="mt-0.5 text-2xl font-extrabold text-slate-800">{members.length}</div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. 부서 선택 트리 카드 */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-700">부서별 보기</h2>
          {selectedDept && (
            <button
              type="button"
              onClick={() => handleSelectDept('')}
              className="text-xs font-semibold text-indigo-600 hover:underline"
            >
              전체 부서 보기
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {/* 전체 보기 카드 */}
          <button
            type="button"
            onClick={() => handleSelectDept('')}
            className={`group flex flex-col items-start rounded-2xl border p-4 text-left transition-all ${
              selectedDept === ''
                ? 'border-indigo-500 bg-indigo-50/70 shadow-sm ring-2 ring-indigo-500/20'
                : 'border-slate-200/80 bg-white hover:border-indigo-300 hover:bg-slate-50/70'
            }`}
          >
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                selectedDept === ''
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-500 group-hover:bg-indigo-100 group-hover:text-indigo-600'
              }`}
            >
              <Users className="h-4 w-4" />
            </div>
            <div className="mt-3 text-sm font-bold text-slate-900">전체 구성원</div>
            <div className="mt-0.5 text-xs font-medium text-slate-500">{members.length}명 소속</div>
          </button>

          {/* 각 부서 카드 */}
          {departments.map((dept) => {
            const isSelected = selectedDept === dept.department;
            const deptCount = members.filter((m) => m.department === dept.department).length;
            const displayCount = deptCount || dept.totalnum || 0;

            return (
              <button
                key={dept.department}
                type="button"
                onClick={() => handleSelectDept(dept.department)}
                className={`group flex flex-col items-start rounded-2xl border p-4 text-left transition-all ${
                  isSelected
                    ? 'border-indigo-500 bg-indigo-50/70 shadow-sm ring-2 ring-indigo-500/20'
                    : 'border-slate-200/80 bg-white hover:border-indigo-300 hover:bg-slate-50/70'
                }`}
              >
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                    isSelected
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-500 group-hover:bg-indigo-100 group-hover:text-indigo-600'
                  }`}
                >
                  <Building2 className="h-4 w-4" />
                </div>
                <div className="mt-3 w-full truncate text-sm font-bold text-slate-900">
                  {dept.department}
                </div>
                <div className="mt-0.5 text-xs font-medium text-slate-500">
                  {displayCount}명 소속
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. 구성원 목록 (심슨 아바타 카드 그리드) */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-bold text-slate-900">
              {selectedDept ? `${selectedDept} 구성원` : '전체 구성원'}
            </h2>
            <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-600">
              {filteredMembers.length}명
            </span>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="이름, 직급, 아이디, 이메일 검색..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-8 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
            {keyword && (
              <button
                type="button"
                onClick={() => setKeyword('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-600"
                aria-label="검색어 지우기"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-36 animate-pulse rounded-2xl border border-slate-100 bg-slate-50"
              />
            ))}
          </div>
        ) : filteredMembers.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 py-14 text-center">
            <Users className="h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-600">
              조건에 해당하는 구성원이 없습니다.
            </p>
            <p className="mt-1 text-xs text-slate-400">
              다른 부서를 선택하거나 검색어를 초기화해 보세요.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredMembers.map((member, idx) => (
              <button
                key={member.userId}
                type="button"
                onClick={() => setActiveMember(member)}
                className="group flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 text-left transition-all hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md hover:shadow-indigo-500/5"
              >
                <div className="flex items-center gap-4">
                  <img
                    src={getMemberAvatarUrl(member, idx)}
                    alt={`${member.userName} 프로필`}
                    className="h-16 w-16 shrink-0 rounded-full border-2 border-indigo-100 object-cover shadow-xs transition-transform group-hover:scale-105"
                    onError={(e) => {
                      e.currentTarget.src = '/resources/profileimg/human.png';
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="truncate text-base font-bold text-slate-900">
                        {member.userName}
                      </span>
                      {member.position && (
                        <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                          {member.position}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${getDepartmentAccent(
                          member.department,
                        )}`}
                      >
                        {member.department || '미배정'}
                      </span>
                      <span className="text-xs text-slate-400">@{member.userId}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <div className="flex items-center gap-2 truncate">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span className="truncate">{member.email || '이메일 미등록'}</span>
                  </div>
                  <div className="flex items-center gap-2 truncate">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span className="truncate">{member.phonenum || '연락처 미등록'}</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* 구성원 상세 모달 */}
      {activeMember && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
          onClick={() => setActiveMember(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 컴팩트한 상단 헤더 바 */}
            <div className="flex items-center justify-between bg-gradient-to-r from-indigo-600 to-indigo-500 px-6 py-4 text-white">
              <span className="text-sm font-bold tracking-tight">구성원 프로필</span>
              <button
                type="button"
                onClick={() => setActiveMember(null)}
                className="rounded-lg p-1 text-white/80 transition-colors hover:bg-white/15 hover:text-white"
                aria-label="닫기"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6">
              {/* 프로필 사진 + 이름 + 부서/직급 배지 (겹침 없이 깔끔하게 배치) */}
              <div className="flex items-center gap-4">
                <img
                  src={getMemberAvatarUrl(activeMember)}
                  alt={activeMember.userName}
                  className="h-20 w-20 shrink-0 rounded-full border-2 border-indigo-100 bg-white object-cover shadow-sm"
                  onError={(e) => {
                    e.currentTarget.src = '/resources/profileimg/human.png';
                  }}
                />
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-xl font-extrabold text-slate-900">
                    {activeMember.userName}
                  </h3>
                  <p className="text-xs font-medium text-slate-400">@{activeMember.userId}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getDepartmentAccent(
                        activeMember.department,
                      )}`}
                    >
                      {activeMember.department || '미배정'}
                    </span>
                    {activeMember.position && (
                      <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                        {activeMember.position}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <dl className="mt-5 space-y-3 rounded-xl border border-slate-100 bg-slate-50/70 p-4 text-sm">
                <div className="flex items-center gap-3">
                  <UserIcon className="h-4 w-4 shrink-0 text-slate-400" />
                  <dt className="w-16 shrink-0 text-xs font-semibold text-slate-400">아이디</dt>
                  <dd className="font-medium text-slate-800">{activeMember.userId}</dd>
                </div>
                <div className="flex items-center gap-3">
                  <Briefcase className="h-4 w-4 shrink-0 text-slate-400" />
                  <dt className="w-16 shrink-0 text-xs font-semibold text-slate-400">소속/직급</dt>
                  <dd className="font-medium text-slate-800">
                    {activeMember.department || '미배정'} / {activeMember.position || '-'}
                  </dd>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4 shrink-0 text-slate-400" />
                  <dt className="w-16 shrink-0 text-xs font-semibold text-slate-400">이메일</dt>
                  <dd className="truncate font-medium text-slate-800">
                    {activeMember.email || '-'}
                  </dd>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="h-4 w-4 shrink-0 text-slate-400" />
                  <dt className="w-16 shrink-0 text-xs font-semibold text-slate-400">전화번호</dt>
                  <dd className="font-medium text-slate-800">{activeMember.phonenum || '-'}</dd>
                </div>
                <div className="flex items-center gap-3">
                  <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
                  <dt className="w-16 shrink-0 text-xs font-semibold text-slate-400">주소</dt>
                  <dd className="truncate font-medium text-slate-800">
                    {activeMember.address || '-'}
                  </dd>
                </div>
              </dl>

              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveMember(null)}
                  className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
                >
                  닫기
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
