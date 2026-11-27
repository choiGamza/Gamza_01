import { apiClient } from './client';
import type { User } from '@/types/auth';
import type { FileTargetType, UploadedFileItem } from '@/types/file';

export async function fetchFiles(
  targetType: FileTargetType,
  targetId: string | number,
): Promise<UploadedFileItem[]> {
  const res = await apiClient.get<{ data: UploadedFileItem[] }>('/api/files', {
    params: { targetType, targetId: String(targetId) },
  });
  return Array.isArray(res.data?.data) ? res.data.data : [];
}

export async function uploadNoticeFiles(
  bid: number,
  files: File[],
): Promise<UploadedFileItem[]> {
  const formData = new FormData();
  files.forEach((file) => formData.append('files', file));
  const res = await apiClient.post<{ data: UploadedFileItem[] }>(
    `/api/files/notice/${bid}`,
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  );
  return Array.isArray(res.data?.data) ? res.data.data : [];
}

export async function uploadProjectFiles(
  projectNumber: number,
  files: File[],
): Promise<UploadedFileItem[]> {
  const formData = new FormData();
  files.forEach((file) => formData.append('files', file));
  const res = await apiClient.post<{ data: UploadedFileItem[] }>(
    `/api/files/project/${projectNumber}`,
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  );
  return Array.isArray(res.data?.data) ? res.data.data : [];
}

export async function uploadApprovalFiles(
  documentId: number,
  files: File[],
): Promise<UploadedFileItem[]> {
  const formData = new FormData();
  files.forEach((file) => formData.append('files', file));
  const res = await apiClient.post<{ data: UploadedFileItem[] }>(
    `/api/files/approval/${documentId}`,
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  );
  return Array.isArray(res.data?.data) ? res.data.data : [];
}

/** 사원 프로필 사진 업로드 (관리자 전용) */
export async function uploadMemberProfileImage(userId: string, file: File): Promise<User> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await apiClient.post<{ data: User }>(
    `/api/admin/members/${encodeURIComponent(userId)}/profile-image`,
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  );
  return res.data.data;
}

/** 사원 프로필 사진 기본 이미지로 복원 (관리자 전용) */
export async function resetMemberProfileImage(userId: string): Promise<User> {
  const res = await apiClient.delete<{ data: User }>(
    `/api/admin/members/${encodeURIComponent(userId)}/profile-image`,
  );
  return res.data.data;
}

export async function deleteUploadedFile(fileId: number): Promise<void> {
  await apiClient.delete(`/api/files/${fileId}`);
}
