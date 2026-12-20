import type { IconName } from '@/shared/ui/icon/icons'
import type { Notification } from './types'

// 종류별 아이콘 (모르는 종류는 종 아이콘)
const ICON_BY_TYPE: Record<string, IconName> = {
  SO_REQUESTED: 'inbox',
  SO_APPROVED: 'checkCircle',
  SO_REJECTED: 'x',
  SO_SHIPPED: 'truck',
  SO_ARRIVED: 'package',
  PO_CONFIRMED: 'cart',
  PO_RECEIVED: 'warehouse',
  STOCK_LOW: 'alert',
}

export function notificationIcon(notification: Notification): IconName {
  return ICON_BY_TYPE[notification.type] ?? 'bell'
}

/**
 * 알림을 눌렀을 때 갈 화면 (sourceType은 보내는 서비스마다 달라서 type으로 판단)
 * - 발주 요청 알림은 발주 요청 상세, 구매주문 알림은 구매주문 상세, 안전재고 알림은 재고 조회
 * - 원본 번호가 없거나 모르는 종류면 이동하지 않음
 */
export function notificationPath(notification: Notification) {
  const { type, sourceId } = notification
  if (type === 'STOCK_LOW') return '/inventory?status=WARN'
  if (!sourceId) return undefined
  if (type.startsWith('SO_')) {
    return `/sales-orders/${encodeURIComponent(sourceId)}`
  }
  if (type.startsWith('PO_')) {
    return `/purchase-orders/${encodeURIComponent(sourceId)}`
  }
  return undefined
}

const pad = (value: number) => String(value).padStart(2, '0')

/**
 * 알림 시각 (방금, N분 전, 오늘 HH:mm, 그 전은 MM-DD)
 * - now는 테스트에서 고정할 수 있게 받음
 */
export function notificationTime(value: string, now = new Date()) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const minutes = Math.floor((now.getTime() - date.getTime()) / 60_000)
  if (minutes < 1) return '방금'
  if (minutes < 60) return `${minutes}분 전`
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  if (sameDay) return `오늘 ${pad(date.getHours())}:${pad(date.getMinutes())}`
  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}
