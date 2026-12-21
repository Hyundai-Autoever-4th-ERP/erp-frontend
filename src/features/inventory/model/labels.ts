import type { BadgeTone } from '@/shared/ui/badge/Badge'
import type {
  AdjustmentReason,
  AdjustmentType,
  MovementType,
  StockStatus,
  WarehouseType,
} from './types'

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

/** 재고 이동 구분 배지 색 (재고 이력 표) */
export const MOVEMENT_TYPE_TONE: Record<MovementType, BadgeTone> = {
  INBOUND: 'blue',
  OUTBOUND: 'gray',
  ADJUST: 'amber',
  TRANSFER: 'gray',
}

/** 재고 조정 유형 이름 */
export const ADJUSTMENT_TYPE_LABEL: Record<AdjustmentType, string> = {
  INCREASE: '증가 +',
  DECREASE: '감소 -',
  STOCKTAKE: '실사 보정',
}

/** 재고 조정 사유 이름 (선택 상자 순서) */
export const ADJUSTMENT_REASON_LABEL: Record<AdjustmentReason, string> = {
  MISSING_INBOUND: '입고 누락',
  DAMAGED: '파손',
  STOCKTAKE: '실사 보정',
  RETURN: '반품',
  OTHER: '기타',
}

/**
 * 재고 이력 처리자 (시스템 처리는 시스템, 이름이 있으면 이름과 사번, 예전 기록처럼 이름이 없으면 사번만)
 * - name: 화면에 크게 보일 글자, id: 작게 덧붙일 사번 (시스템이거나 이름이 없으면 없음)
 */
export function performerOf(
  performedBy: string,
  performedByName: string | null,
) {
  if (performedBy === 'SYSTEM') return { name: '시스템' }
  if (!performedByName) return { name: performedBy }
  return { name: performedByName, id: performedBy }
}

/** 처리자를 한 줄로 (예: 이상철 (BR001), 시스템) */
export function performerLabel(
  performedBy: string,
  performedByName: string | null,
) {
  const { name, id } = performerOf(performedBy, performedByName)
  return id ? `${name} (${id})` : name
}
