import { api } from '@/shared/api/client'
import type { Role } from '@/shared/session/roles'
import type { SessionUser, TenancyType } from '@/shared/session/sessionStore'

/** POST /api/auth/login 응답 (erp-auth LoginResponse) */
type LoginResponse = {
  accessToken: string
  name: string
  role: Role
  email: string | null
  employeeNumber: string
  tenancyType: TenancyType
  tenancyCode: string
  passwordChangeRequired: boolean
}

export type LoginResult = {
  user: SessionUser
  accessToken: string
}

/**
 * 사번과 비밀번호로 로그인한다
 * - 실패 시 ApiError를 던짐 (INVALID_CREDENTIALS: 사번/비밀번호 오류, ACCOUNT_SUSPENDED: 정지 계정)
 * - refreshToken은 응답 본문에 없고 서버가 HttpOnly 쿠키로 넣어 줌 (스크립트로 읽을 수 없음)
 */
export async function requestLogin(
  employeeNo: string,
  password: string,
): Promise<LoginResult> {
  const data = await api.post<LoginResponse>('/auth/login', {
    employeeNumber: employeeNo.trim(),
    password,
  })
  return {
    user: {
      employeeNo: data.employeeNumber,
      name: data.name,
      role: data.role,
      email: data.email,
      tenancyType: data.tenancyType,
      tenancyCode: data.tenancyCode,
      passwordChangeRequired: data.passwordChangeRequired,
    },
    accessToken: data.accessToken,
  }
}
