// 확정 확인 모달

import {
  useConfirmPurchaseOrder,
  useCreatePurchaseOrder,
  useUpdatePurchaseOrder,
} from '../api/purchaseOrders'
import { CONFLICT_MESSAGE, isConflict } from '../model/purchaseOrder'
import type {
  CreatePurchaseOrderInput,
  UpdatePurchaseOrderInput,
} from '../model/types'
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
  /** 서버에 보낼 작성 내용 (수정 화면에서는 모달에 보여 주는 용도) */
  input: CreatePurchaseOrderInput
  /** 수정 화면: 새로 작성하지 않고 이 발주를 바뀐 값으로 저장한 뒤 확정 */
  edit?: {
    poNumber: string
    /** 수정 화면을 열 때 받은 version */
    version: number
    changes: UpdatePurchaseOrderInput
  }
  /** 화면에 보여 줄 이름들 (코드 대신) */
  vendorLabel: string
  warehouseLabel: string
  /** 예) 2개 품목, 50 SET, 100 EA */
  lineSummary: string
  totalAmount: number
  onClose: () => void
  /** 끝나고 다른 화면으로 이동하기 직전에 부름 (작성 화면의 나가기 확인을 끄는 용도) */
  onLeave?: () => void
}

/**
 * PO-02c 구매주문 확정 확인 모달
 * - 서버에 "작성하면서 확정" 이 없어서 작성(POST) 뒤 확정(confirm)을 이어서 요청
 * - 작성은 됐는데 확정이 실패하면 작성 중으로 남았다고 알리고 목록으로 이동
 * - 수정 화면에서는 작성 대신 수정(PATCH) 뒤 확정, 끝나면 상세로 이동
 * - 확정에는 바로 앞 요청(작성 또는 수정) 응답의 version을 보냄
 */
export function PurchaseOrderConfirmModal({
  input,
  edit,
  vendorLabel,
  warehouseLabel,
  lineSummary,
  totalAmount,
  onClose,
  onLeave,
}: PurchaseOrderConfirmModalProps) {
  const navigate = useNavigate()
  const createPurchaseOrder = useCreatePurchaseOrder()
  const updatePurchaseOrder = useUpdatePurchaseOrder()
  const confirmPurchaseOrder = useConfirmPurchaseOrder()
  const [error, setError] = useState<ApiError>()
  const pending =
    createPurchaseOrder.isPending ||
    updatePurchaseOrder.isPending ||
    confirmPurchaseOrder.isPending

  // 처리 중에는 닫지 않음
  const close = () => {
    if (!pending) onClose()
  }

  const submit = async () => {
    setError(undefined)

    // 1) 저장 (작성 또는 수정): 실패하면 아무것도 바뀌지 않았으니 모달에 오류 보여주고 유지
    let poNumber: string
    let version: number
    try {
      if (!edit) {
        const created = await createPurchaseOrder.mutateAsync(input)
        poNumber = created.poNumber
        version = created.version
      } else {
        poNumber = edit.poNumber
        version = edit.version
        // 바뀐 값이 없으면 저장은 건너뛰고 확정만
        if (Object.keys(edit.changes).length > 0) {
          const updated = await updatePurchaseOrder.mutateAsync({
            poNumber,
            version,
            input: edit.changes,
          })
          version = updated.version
        }
      }
    } catch (err) {
      // 그 사이 다른 사람이 바꿨으면 입력값을 다시 보내지 않고 상세에서 최신 내용을 확인하게 함
      if (edit && isConflict(err)) {
        toast.danger(CONFLICT_MESSAGE)
        onLeave?.()
        navigate(`/purchase-orders/${edit.poNumber}`)
        return
      }
      setError(
        err instanceof ApiError
          ? err
          : new ApiError('UNKNOWN', '저장하지 못했습니다. 다시 시도하세요.'),
      )
      return
    }

    // 2) 확정: 실패해도 작성 중으로는 저장됐으니 알리고 이동 (작성은 목록, 수정은 상세로)
    try {
      await confirmPurchaseOrder.mutateAsync({ poNumber, version })
      toast.success(`${poNumber} 구매주문을 확정했습니다.`)
    } catch (err) {
      const reason = isConflict(err)
        ? ` ${CONFLICT_MESSAGE}`
        : err instanceof ApiError
          ? ` ${err.message}`
          : ''
      toast.danger(
        `${poNumber} 구매주문을 작성 중으로 저장했지만 확정하지 못했습니다.${reason}`,
      )
    }
    onLeave?.()
    navigate(edit ? `/purchase-orders/${poNumber}` : '/purchase-orders')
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
