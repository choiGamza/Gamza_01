import { apiClient } from './client';
import type { ApiResponse, NoticeSummary, PersonalTask, User } from '@/types/auth';

export interface LoginPayload {
  userId: string;
  userPw: string;
}

export interface FindPasswordPayload {
  userId: string;
  userName: string;
  email: string;
}

export interface ProfileUpdatePayload {
  userPw: string;
  phonenum: string;
  address: string;
  email: string;
}

/** 현재 로그인 세션 사용자 조회 */
export async function fetchCurrentUser(): Promise<User | null> {
  try {
    const res = await apiClient.get<ApiResponse<User>>('/api/auth/me');
    return res.data?.data ?? null;
  } catch {
    return null;
  }
}

/** 로그인 */
export async function loginApi(payload: LoginPayload): Promise<{ success: boolean; message?: string }> {
  const res = await apiClient.post<{ Success?: string; message?: string }>('/login/loginStart', payload);
  const ok = res.data?.Success === 'true';
  return { success: ok, message: res.data?.message };
}

/** 로그아웃 */
export async function logoutApi(): Promise<void> {
  await apiClient.post('/api/auth/logout');
}

/** 비밀번호 찾기 (임시 비밀번호 발송) */
export async function findPasswordApi(payload: FindPasswordPayload): Promise<{ success: boolean; message?: string }> {
  const res = await apiClient.post<{ Success?: string; message?: string }>('/login/findPassword', payload);
  return {
    success: res.data?.Success === 'true',
    message: res.data?.message,
  };
}

/** 내 프로필 수정 */
export async function updateMyProfileApi(payload: ProfileUpdatePayload): Promise<void> {
  await apiClient.put('/api/members/me', payload);
}

/** 홈 대시보드 최근 공지/게시글 조회 */
export async function fetchRecentCommunity(): Promise<{
  notices: NoticeSummary[];
  boards: NoticeSummary[];
}> {
  const res = await apiClient.get<{ notices?: NoticeSummary[]; boards?: NoticeSummary[] }>('/notice/recent');
  return {
    notices: Array.isArray(res.data?.notices) ? res.data.notices : [],
    boards: Array.isArray(res.data?.boards) ? res.data.boards : [],
  };
}

/** 홈 대시보드 내 업무일지 조회 */
export async function fetchMyTasks(): Promise<PersonalTask[]> {
  const res = await apiClient.get<ApiResponse<PersonalTask[]>>('/api/tasks/me');
  return Array.isArray(res.data?.data) ? res.data.data : [];
}

/** 심슨 스타일 프로필 이미지 경로 반환 */
const KNOWN_AVATARS: Record<string, string> = {
  admin: '/resources/profileimg/admin.jpg',
  dev1: '/resources/profileimg/dev1.jpg',
  dev2: '/resources/profileimg/dev2.jpg',
  plan1: '/resources/profileimg/plan1.jpg',
};

export function getUserAvatarUrl(user?: Pick<User, 'userId' | 'profileimg'> | null): string {
  if (!user?.userId) {
    return '/resources/profileimg/human.png';
  }
  if (user.profileimg && (user.profileimg.startsWith('/') || user.profileimg.startsWith('http'))) {
    return user.profileimg;
  }
  if (user.profileimg === 'true') {
    return `/resources/profileimg/${encodeURIComponent(user.userId)}.jpg`;
  }
  return KNOWN_AVATARS[user.userId] ?? '/resources/profileimg/human.png';
}
