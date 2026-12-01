export const ROLES = [
  'ADMIN',
  'HQ_MANAGER',
  'HQ_STAFF',
  'BRANCH_MANAGER',
  'BRANCH_STAFF',
] as const

export type Role = (typeof ROLES)[number]

export const ROLE_LABEL: Record<Role, string> = {
  // 역할마다 한글 이름 필수
  ADMIN: '시스템 관리자',
  HQ_MANAGER: '본사 매니저',
  HQ_STAFF: '본사 담당자',
  BRANCH_MANAGER: '지점장',
  BRANCH_STAFF: '지점 담당자',
}

// 두 역할 권한 같아서 지점인지 아닌지 확인하는 용도의 함수
export function isBranchRole(role: Role) {
  return role === 'BRANCH_MANAGER' || role === 'BRANCH_STAFF'
}

// 로그인 직후 이동할 첫 화면
export const ROLE_HOME: Record<Role, string> = {
  ADMIN: '/users',
  HQ_MANAGER: '/dashboard',
  HQ_STAFF: '/dashboard',
  BRANCH_MANAGER: '/inventory',
  BRANCH_STAFF: '/inventory',
}
