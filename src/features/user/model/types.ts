import type { Role } from '@/shared/session/roles'
import type { TenancyType } from '@/shared/session/sessionStore'

/**
 * 계정 상태 (erp-auth UserStatus)
 * - PENDING 대기: 등록 후 첫 비밀번호 변경 전 (비밀번호 초기화는 상태를 바꾸지 않고 변경만 강제)
 * - ACTIVE 활성, SUSPENDED 정지 (로그인 불가)
 */
export type UserStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED'

/** 사용자 (erp-auth UserResponse) */
export type User = {
  id: number
  employeeNumber: string
  name: string
  /** 직급, 없으면 null */
  position: string | null
  role: Role
  tenancyType: TenancyType
  /** 소속 코드, 지점이면 지점 코드 (= 창고 코드) */
  tenancyCode: string
  userStatus: UserStatus
  createdAt: string
  passwordChangedAt: string | null
  lastLoginAt: string | null
  /** 이메일, 등록 전이면 null */
  email: string | null
}

/** 사용자 목록 한 쪽 (Spring Page, 쪽 번호는 number, 0부터) */
export type UserPage = {
  content: User[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

/** 사용자 목록 조회 조건 (GET /api/users, ADMIN 전용) */
export type UserListParams = {
  /** 이름 또는 사번 일부 */
  search?: string
  role?: Role
  tenancyType?: TenancyType
  userStatus?: UserStatus
  /** "열,asc" 또는 "열,desc", 생략하면 가입일 최신순 */
  sort?: string
  /** 0부터 */
  page: number
  size: number
}

/** 사용자 생성, 비밀번호 초기화 응답 (임시 비밀번호는 이 응답에서 한 번만 받음) */
export type UserCredentialResult = {
  id: number
  employeeNumber: string
  name: string
  role: Role
  userStatus: UserStatus
  temporaryPassword: string
}

/**
 * 사용자 등록 요청 (POST /api/users, ADMIN 전용)
 * - 새 계정은 대기(PENDING), 임시 비밀번호는 서버가 만들어 응답에 한 번만 줌
 * - 본사 소속이면 tenancyCode는 HQ, 지점이면 지점 코드 (= 창고 코드)
 */
export type CreateUserInput = {
  employeeNumber: string
  name: string
  role: Role
  tenancyType: TenancyType
  tenancyCode: string
  position?: string
}

/**
 * 사용자 정보 수정 요청 (PATCH /api/users/{id}, ADMIN 전용, 바꿀 항목만 보냄)
 * - 사번은 변경할 수 없음
 * - 소속 변경 시 tenancyType, tenancyCode 함께 보냄
 */
export type UpdateUserInput = Partial<{
  name: string
  position: string
  role: Role
  tenancyType: TenancyType
  tenancyCode: string
}>

/** 소속 선택지 (본사, 활성 지점), 지점은 창고 목록에서 화면이 만들어 넘김 */
export type TenancyOption = {
  /** 본사는 HQ, 지점은 지점 코드 (= 창고 코드) */
  value: string
  label: string
  type: TenancyType
}
