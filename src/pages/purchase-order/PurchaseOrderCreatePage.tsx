// PO-02 구매 등록

import { useWarehouses } from '@/features/inventory/api/warehouses'
import type { Item } from '@/features/item/model/types'
import { ItemPicker } from '@/features/item/ui/ItemPicker'
import { PurchaseOrderConfirmModal } from '@/features/procurement/ui/PurchaseOrderConfirmModal'
import { useCreatePurchaseOrder } from '@/features/procurement/api/purchaseOrders'
import { useVendors } from '@/features/procurement/api/vendors'
import type { CreatePurchaseOrderInput } from '@/features/procurement/model/types'
import { ApiError } from '@/shared/api/client'
import { today } from '@/shared/lib/date'
import { formatNumber } from '@/shared/lib/format'
import { Breadcrumb } from '@/shared/ui/breadcrumb/Breadcrumb'
import { Button } from '@/shared/ui/button/Button'
import { Card } from '@/shared/ui/card/Card'
import { FormField } from '@/shared/ui/form-field/FormField'
import { Icon } from '@/shared/ui/icon/Icon'
import { Input } from '@/shared/ui/input/Input'
import { Notice } from '@/shared/ui/notice/Notice'
import { PageHeader } from '@/shared/ui/page-header/PageHeader'
import { Select } from '@/shared/ui/select/Select'
import { Table, type TableColumn } from '@/shared/ui/table/Table'
import { Textarea } from '@/shared/ui/textarea/Textarea'
import { toast } from '@/shared/ui/toast/toastStore'
import { useState } from 'react'
import { useNavigate } from 'react-router'

// 품목은 1~100개
const MAX_LINES = 100

/** 주문 품목 한 줄 - 부품 선택 시 이름, 단위, 단가 같이 담아 둠 */
type DraftLine = {
  sku: string
  name: string
  unit: string
  unitPrice: number
  /** 입력 중인 수량 */
  quantity: string // 빈 칸이 될 수 있어서 문자열로 처리
}

