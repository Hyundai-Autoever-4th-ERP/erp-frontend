import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { api } from '@/shared/api/client'
import type {
  ArrivalDiscrepancyReason,
  CreateSalesOrderInput,
  SalesOrderDetail,
  SalesOrderKpi,
  SalesOrderListParams,
  SalesOrderPage,
  UpdateSalesOrderInput,
} from '../model/types'

/** 발주 요청서 쿼리 키 - 승인, 출고 등 처리 뒤 목록과 KPI를 함께 다시 불러올 때 all로 찾음 */
export const salesOrderKeys = {
  all: ['salesOrders'] as const,
  list: (params: SalesOrderListParams) =>
    ['salesOrders', 'list', params] as const,
  summary: (from: string, to: string) =>
    ['salesOrders', 'summary', from, to] as const,
  detail: (soNumber: string) => ['salesOrders', 'detail', soNumber] as const,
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

/**
 * 발주 요청서 상세 (GET /api/v1/sales-orders/{soNumber})
 * - 지점 사용자는 자기 지점만, 다른 지점이나 본사가 본 작성 중 요청서는 404
 * - 품목의 부품명, 단위, 단가는 작성 시점 값
 */
export function getSalesOrder(soNumber: string) {
  return api.get<SalesOrderDetail>(
    `/v1/sales-orders/${encodeURIComponent(soNumber)}`,
  )
}

export function useSalesOrder(soNumber: string) {
  return useQuery({
    queryKey: salesOrderKeys.detail(soNumber),
    queryFn: () => getSalesOrder(soNumber),
  })
}

/** 처리 뒤 상세는 응답으로 바로 바꾸고, 목록과 KPI는 다시 불러옴 */
function useSalesOrderAction<V extends { soNumber: string }>(
  action: (variables: V) => Promise<SalesOrderDetail>,
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: action,
    onSuccess: (order) => {
      queryClient.setQueryData(salesOrderKeys.detail(order.soNumber), order)
      void queryClient.invalidateQueries({ queryKey: salesOrderKeys.all })
    },
    // 409, 503이면 서버 상태가 바뀌었을 수 있어서 상세를 다시 불러옴 (승인 처리 중 등)
    onError: (_error, variables) =>
      queryClient.invalidateQueries({
        queryKey: salesOrderKeys.detail(variables.soNumber),
      }),
  })
}

/**
 * 승인 (POST .../approve, HQ_MANAGER, 본문 없음)
 * - 요청 지점의 공급 본사 창고에서 요청 수량 그대로 재고를 예약하고 출고 대기가 됨
 * - 409 SALES_ORDER_INSUFFICIENT_STOCK, INVALID_SUPPLY_WAREHOUSE, SALES_ORDER_RESERVATION_RELEASED: 승인 대기로 남음
 * - 409 SALES_ORDER_STILL_APPROVING, 503: 승인 처리 중으로 남음 (다시 승인하면 결과가 정해짐)
 */
export function approveSalesOrder({ soNumber }: { soNumber: string }) {
  return api.post<SalesOrderDetail>(
    `/v1/sales-orders/${encodeURIComponent(soNumber)}/approve`,
  )
}

export function useApproveSalesOrder() {
  return useSalesOrderAction(approveSalesOrder)
}

/**
 * 거절 (POST .../reject, HQ_MANAGER, 승인 대기만)
 * - 사유 필수 (공백 불가, 200자), 지점이 상세에서 확인함
 * - 409 SALES_ORDER_APPROVING: 승인 처리 중이라 거절할 수 없음
 */
export function rejectSalesOrder({
  soNumber,
  reason,
}: {
  soNumber: string
  reason: string
}) {
  return api.post<SalesOrderDetail>(
    `/v1/sales-orders/${encodeURIComponent(soNumber)}/reject`,
    { reason },
  )
}

export function useRejectSalesOrder() {
  return useSalesOrderAction(rejectSalesOrder)
}

/**
 * 본사 취소 (POST .../hq-cancel, ADMIN, HQ_MANAGER, 출고 대기만, version 필요)
 * - 승인 때 잡은 본사 창고 재고 예약을 풀고 취소가 됨, 취소한 쪽은 본사 (cancelledBySide HQ)
 * - 사유 필수 (공백 불가, 200자), 다시 취소해도 처음 사유가 남음
 * - 409 SALES_ORDER_INVALID_STATUS: 이미 출고를 시작함 / CONCURRENT_MODIFICATION: 다른 직원이 먼저 바꿈
 * - 503: 출고 대기로 남고 본사 취소 진행 중 (hqCancelStarted), 다시 취소하면 예약은 한 번만 풀림
 */
export function hqCancelSalesOrder({
  soNumber,
  ...body
}: {
  soNumber: string
  version: number
  reason: string
}) {
  return api.post<SalesOrderDetail>(
    `/v1/sales-orders/${encodeURIComponent(soNumber)}/hq-cancel`,
    body,
  )
}

export function useHqCancelSalesOrder() {
  return useSalesOrderAction(hqCancelSalesOrder)
}

/** 출고 요청 본문 */
export type ShipSalesOrderInput = {
  soNumber: string
  version: number
  /** 실제 출고한 날 yyyy-MM-dd (필수, 승인일부터 오늘까지) */
  shippedDate: string
  /** 송장번호 (선택, 50자) */
  trackingNumber?: string
  /** 출고 메모 (선택, 500자) */
  shipMemo?: string
}

