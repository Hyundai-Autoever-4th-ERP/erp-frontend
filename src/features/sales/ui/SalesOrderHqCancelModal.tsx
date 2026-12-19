import { useState } from 'react'
import { ApiError } from '@/shared/api/client'
import { Button } from '@/shared/ui/button/Button'
import { FormField } from '@/shared/ui/form-field/FormField'
import { KeyValue } from '@/shared/ui/key-value/KeyValue'
import { Modal } from '@/shared/ui/modal/Modal'
import { Notice } from '@/shared/ui/notice/Notice'
import { Textarea } from '@/shared/ui/textarea/Textarea'
import { toast } from '@/shared/ui/toast/toastStore'
import { useHqCancelSalesOrder } from '../api/salesOrders'
import type { SalesOrderDetail } from '../model/types'

// 서버 사유 한도
const MAX_REASON = 200
// 이미 출고를 시작했거나 다른 직원이 먼저 바꾼 경우
const CONFLICT_CODES = ['SALES_ORDER_INVALID_STATUS', 'CONCURRENT_MODIFICATION']

type SalesOrderHqCancelModalProps = {
  order: SalesOrderDetail
  onClose: () => void
}

/**
 * 출고 대기 요청서 본사 취소 (ADMIN, HQ_MANAGER)
 * - 처음 취소: 사유 필수, 확정하면 재고 예약이 풀리고 취소가 됨
 * - 다시 취소 (본사 취소 진행 중): 처음 사유가 남으므로 입력 없이 결과만 확인
 */
export function SalesOrderHqCancelModal({
  order,
  onClose,
}: SalesOrderHqCancelModalProps) {
  const hqCancelSalesOrder = useHqCancelSalesOrder()
  const retry = order.hqCancelStarted
  const [reason, setReason] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string>()
  const reasonMissing = !retry && reason.trim() === ''

  // 처리 중에는 닫지 않음 (요청 결과를 놓치지 않게)
  const close = () => {
    if (!hqCancelSalesOrder.isPending) onClose()
  }

  const submit = () => {
    setSubmitted(true)
    if (reasonMissing || hqCancelSalesOrder.isPending) return
    setError(undefined)
    hqCancelSalesOrder.mutate(
      {
        soNumber: order.soNumber,
        version: order.version,
        // 다시 취소할 때도 사유는 필수라 처음 사유를 그대로 보냄 (서버는 처음 사유를 유지)
        reason: retry ? (order.cancelReason ?? '본사 취소') : reason.trim(),
      },
      {
        onSuccess: (cancelled) => {
          toast.success(
            `${cancelled.soNumber} 발주 요청을 취소했습니다. 잡아 둔 재고 예약을 풀었습니다.`,
          )
          onClose()
        },
        onError: (err) => {
          const status = err instanceof ApiError ? err.status : undefined
          if (status === 403) {
            toast.danger('발주 요청을 취소할 권한이 없습니다.')
            onClose()
            return
          }
          if (err instanceof ApiError && CONFLICT_CODES.includes(err.code)) {
            toast.danger(
              '이미 출고를 시작했거나 다른 직원이 먼저 바꿨습니다. 최신 내용을 확인하세요.',
            )
            onClose()
            return
          }
          // 결과를 모름: 상세를 다시 불러오면 본사 취소 진행 중 안내와 다시 취소 버튼이 보임
          if (status === undefined || status >= 500) {
            toast.danger(
              '취소 결과를 아직 확인하지 못했습니다. 다시 취소를 눌러 결과를 확인하세요.',
            )
            onClose()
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
      title={retry ? `${order.soNumber} 다시 취소` : `${order.soNumber} 취소`}
      width={480}
      footer={
        <>
          <Button onClick={close} disabled={hqCancelSalesOrder.isPending}>
            닫기
          </Button>
          <Button
            variant="dangerFill"
            icon={retry ? 'refresh' : 'ban'}
            onClick={submit}
            busy={hqCancelSalesOrder.isPending}
          >
            {retry ? '다시 취소' : '취소 확정'}
          </Button>
        </>
      }
    >
      <Notice tone="danger">
        {retry
          ? '앞서 시작한 취소의 결과를 확인합니다. 재고 예약은 한 번만 풀립니다.'
          : '취소하면 되돌릴 수 없습니다. 승인 때 잡은 본사 창고 재고 예약이 풀리고, 요청한 지점에 사유가 보입니다.'}
      </Notice>
      {error && <Notice tone="danger">{error}</Notice>}
      {retry ? (
        <KeyValue
          labelWidth={88}
          items={[
            {
              label: '처음 취소',
              value: order.cancelledBy
                ? `${order.cancelledByName ?? ''} (${order.cancelledBy})`
                : '-',
            },
            { label: '사유', value: order.cancelReason ?? '-' },
          ]}
        />
      ) : (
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
            placeholder="예) 지점 요청으로 취소, 중복 요청"
            data-autofocus
          />
        </FormField>
      )}
    </Modal>
  )
}
