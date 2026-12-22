// 대시보드 상단 KPI 카드 정의 (안내북 DA-01 KPI 카드 8개), 카드를 더하려면 목록에 한 항목 추가

import type { DashboardStockKpi } from '@/features/inventory/model/types'
import type { PurchaseOrderKpi } from '@/features/procurement/model/types'
import type { SalesOrderKpi } from '@/features/sales/model/types'
import { addDays, today } from '@/shared/lib/date'
import { formatNumber } from '@/shared/lib/format'

/** 도메인별 KPI 응답 (불러오는 중이거나 실패하면 비어 있음) */
export type KpiData = {
  stock?: DashboardStockKpi
  purchase?: PurchaseOrderKpi
  sales?: SalesOrderKpi
}

export type KpiDomain = keyof KpiData

export type KpiCardDef = {
  key: string
  /** 이 카드의 숫자를 주는 도메인 (그 도메인이 실패하면 이 카드만 -) */
  domain: KpiDomain
  label: string
  value: (data: KpiData) => number | null | undefined
  sub: (data: KpiData) => string
  /** 설명 글자 색 (red: 주의, blue: 처리할 일 있음) */
  tone?: (data: KpiData) => 'red' | 'blue' | undefined
  /** 누르면 이동할 곳 (필터 포함) */
  to: () => string
}

const count = (value: number | undefined) =>
  value === undefined ? '' : formatNumber(value)

export const KPI_CARDS: KpiCardDef[] = [
  {
    key: 'totalSku',
    domain: 'stock',
    label: '총 SKU',
    value: (data) => data.stock?.totalSkuCount,
    // 재고 조회의 총 SKU (재고가 등록된 부품만)와 기준이 달라 출처를 밝힘
    sub: () => '부품 마스터의 활성 부품',
    to: () => '/items?status=ACTIVE',
  },
  {
    key: 'lowStock',
    domain: 'stock',
    label: '부족 재고',
    value: (data) => data.stock?.lowStockCount,
    // 재고 조회의 부족 재고는 창고별 건수라 단위를 밝힘
    sub: () => '안전재고 미만, SKU 수',
    tone: (data) => (data.stock?.lowStockCount ? 'red' : undefined),
    to: () => '/inventory?status=WARN',
  },
  {
    key: 'outOfStock',
    domain: 'stock',
    label: '무재고',
    value: (data) => data.stock?.outOfStockCount,
    sub: () => '현재고 0, SKU 수',
    tone: (data) => (data.stock?.outOfStockCount ? 'red' : undefined),
    to: () => '/inventory?status=GONE',
  },
  {
    key: 'recentAdjust',
    domain: 'stock',
    label: '최근 7일 조정',
    value: (data) => data.stock?.recentAdjustmentCount,
    sub: () => '오늘 포함 7일',
    // 오늘 포함 7일의 조정 이력
    to: () => `/inventory/history?types=ADJUST&from=${addDays(today(), -6)}`,
  },
  {
    key: 'activePurchase',
    domain: 'purchase',
    label: '진행 중 구매 PO',
    value: (data) =>
      data.purchase && data.purchase.draft + data.purchase.confirmed,
    sub: (data) =>
      data.purchase
        ? `작성 중 ${count(data.purchase.draft)}, 확정 ${count(data.purchase.confirmed)}`
        : '',
    to: () => '/purchase-orders',
  },
  {
    key: 'arrivingPurchase',
    domain: 'purchase',
    label: '도착 예정 PO',
    value: (data) => data.purchase?.confirmed,
    sub: (data) =>
      data.purchase?.delayed
        ? `지연 ${count(data.purchase.delayed)}건`
        : '확정, 입고 대기',
    tone: (data) => (data.purchase?.delayed ? 'red' : undefined),
    to: () => '/purchase-orders?status=CONFIRMED',
  },
  {
    key: 'requestedSales',
    domain: 'sales',
    label: '승인 대기 중인 발주',
    value: (data) => data.sales?.requested,
    sub: () => '본사 검토가 필요한 요청',
    tone: (data) => (data.sales?.requested ? 'blue' : undefined),
    to: () => '/sales-orders?status=REQUESTED',
  },
  {
    key: 'approvedSales',
    domain: 'sales',
    label: '출고 대기 중인 발주',
    value: (data) => data.sales?.approved,
    sub: () => '승인 완료, 출고 전',
    tone: (data) => (data.sales?.approved ? 'blue' : undefined),
    to: () => '/sales-orders?status=APPROVED',
  },
]