/**
 * 출고 (POST .../ship, ADMIN, HQ_MANAGER, HQ_STAFF, 출고 대기만, version 필요)
 * - 승인 때 예약한 수량 전부를 정해진 본사 창고에서 실제로 빼고 배송 중이 됨
 * - 출고 일자, 송장번호, 메모는 처음 출고를 누른 요청의 값으로 남음 (다시 출고해도 유지)
 * - 400: 출고 일자가 미래이거나 승인일 전, 송장번호, 메모 길이 초과
 * - 409 CONCURRENT_MODIFICATION, SALES_ORDER_INVALID_STATUS: 다른 직원이 먼저 바꿨거나 출고함
 * - 409 SALES_ORDER_RESERVATION_INVALID: 재고 예약이 없거나 해제됨
 * - 503: 출고 대기로 남음, 다시 출고하면 재고는 한 번만 빠짐
 */
export function shipSalesOrder({ soNumber, ...body }: ShipSalesOrderInput) {
  return api.post<SalesOrderDetail>(
    `/v1/sales-orders/${encodeURIComponent(soNumber)}/ship`,
    body,
  )
}

export function useShipSalesOrder() {
  return useSalesOrderAction(shipSalesOrder)
}

/** 도착 확인 요청 본문 */
export type ReceiveSalesOrderInput = {
  soNumber: string
  version: number
  /** 요청서의 모든 품목을 한 줄씩 (도착 수량은 0 이상, 출고 수량 이하) */
  items: { sku: string; receivedQuantity: number }[]
  /** 출고 수량과 다른 품목이 있을 때만 (모두 같으면 보내지 않음) */
  discrepancyReason?: ArrivalDiscrepancyReason
  /** 메모 (500자, 사유가 기타면 필수) */
  memo?: string
}

/**
 * 도착 확인 (POST .../receive, 지점 사용자, 자기 지점의 배송 중만, version 필요)
 * - 지점 창고 재고가 도착 수량만큼 늘고 도착이 됨
 * - 503: 배송 중으로 남음, 같은 내용으로 다시 확인하면 재고는 한 번만 늘어남
 * - 409 SALES_ORDER_ARRIVAL_MISMATCH: 다시 확인했는데 처음 내용과 다름
 * - 409 SALES_ORDER_ARRIVAL_REJECTED: 재고 서비스가 거절 (출고 기록과 맞지 않음), 다시 입력할 수 있음
 * - 409 SALES_ORDER_INVALID_STATUS, CONCURRENT_MODIFICATION: 상태가 바뀌었거나 다른 직원이 먼저 확인함
 */
export function receiveSalesOrder({
  soNumber,
  ...body
}: ReceiveSalesOrderInput) {
  return api.post<SalesOrderDetail>(
    `/v1/sales-orders/${encodeURIComponent(soNumber)}/receive`,
    body,
  )
}

export function useReceiveSalesOrder() {
  return useSalesOrderAction(receiveSalesOrder)
}

/**
 * 임시저장한 요청서 수정 (PATCH /{soNumber}, 지점 사용자, 자기 지점의 작성 중만, version 필요)
 * - 보낸 항목만 바뀜, 원래 있던 품목은 처음 저장한 부품명, 단위, 단가를 유지
 * - 409 CONCURRENT_MODIFICATION: 다른 직원이 먼저 고침 / SALES_ORDER_INVALID_STATUS: 이미 제출, 취소됨
 */
export function updateSalesOrderDraft({
  soNumber,
  version,
  input,
}: {
  soNumber: string
  version: number
  input: UpdateSalesOrderInput
}) {
  return api.patch<SalesOrderDetail>(
    `/v1/sales-orders/${encodeURIComponent(soNumber)}`,
    { version, ...input },
  )
}

export function useUpdateSalesOrderDraft() {
  return useSalesOrderAction(updateSalesOrderDraft)
}

/**
 * 제출 (POST .../submit, 지점 사용자, 작성 중만, version 필요)
 * - 승인 대기가 되고 요청일은 제출 시각
 * - 400: 도착 희망일이 지났거나 60일보다 뒤 (고친 뒤 다시 제출)
 */
export function submitSalesOrder({
  soNumber,
  version,
}: {
  soNumber: string
  version: number
}) {
  return api.post<SalesOrderDetail>(
    `/v1/sales-orders/${encodeURIComponent(soNumber)}/submit`,
    { version },
  )
}

export function useSubmitSalesOrder() {
  return useSalesOrderAction(submitSalesOrder)
}

/**
 * 지점 취소 (POST .../cancel, 지점 사용자, 작성 중과 승인 대기만, version 필요)
 * - 사유 필수 (공백 불가, 200자), 취소한 쪽은 지점 (cancelledBySide BRANCH)
 * - 409 SALES_ORDER_APPROVING: 본사가 승인 처리 중이라 취소할 수 없음
 * - 409 SALES_ORDER_INVALID_STATUS, CONCURRENT_MODIFICATION: 이미 처리됐거나 다른 직원이 먼저 바꿈
 */
export function cancelSalesOrder({
  soNumber,
  ...body
}: {
  soNumber: string
  version: number
  reason: string
}) {
  return api.post<SalesOrderDetail>(
    `/v1/sales-orders/${encodeURIComponent(soNumber)}/cancel`,
    body,
  )
}

export function useCancelSalesOrder() {
  return useSalesOrderAction(cancelSalesOrder)
}
