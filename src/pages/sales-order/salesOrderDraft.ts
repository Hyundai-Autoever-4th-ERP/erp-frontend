// 발주 요청 작성 화면의 입력 값과 계산 (임시저장한 요청서 수정 화면에서도 씀)

import type {
  CreateSalesOrderInput,
  SalesOrderDetail,
  SalesOrderPriority,
  UpdateSalesOrderInput,
} from '@/features/sales/model/types'
import { addDays, today } from '@/shared/lib/date'
import { formatQuantityByUnit } from '@/shared/lib/format'

// 최대 품목 수 (워크북 권장 50줄, 서버는 100개까지)
export const MAX_LINES = 50
// 도착 희망일은 오늘부터 60일 이후까지 (서버도 같은 범위)
export const MAX_DAYS_AHEAD = 60
export const MAX_NOTE = 500

/** 요청 품목 한 줄 - 부품을 고를 때 이름, 단위, 단가를 같이 담아 둠 (화면 표시용) */
export type SalesOrderDraftLine = {
  sku: string
  name: string
  unit: string
  unitPrice: number
  /** 입력 중인 수량 (빈 칸이 될 수 있어서 문자열) */
  quantity: string
  priority: SalesOrderPriority
}

export type SalesOrderFormValues = {
  requestedDeliveryDate: string
  note: string
  lines: SalesOrderDraftLine[]
}

export const EMPTY_SALES_ORDER_FORM: SalesOrderFormValues = {
  requestedDeliveryDate: '',
  note: '',
  lines: [],
}

export const quantityOf = (line: SalesOrderDraftLine) =>
  Number(line.quantity) || 0

/** 도착 희망일 오류 (없으면 undefined) */
export function deliveryDateError(value: string) {
  if (value === '') return '도착 희망일을 고르세요.'
  if (value < today()) return '오늘 이후 날짜를 고르세요.'
  const max = addDays(today(), MAX_DAYS_AHEAD)
  if (value > max) {
    return `오늘부터 ${MAX_DAYS_AHEAD}일 이후(${max})까지 고를 수 있습니다.`
  }
  return undefined
}

/** 합계, 확인 모달 요약, 저장할 수 있는지 */
export function summarize(values: SalesOrderFormValues) {
  const { lines } = values
  // 단위가 다르면 따로 셈 (예: 2 EA, 1 SET)
  const quantities = lines.map((line) => ({
    unit: line.unit,
    quantity: quantityOf(line),
  }))
  const totalAmount = lines.reduce(
    (sum, line) => sum + line.unitPrice * quantityOf(line),
    0,
  )
  const urgentCount = lines.filter((line) => line.priority === 'URGENT').length
  const lineSummary = [
    `${lines.length}개 품목`,
    formatQuantityByUnit(quantities),
  ]
    .filter(Boolean)
    .join(', ')
  const dateError = deliveryDateError(values.requestedDeliveryDate)
  // 서버는 임시저장도 같은 규칙으로 검사함 (날짜, 품목 1줄 이상, 수량 1 이상)
  const valid =
    dateError === undefined &&
    lines.length > 0 &&
    lines.every((line) => quantityOf(line) >= 1)
  return { quantities, totalAmount, urgentCount, lineSummary, dateError, valid }
}

/** 서버로 보낼 값 (SKU, 수량, 우선순위만) */
export function toInput(values: SalesOrderFormValues): CreateSalesOrderInput {
  return {
    requestedDeliveryDate: values.requestedDeliveryDate,
    note: values.note.trim() || undefined,
    lines: values.lines.map((line) => ({
      sku: line.sku,
      quantity: quantityOf(line),
      priority: line.priority,
    })),
  }
}

/** 상세 응답을 입력 값으로 (이름, 단위, 단가는 처음 저장한 값) */
export function fromDetail(order: SalesOrderDetail): SalesOrderFormValues {
  return {
    requestedDeliveryDate: order.requestedDeliveryDate ?? '',
    note: order.note ?? '',
    lines: order.lines.map((line) => ({
      sku: line.sku,
      name: line.name,
      unit: line.unit ?? '',
      unitPrice: line.unitPrice,
      quantity: String(line.quantity),
      priority: line.priority,
    })),
  }
}

// 품목 비교용 문자열 (SKU, 수량, 우선순위가 순서대로 같으면 안 바뀐 것)
const linesKey = (values: SalesOrderFormValues) =>
  values.lines
    .map((line) => `${line.sku}:${quantityOf(line)}:${line.priority}`)
    .join(',')

/** 처음 값과 비교해 바뀐 항목만 모음 (PATCH는 보낸 항목만 바뀜) */
export function toChanges(
  initial: SalesOrderFormValues,
  values: SalesOrderFormValues,
): UpdateSalesOrderInput {
  const changes: UpdateSalesOrderInput = {}
  if (values.requestedDeliveryDate !== initial.requestedDeliveryDate) {
    changes.requestedDeliveryDate = values.requestedDeliveryDate
  }
  // 메모를 다 지우면 ''을 보내서 서버에서도 지움
  if (values.note.trim() !== initial.note.trim()) {
    changes.note = values.note.trim()
  }
  if (linesKey(values) !== linesKey(initial)) {
    changes.lines = toInput(values).lines
  }
  return changes
}
