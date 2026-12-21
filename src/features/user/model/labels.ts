import type { BadgeTone } from '@/shared/ui/badge/Badge'
import { STATUS_TONE } from '@/shared/ui/badge/statusTone'
import type { UserStatus } from './types'

/** 계정 상태 이름과 배지 색 */
export const USER_STATUS: Record<
  UserStatus,
  { label: string; tone: BadgeTone }
> = {
  PENDING: { label: '대기', tone: STATUS_TONE.action },
  ACTIVE: { label: '활성', tone: STATUS_TONE.done },
  SUSPENDED: { label: '정지', tone: STATUS_TONE.negative },
}
