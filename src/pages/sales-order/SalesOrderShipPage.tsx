// SO-03 출고 처리 (HQ_STAFF, 출고 대기 요청서만)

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
import { KeyValue } from '@/shared/ui/key-value/KeyValue'
import { Modal } from '@/shared/ui/modal/Modal'
import { Notice } from '@/shared/ui/notice/Notice'
import { PageHeader } from '@/shared/ui/page-header/PageHeader'
import { StateView } from '@/shared/ui/state-view/StateView'
import { Table, type TableColumn } from '@/shared/ui/table/Table'
import { toast } from '@/shared/ui/toast/toastStore'

// 다른 직원이 먼저 바꿨거나 출고한 경우 (최신 상세를 다시 보게 함)
const CONFLICT_CODES = ['CONCURRENT_MODIFICATION', 'SALES_ORDER_INVALID_STATUS']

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
              : '출고는 본사 담당자가 처리합니다.'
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
  // 출고 후 남는 수량이 음수인 품목 (예약이 있어 보통은 없음, 재고가 다른 이유로 줄었을 때)
  const shortLines = order.lines.filter((line) => {
    const current = currentBySku.get(line.sku)
    return current !== undefined && current < line.quantity
  })

  const ship = () => {
    if (shipSalesOrder.isPending) return
    setError(undefined)
    shipSalesOrder.mutate(
      { soNumber: order.soNumber, version: order.version },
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
          // 409 재고 예약 없음 등: 서버 안내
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
          <Badge tone="red">{SO_PRIORITY_LABEL.URGENT}</Badge>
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
            {order.urgent && <Badge tone="red">긴급</Badge>}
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
          disabled={shipSalesOrder.isPending}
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
            ]}
          />
        </Modal>
      )}
    </>
  )
}
