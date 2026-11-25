/** 스티커 메모 파스텔 색상 테마 */
export type StickyColor = 'yellow' | 'green' | 'blue' | 'pink' | 'purple' | 'white';

/** 백엔드 TaskVO와 1:1 매칭되는 개인 업무일지(스티커 메모) 타입 */
export interface PersonalTaskItem {
  bid: number;
  id: string;
  task: string;
  rdate: string;
  color: StickyColor;
  posX: number;
  posY: number;
  width: number;
  height: number;
  zIndex: number;
}

/** 스티커 메모 생성 요청 DTO */
export interface PersonalTaskCreatePayload {
  task: string;
  color?: StickyColor;
  posX?: number;
  posY?: number;
  width?: number;
  height?: number;
  zIndex?: number;
}

/** 스티커 메모 부분 수정 요청 DTO */
export interface PersonalTaskUpdatePayload {
  task?: string;
  color?: StickyColor;
  posX?: number;
  posY?: number;
  width?: number;
  height?: number;
  zIndex?: number;
}

/** 백엔드 ProjectVO와 1:1 매칭되는 팀 프로젝트 요약 타입 */
export interface ProjectSummary {
  number: number;
  title: string;
  id: string;
  date: string;
  progress: number;
  sucess: number;
  totalprogress: number;
  important: number;
}

/** 백엔드 ProjectTaskDetailVO와 1:1 매칭되는 프로젝트 세부 업무 타입 */
export interface ProjectTaskDetail {
  number: number;
  task: string;
  taskdetail: string;
  progress: 'complete' | 'process' | string;
}

/** 팀 프로젝트 상세 조회 응답 */
export interface ProjectDetailResponse {
  number: number;
  tasks: string[];
  details: ProjectTaskDetail[];
  files: string[];
}

/** 팀 프로젝트 생성 요청 */
export interface ProjectCreatePayload {
  title: string;
  members: string[];
}
