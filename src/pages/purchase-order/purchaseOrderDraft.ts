// 구매주문 작성, 수정 화면이 함께 쓰는 입력 값과 계산

import { useWarehouses } from '@/features/inventory/api/warehouses'
import { useVendors } from '@/features/procurement/api/vendors'
import { formatQuantityByUnit } from '@/shared/lib/format'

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

/** 합계와 모달에 보여 줄 요약, 칸별 오류 (제출을 누르면 보여 줌), 필수 값이 다 찼는지 */
export function summarize(values: PurchaseOrderFormValues) {
  const { lines } = values
  const totalAmount = lines.reduce(
    (sum, line) => sum + line.unitPrice * quantityOf(line),
    0,
  )

  // 단위가 다르면 따로 셈 (예: 2개 품목, 50 SET, 100 EA)
  const quantities = lines.map((line) => ({
    unit: line.unit,
    quantity: quantityOf(line),
  }))
  const lineSummary = [
    `${lines.length}개 품목`,
    formatQuantityByUnit(quantities),
  ]
    .filter(Boolean)
    .join(', ')

  const errors = {
    vendorCode: values.vendorCode === '' ? '공급사를 고르세요.' : undefined,
    warehouseCode:
      values.warehouseCode === '' ? '입고 창고를 고르세요.' : undefined,
    expectedArrival:
      values.expectedArrival === '' ? '납기 희망일을 고르세요.' : undefined,
    lines:
      lines.length === 0
        ? '주문할 부품을 1개 이상 추가하세요.'
        : lines.some((line) => quantityOf(line) < 1)
          ? '수량은 1 이상 입력하세요.'
          : undefined,
  }
  const filled = Object.values(errors).every((error) => error === undefined)

  return { quantities, totalAmount, lineSummary, errors, filled }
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
