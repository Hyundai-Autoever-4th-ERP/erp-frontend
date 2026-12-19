import type { Role } from '@/shared/session/roles'

// 발주 요청을 승인, 거절할 수 있는 역할
// 워크북은 ADMIN, HQ_MANAGER지만 백엔드 승인, 반려 API가 HQ_MANAGER만 받음 (ADMIN 포함 여부 백엔드 확인 중)
const SO_REVIEW_ROLES: readonly Role[] = ['HQ_MANAGER']

// 출고를 처리할 수 있는 역할
// 워크북은 ADMIN, HQ_MANAGER, HQ_STAFF지만 백엔드 출고 API가 HQ_STAFF만 받음 (넓힐지 백엔드 확인 중)
const SO_SHIP_ROLES: readonly Role[] = ['HQ_STAFF']

export function canReviewSalesOrders(role: Role | undefined) {
  return role !== undefined && SO_REVIEW_ROLES.includes(role)
}

export function canShipSalesOrders(role: Role | undefined) {
  return role !== undefined && SO_SHIP_ROLES.includes(role)
}
