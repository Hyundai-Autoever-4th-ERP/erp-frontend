import { Outlet, useLocation } from 'react-router'
import { ForbiddenPage } from '@/pages/system/ForbiddenPage'
import { ROLE_HOME } from '@/shared/session/roles'
import { useSessionStore } from '@/shared/session/sessionStore'
import { canAccess } from '@/app/access'
import { findMenuLabel } from '../layout/menu'

/**
 * 역할에 맞지 않는 화면일 경우 -> 권한 없음 화면 (ST-05)
 * 주소 그대로 두고 레이아웃 내에 보여줌, 사이드바로 다른 화면 이동 가능
 * 프론트 가드는 UX, 실제 차단은 백엔드 403
 */

// 통과하면 Outlet 아니면 권한 없음 화면
export function RequireRole() {
  const user = useSessionStore((state) => state.user)
  const { pathname } = useLocation()

  // RequireAuth 안쪽이라 실제로는 항상 있다. TypeScript에게 알려주는 부분
  if (!user) return null
  if (canAccess(user.role, pathname)) return <Outlet />

  const home = ROLE_HOME[user.role]
  return (
    <ForbiddenPage
      pageName={findMenuLabel(pathname)}
      homePath={home}
      homeLabel={findMenuLabel(home)}
    />
  )
}
