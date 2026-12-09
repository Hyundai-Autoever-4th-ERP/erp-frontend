import type { Role } from '@/shared/session/roles'

// 창고 등록, 수정을 할 수 있는 역할
// 창고 등록, 수정은 HQ_MANAGER만! / 조회는 전원
const WAREHOUSE_MANAGER_ROLES: readonly Role[] = ['HQ_MANAGER']

export function canManageWarehouses(role: Role | undefined) {
  return role !== undefined && WAREHOUSE_MANAGER_ROLES.includes(role)
}
