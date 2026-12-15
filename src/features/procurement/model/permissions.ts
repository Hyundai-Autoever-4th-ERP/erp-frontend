import type { Role } from '@/shared/session/roles'

// 공급사 등록, 수정을 할 수 있는 역할 (백엔드와 동일) / 조회는 HQ_STAFF 까지
const VENDOR_MANAGER_ROLES: readonly Role[] = ['ADMIN', 'HQ_MANAGER']

export function canManageVendors(role: Role | undefined) {
  return role !== undefined && VENDOR_MANAGER_ROLES.includes(role)
}

// 구매주문을 취소할 수 있는 역할 (백엔드와 동일) / HQ_STAFF는 작성, 확정까지만
const PURCHASE_ORDER_CANCEL_ROLES: readonly Role[] = ['ADMIN', 'HQ_MANAGER']

export function canCancelPurchaseOrders(role: Role | undefined) {
  return role !== undefined && PURCHASE_ORDER_CANCEL_ROLES.includes(role)
}

// 구매주문을 입고 처리할 수 있는 역할 (백엔드와 동일)
const PURCHASE_ORDER_RECEIVE_ROLES: readonly Role[] = [
  'ADMIN',
  'HQ_MANAGER',
  'HQ_STAFF',
]

export function canReceivePurchaseOrders(role: Role | undefined) {
  return role !== undefined && PURCHASE_ORDER_RECEIVE_ROLES.includes(role)
}
