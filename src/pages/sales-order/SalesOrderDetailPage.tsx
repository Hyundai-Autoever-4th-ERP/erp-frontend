// SO-02 발주 요청 상세 (조회 전원, 지점은 자기 지점만 / 승인, 거절, 본사 취소 ADMIN, HQ_MANAGER / 이어서 작성, 지점 취소 지점 사용자)

import { useState } from 'react'
import { useQueries } from '@tanstack/react-query'
import { useLocation, useNavigate, useParams } from 'react-router'
import { getItemStock, stockKeys } from '@/features/inventory/api/stocks'
import { useWarehouses } from '@/features/inventory/api/warehouses'
import { useSalesOrder } from '@/features/sales/api/salesOrders'
import {
  ARRIVAL_REASON_LABEL,
  SO_PRIORITY_LABEL,
  SO_STATUS,
} from '@/features/sales/model/labels'
import {
  canHqCancelSalesOrders,
  canReceiveSalesOrders,
  canReviewSalesOrders,
  canShipSalesOrders,
  canWriteSalesOrders,
} from '@/features/sales/model/permissions'
import type {
  SalesOrderLine,
  SalesOrderStatus,
} from '@/features/sales/model/types'
import { SalesOrderApproveModal } from '@/features/sales/ui/SalesOrderApproveModal'
import { SalesOrderCancelModal } from '@/features/sales/ui/SalesOrderCancelModal'
import { SalesOrderHistory } from '@/features/sales/ui/SalesOrderHistory'
import { SalesOrderHqCancelModal } from '@/features/sales/ui/SalesOrderHqCancelModal'
import { SalesOrderRejectModal } from '@/features/sales/ui/SalesOrderRejectModal'
import { ApiError } from '@/shared/api/client'
import { toDateTime, today } from '@/shared/lib/date'
import { formatNumber, formatQuantityByUnit } from '@/shared/lib/format'
import { isBranchRole } from '@/shared/session/roles'
import { useSessionStore } from '@/shared/session/sessionStore'
import { Badge } from '@/shared/ui/badge/Badge'
import { Breadcrumb } from '@/shared/ui/breadcrumb/Breadcrumb'
import { Button } from '@/shared/ui/button/Button'
import { Card } from '@/shared/ui/card/Card'
import { KeyValue } from '@/shared/ui/key-value/KeyValue'
import { Notice } from '@/shared/ui/notice/Notice'
import { PageHeader } from '@/shared/ui/page-header/PageHeader'
import { StateView } from '@/shared/ui/state-view/StateView'
import { Table, type TableColumn } from '@/shared/ui/table/Table'
import { UrgentBadge } from '@/features/sales/ui/UrgentBadge'

// 아직 도착하지 않은 진행 상태 (도착 희망일이 지나면 지연)
const OPEN_STATUSES: readonly SalesOrderStatus[] = [
  'REQUESTED',
  'APPROVING',
  'APPROVED',
  'SHIPPED',
]
// 본사가 승인을 판단하는 상태 (이때만 가용 재고를 보여 줌)
const REVIEW_STATUSES: readonly SalesOrderStatus[] = ['REQUESTED', 'APPROVING']

