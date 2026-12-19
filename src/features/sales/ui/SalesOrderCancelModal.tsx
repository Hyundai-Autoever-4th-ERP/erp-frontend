import type { SalesOrderDetail } from '../model/types'
import { useState } from 'react'
import { toast } from '@/shared/ui/toast/toastStore'
import { useCancelSalesOrder } from '../api/salesOrders'
import { ApiError } from '@/shared/api/client'
import { Modal } from '@/shared/ui/modal/Modal'
import { Button } from '@/shared/ui/button/Button'
import { Notice } from '@/shared/ui/notice/Notice'
import { FormField } from '@/shared/ui/form-field/FormField'
import { Textarea } from '@/shared/ui/textarea/Textarea'

// 서버 사유 한도
const MAX_REASON = 200
// 이미 승인, 거절, 취소됐거나 다른 직원이 먼저 바꾼 경우
const CONFLICT_CODES = ['SALES_ORDER_INVALID_STATUS', 'CONCURRENT_MODIFICATION']

type SalesOrderCancelModalProps = {
  order: SalesOrderDetail
  onClose: () => void
}

/**
 * 지점 취소 (지점 사용자, 작성 중이나 승인 대기일 때)
 * - 사유 필수, 취소하면 되돌릴 수 없고 본사에도 사유가 보임
 */
export function SalesOrderCancelModal({
  order,
  onClose,
}: SalesOrderCancelModalProps) {
  const cancelSalesOrder = useCancelSalesOrder()
  const [reason, setReason] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string>()
  const reasonMissing = reason.trim() === ''

  // 처리 중에는 닫지 않음
  const close = () => {
    if (!cancelSalesOrder.isPending) onClose()
  }

  const submit = () => {
    setSubmitted(true)
    if (reasonMissing || cancelSalesOrder.isPending) return
    setError(undefined)
    cancelSalesOrder.mutate(
      {
        soNumber: order.soNumber,
        version: order.version,
        reason: reason.trim(),
      },
      {
        onSuccess: (cancelled) => {
          toast.success(`${cancelled.soNumber} 발주 요청을 취소했습니다.`)
          onClose()
        },
        onError: (err) => {
          const status = err instanceof ApiError ? err.status : undefined
          const code = err instanceof ApiError ? err.code : undefined
          if (status === 403) {
            toast.danger('발주 요청을 취소할 권한이 없습니다.')
            onClose()
            return
          }
          // 본사가 승인을 시작해 재고가 잡혔을 수 있음 : 결과가 정해질 때까지 취소할 수 없음
          if (code === 'SALES_ORDER_APPROVING') {
            toast.danger(
              `본사가 승인 처리 중이라 취소할 수 없습니다. 승인 결과가 정해진 뒤 다시 확인하세요.`,
            )
            onClose()
            return
          }
          if (code && CONFLICT_CODES.includes(code)) {
            toast.danger(
              '이미 처리됐거나 다른 직원이 먼저 바꿨습니다. 바뀐 상태를 확인하세요.',
            )
            onClose()
            return
          }
          if (status === undefined || status >= 500) {
            setError('일시적인 오류로 취소하지 못했습니다. 다시 시도하세요.')
            return
          }
          // 400 사유 오류 등: 서버 안내
          setError(err instanceof ApiError ? err.message : undefined)
        },
      },
    )
  }
  return (
    <Modal
      open
      onClose={close}
      title={`${order.soNumber} 취소`}
      width={480}
      footer={
        <>
          <Button onClick={close} disabled={cancelSalesOrder.isPending}>
            닫기
          </Button>
          <Button
            variant="dangerFill"
            icon="ban"
            onClick={submit}
            busy={cancelSalesOrder.isPending}
          >
            취소 확정
          </Button>
        </>
      }
    >
      <Notice tone="danger">
        {order.status === 'DRAFT'
          ? '취소하면 되돌릴 수 없고, 임시저장한 내용은 더 고칠 수 없습니다.'
          : '취소하면 되돌릴 수 없고, 본사에도 취소 사유가 보입니다.'}
      </Notice>
      {error && <Notice tone="danger">{error}</Notice>}
      <FormField
        label="사유"
        required
        message={
          submitted && reasonMissing
            ? { tone: 'error', text: '취소 사유를 입력하세요.' }
            : undefined
        }
      >
        <Textarea
          value={reason}
          onChange={(event) => {
            setReason(event.target.value)
            setError(undefined)
          }}
          maxLength={MAX_REASON}
          rows={3}
          placeholder="예) 중복 요청, 수량 다시 정해서 새로 요청"
          data-autofocus
        />
      </FormField>
    </Modal>
  )
}
