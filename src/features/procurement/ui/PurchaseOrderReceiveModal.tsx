import { useState } from 'react'
import { ApiError } from '@/shared/api/client'
import { formatNumber } from '@/shared/lib/format'
import { Button } from '@/shared/ui/button/Button'
import { KeyValue } from '@/shared/ui/key-value/KeyValue'
import { Modal } from '@/shared/ui/modal/Modal'
import { Notice } from '@/shared/ui/notice/Notice'
import { Table, type TableColumn } from '@/shared/ui/table/Table'
import { toast } from '@/shared/ui/toast/toastStore'
import { useReceivePurchaseOrder } from '../api/purchaseOrders'
import { CONFLICT_MESSAGE, isConflict } from '../model/purchaseOrder'
import type { PurchaseOrderDetail, PurchaseOrderLine } from '../model/types'

const COLUMNS: TableColumn<PurchaseOrderLine>[] = [
  {
    key: 'item',
    header: '부품',
    render: (line) => (
      <div className="flex flex-col">
        <span>{line.name}</span>
        <span className="text-caption text-sub">{line.sku}</span>
      </div>
    ),
  },
  {
    key: 'quantity',
    header: '입고 수량',
    width: 100,
    align: 'right',
    render: (line) => (
      <span className="text-green-fg">+{formatNumber(line.quantity)}</span>
    ),
  },
]

/** 입고 결과를 확인하지 못한 오류인지 (재고 서비스 지연 503, 서버 연결 실패) */
const isUncertain = (err: unknown) =>
  err instanceof ApiError && (err.status === 503 || err.code === 'NETWORK')

type PurchaseOrderReceiveModalProps = {
  order: PurchaseOrderDetail
  /** 입고 창고 이름 (코드 대신) */
  warehouseLabel: string
  onClose: () => void
}

/**
 * PO-03m 입고 처리 (확정, 입고 처리 중 상태)
 * - 전량 입고만 가능, 입고 시각과 입고자는 서버가 기록
 * - 그 사이 다른 사람이 바꿨거나 이미 입고됐으면 알리고 닫음 (다시 불러온 상세를 확인)
 * - 결과를 확인하지 못하면 입고 처리 중으로 남았을 수 있다고 알리고 닫음 (상세에서 다시 입고)
 */
export function PurchaseOrderReceiveModal({
  order,
  warehouseLabel,
  onClose,
}: PurchaseOrderReceiveModalProps) {
  const receivePurchaseOrder = useReceivePurchaseOrder()
  const [error, setError] = useState<ApiError>()

  // 처리 중에는 닫지 않음 (요청 결과를 놓치지 않게)
  const close = () => {
    if (!receivePurchaseOrder.isPending) onClose()
  }

  const submit = () => {
    setError(undefined)
    receivePurchaseOrder.mutate(
      { poNumber: order.poNumber, version: order.version },
      {
        onSuccess: () => {
          toast.success(`${order.poNumber} 구매주문을 입고 처리했습니다.`)
          onClose()
        },
        onError: (err) => {
          if (isConflict(err)) {
            toast.danger(CONFLICT_MESSAGE)
            onClose()
            return
          }
          if (
            err instanceof ApiError &&
            err.code === 'PURCHASE_ORDER_INVALID_STATUS'
          ) {
            toast.danger(
              '이미 입고됐거나 입고할 수 없는 상태입니다. 재고는 바뀌지 않았습니다.',
            )
            onClose()
            return
          }
          if (isUncertain(err)) {
            toast.danger(
              '재고 반영 결과를 확인하지 못했습니다. 상태를 확인하고 입고 처리 중이면 다시 입고하세요.',
            )
            onClose()
            return
          }
          setError(
            err instanceof ApiError
              ? err
              : new ApiError(
                  'UNKNOWN',
                  '입고하지 못했습니다. 다시 시도하세요.',
                ),
          )
        },
      },
    )
  }

  return (
    <Modal
      open
      onClose={close}
      title={`입고 처리, ${order.poNumber}`}
      description={`${order.vendorName}, ${warehouseLabel}`}
      width={560}
      footer={
        <>
          <Button onClick={close} disabled={receivePurchaseOrder.isPending}>
            닫기
          </Button>
          <Button
            variant="primary"
            onClick={submit}
            busy={receivePurchaseOrder.isPending}
          >
            입고 확정
          </Button>
        </>
      }
    >
      {error && <Notice tone="danger">{error.message}</Notice>}
      <KeyValue
        labelWidth={96}
        items={[
          { label: '입고 창고', value: warehouseLabel },
          { label: '품목', value: `${order.lines.length}개 품목` },
          { label: '입고 시각', value: '입고 확정을 누른 시점으로 기록' },
        ]}
      />
      <Table columns={COLUMNS} rows={order.lines} rowKey={(line) => line.sku} />
      <Notice tone="warn">
        전량 입고만 가능합니다. 입고하면 {warehouseLabel} 재고가 바로 늘어나며
        되돌릴 수 없습니다.
      </Notice>
    </Modal>
  )
}
