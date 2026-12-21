import {
  isBranchRole,
  ROLE_LABEL,
  ROLES,
  type Role,
} from '@/shared/session/roles'
import type { TenancyType } from '@/shared/session/sessionStore'

/**
 * 역할과 소속이 맞지 않는 이유 (맞으면 undefined)
 * - 지점 역할은 지점 소속만, ADMIN 포함 본사 역할은 본사 소속만
 * - 서버는 막지 않아서 화면에서 막음
 */
export function tenancyMismatch(role: Role, tenancyType: TenancyType) {
  if (isBranchRole(role) === (tenancyType === 'BRANCH')) return undefined
  return tenancyType === 'BRANCH'
    ? '지점 소속은 지점장, 지점 담당자만 고를 수 있습니다.'
    : '본사 소속은 지점 역할을 고를 수 없습니다.'
}

/**
 * 역할 선택지: 소속을 골랐으면 그 소속에 맞는 역할만 (본사 소속이면 지점 역할을 숨김)
 * - 소속을 고르기 전에는 전부
 * - keep: 지금 값이 소속과 맞지 않아도 선택 상자에 보이게 남김 (사용자 수정에서 기존 역할)
 */
export function roleOptionsFor(tenancyType?: TenancyType, keep?: Role) {
  return ROLES.filter(
    (role) =>
      tenancyType === undefined ||
      role === keep ||
      tenancyMismatch(role, tenancyType) === undefined,
  ).map((role) => ({ value: role, label: ROLE_LABEL[role] }))
}
