// SO-06 도착 확인 (지점 사용자, 자기 지점의 배송 중 요청서만)

import { useState } from 'react'
import { useQueries } from '@tanstack/react-query'
import { useNavigate, useParams } from 'react-router'
import { getItemStock, stockKeys } from '@/features/inventory/api/stocks'
import { useWarehouses } from '@/features/inventory/api/warehouses'
import {
  useReceiveSalesOrder,
  useSalesOrder,
} from '@/features/sales/api/salesOrders'
import { ARRIVAL_REASON_LABEL, SO_STATUS } from '@/features/sales/model/labels'
import { canReceiveSalesOrders } from '@/features/sales/model/permissions'
import type {
  ArrivalDiscrepancyReason,
  SalesOrderLine,
} from '@/features/sales/model/types'
import { ApiError } from '@/shared/api/client'
import { toDateTime, today } from '@/shared/lib/date'
import { formatNumber, formatQuantityByUnit } from '@/shared/lib/format'
import { useSessionStore } from '@/shared/session/sessionStore'
import { Badge } from '@/shared/ui/badge/Badge'
import { Breadcrumb } from '@/shared/ui/breadcrumb/Breadcrumb'
import { Button } from '@/shared/ui/button/Button'
import { Card } from '@/shared/ui/card/Card'
import { FormField } from '@/shared/ui/form-field/FormField'
import { Input } from '@/shared/ui/input/Input'
import { KeyValue } from '@/shared/ui/key-value/KeyValue'
import { Modal } from '@/shared/ui/modal/Modal'
import { Notice } from '@/shared/ui/notice/Notice'
import { PageHeader } from '@/shared/ui/page-header/PageHeader'
import { Select } from '@/shared/ui/select/Select'
import { StateView } from '@/shared/ui/state-view/StateView'
import { Table, type TableColumn } from '@/shared/ui/table/Table'
import { Textarea } from '@/shared/ui/textarea/Textarea'
import { toast } from '@/shared/ui/toast/toastStore'

// 상태가 바뀌었거나 다른 직원이 먼저 확인한 경우 (최신 상세를 다시 보게 함)
const CONFLICT_CODES = ['SALES_ORDER_INVALID_STATUS', 'CONCURRENT_MODIFICATION']
// 도착 메모 최대 길이 (서버도 같음)
const MAX_MEMO = 500
const REASONS: readonly ArrivalDiscrepancyReason[] = [
  'MISSING',
  'DAMAGED',
  'OTHER',
]
const REASON_OPTIONS = REASONS.map((value) => ({
  value,
  label: ARRIVAL_REASON_LABEL[value],
}))

