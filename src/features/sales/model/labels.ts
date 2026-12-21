import type { BadgeTone } from '@/shared/ui/badge/Badge'
import { STATUS_TONE } from '@/shared/ui/badge/statusTone'
import type {
  ArrivalDiscrepancyReason,
  SalesOrderPriority,
  SalesOrderStatus,
} from './types'

/** 발주 요청서 상태 이름과 배지 색 (색은 상태 뜻별 공통 기준) */
export const SO_STATUS: Record<
  SalesOrderStatus,
  { label: string; tone: BadgeTone }
> = {
  DRAFT: { label: '작성 중', tone: STATUS_TONE.draft },
  REQUESTED: { label: '승인 대기', tone: STATUS_TONE.action },
  APPROVING: { label: '승인 처리 중', tone: STATUS_TONE.action },
  APPROVED: { label: '출고 대기', tone: STATUS_TONE.progress },
  SHIPPED: { label: '배송 중', tone: STATUS_TONE.progress },
  RECEIVED: { label: '도착', tone: STATUS_TONE.done },
  REJECTED: { label: '거절', tone: STATUS_TONE.negative },
  CANCELLED: { label: '취소', tone: STATUS_TONE.closed },
}

/** 품목 우선순위 이름 */
export const SO_PRIORITY_LABEL: Record<SalesOrderPriority, string> = {
  URGENT: '긴급',
  NORMAL: '일반',
}

/** 도착 차이 사유 이름 */
export const ARRIVAL_REASON_LABEL: Record<ArrivalDiscrepancyReason, string> = {
  MISSING: '배송 누락',
  DAMAGED: '파손',
  OTHER: '기타',
}
