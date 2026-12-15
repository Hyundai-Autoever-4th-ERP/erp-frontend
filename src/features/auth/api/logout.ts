import { useNavigate } from 'react-router'
import { api } from '@/shared/api/client'
import { useSessionStore } from '@/shared/session/sessionStore'

/**
 * 로그아웃 (POST /api/auth/logout, 본문 X) - 서버가 refreshToken을 폐기함
import { useNavigate } from 'react-router'
import { api } from '@/shared/api/client'
import { useSessionStore } from '@/shared/session/sessionStore'

/**
 * 로그아웃 (POST /api/auth/logout, 본문 X) - 서버가 refreshToken을 폐기함
 * - 서버는 유효한 액세스 토큰이 있어야 처리함, 만료됐으면 client가 재발급 뒤 다시 보냄
 */
export function requestLogout() {
  return api.post<null>('/auth/logout')
}

/**
 * 로그아웃하고 로그인 화면으로
 * - 서버 요청이 실패해도 (재발급까지 안 되는 등) 화면 로그아웃은 진행
 */
export function useSignOut() {
  const navigate = useNavigate()
  const logout = useSessionStore((state) => state.logout)

  return async () => {
    try {
      await requestLogout()
    } catch {
      // 이미 refreshToken도 쓸 수 없는 상태라 화면 세션만 지워도 됨
    }
    logout()
    navigate('/login', { replace: true })
  }
}
