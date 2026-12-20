// 대시보드 할 일 탭 정의와 데이터 (안내북 DA-01 할 일 카드), 탭을 더하려면 여기서 데이터를 부르고 목록에 한 항목 추가

import { usePurchaseOrders } from '@/features/procurement/api/purchaseOrders'
import type { PurchaseOrderSummary } from '@/features/procurement/model/types'
import { useSalesOrders } from '@/features/sales/api/salesOrders'
import type { SalesOrderSummary } from '@/features/sales/model/types'
import { daysBetween, toDateTime, today } from '@/shared/lib/date'
import { formatNumber } from '@/shared/lib/format'
import { salesListParams, TODO_ROWS } from '../dashboardQueries'

export type TodoTabKey = 'approve' | 'ship' | 'delayed'

/** 할 일 한 줄 (발주 요청과 구매주문을 같은 모양으로) */
export type TodoRow = {
  key: string
  /** 도착 지연 탭에서 구분 표시 */
  kind: '발주' | '구매'
  number: string
  /** 지점 이름이나 공급사 이름 */
  place: string
  summary: string
  urgent: boolean
  /** 오른쪽 시각이나 지연일수 */
  when: string
  late: boolean
  to: string
}

export type TodoTab = {
  key: TodoTabKey
  label: string
  /** 전체 건수 (불러오는 중이면 없음) */
  count?: number
  rows: TodoRow[]
  isPending: boolean
  isError: boolean
  refetch: () => void
  /** 전체 보기 링크 */
  links: { label: string; to: string }[]
}

const summaryOf = (order: {
  lineCount: number
  totalQuantity?: number | null
}) =>
  [
    `${order.lineCount}개 품목`,
    order.totalQuantity ? `수량 ${formatNumber(order.totalQuantity)}` : '',
  ]
    .filter(Boolean)
    .join(', ')

function salesRow(
  order: SalesOrderSummary,
  branchName: (code: string) => string,
  when: string,
  late = false,
): TodoRow {
  return {
    key: order.soNumber,
    kind: '발주',
    number: order.soNumber,
    place: branchName(order.branchCode),
    summary: summaryOf(order),
    urgent: order.urgent,
    when,
    late,
    to: `/sales-orders/${encodeURIComponent(order.soNumber)}`,
  }
}

// 지연일수 (기준일이 오늘보다 며칠 전인지)
const lateDays = (date: string | null) =>
  date ? Math.max(daysBetween(date, today()), 0) : 0

function purchaseRow(order: PurchaseOrderSummary): TodoRow {
  return {
    key: order.poNumber,
    kind: '구매',
    number: order.poNumber,
    place: order.vendorName,
    summary: summaryOf(order),
    urgent: false,
    when: `${lateDays(order.expectedArrival)}일 지연`,
    late: true,
    to: `/purchase-orders/${encodeURIComponent(order.poNumber)}`,
  }
}

/**
 * 할 일 탭 3개 (승인 대기, 출고 대기, 도착 지연)
 * - 승인 대기, 출고 대기: 발주 요청 최신 7건
 * - 도착 지연: 도착 예정일이 지난 확정 구매주문 + 도착 희망일이 지난 배송 중 발주 요청, 지연이 긴 순
 */
export function useTodoTabs(branchName: (code: string) => string): TodoTab[] {
  const requested = useSalesOrders(salesListParams('REQUESTED'))
  const approved = useSalesOrders(salesListParams('APPROVED'))
  const shippedLate = useSalesOrders(
    salesListParams('SHIPPED', { delayed: true }),
  )
  const purchaseLate = usePurchaseOrders({
    status: 'CONFIRMED',
    delayed: true,
    page: 0,
    size: 20,
  })

  const lateRows = [
    ...(purchaseLate.data?.content ?? []).map((order) => ({
      row: purchaseRow(order),
      days: lateDays(order.expectedArrival),
    })),
    ...(shippedLate.data?.content ?? []).map((order) => {
      const days = lateDays(order.requestedDeliveryDate)
      return { row: salesRow(order, branchName, `${days}일 지연`, true), days }
    }),
  ]
    .sort((a, b) => b.days - a.days)
    .slice(0, TODO_ROWS)
    .map((item) => item.row)
  const lateQueries = [shippedLate, purchaseLate]

  return [
    {
      key: 'approve',
      label: '승인 대기',
      count: requested.data?.totalElements,
      rows: (requested.data?.content ?? [])
        .slice(0, TODO_ROWS)
        .map((order) =>
          salesRow(
            order,
            branchName,
            order.requestedAt ? `요청 ${toDateTime(order.requestedAt)}` : '-',
          ),
        ),
      isPending: requested.isPending,
      isError: requested.isError,
      refetch: () => void requested.refetch(),
      links: [
        { label: '승인 대기 전체 보기', to: '/sales-orders?status=REQUESTED' },
      ],
    },
    {
      key: 'ship',
      label: '출고 대기',
      count: approved.data?.totalElements,
      // 목록 응답에 승인일이 없어서 출고 기준이 되는 도착 희망일을 보여 줌
      rows: (approved.data?.content ?? [])
        .slice(0, TODO_ROWS)
        .map((order) =>
          salesRow(
            order,
            branchName,
            `도착 희망 ${order.requestedDeliveryDate ?? '-'}`,
            order.delayed,
          ),
        ),
      isPending: approved.isPending,
      isError: approved.isError,
      refetch: () => void approved.refetch(),
      links: [
        { label: '출고 대기 전체 보기', to: '/sales-orders?status=APPROVED' },
      ],
    },
    {
      key: 'delayed',
      label: '도착 지연',
      count:
        shippedLate.data && purchaseLate.data
          ? shippedLate.data.totalElements + purchaseLate.data.totalElements
          : undefined,
      rows: lateRows,
      isPending: lateQueries.some((query) => query.isPending),
      isError: lateQueries.some((query) => query.isError),
      refetch: () =>
        lateQueries
          .filter((query) => query.isError)
          .forEach((query) => void query.refetch()),
      links: [
        { label: '지연 발주 전체 보기', to: '/sales-orders?delayed=1' },
        {
          label: '확정 구매주문 보기',
          to: '/purchase-orders?status=CONFIRMED',
        },
      ],
    },
  ]
}
