/** 백엔드 UserVO와 1:1 매칭되는 사용자 정보 타입 */
export interface User {
  userId: string;
  userName: string;
  department?: string;
  position?: string;
  sex?: string;
  phonenum?: string;
  address?: string;
  email?: string;
  profileimg?: string;
  registernum?: string;
}

/** 백엔드 공통 ApiResponse<T> 래퍼 타입 */
export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

/** 홈 대시보드용 공지/게시글 요약 타입 */
export interface NoticeSummary {
  bid: number;
  title: string;
  name?: string;
  rdate?: string;
  important?: string;
  hit?: number;
}

/** 홈 대시보드용 개인 업무일지 타입 */
export interface PersonalTask {
  seq?: number;
  id?: string;
  task: string;
  rdate?: string;
}
