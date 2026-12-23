// PO-02 구매주문 작성, PO-03e 수정 화면이 함께 쓰는 입력 영역 (기본 정보, 주문 품목)

import {
  CurrentStockCell,
  SafetyStockCell,
} from '@/features/inventory/ui/WarehouseStockCells'
import type { Item } from '@/features/item/model/types'
import { ItemPicker } from '@/features/item/ui/ItemPicker'
import { today } from '@/shared/lib/date'
import { formatNumber, formatQuantityByUnit } from '@/shared/lib/format'
import { Card } from '@/shared/ui/card/Card'
import { FormField } from '@/shared/ui/form-field/FormField'
import { Icon } from '@/shared/ui/icon/Icon'
import { Input } from '@/shared/ui/input/Input'
import { Select } from '@/shared/ui/select/Select'
import { Table, type TableColumn } from '@/shared/ui/table/Table'
import { Textarea } from '@/shared/ui/textarea/Textarea'
import {
  quantityOf,
  summarize,
  type DraftLine,
  type PurchaseOrderFormValues,
} from './purchaseOrderDraft'

// 품목은 1~100개 (서버 규칙)
const MAX_LINES = 100
// 수량 칸 최대 (6자리)
const MAX_QUANTITY = 999999

type Option = { value: string; label: string }

type PurchaseOrderFormProps = {
  values: PurchaseOrderFormValues
  onChange: (values: PurchaseOrderFormValues) => void
  vendorOptions: Option[]
  warehouseOptions: Option[]
  /** 넘기면 공급사를 고를 수 없고 이 이름만 보여줌 (수정 화면) */
  lockedVendorLabel?: string
  /** 저장이나 확정을 한 번 눌렀으면 빈 필수 칸에 오류 문구 */
  submitted?: boolean
}

