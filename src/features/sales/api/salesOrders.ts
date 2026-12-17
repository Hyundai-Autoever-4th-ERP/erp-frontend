import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { api } from '@/shared/api/client'
import type {
  CreateSalesOrderInput,
  SalesOrderDetail,
  SalesOrderKpi,
  SalesOrderListParams,
  SalesOrderPage,
} from '../model/types'

/** 발주 요청서 쿼리 키 - 승인, 출고 등 처리 뒤 목록과 KPI를 함께 다시 불러올 때 all로 찾음 */
export const salesOrderKeys = {
  all: ['salesOrders'] as const,
  list: (params: SalesOrderListParams) =>
    ['salesOrders', 'list', params] as const,
  summary: (from: string, to: string) =>
    ['salesOrders', 'summary', from, to] as const,
}

/**
 * 발주 요청서 목록 (GET /api/v1/sales-orders, SO-01 본사, SO-04 지점)
 * - 지점 사용자는 자기 지점만 (branchCode는 무시됨), 작성 중은 지점에만 보임
 * - 검색, 필터, 정렬, 쪽 나누기는 서버가 처리
 */
export function getSalesOrders(params: SalesOrderListParams) {
  return api.get<SalesOrderPage>('/v1/sales-orders', params)
}

/** 발주 요청서 목록 쿼리 - enabled: false면 조회하지 않음 (기간이 잘못됐을 때) */
export function useSalesOrders(
  params: SalesOrderListParams,
  { enabled = true }: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: salesOrderKeys.list(params),
    queryFn: () => getSalesOrders(params),
    placeholderData: keepPreviousData,
    enabled,
  })
}

/** 발주 요청 KPI 카드 (GET /api/v1/sales-orders/summary, 요청일 기간만 목록과 같이 적용) */
export function getSalesOrderSummary(from: string, to: string) {
  return api.get<SalesOrderKpi>('/v1/sales-orders/summary', { from, to })
}

export function useSalesOrderSummary(
  from: string,
  to: string,
  { enabled = true }: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: salesOrderKeys.summary(from, to),
    queryFn: () => getSalesOrderSummary(from, to),
    enabled,
  })
}

/**
 * 발주 요청 작성 (draft: false면 바로 제출되어 승인 대기, true면 작성 중으로 임시저장)
 * - POST /api/v1/sales-orders 또는 POST /api/v1/sales-orders/drafts (본문과 검사는 같음)
 * - 400: 날짜 범위, 품목 수, 수량, 같은 SKU 두 줄 등 / 409 ITEM_INACTIVE: 거래 중단 부품
 */
export function createSalesOrder({
  input,
  draft,
}: {
  input: CreateSalesOrderInput
  draft: boolean
}) {
  return api.post<SalesOrderDetail>(
    draft ? '/v1/sales-orders/drafts' : '/v1/sales-orders',
    input,
  )
}

/** 발주 요청 작성 - 성공하면 목록과 KPI를 다시 불러옴 */
export function useCreateSalesOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createSalesOrder,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: salesOrderKeys.all }),
  })
}
