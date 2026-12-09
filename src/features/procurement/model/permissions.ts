import type { Role } from '@/shared/session/roles'

// 공급사 등록, 수정을 할 수 있는 역할 (백엔드와 동일) / 조회는 HQ_STAFF 까지
const VENDOR_MANAGER_ROLES: readonly Role[] = ['ADMIN', 'HQ_MANAGER']

export function canManageVendors(role: Role | undefined) {
  return role !== undefined && VENDOR_MANAGER_ROLES.includes(role)
}
