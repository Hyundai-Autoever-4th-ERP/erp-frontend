import type { Role } from '@/shared/session/roles'

// 창고 등록, 수정을 할 수 있는 역할
// 창고 등록, 수정은 HQ_MANAGER만! / 조회는 전원
const WAREHOUSE_MANAGER_ROLES: readonly Role[] = ['HQ_MANAGER']

export function canManageWarehouses(role: Role | undefined) {
  return role !== undefined && WAREHOUSE_MANAGER_ROLES.includes(role)
}

// 재고를 직접 조정할 수 있는 역할 (워크북 권한 매트릭스 "재고 직접 조정")
const STOCK_ADJUST_ROLES: readonly Role[] = ['ADMIN', 'HQ_MANAGER']

export function canAdjustStock(role: Role | undefined) {
  return role !== undefined && STOCK_ADJUST_ROLES.includes(role)
}
