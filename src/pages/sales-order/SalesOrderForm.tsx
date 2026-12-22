import { useItemStock } from '@/features/inventory/api/stocks'
import type { Item } from '@/features/item/model/types'
import { ItemPicker } from '@/features/item/ui/ItemPicker'
import { SO_PRIORITY_LABEL } from '@/features/sales/model/labels'
import { ApiError } from '@/shared/api/client'
import { addDays, today } from '@/shared/lib/date'
import { formatNumber, formatQuantityByUnit } from '@/shared/lib/format'
import { Card } from '@/shared/ui/card/Card'
import { FormField } from '@/shared/ui/form-field/FormField'
import { Icon } from '@/shared/ui/icon/Icon'
import { Input } from '@/shared/ui/input/Input'
import { Notice } from '@/shared/ui/notice/Notice'
import { Select } from '@/shared/ui/select/Select'
import { Table, type TableColumn } from '@/shared/ui/table/Table'
import { Textarea } from '@/shared/ui/textarea/Textarea'
import {
  MAX_DAYS_AHEAD,
  MAX_LINES,
  MAX_NOTE,
  quantityOf,
  summarize,
  type SalesOrderDraftLine,
  type SalesOrderFormValues,
} from './salesOrderDraft'

const PRIORITY_OPTIONS = (['NORMAL', 'URGENT'] as const).map((value) => ({
  value,
  label: SO_PRIORITY_LABEL[value],
}))
// 수량 칸 최대 (6자리)
const MAX_QUANTITY = 999999

/**
 * 줄마다 내 지점 창고의 현재고, 안전재고 (재고 조회 API, 지점은 자기 창고만 받음)
 * - 이 창고에 재고가 없던 부품이면 0, 안전재고 0은 미설정
 */
type BranchStock =
  | { state: 'loading' }
  | { state: 'failed' }
  | { state: 'ready'; current: number; safety: number }

function useBranchStock(sku: string, warehouseCode: string): BranchStock {
  const { data, error, isPending } = useItemStock(sku)
  const notFound = error instanceof ApiError && error.status === 404
  const stock = data?.warehouses.find(
    (warehouse) => warehouse.warehouseCode === warehouseCode,
  )
  if (isPending) return { state: 'loading' }
  if (error && !notFound) return { state: 'failed' }
  return {
    state: 'ready',
    current: stock?.currentStock ?? 0,
    safety: stock?.safetyStock ?? 0,
  }
}

function CurrentStockCell({
  line,
  warehouseCode,
}: {
  line: SalesOrderDraftLine
  warehouseCode: string
}) {
  const stock = useBranchStock(line.sku, warehouseCode)
  if (stock.state === 'loading') return <span className="text-ter">-</span>
  if (stock.state === 'failed') {
    return <span className="text-caption text-ter">불러오지 못함</span>
  }
  const short = stock.safety > 0 && stock.current < stock.safety
  return (
    <div className="flex flex-col items-end">
      <span className={short ? 'font-medium text-red-fg' : undefined}>
        {formatNumber(stock.current)} {line.unit}
      </span>
      {/* 안전재고보다 적으면 회복에 필요한 수량을 회색으로 안내 */}
      {short && (
        <span className="text-caption whitespace-nowrap text-sub">
          안전재고까지 {formatNumber(stock.safety - stock.current)} 부족
        </span>
      )}
    </div>
  )
}

function SafetyStockCell({
  line,
  warehouseCode,
}: {
  line: SalesOrderDraftLine
  warehouseCode: string
}) {
  const stock = useBranchStock(line.sku, warehouseCode)
  if (stock.state !== 'ready' || stock.safety === 0) {
    return <span className="text-ter">-</span>
  }
  return (
    <span>
      {formatNumber(stock.safety)} {line.unit}
    </span>
  )
}

