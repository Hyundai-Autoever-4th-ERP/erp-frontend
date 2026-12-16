import { isBranchRole, type Role } from '@/shared/session/roles'
import type { TenancyType } from '@/shared/session/sessionStore'

/**
 * 역할과 소속이 맞지 않는 이유 (맞으면 undefined)
 * - 지점 역할은 지점 소속만, ADMIN 포함 본사 역할은 본사 소속만
 * - 서버는 막지 않아서 화면에서 막음
 */
export function tenancyMismatch(role: Role, tenancyType: TenancyType) {
  if (isBranchRole(role) === (tenancyType === 'BRANCH')) return
  undefined
  return tenancyType === 'BRANCH'
    ? '지점 소속은 지점장, 지점 담당자만 고를 수 있습니다.'
    : '본사 소속은 지점 역할을 고를 수 없습니다.'
}