/** 기본 정보 카드와 주문 품목 카드 (값은 화면이 들고 있음) */
export function PurchaseOrderForm({
  values,
  onChange,
  vendorOptions,
  warehouseOptions,
  lockedVendorLabel,
  submitted = false,
}: PurchaseOrderFormProps) {
  const { lines } = values
  const { quantities, totalAmount, errors } = summarize(values)
  // 칸 아래 오류 문구 (제출을 누른 뒤에만)
  const messageOf = (error: string | undefined) =>
    submitted && error ? { tone: 'error' as const, text: error } : undefined
  // 품목 오류: 수량 0은 빨간 칸과 함께 바로, 품목 없음은 제출을 누른 뒤
  const linesError =
    errors.lines && (submitted || lines.length > 0) ? errors.lines : undefined

  const change = (changes: Partial<PurchaseOrderFormValues>) =>
    onChange({ ...values, ...changes })

  // 같은 부품을 다시 고르면 새 줄 대신 수량을 1 더함 (수량 칸 6자리까지)
  const addItem = (item: Item) => {
    if (lines.some((line) => line.sku === item.sku)) {
      change({
        lines: lines.map((line) =>
          line.sku === item.sku
            ? {
                ...line,
                quantity: String(Math.min(quantityOf(line) + 1, MAX_QUANTITY)),
              }
            : line,
        ),
      })
      return
    }
    if (lines.length >= MAX_LINES) return
    change({
      lines: [
        ...lines,
        {
          sku: item.sku,
          name: item.name,
          unit: item.unit,
          unitPrice: item.unitPrice,
          quantity: '1',
        },
      ],
    })
  }

  const changeQuantity = (sku: string, value: string) =>
    change({
      lines: lines.map((line) =>
        // 숫자만 남김 (수량은 1 이상의 정수)
        line.sku === sku
          ? { ...line, quantity: value.replace(/\D/g, '') }
          : line,
      ),
    })

  const removeLine = (sku: string) =>
    change({ lines: lines.filter((line) => line.sku !== sku) })

  const columns: TableColumn<DraftLine>[] = [
    {
      key: 'item',
      header: '부품',
      width: 260,
      render: (line) => (
        <div className="flex flex-col">
          <span>{line.name}</span>
          <span className="text-caption text-sub">{line.sku}</span>
        </div>
      ),
      footer: `합계 (부가세 별도), ${lines.length}개 품목`,
    },
    { key: 'unit', header: '단위', width: 64, render: (line) => line.unit },
    {
      key: 'quantity',
      header: '수량',
      width: 108,
      align: 'right',
      render: (line) => (
        <Input
          value={line.quantity}
          onChange={(event) => changeQuantity(line.sku, event.target.value)}
          align="right"
          inputMode="numeric"
          maxLength={6}
          placeholder="0"
          aria-label={`${line.name} 수량`}
          invalid={quantityOf(line) < 1}
        />
      ),
      // 단위가 다른 수량은 더하지 않고 단위별로 한 줄에 (예: 2 EA, 2 SET)
      footer: (
        <span className="whitespace-nowrap">
          {formatQuantityByUnit(quantities)}
        </span>
      ),
    },
    // 고른 입고 창고의 재고 (얼마나 주문할지 정할 때 참고, 창고를 고르기 전에는 -)
    {
      key: 'current',
      header: '현재고',
      width: 140,
      align: 'right',
      render: (line) => (
        <CurrentStockCell
          sku={line.sku}
          unit={line.unit}
          warehouseCode={values.warehouseCode}
        />
      ),
    },
    {
      key: 'safety',
      header: '안전재고',
      width: 88,
      // 좁은 화면에서는 숨김 (부족하면 현재고 칸에 부족 수량이 함께 보임)
      hideBelow: 'xl',
      align: 'right',
      render: (line) => (
        <SafetyStockCell
          sku={line.sku}
          unit={line.unit}
          warehouseCode={values.warehouseCode}
        />
      ),
    },
    {
      key: 'unitPrice',
      header: '단가 (원)',
      width: 110,
      align: 'right',
      render: (line) => formatNumber(line.unitPrice),
    },
    {
      key: 'amount',
      header: '금액 (원)',
      width: 130,
      align: 'right',
      render: (line) => formatNumber(line.unitPrice * quantityOf(line)),
      footer: formatNumber(totalAmount),
    },
    {
      key: 'remove',
      header: '삭제',
      width: 48,
      render: (line) => (
        <button
          type="button"
          aria-label={`${line.name} 삭제`}
          onClick={() => removeLine(line.sku)}
          className="flex size-7 items-center justify-center rounded-badge text-sub hover:bg-fog hover:text-red-fg"
        >
          <Icon name="trash" size={15} />
        </button>
      ),
    },
  ]

  return (
    <>
      <Card title="기본 정보">
        <div className="grid grid-cols-3 gap-4">
          {lockedVendorLabel ? (
            <FormField
              label="공급사"
              help="공급사를 바꾸려면 취소하고 다시 작성하세요."
            >
              <Input value={lockedVendorLabel} disabled />
            </FormField>
          ) : (
            <FormField
              label="공급사"
              required
              help="활성 공급사만 표시됩니다."
              message={messageOf(errors.vendorCode)}
            >
              <Select
                options={vendorOptions}
                value={values.vendorCode}
                onChange={(value) => change({ vendorCode: value })}
                placeholder="선택"
              />
            </FormField>
          )}
          <FormField
            label="입고 창고"
            required
            message={messageOf(errors.warehouseCode)}
          >
            <Select
              options={warehouseOptions}
              value={values.warehouseCode}
              onChange={(value) => change({ warehouseCode: value })}
              placeholder="선택"
            />
          </FormField>
          <FormField
            label="납기 희망일"
            required
            message={messageOf(errors.expectedArrival)}
          >
            <Input
              type="date"
              value={values.expectedArrival}
              // 오늘(한국 시간)부터 고를 수 있음
              min={today()}
              onChange={(event) =>
                change({ expectedArrival: event.target.value })
              }
            />
          </FormField>
        </div>
        <FormField
          label="메모"
          help="배송 요청사항, 결제 조건 등을 적습니다. 공급사에 전달되는 발주서에 함께 표시됩니다."
        >
          <Textarea
            value={values.note}
            onChange={(event) => change({ note: event.target.value })}
            maxLength={500}
            rows={3}
          />
        </FormField>
      </Card>

      {/* 검색 칸은 제목 옆에 고정 (품목이 늘어도 자리가 그대로) */}
      <Card
        title="주문 품목"
        right={
          <div className="w-96 max-w-full">
            <ItemPicker
              onPick={addItem}
              keepOpen
              addedQuantities={Object.fromEntries(
                lines.map((line) => [line.sku, quantityOf(line)]),
              )}
            />
          </div>
        }
      >
        <Table
          columns={columns}
          rows={lines}
          rowKey={(line) => line.sku}
          empty="위 검색 칸에서 부품을 찾아 추가하세요."
        />
        {linesError && (
          <p className="text-caption text-red-fg" role="alert">
            {linesError}
          </p>
        )}
        <p className="text-caption text-sub">
          부품을 고른 뒤에도 목록이 열려 있어 이어서 고를 수 있고, 같은 부품을
          다시 누르면 수량이 1씩 늘어납니다. 단위와 단가는 부품을 고르면
          자동으로 채워지고, 단가는 작성 시점의 단가로 고정됩니다.
        </p>
      </Card>
    </>
  )
}
