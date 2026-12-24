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

/** 카드 줄: 재고 현황, 구매와 발주 (줄마다 제목) */
export type KpiGroup = 'stock' | 'order'

export const KPI_GROUP_TITLE: Record<KpiGroup, string> = {
  stock: '재고 현황',
  order: '구매와 발주',
}

export type KpiCardDef = {
  key: string
  group: KpiGroup
  /** 이 카드의 숫자를 주는 도메인 (그 도메인이 실패하면 이 카드만 -) */
  domain: KpiDomain
  label: string
  value: (data: KpiData) => number | null | undefined
  /** 숫자 뒤 단위 (예: 건, / 41 SKU) */
  unit: (data: KpiData) => string
  /** 숫자 색 (문제가 있을 때만 red, 0이면 기본색) */
  valueTone?: (data: KpiData) => 'red' | undefined
  sub: (data: KpiData) => string
  /** 설명 글자 색 (red: 주의) */
  tone?: (data: KpiData) => 'red' | undefined
  /** 누르면 이동할 곳 (필터 포함) */
  to: () => string
}

const count = (value: number | undefined) =>
  value === undefined ? '' : formatNumber(value)

// 부족, 무재고의 분모: 활성 부품 수 (부품 서비스 장애로 없으면 단위만)
const ofTotalSku = (data: KpiData) =>
  data.stock?.totalSkuCount == null
    ? 'SKU'
    : `/ ${formatNumber(data.stock.totalSkuCount)} SKU`

// 0보다 크면 빨간 숫자 (0이면 기본색이라 색이 문제를 뜻하게)
const redIfAny = (value: number | undefined) => (value ? 'red' : undefined)

export const KPI_CARDS: KpiCardDef[] = [
  {
    key: 'totalSku',
    group: 'stock',
    domain: 'stock',
    label: '총 SKU',
    value: (data) => data.stock?.totalSkuCount,
    unit: () => 'SKU',
    // 재고 조회의 총 SKU (재고가 등록된 부품만)와 기준이 달라 출처를 밝힘
    sub: () => '부품 마스터의 활성 부품',
    to: () => '/items?status=ACTIVE',
  },
  {
    key: 'lowStock',
    group: 'stock',
    domain: 'stock',
    label: '부족 재고',
    value: (data) => data.stock?.lowStockCount,
    // 재고 조회의 부족 재고는 창고별 건수라, 여기는 SKU 수임을 단위로 밝힘
    unit: ofTotalSku,
    valueTone: (data) => redIfAny(data.stock?.lowStockCount),
    sub: () => '안전재고 미만',
    to: () => '/inventory?status=WARN',
  },
  {
    key: 'outOfStock',
    group: 'stock',
    domain: 'stock',
    label: '무재고',
    value: (data) => data.stock?.outOfStockCount,
    unit: ofTotalSku,
    valueTone: (data) => redIfAny(data.stock?.outOfStockCount),
    sub: () => '현재고 0',
    to: () => '/inventory?status=GONE',
  },
  {
    key: 'recentAdjust',
    group: 'stock',
    domain: 'stock',
    label: '최근 7일 조정',
    value: (data) => data.stock?.recentAdjustmentCount,
    unit: () => '건',
    sub: () => '오늘 포함 7일',
    // 오늘 포함 7일의 조정 이력
    to: () => `/inventory/history?types=ADJUST&from=${addDays(today(), -6)}`,
  },
  {
    key: 'activePurchase',
    group: 'order',
    domain: 'purchase',
    label: '진행 중 구매 PO',
    value: (data) =>
      data.purchase && data.purchase.draft + data.purchase.confirmed,
    unit: () => '건',
    sub: (data) =>
      data.purchase
        ? `작성 중 ${count(data.purchase.draft)}, 확정 ${count(data.purchase.confirmed)}`
        : '',
    to: () => '/purchase-orders',
  },
  {
    key: 'arrivingPurchase',
    group: 'order',
    domain: 'purchase',
    label: '도착 예정 PO',
    value: (data) => data.purchase?.confirmed,
    unit: () => '건',
    sub: (data) =>
      data.purchase?.delayed
        ? `지연 ${count(data.purchase.delayed)}건`
        : '확정, 입고 대기',
    tone: (data) => redIfAny(data.purchase?.delayed),
    to: () => '/purchase-orders?status=CONFIRMED',
  },
  {
    key: 'requestedSales',
    group: 'order',
    domain: 'sales',
    label: '승인 대기 중인 발주',
    value: (data) => data.sales?.requested,
    unit: () => '건',
    sub: () => '본사 검토가 필요한 요청',
    to: () => '/sales-orders?status=REQUESTED',
  },
  {
    key: 'approvedSales',
    group: 'order',
    domain: 'sales',
    label: '출고 대기 중인 발주',
    value: (data) => data.sales?.approved,
    unit: () => '건',
    sub: () => '승인 완료, 출고 전',
    to: () => '/sales-orders?status=APPROVED',
  },
]
