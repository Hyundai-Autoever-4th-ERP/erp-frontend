import { useQuery } from '@tanstack/react-query'
import { api } from '@/shared/api/client'
import type { Role } from '@/shared/session/roles'
import type { TenancyType } from '@/shared/session/sessionStore'

/** 내 정보 (GET /api/users/me, erp-auth UserResponse) */
export type MyProfile = {
  id: number
  employeeNumber: string
  name: string
  /** 직급, 없으면 null */
  position: string | null
  role: Role
  tenancyType: TenancyType
  tenancyCode: string
  userStatus: 'PENDING' | 'ACTIVE' | 'SUSPENDED'
  /** 등록일 */
  createdAt: string
  /** 바꾼 적 없으면 null */
  passwordChangedAt: string | null
  lastLoginAt: string | null
  email: string | null
}

/** 내 정보 쿼리 키 (users로 시작해서 사용자 목록을 새로 고칠 때 함께 새로 고침) */
export const meKeys = {
  me: ['users', 'me'] as const,
}

/** 내 정보 조회 (GET /api/users/me, 모든 역할) */
export function getMe() {
  return api.get<MyProfile>('/users/me')
}

export function useMe() {
  return useQuery({ queryKey: meKeys.me, queryFn: getMe })
}
