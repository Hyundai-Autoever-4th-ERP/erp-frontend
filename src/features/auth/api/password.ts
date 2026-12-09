import { ApiError } from '@/shared/api/client'
import { useMutation } from '@tanstack/react-query'

/** PATCH /api/users/me/password 요청 (erp-auth PasswordChangeRequest) */
export type ChangePasswordInput = {
  currentPassword: string
  newPassword: string
  confirmNewPassword: string
}

/**
 * 내 비밀번호 변경 (PATCH /api/users/me/password)
 * 지금은 임시로 백엔드와 같은 순서로 검사해서 오류 던짐
 * - 현재 비밀번호는 서버만 확인 가능, 목업은 'wrong1234'를 틀린 비번으로 봄
 * 연동 이슈 발급 시 api.patch<null>('/users/me/password', input) 한 줄로 변경 예정
 */
export async function changePassword(input: ChangePasswordInput) {
  await new Promise((resolve) => setTimeout(resolve, 300))

  if (input.newPassword !== input.confirmNewPassword) {
    throw new ApiError(
      'PASSWORD_CONFIRM_MISMATCH',
      '새 비밀번호와 확인이 일치하지 않습니다.',
      400,
    )
  }
  if (input.currentPassword === 'wrong1234') {
    throw new ApiError(
      'INVALID_PASSWORD',
      '현재 비밀번호가 일치하지 않습니다.',
      400,
    )
  }
  if (input.newPassword === input.currentPassword) {
    throw new ApiError(
      'PASSWORD_SAME_AS_OLD',
      '새 비밀번호는 현재 비밀번호와 달라야 합니다.',
      400,
    )
  }
}

/** 내 비밀번호 변경 - 성공하면 화면에서 로그아웃시킴 */
export function useChangePassword() {
  return useMutation({ mutationFn: changePassword })
}
