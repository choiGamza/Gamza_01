import { apiClient } from './client';
import type {
  PersonalTaskItem,
  ProjectCreatePayload,
  ProjectDetailResponse,
  ProjectSummary,
} from '@/types/task';

/* ==================== 개인 업무일지 ==================== */

/** 내 개인 업무 목록 조회 */
export async function fetchPersonalTasks(): Promise<PersonalTaskItem[]> {
  const res = await apiClient.get<{ data?: PersonalTaskItem[] }>('/api/tasks/me');
  return Array.isArray(res.data?.data) ? res.data.data : [];
}

/** 개인 업무 등록 */
export async function createPersonalTask(task: string): Promise<PersonalTaskItem> {
  const res = await apiClient.post<{ Success?: string; data: PersonalTaskItem }>('/api/tasks', {
    task: task.trim(),
  });
  return res.data.data;
}

/** 개인 업무 수정 */
export async function updatePersonalTask(bid: number, task: string): Promise<void> {
  await apiClient.put(`/api/tasks/${bid}`, { task: task.trim() });
}

/** 개인 업무 삭제 */
export async function deletePersonalTask(bid: number): Promise<void> {
  await apiClient.delete(`/api/tasks/${bid}`);
}

/* ==================== 팀 프로젝트 ==================== */

/** 내 참여 팀 프로젝트 목록 조회 */
export async function fetchMyProjects(): Promise<ProjectSummary[]> {
  const res = await apiClient.get<{ data?: ProjectSummary[] }>('/api/projects/me');
  return Array.isArray(res.data?.data) ? res.data.data : [];
}

/** 팀 프로젝트 상세 조회 (업무 분류 / 세부 업무 / 첨부파일) */
export async function fetchProjectDetail(number: number): Promise<ProjectDetailResponse> {
  const res = await apiClient.get<ProjectDetailResponse>(`/api/projects/${number}`);
  return {
    number: res.data?.number ?? number,
    tasks: Array.isArray(res.data?.tasks) ? res.data.tasks : [],
    details: Array.isArray(res.data?.details) ? res.data.details : [],
    files: Array.isArray(res.data?.files) ? res.data.files : [],
  };
}

/** 팀 프로젝트 생성 */
export async function createProject(payload: ProjectCreatePayload): Promise<number> {
  const res = await apiClient.post<{ Success?: string; number: number }>('/api/projects', payload);
  return res.data.number;
}

/** 프로젝트 업무 분류 추가 */
export async function addProjectTaskCategory(number: number, task: string): Promise<void> {
  await apiClient.post(`/api/projects/${number}/tasks`, { task: task.trim() });
}

/** 프로젝트 세부 업무 추가 */
export async function addProjectTaskDetail(
  number: number,
  task: string,
  taskdetail: string,
): Promise<void> {
  await apiClient.post(`/api/projects/${number}/details`, {
    task: task.trim(),
    taskdetail: taskdetail.trim(),
  });
}

/** 프로젝트 세부 업무 진행 상태 토글 (complete <-> process) */
export async function updateProjectDetailProgress(
  number: number,
  task: string,
  taskdetail: string,
  progress: 'complete' | 'process',
): Promise<number> {
  const res = await apiClient.put<{ Success?: string; progress: number }>(
    `/api/projects/${number}/details/progress`,
    { task, taskdetail, progress },
  );
  return res.data?.progress ?? 0;
}

/** 팀 프로젝트 삭제 */
export async function deleteProject(number: number): Promise<void> {
  await apiClient.delete(`/api/projects/${number}`);
}
