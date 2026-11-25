/** 휴가 결재 상태 */
export type HolidayStatus = '대기' | '승인' | '반려';

/** 백엔드 HolidayVO와 1:1 매칭되는 휴가 신청 내역 타입 */
export interface Holiday {
  id: string;
  name: string;
  department: string;
  position: string;
  holidaytype: string;
  startday: string;
  endday: string;
  content: string;
  result: HolidayStatus | string;
}

/** 휴가 신청 요청 DTO */
export interface HolidayApplyPayload {
  holidaytype: string;
  startday: string;
  endday: string;
  content?: string;
}

/** 대기 중인 내 휴가 취소 요청 DTO */
export interface HolidayCancelPayload {
  holidaytype: string;
  startday?: string;
}

/** 관리자 휴가 상태 변경 요청 DTO */
export interface HolidayStatusUpdatePayload {
  id: string;
  holidaytype: string;
  startday?: string;
  result: HolidayStatus;
}
