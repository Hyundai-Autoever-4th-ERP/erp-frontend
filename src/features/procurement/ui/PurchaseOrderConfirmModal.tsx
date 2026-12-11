// 확정 확인 모달

import {
  useConfirmPurchaseOrder,
  useCreatePurchaseOrder,
} from '../api/purchaseOrders'
import type { CreatePurchaseOrderInput } from '../model/types'
import { ApiError } from '@/shared/api/client'
import { formatNumber } from '@/shared/lib/format'
import { Button } from '@/shared/ui/button/Button'
import { KeyValue } from '@/shared/ui/key-value/KeyValue'
import { Modal } from '@/shared/ui/modal/Modal'
import { Notice } from '@/shared/ui/notice/Notice'
import { toast } from '@/shared/ui/toast/toastStore'
import { useState } from 'react'
import { useNavigate } from 'react-router'

type PurchaseOrderConfirmModalProps = {
  /** 서버에 보낼 작성 내용 */
  input: CreatePurchaseOrderInput
  /** 화면에 보여 줄 이름들 (코드 대신) */
  vendorLabel: string
  warehouseLabel: string
  /** 예) 2개 품목, 50 SET, 100 EA */
  lineSummary: string
  totalAmount: number
  onClose: () => void
}

/**
 * PO-02c 구매주문 확정 확인 모달
 * - 서버에 "작성하면서 확정" 이 없어서 작성(POST) 뒤 확정(confirm)을 이어서 요청
 * - 작성은 됐는데 확정이 실패하면 작성 중으로 남았다고 알리고 목록으로 이동
 */
export function PurchaseOrderConfirmModal({
  input,
  vendorLabel,
  warehouseLabel,
  lineSummary,
  totalAmount,
  onClose,
}: PurchaseOrderConfirmModalProps) {
  const navigate = useNavigate()
  const createPurchaseOrder = useCreatePurchaseOrder()
  const confirmPurchaseOrder = useConfirmPurchaseOrder()
  const [error, setError] = useState<ApiError>()
  const pending =
    createPurchaseOrder.isPending || confirmPurchaseOrder.isPending

  // 처리 중에는 닫지 않음
  const close = () => {
    if (!pending) onClose()
  }

  const submit = async () => {
    setError(undefined)

    // 1) 작성: 실패하면 아무것도 저장되지 않았으니 모달에 오류 보여주고 유지
    let poNumber: string
    try {
      poNumber = (await createPurchaseOrder.mutateAsync(input)).poNumber
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err
          : new ApiError('UNKNOWN', '저장하지 못했습니다. 다시 시도하세요.'),
      )
      return
    }

    // 2) 확정: 실패해도 작성 중으로는 저장됐으니 알리고 목록으로 이동
    try {
      await confirmPurchaseOrder.mutateAsync(poNumber)
      toast.success(`${poNumber} 구매주문을 확정했습니다.`)
    } catch (err) {
      const reason = err instanceof ApiError ? ` ${err.message}` : ''
      toast.danger(
        `${poNumber} 구매주문을 작성 중으로 저장했지만 확정하지 못했습니다.${reason}`,
      )
    }
    navigate('/purchase-orders')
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
          <Button onClick={close} disabled={pending}>
            이전
          </Button>
          <Button variant="primary" onClick={submit} busy={pending}>
            확정하고 전달
          </Button>
        </>
      }
    >
      {error && <Notice tone="danger">{error.message}</Notice>}
      <KeyValue
        labelWidth={96}
        items={[
          { label: '공급사', value: vendorLabel },
          { label: '입고 창고', value: warehouseLabel },
          { label: '납기 희망일', value: input.expectedArrival },
          { label: '품목', value: lineSummary },
          {
            label: '합계',
            value: `${formatNumber(totalAmount)}원 (부가세 별도)`,
          },
          { label: '메모', value: input.note ?? '-' },
        ]}
      />
      <Notice tone="warn">확정 후 취소는 본사 매니저만 할 수 있습니다.</Notice>
    </Modal>
  )
}