export function SalesOrderReceivePage() {
  const { id: soNumber = '' } = useParams()
  const navigate = useNavigate()
  const detailPath = `/sales-orders/${encodeURIComponent(soNumber)}`
  const role = useSessionStore((state) => state.user?.role)
  const canReceive = canReceiveSalesOrders(role)
  // 품목별 도착 수량 입력 (SKU -> 글자, 처음에는 출고 수량)
  const [quantityText, setQuantityText] = useState<Record<string, string>>({})
  const [reason, setReason] = useState<ArrivalDiscrepancyReason | ''>('')
  const [memo, setMemo] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState<string>()
  // 지점 재고 반영 결과를 받지 못한 경우 (다시 확인 안내)
  const [unknown, setUnknown] = useState(false)

  const {
    data: order,
    isPending,
    error: loadError,
    refetch,
  } = useSalesOrder(soNumber)
  const { data: warehouses = [] } = useWarehouses()
  const receiveSalesOrder = useReceiveSalesOrder()

  // 받는 지점 창고의 품목별 현재고 (진입할 때 한 번)
  const branchCode = order?.branchCode
  const showStock = order?.status === 'SHIPPED'
  const stockQueries = useQueries({
    queries: (showStock ? (order?.lines ?? []) : []).map((line) => ({
      queryKey: stockKeys.item(line.sku),
      queryFn: () => getItemStock(line.sku),
    })),
  })
  // SKU -> 현재고 (불러오는 중이면 없음, 이 창고에 재고가 없거나 404면 0)
  const currentBySku = new Map<string, number>()
  if (showStock && order) {
    order.lines.forEach((line, index) => {
      const query = stockQueries[index]
      const notFound =
        query?.error instanceof ApiError && query.error.status === 404
      if (query?.isSuccess || notFound) {
        const stock = query.data?.warehouses.find(
          (warehouse) => warehouse.warehouseCode === branchCode,
        )
        currentBySku.set(line.sku, stock?.currentStock ?? 0)
      }
    })
  }

  const breadcrumb = (
    <Breadcrumb
      items={[
        { label: '발주요청(SO)', to: '/sales-orders' },
        { label: soNumber, to: detailPath },
        { label: '도착 확인' },
      ]}
    />
  )

  if (isPending) {
    return (
      <>
        {breadcrumb}
        <PageHeader title={`${soNumber} 도착 확인`} />
        <StateView title="발주 요청을 불러오는 중입니다." />
      </>
    )
  }

  if (loadError || !order) {
    const notFound = loadError instanceof ApiError && loadError.status === 404
    return (
      <>
        {breadcrumb}
        <StateView
          icon={notFound ? 'inbox' : 'alert'}
          tone={notFound ? 'neutral' : 'red'}
          title={
            notFound
              ? '발주 요청을 찾을 수 없습니다'
              : '발주 요청을 불러오지 못했습니다'
          }
          description={
            notFound
              ? `${soNumber} 발주 요청이 없습니다. 번호를 확인하세요.`
              : '잠시 후 다시 시도하세요. 계속되면 시스템 관리자에게 문의하세요.'
          }
          actions={
            <>
              {!notFound && (
                <Button onClick={() => refetch()}>다시 시도</Button>
              )}
              <Button onClick={() => navigate('/sales-orders')}>
                목록으로
              </Button>
            </>
          }
        />
      </>
    )
  }

  // 지점 사용자가 아니거나 배송 중이 아니면 확인할 수 없음 (주소로 들어온 경우 등)
  if (!canReceive || order.status !== 'SHIPPED') {
    return (
      <>
        {breadcrumb}
        <StateView
          icon="ban"
          title={
            canReceive
              ? '도착 확인할 수 없는 요청입니다'
              : '도착 확인 권한이 없습니다'
          }
          description={
            canReceive
              ? `지금 상태가 "${SO_STATUS[order.status].label}"입니다. 배송 중 요청서만 도착 확인할 수 있습니다.`
              : '도착 확인은 요청한 지점의 사용자가 합니다.'
          }
          actions={<Button onClick={() => navigate(detailPath)}>상세로</Button>}
        />
      </>
    )
  }

  const label = (code: string | null | undefined) => {
    if (!code) return '-'
    const warehouse = warehouses.find((item) => item.code === code)
    return warehouse ? `${warehouse.name} (${code})` : code
  }
  const branchLabel = label(order.branchCode)
  const fromLabel = label(order.fromWarehouseCode)
  // 앞서 도착 확인을 시작했는데 결과를 모름: 처음 내용 그대로 다시 확인 (서버가 다르면 막음)
  const retry = order.receivingStarted

  // 품목별 도착 수량 (다시 확인이면 서버에 남은 처음 수량)
  const textOf = (line: SalesOrderLine) =>
    retry
      ? String(line.receivedQuantity ?? line.quantity)
      : (quantityText[line.sku] ?? String(line.quantity))
  const receivedOf = (line: SalesOrderLine) => {
    const text = textOf(line)
    return text === '' ? undefined : Number(text)
  }
  const invalidOf = (line: SalesOrderLine) => {
    const received = receivedOf(line)
    return received === undefined || received > line.quantity
  }
  const invalidLines = order.lines.filter(invalidOf)
  const diffLines = order.lines.filter((line) => {
    const received = receivedOf(line)
    return received !== undefined && received !== line.quantity
  })
  const hasDiff = diffLines.length > 0
  const reasonValue = retry ? (order.receiveDiscrepancyReason ?? '') : reason
  const memoValue = retry ? (order.receiveMemo ?? '') : memo
  const reasonMissing = hasDiff && reasonValue === ''
  const memoMissing = reasonValue === 'OTHER' && memoValue.trim() === ''
  const valid = invalidLines.length === 0 && !reasonMissing && !memoMissing

  const shippedQuantities = order.lines.map((line) => ({
    unit: line.unit ?? '',
    quantity: line.quantity,
  }))
  const receivedQuantities = order.lines.map((line) => ({
    unit: line.unit ?? '',
    quantity: receivedOf(line) ?? 0,
  }))
  const delayed =
    order.requestedDeliveryDate !== null &&
    order.requestedDeliveryDate < today()

  const changeQuantity = (sku: string, value: string) => {
    // 숫자만 남김 (도착 수량은 0 이상의 정수)
    setQuantityText((prev) => ({ ...prev, [sku]: value.replace(/\D/g, '') }))
    setError(undefined)
  }

  const tryOpen = () => {
    setSubmitted(true)
    setError(undefined)
    if (valid) setConfirming(true)
  }

  const receive = () => {
    if (receiveSalesOrder.isPending) return
    setError(undefined)
    receiveSalesOrder.mutate(
      {
        soNumber: order.soNumber,
        version: order.version,
        items: order.lines.map((line) => ({
          sku: line.sku,
          receivedQuantity: receivedOf(line) ?? 0,
        })),
        discrepancyReason:
          hasDiff && reasonValue !== '' ? reasonValue : undefined,
        memo: memoValue.trim() || undefined,
      },
      {
        onSuccess: (received) => {
          toast.success(
            `${received.soNumber} 도착을 확인했습니다. 지점 창고 재고에 반영했습니다.`,
          )
          navigate(detailPath)
        },
        onError: (err) => {
          setConfirming(false)
          const status = err instanceof ApiError ? err.status : undefined
          const code = err instanceof ApiError ? err.code : undefined
          if (status === 403) {
            toast.danger('도착 확인할 권한이 없습니다.')
            return
          }
          // 결과를 모름: 배송 중으로 남음, 같은 내용으로 다시 확인하면 재고는 한 번만 늘어남
          if (status === undefined || status >= 500) {
            setUnknown(true)
            return
          }
          if (code && CONFLICT_CODES.includes(code)) {
            toast.danger(
              '요청서가 바뀌었거나 다른 직원이 먼저 도착을 확인했습니다. 최신 내용을 확인하세요.',
            )
            navigate(detailPath)
            return
          }
          // 처음 내용과 다름: 다시 불러온 상세의 처음 내용으로 다시 확인
          if (code === 'SALES_ORDER_ARRIVAL_MISMATCH') {
            setError(
              '앞서 다른 내용으로 도착 확인을 시작했습니다. 처음 입력한 내용으로 다시 확인하세요.',
            )
            return
          }
          // 재고 서비스 거절 (시작 기록이 지워져 다시 입력 가능), 400 등: 서버 안내
          setUnknown(false)
          setError(err instanceof ApiError ? err.message : undefined)
        },
      },
    )
  }

  const columns: TableColumn<SalesOrderLine>[] = [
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
      footer: `합계, ${order.lines.length}개 품목`,
    },
    {
      key: 'unit',
      header: '단위',
      width: 56,
      render: (line) => line.unit ?? '-',
    },
    {
      key: 'shipped',
      header: '출고 수량',
      width: 96,
      align: 'right',
      render: (line) => formatNumber(line.quantity),
      footer: (
        <span className="whitespace-nowrap">
          {formatQuantityByUnit(shippedQuantities)}
        </span>
      ),
    },
    {
      key: 'received',
      header: '도착 수량',
      width: 112,
      align: 'right',
      render: (line) => (
        <Input
          value={textOf(line)}
          onChange={(event) => changeQuantity(line.sku, event.target.value)}
          align="right"
          inputMode="numeric"
          maxLength={6}
          disabled={retry}
          aria-label={`${line.name} 도착 수량`}
          invalid={submitted && invalidOf(line)}
        />
      ),
      footer: (
        <span className="whitespace-nowrap">
          {formatQuantityByUnit(receivedQuantities)}
        </span>
      ),
    },
    {
      key: 'result',
      header: '결과',
      width: 104,
      render: (line) => {
        const received = receivedOf(line)
        if (received === undefined) return <span className="text-ter">-</span>
        if (received > line.quantity) {
          return <Badge tone="red">출고보다 많음</Badge>
        }
        return received === line.quantity ? (
          <Badge tone="green">일치</Badge>
        ) : (
          <Badge tone="amber">
            부족 {formatNumber(line.quantity - received)}
          </Badge>
        )
      },
      footer: hasDiff ? (
        <span className="text-amber-fg">차이 {diffLines.length}개</span>
      ) : undefined,
    },
    {
      key: 'after',
      header: '입고 후 지점 재고',
      width: 150,
      align: 'right',
      render: (line) => {
        const current = currentBySku.get(line.sku)
        const received = receivedOf(line)
        if (
          current === undefined ||
          received === undefined ||
          invalidOf(line)
        ) {
          return <span className="text-ter">-</span>
        }
        return `${formatNumber(current)} → ${formatNumber(current + received)} ${line.unit ?? ''}`
      },
    },
  ]

  return (
    <>
      {breadcrumb}
      <PageHeader
        title={`${order.soNumber} 도착 확인`}
        badges={
          <Badge tone={SO_STATUS[order.status].tone}>
            {SO_STATUS[order.status].label}
          </Badge>
        }
        description="실제로 받은 수량을 품목마다 확인합니다. 확인하면 받은 수량만큼 지점 창고 재고가 늘어납니다."
      />

      {(unknown || retry) && (
        <Notice tone="warn" title="도착 확인 결과를 아직 확인하지 못했습니다">
          요청서는 배송 중으로 남아 있습니다. 처음 입력한 내용 그대로 다시
          확인을 누르면 재고는 한 번만 늘어납니다.
        </Notice>
      )}
      {error && <Notice tone="danger">{error}</Notice>}

      <Card title="배송 정보">
        <KeyValue
          labelWidth={96}
          items={[
            { label: '출고 창고', value: fromLabel },
            { label: '받는 지점', value: branchLabel },
            {
              label: '출고',
              value: order.shippedBy
                ? `${order.shippedByName ?? ''} (${order.shippedBy}), 출고 일자 ${order.shippedDate ?? (order.shippedAt ? toDateTime(order.shippedAt) : '-')}`
                : '-',
            },
            { label: '송장번호', value: order.trackingNumber ?? '-' },
            { label: '출고 메모', value: order.shipMemo ?? '-' },
            {
              label: '도착 희망일',
              value: (
                <span
                  className={delayed ? 'font-medium text-red-fg' : undefined}
                >
                  {order.requestedDeliveryDate ?? '-'}
                  {delayed && ' (지연)'}
                </span>
              ),
            },
          ]}
        />
      </Card>

      <Card
        title="도착 품목 검수"
        right={`현재고는 ${branchLabel} 기준, 받은 수량이 다르면 그 수량만 입고`}
      >
        {submitted && invalidLines.length > 0 && (
          <Notice tone="danger">
            도착 수량은 0 이상, 출고 수량 이하로 입력하세요. (
            {invalidLines.map((line) => line.name).join(', ')})
          </Notice>
        )}
        <Table
          columns={columns}
          rows={order.lines}
          rowKey={(line) => line.lineNo}
          empty="품목이 없습니다."
        />
        {hasDiff && (
          <Notice tone="warn">
            출고 수량과 다르게 받은 품목이 {diffLines.length}개 있습니다. 차이
            사유를 고르세요. 받은 수량만 지점 재고에 들어갑니다.
          </Notice>
        )}
        <div className="grid grid-cols-2 gap-4">
          <FormField
            label="차이 사유"
            required={hasDiff}
            help={
              hasDiff
                ? undefined
                : '모두 출고 수량대로 받았으면 고르지 않습니다.'
            }
            message={
              submitted && reasonMissing
                ? { tone: 'error', text: '차이 사유를 고르세요.' }
                : undefined
            }
          >
            <Select
              options={REASON_OPTIONS}
              value={hasDiff ? reasonValue : ''}
              onChange={(value) => {
                setReason(value)
                setError(undefined)
              }}
              placeholder={hasDiff ? '선택' : '차이 없음'}
              disabled={!hasDiff || retry}
            />
          </FormField>
          <FormField
            label="메모"
            required={reasonValue === 'OTHER'}
            help="선택 입력, 파손 상태나 누락 내용 등"
            message={
              submitted && memoMissing
                ? { tone: 'error', text: '사유가 기타이면 메모를 입력하세요.' }
                : undefined
            }
          >
            <Textarea
              value={memoValue}
              onChange={(event) => {
                setMemo(event.target.value)
                setError(undefined)
              }}
              maxLength={MAX_MEMO}
              rows={2}
              disabled={retry}
            />
          </FormField>
        </div>
      </Card>

      <div className="flex items-center justify-end gap-2">
        <span className="mr-auto text-caption text-sub">
          {fromLabel}에서 온 {order.lines.length}개 품목, 받은 수량{' '}
          {formatQuantityByUnit(receivedQuantities) || '-'}
        </span>
        <Button
          onClick={() => navigate(detailPath)}
          disabled={receiveSalesOrder.isPending}
        >
          취소
        </Button>
        <Button
          variant="primary"
          icon="inbox"
          onClick={tryOpen}
          disabled={receiveSalesOrder.isPending}
        >
          {unknown || retry ? '다시 확인' : '도착 확인'}
        </Button>
      </div>

      {confirming && (
        <Modal
          open
          onClose={() => !receiveSalesOrder.isPending && setConfirming(false)}
          title="도착을 확인할까요?"
          description="확인하면 받은 수량만큼 지점 창고 재고가 바로 늘고 되돌릴 수 없습니다."
          width={480}
          footer={
            <>
              <Button
                onClick={() => setConfirming(false)}
                disabled={receiveSalesOrder.isPending}
              >
                취소
              </Button>
              <Button
                variant="primary"
                icon="inbox"
                onClick={receive}
                busy={receiveSalesOrder.isPending}
              >
                {unknown || retry ? '다시 확인' : '도착 확인'}
              </Button>
            </>
          }
        >
          <KeyValue
            labelWidth={88}
            items={[
              { label: '요청번호', value: order.soNumber },
              { label: '받는 창고', value: branchLabel },
              {
                label: '받은 수량',
                value: `${order.lines.length}개 품목, ${formatQuantityByUnit(receivedQuantities)}`,
              },
              {
                label: '차이',
                value: hasDiff ? (
                  <span className="text-amber-fg">
                    {diffLines.length}개 품목,{' '}
                    {reasonValue ? ARRIVAL_REASON_LABEL[reasonValue] : '-'}
                  </span>
                ) : (
                  '없음 (출고 수량대로 받음)'
                ),
              },
            ]}
          />
        </Modal>
      )}
    </>
  )
}
