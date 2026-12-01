import { Navigate, Outlet } from 'react-router'
import { useSessionStore } from '@/shared/session/sessionStore'

/** 로그인하지 않았으면 로그인 화면으로 이동 */
export function RequireAuth() {
  const user = useSessionStore((state) => state.user)
  if (!user) return <Navigate to="/login" replace />
  return <Outlet />
}
