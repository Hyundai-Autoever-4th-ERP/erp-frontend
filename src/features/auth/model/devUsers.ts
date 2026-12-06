import type { SessionUser } from '@/shared/session/sessionStore'

// 임시 로그인용 계정 - 로그인 API 연결 시 삭제 예정

type DevAccount = {
  user: SessionUser
  /** SUSPENDED: 정지된 계정 (AU-01s 확인용) */
  status: 'ACTIVE' | 'SUSPENDED'
}

// 모든 임시 계정의 비밀번호
const DEV_PASSWORD = 'password1234'

const DEV_ACCOUNTS: DevAccount[] = [
  {
    user: {
      employeeNo: 'ADMIN',
      name: '관리자',
      role: 'ADMIN',
      email: 'dev@parts-erp.com',
      tenancyType: 'HQ',
      tenancyCode: 'HQ',
      passwordChangeRequired: false,
    },
    status: 'ACTIVE',
  },
  {
    user: {
      employeeNo: 'HQ001',
      name: '김영희',
      role: 'HQ_MANAGER',
      email: 'dev@parts-erp.com',
      tenancyType: 'HQ',
      tenancyCode: 'HQ',
      passwordChangeRequired: false,
    },
    status: 'ACTIVE',
  },
  {
    user: {
      employeeNo: 'HQ002',
      name: '박철수',
      role: 'HQ_STAFF',
      email: 'dev@parts-erp.com',
      tenancyType: 'HQ',
      tenancyCode: 'HQ',
      passwordChangeRequired: false,
    },
    status: 'ACTIVE',
  },
  {
    user: {
      employeeNo: 'HQ003',
      name: '박철수',
      role: 'HQ_STAFF',
      email: 'dev@parts-erp.com',
      tenancyType: 'HQ',
      tenancyCode: 'HQ',
      passwordChangeRequired: false,
    },
    status: 'ACTIVE',
  },
  {
    user: {
      employeeNo: 'BR001',
      name: '이지훈',
      role: 'BRANCH_MANAGER',
      email: 'dev@parts-erp.com',
      tenancyType: 'BRANCH',
      tenancyCode: 'BR01',
      passwordChangeRequired: false,
    },
    status: 'ACTIVE',
  },
  {
    user: {
      employeeNo: 'BR002',
      name: '한미영',
      role: 'BRANCH_STAFF',
      email: 'dev@parts-erp.com',
      tenancyType: 'BRANCH',
      tenancyCode: 'BR01',
      passwordChangeRequired: false,
    },
    status: 'ACTIVE',
  },
  {
    user: {
      employeeNo: 'BR003',
      name: '정민수',
      role: 'BRANCH_STAFF',
      email: 'dev@parts-erp.com',
      tenancyType: 'BRANCH',
      tenancyCode: 'BR01',
      passwordChangeRequired: false,
    },
    status: 'SUSPENDED',
  },
]

export type DevLoginResult =
  | { ok: true; user: SessionUser }
  | { ok: false; reason: 'INVALID' | 'SUSPENDED' }

/**
 * 사번과 비밀번호로 임시 계정을 찾는다
 * - 사번은 앞뒤 공백을 지우고 대문자로 맞춰 비교한다 (hq001도 HQ001로)
 * - 로그인 API를 붙일 때 같은 결과 모양 (DevLoginResult)으로 바꿔 끼운다
 */
export function devLogin(employeeNo: string, password: string): DevLoginResult {
  const account = DEV_ACCOUNTS.find(
    (item) => item.user.employeeNo === employeeNo.trim().toUpperCase(),
  )
  if (!account || password !== DEV_PASSWORD) {
    return { ok: false, reason: 'INVALID' }
  }
  if (account.status === 'SUSPENDED') return { ok: false, reason: 'SUSPENDED' }
  return { ok: true, user: account.user }
}

/** 개발 서버 로그인 화면에 보여 줄 임시 계정 안내 */
export const DEV_LOGIN_HINT = `임시 계정: ${DEV_ACCOUNTS.map((item) =>
  item.status === 'SUSPENDED'
    ? `${item.user.employeeNo}(정지)`
    : item.user.employeeNo,
).join(', ')}, 비밀번호: ${DEV_PASSWORD}`