export function PurchaseOrderCreatePage() {
  const navigate = useNavigate()
  const [vendorCode, setVendorCode] = useState('')
  const [warehouseCode, setWarehouseCode] = useState('')
  const [expectedArrival, setExpectedArrival] = useState('')
  const [note, setNote] = useState('')
  const [lines, setLines] = useState<DraftLine[]>([])
  const [error, setError] = useState<ApiError>()
  // 확정 확인 모달 열림
  const [confirming, setConfirming] = useState(false)
  const createPurchaseOrder = useCreatePurchaseOrder()

  // 새 구매주문에는 활성 공급사, 활성 본사 창고만 고를 수 있음
  const vendors = useVendors({ active: true, page: 0, size: 100 })
  const { data: warehouse = [] } = useWarehouses()
  const vendorOptions = (vendors.data?.content ?? []).map((vendor) => ({
    value: vendor.code,
    label: `${vendor.name} (${vendor.code})`,
  }))
  const warehouseOptions = warehouse
    .filter((warehouse) => warehouse.type === 'HQ' && warehouse.active)
    .map((warehouse) => ({ value: warehouse.code, label: warehouse.name }))

  const quantityOf = (line: DraftLine) => Number(line.quantity) || 0
  const totalQuantity = lines.reduce((sum, line) => sum + quantityOf(line), 0)
  const totalAmount = lines.reduce(
    (sum, line) => sum + line.unitPrice * quantityOf(line),
    0,
  )
  const filled =
    vendorCode !== '' &&
    warehouseCode !== '' &&
    expectedArrival !== '' &&
    lines.length > 0 &&
    lines.every((line) => quantityOf(line) >= 1)

  const input: CreatePurchaseOrderInput = {
    vendorCode,
    targetWarehouseCode: warehouseCode,
    expectedArrival,
    note: note.trim() || undefined,
    lines: lines.map((line) => ({
      sku: line.sku,
      quantity: quantityOf(line),
    })),
  }

  // 입력 고치면 지난 저장 오류 삭제
  const clearError = () => setError(undefined)

  // 같은 부품을 다시 고르면 세 줄 대신 수량을 1 더함
  const addItem = (item: Item) => {
    clearError()
    setLines((prev) => {
      const found = prev.find((line) => line.sku === item.sku)
      if (found) {
        return prev.map((line) =>
          line === found
            ? { ...line, quantity: String(quantityOf(line) + 1) }
            : line,
        )
      }
      if (prev.length >= MAX_LINES) return prev
      return [
        ...prev,
        {
          sku: item.sku,
          name: item.name,
          unit: item.unit,
          unitPrice: item.unitPrice,
          quantity: '1',
        },
      ]
    })
  }

  const changeQuantity = (sku: string, value: string) => {
    clearError()
    // 숫자만 남김 (수량은 1 이상 정수)
    const digits = value.replace(/\D/g, '')
    setLines((prev) =>
      prev.map((line) =>
        line.sku === sku ? { ...line, quantity: digits } : line,
      ),
    )
  }

  const removeLine = (sku: string) => {
    clearError()
    setLines((prev) => prev.filter((line) => line.sku !== sku))
  }

  // 임시 저장: 작성 중으로 저장하고 목록으로
  const saveDraft = () => {
    if (!filled || createPurchaseOrder.isPending) return
    createPurchaseOrder.mutate(input, {
      onSuccess: (order) => {
        toast.success(`${order.poNumber} 구매주문을 임시 저장했습니다.`)
        navigate('/purchase-orders')
      },
      onError: (err) =>
        setError(
          err instanceof ApiError
            ? err
            : new ApiError('UNKNOWN', '저장하지 못했습니다. 다시 시도하세요.'),
        ),
    })
  }

  // 확정 모달에 보여 줄 품목 요약 (예: 2개 품목, 50 SET, 100 EA)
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

  const columns: TableColumn<DraftLine>[] = [
    {
      key: 'item',
      header: '부품',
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
      footer: formatNumber(totalQuantity),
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
      <Breadcrumb
        items={[
          { label: '구매주문(PO)', to: '/purchase-orders' },
          { label: '새 구매주문' },
        ]}
      />
      <PageHeader
        title="새 구매주문"
        description="임시 저장하면 작성 중으로 남고, 확정하면 공급사에 전달됩니다."
      />

      {error && <Notice tone="danger">{error.message}</Notice>}

      <Card title="기본 정보">
        <div className="grid grid-cols-3 gap-4">
          <FormField label="공급사" required help="활성 공급사만 표시됩니다.">
            <Select
              options={vendorOptions}
              value={vendorCode}
              onChange={(value) => {
                setVendorCode(value)
                clearError()
              }}
              placeholder="선택"
            />
          </FormField>
          <FormField label="입고 창고" required>
            <Select
              options={warehouseOptions}
              value={warehouseCode}
              onChange={(value) => {
                setWarehouseCode(value)
                clearError()
              }}
              placeholder="선택"
            />
          </FormField>
          <FormField label="납기 희망일" required>
            <Input
              type="date"
              value={expectedArrival}
              // 오늘(한국 시간)부터 고를 수 있음
              min={today()}
              onChange={(event) => {
                setExpectedArrival(event.target.value)
                clearError()
              }}
            />
          </FormField>
        </div>
        <FormField
          label="메모"
          help="배송 요청사항, 결제 조건 등을 적습니다. 공급사에 전달되는 발주서에 함께 표시됩니다."
        >
          <Textarea
            value={note}
            onChange={(event) => {
              setNote(event.target.value)
              clearError()
            }}
            maxLength={500}
            rows={3}
          />
        </FormField>
      </Card>

      <Card title="주문 품목" right="단가는 작성 시점의 단가로 고정됩니다.">
        <Table
          columns={columns}
          rows={lines}
          rowKey={(line) => line.sku}
          empty="아래에서 부품을 검색해 추가하세요."
        />
        <div className="w-105 max-w-full">
          <ItemPicker onPick={addItem} />
        </div>
        <p className="text-caption text-sub">
          같은 부품을 다시 추가하면 수량이 합산됩니다. 단위와 단가는 부품을
          고르면 자동으로 채워집니다.
        </p>
      </Card>

      <div className="flex justify-end gap-2">
        <Button
          onClick={() => navigate('/purchase-orders')}
          disabled={createPurchaseOrder.isPending}
        >
          취소
        </Button>
        <Button
          onClick={saveDraft}
          disabled={!filled}
          busy={createPurchaseOrder.isPending}
        >
          임시 저장
        </Button>
        <Button
          variant="primary"
          onClick={() => {
            clearError()
            setConfirming(true)
          }}
          disabled={!filled || createPurchaseOrder.isPending}
        >
          확정
        </Button>
      </div>

      {confirming && (
        <PurchaseOrderConfirmModal
          input={input}
          vendorLabel={
            vendorOptions.find((option) => option.value === vendorCode)
              ?.label ?? vendorCode
          }
          warehouseLabel={
            warehouseOptions.find((option) => option.value === warehouseCode)
              ?.label ?? warehouseCode
          }
          lineSummary={lineSummary}
          totalAmount={totalAmount}
          onClose={() => setConfirming(false)}
        />
      )}
    </>
  )
}
