import { useState } from 'react'
import { ApiError } from '@/shared/api/client'
import { Button } from '@/shared/ui/button/Button'
import { FormField } from '@/shared/ui/form-field/FormField'
import { Modal } from '@/shared/ui/modal/Modal'
import { Notice } from '@/shared/ui/notice/Notice'
import { RadioGroup } from '@/shared/ui/radio-group/RadioGroup'
import { Textarea } from '@/shared/ui/textarea/Textarea'
import { toast } from '@/shared/ui/toast/toastStore'
import { useCancelPurchaseOrder } from '../api/purchaseOrders'
import { CONFLICT_MESSAGE, isConflict } from '../model/purchaseOrder'
import type { PurchaseOrderDetail } from '../model/types'

// 취소 사유 분류 (서버에는 "분류: 상세 사유" 한 줄로 보냄)
const REASON_TYPES = ['공급사 사정', '수량 변경', '중복 발주', '기타'] as const
type ReasonType = (typeof REASON_TYPES)[number]

// 서버 사유 한도는 200자, 분류 글자("공급사 사정: ")를 붙여도 넘지 않게 190자
const MAX_DETAIL = 190

type PurchaseOrderCancelModalProps = {
  order: PurchaseOrderDetail
  onClose: () => void
}

/**
 * PO-03x 구매주문 취소 (ADMIN, HQ_MANAGER)
 * - 사유 분류와 상세 사유 모두 필수
 * - 확정된 주문이면 공급사에 따로 알려야 한다고 안내
 * - 그 사이 다른 사람이 바꿨으면 알리고 닫음 (다시 불러온 상세를 확인하고 다시 취소)
 */
export function PurchaseOrderCancelModal({
  order,
  onClose,
}: PurchaseOrderCancelModalProps) {
  const cancelPurchaseOrder = useCancelPurchaseOrder()
  const [reasonType, setReasonType] = useState<ReasonType | ''>('')
  const [detail, setDetail] = useState('')
  const [error, setError] = useState<ApiError>()

  const canSubmit = reasonType !== '' && detail.trim() !== ''

  // 처리 중에는 닫지 않음 (요청 결과를 놓치지 않게)
  const close = () => {
    if (!cancelPurchaseOrder.isPending) onClose()
  }

  const submit = () => {
    if (!canSubmit) return
    setError(undefined)
    cancelPurchaseOrder.mutate(
      {
        poNumber: order.poNumber,
        version: order.version,
        reason: `${reasonType}: ${detail.trim()}`,
      },
      {
        onSuccess: () => {
          toast.success(`${order.poNumber} 구매주문을 취소했습니다.`)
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
                  '취소하지 못했습니다. 다시 시도하세요.',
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
      title={`구매주문 취소, ${order.poNumber}`}
      description="취소한 구매주문은 되돌릴 수 없습니다."
      // 사유 4개가 한 줄에 줄바꿈 없이 들어가는 너비
      width={560}
      footer={
        <>
          <Button onClick={close} disabled={cancelPurchaseOrder.isPending}>
            닫기
          </Button>
          <Button
            variant="dangerFill"
            onClick={submit}
            disabled={!canSubmit}
            busy={cancelPurchaseOrder.isPending}
          >
            구매주문 취소
          </Button>
        </>
      }
    >
      {error && <Notice tone="danger">{error.message}</Notice>}
      <RadioGroup
        label="사유"
        required
        options={REASON_TYPES.map((type) => ({ value: type, label: type }))}
        value={reasonType}
        onChange={(value) => {
          setReasonType(value)
          setError(undefined)
        }}
      />
      <FormField label="상세 사유" required>
        <Textarea
          value={detail}
          onChange={(event) => {
            setDetail(event.target.value)
            setError(undefined)
          }}
          maxLength={MAX_DETAIL}
          rows={3}
          placeholder="예) 수량을 30개로 줄여 다시 발주 예정"
        />
      </FormField>
      {order.status === 'CONFIRMED' && (
        <Notice tone="warn">
          공급사에는 이미 전달된 주문입니다. 취소 사실은 공급사에 따로 알려야
          합니다.
        </Notice>
      )}
    </Modal>
  )
}
