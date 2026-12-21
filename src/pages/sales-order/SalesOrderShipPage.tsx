// SO-03 출고 처리 (ADMIN, HQ_MANAGER, HQ_STAFF, 출고 대기 요청서만)

import { useState } from 'react'
import { useQueries } from '@tanstack/react-query'
import { useNavigate, useParams } from 'react-router'
import { getItemStock, stockKeys } from '@/features/inventory/api/stocks'
import { useWarehouses } from '@/features/inventory/api/warehouses'
import {
  useSalesOrder,
  useShipSalesOrder,
} from '@/features/sales/api/salesOrders'
import { SO_PRIORITY_LABEL, SO_STATUS } from '@/features/sales/model/labels'
import { canShipSalesOrders } from '@/features/sales/model/permissions'
import type { SalesOrderLine } from '@/features/sales/model/types'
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
import { StateView } from '@/shared/ui/state-view/StateView'
import { Table, type TableColumn } from '@/shared/ui/table/Table'
import { Textarea } from '@/shared/ui/textarea/Textarea'
import { toast } from '@/shared/ui/toast/toastStore'
import { UrgentBadge } from '@/features/sales/ui/UrgentBadge'

// 다른 직원이 먼저 바꿨거나 출고한 경우 (최신 상세를 다시 보게 함)
const CONFLICT_CODES = ['CONCURRENT_MODIFICATION', 'SALES_ORDER_INVALID_STATUS']
// 송장번호, 출고 메모 최대 길이 (서버도 같음)
const MAX_TRACKING = 50
const MAX_MEMO = 500

