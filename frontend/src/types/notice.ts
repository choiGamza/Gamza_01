/** 백엔드 NoticeVO와 1:1 매칭되는 게시글 타입 */
export interface Notice {
  bid: number;
  name: string;
  title: string;
  content: string;
  rdate: string;
  hit: number;
  important: string; // 'true' | 'false'
}

/** 백엔드 NoticeReplyVO와 1:1 매칭되는 댓글 타입 */
export interface NoticeReply {
  bid: number;
  replyid: string;
  replycontent: string;
}

/** 게시글 목록 페이징 응답 */
export interface NoticeListResponse {
  data: Notice[];
  totalCount: number;
  page: number;
  size: number;
  totalPages: number;
}

/** 게시글 상세 + 댓글 목록 응답 */
export interface NoticeDetailResponse {
  notice: Notice;
  replies: NoticeReply[];
}

/** 게시글 검색/페이징 요청 파라미터 */
export interface NoticeSearchParams {
  searchType?: 'title' | 'name';
  keyword?: string;
  page?: number;
  size?: number;
}

/** 게시글 등록/수정 요청 DTO */
export interface NoticeSavePayload {
  title: string;
  content: string;
  important?: 'true' | 'false';
}
