import type { Role } from '@/shared/session/roles'

// 부품 등록, 수정, 비활성화를 할 수 있는 역할
// 마스터 데이터 쓰기 = 본사 권한 / 조회 = 전원
const ITEM_MANAGER_ROLES: readonly Role[] = ['ADMIN', 'HQ_MANAGER', 'HQ_STAFF']

export function canManageItems(role: Role | undefined) {
  return role !== undefined && ITEM_MANAGER_ROLES.includes(role)
}
