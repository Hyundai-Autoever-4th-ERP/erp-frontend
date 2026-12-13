import type { BadgeTone } from '@/shared/ui/badge/Badge'
import type { PurchaseOrderStatus, PurchaseOrderSummary } from './types'
import { daysBetween, toMonthDay } from '@/shared/lib/date'

/** 납기 표시에 필요한 값만 (목록 한 줄과 상세 모두 넘길 수 있게) */
type ArrivalFields = Pick<
  PurchaseOrderSummary,
  'status' | 'expectedArrival' | 'receivedAt' | 'cancelledAt'
>

/** 구매주문 상태 이름과 배지 색 */
export const PO_STATUS: Record<
  PurchaseOrderStatus,
  { label: string; tone: BadgeTone }
> = {
  DRAFT: { label: '작성 중', tone: 'gray' },
  CONFIRMED: { label: '확정', tone: 'blue' },
  RECEIVED: { label: '입고 완료', tone: 'green' },
  CANCELLED: { label: '취소됨', tone: 'red' },
}

/** 확정 상태인데 도착 예정일이 오늘보다 앞이면 납기 지연 (서버 delayed와 같은 기준) */
export function isDelayed(order: ArrivalFields, today: string) {
  return (
    order.status === 'CONFIRMED' &&
    order.expectedArrival !== null &&
    order.expectedArrival < today
  )
}

/**
 * 납기 희망일 아래 작은 글씨
 * - 입고 완료: 입고 11-18, 취소: 취소 11-19
 * - 작성 중, 확정: 남은 날 D-3, 당일 D-day, 지난 날 2일 지연 (작성 중은 2일 지남)
 */
export function arrivalNote(order: ArrivalFields, today: string) {
  if (order.status === 'RECEIVED' && order.receivedAt) {
    return `입고 ${toMonthDay(order.receivedAt)}`
  }
  if (order.status === 'CANCELLED' && order.cancelledAt) {
    return `취소 ${toMonthDay(order.cancelledAt)}`
  }
  if (order.expectedArrival === null) return undefined

  const left = daysBetween(today, order.expectedArrival)
  if (left > 0) return `D-${left}`
  if (left === 0) return `D-day`
  return order.status === 'CONFIRMED' ? `${-left}일 지연` : `${-left}일 지남`
}
