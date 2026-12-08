import type { Role } from '@/shared/session/roles'

// 창고 등록, 수정을 할 수 있는 역할
// 창고 등록, 수정은 ADMIN, HQ_MANAGER / 조회는 전원
const WAREHOUSE_MANAGER_ROLES: readonly Role[] = ['ADMIN', 'HQ_MANAGER']

export function canManageWareHhouses(role: Role | undefined) {
  return role !== undefined && WAREHOUSE_MANAGER_ROLES.includes(role)
}
