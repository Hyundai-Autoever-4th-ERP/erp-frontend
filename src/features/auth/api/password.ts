import { api } from '@/shared/api/client'
import { useMutation } from '@tanstack/react-query'

/** PATCH /api/users/me/password 요청 (erp-auth PasswordChangeRequest) */
export type ChangePasswordInput = {
  currentPassword: string
  newPassword: string
  confirmNewPassword: string
}

/**
 * 내 비밀번호 변경 (PATCH /api/users/me/password, 응답 데이터 X)
 * - 현재 비밀번호가 틀리면 400 INVALID_PASSWORD
 * - 새 비밀번호와 확인이 다르면 400 PASSWORD_CONFIRM_MISMATCH
 * - 새 비밀번호가 현재와 같으면 400 PASSWORD_SAME_AS_OLD
 * - 정지된 계정이면 403 ACCOUNT_SUSPENDED
 */
export async function changePassword(input: ChangePasswordInput) {
  return api.patch<null>('/users/me/password', input)
}

/** 내 비밀번호 변경 - 성공하면 화면에서 로그아웃시킴 */
export function useChangePassword() {
  return useMutation({ mutationFn: changePassword })
}
