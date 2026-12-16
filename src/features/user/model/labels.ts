import type { BadgeTone } from '@/shared/ui/badge/Badge'
import type { UserStatus } from './types'

/** 계정 상태 이름과 배지 색 */
export const USER_STATUS: Record<
  UserStatus,
  { label: string; tone: BadgeTone }
> = {
  PENDING: { label: '대기', tone: 'amber' },
  ACTIVE: { label: '활성', tone: 'green' },
  SUSPENDED: { label: '정지', tone: 'red' },
}
