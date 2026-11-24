import { apiClient } from './client';
import type {
  Notice,
  NoticeDetailResponse,
  NoticeListResponse,
  NoticeReply,
  NoticeSavePayload,
  NoticeSearchParams,
} from '@/types/notice';

/** 게시글 목록 검색 및 페이징 조회 */
export async function fetchNoticeList(params: NoticeSearchParams): Promise<NoticeListResponse> {
  const res = await apiClient.post<NoticeListResponse>('/notice/noticeLoad', {
    searchType: params.searchType ?? 'title',
    keyword: params.keyword ?? '',
    page: params.page ?? 1,
    size: params.size ?? 10,
  });

  return {
    data: Array.isArray(res.data?.data) ? res.data.data : [],
    totalCount: res.data?.totalCount ?? 0,
    page: res.data?.page ?? 1,
    size: res.data?.size ?? 10,
    totalPages: Math.max(res.data?.totalPages ?? 1, 1),
  };
}

/** 게시글 상세 + 댓글 목록 조회 (조회수 자동 증가) */
export async function fetchNoticeDetail(bid: number): Promise<NoticeDetailResponse> {
  const res = await apiClient.get<NoticeDetailResponse>(`/notice/${bid}`);
  return {
    notice: res.data.notice,
    replies: Array.isArray(res.data?.replies) ? res.data.replies : [],
  };
}

/** 게시글 등록 */
export async function createNotice(payload: NoticeSavePayload): Promise<Notice> {
  const res = await apiClient.post<{ Success?: string; data: Notice }>('/notice/create', payload);
  return res.data.data;
}

/** 게시글 수정 */
export async function updateNotice(bid: number, payload: NoticeSavePayload): Promise<void> {
  await apiClient.put(`/notice/${bid}`, payload);
}

/** 게시글 삭제 */
export async function deleteNotice(bid: number): Promise<void> {
  await apiClient.delete(`/notice/${bid}`);
}

/** 댓글 등록 */
export async function createNoticeReply(bid: number, replycontent: string): Promise<NoticeReply> {
  const res = await apiClient.post<{ Success?: string; data: NoticeReply }>(
    `/notice/${bid}/replies`,
    { replycontent },
  );
  return res.data.data;
}

/** 댓글 삭제 */
export async function deleteNoticeReply(
  bid: number,
  replyid: string,
  replycontent: string,
): Promise<void> {
  await apiClient.delete(`/notice/${bid}/replies`, {
    data: { replyid, replycontent },
  });
}
