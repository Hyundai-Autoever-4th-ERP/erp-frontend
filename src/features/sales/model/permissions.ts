import { isBranchRole, type Role } from '@/shared/session/roles'

// 발주 요청을 승인, 거절할 수 있는 역할 (워크북 SO-02 권한 표, 백엔드 승인, 반려 API와 같음)
const SO_REVIEW_ROLES: readonly Role[] = ['ADMIN', 'HQ_MANAGER']

// 출고를 처리할 수 있는 역할 (본사 담당자도 가능, 백엔드 출고 API와 같음)
const SO_SHIP_ROLES: readonly Role[] = ['ADMIN', 'HQ_MANAGER', 'HQ_STAFF']

export function canReviewSalesOrders(role: Role | undefined) {
  return role !== undefined && SO_REVIEW_ROLES.includes(role)
}

// 출고 대기 요청서를 본사가 취소할 수 있는 역할 (승인 권한과 같음, 백엔드 본사 취소 API와 같음)
export function canHqCancelSalesOrders(role: Role | undefined) {
  return canReviewSalesOrders(role)
}

export function canShipSalesOrders(role: Role | undefined) {
  return role !== undefined && SO_SHIP_ROLES.includes(role)
}

// 도착 확인은 지점 사용자만 (자기 지점 요청서인지는 서버가 확인, 백엔드 도착 확인 API와 같음)
export function canReceiveSalesOrders(role: Role | undefined) {
  return role !== undefined && isBranchRole(role)
}

// 발주 요청을 작성, 이어서 작성, 제출, 취소할 수 있는 역할 (지점 사용자, 자기 지점 요청서인지는 서버가 확인)
export function canWriteSalesOrders(role: Role | undefined) {
  return role !== undefined && isBranchRole(role)
}
