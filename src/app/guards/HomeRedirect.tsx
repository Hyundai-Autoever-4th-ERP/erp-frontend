import { Navigate } from 'react-router'
import { ROLE_HOME } from '@/shared/session/roles'
import { useSessionStore } from '@/shared/session/sessionStore'

/** /로 들어오면 역할별 첫 화면으로 이동 처리 */
export function HomeRedirect() {
  const role = useSessionStore((state) => state.user?.role)
  return <Navigate to={role ? ROLE_HOME[role] : '/login'} replace />
}
