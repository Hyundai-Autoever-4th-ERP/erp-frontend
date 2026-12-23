// PO-03 구매주문 상세

import { useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { useWarehouses } from '@/features/inventory/api/warehouses'
import { useItems } from '@/features/item/api/items'
import { usePurchaseOrder } from '@/features/procurement/api/purchaseOrders'
import {
  canCancelPurchaseOrders,
  canReceivePurchaseOrders,
} from '@/features/procurement/model/permissions'
import {
  arrivalNote,
  isDelayed,
  PO_STATUS,
} from '@/features/procurement/model/purchaseOrder'
import type { PurchaseOrderLine } from '@/features/procurement/model/types'
import { PurchaseOrderCancelModal } from '@/features/procurement/ui/PurchaseOrderCancelModal'
import { PurchaseOrderDraftConfirmModal } from '@/features/procurement/ui/PurchaseOrderDraftConfirmModal'
import { PurchaseOrderHistory } from '@/features/procurement/ui/PurchaseOrderHistory'
import { PurchaseOrderReceiveModal } from '@/features/procurement/ui/PurchaseOrderReceiveModal'
import { ApiError } from '@/shared/api/client'
import { today } from '@/shared/lib/date'
import { formatNumber, formatQuantityByUnit } from '@/shared/lib/format'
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

export function PurchaseOrderDetailPage() {
  const { id: poNumber = '' } = useParams()
  const navigate = useNavigate()
  // 목록에서 넘겨준 검색 조건 (경로 표시로 돌아갈 때 그대로 보이게)
  const listSearch = (useLocation().state as { listSearch?: string } | null)
    ?.listSearch
  const listPath = `/purchase-orders${listSearch ?? ''}`
  const role = useSessionStore((state) => state.user?.role)
  const [confirming, setConfirming] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [receiving, setReceiving] = useState(false)

  const { data: order, isPending, error, refetch } = usePurchaseOrder(poNumber)
  const { data: warehouses = [] } = useWarehouses()
  // 상세에 없는 단위를 채우려고 이 발주의 부품만 조회 (수정 화면과 같은 방식)
  const items = useItems(
    {
      skus: order?.lines.map((line) => line.sku).join(','),
      page: 0,
      size: 100,
    },
    { enabled: order !== undefined },
  )
  const unitBySku = new Map(
    (items.data?.content ?? []).map((item) => [item.sku, item.unit]),
  )

  const breadcrumb = (
    <Breadcrumb
      items={[{ label: '구매주문(PO)', to: listPath }, { label: poNumber }]}
    />
  )

  if (isPending) {
    return (
      <>
        {breadcrumb}
        <PageHeader title={poNumber} />
        <StateView title="구매주문을 불러오는 중입니다." />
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
              ? '구매주문을 찾을 수 없습니다'
              : '구매주문을 불러오지 못했습니다'
          }
          description={
            notFound
              ? `${poNumber} 구매주문이 없습니다. 번호를 확인하세요.`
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

  const todayString = today()
  const warehouseLabel =
    warehouses.find((warehouse) => warehouse.code === order.targetWarehouseCode)
      ?.name ?? order.targetWarehouseCode
  const note = arrivalNote(order, todayString)
  const arrival = note
    ? `${order.expectedArrival} (${note})`
    : order.expectedArrival
  const isDraft = order.status === 'DRAFT'
  // 작성 중, 확정 상태만 취소 가능 (본사 매니저 이상)
  const canCancel =
    (isDraft || order.status === 'CONFIRMED') && canCancelPurchaseOrders(role)
  const received = order.status === 'RECEIVED'
  // 확정, 입고 처리 중(재고 반영 확인 전이라 다시 입고) 상태만 입고 가능
  const canReceive =
    (order.status === 'CONFIRMED' || order.status === 'RECEIVING') &&
    canReceivePurchaseOrders(role)
  // 취소 옆에 다른 버튼(수정, 확정, 입고 처리)이 있으면 구분선으로 떼어 잘못 누르지 않게
  const hasMainActions = isDraft || canReceive
  // 단위가 다른 수량은 더하지 않고 단위마다 따로 셈 (단위를 아직 못 불러왔으면 숫자만)
  const quantityTotals = formatQuantityByUnit(
    order.lines.map((line) => ({
      unit: unitBySku.get(line.sku) ?? '',
      quantity: line.quantity,
    })),
  )

  const columns: TableColumn<PurchaseOrderLine>[] = [
    { key: 'sku', header: 'SKU', width: 150, render: (line) => line.sku },
    {
      key: 'name',
      header: '부품명',
      width: 220,
      render: (line) => line.name,
      footer: '합계 (부가세 별도)',
    },
    {
      key: 'unit',
      header: '단위',
      width: 56,
      render: (line) => unitBySku.get(line.sku) ?? '-',
    },
    {
      key: 'quantity',
      header: '수량',
      width: 96,
      align: 'right',
      render: (line) => formatNumber(line.quantity),
      footer: <span className="whitespace-nowrap">{quantityTotals}</span>,
    },
    // 입고된 주문만 입고 수량을 보여 줌
    ...(received
      ? [
          {
            key: 'received',
            header: '입고 수량',
            width: 84,
            align: 'right' as const,
            render: (line: PurchaseOrderLine) =>
              formatNumber(line.receivedQuantity),
          },
        ]
      : []),
    {
      key: 'unitPrice',
      header: '단가 (원)',
      width: 100,
      align: 'right',
      render: (line) => formatNumber(line.unitPrice),
    },
    {
      key: 'amount',
      header: '금액 (원)',
      width: 120,
      align: 'right',
      render: (line) => formatNumber(line.lineAmount),
      footer: formatNumber(order.totalAmount),
    },
  ]

  return (
    <>
      {breadcrumb}
      <PageHeader
        title={order.poNumber}
        badges={
          <Badge tone={PO_STATUS[order.status].tone}>
            {PO_STATUS[order.status].label}
          </Badge>
        }
        description={`${order.vendorName}, ${warehouseLabel}, 납기 희망일 ${arrival}`}
        actions={
          <>
            {canCancel && (
              <>
                <Button
                  variant="danger"
                  icon="ban"
                  onClick={() => setCancelling(true)}
                >
                  구매주문 취소
                </Button>
                {hasMainActions && (
                  <span aria-hidden="true" className="mx-2 h-6 w-px bg-line" />
                )}
              </>
            )}
            {isDraft && (
              <>
                <Button
                  onClick={() =>
                    navigate(`/purchase-orders/${order.poNumber}/edit`)
                  }
                >
                  수정
                </Button>
                <Button
                  variant="primary"
                  icon="check"
                  onClick={() => setConfirming(true)}
                >
                  확정
                </Button>
              </>
            )}
            {canReceive && (
              <Button
                variant="primary"
                icon="inbox"
                onClick={() => setReceiving(true)}
              >
                입고 처리
              </Button>
            )}
          </>
        }
      />

      {/* 넓으면 정보와 품목을 옆으로, 1280px보다 좁으면 정보 두 칸을 위에 두고 품목은 아래 전체 폭 */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start">
        <div className="grid items-start gap-4 md:grid-cols-2 xl:flex xl:w-90 xl:shrink-0 xl:flex-col">
          <Card title="기본 정보">
            <KeyValue
              labelWidth={80}
              items={[
                {
                  label: '공급사',
                  value: `${order.vendorName} (${order.vendorCode})`,
                },
                { label: '입고 창고', value: warehouseLabel },
                {
                  label: '납기 희망일',
                  value: (
                    <span
                      className={
                        isDelayed(order, todayString)
                          ? 'font-medium text-red-fg'
                          : undefined
                      }
                    >
                      {arrival}
                    </span>
                  ),
                },
                {
                  label: '총액',
                  value: `${formatNumber(order.totalAmount)}원 (부가세 별도)`,
                },
                { label: '메모', value: order.note ?? '-' },
              ]}
            />
          </Card>
          <Card title="처리 이력">
            <PurchaseOrderHistory order={order} />
          </Card>
        </div>

        <Card
          title="품목"
          right={`${order.lines.length}개 품목, 단가는 작성 시점 기준`}
          className="min-w-0 flex-1"
        >
          <Table
            columns={columns}
            rows={order.lines}
            rowKey={(line) => line.sku}
          />
          {isDraft && (
            <Notice>
              작성 중인 구매주문은 아직 공급사에 전달되지 않았습니다. 확정하면
              공급사에 전달됩니다.
            </Notice>
          )}
          {order.status === 'CONFIRMED' && (
            <Notice>
              입고 처리하면 {warehouseLabel} 재고가 늘어나며, 같은 구매주문은 한
              번만 입고할 수 있습니다.
            </Notice>
          )}
          {order.status === 'RECEIVING' && (
            <Notice tone="warn">
              재고 반영 결과를 확인하지 못해 입고 처리 중으로 남아 있습니다.
              입고 처리를 다시 누르면 이어서 처리하며, 재고는 한 번만
              늘어납니다.
            </Notice>
          )}
        </Card>
      </div>

      {confirming && (
        <PurchaseOrderDraftConfirmModal
          order={order}
          warehouseLabel={warehouseLabel}
          onClose={() => setConfirming(false)}
        />
      )}
      {receiving && (
        <PurchaseOrderReceiveModal
          order={order}
          warehouseLabel={warehouseLabel}
          onClose={() => setReceiving(false)}
        />
      )}
      {cancelling && (
        <PurchaseOrderCancelModal
          order={order}
          onClose={() => setCancelling(false)}
        />
      )}
    </>
  )
}
