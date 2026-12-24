import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/shared/api/client'
import type { Role } from '@/shared/session/roles'
import {
  useSessionStore,
  type TenancyType,
} from '@/shared/session/sessionStore'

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

/** PATCH /api/users/me 요청 (erp-auth MyInfoUpdateRequest, 지금은 이메일만 바꿀 수 있음) */
export type UpdateMeInput = {
  email: string
}

/**
 * 내 정보 수정 (PATCH /api/users/me, 응답은 바뀐 내 정보)
 * - 이메일 형식이 틀리거나 40자를 넘으면 400 INVALID_INPUT
 * - 이메일 중복은 검사하지 않음 (로그인에 쓰지 않는 연락처)
 */
export function updateMe(input: UpdateMeInput) {
  return api.patch<MyProfile>('/users/me', input)
}

/** 내 정보 수정 - 성공하면 내 정보를 응답으로 바꾸고 로그인 정보의 이메일도 맞춤 */
export function useUpdateMe() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateMe,
    onSuccess: (profile) => {
      queryClient.setQueryData(meKeys.me, profile)
      useSessionStore.getState().setEmail(profile.email)
      // 관리자의 사용자 목록과 상세도 users로 시작해서 함께 새로 고침
      void queryClient.invalidateQueries({ queryKey: ['users'] })
    },
  })
}
