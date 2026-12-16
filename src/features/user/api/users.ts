import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { api } from '@/shared/api/client'
import type {
  CreateUserInput,
  User,
  UserCredentialResult,
  UserListParams,
  UserPage,
  UserStatus,
} from '../model/types'

/** 사용자 쿼리 키 - 정지, 초기화 뒤 목록을 다시 불러올 때 all로 찾음 */
export const userKeys = {
  all: ['users'] as const,
  list: (params: UserListParams) => ['users', 'list', params] as const,
}

/**
 * 사용자 목록 (GET /api/users, ADMIN 전용)
 * - 검색, 필터, 정렬, 쪽 나누기는 서버가 처리
 */
export function getUsers(params: UserListParams) {
  return api.get<UserPage>('/users', params)
}

/** 사용자 목록 쿼리 - 조건이 바뀌어도 새 결과가 나올 때까지 이전 목록을 보여 줌 */
export function useUsers(params: UserListParams) {
  return useQuery({
    queryKey: userKeys.list(params),
    queryFn: () => getUsers(params),
    placeholderData: keepPreviousData,
  })
}

/** 계정 정지, 정지 해제 (PATCH /api/users/{id}/status) */
export function updateUserStatus({
  id,
  userStatus,
}: {
  id: number
  userStatus: UserStatus
}) {
  return api.patch<User>(`/users/${id}/status`, { userStatus })
}

/** 계정 정지, 정지 해제 - 성공, 실패와 관계없이 목록을 다시 불러옴 */
export function useUpdateUserStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateUserStatus,
    onSettled: () => queryClient.invalidateQueries({ queryKey: userKeys.all }),
  })
}

/**
 * 비밀번호 초기화 (POST /api/users/{id}/password/reset)
 * - 임시 비밀번호를 새로 발급하고 계정은 대기(PENDING)로 바뀜
 * - 임시 비밀번호는 이 응답에서만 받을 수 있음
 */
export function resetUserPassword(id: number) {
  return api.post<UserCredentialResult>(`/users/${id}/password/reset`)
}

/** 비밀번호 초기화 - 성공, 실패와 관계없이 목록을 다시 불러옴 */
export function useResetUserPassword() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: resetUserPassword,
    onSettled: () => queryClient.invalidateQueries({ queryKey: userKeys.all }),
  })
}

/**
 * 사용자 등록 (POST /api/users, ADMIN 전용)
 * - 사번이 이미 있으면 409 DUPLICATE_EMPLOYEE_NUMBER
 * - 임시 비밀번호는 이 응답에서만 받을 수 있음
 */
export function createUser(input: CreateUserInput) {
  return api.post<UserCredentialResult>('/users', input)
}

/** 사용자 등록 - 성공하면 목록을 다시 불러옴 */
export function useCreateUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createUser,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: userKeys.all }),
  })
}
