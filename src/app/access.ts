import { matchRoutes } from 'react-router'
import { ROLES, type Role } from '@/shared/session/roles'

const ALL = ROLES
const HQ: readonly Role[] = ['ADMIN', 'HQ_MANAGER', 'HQ_STAFF']
const BRANCH: readonly Role[] = ['BRANCH_MANAGER', 'BRANCH_STAFF']

/**
 * 화면 주소별로 들어올 수 있는 역할 (안내북 Part2 Ch04 권한 매트릭스 기준)
 * 라우터 가드와 사이드바 메뉴가 모두 이 표 참고함, 권한 변경 시에는 여기만 고치면 됨
 * 화면 안의 버튼 권한은 각 화면에서 처리함
 */

export const ACCESS: Record<string, readonly Role[]> = {
  '/dashboard': HQ,
  '/my': ALL,
  '/my/password': ALL,
  '/users': ['ADMIN'],
  '/users/:id': ['ADMIN'],
  '/items': ALL,
  '/items/:id': ALL,
  '/warehouses': ALL,
  '/inventory': ALL,
  '/inventory/history': ALL,
  '/purchase-orders': HQ,
  '/purchase-orders/new': HQ,
  '/purchase-orders/:id': HQ,
  '/purchase-orders/:id/edit': HQ,
  '/suppliers': ['ADMIN', 'HQ_MANAGER'],
  '/sales-orders': ALL,
  '/sales-orders/new': BRANCH,
  '/sales-orders/:id': ALL,
  '/sales-orders/:id/edit': BRANCH,
  '/sales-orders/:id/ship': HQ,
  '/sales-orders/:id/receive': BRANCH,
}

const ACCESS_ROUTES = Object.keys(ACCESS).map((path) => ({ path }))

/** 이 역할이 이 주소에 들어갈 수 있는지 확인, 표에 없는 주소는 막지 않음 */
export function canAccess(role: Role, pathname: string) {
  const path = matchRoutes(ACCESS_ROUTES, pathname)?.[0]?.route.path
  if (!path) return true
  return ACCESS[path].includes(role)
}
