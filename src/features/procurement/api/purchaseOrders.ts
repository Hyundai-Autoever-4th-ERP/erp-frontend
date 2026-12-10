import { api } from '@/shared/api/client'
import {
  PurchaseOrderKpi,
  type PurchaseOrderListParams,
  type PurchaseOrderPage,
} from '../model/types'
import { keepPreviousData, useQuery } from '@tanstack/react-query'

/** 구매주문 쿼리 키 - 작성, 확정, 취소 뒤 목록과 현황 다시 불러올 때 쓰는 키 */
export const purchaseOrderKeys = {
  all: ['purchase-orders'] as const,
  list: (params: PurchaseOrderListParams) =>
    ['purchase-order', 'list', params] as const,
  summary: () => ['purchase-orders', 'summary'] as const,
}

/**
 * 구매주문 목록 조회 (GET /api/v1/purchase-orders, ADMIN, HQ_MANAGER, HQ_STAFF)
 * - 검색, 상태, 쪽 나누기 => 서버가 처리 (기본 정렬은 발주번호 최신순)
 * - 상태 탭 건수 (statusCounts)도 같이 옴
 */
export function getPurchaseOrders(params: PurchaseOrderListParams) {
  return api.get<PurchaseOrderPage>('/v1/purchase-orders', params)
}

/** 구매주문 목록 쿼리 - 조건이 바뀌어도 새 결과가 나올 때까지 이전 목록 보여줌 */
export function usePurchaseOrders(params: PurchaseOrderListParams) {
  return useQuery({
    queryKey: purchaseOrderKeys.list(params),
    queryFn: () => getPurchaseOrders(params),
    placeholderData: keepPreviousData,
  })
}

/** 구매주문 현황 숫자 조회 (GET /api/v1/purchase-orders/summary) */
export function getPurchaseOrderSummary() {
  return api.get<PurchaseOrderKpi>('/v1/purchase-orders/summary')
}

/** 구매주문 현황 쿼리 - 목록 위 KPI 카드에서 씀 */
export function usePurchaseOrderSummary() {
  return useQuery({
    queryKey: purchaseOrderKeys.summary(),
    queryFn: getPurchaseOrderSummary,
  })
}
