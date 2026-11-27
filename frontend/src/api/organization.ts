import { apiClient } from './client';
import type { User } from '@/types/auth';
import type {
  Department,
  MemberRegisterPayload,
  MemberRoleUpdatePayload,
} from '@/types/organization';

/** 전체 부서 목록 조회 (소속 인원 수 포함) */
export async function fetchDepartments(): Promise<Department[]> {
  const res = await apiClient.get<{ data?: Department[] }>('/api/departments');
  return Array.isArray(res.data?.data) ? res.data.data : [];
}

/** 부서 생성 (관리자 전용) */
export async function createDepartment(department: string): Promise<void> {
  await apiClient.post('/api/admin/departments', { department: department.trim() });
}

/** 빈 부서 삭제 (관리자 전용) */
export async function deleteDepartment(department: string): Promise<void> {
  await apiClient.delete(`/api/admin/departments/${encodeURIComponent(department)}`);
}

/** 직원 목록 조회 (부서명 전달 시 해당 부서 직원만 필터링) */
export async function fetchMembers(department?: string): Promise<User[]> {
  const res = await apiClient.get<{ data?: User[] }>('/api/members', {
    params: department ? { department } : undefined,
  });
  return Array.isArray(res.data?.data) ? res.data.data : [];
}

/** 특정 직원 상세 조회 */
export async function fetchMember(userId: string): Promise<User | null> {
  const res = await apiClient.get<{ data?: User }>(`/api/members/${encodeURIComponent(userId)}`);
  return res.data?.data ?? null;
}

/** 신규 직원 등록 (관리자 전용) */
export async function registerMember(payload: MemberRegisterPayload): Promise<void> {
  await apiClient.post('/api/admin/members', payload);
}

/** 직원 정보 수정 (부서/직급 + 개인정보, 관리자 전용) */
export async function updateMemberRole(
  userId: string,
  payload: MemberRoleUpdatePayload,
): Promise<User | null> {
  const res = await apiClient.put<{ data?: User }>(
    `/api/admin/members/${encodeURIComponent(userId)}`,
    payload,
  );
  return res.data?.data ?? null;
}

/** 직원 삭제/비활성화 (관리자 전용) */
export async function deleteMember(userId: string): Promise<void> {
  await apiClient.delete(`/api/admin/members/${encodeURIComponent(userId)}`);
}

/** 심슨 스타일 프로필 아바타 매핑 (신규 등록 직원도 귀여운 심슨 아바타 자동 배정) */
const KNOWN_SIMPSON_AVATARS: Record<string, string> = {
  admin: '/resources/profileimg/admin.jpg',
  dev1: '/resources/profileimg/dev1.jpg',
  dev2: '/resources/profileimg/dev2.jpg',
  plan1: '/resources/profileimg/plan1.jpg',
};

const FALLBACK_SIMPSON_POOL = [
  '/resources/profileimg/dev1.jpg',
  '/resources/profileimg/dev2.jpg',
  '/resources/profileimg/plan1.jpg',
  '/resources/profileimg/admin.jpg',
  '/resources/profileimg/human.png',
];

export function getMemberAvatarUrl(
  member?: Pick<User, 'userId' | 'profileimg'> | null,
  fallbackIndex = 0,
): string {
  if (!member?.userId) {
    return '/resources/profileimg/human.png';
  }
  if (
    member.profileimg &&
    (member.profileimg.startsWith('/') || member.profileimg.startsWith('http'))
  ) {
    return member.profileimg;
  }
  const known = KNOWN_SIMPSON_AVATARS[member.userId];
  if (known) {
    return known;
  }
  if (member.profileimg === 'true') {
    return `/resources/profileimg/${encodeURIComponent(member.userId)}.jpg`;
  }
  // 사용자 ID 해시 기반으로 항상 동일한 심슨 캐릭터를 배정
  let hash = fallbackIndex;
  for (let i = 0; i < member.userId.length; i++) {
    hash = (hash * 31 + member.userId.charCodeAt(i)) % 10000;
  }
  return FALLBACK_SIMPSON_POOL[Math.abs(hash) % FALLBACK_SIMPSON_POOL.length];
}
