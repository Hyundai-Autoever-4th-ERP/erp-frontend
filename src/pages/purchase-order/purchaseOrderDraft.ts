// 구매주문 작성, 수정 화면이 함께 쓰는 입력 값과 계산

import { useWarehouses } from '@/features/inventory/api/warehouses'
import { useVendors } from '@/features/procurement/api/vendors'
import { formatNumber } from '@/shared/lib/format'

/** 주문 품목 한 줄 - 부품을 고를 때 이름, 단위, 단가를 같이 담아 둠 (화면 표시용) */
export type DraftLine = {
  sku: string
  name: string
  unit: string
  unitPrice: number
  /** 입력 중인 수량 (빈 칸이 될 수 있어서 문자열) */
  quantity: string
}

/** 입력 영역의 값 전체 */
export type PurchaseOrderFormValues = {
  vendorCode: string
  warehouseCode: string
  expectedArrival: string
  note: string
  lines: DraftLine[]
}

export const EMPTY_FORM: PurchaseOrderFormValues = {
  vendorCode: '',
  warehouseCode: '',
  expectedArrival: '',
  note: '',
  lines: [],
}

export const quantityOf = (line: DraftLine) => Number(line.quantity) || 0

/** 서버로 보낼 품목 (SKU와 수량만) */
export const toLineInputs = (lines: DraftLine[]) =>
  lines.map((line) => ({ sku: line.sku, quantity: quantityOf(line) }))

/** 합계와 모달에 보여 줄 요약, 필수 값이 다 찼는지 */
export function summarize(values: PurchaseOrderFormValues) {
  const { lines } = values
  const totalQuantity = lines.reduce((sum, line) => sum + quantityOf(line), 0)
  const totalAmount = lines.reduce(
    (sum, line) => sum + line.unitPrice * quantityOf(line),
    0,
  )

  // 예: 2개 품목, 50 SET, 100 EA
  const unitTotals = new Map<string, number>()
  for (const line of lines) {
    unitTotals.set(
      line.unit,
      (unitTotals.get(line.unit) ?? 0) + quantityOf(line),
    )
  }
  const lineSummary = [
    `${lines.length}개 품목`,
    ...[...unitTotals].map(
      ([unit, quantity]) => `${formatNumber(quantity)} ${unit}`,
    ),
  ].join(', ')

  const filled =
    values.vendorCode !== '' &&
    values.warehouseCode !== '' &&
    values.expectedArrival !== '' &&
    lines.length > 0 &&
    lines.every((line) => quantityOf(line) >= 1)

  return { totalQuantity, totalAmount, lineSummary, filled }
}

/**
 * 공급사, 입고 창고 선택지
 * - 활성 공급사, 활성 본사 창고만
 * - keepWarehouse: 수정 화면에서 원래 고른 창고는 비활성이 돼도 남겨 둠
 */
export function usePurchaseOrderOptions(keepWarehouse?: string) {
  const vendors = useVendors({ active: true, page: 0, size: 100 })
  const { data: warehouses = [] } = useWarehouses()
  const vendorOptions = (vendors.data?.content ?? []).map((vendor) => ({
    value: vendor.code,
    label: `${vendor.name} (${vendor.code})`,
  }))
  const warehouseOptions = warehouses
    .filter(
      (warehouse) =>
        warehouse.type === 'HQ' &&
        (warehouse.active || warehouse.code === keepWarehouse),
    )
    .map((warehouse) => ({ value: warehouse.code, label: warehouse.name }))
  return { vendorOptions, warehouseOptions }
}
