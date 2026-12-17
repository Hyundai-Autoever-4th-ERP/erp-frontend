import type { BadgeTone } from '@/shared/ui/badge/Badge'
import type { MovementType, StockStatus, WarehouseType } from './types'

export const WAREHOUSE_TYPE_LABEL: Record<WarehouseType, string> = {
  HQ: '본사',
  BRANCH: '지점',
}

/** 재고 상태 이름과 배지 색 */
export const STOCK_STATUS: Record<
  StockStatus,
  { label: string; tone: BadgeTone }
> = {
  GONE: { label: '없음', tone: 'red' },
  WARN: { label: '부족', tone: 'amber' },
  OK: { label: '정상', tone: 'green' },
  OVER: { label: '과잉', tone: 'blue' },
}

/** 재고 이동 구분 이름 */
export const MOVEMENT_TYPE_LABEL: Record<MovementType, string> = {
  INBOUND: '입고',
  OUTBOUND: '출고',
  ADJUST: '조정',
  TRANSFER: '이동',
}