export function SalesOrderDetailPage() {
  const { id: soNumber = '' } = useParams()
  const navigate = useNavigate()
  // 목록에서 넘겨준 검색 조건 (목록으로 돌아갈 때 그대로 보이게), 목록 메뉴의 취소로 왔는지
  const locationState = useLocation().state as {
    listSearch?: string
    hqCancel?: boolean
  } | null
  const listSearch = locationState?.listSearch
  const listPath = `/sales-orders${listSearch ?? ''}`
  const role = useSessionStore((state) => state.user?.role)
  const hq = role !== undefined && !isBranchRole(role)
  const [approving, setApproving] = useState(false)
  const [rejecting, setRejecting] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  // 목록 메뉴의 취소로 들어오면 바로 취소 모달 (출고 대기일 때만 열림)
  const [hqCancelling, setHqCancelling] = useState(
    locationState?.hqCancel === true,
  )

  const { data: order, isPending, error, refetch } = useSalesOrder(soNumber)
  const { data: warehouses = [] } = useWarehouses()

  // 재고를 예약할 본사 창고: 승인 처리 뒤에는 정해진 창고, 그 전에는 요청 지점의 공급 창고
  const branch = warehouses.find((item) => item.code === order?.branchCode)
  const supplyCode =
    order?.fromWarehouseCode ?? branch?.supplyWarehouseCode ?? undefined
  // 본사가 검토할 때만 품목마다 공급 창고의 가용 재고 (진입할 때 한 번)
  const showAvailable =
    hq &&
    order !== undefined &&
    REVIEW_STATUSES.includes(order.status) &&
    supplyCode !== undefined
  const stockQueries = useQueries({
    queries: (showAvailable ? (order?.lines ?? []) : []).map((line) => ({
      queryKey: stockKeys.item(line.sku),
      queryFn: () => getItemStock(line.sku),
    })),
  })
  // SKU -> 가용 재고 (불러오는 중이면 없음, 이 창고에 재고가 없거나 404면 0)
  const availableBySku = new Map<string, number>()
  if (showAvailable && order) {
    order.lines.forEach((line, index) => {
      const query = stockQueries[index]
      const notFound =
        query?.error instanceof ApiError && query.error.status === 404
      if (query?.isSuccess || notFound) {
        const stock = query.data?.warehouses.find(
          (warehouse) => warehouse.warehouseCode === supplyCode,
        )
        availableBySku.set(line.sku, stock?.availableStock ?? 0)
      }
    })
  }

  const breadcrumb = (
    <Breadcrumb
      items={[{ label: '발주요청(SO)', to: listPath }, { label: soNumber }]}
    />
  )

  if (isPending) {
    return (
      <>
        {breadcrumb}
        <PageHeader title={soNumber} />
        <StateView title="발주 요청을 불러오는 중입니다." />
      </>
    )
  }

  if (error || !order) {
    const notFound = error instanceof ApiError && error.status === 404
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
              ? `${soNumber} 발주 요청이 없거나 볼 수 없는 요청입니다. 번호를 확인하세요.`
              : '잠시 후 다시 시도하세요. 계속되면 시스템 관리자에게 문의하세요.'
          }
          actions={
            <>
              {!notFound && (
                <Button onClick={() => refetch()}>다시 시도</Button>
              )}
              <Button onClick={() => navigate(listPath)}>목록으로</Button>
            </>
          }
        />
      </>
    )
  }

  const status = SO_STATUS[order.status]
  const label = (code: string | null | undefined) => {
    if (!code) return '-'
    const warehouse = warehouses.find((item) => item.code === code)
    return warehouse ? `${warehouse.name} (${code})` : code
  }
  const branchLabel = label(order.branchCode)
  const supplyLabel = label(supplyCode)
  const delayed =
    OPEN_STATUSES.includes(order.status) &&
    order.requestedDeliveryDate !== null &&
    order.requestedDeliveryDate < today()
  const canReview = canReviewSalesOrders(role)
  const canHqCancel = canHqCancelSalesOrders(role)
  // 지점은 승인 전 (작성 중, 승인 대기)까지 취소 가능
  const canBranchCancel =
    canWriteSalesOrders(role) &&
    (order.status === 'DRAFT' || order.status === 'REQUESTED')
  // 본사 취소를 시작했는데 결과를 모르는 요청서 (출고 대기로 남음, 출고는 막힘)
  const hqCancelPending = order.status === 'APPROVED' && order.hqCancelStarted
  const hqCancelled =
    order.status === 'CANCELLED' && order.cancelledBySide === 'HQ'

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
  const urgentCount = order.lines.filter(
    (line) => line.priority === 'URGENT',
  ).length
  const shortLines = order.lines.filter((line) => {
    const available = availableBySku.get(line.sku)
    return available !== undefined && available < line.quantity
  })
  const showReceived = order.lines.some(
    (line) => line.receivedQuantity !== null,
  )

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
      key: 'quantity',
      header: '요청 수량',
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
    // 본사가 검토할 때만 공급 창고의 가용 재고
    ...(showAvailable
      ? [
          {
            key: 'available',
            header: '가용 재고',
            width: 128,
            align: 'right' as const,
            render: (line: SalesOrderLine) => {
              const available = availableBySku.get(line.sku)
              if (available === undefined) {
                return <span className="text-ter">-</span>
              }
              const short = available < line.quantity
              return (
                <div className="flex flex-col items-end">
                  <span className={short ? 'font-medium text-red-fg' : ''}>
                    {formatNumber(available)} {line.unit ?? ''}
                  </span>
                  {short && (
                    <span className="text-caption whitespace-nowrap text-red-fg">
                      {formatNumber(line.quantity - available)} 부족
                    </span>
                  )}
                </div>
              )
            },
            footer:
              shortLines.length > 0 ? (
                <span className="text-red-fg">부족 {shortLines.length}개</span>
              ) : undefined,
          },
        ]
      : []),
    // 도착 확인한 뒤에만 도착 수량
    ...(showReceived
      ? [
          {
            key: 'received',
            header: '도착 수량',
            width: 88,
            align: 'right' as const,
            render: (line: SalesOrderLine) => {
              if (line.receivedQuantity === null) return '-'
              // 출고 수량보다 적게 받은 품목은 부족 수량을 함께
              const short = line.quantity - line.receivedQuantity
              return short > 0 ? (
                <div className="flex flex-col items-end">
                  <span className="font-medium text-amber-fg">
                    {formatNumber(line.receivedQuantity)}
                  </span>
                  <span className="text-caption whitespace-nowrap text-amber-fg">
                    {formatNumber(short)} 부족
                  </span>
                </div>
              ) : (
                formatNumber(line.receivedQuantity)
              )
            },
          },
        ]
      : []),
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
      footer:
        urgentCount > 0 ? (
          <span className="text-red-fg">긴급 {urgentCount}</span>
        ) : undefined,
    },
  ]

  return (
    <>
      {breadcrumb}
      <PageHeader
        title={order.soNumber}
        badges={
          <>
            <Badge tone={status.tone}>{status.label}</Badge>
            {order.urgent && <UrgentBadge />}
          </>
        }
        description={`${branchLabel}, 도착 희망일 ${order.requestedDeliveryDate ?? '-'}`}
        actions={
          <>
            {canBranchCancel && (
              <Button
                variant="danger"
                icon="ban"
                onClick={() => setCancelling(true)}
              >
                취소
              </Button>
            )}
            {order.status === 'DRAFT' && canWriteSalesOrders(role) && (
              <Button
                variant="primary"
                onClick={() =>
                  navigate(
                    `/sales-orders/${encodeURIComponent(order.soNumber)}/edit`,
                  )
                }
              >
                이어서 작성
              </Button>
            )}
            {order.status === 'REQUESTED' && canReview && (
              <>
                <Button
                  variant="danger"
                  icon="x"
                  onClick={() => setRejecting(true)}
                >
                  거절
                </Button>
                <Button
                  variant="primary"
                  icon="check"
                  onClick={() => setApproving(true)}
                >
                  승인
                </Button>
              </>
            )}
            {order.status === 'APPROVING' && canReview && (
              <Button
                variant="primary"
                icon="refresh"
                onClick={() => setApproving(true)}
              >
                다시 승인
              </Button>
            )}
            {order.status === 'APPROVED' && canHqCancel && (
              <Button
                variant={hqCancelPending ? 'dangerFill' : 'danger'}
                icon={hqCancelPending ? 'refresh' : 'ban'}
                onClick={() => setHqCancelling(true)}
              >
                {hqCancelPending ? '다시 취소' : '취소'}
              </Button>
            )}
            {order.status === 'APPROVED' &&
              !hqCancelPending &&
              canShipSalesOrders(role) && (
                <Button
                  variant="primary"
                  icon="truck"
                  onClick={() =>
                    navigate(
                      `/sales-orders/${encodeURIComponent(order.soNumber)}/ship`,
                    )
                  }
                >
                  출고 처리
                </Button>
              )}
            {order.status === 'SHIPPED' && canReceiveSalesOrders(role) && (
              <Button
                variant="primary"
                icon={order.receivingStarted ? 'refresh' : 'inbox'}
                onClick={() =>
                  navigate(
                    `/sales-orders/${encodeURIComponent(order.soNumber)}/receive`,
                  )
                }
              >
                {order.receivingStarted ? '다시 도착 확인' : '도착 확인'}
              </Button>
            )}
          </>
        }
      />

      {/* 상태별 안내 */}
      {order.status === 'REJECTED' && (
        <Notice tone="danger" title="본사가 거절한 요청입니다">
          사유: {order.rejectReason ?? '-'}
          {!hq && ' 다시 요청하려면 발주 요청 등록에서 새로 작성하세요.'}
        </Notice>
      )}
      {order.status === 'CANCELLED' && (
        <Notice
          tone={hqCancelled ? 'danger' : undefined}
          title={
            hqCancelled
              ? '본사가 취소한 요청입니다'
              : '지점이 취소한 요청입니다'
          }
        >
          사유: {order.cancelReason ?? '-'}
          {hqCancelled &&
            !hq &&
            ' 필요하면 발주 요청 등록에서 새로 작성하세요.'}
        </Notice>
      )}
      {hqCancelPending && (
        <Notice tone="warn" title="본사 취소 처리 중입니다">
          재고 예약 해제 결과를 아직 확인하지 못해 출고 대기로 남아 있고, 출고는
          막혀 있습니다.
          {canHqCancel
            ? ' 다시 취소를 누르면 결과가 정해집니다.'
            : ' 본사 매니저가 다시 취소하면 결과가 정해집니다.'}
        </Notice>
      )}
      {order.status === 'SHIPPED' && order.receivingStarted && (
        <Notice tone="warn" title="도착 확인 처리 중입니다">
          지점 재고 반영 결과를 아직 확인하지 못해 배송 중으로 남아 있습니다.
          {hq
            ? ' 지점이 다시 도착 확인하면 결과가 정해집니다.'
            : ' 다시 도착 확인을 누르면 처음 입력한 내용으로 결과가 정해집니다.'}
        </Notice>
      )}
      {order.status === 'APPROVING' && (
        <Notice tone="warn" title="승인 처리 중입니다">
          재고 예약 결과를 아직 확인하지 못했습니다.
          {canReview
            ? ' 다시 승인을 누르면 처음 정한 창고로 같은 예약을 확인해 결과가 정해집니다.'
            : ' 본사 매니저가 다시 승인하면 결과가 정해집니다.'}
          {canWriteSalesOrders(role) &&
            ' 승인 처리 중에는 재고가 잡혔을 수 있어서 취소할 수 없습니다.'}
        </Notice>
      )}
      {order.status === 'DRAFT' && (
        <Notice title="작성 중인 요청서입니다">
          임시저장한 요청서라 본사에는 아직 보이지 않습니다.
          {canWriteSalesOrders(role) &&
            ' 이어서 작성에서 고쳐 저장하거나 제출하세요.'}
        </Notice>
      )}
      {showAvailable &&
        shortLines.length > 0 &&
        order.status === 'REQUESTED' && (
          <Notice tone="warn">
            공급 창고의 가용 재고가 요청보다 적은 품목이 {shortLines.length}개
            있습니다. 승인하면 재고 부족으로 막힐 수 있으니 거절 사유로 "재고
            부족"을 고려하세요.
          </Notice>
        )}

      {/* 넓으면 정보와 품목을 옆으로, 1280px보다 좁으면 정보 두 칸을 위에 두고 품목은 아래 전체 폭 */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start">
        <div className="grid items-start gap-4 md:grid-cols-2 xl:flex xl:w-90 xl:shrink-0 xl:flex-col">
          <Card title="요청 정보">
            <KeyValue
              labelWidth={80}
              items={[
                { label: '요청 지점', value: branchLabel },
                {
                  label: '요청자',
                  value: `${order.requestedByName} (${order.requestedBy})`,
                },
                {
                  label: '요청일',
                  value: order.requestedAt
                    ? toDateTime(order.requestedAt)
                    : '-',
                },
                {
                  label: '도착 희망일',
                  value: (
                    <span
                      className={
                        delayed ? 'font-medium text-red-fg' : undefined
                      }
                    >
                      {order.requestedDeliveryDate ?? '-'}
                      {delayed && ' (지연)'}
                    </span>
                  ),
                },
                {
                  label: '승인자',
                  value: order.approvedBy
                    ? `${order.approvedByName ?? ''} (${order.approvedBy})`
                    : '-',
                },
                {
                  label: '출고 창고',
                  value: order.fromWarehouseCode
                    ? label(order.fromWarehouseCode)
                    : '-',
                },
                {
                  label: '총 금액',
                  value: `${formatNumber(order.totalAmount)}원`,
                },
                { label: '메모', value: order.note ?? '-' },
                // 출고한 뒤에만 출고 정보
                ...(order.shippedAt
                  ? [
                      { label: '출고 일자', value: order.shippedDate ?? '-' },
                      { label: '송장번호', value: order.trackingNumber ?? '-' },
                      { label: '출고 메모', value: order.shipMemo ?? '-' },
                    ]
                  : []),
                // 도착 확인한 뒤에만 도착 정보
                ...(order.receivedAt
                  ? [
                      {
                        label: '도착 확인',
                        value: `${order.receivedByName ?? ''} (${order.receivedBy ?? '-'}), ${toDateTime(order.receivedAt)}`,
                      },
                      {
                        label: '차이 사유',
                        value: order.receiveDiscrepancyReason
                          ? ARRIVAL_REASON_LABEL[order.receiveDiscrepancyReason]
                          : '없음',
                      },
                      { label: '도착 메모', value: order.receiveMemo ?? '-' },
                    ]
                  : []),
              ]}
            />
          </Card>
          <Card title="처리 이력">
            <SalesOrderHistory order={order} />
          </Card>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <Card
            title="요청 품목"
            right={
              showAvailable
                ? `${lineSummary}, 가용 재고는 ${supplyLabel} 기준`
                : `${lineSummary}, 부품명, 단위, 단가는 작성 시점 기준`
            }
          >
            <Table
              columns={columns}
              rows={order.lines}
              rowKey={(line) => line.lineNo}
              empty="품목이 없습니다."
            />
          </Card>
        </div>
      </div>

      {approving && (
        <SalesOrderApproveModal
          order={order}
          branchLabel={branchLabel}
          supplyLabel={supplyLabel}
          lineSummary={lineSummary}
          shortItems={shortLines.map((line) => line.name)}
          retry={order.status === 'APPROVING'}
          onClose={() => setApproving(false)}
        />
      )}
      {hqCancelling && order.status === 'APPROVED' && canHqCancel && (
        <SalesOrderHqCancelModal
          order={order}
          onClose={() => setHqCancelling(false)}
        />
      )}
      {cancelling && canBranchCancel && (
        <SalesOrderCancelModal
          order={order}
          onClose={() => setCancelling(false)}
        />
      )}
      {rejecting && (
        <SalesOrderRejectModal
          order={order}
          onClose={() => setRejecting(false)}
        />
      )}
    </>
  )
}
