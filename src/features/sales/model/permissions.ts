import type { Role } from '@/shared/session/roles'

// 발주 요청을 승인, 거절할 수 있는 역할 (워크북 SO-02 권한 표, 백엔드 승인, 반려 API와 같음)
const SO_REVIEW_ROLES: readonly Role[] = ['ADMIN', 'HQ_MANAGER']

// 출고를 처리할 수 있는 역할 (본사 담당자도 가능, 백엔드 출고 API와 같음)
const SO_SHIP_ROLES: readonly Role[] = ['ADMIN', 'HQ_MANAGER', 'HQ_STAFF']

export function canReviewSalesOrders(role: Role | undefined) {
  return role !== undefined && SO_REVIEW_ROLES.includes(role)
}

export function canShipSalesOrders(role: Role | undefined) {
  return role !== undefined && SO_SHIP_ROLES.includes(role)
}
