// 대시보드 영역들이 함께 쓰는 조회 조건과 새로고침 대상 (같은 조건이면 영역 달라도 한 번만 불러옴)

import { stockKeys } from '@/features/inventory/api/stocks'
import { purchaseOrderKeys } from '@/features/procurement/api/purchaseOrders'
import { salesOrderKeys } from '@/features/sales/api/salesOrders'
import type { SalesOrderListParams } from '@/features/sales/model/types'
import { addDays, today } from '@/shared/lib/date'

// 발주 요청 기간: 발주 요청 목록의 기본 기간과 같게 (카드 눌러 연 목록, 건수가 같도록)
const SALES_DAYS_AGO = 90

// 할 일 탭에 보이는 줄 수, 서버 쪽 크기는 10, 20, 50만 허용
// (안내북은 최신 7건, 카드 안에서 스크롤되므로 한 번에 받아 오는 10건을 다 보여 줌)
export const TODO_ROWS = 10
const TODO_PAGE_SIZE = 10

export function salesPeriod() {
  return { from: addDays(today(), -SALES_DAYS_AGO), to: today() }
}

/** 할 일, 상태 분포가 같이 쓰는 발주 요청 목록 조건 */
export function salesListParams(
  status: string,
  options: { delayed?: boolean } = {},
): SalesOrderListParams {
  return {
    status,
    ...salesPeriod(),
    ...options,
    page: 0,
    size: TODO_PAGE_SIZE,
  }
}

/**
 * 새로고침할 때 다시 불러올 쿼리 (도메인별 키 앞부분)
 * - 대시보드에 새 도메인 영역을 넣으면 그 도메인 키 여기에 한 줄 추가함
 * - 화면에 떠있는 쿼리만 다시 불러오고, 다른 화면 캐시는 오래됨 표시만 됨
 */
export const DASHBOARD_QUERY_KEYS = [
  stockKeys.all,
  purchaseOrderKeys.all,
  salesOrderKeys.all,
]
