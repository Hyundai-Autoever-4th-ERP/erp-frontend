import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { api } from '@/shared/api/client'
import type {
  DashboardStockKpi,
  ItemStock,
  StockListParams,
  StockPage,
  StockSummary,
} from '../model/types'

/** 재고 쿼리 키 - 재고 조정 뒤 목록, KPI, 상세를 함께 다시 불러올 때 all로 찾음 */
export const stockKeys = {
  all: ['stocks'] as const,
  list: (params: StockListParams) => ['stocks', 'list', params] as const,
  summary: () => ['stocks', 'summary'] as const,
  item: (sku: string) => ['stocks', 'item', sku] as const,
  dashboard: () => ['stocks', 'dashboard'] as const,
}

/**
 * 재고 목록 (GET /api/inventory/stocks)
 * - 검색, 필터, 정렬, 쪽 나누기는 서버가 처리
 * - 지점 사용자는 자기 창고만 받음 (다른 창고를 보내면 403)
 */
export function getStocks(params: StockListParams) {
  return api.get<StockPage>('/inventory/stocks', params)
}

/** 재고 목록 쿼리 - 조건이 바뀌어도 새 결과가 나올 때까지 이전 목록을 보여 줌 */
export function useStocks(params: StockListParams) {
  return useQuery({
    queryKey: stockKeys.list(params),
    queryFn: () => getStocks(params),
    placeholderData: keepPreviousData,
  })
}

/** 재고 KPI 카드 4개 (GET /api/inventory/stocks/summary, 검색 조건과 관계없음) */
export function getStockSummary() {
  return api.get<StockSummary>('/inventory/stocks/summary')
}

export function useStockSummary() {
  return useQuery({
    queryKey: stockKeys.summary(),
    queryFn: getStockSummary,
  })
}

/**
 * 부품 상세: 창고별 재고와 최근 이동 5건 (GET /api/inventory/items/stocks?sku=)
 * - SKU에 /가 들어갈 수 있어서 경로가 아니라 쿼리로 보냄
 * - 조회 범위 안에 재고가 없으면 404 STOCK_NOT_FOUND
 */
export function getItemStock(sku: string) {
  return api.get<ItemStock>('/inventory/items/stocks', { sku })
}

/** 부품 상세 쿼리 - sku가 없으면(선택 전) 조회하지 않음 */
export function useItemStock(sku: string | undefined) {
  return useQuery({
    queryKey: stockKeys.item(sku ?? ''),
    queryFn: () => getItemStock(sku ?? ''),
    enabled: sku !== undefined,
  })
}

/** 대시보드 재고 KPI (GET /api/inventory/dashboard/kpi, ADMIN, HQ_MANAGER, HQ_STAFF) */
export function getDashboardStockKpi() {
  return api.get<DashboardStockKpi>('/inventory/dashboard/kpi')
}

/** 대시보드 재고 KPI 쿼리 (재고 키 아래라 재고 조정 뒤 함께 다시 불러옴) */
export function useDashboardStockKpi() {
  return useQuery({
    queryKey: stockKeys.dashboard(),
    queryFn: getDashboardStockKpi,
  })
}
