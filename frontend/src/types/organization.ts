/** 백엔드 DepartmentVO와 1:1 매칭되는 부서 정보 타입 */
export interface Department {
  department: string;
  totalnum: number;
}

/** 신규 회원 등록 요청 DTO (백엔드 MemberRegisterRequest와 매칭) */
export interface MemberRegisterPayload {
  userId: string;
  userPw: string;
  userName: string;
  department?: string;
  position?: string;
  sex?: string;
  registernum?: string;
  phonenum?: string;
  address?: string;
  email?: string;
}

/** 회원 정보 수정 요청 DTO (백엔드 MemberRoleUpdateRequest와 매칭) */
export interface MemberRoleUpdatePayload {
  department: string;
  position: string;
  userName?: string;
  sex?: string;
  registernum?: string;
  phonenum?: string;
  address?: string;
  email?: string;
  userPw?: string;
}