export function SalesOrderShipPage() {
  const { id: soNumber = '' } = useParams()
  const navigate = useNavigate()
  const detailPath = `/sales-orders/${encodeURIComponent(soNumber)}`
  const role = useSessionStore((state) => state.user?.role)
  const canShip = canShipSalesOrders(role)
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState<string>()
  // 재고 처리 결과를 받지 못해 출고 대기로 남은 경우 (다시 출고 안내)
  const [unknown, setUnknown] = useState(false)
  // 출고 정보 (출고 일자는 기본 오늘)
  const [shippedDate, setShippedDate] = useState(today())
  const [trackingNumber, setTrackingNumber] = useState('')
  const [shipMemo, setShipMemo] = useState('')

  const {
    data: order,
    isPending,
    error: loadError,
    refetch,
  } = useSalesOrder(soNumber)
  const { data: warehouses = [] } = useWarehouses()
  const shipSalesOrder = useShipSalesOrder()

  // 출고 창고의 품목별 현재고 (승인 때 정해진 창고, 진입할 때 한 번)
  const fromCode = order?.fromWarehouseCode ?? undefined
  const showStock = order?.status === 'APPROVED' && fromCode !== undefined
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
          (warehouse) => warehouse.warehouseCode === fromCode,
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
        { label: '출고 처리' },
      ]}
    />
  )

  if (isPending) {
    return (
      <>
        {breadcrumb}
        <PageHeader title={`${soNumber} 출고 처리`} />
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

  // 출고 권한이 없거나 출고 대기가 아니면 출고할 수 없음 (주소로 들어온 경우 등)
  if (!canShip || order.status !== 'APPROVED') {
    return (
      <>
        {breadcrumb}
        <StateView
          icon="ban"
          title={canShip ? '출고할 수 없는 요청입니다' : '출고 권한이 없습니다'}
          description={
            canShip
              ? `지금 상태가 "${SO_STATUS[order.status].label}"입니다. 출고 대기 요청서만 출고할 수 있습니다.`
              : '출고는 본사 사용자(관리자, 본사 매니저, 본사 담당자)가 처리합니다.'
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
  const fromLabel = label(fromCode)
  const delayed =
    order.requestedDeliveryDate !== null &&
    order.requestedDeliveryDate < today()
  const quantities = order.lines.map((line) => ({
    unit: line.unit ?? '',
    quantity: line.quantity,
  }))
  const lineSummary = [
    `${order.lines.length}개 품목`,
    formatQuantityByUnit(quantities),
  ]
    .filter(Boolean)
    .join(', ')
  // 출고 일자는 승인일부터 오늘까지 (서버도 같은 범위)
  const approvedDate = order.approvedAt?.slice(0, 10)
  const dateError =
    shippedDate === ''
      ? '출고 일자를 고르세요.'
      : shippedDate > today()
        ? '오늘 이후 날짜는 고를 수 없습니다.'
        : approvedDate && shippedDate < approvedDate
          ? `승인일(${approvedDate}) 전 날짜는 고를 수 없습니다.`
          : undefined
  // 본사 취소를 시작한 요청서는 출고할 수 없음 (재고 해제 결과를 기다리는 중)
  const blocked = order.hqCancelStarted
  const canSubmit = !dateError && !blocked

  // 출고 후 남는 수량이 음수인 품목 (예약이 있어 보통은 없음, 재고가 다른 이유로 줄었을 때)
  const shortLines = order.lines.filter((line) => {
    const current = currentBySku.get(line.sku)
    return current !== undefined && current < line.quantity
  })

  const ship = () => {
    if (shipSalesOrder.isPending) return
    setError(undefined)
    shipSalesOrder.mutate(
      {
        soNumber: order.soNumber,
        version: order.version,
        shippedDate,
        trackingNumber: trackingNumber.trim() || undefined,
        shipMemo: shipMemo.trim() || undefined,
      },
      {
        onSuccess: (shipped) => {
          toast.success(
            `${shipped.soNumber} 출고를 확정했습니다. 배송 중으로 바뀌었고, 지점이 도착을 확인합니다.`,
          )
          navigate(detailPath)
        },
        onError: (err) => {
          setConfirming(false)
          const status = err instanceof ApiError ? err.status : undefined
          if (status === 403) {
            toast.danger('출고할 권한이 없습니다.')
            return
          }
          // 결과를 모름: 출고 대기로 남음, 다시 출고하면 재고는 한 번만 빠짐
          if (status === undefined || status >= 500) {
            setUnknown(true)
            return
          }
          if (err instanceof ApiError && CONFLICT_CODES.includes(err.code)) {
            toast.danger(
              '다른 직원이 먼저 요청서를 바꿨거나 출고했습니다. 최신 내용을 확인하세요.',
            )
            navigate(detailPath)
            return
          }
          // 400 출고 일자 범위, 409 재고 예약 없음 등: 서버 안내
          setError(err instanceof ApiError ? err.message : undefined)
        },
      },
    )
  }

  const columns: TableColumn<SalesOrderLine>[] = [
    {
      key: 'item',
      header: '부품',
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
      key: 'quantity',
      header: '출고 수량',
      width: 96,
      align: 'right',
      render: (line) => formatNumber(line.quantity),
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
      width: 104,
      align: 'right',
      render: (line) => {
        const current = currentBySku.get(line.sku)
        return current === undefined ? (
          <span className="text-ter">-</span>
        ) : (
          `${formatNumber(current)} ${line.unit ?? ''}`
        )
      },
    },
    {
      key: 'after',
      header: '출고 후',
      width: 104,
      align: 'right',
      render: (line) => {
        const current = currentBySku.get(line.sku)
        if (current === undefined) return <span className="text-ter">-</span>
        const after = current - line.quantity
        return (
          <span className={after < 0 ? 'font-medium text-red-fg' : ''}>
            {formatNumber(after)} {line.unit ?? ''}
          </span>
        )
      },
      footer:
        shortLines.length > 0 ? (
          <span className="text-red-fg">부족 {shortLines.length}개</span>
        ) : undefined,
    },
    {
      key: 'priority',
      header: '우선순위',
      width: 80,
      render: (line) =>
        line.priority === 'URGENT' ? (
          <UrgentBadge />
        ) : (
          <span className="text-sub">{SO_PRIORITY_LABEL.NORMAL}</span>
        ),
    },
  ]

  return (
    <>
      {breadcrumb}
      <PageHeader
        title={`${order.soNumber} 출고 처리`}
        badges={
          <>
            <Badge tone={SO_STATUS[order.status].tone}>
              {SO_STATUS[order.status].label}
            </Badge>
            {order.urgent && <UrgentBadge />}
          </>
        }
        description="승인 때 예약한 수량 그대로 출고 창고에서 빠지고, 요청서는 배송 중이 됩니다."
      />

      {unknown && (
        <Notice tone="warn" title="출고 결과를 아직 확인하지 못했습니다">
          요청서는 출고 대기로 남아 있습니다. 다시 출고를 누르면 재고는 한 번만
          빠집니다.
        </Notice>
      )}
      {error && <Notice tone="danger">{error}</Notice>}
      {blocked && (
        <Notice tone="danger" title="본사 취소가 진행 중인 요청서입니다">
          재고 예약 해제 결과를 기다리는 중이라 출고할 수 없습니다. 상세에서
          취소 결과를 확인하세요.
        </Notice>
      )}
      {shortLines.length > 0 && (
        <Notice tone="warn">
          출고 창고의 현재고가 출고 수량보다 적은 품목이 {shortLines.length}개
          있습니다. 출고가 막힐 수 있으니 재고를 확인하세요.
        </Notice>
      )}

      <Card title="발주 요약">
        <KeyValue
          labelWidth={96}
          items={[
            { label: '요청 지점', value: branchLabel },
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
            { label: '출고 창고', value: fromLabel },
            {
              label: '승인',
              value: order.approvedBy
                ? `${order.approvedByName ?? ''} (${order.approvedBy}), ${order.approvedAt ? toDateTime(order.approvedAt) : '-'}`
                : '-',
            },
            { label: '메모', value: order.note ?? '-' },
          ]}
        />
      </Card>

      <Card
        title="출고 품목"
        right={`${lineSummary}, 현재고는 ${fromLabel} 기준`}
      >
        <Table
          columns={columns}
          rows={order.lines}
          rowKey={(line) => line.lineNo}
          empty="품목이 없습니다."
        />
      </Card>

      <Card
        title="출고 정보"
        right="출고 일자는 실제 출고한 날, 출고 시각은 확정을 누른 시각으로 따로 기록"
      >
        <div className="grid grid-cols-2 gap-4">
          <FormField
            label="출고 일자"
            required
            help={
              approvedDate
                ? `승인일(${approvedDate})부터 오늘까지 고를 수 있습니다.`
                : '오늘 이전 날짜만 고를 수 있습니다.'
            }
            message={dateError ? { tone: 'error', text: dateError } : undefined}
          >
            <Input
              type="date"
              value={shippedDate}
              min={approvedDate}
              max={today()}
              onChange={(event) => {
                setShippedDate(event.target.value)
                setError(undefined)
              }}
            />
          </FormField>
          <FormField label="송장번호" help="선택 입력, 운송사 추적용">
            <Input
              value={trackingNumber}
              onChange={(event) => setTrackingNumber(event.target.value)}
              maxLength={MAX_TRACKING}
              placeholder="예) 6123-4567-8901"
            />
          </FormField>
        </div>
        <FormField label="출고 메모" help="선택 입력, 배송 유의사항 등">
          <Textarea
            value={shipMemo}
            onChange={(event) => setShipMemo(event.target.value)}
            maxLength={MAX_MEMO}
            rows={2}
          />
        </FormField>
      </Card>

      <div className="flex items-center justify-end gap-2">
        <span className="mr-auto text-caption text-sub">
          본사 {fromLabel}에서 {branchLabel}으로 {lineSummary}
        </span>
        <Button
          onClick={() => navigate(detailPath)}
          disabled={shipSalesOrder.isPending}
        >
          취소
        </Button>
        <Button
          variant="primary"
          icon="truck"
          onClick={() => setConfirming(true)}
          disabled={!canSubmit || shipSalesOrder.isPending}
        >
          {unknown ? '다시 출고' : '출고 확정'}
        </Button>
      </div>

      {confirming && (
        <Modal
          open
          onClose={() => !shipSalesOrder.isPending && setConfirming(false)}
          title="출고를 확정할까요?"
          description="확정하면 출고 창고 재고가 바로 줄고 되돌릴 수 없습니다. 지점은 도착 확인으로 입고합니다."
          width={480}
          footer={
            <>
              <Button
                onClick={() => setConfirming(false)}
                disabled={shipSalesOrder.isPending}
              >
                취소
              </Button>
              <Button
                variant="primary"
                icon="truck"
                onClick={ship}
                busy={shipSalesOrder.isPending}
              >
                {unknown ? '다시 출고' : '출고 확정'}
              </Button>
            </>
          }
        >
          <KeyValue
            labelWidth={88}
            items={[
              { label: '요청번호', value: order.soNumber },
              { label: '출고 창고', value: fromLabel },
              { label: '받는 지점', value: branchLabel },
              { label: '품목', value: lineSummary },
              { label: '출고 일자', value: shippedDate },
              { label: '송장번호', value: trackingNumber.trim() || '-' },
            ]}
          />
        </Modal>
      )}
    </>
  )
}
