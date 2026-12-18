import { useState } from 'react'
import { ApiError } from '@/shared/api/client'
import { Button } from '@/shared/ui/button/Button'
import { FormField } from '@/shared/ui/form-field/FormField'
import { Modal } from '@/shared/ui/modal/Modal'
import { Notice } from '@/shared/ui/notice/Notice'
import { Select } from '@/shared/ui/select/Select'
import { Textarea } from '@/shared/ui/textarea/Textarea'
import { toast } from '@/shared/ui/toast/toastStore'
import { useRejectSalesOrder } from '../api/salesOrders'
import type { SalesOrderDetail } from '../model/types'

// 거절 사유 분류 (워크북 SO-02-M1), 서버에는 "분류: 메모" 한 줄로 보냄
const REASON_TYPES = ['재고 부족', '정책 위반', '중복 요청', '기타'] as const
type ReasonType = (typeof REASON_TYPES)[number]
const REASON_OPTIONS = REASON_TYPES.map((value) => ({ value, label: value }))

// 서버 사유 한도는 200자, 분류 글자("중복 요청: ")를 붙여도 넘지 않게 190자
const MAX_MEMO = 190

type SalesOrderRejectModalProps = {
  order: SalesOrderDetail
  onClose: () => void
}

/**
 * SO-02-M1 거절 사유 (HQ_MANAGER, 승인 대기일 때)
 * - 분류 필수, 메모는 기타일 때 필수
 * - 거절하면 되돌릴 수 없고, 지점이 상세에서 사유를 확인함
 */
export function SalesOrderRejectModal({
  order,
  onClose,
}: SalesOrderRejectModalProps) {
  const rejectSalesOrder = useRejectSalesOrder()
  const [reasonType, setReasonType] = useState<ReasonType | ''>('')
  const [memo, setMemo] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string>()

  const memoRequired = reasonType === '기타'
  const memoMissing = memoRequired && memo.trim() === ''
  const canSubmit = reasonType !== '' && !memoMissing

  // 처리 중에는 닫지 않음 (요청 결과를 놓치지 않게)
  const close = () => {
    if (!rejectSalesOrder.isPending) onClose()
  }

  const submit = () => {
    setSubmitted(true)
    if (!canSubmit || rejectSalesOrder.isPending) return
    setError(undefined)
    rejectSalesOrder.mutate(
      {
        soNumber: order.soNumber,
        reason: memo.trim() ? `${reasonType}: ${memo.trim()}` : reasonType,
      },
      {
        onSuccess: () => {
          toast.success(`${order.soNumber} 발주 요청을 거절했습니다.`)
          onClose()
        },
        onError: (err) => {
          const status = err instanceof ApiError ? err.status : undefined
          if (status === 403) {
            toast.danger('발주 요청을 거절할 권한이 없습니다.')
            onClose()
            return
          }
          // 그 사이 승인, 거절, 취소된 경우: 다시 불러온 상세를 보게 닫음
          if (
            err instanceof ApiError &&
            err.code === 'SALES_ORDER_INVALID_STATUS'
          ) {
            toast.danger('이미 처리된 요청입니다. 바뀐 상태를 확인하세요.')
            onClose()
            return
          }
          if (status === undefined || status >= 500) {
            setError('일시적인 오류로 거절하지 못했습니다. 다시 시도하세요.')
            return
          }
          // 400 사유 오류, 409 승인 처리 중 등: 서버 안내
          setError(err instanceof ApiError ? err.message : undefined)
        },
      },
    )
  }

  return (
    <Modal
      open
      onClose={close}
      title={`${order.soNumber} 거절`}
      width={480}
      footer={
        <>
          <Button onClick={close} disabled={rejectSalesOrder.isPending}>
            취소
          </Button>
          <Button
            variant="dangerFill"
            icon="x"
            onClick={submit}
            busy={rejectSalesOrder.isPending}
          >
            거절 확정
          </Button>
        </>
      }
    >
      <Notice tone="danger">
        거절하면 되돌릴 수 없고, 요청한 지점에 사유가 보입니다.
      </Notice>
      {error && <Notice tone="danger">{error}</Notice>}
      <FormField
        label="사유"
        required
        message={
          submitted && reasonType === ''
            ? { tone: 'error', text: '거절 사유를 고르세요.' }
            : undefined
        }
      >
        <Select
          options={REASON_OPTIONS}
          value={reasonType}
          onChange={(value) => {
            setReasonType(value)
            setError(undefined)
          }}
          placeholder="선택"
          data-autofocus
        />
      </FormField>
      <FormField
        label="메모"
        required={memoRequired}
        help={memoRequired ? undefined : '선택 입력, 지점에 전할 자세한 사유'}
        message={
          submitted && memoMissing
            ? { tone: 'error', text: '사유가 기타이면 메모를 입력하세요.' }
            : undefined
        }
      >
        <Textarea
          value={memo}
          onChange={(event) => {
            setMemo(event.target.value)
            setError(undefined)
          }}
          maxLength={MAX_MEMO}
          rows={3}
          placeholder="요청자에게 전할 자세한 사유"
        />
      </FormField>
    </Modal>
  )
}
