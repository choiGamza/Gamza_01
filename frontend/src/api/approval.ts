import { apiClient } from './client';
import type { ApiResponse } from '@/types/auth';
import type {
  ApprovalBox,
  ApprovalCreatePayload,
  ApprovalDocType,
  ApprovalDocument,
  ApprovalListResponse,
} from '@/types/approval';

export async function fetchApprovals(params: {
  box: ApprovalBox;
  docType?: ApprovalDocType | '';
  keyword?: string;
}): Promise<ApprovalListResponse> {
  const res = await apiClient.get<ApiResponse<ApprovalListResponse>>('/api/approvals', {
    params: {
      box: params.box,
      docType: params.docType || undefined,
      keyword: params.keyword?.trim() || undefined,
    },
  });
  return (
    res.data?.data ?? {
      items: [],
      counts: { inbox: 0, sent: 0, referenced: 0, completed: 0, all: 0 },
    }
  );
}

export async function fetchApprovalDetail(id: number): Promise<ApprovalDocument> {
  const res = await apiClient.get<ApiResponse<ApprovalDocument>>(`/api/approvals/${id}`);
  if (!res.data?.data) {
    throw new Error('결재 문서 정보를 불러오지 못했습니다.');
  }
  return res.data.data;
}

export async function createApproval(payload: ApprovalCreatePayload): Promise<ApprovalDocument> {
  const res = await apiClient.post<ApiResponse<ApprovalDocument>>('/api/approvals', payload);
  if (!res.data?.data) {
    throw new Error('결재 상신 응답이 올바르지 않습니다.');
  }
  return res.data.data;
}

export async function approveDocument(id: number, comment: string): Promise<ApprovalDocument> {
  const res = await apiClient.post<ApiResponse<ApprovalDocument>>(`/api/approvals/${id}/approve`, {
    comment,
  });
  if (!res.data?.data) {
    throw new Error('결재 승인 응답이 올바르지 않습니다.');
  }
  return res.data.data;
}

export async function rejectDocument(id: number, comment: string): Promise<ApprovalDocument> {
  const res = await apiClient.post<ApiResponse<ApprovalDocument>>(`/api/approvals/${id}/reject`, {
    comment,
  });
  if (!res.data?.data) {
    throw new Error('결재 반려 응답이 올바르지 않습니다.');
  }
  return res.data.data;
}

export async function cancelApproval(id: number): Promise<ApprovalDocument> {
  const res = await apiClient.post<ApiResponse<ApprovalDocument>>(`/api/approvals/${id}/cancel`);
  if (!res.data?.data) {
    throw new Error('기안 회수 응답이 올바르지 않습니다.');
  }
  return res.data.data;
}

export async function deleteApproval(id: number): Promise<void> {
  await apiClient.delete(`/api/approvals/${id}`);
}
