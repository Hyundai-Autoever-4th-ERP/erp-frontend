import { useState } from 'react'
import { ApiError } from '@/shared/api/client'
import { formatNumber } from '@/shared/lib/format'
import { Button } from '@/shared/ui/button/Button'
import { KeyValue } from '@/shared/ui/key-value/KeyValue'
import { Modal } from '@/shared/ui/modal/Modal'
import { Notice } from '@/shared/ui/notice/Notice'
import { toast } from '@/shared/ui/toast/toastStore'
import { useConfirmPurchaseOrder } from '../api/purchaseOrders'
import { CONFLICT_MESSAGE, isConflict } from '../model/purchaseOrder'
import type { PurchaseOrderDetail } from '../model/types'

type PurchaseOrderDraftConfirmModalProps = {
  order: PurchaseOrderDetail
  /** 입고 창고 이름 (코드 대신) */
  warehouseLabel: string
  onClose: () => void
}

/**
 * 상세 화면에서 작성 중 구매주문 확정 (PO-02c와 같은 내용)
 * - 실패하면 모달에 오류를 보여 주고 머묾, 상세는 다시 불러와서 최신 상태가 보임
 * - 그 사이 다른 사람이 바꿨으면 알리고 닫음 (다시 불러온 상세를 확인하고 다시 확정)
 */
export function PurchaseOrderDraftConfirmModal({
  order,
  warehouseLabel,
  onClose,
}: PurchaseOrderDraftConfirmModalProps) {
  const confirmPurchaseOrder = useConfirmPurchaseOrder()
  const [error, setError] = useState<ApiError>()

  // 처리 중에는 닫지 않음 (요청 결과를 놓치지 않게)
  const close = () => {
    if (!confirmPurchaseOrder.isPending) onClose()
  }

  const submit = () => {
    setError(undefined)
    confirmPurchaseOrder.mutate(
      { poNumber: order.poNumber, version: order.version },
      {
        onSuccess: () => {
          toast.success(`${order.poNumber} 구매주문을 확정했습니다.`)
          onClose()
        },
        onError: (err) => {
          if (isConflict(err)) {
            toast.danger(CONFLICT_MESSAGE)
            onClose()
            return
          }
          setError(
            err instanceof ApiError
              ? err
              : new ApiError(
                  'UNKNOWN',
                  '확정하지 못했습니다. 다시 시도하세요.',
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
      title="구매주문을 확정할까요?"
      description="확정하면 공급사에 전달되며 내용을 수정할 수 없습니다."
      width={520}
      footer={
        <>
          <Button onClick={close} disabled={confirmPurchaseOrder.isPending}>
            닫기
          </Button>
          <Button
            variant="primary"
            onClick={submit}
            busy={confirmPurchaseOrder.isPending}
          >
            확정하고 전달
          </Button>
        </>
      }
    >
      {error && <Notice tone="danger">{error.message}</Notice>}
      <KeyValue
        labelWidth={96}
        items={[
          {
            label: '공급사',
            value: `${order.vendorName} (${order.vendorCode})`,
          },
          { label: '입고 창고', value: warehouseLabel },
          { label: '납기 희망일', value: order.expectedArrival },
          { label: '품목', value: `${order.lines.length}개 품목` },
          {
            label: '합계',
            value: `${formatNumber(order.totalAmount)}원 (부가세 별도)`,
          },
          { label: '메모', value: order.note ?? '-' },
        ]}
      />
      <Notice tone="warn">확정 후 취소는 본사 매니저만 할 수 있습니다.</Notice>
    </Modal>
  )
}
