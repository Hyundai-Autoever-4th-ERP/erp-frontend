import { api } from '@/shared/api/client'
import type {
  PurchaseOrderKpi,
  PurchaseOrderListParams,
  PurchaseOrderPage,
  CreatePurchaseOrderInput,
  PurchaseOrderDetail,
  UpdatePurchaseOrderInput,
} from '../model/types'
import {
  keepPreviousData,
  useQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'

/** 구매주문 쿼리 키 - 작성, 확정, 취소 뒤 목록과 현황 다시 불러올 때 쓰는 키 */
export const purchaseOrderKeys = {
  all: ['purchase-orders'] as const,
  list: (params: PurchaseOrderListParams) =>
    ['purchase-orders', 'list', params] as const,
  summary: () => ['purchase-orders', 'summary'] as const,
  detail: (poNumber: string) =>
    ['purchase-orders', 'detail', poNumber] as const,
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

/** 구매주문 작성 (POST /api/v1/purchase-orders, 작성 중 상태로 저장)
 * - 거래 중단 공급사나 부품이면 409 VENDOR_INACTIVE, ITEM_INACTIVE
 */
export function createPurchaseOrder(input: CreatePurchaseOrderInput) {
  return api.post<PurchaseOrderDetail>('/v1/purchase-orders', input)
}

/** 구매주문 작성 - 성공하면 목록과 현황을 다시 불러옴 */
export function useCreatePurchaseOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createPurchaseOrder,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.all }),
  })
}

/**
 * 구매주문 확정 (POST /api/v1/purchase-orders/{poNumber}/confirm)
 * - version: 가장 최근에 받은 응답의 version
 * - 작성 중 상태만 확정 가능, 아니면 409 PURCHASE_ORDER_INVALID_STATUS
 * - 공급사가 거래 중단이면 409 VENDOR_INACTIVE
 * - 그 사이 다른 사람이 바꿨으면 409 CONCURRENT_MODIFICATION
 */
export function confirmPurchaseOrder({
  poNumber,
  version,
}: {
  poNumber: string
  version: number
}) {
  return api.post<PurchaseOrderDetail>(
    `/v1/purchase-orders/${encodeURIComponent(poNumber)}/confirm`,
    { version },
  )
}

/** 구매주문 확정 - 성공, 실패와 관계없이 목록과 현황을 다시 불러옴 */
export function useConfirmPurchaseOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    // 데이터 바꾸는 요청에 쓰는 훅 useMutation
    mutationFn: confirmPurchaseOrder, // 실제로 서버에 요청 보내는 함수
    onSettled: () =>
      // 요청이 끝났을 때 실행 (onSuccess: 성공 시에만 / onError: 실패 시에만 / onSettled: 언제든)
      queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.all }),
  })
}

/**
 * 구매주문 상세 조회 (GET /api/v1/purchase-orders/{poNumber})
 * - 없는 발주번호면 404 PURCHASE_ORDER_NOT_FOUND
 */
export function getPurchaseOrder(poNumber: string) {
  return api.get<PurchaseOrderDetail>(
    `/v1/purchase-orders/${encodeURIComponent(poNumber)}`,
  )
}

/** 구매주문 상세 쿼리 - 확정, 취소 뒤 목록과 함께 다시 불러옴 (키가 all로 시작) */
export function usePurchaseOrder(poNumber: string) {
  return useQuery({
    queryKey: purchaseOrderKeys.detail(poNumber),
    queryFn: () => getPurchaseOrder(poNumber),
  })
}

/**
 * 구매주문 취소 (POST /api/v1/purchase-orders/{poNumber}/cancel, ADMIN, HQ_MANAGER)
 * - 작성 중, 확정 상태만 취소 가능, 아니면 409 PURCHASE_ORDER_INVALID_STATUS
 * - 사유는 필수 (공백 불가, 200자 이하)
 * - 그 사이 다른 사람이 바꿨으면 409 CONCURRENT_MODIFICATION
 */
export function cancelPurchaseOrder({
  poNumber,
  version,
  reason,
}: {
  poNumber: string
  version: number
  reason: string
}) {
  return api.post<PurchaseOrderDetail>(
    `/v1/purchase-orders/${encodeURIComponent(poNumber)}/cancel`,
    { version, reason },
  )
}

/** 구매주문 취소 - 성공, 실패와 관계없이 상세, 목록, 현황을 다시 불러옴 */
export function useCancelPurchaseOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: cancelPurchaseOrder,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.all }),
  })
}

/**
 * 작성 중 구매주문 수정 (PATCH /api/v1/purchase-orders/{poNumber})
 * - 바꿀 값이 하나도 없으면 400, 작성 중이 아니면 409 PURCHASE_ORDER_INVALID_STATUS
 * - 새로 추가한 부품이 거래 중단이면 409 ITEM_INACTIVE
 * - 그 사이 다른 사람이 바꿨으면 409 CONCURRENT_MODIFICATION
 */
export function updatePurchaseOrder({
  poNumber,
  version,
  input,
}: {
  poNumber: string
  version: number
  input: UpdatePurchaseOrderInput
}) {
  return api.patch<PurchaseOrderDetail>(
    `/v1/purchase-orders/${encodeURIComponent(poNumber)}`,
    { ...input, version },
  )
}

/** 구매주문 수정 - 성공, 실패와 관계없이 상세, 목록, 현황을 다시 불러옴 */
export function useUpdatePurchaseOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updatePurchaseOrder,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.all }),
  })
}

/**
 * 구매주문 입고 (POST /api/v1/purchase-orders/{poNumber}/receive, ADMIN, HQ_MANAGER, HQ_STAFF)
 * - 확정, 입고 처리 중 상태만 가능, 전량 입고 (품목별 입고 수량 = 발주 수량)
 * - 입고 창고 재고가 늘어나고, 같은 발주를 여러 번 요청해도 재고는 한 번만 늘어남
 * - 이미 입고 완료, 작성 중, 취소면 409 PURCHASE_ORDER_INVALID_STATUS
 * - 그 사이 다른 사람이 바꿨으면 409 CONCURRENT_MODIFICATION
 * - 재고 반영 결과를 확인하지 못하면 503, 발주는 입고 처리 중으로 남음 (상세를 다시 받아 다시 입고)
 */
export function receivePurchaseOrder({
  poNumber,
  version,
}: {
  poNumber: string
  version: number
}) {
  return api.post<PurchaseOrderDetail>(
    `/v1/purchase-orders/${encodeURIComponent(poNumber)}/receive`,
    { version },
  )
}

/** 구매주문 입고 - 성공, 실패와 관계없이 상세, 목록, 현황을 다시 불러옴 */
export function useReceivePurchaseOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: receivePurchaseOrder,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.all }),
  })
}