type SalesOrderFormProps = {
  values: SalesOrderFormValues
  onChange: (values: SalesOrderFormValues) => void
  /** 요청 지점이자 수신 창고 (로그인한 지점 사용자의 지점 창고 코드) */
  warehouseCode: string
  /** 화면에 보일 지점 이름, 예: 서울 강남지점 (WH-BR-001) */
  warehouseLabel: string
  /** 저장을 한 번 눌렀으면 빈 필수 칸을 빨갛게 */
  submitted: boolean
}

/** 요청 정보 카드, 요청 품목 카드, 요약 (값은 화면이 들고 있음) */
export function SalesOrderForm({
  values,
  onChange,
  warehouseCode,
  warehouseLabel,
  submitted,
}: SalesOrderFormProps) {
  const { lines } = values
  const { quantities, totalAmount, urgentCount, dateError } = summarize(values)
  const full = lines.length >= MAX_LINES

  const change = (changes: Partial<SalesOrderFormValues>) =>
    onChange({ ...values, ...changes })

  // 같은 발주에 같은 부품은 한 줄만, 다시 고르면 새 줄 대신 수량을 1 더함 (수량 칸 6자리까지)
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
    if (full) return
    change({
      lines: [
        ...lines,
        {
          sku: item.sku,
          name: item.name,
          unit: item.unit,
          unitPrice: item.unitPrice,
          quantity: '1',
          priority: 'NORMAL',
        },
      ],
    })
  }

  const changeLine = (sku: string, patch: Partial<SalesOrderDraftLine>) =>
    change({
      lines: lines.map((line) =>
        line.sku === sku ? { ...line, ...patch } : line,
      ),
    })

  const removeLine = (sku: string) =>
    change({ lines: lines.filter((line) => line.sku !== sku) })

  const columns: TableColumn<SalesOrderDraftLine>[] = [
    {
      key: 'item',
      header: '부품',
      width: 240,
      render: (line) => (
        <div className="flex flex-col">
          <span>{line.name}</span>
          <span className="text-caption text-sub">{line.sku}</span>
        </div>
      ),
      footer: `합계, ${lines.length}개 품목`,
    },
    { key: 'unit', header: '단위', width: 56, render: (line) => line.unit },
    {
      key: 'quantity',
      header: '요청 수량',
      width: 104,
      align: 'right',
      render: (line) => (
        <Input
          value={line.quantity}
          // 숫자만 남김 (수량은 1 이상의 정수)
          onChange={(event) =>
            changeLine(line.sku, {
              quantity: event.target.value.replace(/\D/g, ''),
            })
          }
          align="right"
          inputMode="numeric"
          maxLength={6}
          placeholder="0"
          aria-label={`${line.name} 요청 수량`}
          invalid={quantityOf(line) < 1}
        />
      ),
      // 단위가 다른 수량은 더하지 않고 단위별로 (예: 2 EA, 1 SET)
      footer: (
        <span className="whitespace-nowrap">
          {formatQuantityByUnit(quantities)}
        </span>
      ),
    },
    {
      key: 'current',
      header: '현재고',
      width: 140,
      align: 'right',
      render: (line) => (
        <CurrentStockCell line={line} warehouseCode={warehouseCode} />
      ),
    },
    {
      key: 'safety',
      header: '안전재고',
      width: 88,
      align: 'right',
      render: (line) => (
        <SafetyStockCell line={line} warehouseCode={warehouseCode} />
      ),
    },
    {
      key: 'priority',
      header: '우선순위',
      width: 104,
      render: (line) => (
        <Select
          aria-label={`${line.name} 우선순위`}
          options={PRIORITY_OPTIONS}
          value={line.priority}
          onChange={(priority) => changeLine(line.sku, { priority })}
        />
      ),
      footer:
        urgentCount > 0 ? (
          <span className="text-red-fg">긴급 {urgentCount}</span>
        ) : undefined,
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
      <Card title="요청 정보">
        <div className="grid grid-cols-2 gap-4">
          <FormField
            label="요청 지점, 수신 창고"
            help="로그인한 지점으로 정해지며 바꿀 수 없습니다."
          >
            <Input value={warehouseLabel} disabled />
          </FormField>
          <FormField
            label="도착 희망일"
            required
            help={`오늘부터 ${MAX_DAYS_AHEAD}일 이후까지 고를 수 있습니다.`}
            message={
              // 범위 밖 날짜는 고르자마자, 빈 칸은 저장을 누른 뒤에 안내
              dateError && (submitted || values.requestedDeliveryDate !== '')
                ? { tone: 'error', text: dateError }
                : undefined
            }
          >
            <Input
              type="date"
              value={values.requestedDeliveryDate}
              min={today()}
              max={addDays(today(), MAX_DAYS_AHEAD)}
              onChange={(event) =>
                change({ requestedDeliveryDate: event.target.value })
              }
            />
          </FormField>
        </div>
        <FormField
          label="메모"
          help="긴급 사유, 우선 출고 요청 등 본사에 전할 내용을 적습니다."
        >
          <Textarea
            value={values.note}
            onChange={(event) => change({ note: event.target.value })}
            maxLength={MAX_NOTE}
            rows={3}
          />
        </FormField>
      </Card>

      {/* 검색 칸은 제목 옆에 고정 (품목이 늘어도 자리가 그대로), 줄이 꽉 차면 안내로 바꿈 */}
      <Card
        title="요청 품목"
        badges={
          <span className="text-caption text-sub tabular-nums">
            {lines.length} / {MAX_LINES}줄
          </span>
        }
        right={
          full ? (
            `${MAX_LINES}개 품목까지 요청할 수 있습니다.`
          ) : (
            <div className="w-96 max-w-full">
              <ItemPicker
                onPick={addItem}
                placeholder="부품명 또는 부품코드로 검색해 추가"
                keepOpen
                addedQuantities={Object.fromEntries(
                  lines.map((line) => [line.sku, quantityOf(line)]),
                )}
              />
            </div>
          )
        }
      >
        {submitted && lines.length === 0 && (
          <Notice tone="danger">요청할 부품을 1개 이상 추가하세요.</Notice>
        )}
        <Table
          columns={columns}
          rows={lines}
          rowKey={(line) => line.sku}
          empty="위 검색 칸에서 부품을 찾아 추가하세요."
        />
        {full && (
          <p className="text-caption text-sub">
            한 번에 {MAX_LINES}개 품목까지 요청할 수 있습니다. 나머지는 새
            요청으로 작성하세요.
          </p>
        )}
        <p className="text-caption text-sub">
          부품을 고른 뒤에도 목록이 열려 있어 이어서 고를 수 있고, 같은 부품을
          다시 누르면 수량이 1씩 늘어납니다. 현재고와 안전재고는 우리 지점 창고
          기준이고, 긴급 품목이 있으면 본사 목록에 긴급으로 표시됩니다.
        </p>
      </Card>

      {/* 요청 요약 (금액은 지금 부품 단가 기준, 저장하면 서버가 이 시점 단가로 고정) */}
      <div className="grid grid-cols-4 gap-3 rounded-card border border-line bg-card px-5 py-4">
        <div className="flex flex-col gap-1">
          <span className="text-caption text-sub">품목</span>
          <span className="text-body-strong text-ink">
            {lines.length}개 품목
          </span>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-caption text-sub">요청 수량</span>
          <span className="text-body-strong text-ink">
            {formatQuantityByUnit(quantities) || '-'}
          </span>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-caption text-sub">예상 금액 (원)</span>
          <span className="text-body-strong text-ink tabular-nums">
            {formatNumber(totalAmount)}
          </span>
        </div>
        <div
          className={`flex flex-col gap-1 rounded-ctl px-3 py-2 ${urgentCount > 0 ? 'bg-red-bg' : 'bg-fog'}`}
        >
          <span className="text-caption text-sub">긴급 품목</span>
          <span
            className={`text-body-strong ${urgentCount > 0 ? 'text-red-fg' : 'text-ink'}`}
          >
            {urgentCount}건
          </span>
        </div>
      </div>
    </>
  )
}
