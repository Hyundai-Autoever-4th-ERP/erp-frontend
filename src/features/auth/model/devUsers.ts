import type { SessionUser } from '@/shared/session/sessionStore'

// 임시 로그인용 사용자 - 로그인 API 연결 시 삭제 예정
export const DEV_USERS: SessionUser[] = [
  {
    employeeNo: 'ADMIN',
    name: '관리자',
    role: 'ADMIN',
    branchId: null,
    branchName: null,
  },
  {
    employeeNo: 'HQ001',
    name: '김영희',
    role: 'HQ_MANAGER',
    branchId: null,
    branchName: null,
  },
  {
    employeeNo: 'HQ002',
    name: '박철수',
    role: 'HQ_STAFF',
    branchId: null,
    branchName: null,
  },
  {
    employeeNo: 'HQ003',
    name: '박철수',
    role: 'HQ_STAFF',
    branchId: null,
    branchName: null,
  },
  {
    employeeNo: 'BR001',
    name: '이지훈',
    role: 'BRANCH_MANAGER',
    branchId: 1,
    branchName: '강남지점',
  },
  {
    employeeNo: 'BR002',
    name: '한미영',
    role: 'BRANCH_STAFF',
    branchId: 1,
    branchName: '강남지점',
  },
]
